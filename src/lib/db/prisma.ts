import { PrismaClient } from "@prisma/client";

function isTransientClosedConnectionError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
  const message =
    "message" in error ? String((error as { message?: unknown }).message ?? "") : "";

  return (
    code === "P1017" ||
    code === "P1001" ||
    /Error\s*\{\s*kind:\s*Closed\b/i.test(message) ||
    /Server has closed the connection/i.test(message) ||
    /Connection reset by peer/i.test(message)
  );
}

/**
 * Menambahkan parameter aman untuk Neon PostgreSQL Serverless (-pooler / PgBouncer)
 * agar kompatibel dengan prepared statements, tidak timeout saat cold-start (scale-to-zero),
 * dan membatasi jumlah koneksi idle yang mengendap di development.
 */
export function buildNormalizedDatabaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const isNeonPooler =
      parsed.hostname.includes("-pooler.") &&
      parsed.hostname.endsWith(".neon.tech");

    if (isNeonPooler) {
      if (!parsed.searchParams.has("pgbouncer")) {
        parsed.searchParams.set("pgbouncer", "true");
      }
      if (!parsed.searchParams.has("connect_timeout")) {
        parsed.searchParams.set("connect_timeout", "15");
      }
      if (!parsed.searchParams.has("pool_timeout")) {
        parsed.searchParams.set("pool_timeout", "20");
      }
      if (!parsed.searchParams.has("connection_limit")) {
        parsed.searchParams.set(
          "connection_limit",
          process.env.NODE_ENV === "development" ? "3" : "5",
        );
      }
    }

    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function createPrismaClient(databaseUrl: string) {
  const baseClient = new PrismaClient({
    datasources: {
      db: { url: databaseUrl },
    },
    log:
      process.env.NODE_ENV === "development"
        ? [
            { emit: "event", level: "error" },
            { emit: "event", level: "warn" },
          ]
        : [{ emit: "event", level: "error" }],
  });

  baseClient.$on("error", (event) => {
    // Neon serverless memutus koneksi idle saat scale-to-zero; Prisma otomatis reconnect
    // pada query berikutnya sehingga log socket tertutup yang berulang ini tidak perlu membanjiri terminal.
    if (/Error\s*\{\s*kind:\s*Closed\b/i.test(event.message)) {
      return;
    }
    console.error("[prisma:error]", event.message);
  });

  if (process.env.NODE_ENV === "development") {
    baseClient.$on("warn", (event) => {
      console.warn("[prisma:warn]", event.message);
    });
  }

  return baseClient.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          try {
            return await query(args);
          } catch (error) {
            if (isTransientClosedConnectionError(error)) {
              await new Promise((resolve) => setTimeout(resolve, 300));
              return query(args);
            }
            throw error;
          }
        },
      },
    },
  });
}

export type AppPrismaClient = ReturnType<typeof createPrismaClient>;

declare global {
  var __jcPrismaClient: AppPrismaClient | undefined;
  var __jcPrismaUrl: string | undefined;
}

/**
 * Mengecek apakah DATABASE_URL PostgreSQL telah dikonfigurasi di environment.
 */
export function isPostgresConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(
    url && (url.startsWith("postgresql://") || url.startsWith("postgres://")),
  );
}

/**
 * Singleton PrismaClient untuk Mode Terhubung (PRD v1.4 Bagian 9.1 & 9.2).
 * Hanya diinisialisasi saat DATABASE_URL tersedia, sementara Mode Tamu tetap 100% stateless.
 */
export function getPrismaClient(): AppPrismaClient | null {
  if (!isPostgresConfigured()) {
    return null;
  }

  const rawUrl = process.env.DATABASE_URL!.trim();
  const normalizedUrl = buildNormalizedDatabaseUrl(rawUrl);

  if (
    !globalThis.__jcPrismaClient ||
    globalThis.__jcPrismaUrl !== normalizedUrl
  ) {
    globalThis.__jcPrismaClient = createPrismaClient(normalizedUrl);
    globalThis.__jcPrismaUrl = normalizedUrl;
  }

  return globalThis.__jcPrismaClient;
}
