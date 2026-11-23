import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StorySheetSchema } from "@/lib/schemas/story";
import {
  createCaseTicket,
  deleteCaseTicket,
  getActivePolicyConfig,
  listCaseTickets,
} from "@/lib/db/connected-store";
import { requireRole } from "@/lib/auth/session";
import { resolveTicketTriageLevels } from "@/lib/triage/ticket-level";
import { getCounselorProfile } from "@/lib/counselors/directory";
import { filterTicketsForCounselor } from "@/lib/counselors/visibility";

const TriageLevelInput = z.enum(["RINGAN", "PROFESIONAL", "KRISIS"]);

const CreateTicketSchema = z.object({
  storySheet: StorySheetSchema,
  studentAlias: z.string().max(120).optional(),
  aiTriageLevel: TriageLevelInput.default("PROFESIONAL"),
  // Sinyal krisis sesi dari klien hanya boleh MENAIKKAN level, tidak pernah menurunkan.
  sessionCrisisSignal: z.enum(["none", "ambiguous", "explicit"]).optional(),
  allowRawTranscript: z.boolean().optional(),
  // PRD v1.6: psikolog/konselor pilihan pengguna (kosong = antrean umum) & mode konsultasi
  counselorProfileId: z.string().max(80).nullable().optional(),
  consultMode: z.enum(["daring", "luring"]).nullable().optional(),
  // Selaras dengan batas chat (ChatHistoryRequestSchema: 200 pesan × 3000 karakter)
  rawTranscript: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(3000),
      }),
    )
    .max(200)
    .optional(),
});

/**
 * GET /api/tickets
 * - COUNSELOR: Melihat seluruh antrean tiket yang diurutkan berdasarkan urgensi triase dari Neon PostgreSQL.
 * - STUDENT: Hanya melihat tiket miliknya sendiri.
 * - ADMIN: Ditolak (403) sesuai PRD Bagian 10 (Admin hanya melihat agregat anonim, bukan Lembar Cerita individu).
 */
export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT", "COUNSELOR"]);
  if (!auth.ok) return auth.response;

  const tickets =
    auth.user.role === "COUNSELOR"
      ? filterTicketsForCounselor(await listCaseTickets(), auth.user.id)
      : await listCaseTickets({ studentId: auth.user.id });

  return NextResponse.json(
    { tickets },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * POST /api/tickets (PRD v1.5 F4 & 9.3)
 * Mengirimkan Lembar Cerita ke antrean Service Desk Psikolog & Konselor di Neon PostgreSQL.
 */
export async function POST(req: NextRequest) {
  // Hanya Pengguna (STUDENT) yang mengirim Lembar Cerita ke antrean.
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;
  const { user } = auth;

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

  const requestedProfileId = parsed.data.counselorProfileId ?? null;
  const profile = getCounselorProfile(requestedProfileId);
  if (requestedProfileId && !profile) {
    return NextResponse.json(
      { errorCode: "COUNSELOR_NOT_FOUND", message: "Psikolog/konselor yang dipilih tidak tersedia." },
      { status: 400 },
    );
  }
  const consultMode = parsed.data.consultMode ?? null;
  if (profile && consultMode && !profile.mode.includes(consultMode)) {
    return NextResponse.json(
      {
        errorCode: "MODE_NOT_SUPPORTED",
        message: `${profile.nama} tidak melayani sesi ${consultMode === "daring" ? "daring" : "tatap muka"}.`,
      },
      { status: 400 },
    );
  }

  // Muat kata kunci krisis aktif (termasuk tambahan Admin) sebelum pemindaian Lapis 0.
  await getActivePolicyConfig();
  const { aiLevel, finalLevel } = resolveTicketTriageLevels({
    clientAiLevel: parsed.data.aiTriageLevel,
    sessionCrisisSignal: parsed.data.sessionCrisisSignal,
    storySheet: parsed.data.storySheet,
    rawTranscript: parsed.data.rawTranscript,
  });

  const ticket = await createCaseTicket({
    studentId: user.id,
    studentAlias: parsed.data.studentAlias,
    studentFaculty: user.faculty,
    aiTriageLevel: aiLevel,
    finalTriageLevel: finalLevel,
    isOverridden: finalLevel !== aiLevel,
    storySheetJson: parsed.data.storySheet,
    allowRawTranscript: parsed.data.allowRawTranscript,
    rawTranscript: parsed.data.rawTranscript,
    counselorProfileId: profile?.id ?? null,
    consultMode,
  });

  return NextResponse.json(
    { ticket },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * DELETE /api/tickets?id=TCK-...
 * Menghapus atau menarik kembali tiket konseling dari Neon PostgreSQL.
 */
export async function DELETE(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT", "COUNSELOR"]);
  if (!auth.ok) return auth.response;

  const ticketId = req.nextUrl.searchParams.get("id");
  if (!ticketId) {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Parameter id tiket wajib diisi." },
      { status: 400 },
    );
  }

  const deleted = await deleteCaseTicket({
    ticketId,
    requesterId: auth.user.id,
    requesterRole: auth.user.role,
  });

  if (!deleted) {
    return NextResponse.json(
      { errorCode: "NOT_FOUND", message: "Tiket tidak ditemukan." },
      { status: 404 },
    );
  }

  const tickets =
    auth.user.role === "COUNSELOR"
      ? filterTicketsForCounselor(await listCaseTickets(), auth.user.id)
      : await listCaseTickets({ studentId: auth.user.id });

  return NextResponse.json(
    { deleted: true, tickets },
    { headers: { "Cache-Control": "no-store" } },
  );
}
