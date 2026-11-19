import { NextResponse } from "next/server";
import {
  getActivePolicyConfig,
  getManagedServices,
} from "@/lib/db/connected-store";

/**
 * GET /api/services
 * Menyediakan daftar layanan direktori Bandung terkini & pustaka langkah mandiri aktif
 * yang telah dikelola atau diverifikasi oleh Admin (PRD v1.4 F5 & F9).
 */
export async function GET() {
  const services = getManagedServices();
  const policyConfig = getActivePolicyConfig();

  return NextResponse.json(
    {
      services,
      selfCareLibrary: policyConfig.selfCareLibrary,
      policyVersion: policyConfig.version,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

