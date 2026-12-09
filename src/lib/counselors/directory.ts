import counselorsData from "@/data/counselors.json";
import { DOMAIN_LABELS } from "@/lib/ai/domain-knowledge";

export type ConsultMode = "daring" | "luring";

export interface CounselorProfile {
  id: string;
  nama: string;
  gelar: string;
  profesi: "psikolog_klinis" | "konselor" | string;
  sipp: string | null;
  keahlian: string[];
  pendekatan: string;
  mode: string[];
  kota: string;
  lokasiPraktik: string;
  biaya: string;
  infoBiaya: string;
  whatsappPraktik: string | null;
  jadwal: string;
  userId: string | null;
  isSimulasi: boolean;
  /** Path foto di /public (mis. "/counselors/nadia.jpg"); kosong = tampil inisial. */
  foto?: string | null;
  persetujuanTampil: { disetujui: boolean; tanggal: string | null; catatan?: string };
  aktif: boolean;
}

const ALL_PROFILES = counselorsData.profiles as CounselorProfile[];

/**
 * Profil boleh tampil bila aktif DAN (simulasi yang ditandai jelas ATAU profil nyata
 * yang sudah memberi persetujuan tertulis serta mencantumkan SIPP).
 */
export function isListable(p: CounselorProfile): boolean {
  if (!p.aktif) return false;
  // Peluncuran sungguhan: NEXT_PUBLIC_HIDE_SIMULATED_COUNSELORS=true menyembunyikan profil contoh,
  // supaya cerita pengguna nyata tidak pernah terkirim ke profil yang tidak dibaca siapa pun.
  if (p.isSimulasi) return process.env.NEXT_PUBLIC_HIDE_SIMULATED_COUNSELORS !== "true";
  return Boolean(p.persetujuanTampil?.disetujui && p.sipp);
}

export function listCounselorProfiles(): CounselorProfile[] {
  return ALL_PROFILES.filter(isListable);
}

export function getCounselorProfile(id: string | null | undefined): CounselorProfile | null {
  if (!id) return null;
  return listCounselorProfiles().find((p) => p.id === id) ?? null;
}

export function getProfilesForUser(userId: string): CounselorProfile[] {
  return listCounselorProfiles().filter((p) => p.userId === userId);
}

export interface CounselorMatch {
  profile: CounselorProfile;
  score: number;
  reasons: string[];
}

/**
 * Pencocokan berbasis aturan yang transparan (tanpa AI & tanpa urutan berbayar):
 * - keahlian sesuai topik cerita: +3 per topik
 * - mode konsultasi tersedia: +2
 * - biaya sesuai preferensi: +1
 * Seri diurutkan berdasarkan nama agar deterministik. Profil nyata dan simulasi diperlakukan sama.
 */
export function matchCounselors(params: {
  domains: ReadonlyArray<string>;
  mode?: ConsultMode | null;
  biaya?: string | null;
  limit?: number;
}): CounselorMatch[] {
  const matches = listCounselorProfiles()
    .filter((p) => !params.mode || p.mode.includes(params.mode))
    .map((profile) => {
      const reasons: string[] = [];
      let score = 0;
      const overlap = profile.keahlian.filter((k) => params.domains.includes(k));
      if (overlap.length > 0) {
        score += overlap.length * 3;
        reasons.push(
          `Berpengalaman: ${overlap.map((d) => DOMAIN_LABELS[d] ?? d).join(", ")}`,
        );
      }
      if (params.mode) {
        score += 2;
        reasons.push(params.mode === "daring" ? "Tersedia daring" : "Tersedia tatap muka");
      }
      if (params.biaya && profile.biaya === params.biaya) {
        score += 1;
        reasons.push(`Biaya: ${params.biaya}`);
      }
      return { profile, score, reasons };
    })
    .sort((a, b) => b.score - a.score || a.profile.nama.localeCompare(b.profile.nama));

  return matches.slice(0, params.limit ?? matches.length);
}

/** Tautan WhatsApp ke nomor praktik psikolog (hanya profil nyata yang punya nomor). */
export function buildCounselorWhatsAppUrl(
  profile: CounselorProfile,
  ticketId: string,
): string | null {
  const digits = (profile.whatsappPraktik ?? "").replace(/\D/g, "");
  if (!digits || profile.isSimulasi) return null;
  const text = encodeURIComponent(
    `Halo ${profile.nama}, saya pengguna LIRA dengan nomor tiket ${ticketId}. Saya ingin melanjutkan sesi konseling daring sesuai jadwal.`,
  );
  return `https://wa.me/${digits}?text=${text}`;
}
