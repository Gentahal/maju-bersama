import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import {
  getConnectedUserById,
  type ConnectedUser,
  type UserRole,
} from "@/lib/db/connected-store";

export const SESSION_COOKIE_NAME = "jc_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

declare global {
  var __jcDevSessionSecret: string | undefined;
}

/**
 * Kunci HMAC untuk menandatangani cookie sesi.
 * Produksi WAJIB mengisi SESSION_SECRET (min. 32 karakter). Di pengembangan lokal,
 * kunci acak per proses dipakai sehingga sesi lama otomatis tidak berlaku saat server dimulai ulang.
 */
function getSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 32) return fromEnv;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET belum diisi (minimal 32 karakter). Mode Terhubung dinonaktifkan sampai variabel ini diset.",
    );
  }
  if (!globalThis.__jcDevSessionSecret) {
    globalThis.__jcDevSessionSecret = randomBytes(32).toString("hex");
  }
  return globalThis.__jcDevSessionSecret;
}

function sign(payload: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
}

/** Membuat token sesi bertanda tangan: `<userId>.<expiresAtEpochSec>.<hmac>`. */
export function createSessionToken(
  userId: string,
  nowMs: number = Date.now(),
): string {
  const expiresAt = Math.floor(nowMs / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = `${userId}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

/** Memverifikasi tanda tangan & masa berlaku token. Mengembalikan userId atau null. */
export function verifySessionToken(
  token: string | undefined | null,
  nowMs: number = Date.now(),
): string | null {
  if (!token) return null;
  const lastDot = token.lastIndexOf(".");
  if (lastDot <= 0) return null;
  const payload = token.slice(0, lastDot);
  const providedSig = token.slice(lastDot + 1);
  const sepIndex = payload.lastIndexOf(".");
  if (sepIndex <= 0) return null;
  const userId = payload.slice(0, sepIndex);
  const expiresAt = Number(payload.slice(sepIndex + 1));
  if (!userId || !Number.isFinite(expiresAt)) return null;
  if (expiresAt * 1000 <= nowMs) return null;

  let expectedSig: string;
  try {
    expectedSig = sign(payload);
  } catch {
    return null;
  }
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return userId;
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

/**
 * Identitas pengguna HANYA diambil dari cookie sesi bertanda tangan.
 * Header buatan klien atau ID mentah tidak pernah diterima sebagai bukti identitas.
 */
export async function getSessionUserFromRequest(
  req: NextRequest,
): Promise<ConnectedUser | null> {
  const uid = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!uid) return null;
  return getConnectedUserById(uid);
}

export async function requireRole(
  req: NextRequest,
  allowedRoles: ReadonlyArray<UserRole>,
): Promise<
  | { ok: true; user: ConnectedUser }
  | { ok: false; response: Response }
> {
  const user = await getSessionUserFromRequest(req);
  if (!user) {
    return {
      ok: false,
      response: Response.json(
        {
          errorCode: "UNAUTHENTICATED",
          message:
            "Silakan masuk ke Mode Terhubung terlebih dahulu untuk mengakses fitur ini.",
        },
        { status: 401 },
      ),
    };
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      ok: false,
      response: Response.json(
        {
          errorCode: "FORBIDDEN_ROLE",
          message: `Akses ditolak (RBAC). Peran ${user.role} tidak diizinkan mengakses endpoint khusus ${allowedRoles.join(" / ")}.`,
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true, user };
}
