import { NextRequest } from "next/server";
import { POST as triagePost } from "@/app/api/triage/route";

export const maxDuration = 30;

/**
 * PRD v1.4 Bagian 7 & 9.3 — POST /api/agents/chat
 * Menjalankan Lapis 0 (Deterministic Safety Guard) + Agen 1 (Check-in & Outreach Agent).
 * Mendukung streaming NDJSON dan bekerja baik untuk Mode Tamu maupun Mode Terhubung.
 */
export async function POST(req: NextRequest) {
  return triagePost(req);
}

