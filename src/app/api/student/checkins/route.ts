import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import {
  addStudentCheckIn,
  buildStudentWeeklyPatternSummary,
  getStudentCheckIns,
  listCaseTickets,
} from "@/lib/db/connected-store";

const CreateCheckInSchema = z.object({
  moodScore: z.number().int().min(1).max(5),
  energyScore: z.number().int().min(1).max(5),
  triggers: z.array(z.string().max(40)).max(6),
  shortNote: z.string().max(280).optional(),
});

/**
 * PRD v1.4 F7 — GET & POST /api/student/checkins
 * Mengambil dan menyimpan Check-in Harian 60 Detik serta menjalankan Pattern & Insights Agent
 * untuk menghasilkan ringkasan pola mingguan non-klinis bagi mahasiswa terhubung.
 */
export async function GET(req: NextRequest) {
  const auth = requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const checkIns = getStudentCheckIns(auth.user.id);
  const patternSummary = buildStudentWeeklyPatternSummary(checkIns);
  const tickets = listCaseTickets({ studentId: auth.user.id });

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
  const auth = requireRole(req, ["STUDENT"]);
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

  const created = addStudentCheckIn({
    userId: auth.user.id,
    ...parsed.data,
  });
  const checkIns = getStudentCheckIns(auth.user.id);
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

