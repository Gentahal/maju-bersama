import type { UserRole } from "@/lib/db/connected-store";

/**
 * Aturan satu peran per akun Google. Pasien dan psikolog adalah akun terpisah: satu akun Google
 * yang sudah dipakai sebagai pasien tidak boleh dipakai untuk melamar sebagai psikolog, dan
 * sebaliknya, supaya tidak ada akun yang diam-diam berganti peran.
 */
export type GoogleRoleError =
  | "google_is_patient" // akun Google sudah dipakai sebagai pasien/pengguna, tetapi dipakai untuk melamar psikolog
  | "google_is_counselor" // akun Google sudah dipakai sebagai psikolog, tetapi dipakai untuk mendaftar pengguna
  | "google_role_conflict"; // akun admin atau kombinasi lain yang tidak diizinkan

export type GoogleRoleDecision =
  | { action: "proceed" }
  | { action: "start_counselor_signup" }
  | { action: "block"; error: GoogleRoleError };

export function decideGoogleRole(params: {
  as: "user" | "counselor";
  intent: "login" | "register";
  /** Peran akun yang sudah memakai identitas Google ini; null bila belum ada. */
  existingRole: UserRole | null;
}): GoogleRoleDecision {
  const { as, intent, existingRole } = params;

  if (as === "counselor") {
    if (existingRole === null) return { action: "start_counselor_signup" };
    if (existingRole === "COUNSELOR") return { action: "proceed" }; // sudah mitra: langsung masuk
    if (existingRole === "STUDENT") return { action: "block", error: "google_is_patient" };
    return { action: "block", error: "google_role_conflict" };
  }

  // Halaman masuk bersifat netral peran: akun mana pun boleh masuk ke perannya sendiri.
  if (intent === "login") return { action: "proceed" };

  // Daftar sebagai pengguna: tidak boleh menimpa akun psikolog/admin yang memakai email yang sama.
  if (existingRole === "COUNSELOR") return { action: "block", error: "google_is_counselor" };
  if (existingRole === "ADMIN") return { action: "block", error: "google_role_conflict" };
  return { action: "proceed" };
}

/** Pesan untuk pengguna (dipakai di halaman masuk/daftar dan lamaran mitra). */
export const GOOGLE_ROLE_MESSAGES: Record<GoogleRoleError, string> = {
  google_is_patient:
    "Akun Google ini sudah dipakai sebagai pengguna (pasien). Untuk melamar sebagai psikolog, pakai akun Google atau email lain. Kalau ini akunmu sebagai pengguna, silakan masuk lewat halaman Masuk.",
  google_is_counselor:
    "Akun Google ini sudah terdaftar sebagai psikolog atau konselor. Masuk lewat halaman Masuk, atau pakai akun Google lain untuk mendaftar sebagai pengguna.",
  google_role_conflict:
    "Akun Google ini tidak bisa dipakai untuk pendaftaran ini. Pakai akun Google atau email lain.",
};
