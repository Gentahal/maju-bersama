import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { reviewApplication } from "@/lib/db/counselor-application-store";
import { ReviewDecisionSchema } from "@/lib/schemas/counselor-application";

type RouteContext = { params: Promise<{ id: string }> };

const ERROR_MESSAGES = {
  NOT_FOUND: "Lamaran tidak ditemukan.",
  INVALID_TRANSITION: "Keputusan ini tidak bisa diterapkan pada status lamaran sekarang.",
  SIPP_EXPIRED: "Izin praktik pada lamaran ini sudah kedaluwarsa, jadi tidak bisa disetujui.",
} as const;

/** PATCH: keputusan admin (tinjau, setujui, revisi, tolak, tangguhkan, aktifkan kembali). */
export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireRole(req, ["ADMIN"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format keputusan tidak valid." },
      { status: 400 },
    );
  }
  const parsed = ReviewDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errorCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Keputusan belum lengkap.",
      },
      { status: 400 },
    );
  }

  const result = await reviewApplication({
    id,
    reviewerId: auth.user.id,
    decision: parsed.data,
  });
  if (!result.ok) {
    return NextResponse.json(
      { errorCode: result.errorCode, message: ERROR_MESSAGES[result.errorCode] },
      { status: result.errorCode === "NOT_FOUND" ? 404 : 409 },
    );
  }
  return NextResponse.json(
    { application: result.application },
    { headers: { "Cache-Control": "no-store" } },
  );
}
