import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { issueEmailToken } from "@/lib/auth/email-token-store";
import { findUserByEmail } from "@/lib/db/connected-store";
import { appBaseUrl, buildResetEmail, sendEmail } from "@/lib/email/send";
import { clientIp, consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";

const Schema = z.object({ email: z.email().max(160) });

/** Jawaban selalu sama, ada atau tidaknya akun, agar tidak bisa dipakai menebak email terdaftar. */
const GENERIC = {
  ok: true,
  message: "Kalau emailnya terdaftar, tautan untuk mengatur ulang kata sandi sudah kami kirim. Cek kotak masuk dan folder spam.",
};

/** POST /api/auth/forgot-password — kirim tautan reset kata sandi (berlaku 30 menit, sekali pakai). */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ errorCode: "BAD_REQUEST", message: "Format tidak valid." }, { status: 400 });
  }
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errorCode: "VALIDATION_ERROR", message: "Format email belum benar." }, { status: 400 });
  }
  const email = parsed.data.email.trim().toLowerCase();

  const ip = await consumeRateLimit(`forgot-ip:${clientIp(req)}`, LIMITS.forgotPerIp.limit, LIMITS.forgotPerIp.windowMs);
  const perEmail = await consumeRateLimit(`forgot-email:${email}`, LIMITS.forgotPerEmail.limit, LIMITS.forgotPerEmail.windowMs);
  if (!ip.allowed || !perEmail.allowed) {
    return NextResponse.json(
      { errorCode: "RATE_LIMITED", message: "Terlalu banyak permintaan. Coba lagi dalam beberapa menit." },
      { status: 429 },
    );
  }

  const user = await findUserByEmail(email);
  if (user) {
    const token = await issueEmailToken(user.id, "RESET");
    const link = `${appBaseUrl(req.nextUrl.origin)}/atur-ulang-sandi?token=${encodeURIComponent(token)}`;
    const mail = buildResetEmail(user.name, link);
    await sendEmail({ to: user.email, ...mail });
  }
  return NextResponse.json(GENERIC, { headers: { "Cache-Control": "no-store" } });
}
