import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import {
  addManagedService,
  deleteManagedService,
  deleteSelfCareStep,
  getActivePolicyConfig,
  getAnonymousAdminInsights,
  getManagedServices,
  updateActivePolicyConfig,
  updateServiceVerificationDate,
} from "@/lib/db/connected-store";

const SelfCareStepSchema = z.object({
  id: z.string().min(1).max(80),
  judul: z.string().min(1).max(120),
  kategori: z.string().min(1).max(80),
  durasi: z.string().min(1).max(60),
  ringkasan: z.string().min(1).max(400),
  langkah: z.array(z.string().min(1)).min(1),
  cocokUntuk: z.array(z.string().min(1)).default(["stres ringan"]),
  strategi: z.string().max(40).optional(),
});

const AdminUpdateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_policy"),
    version: z.string().min(1).max(60),
    reviewerName: z.string().min(1).max(120),
    reviewedAt: z.string().min(4).max(30),
    explicitCrisis: z.array(z.string()).min(1),
    ambiguousCrisis: z.array(z.string()).min(1),
    selfCareLibrary: z.array(SelfCareStepSchema).optional(),
  }),
  z.object({
    action: z.literal("delete_self_care_step"),
    stepId: z.string().min(1),
  }),
  z.object({
    action: z.literal("verify_service"),
    serviceId: z.string().min(1),
    tanggalVerifikasi: z.string().min(8).max(20),
  }),
  z.object({
    action: z.literal("add_service"),
    nama: z.string().min(2).max(160),
    jenis: z.enum([
      "konselor_kampus",
      "puskesmas",
      "psikolog",
      "layanan_krisis",
    ]),
    alamat: z.string().min(2).max(240),
    kota: z.string().min(2).max(80).default("Bandung"),
    biaya: z.enum(["gratis", "bpjs", "berbayar"]),
    mode: z.enum(["daring", "luring", "keduanya"]),
    kebutuhan: z
      .array(z.enum(["ingin_didengar", "ingin_konsultasi", "butuh_segera"]))
      .min(1),
    kontak: z.string().max(80).nullable().optional(),
    whatsapp: z.string().max(40).nullable().optional(),
    url: z.string().max(240).nullable().optional(),
    jam: z.string().min(2).max(120),
    catatan: z.string().min(2).max(400),
    sumber: z.string().min(2).max(160),
    tanggalVerifikasi: z.string().max(20).optional(),
  }),
  z.object({
    action: z.literal("delete_service"),
    serviceId: z.string().min(1),
  }),
]);

/**
 * PRD v1.4 F9, Bagian 9.3 & 10 — GET & PATCH /api/admin/insights
 * Mengambil analitik agregat anonim dari Pattern & Insights Agent beserta CRUD PolicyConfig & Direktori Layanan di Neon PostgreSQL.
 * Hanya dapat diakses oleh peran ADMIN (RBAC).
 */
export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["ADMIN"]);
  if (!auth.ok) return auth.response;

  const [insights, policyConfig, services] = await Promise.all([
    getAnonymousAdminInsights(),
    getActivePolicyConfig(),
    getManagedServices(),
  ]);

  return NextResponse.json(
    {
      insights,
      policyConfig,
      services,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(req, ["ADMIN"]);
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

  const parsed = AdminUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Input admin tidak valid." },
      { status: 400 },
    );
  }

  if (parsed.data.action === "update_policy") {
    const updatedPolicy = await updateActivePolicyConfig(parsed.data);
    return NextResponse.json(
      { policyConfig: updatedPolicy },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (parsed.data.action === "delete_self_care_step") {
    const updatedPolicy = await deleteSelfCareStep(parsed.data.stepId);
    return NextResponse.json(
      { policyConfig: updatedPolicy },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (parsed.data.action === "add_service") {
    const created = await addManagedService({
      ...parsed.data,
      tanggal_verifikasi: parsed.data.tanggalVerifikasi,
    });
    const services = await getManagedServices();
    return NextResponse.json(
      { service: created, services },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (parsed.data.action === "delete_service") {
    const deleted = await deleteManagedService(parsed.data.serviceId);
    if (!deleted) {
      return NextResponse.json(
        { errorCode: "NOT_FOUND", message: "Entri layanan tidak ditemukan." },
        { status: 404 },
      );
    }
    const services = await getManagedServices();
    return NextResponse.json(
      { deleted: true, services },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const updatedService = await updateServiceVerificationDate(
    parsed.data.serviceId,
    parsed.data.tanggalVerifikasi,
  );
  if (!updatedService) {
    return NextResponse.json(
      { errorCode: "NOT_FOUND", message: "Entri layanan tidak ditemukan." },
      { status: 404 },
    );
  }

  const services = await getManagedServices();
  return NextResponse.json(
    { service: updatedService, services },
    { headers: { "Cache-Control": "no-store" } },
  );
}
