import { NextResponse } from "next/server";
import {
  getActivePolicyConfig,
  getManagedServices,
} from "@/lib/db/connected-store";

/**
 * GET /api/services
 * Menyediakan daftar layanan direktori Bandung terkini & pustaka langkah mandiri aktif
 * langsung dari Neon PostgreSQL (yang dikelola atau diverifikasi oleh Admin).
 */
export async function GET() {
  const [services, policyConfig] = await Promise.all([
    getManagedServices(),
    getActivePolicyConfig(),
  ]);

  return NextResponse.json(
    {
      services,
      selfCareLibrary: policyConfig.selfCareLibrary,
      policyVersion: policyConfig.version,
    },
    {
      // Daftar jarang berubah: cache bersama 1 menit di CDN, lalu sajikan versi lama sambil menyegarkan.
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    },
  );
}
