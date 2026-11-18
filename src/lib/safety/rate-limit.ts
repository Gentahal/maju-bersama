/**
 * Ephemeral in-memory rate limiting per session/IP to prevent abuse and
 * quota exhaustion without writing persistent user records or conversation logs (PRD 7.5 & 16).
 */
interface BucketEntry {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;

const memoryBuckets = new Map<string, BucketEntry>();

export function getMaxUserTurnsPerSession(): number {
  const raw = Number(process.env.SESSION_MAX_USER_MESSAGES ?? 12);
  if (!Number.isFinite(raw) || raw < 4 || raw > 30) {
    return 12;
  }
  return Math.floor(raw);
}

export function checkEphemeralRateLimit(identifier: string): {
  allowed: boolean;
  remaining: number;
} {
  const now = Date.now();
  const key = identifier.slice(0, 64) || "anonymous";
  const current = memoryBuckets.get(key);

  if (!current || current.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - 1 };
  }

  if (current.count >= MAX_REQUESTS_PER_WINDOW) {
    return { allowed: false, remaining: 0 };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, MAX_REQUESTS_PER_WINDOW - current.count),
  };
}
