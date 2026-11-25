import { NextRequest, NextResponse } from "next/server";
import {
  buildGoogleAuthUrl,
  createOAuthState,
  encodeOAuthState,
  getGoogleConfig,
  GOOGLE_STATE_COOKIE,
  googleRedirectUri,
} from "@/lib/auth/google";
import { safeNextPath } from "@/lib/auth/session";

/**
 * GET /api/auth/google?intent=login|register&consent=1&next=/cerita
 * Memulai login Google: menyimpan state + PKCE verifier di cookie httpOnly berumur 10 menit.
 */
export async function GET(req: NextRequest) {
  const config = getGoogleConfig();
  const intent = req.nextUrl.searchParams.get("intent") === "register" ? "register" : "login";
  const back = intent === "register" ? "/daftar" : "/masuk";
  if (!config) {
    return NextResponse.redirect(new URL(`${back}?error=google_unavailable`, req.url));
  }
  const consent = req.nextUrl.searchParams.get("consent") === "1";
  const next = safeNextPath(req.nextUrl.searchParams.get("next"));
  const state = createOAuthState(intent, consent, next);

  const res = NextResponse.redirect(
    buildGoogleAuthUrl(config, googleRedirectUri(req.nextUrl.origin), state),
  );
  res.cookies.set(GOOGLE_STATE_COOKIE, encodeOAuthState(state), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 600,
  });
  return res;
}
