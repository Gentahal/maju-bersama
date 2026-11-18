import servicesData from "@/data/services.json";

export type ServiceType =
  | "konselor_kampus"
  | "puskesmas"
  | "psikolog"
  | "layanan_krisis";

export type ServiceCost = "gratis" | "bpjs" | "berbayar";
export type ServiceMode = "daring" | "luring" | "keduanya";
export type ServiceNeed =
  | "ingin_didengar"
  | "ingin_konsultasi"
  | "butuh_segera";

export interface ServiceEntry {
  id: string;
  nama: string;
  jenis: ServiceType;
  alamat: string;
  kota: string;
  biaya: ServiceCost;
  mode: ServiceMode;
  kebutuhan: ServiceNeed[];
  kontak: string | null;
  whatsapp: string | null;
  url: string | null;
  jam: string;
  catatan: string;
  sumber: string;
  tanggal_verifikasi: string;
  status_verifikasi: "verifikasi_awal_prd" | "terverifikasi" | "perlu_verifikasi_manual";
}

export interface ServiceFilters {
  kebutuhan: ServiceNeed | "semua";
  biaya: ServiceCost | "semua";
  mode: Exclude<ServiceMode, "keduanya"> | "semua";
}

export const STALE_VERIFICATION_DAYS = servicesData.meta.stale_threshold_days;

export function getAllServices(): ServiceEntry[] {
  return servicesData.services as ServiceEntry[];
}

export function getDirectoryMeta() {
  return servicesData.meta;
}

/**
 * Returns true if the verification date is older than 90 days (PRD 0.7 & F5).
 */
export function isVerificationStale(
  verificationDateIso: string,
  referenceDate: Date = new Date(),
): boolean {
  const verifiedAt = new Date(verificationDateIso);
  if (Number.isNaN(verifiedAt.getTime())) return true;
  const diffMs = referenceDate.getTime() - verifiedAt.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays > STALE_VERIFICATION_DAYS;
}

export function filterServices(
  entries: ReadonlyArray<ServiceEntry>,
  filters: ServiceFilters,
): ServiceEntry[] {
  return entries.filter((entry) => {
    if (
      filters.kebutuhan !== "semua" &&
      !entry.kebutuhan.includes(filters.kebutuhan)
    ) {
      return false;
    }

    if (filters.biaya !== "semua" && entry.biaya !== filters.biaya) {
      return false;
    }

    if (
      filters.mode !== "semua" &&
      entry.mode !== "keduanya" &&
      entry.mode !== filters.mode
    ) {
      return false;
    }

    return true;
  });
}

export function formatWhatsAppUrl(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits;
  return `https://wa.me/${normalized}`;
}
