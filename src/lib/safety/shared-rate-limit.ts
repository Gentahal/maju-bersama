import { getPrismaClient } from "@/lib/db/prisma";

/**
 * Batas laju yang dibagi antar instance (tabel RateLimitBucket) agar efektif di Vercel, tempat tiap
 * permintaan bisa dilayani instance berbeda. Tanpa DATABASE_URL, atau bila tabel belum dibuat,
 * jatuh ke penghitung memori per instance (lebih lemah, tetapi tidak pernah memblokir semua orang).
 */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

const memory = new Map<string, { count: number; resetAt: number }>();
let warnedFallback = false;

function memoryConsume(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const current = memory.get(key);
  if (!current || current.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSec: 0 };
  }
  current.count += 1;
  const allowed = current.count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - current.count),
    retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}

/** Mencatat satu permintaan pada `key`. Atomik di basis data (satu pernyataan INSERT ... ON CONFLICT). */
export async function consumeRateLimit(
  rawKey: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const key = rawKey.slice(0, 120) || "anonymous";
  const prisma = getPrismaClient();
  if (!prisma) return memoryConsume(key, limit, windowMs);

  try {
    const resetAt = new Date(Date.now() + windowMs);
    const rows = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
      VALUES (${key}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimitBucket"."resetAt" <= NOW() THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= NOW() THEN ${resetAt} ELSE "RateLimitBucket"."resetAt" END
      RETURNING "count", "resetAt"`;
    const row = rows[0];
    const count = Number(row?.count ?? 1);
    const allowed = count <= limit;
    return {
      allowed,
      remaining: Math.max(0, limit - count),
      retryAfterSec: allowed
        ? 0
        : Math.max(1, Math.ceil((new Date(row.resetAt).getTime() - Date.now()) / 1000)),
    };
  } catch (error) {
    if (!warnedFallback) {
      warnedFallback = true;
      console.warn(
        "[rate-limit] Penyimpanan bersama tidak tersedia (jalankan pnpm db:push). Memakai penghitung memori.",
        (error as { code?: string }).code ?? "",
      );
    }
    return memoryConsume(key, limit, windowMs);
  }
}

/** Alamat klien dari header proxy (IP pertama pada x-forwarded-for). */
export function clientIp(req: { headers: { get(name: string): string | null } }): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export const LIMITS = {
  login: { limit: 20, windowMs: 10 * MINUTE },
  loginPerEmail: { limit: 8, windowMs: 10 * MINUTE },
  register: { limit: 10, windowMs: 10 * MINUTE },
  forgotPerIp: { limit: 5, windowMs: 60 * MINUTE },
  forgotPerEmail: { limit: 3, windowMs: 60 * MINUTE },
  resetPerIp: { limit: 10, windowMs: 60 * MINUTE },
  aiBurst: { limit: 40, windowMs: 10 * MINUTE },
  aiSummary: { limit: 20, windowMs: 10 * MINUTE },
  publicVoice: { limit: 40, windowMs: 10 * MINUTE },
} as const;

/** Kuota pesan ke Lira per akun per 24 jam (env AI_DAILY_MESSAGE_LIMIT, bawaan 80). */
export function dailyMessageLimit(): number {
  const n = Number(process.env.AI_DAILY_MESSAGE_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 80;
}

export function consumeDailyMessage(userId: string): Promise<RateLimitResult> {
  return consumeRateLimit(`ai-daily:${userId}`, dailyMessageLimit(), DAY);
}

/** Membersihkan penghitung yang sudah lewat (dipanggil dari cron pemeliharaan). */
export async function purgeExpiredBuckets(olderThanMs = DAY): Promise<number> {
  const prisma = getPrismaClient();
  if (!prisma) return 0;
  try {
    const res = await prisma.rateLimitBucket.deleteMany({
      where: { resetAt: { lt: new Date(Date.now() - olderThanMs) } },
    });
    return res.count;
  } catch {
    return 0;
  }
}
