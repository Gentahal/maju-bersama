import { NextRequest, NextResponse } from "next/server";
import {
  decodeOAuthState,
  exchangeCodeForProfile,
  getGoogleConfig,
  GOOGLE_PENDING_COOKIE,
  GOOGLE_PENDING_TTL_SECONDS,
  GOOGLE_STATE_COOKIE,
  googleRedirectUri,
} from "@/lib/auth/google";
import { decideGoogleRole } from "@/lib/auth/google-role";
import { signTransient } from "@/lib/auth/token";
import { findGoogleAccount, findOrCreateGoogleUser } from "@/lib/db/connected-store";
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
  const back =
    saved?.as === "counselor"
      ? "/untuk-psikolog/daftar"
      : saved?.intent === "register"
        ? "/daftar"
        : "/masuk";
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

  if (!profile.emailVerified) return redirectWithError(req, back, "google_unverified");

  // Aturan satu peran per akun Google: cek akun yang sudah ada sebelum menautkan atau membuat apa pun.
  const existing = await findGoogleAccount(profile);
  const decision = decideGoogleRole({
    as: saved.as ?? "user",
    intent: saved.intent,
    existingRole: existing?.role ?? null,
  });
  if (decision.action === "block") return redirectWithError(req, back, decision.error);
  if (decision.action === "start_counselor_signup") {
    // Belum ada akun: simpan identitas terverifikasi, lalu minta psikolog melengkapi lamaran.
    const res = NextResponse.redirect(new URL("/untuk-psikolog/daftar?google=1", req.url));
    res.cookies.set(
      GOOGLE_PENDING_COOKIE,
      signTransient(
        { sub: profile.sub, email: profile.email, name: profile.name },
        GOOGLE_PENDING_TTL_SECONDS,
      ),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/auth",
        maxAge: GOOGLE_PENDING_TTL_SECONDS,
      },
    );
    res.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/auth/google" });
    return res;
  }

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
