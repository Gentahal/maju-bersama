import { createHash, randomBytes } from "node:crypto";

/**
 * Login Google — OAuth 2.0 Authorization Code + PKCE (S256) + state.
 * Identitas pengguna memakai claim `sub` dari endpoint userinfo OpenID Connect Google.
 */
export const GOOGLE_STATE_COOKIE = "jc_google_oauth";
/** Identitas Google terverifikasi yang menunggu dilengkapi lamaran psikolog (bertanda tangan, 15 menit). */
export const GOOGLE_PENDING_COOKIE = "jc_google_pending";
export const GOOGLE_PENDING_TTL_SECONDS = 15 * 60;
const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo";

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
}

export function getGoogleConfig(): GoogleConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function googleRedirectUri(origin: string): string {
  return process.env.GOOGLE_REDIRECT_URI?.trim() || `${origin}/api/auth/google/callback`;
}

export interface GoogleOAuthState {
  state: string;
  verifier: string;
  /** "login" = halaman masuk; "register" = halaman daftar (persetujuan sudah dicentang). */
  intent: "login" | "register";
  /** Konteks peran halaman asal: "user" (masuk/daftar pengguna) atau "counselor" (lamaran mitra). */
  as: "user" | "counselor";
  consent: boolean;
  next: string | null;
}

export function createOAuthState(
  intent: GoogleOAuthState["intent"],
  consent: boolean,
  next: string | null,
  as: GoogleOAuthState["as"] = "user",
): GoogleOAuthState {
  return {
    state: randomBytes(24).toString("base64url"),
    verifier: randomBytes(48).toString("base64url"),
    intent,
    as,
    consent,
    next,
  };
}

export function encodeOAuthState(s: GoogleOAuthState): string {
  return Buffer.from(JSON.stringify(s)).toString("base64url");
}

export function decodeOAuthState(raw: string | undefined): GoogleOAuthState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (typeof parsed?.state !== "string" || typeof parsed?.verifier !== "string") return null;
    return parsed as GoogleOAuthState;
  } catch {
    return null;
  }
}

export function pkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function buildGoogleAuthUrl(config: GoogleConfig, redirectUri: string, s: GoogleOAuthState): string {
  const url = new URL(AUTH_ENDPOINT);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", s.state);
  url.searchParams.set("code_challenge", pkceChallenge(s.verifier));
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

export async function exchangeCodeForProfile(
  config: GoogleConfig,
  redirectUri: string,
  code: string,
  verifier: string,
): Promise<GoogleProfile | null> {
  const tokenRes = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!tokenRes.ok) return null;
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) return null;

  const infoRes = await fetch(USERINFO_ENDPOINT, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!infoRes.ok) return null;
  const info = (await infoRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    given_name?: string;
  };
  if (!info.sub || !info.email) return null;
  return {
    sub: info.sub,
    email: info.email,
    emailVerified: info.email_verified === true,
    name: info.given_name || info.name || "",
  };
}
