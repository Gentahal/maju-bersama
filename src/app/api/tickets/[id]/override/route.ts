import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import {
  deleteCaseTicket,
  overrideAndUpdateTicket,
} from "@/lib/db/connected-store";

const OverrideTicketSchema = z.object({
  finalTriageLevel: z.enum(["RINGAN", "PROFESIONAL", "KRISIS"]).optional(),
  status: z.enum(["BARU", "DITINJAU", "DIJADWALKAN", "SELESAI"]).optional(),
  counselorNotes: z.string().max(1000).optional(),
});

/**
 * PRD v1.4 F8 & 9.3 — PATCH & DELETE /api/tickets/[id]/override
 * Endpoint khusus Konselor (RBAC: COUNSELOR) untuk melakukan Human-in-the-Loop Override
 * pada level triase AI, memperbarui status tiket, menyimpan catatan tindak lanjut, atau menghapus tiket.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(req, ["COUNSELOR"]);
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

  const updated = await overrideAndUpdateTicket({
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

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(req, ["COUNSELOR"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const deleted = await deleteCaseTicket({
    ticketId: id,
    requesterId: auth.user.id,
    requesterRole: auth.user.role,
  });

  if (!deleted) {
    return NextResponse.json(
      { errorCode: "NOT_FOUND", message: "Tiket tidak ditemukan." },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { deleted: true, ticketId: id },
    { headers: { "Cache-Control": "no-store" } },
  );
}
