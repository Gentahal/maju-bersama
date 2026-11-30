import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { consumeEmailToken } from "@/lib/auth/email-token-store";
import { markEmailVerified, MIN_PASSWORD_LENGTH, setUserPassword } from "@/lib/db/connected-store";
import { clientIp, consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";

const Schema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`).max(128),
});

/** POST /api/auth/reset-password — pakai token reset untuk menetapkan kata sandi baru. */
export async function POST(req: NextRequest) {
  const rl = await consumeRateLimit(`reset-ip:${clientIp(req)}`, LIMITS.resetPerIp.limit, LIMITS.resetPerIp.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ errorCode: "RATE_LIMITED", message: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ errorCode: "BAD_REQUEST", message: "Format tidak valid." }, { status: 400 });
  }
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Data belum lengkap." },
      { status: 400 },
    );
  }

  const userId = await consumeEmailToken(parsed.data.token, "RESET");
  if (!userId) {
    return NextResponse.json(
      { errorCode: "INVALID_TOKEN", message: "Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru." },
      { status: 400 },
    );
  }
  const changed = await setUserPassword(userId, parsed.data.password);
  if (!changed) {
    return NextResponse.json({ errorCode: "INVALID_TOKEN", message: "Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru." }, { status: 400 });
  }
  // Menerima email reset membuktikan pemilik email, jadi sekaligus terverifikasi.
  await markEmailVerified(userId);
  return NextResponse.json({ ok: true, message: "Kata sandi sudah diganti. Silakan masuk." }, { headers: { "Cache-Control": "no-store" } });
}
