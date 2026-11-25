import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Token sesi bertanda tangan HMAC: `<userId>.<role>.<expiresAtEpochSec>.<hmac>`.
 * Modul ini sengaja tanpa akses database agar bisa dipakai di `proxy.ts`
 * (pemeriksaan optimistis) maupun di route handler.
 */
import type { SessionRole } from "./paths";
export { homePathForRole, safeNextPath, type SessionRole } from "./paths";

export const SESSION_COOKIE_NAME = "jc_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const ROLES: ReadonlySet<string> = new Set(["STUDENT", "COUNSELOR", "ADMIN"]);

declare global {
  var __jcDevSessionSecret: string | undefined;
}

function getSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 32) return fromEnv;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET belum diisi (minimal 32 karakter). Autentikasi dinonaktifkan sampai variabel ini diset.",
    );
  }
  if (!globalThis.__jcDevSessionSecret) {
    globalThis.__jcDevSessionSecret = randomBytes(32).toString("hex");
  }
  return globalThis.__jcDevSessionSecret;
}

function sign(payload: string): string {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

export function createSessionToken(
  userId: string,
  role: SessionRole,
  nowMs: number = Date.now(),
): string {
  const expiresAt = Math.floor(nowMs / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = `${userId}.${role}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

export interface SessionClaims {
  userId: string;
  role: SessionRole;
}

/** Memverifikasi tanda tangan & masa berlaku token. */
export function verifySessionToken(
  token: string | undefined | null,
  nowMs: number = Date.now(),
): SessionClaims | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length < 4) return null;
  const providedSig = parts.pop()!;
  const expiresAtRaw = parts.pop()!;
  const role = parts.pop()!;
  const userId = parts.join(".");
  const expiresAt = Number(expiresAtRaw);
  if (!userId || !ROLES.has(role) || !Number.isFinite(expiresAt)) return null;
  if (expiresAt * 1000 <= nowMs) return null;

  let expectedSig: string;
  try {
    expectedSig = sign(`${userId}.${role}.${expiresAtRaw}`);
  } catch {
    return null;
  }
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return { userId, role: role as SessionRole };
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
