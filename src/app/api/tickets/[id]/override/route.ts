import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { overrideAndUpdateTicket } from "@/lib/db/connected-store";

const OverrideTicketSchema = z.object({
  finalTriageLevel: z.enum(["RINGAN", "PROFESIONAL", "KRISIS"]).optional(),
  status: z.enum(["BARU", "DITINJAU", "DIJADWALKAN", "SELESAI"]).optional(),
  counselorNotes: z.string().max(1000).optional(),
});

/**
 * PRD v1.4 F8 & 9.3 — PATCH /api/tickets/[id]/override
 * Endpoint khusus Konselor (RBAC: COUNSELOR) untuk melakukan Human-in-the-Loop Override
 * pada level triase AI, memperbarui status tiket, dan menyimpan catatan tindak lanjut.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = requireRole(req, ["COUNSELOR"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format pembaruan tidak valid." },
      { status: 400 },
    );
  }

  const parsed = OverrideTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errorCode: "VALIDATION_ERROR",
        message: "Parameter override atau status tiket tidak valid.",
      },
      { status: 400 },
    );
  }

  const updated = overrideAndUpdateTicket({
    ticketId: id,
    counselorId: auth.user.id,
    ...parsed.data,
  });

  if (!updated) {
    return NextResponse.json(
      { errorCode: "NOT_FOUND", message: "Tiket tidak ditemukan." },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { ticket: updated },
    { headers: { "Cache-Control": "no-store" } },
  );
}

