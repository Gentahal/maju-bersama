import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { findTodayCheckIn } from "@/lib/checkin/today";
import {
  addStudentCheckIn,
  buildStudentWeeklyPatternSummary,
  deleteStudentCheckIn,
  getStudentCheckIns,
  listCaseTickets,
  updateStudentCheckIn,
} from "@/lib/db/connected-store";

const CreateCheckInSchema = z.object({
  moodScore: z.number().int().min(1).max(5),
  energyScore: z.number().int().min(1).max(5),
  triggers: z.array(z.string().max(40)).max(6),
  shortNote: z.string().max(280).optional(),
});

const UpdateCheckInSchema = z.object({
  id: z.string().min(1),
  moodScore: z.number().int().min(1).max(5).optional(),
  energyScore: z.number().int().min(1).max(5).optional(),
  triggers: z.array(z.string().max(40)).max(6).optional(),
  shortNote: z.string().max(280).nullable().optional(),
});

/**
 * PRD v1.4 F7 — Full CRUD (/api/student/checkins) di Neon PostgreSQL:
 * GET, POST (Create), PATCH (Update), DELETE (Delete) Check-in Harian 60 Detik
 * serta kalkulasi Pattern & Insights Agent.
 */
export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const [checkIns, tickets] = await Promise.all([
    getStudentCheckIns(auth.user.id),
    listCaseTickets({ studentId: auth.user.id }),
  ]);
  const patternSummary = buildStudentWeeklyPatternSummary(checkIns);

  return NextResponse.json(
    {
      user: auth.user,
      checkIns,
      patternSummary,
      tickets,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format check-in tidak valid." },
      { status: 400 },
    );
  }

  const parsed = CreateCheckInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errorCode: "VALIDATION_ERROR",
        message: "Pastikan skor suasana hati dan energi bernilai 1 sampai 5.",
      },
      { status: 400 },
    );
  }

  // Satu check-in per hari (WIB), ditegakkan juga di server.
  const existing = await getStudentCheckIns(auth.user.id);
  if (findTodayCheckIn(existing, new Date())) {
    return NextResponse.json(
      {
        errorCode: "ALREADY_CHECKED_IN",
        message: "Kamu sudah check-in hari ini. Check-in berikutnya bisa besok.",
      },
      { status: 409 },
    );
  }

  const created = await addStudentCheckIn({
    userId: auth.user.id,
    ...parsed.data,
  });
  const checkIns = await getStudentCheckIns(auth.user.id);
  const patternSummary = buildStudentWeeklyPatternSummary(checkIns);

  return NextResponse.json(
    {
      created,
      checkIns,
      patternSummary,
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format pembaruan tidak valid." },
      { status: 400 },
    );
  }

  const parsed = UpdateCheckInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Data check-in tidak valid." },
      { status: 400 },
    );
  }

  const updated = await updateStudentCheckIn({
    userId: auth.user.id,
    ...parsed.data,
  });
  if (!updated) {
    return NextResponse.json(
      { errorCode: "NOT_FOUND", message: "Catatan check-in tidak ditemukan." },
      { status: 404 },
    );
  }

  const checkIns = await getStudentCheckIns(auth.user.id);
  const patternSummary = buildStudentWeeklyPatternSummary(checkIns);

  return NextResponse.json(
    {
      updated,
      checkIns,
      patternSummary,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const checkInId = req.nextUrl.searchParams.get("id");
  if (!checkInId) {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Parameter id check-in wajib diisi." },
      { status: 400 },
    );
  }

  const deleted = await deleteStudentCheckIn({
    id: checkInId,
    userId: auth.user.id,
  });
  if (!deleted) {
    return NextResponse.json(
      { errorCode: "NOT_FOUND", message: "Catatan check-in tidak ditemukan." },
      { status: 404 },
    );
  }

  const checkIns = await getStudentCheckIns(auth.user.id);
  const patternSummary = buildStudentWeeklyPatternSummary(checkIns);

  return NextResponse.json(
    {
      deleted: true,
      checkIns,
      patternSummary,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
