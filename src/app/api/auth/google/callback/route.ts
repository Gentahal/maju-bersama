import { NextRequest, NextResponse } from "next/server";
import {
  decodeOAuthState,
  exchangeCodeForProfile,
  getGoogleConfig,
  GOOGLE_STATE_COOKIE,
  googleRedirectUri,
} from "@/lib/auth/google";
import { findOrCreateGoogleUser } from "@/lib/db/connected-store";
import {
  createSessionToken,
  homePathForRole,
  sessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";

function redirectWithError(req: NextRequest, path: string, error: string) {
  const res = NextResponse.redirect(new URL(`${path}?error=${error}`, req.url));
  res.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/auth/google" });
  return res;
}

/** GET /api/auth/google/callback — menukar kode, menautkan/membuat akun, lalu membuka sesi. */
export async function GET(req: NextRequest) {
  const config = getGoogleConfig();
  const saved = decodeOAuthState(req.cookies.get(GOOGLE_STATE_COOKIE)?.value);
  const back = saved?.intent === "register" ? "/daftar" : "/masuk";
  if (!config) return redirectWithError(req, back, "google_unavailable");

  const params = req.nextUrl.searchParams;
  if (params.get("error")) return redirectWithError(req, back, "google_cancelled");
  const code = params.get("code");
  const state = params.get("state");
  if (!saved || !code || !state || state !== saved.state) {
    return redirectWithError(req, back, "google_state");
  }

  const profile = await exchangeCodeForProfile(
    config,
    googleRedirectUri(req.nextUrl.origin),
    code,
    saved.verifier,
  ).catch(() => null);
  if (!profile) return redirectWithError(req, back, "google_failed");

  const result = await findOrCreateGoogleUser({
    ...profile,
    consentGiven: saved.intent === "register" && saved.consent,
  });
  if (!result.ok) {
    return redirectWithError(
      req,
      result.reason === "NEEDS_CONSENT" ? "/daftar" : back,
      result.reason === "NEEDS_CONSENT" ? "google_needs_consent" : "google_unverified",
    );
  }

  const destination =
    result.user.role === "STUDENT" && saved.next ? saved.next : homePathForRole(result.user.role);
  const res = NextResponse.redirect(new URL(destination, req.url));
  res.cookies.set(
    SESSION_COOKIE_NAME,
    createSessionToken(result.user.id, result.user.role),
    sessionCookieOptions(),
  );
  res.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/auth/google" });
  return res;
}
