import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromRequest } from "@/lib/auth/session";
import { issueEmailToken } from "@/lib/auth/email-token-store";
import { appBaseUrl, buildVerifyEmail, sendEmail } from "@/lib/email/send";
import { consumeRateLimit } from "@/lib/safety/shared-rate-limit";

/** POST /api/auth/resend-verification — kirim ulang email verifikasi untuk akun yang sedang masuk. */
export async function POST(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ errorCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  if (user.emailVerified) {
    return NextResponse.json({ ok: true, message: "Emailmu sudah terverifikasi." });
  }
  const rl = await consumeRateLimit(`resend-verify:${user.id}`, 3, 60 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ errorCode: "RATE_LIMITED", message: "Sudah beberapa kali dikirim. Coba lagi dalam satu jam." }, { status: 429 });
  }
  const token = await issueEmailToken(user.id, "VERIFY");
  const link = `${appBaseUrl(req.nextUrl.origin)}/verifikasi-email?token=${encodeURIComponent(token)}`;
  const mail = buildVerifyEmail(user.name, link);
  const sent = await sendEmail({ to: user.email, ...mail });
  return NextResponse.json(
    sent.ok
      ? { ok: true, message: "Email verifikasi dikirim. Cek kotak masuk dan folder spam." }
      : { ok: false, message: "Email belum bisa dikirim sekarang. Coba lagi nanti." },
    { status: sent.ok ? 200 : 502, headers: { "Cache-Control": "no-store" } },
  );
}
