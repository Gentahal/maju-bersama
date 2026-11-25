import type { ClientConnectedUser } from "@/store/session-store";

export type NavRole = ClientConnectedUser["role"];

export interface RoleNavLink {
  href: string;
  label: string;
}

/** Konfigurasi navigasi per peran, dipakai bersama oleh topbar dan footer. */
export interface RoleNavConfig {
  /** Nama peran yang tampil di menu profil. */
  badge: string;
  /** Tujuan opsi "Dasbor" pada menu profil. */
  dashboard: RoleNavLink;
  /** Tautan utama di topbar (desktop & menu mobile). */
  topbarLinks: RoleNavLink[];
  /** Tautan di footer. */
  footerLinks: RoleNavLink[];
  /** Kalimat pendek di footer sesuai peran. */
  footerNote: string;
}

export const ROLE_NAV: Record<NavRole, RoleNavConfig> = {
  STUDENT: {
    badge: "Pengguna",
    dashboard: { href: "/dasbor", label: "Dasbor pengguna" },
    topbarLinks: [
      { href: "/cerita", label: "Cerita" },
      { href: "/dasbor", label: "Dasbor" },
      { href: "/layanan", label: "Layanan" },
    ],
    footerLinks: [
      { href: "/cerita", label: "Ruang cerita" },
      { href: "/dasbor", label: "Dasbor pengguna" },
      { href: "/layanan", label: "Layanan bantuan" },
      { href: "/tentang", label: "Tentang & privasi" },
    ],
    footerNote:
      "Lira adalah AI pendengar, bukan psikolog atau dokter. Lira tidak memberi diagnosis.",
  },
  COUNSELOR: {
    badge: "Psikolog / Konselor",
    dashboard: { href: "/counselor", label: "Dasbor psikolog" },
    topbarLinks: [
      { href: "/counselor", label: "Dasbor psikolog" },
      { href: "/layanan", label: "Layanan" },
    ],
    footerLinks: [
      { href: "/counselor", label: "Dasbor psikolog" },
      { href: "/layanan", label: "Layanan bantuan" },
      { href: "/tentang", label: "Tentang & privasi" },
    ],
    footerNote:
      "Ringkasan cerita pengguna bersifat rahasia dan hanya dibagikan atas persetujuan pengguna.",
  },
  ADMIN: {
    badge: "Admin",
    dashboard: { href: "/admin", label: "Dasbor admin" },
    topbarLinks: [{ href: "/admin", label: "Dasbor admin" }],
    footerLinks: [
      { href: "/admin", label: "Dasbor admin" },
      { href: "/tentang", label: "Tentang & privasi" },
    ],
    footerNote:
      "Data yang ditampilkan di dasbor admin bersifat agregat dan tidak memuat isi cerita pengguna.",
  },
};
