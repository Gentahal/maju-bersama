/** Utilitas path autentikasi tanpa dependensi server (aman dipakai di komponen klien). */
export type SessionRole = "STUDENT" | "COUNSELOR" | "ADMIN";

/** Halaman awal setelah masuk, sesuai peran. */
export function homePathForRole(role: SessionRole): string {
  if (role === "COUNSELOR") return "/counselor";
  if (role === "ADMIN") return "/admin";
  return "/cerita";
}

/** Hanya izinkan redirect ke path internal (mencegah open redirect). */
export function safeNextPath(next: string | null | undefined): string | null {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\") ||
    next.startsWith("/api/")
  ) {
    return null;
  }
  return next;
}
