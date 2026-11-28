import { NextResponse, type NextRequest } from "next/server";
import {
  homePathForRole,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  type SessionRole,
} from "@/lib/auth/token";

/**
 * Pemeriksaan optimistis (tanpa database) untuk halaman yang wajib masuk.
 * Otorisasi sebenarnya tetap dilakukan ulang di setiap API (requireRole).
 */
const PROTECTED: Array<{ prefix: string; roles: SessionRole[] }> = [
  { prefix: "/cerita", roles: ["STUDENT"] },
  { prefix: "/dasbor", roles: ["STUDENT"] },
  { prefix: "/mahasiswa", roles: ["STUDENT"] },
  { prefix: "/notifikasi", roles: ["STUDENT"] },
  { prefix: "/counselor", roles: ["COUNSELOR"] },
  { prefix: "/admin", roles: ["ADMIN"] },
];
const AUTH_PAGES = ["/masuk", "/daftar", "/untuk-psikolog/daftar"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const session = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (AUTH_PAGES.some((p) => pathname === p)) {
    if (session) {
      return NextResponse.redirect(new URL(homePathForRole(session.role), req.url));
    }
    return NextResponse.next();
  }

  const rule = PROTECTED.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`),
  );
  if (!rule) return NextResponse.next();

  if (!session) {
    const login = new URL("/masuk", req.url);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  if (!rule.roles.includes(session.role)) {
    return NextResponse.redirect(new URL(homePathForRole(session.role), req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/cerita/:path*",
    "/dasbor/:path*",
    "/mahasiswa/:path*",
    "/notifikasi/:path*",
    "/counselor/:path*",
    "/admin/:path*",
    "/masuk",
    "/daftar",
    "/untuk-psikolog/daftar",
  ],
};
