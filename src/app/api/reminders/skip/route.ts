import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { reminderErrorResponse } from "@/lib/reminders/http";
import { skipReminderOnboarding } from "@/lib/reminders/store";

/** Pengguna memilih "lewati dulu" pada onboarding pengingat. */
export async function POST(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;
  try {
    await skipReminderOnboarding(auth.user.id);
    return NextResponse.json({ skipped: true });
  } catch (error) {
    return reminderErrorResponse(error);
  }
}
