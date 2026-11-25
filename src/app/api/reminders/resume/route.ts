import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { reminderErrorResponse, readJson } from "@/lib/reminders/http";
import { resumeFollowUp } from "@/lib/reminders/store";

const BodySchema = z.object({ token: z.string().min(16).max(128) });

/** Membuka konteks tindak lanjut dari tautan WhatsApp (hanya untuk pemilik tautan). */
export async function POST(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const parsed = BodySchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Tautan tidak valid." },
      { status: 400 },
    );
  }

  try {
    const followUp = await resumeFollowUp(auth.user.id, parsed.data.token);
    if (!followUp) {
      return NextResponse.json(
        {
          errorCode: "NOT_FOUND",
          message: "Tautan ini sudah tidak berlaku atau bukan milik akun ini.",
        },
        { status: 404 },
      );
    }
    return NextResponse.json({
      topics: followUp.topics,
      supportNeed: followUp.supportNeed,
      contextNote: followUp.contextNote,
    });
  } catch (error) {
    return reminderErrorResponse(error);
  }
}
