import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getPrismaClient } from "@/lib/db/prisma";

/**
 * Token sekali pakai untuk reset kata sandi dan verifikasi email.
 * Token mentah hanya ada di tautan email; yang disimpan hanya hash SHA-256-nya.
 * Memakai PostgreSQL (Prisma) bila tersedia, selain itu berkas JSON lokal untuk pengembangan.
 */
export type EmailTokenPurpose = "RESET" | "VERIFY";

export const RESET_TTL_MS = 30 * 60_000;
export const VERIFY_TTL_MS = 3 * 24 * 60 * 60_000;

interface StoredToken {
  userId: string;
  purpose: EmailTokenPurpose;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
}

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

function localFile(): string {
  const base = process.env.VERCEL
    ? path.join(os.tmpdir(), "lira")
    : path.join(process.cwd(), ".data");
  return path.join(base, "email-tokens.json");
}

function loadLocal(): StoredToken[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(localFile(), "utf8")) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredToken[]) : [];
  } catch {
    return [];
  }
}

function saveLocal(rows: StoredToken[]): void {
  try {
    fs.mkdirSync(path.dirname(localFile()), { recursive: true });
    fs.writeFileSync(localFile(), JSON.stringify(rows));
  } catch {
    /* filesystem baca-saja di serverless */
  }
}

/** Membuat token baru; token lama yang belum dipakai untuk tujuan yang sama dibatalkan. */
export async function issueEmailToken(
  userId: string,
  purpose: EmailTokenPurpose,
  ttlMs: number = purpose === "RESET" ? RESET_TTL_MS : VERIFY_TTL_MS,
): Promise<string> {
  const raw = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(raw);
  const expiresAt = new Date(Date.now() + ttlMs);
  const now = new Date();

  const prisma = process.env.VITEST ? null : getPrismaClient();
  if (prisma) {
    await prisma.emailToken.updateMany({
      where: { userId, purpose, usedAt: null },
      data: { usedAt: now },
    });
    await prisma.emailToken.create({ data: { userId, purpose, tokenHash, expiresAt } });
    return raw;
  }

  const rows = loadLocal().map((t) =>
    t.userId === userId && t.purpose === purpose && !t.usedAt
      ? { ...t, usedAt: now.toISOString() }
      : t,
  );
  rows.push({ userId, purpose, tokenHash, expiresAt: expiresAt.toISOString(), usedAt: null });
  saveLocal(rows.slice(-500));
  return raw;
}

/** Memakai token (sekali). Mengembalikan id pengguna bila token sah, belum dipakai, dan belum kedaluwarsa. */
export async function consumeEmailToken(
  raw: string,
  purpose: EmailTokenPurpose,
): Promise<string | null> {
  if (!raw || raw.length < 20 || raw.length > 200) return null;
  const tokenHash = hashToken(raw);
  const now = new Date();

  const prisma = process.env.VITEST ? null : getPrismaClient();
  if (prisma) {
    // updateMany bersyarat membuat pemakaian atomik: hanya satu permintaan yang bisa menang.
    const res = await prisma.emailToken.updateMany({
      where: { tokenHash, purpose, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (res.count === 0) return null;
    const row = await prisma.emailToken.findUnique({ where: { tokenHash } });
    return row?.userId ?? null;
  }

  const rows = loadLocal();
  const index = rows.findIndex(
    (t) =>
      t.tokenHash === tokenHash &&
      t.purpose === purpose &&
      !t.usedAt &&
      Date.parse(t.expiresAt) > now.getTime(),
  );
  if (index < 0) return null;
  rows[index] = { ...rows[index], usedAt: now.toISOString() };
  saveLocal(rows);
  return rows[index].userId;
}
