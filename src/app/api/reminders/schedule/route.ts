import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { reminderErrorResponse, readJson } from "@/lib/reminders/http";
import { scheduleFollowUp } from "@/lib/reminders/store";

const BodySchema = z.object({
  topics: z.array(z.string().max(40)).max(3).default([]),
  supportNeed: z.enum(["didengar", "seimbang", "solusi", "belum_jelas"]),
  // Catatan konteks singkat (bukan isi percakapan mentah).
  contextNote: z.string().trim().max(400).default(""),
});

/**
 * Menjadwalkan tindak lanjut Lira untuk esok hari setelah sesi selesai.
 * Diabaikan (tanpa error) bila pengguna belum mengaktifkan pengingat.
 */
export async function POST(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const parsed = BodySchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Data tindak lanjut tidak valid." },
      { status: 400 },
    );
  }

  try {
    const result = await scheduleFollowUp({ userId: auth.user.id, ...parsed.data });
    return NextResponse.json({
      scheduled: result.ok,
      ...(result.ok ? { dueAt: result.dueAt } : {}),
    });
  } catch (error) {
    return reminderErrorResponse(error);
  }
}
