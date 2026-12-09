import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { authenticateConnectedUser, registerConnectedUser } from "@/lib/db/connected-store";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/auth/session";
import { verifyTransient } from "@/lib/auth/token";
import { clientIp, consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";

/**
 * GET /api/auth/judge?t=... — tautan masuk sekali klik untuk juri.
 * Token bertanda tangan dan kedaluwarsa (dibuat lewat `pnpm judge:link`). Membuat/memakai akun
 * Pengguna "juri-<id>@lira.test" lalu masuk. Tidak ada kata sandi bersama yang diumumkan.
 */
export async function GET(req: NextRequest) {
  const rl = await consumeRateLimit(`judge:${clientIp(req)}`, LIMITS.register.limit, LIMITS.register.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ message: "Terlalu banyak percobaan." }, { status: 429 });
  }
  const claims = verifyTransient<{ kind?: string; id?: string }>(req.nextUrl.searchParams.get("t"));
  if (!claims || claims.kind !== "judge" || !claims.id || !/^[a-f0-9]{6,16}$/.test(claims.id)) {
    return NextResponse.redirect(new URL("/masuk?judge=expired", req.nextUrl.origin));
  }

  const email = `juri-${claims.id}@lira.test`;
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  const password = `Jr-${createHmac("sha256", secret).update(`judge:${claims.id}`).digest("base64url").slice(0, 24)}`;

  let login = await authenticateConnectedUser({ email, password });
  if (!login.ok) {
    const created = await registerConnectedUser({ email, password, name: "Juri LIRA" });
    if (!created.ok) {
      return NextResponse.redirect(new URL("/masuk?judge=failed", req.nextUrl.origin));
    }
    login = created;
  }

  const res = NextResponse.redirect(new URL("/cerita", req.nextUrl.origin));
  res.cookies.set(SESSION_COOKIE_NAME, createSessionToken(login.user.id, login.user.role), sessionCookieOptions());
  return res;
}
