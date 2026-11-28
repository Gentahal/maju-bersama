import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { runMaintenance } from "@/lib/maintenance";

export const maxDuration = 30;

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return process.env.NODE_ENV !== "production";
  const provided = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Pembersihan harian otomatis (Vercel Cron, lihat vercel.json). Dilindungi CRON_SECRET. */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ errorCode: "UNAUTHORIZED" }, { status: 401 });
  }
  try {
    const summary = await runMaintenance();
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    console.error("[maintenance] gagal:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
