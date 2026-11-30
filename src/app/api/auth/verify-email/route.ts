import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { consumeEmailToken } from "@/lib/auth/email-token-store";
import { markEmailVerified } from "@/lib/db/connected-store";
import { clientIp, consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";

const Schema = z.object({ token: z.string().min(20).max(200) });

/** POST /api/auth/verify-email — verifikasi email lewat token dari tautan (POST agar tidak terpakai oleh prefetch). */
export async function POST(req: NextRequest) {
  const rl = await consumeRateLimit(`verify-ip:${clientIp(req)}`, LIMITS.resetPerIp.limit, LIMITS.resetPerIp.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ errorCode: "RATE_LIMITED", message: "Terlalu banyak percobaan." }, { status: 429 });
  }
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ errorCode: "VALIDATION_ERROR", message: "Tautan tidak lengkap." }, { status: 400 });
  }
  const userId = await consumeEmailToken(parsed.data.token, "VERIFY");
  if (!userId || !(await markEmailVerified(userId))) {
    return NextResponse.json(
      { errorCode: "INVALID_TOKEN", message: "Tautan tidak valid atau sudah kedaluwarsa. Kirim ulang dari dasbor." },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true, message: "Email terverifikasi." }, { headers: { "Cache-Control": "no-store" } });
}
