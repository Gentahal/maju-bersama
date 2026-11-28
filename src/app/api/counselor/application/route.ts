import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { getApplicationByUserId, resubmitApplication } from "@/lib/db/counselor-application-store";
import { ApplicationProfileSchema } from "@/lib/schemas/counselor-application";

const NO_STORE = { "Cache-Control": "no-store" };

/** GET: status lamaran milik akun psikolog yang sedang masuk (boleh sebelum disetujui). */
export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["COUNSELOR"], { allowUnverifiedCounselor: true });
  if (!auth.ok) return auth.response;

  const application = await getApplicationByUserId(auth.user.id);
  // Tanpa lamaran = akun lama yang sudah terverifikasi.
  return NextResponse.json({ application, verifiedLegacy: !application }, { headers: NO_STORE });
}

/** PUT: perbaiki dan kirim ulang lamaran (hanya saat menunggu atau diminta revisi). */
export async function PUT(req: NextRequest) {
  const auth = await requireRole(req, ["COUNSELOR"], { allowUnverifiedCounselor: true });
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format data tidak valid." },
      { status: 400 },
    );
  }
  const parsed = ApplicationProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errorCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Data lamaran belum lengkap.",
      },
      { status: 400 },
    );
  }

  const result = await resubmitApplication(auth.user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      {
        errorCode: result.errorCode,
        message:
          result.errorCode === "LOCKED"
            ? "Lamaran ini tidak bisa diubah pada status sekarang."
            : "Lamaran tidak ditemukan.",
      },
      { status: result.errorCode === "LOCKED" ? 409 : 404 },
    );
  }
  return NextResponse.json({ application: result.application }, { headers: NO_STORE });
}
