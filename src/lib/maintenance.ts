import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getPrismaClient } from "@/lib/db/prisma";
import { purgeExpiredBuckets } from "@/lib/safety/shared-rate-limit";

/**
 * Pembersihan otomatis harian agar basis data dan penyimpanan sementara tetap ringan.
 * Hanya menghapus data teknis yang sudah tidak berguna (OTP kedaluwarsa, tindak lanjut lama,
 * cache suara usang). Tidak pernah menyentuh cerita, riwayat chat, check-in, atau tiket pengguna.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
export const OTP_RETENTION_MS = 1 * DAY_MS;
export const FOLLOW_UP_RETENTION_MS = 30 * DAY_MS;
export const TTS_CACHE_MAX_AGE_MS = 30 * DAY_MS;

/** Menghapus berkas audio cache yang tidak diakses lebih lama dari `maxAgeMs`. Mengembalikan jumlah terhapus. */
export function pruneStaleFiles(dir: string, maxAgeMs: number, now: number): number {
  let removed = 0;
  let entries: string[] = [];
  try {
    entries = fs.readdirSync(dir);
  } catch {
    return 0;
  }
  for (const name of entries) {
    if (!name.endsWith(".mp3")) continue; // jangan sentuh usage.json (catatan kuota)
    const file = path.join(dir, name);
    try {
      const stat = fs.statSync(file);
      if (now - stat.mtimeMs > maxAgeMs) {
        fs.unlinkSync(file);
        removed += 1;
      }
    } catch {
      /* berkas hilang saat dipindai */
    }
  }
  return removed;
}

function ttsCacheDir(): string {
  const base = process.env.VERCEL
    ? path.join(os.tmpdir(), "lira")
    : path.join(process.cwd(), ".data");
  return path.join(base, "tts-cache");
}

export interface MaintenanceSummary {
  expiredOtp: number;
  oldFollowUps: number;
  staleTtsFiles: number;
  expiredRateBuckets: number;
}

export async function runMaintenance(now: number = Date.now()): Promise<MaintenanceSummary> {
  const summary: MaintenanceSummary = { expiredOtp: 0, oldFollowUps: 0, staleTtsFiles: 0, expiredRateBuckets: 0 };

  const prisma = getPrismaClient();
  if (prisma) {
    const otp = await prisma.phoneVerification.deleteMany({
      where: { expiresAt: { lt: new Date(now - OTP_RETENTION_MS) } },
    });
    summary.expiredOtp = otp.count;

    const followUps = await prisma.followUp.deleteMany({
      where: { sentAt: { not: null, lt: new Date(now - FOLLOW_UP_RETENTION_MS) } },
    });
    summary.oldFollowUps = followUps.count;
    summary.expiredRateBuckets = await purgeExpiredBuckets();
  }

  summary.staleTtsFiles = pruneStaleFiles(ttsCacheDir(), TTS_CACHE_MAX_AGE_MS, now);
  return summary;
}
