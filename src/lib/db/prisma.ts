import { PrismaClient } from "@prisma/client";

declare global {
  var __jcPrismaClient: PrismaClient | undefined;
}

/**
 * Mengecek apakah DATABASE_URL PostgreSQL telah dikonfigurasi di environment.
 */
export function isPostgresConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && (url.startsWith("postgresql://") || url.startsWith("postgres://")));
}

/**
 * Singleton PrismaClient untuk Mode Terhubung (PRD v1.4 Bagian 9.1 & 9.2).
 * Hanya diinisialisasi saat DATABASE_URL tersedia, sementara Mode Tamu tetap 100% stateless.
 */
export function getPrismaClient(): PrismaClient | null {
  if (!isPostgresConfigured()) {
    return null;
  }

  if (!globalThis.__jcPrismaClient) {
    globalThis.__jcPrismaClient = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }

  return globalThis.__jcPrismaClient;
}

