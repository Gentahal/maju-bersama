import { z } from "zod";

export const APPLICATION_STATUSES = [
  "DIAJUKAN",
  "DITINJAU",
  "PERLU_REVISI",
  "DISETUJUI",
  "DITOLAK",
  "DITANGGUHKAN",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const PROFESI_OPTIONS = [
  { value: "psikolog_klinis", label: "Psikolog Klinis", str: "STRPK", sipp: "SIPPK" },
  { value: "psikolog", label: "Psikolog", str: "STR", sipp: "SIPP" },
  { value: "konselor", label: "Konselor Profesional", str: "STR / sertifikat", sipp: "Izin praktik" },
] as const;
export type Profesi = (typeof PROFESI_OPTIONS)[number]["value"];

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  DIAJUKAN: "Menunggu ditinjau",
  DITINJAU: "Sedang ditinjau",
  PERLU_REVISI: "Perlu revisi",
  DISETUJUI: "Disetujui",
  DITOLAK: "Tidak disetujui",
  DITANGGUHKAN: "Ditangguhkan",
};

const registrationNumber = z
  .string()
  .trim()
  .min(5, "Nomor terlalu pendek.")
  .max(40, "Nomor terlalu panjang.")
  .regex(/^[A-Za-z0-9./\-\s]+$/, "Nomor hanya boleh huruf, angka, titik, garis miring, dan strip.");

/** Data profesional yang diisi psikolog; dipakai saat melamar dan saat memperbaiki lamaran. */
export const ApplicationProfileSchema = z.object({
  fullName: z.string().trim().min(3, "Isi nama lengkap sesuai STR.").max(120),
  gelar: z.string().trim().min(2, "Isi gelar, mis. M.Psi., Psikolog.").max(60),
  profesi: z.enum(["psikolog_klinis", "psikolog", "konselor"], {
    error: "Pilih profesi.",
  }),
  strNumber: registrationNumber,
  sippNumber: registrationNumber,
  sippExpiresAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Isi masa berlaku izin praktik.")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Tanggal tidak valid.")
    .refine((v) => Date.parse(`${v}T23:59:59`) > Date.now(), "Izin praktik sudah kedaluwarsa."),
  kota: z.string().trim().min(2, "Isi kota praktik.").max(80),
  mode: z.array(z.enum(["daring", "luring"])).min(1, "Pilih minimal satu mode layanan.").max(2),
  keahlian: z.array(z.string().max(40)).min(1, "Pilih minimal satu bidang.").max(8),
  pendekatan: z.string().trim().max(300).optional().default(""),
  whatsappPraktik: z
    .string()
    .trim()
    .regex(/^\+?\d[\d\s-]{7,16}$/, "Nomor WhatsApp belum benar.")
    .optional()
    .or(z.literal("")),
});
export type ApplicationProfile = z.infer<typeof ApplicationProfileSchema>;

/**
 * Pendaftaran akun mitra: akun + profil profesional + persetujuan.
 * Lewat Google (`viaGoogle`): email dan identitas diambil dari sesi Google terverifikasi di server,
 * jadi email dan kata sandi tidak diisi.
 */
export const CounselorRegisterSchema = ApplicationProfileSchema.extend({
  name: z.string().trim().min(1, "Isi nama tampilan.").max(60),
  email: z.email("Format email belum benar.").max(160).optional(),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(128).optional(),
  viaGoogle: z.boolean().optional().default(false),
  ethicsConsent: z.literal(true, {
    error: "Setujui kode etik dan pernyataan kebenaran data.",
  }),
  listingConsent: z.boolean().optional().default(false),
}).superRefine((v, ctx) => {
  if (v.viaGoogle) return;
  if (!v.email) ctx.addIssue({ code: "custom", path: ["email"], message: "Isi email." });
  if (!v.password) ctx.addIssue({ code: "custom", path: ["password"], message: "Isi kata sandi." });
});
export type CounselorRegisterInput = z.infer<typeof CounselorRegisterSchema>;

/** Keputusan admin atas lamaran. */
export const ReviewDecisionSchema = z
  .object({
    decision: z.enum(["tinjau", "setujui", "revisi", "tolak", "tangguhkan", "aktifkan"]),
    note: z.string().trim().max(500).optional().default(""),
    checklist: z
      .object({
        strChecked: z.boolean(),
        sippChecked: z.boolean(),
        identityChecked: z.boolean(),
      })
      .optional(),
  })
  .superRefine((v, ctx) => {
    if (["revisi", "tolak", "tangguhkan"].includes(v.decision) && v.note.length < 5) {
      ctx.addIssue({ code: "custom", path: ["note"], message: "Tulis alasan singkat untuk psikolog." });
    }
    if (v.decision === "setujui" || v.decision === "aktifkan") {
      const c = v.checklist;
      if (!c || !c.strChecked || !c.sippChecked || !c.identityChecked) {
        ctx.addIssue({
          code: "custom",
          path: ["checklist"],
          message: "Centang ketiga pemeriksaan (STR, SIPP, identitas) sebelum menyetujui.",
        });
      }
    }
  });
export type ReviewDecision = z.infer<typeof ReviewDecisionSchema>;

export interface ApplicationRecord extends ApplicationProfile {
  id: string;
  userId: string;
  status: ApplicationStatus;
  ethicsConsentAt: string;
  listingConsentAt: string | null;
  checklist: { strChecked: boolean; sippChecked: boolean; identityChecked: boolean } | null;
  reviewerNote: string | null;
  reviewedAt: string | null;
  reviewedById: string | null;
  submittedAt: string;
  updatedAt: string;
}

/** Ringkasan untuk antrean admin: ditambah identitas akun. */
export interface ApplicationWithAccount extends ApplicationRecord {
  accountName: string;
  accountEmail: string;
  accountEmailVerified: boolean;
}
