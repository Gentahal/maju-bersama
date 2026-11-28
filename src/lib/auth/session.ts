import { NextRequest } from "next/server";
import {
  getConnectedUserById,
  type ConnectedUser,
  type UserRole,
} from "@/lib/db/connected-store";
import { isCounselorApproved } from "@/lib/db/counselor-application-store";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/token";

export {
  createSessionToken,
  homePathForRole,
  safeNextPath,
  sessionCookieOptions,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
} from "@/lib/auth/token";

/**
 * Identitas pengguna HANYA diambil dari cookie sesi bertanda tangan, lalu dicocokkan ulang
 * ke database (peran di token hanya untuk pemeriksaan optimistis di proxy).
 */
export async function getSessionUserFromRequest(
  req: NextRequest,
): Promise<ConnectedUser | null> {
  const claims = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!claims) return null;
  return getConnectedUserById(claims.userId);
}

/**
 * Memeriksa peran. Akun psikolog/konselor baru dari formulir lamaran baru lolos setelah admin
 * menyetujui lamarannya; jalur status lamaran memakai `allowUnverifiedCounselor`.
 */
export async function requireRole(
  req: NextRequest,
  allowedRoles: ReadonlyArray<UserRole>,
  options?: { allowUnverifiedCounselor?: boolean },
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
          message: "Silakan masuk terlebih dahulu.",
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
          message: "Akun ini tidak punya akses ke fitur tersebut.",
        },
        { status: 403 },
      ),
    };
  }

  if (
    user.role === "COUNSELOR" &&
    !options?.allowUnverifiedCounselor &&
    !(await isCounselorApproved(user.id))
  ) {
    return {
      ok: false,
      response: Response.json(
        {
          errorCode: "COUNSELOR_NOT_APPROVED",
          message: "Akun psikolog ini belum diverifikasi admin.",
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true, user };
}
