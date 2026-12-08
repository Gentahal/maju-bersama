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

/* ------------------------------------------------------------------ */
/* Penanda bersama & anggaran: dipakai pemutus sirkuit suara            */
/* ------------------------------------------------------------------ */
const sharedFlagCache = new Map<string, { until: number; checkedAt: number }>();
const FLAG_CACHE_MS = 20_000;

/** Menyalakan penanda bersama sampai `untilMs` (epoch ms). Terlihat oleh semua instance. */
export async function setSharedFlag(key: string, untilMs: number): Promise<void> {
  const k = `flag:${key}`.slice(0, 120);
  sharedFlagCache.set(k, { until: untilMs, checkedAt: Date.now() });
  const prisma = getPrismaClient();
  if (!prisma) return;
  try {
    const resetAt = new Date(untilMs);
    await prisma.rateLimitBucket.upsert({
      where: { key: k },
      update: { count: 1, resetAt },
      create: { key: k, count: 1, resetAt },
    });
  } catch {
    /* tabel belum ada: penanda tetap berlaku di instance ini */
  }
}

/** Mengembalikan waktu berakhirnya penanda (epoch ms) bila masih menyala, selain itu null. */
export async function getSharedFlagUntil(key: string): Promise<number | null> {
  const k = `flag:${key}`.slice(0, 120);
  const now = Date.now();
  const cached = sharedFlagCache.get(k);
  if (cached && (cached.until > now ? true : now - cached.checkedAt < FLAG_CACHE_MS)) {
    return cached.until > now ? cached.until : null;
  }
  const prisma = getPrismaClient();
  let until = 0;
  if (prisma) {
    try {
      const row = await prisma.rateLimitBucket.findUnique({ where: { key: k } });
      until = row ? row.resetAt.getTime() : 0;
    } catch {
      until = 0;
    }
  }
  sharedFlagCache.set(k, { until, checkedAt: now });
  return until > now ? until : null;
}

/**
 * Menambah pemakaian `amount` pada anggaran bersama. Mengembalikan false bila anggaran jendela ini
 * sudah terlampaui (penolakan terakhir boleh sedikit melebihi batas; tidak berpengaruh bagi anggaran gratis).
 */
export async function consumeAmount(
  rawKey: string,
  amount: number,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const key = rawKey.slice(0, 120);
  const prisma = getPrismaClient();
  if (!prisma) {
    const now = Date.now();
    const cur = memory.get(key);
    const base = !cur || cur.resetAt <= now ? 0 : cur.count;
    const resetAt = !cur || cur.resetAt <= now ? now + windowMs : cur.resetAt;
    memory.set(key, { count: base + amount, resetAt });
    return base + amount <= limit;
  }
  try {
    const resetAt = new Date(Date.now() + windowMs);
    const rows = await prisma.$queryRaw<Array<{ count: number }>>`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
      VALUES (${key}, ${amount}, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimitBucket"."resetAt" <= NOW() THEN ${amount} ELSE "RateLimitBucket"."count" + ${amount} END,
        "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= NOW() THEN ${resetAt} ELSE "RateLimitBucket"."resetAt" END
      RETURNING "count"`;
    return Number(rows[0]?.count ?? amount) <= limit;
  } catch {
    // Penyimpanan bersama belum siap: izinkan, agar suara tidak mati total karena masalah pencatatan.
    return true;
  }
}
