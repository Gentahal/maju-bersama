import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { registerConnectedUser, MIN_PASSWORD_LENGTH } from "@/lib/db/connected-store";
import { sendVerificationEmailSafely } from "@/lib/email/verification";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { clientIp, consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";

const RegisterSchema = z.object({
  name: z.string().trim().min(1, "Isi nama panggilan.").max(60),
  email: z.email("Format email belum benar.").max(160),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`)
    .max(128),
  consentGiven: z.literal(true, { error: "Centang persetujuan pemrosesan data." }),
});

/**
 * POST /api/auth/register — pendaftaran akun Pengguna.
 * Peran selalu STUDENT; akun psikolog/konselor dibuat lewat seed/admin.
 */
export async function POST(req: NextRequest) {
  const rl = await consumeRateLimit(`register:${clientIp(req)}`, LIMITS.register.limit, LIMITS.register.windowMs);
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

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errorCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Data pendaftaran belum lengkap.",
      },
      { status: 400 },
    );
  }

  const result = await registerConnectedUser(parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { errorCode: result.errorCode, message: result.message },
      { status: 400 },
    );
  }

  // Email verifikasi dikirim di latar; tidak menghambat pendaftaran.
  await sendVerificationEmailSafely(result.user, req.nextUrl.origin);

  let token: string;
  try {
    token = createSessionToken(result.user.id, result.user.role);
  } catch {
    return NextResponse.json(
      { errorCode: "SESSION_UNAVAILABLE", message: "Akun dibuat, tapi sesi belum bisa dibuka. Coba masuk." },
      { status: 503 },
    );
  }

  const res = NextResponse.json({ user: result.user }, { status: 201 });
  res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
  return res;
}
