import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StorySheetSchema } from "@/lib/schemas/story";
import {
  createCaseTicket,
  listCaseTickets,
  type DbTriageLevel,
} from "@/lib/db/connected-store";
import { getSessionUserFromRequest, requireRole } from "@/lib/auth/session";

const CreateTicketSchema = z.object({
  storySheet: StorySheetSchema,
  studentAlias: z.string().max(120).optional(),
  aiTriageLevel: z.enum(["RINGAN", "PROFESIONAL", "KRISIS"]).default("PROFESIONAL"),
  finalTriageLevel: z.enum(["RINGAN", "PROFESIONAL", "KRISIS"]).optional(),
  isOverridden: z.boolean().optional(),
  allowRawTranscript: z.boolean().optional(),
  rawTranscript: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      }),
    )
    .max(30)
    .optional(),
});

/**
 * GET /api/tickets
 * - COUNSELOR: Melihat seluruh antrean tiket yang diurutkan berdasarkan urgensi triase.
 * - STUDENT: Hanya melihat tiket miliknya sendiri.
 * - ADMIN: Ditolak (403) sesuai PRD Bagian 10 (Admin hanya melihat agregat anonim, bukan Lembar Cerita individu).
 */
export async function GET(req: NextRequest) {
  const auth = requireRole(req, ["STUDENT", "COUNSELOR"]);
  if (!auth.ok) return auth.response;

  const tickets =
    auth.user.role === "COUNSELOR"
      ? listCaseTickets()
      : listCaseTickets({ studentId: auth.user.id });

  return NextResponse.json(
    { tickets },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * POST /api/tickets (PRD v1.4 F4 & 9.3)
 * Mengirimkan Lembar Cerita ke antrean Service Desk Konselor Kampus.
 */
export async function POST(req: NextRequest) {
  const user = getSessionUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      {
        errorCode: "UNAUTHENTICATED",
        message:
          "Masuk ke Mode Terhubung (Akun Mahasiswa) terlebih dahulu untuk mengirim Lembar Cerita ke antrean Konselor Kampus.",
      },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format tiket tidak valid." },
      { status: 400 },
    );
  }

  const parsed = CreateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errorCode: "VALIDATION_ERROR",
        message: "Data Lembar Cerita belum lengkap atau tidak valid.",
      },
      { status: 400 },
    );
  }

  const aiLevel: DbTriageLevel = parsed.data.aiTriageLevel;
  const finalLevel: DbTriageLevel = parsed.data.finalTriageLevel ?? aiLevel;

  const ticket = createCaseTicket({
    studentId: user.id,
    studentAlias: parsed.data.studentAlias,
    studentFaculty: user.faculty,
    aiTriageLevel: aiLevel,
    finalTriageLevel: finalLevel,
    isOverridden: parsed.data.isOverridden ?? finalLevel !== aiLevel,
    storySheetJson: parsed.data.storySheet,
    allowRawTranscript: parsed.data.allowRawTranscript,
    rawTranscript: parsed.data.rawTranscript,
  });

  return NextResponse.json(
    { ticket },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}

