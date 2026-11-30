import { NextRequest, NextResponse } from "next/server";
import { sendVerificationEmailSafely } from "@/lib/email/verification";
import { GOOGLE_PENDING_COOKIE } from "@/lib/auth/google";
import { GOOGLE_ROLE_MESSAGES } from "@/lib/auth/google-role";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { verifyTransient } from "@/lib/auth/token";
import {
  createApplication,
  deleteApplicationForUser,
} from "@/lib/db/counselor-application-store";
import {
  createGoogleCounselorUser,
  deleteConnectedUserAccount,
  registerCounselorUser,
  type ConnectedUser,
} from "@/lib/db/connected-store";
import { CounselorRegisterSchema } from "@/lib/schemas/counselor-application";
import { clientIp, consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";

/**
 * POST /api/auth/register-counselor — pendaftaran mitra psikolog/konselor.
 * Membuat akun (peran COUNSELOR) sekaligus lamaran berstatus DIAJUKAN. Akun belum bisa membuka
 * dasbor sampai admin memverifikasi nomor STR/SIPP dan menyetujui lamaran.
 */
export async function POST(req: NextRequest) {
  const rl = await consumeRateLimit(`register-counselor:${clientIp(req)}`, LIMITS.register.limit, LIMITS.register.windowMs);
  if (!rl.allowed) {
    return NextResponse.json(
      { errorCode: "RATE_LIMITED", message: "Terlalu banyak percobaan. Tunggu beberapa menit." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format data tidak valid." },
      { status: 400 },
    );
  }

  const parsed = CounselorRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errorCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Data lamaran belum lengkap.",
      },
      { status: 400 },
    );
  }

  const {
    name,
    email,
    password,
    viaGoogle,
    ethicsConsent: _ethics,
    ...rest
  } = parsed.data;
  void _ethics;

  let user: ConnectedUser;
  if (viaGoogle) {
    // Identitas Google diambil dari cookie bertanda tangan hasil login Google, bukan dari isi permintaan.
    const pending = verifyTransient<{ sub: string; email: string; name: string }>(
      req.cookies.get(GOOGLE_PENDING_COOKIE)?.value,
    );
    if (!pending) {
      return NextResponse.json(
        { errorCode: "GOOGLE_SESSION_EXPIRED", message: "Sesi Google kedaluwarsa. Mulai lagi dengan Google atau pakai email." },
        { status: 400 },
      );
    }
    const created = await createGoogleCounselorUser({ ...pending, name: name || pending.name });
    if (!created.ok) {
      // Terdaftar di antara klik Google dan kirim formulir; terapkan aturan satu peran.
      const message =
        created.existing.role === "STUDENT"
          ? GOOGLE_ROLE_MESSAGES.google_is_patient
          : "Akun Google ini sudah terdaftar. Silakan masuk lewat halaman Masuk.";
      return NextResponse.json({ errorCode: "GOOGLE_ACCOUNT_EXISTS", message }, { status: 409 });
    }
    user = created.user;
  } else {
    const account = await registerCounselorUser({
      name,
      email: email as string,
      password: password as string,
    });
    if (!account.ok) {
      return NextResponse.json(
        { errorCode: account.errorCode, message: account.message },
        { status: 400 },
      );
    }
    user = account.user;
  }
  const account = { ok: true as const, user };

  try {
    await createApplication(account.user.id, {
      ...rest,
      listingConsent: rest.listingConsent ?? false,
    });
  } catch (error) {
    // Jangan tinggalkan akun mitra tanpa lamaran.
    console.error("[register-counselor] gagal menyimpan lamaran:", error);
    await deleteApplicationForUser(account.user.id).catch(() => undefined);
    await deleteConnectedUserAccount(account.user.id).catch(() => undefined);
    return NextResponse.json(
      { errorCode: "APPLICATION_FAILED", message: "Lamaran belum bisa disimpan. Coba lagi." },
      { status: 500 },
    );
  }

  // Akun Google sudah terverifikasi oleh Google; akun email dikirimi email verifikasi.
  if (!viaGoogle) await sendVerificationEmailSafely(account.user, req.nextUrl.origin);

  let token: string;
  try {
    token = createSessionToken(account.user.id, account.user.role);
  } catch {
    return NextResponse.json(
      { errorCode: "SESSION_UNAVAILABLE", message: "Lamaran dikirim, tapi sesi belum bisa dibuka. Coba masuk." },
      { status: 503 },
    );
  }

  const res = NextResponse.json({ user: account.user }, { status: 201 });
  res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
  if (viaGoogle) res.cookies.delete({ name: GOOGLE_PENDING_COOKIE, path: "/api/auth" });
  return res;
}
