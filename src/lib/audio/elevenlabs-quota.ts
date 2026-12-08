/**
 * Klasifikasi galat ElevenLabs untuk pemutus sirkuit suara.
 * Kredit ElevenLabs reset tiap bulan: saat kredit habis kita lewati ElevenLabs sampai tanggal reset
 * (dibaca dari akun), lalu otomatis kembali ke ElevenLabs. Galat sementara tidak memblokir lama.
 */
export type ElevenLabsFailureKind = "quota" | "auth" | "busy" | "other";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface ElevenLabsFailure {
  kind: ElevenLabsFailureKind;
  /** Lama melewati ElevenLabs (ms) bila tidak ada tanggal reset yang diketahui; 0 = jangan blokir. */
  blockMs: number;
}

export function classifyElevenLabsFailure(status: number, bodyText: string): ElevenLabsFailure {
  const body = bodyText.toLowerCase();
  const isQuota =
    status === 402 ||
    body.includes("quota_exceeded") ||
    body.includes("exceeds your quota") ||
    body.includes("character limit") ||
    body.includes("credits");
  if (isQuota) return { kind: "quota", blockMs: DAY };

  if (status === 429) {
    // Terlalu banyak permintaan bersamaan / sibuk: sementara saja, Azure yang menolong untuk permintaan ini.
    return { kind: "busy", blockMs: 2 * MINUTE };
  }
  if (status === 401 || status === 403) {
    // Kunci ditolak atau tidak punya izin: salah konfigurasi, coba lagi sesekali.
    return { kind: "auth", blockMs: HOUR };
  }
  return { kind: "other", blockMs: 0 };
}

/**
 * Lama pemblokiran sampai kredit reset. `resetUnixSec` dari /v1/user/subscription
 * (`next_character_count_reset_unix`). Dibatasi 5 menit sampai 32 hari agar data aneh tidak mengunci selamanya.
 */
export function blockMsUntilReset(
  resetUnixSec: number | null | undefined,
  fallbackMs: number,
  nowMs: number = Date.now(),
): number {
  if (!resetUnixSec || !Number.isFinite(resetUnixSec)) return fallbackMs;
  const ms = resetUnixSec * 1000 - nowMs;
  if (ms <= 0) return fallbackMs;
  return Math.min(32 * DAY, Math.max(5 * MINUTE, ms));
}
