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
    { headers: { "Cache-Control": "no-store" } },
  );
}
