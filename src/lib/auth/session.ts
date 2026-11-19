import { NextRequest } from "next/server";
import {
  getConnectedUserById,
  type ConnectedUser,
  type UserRole,
} from "@/lib/db/connected-store";

export const SESSION_COOKIE_NAME = "jc_connected_uid";

export async function getSessionUserFromRequest(
  req: NextRequest,
): Promise<ConnectedUser | null> {
  const uid =
    req.cookies.get(SESSION_COOKIE_NAME)?.value ||
    req.headers.get("x-jc-user-id") ||
    "";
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
