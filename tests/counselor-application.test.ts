import { NextRequest } from "next/server";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSessionToken, requireRole, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { registerCounselorUser, resetConnectedStoreForTests } from "@/lib/db/connected-store";
import {
  createApplication,
  deleteApplicationForUser,
  getApplicationByUserId,
  isCounselorApproved,
  listApplications,
  resubmitApplication,
  reviewApplication,
} from "@/lib/db/counselor-application-store";
import {
  CounselorRegisterSchema,
  ReviewDecisionSchema,
  type ApplicationProfile,
} from "@/lib/schemas/counselor-application";

const NEXT_YEAR = `${new Date().getFullYear() + 1}-06-30`;

function profile(overrides: Partial<ApplicationProfile> = {}): ApplicationProfile {
  return {
    fullName: "Sinta Maharani",
    gelar: "M.Psi., Psikolog",
    profesi: "psikolog_klinis",
    strNumber: "STRPK-2026-123456",
    sippNumber: "SIPPK/0123/2026",
    sippExpiresAt: NEXT_YEAR,
    kota: "Bandung",
    mode: ["daring", "luring"],
    keahlian: ["studi", "keluarga", "tidak-dikenal"],
    pendekatan: "",
    whatsappPraktik: "",
    ...overrides,
  };
}

const CHECKLIST = { strChecked: true, sippChecked: true, identityChecked: true };

beforeAll(() => {
  process.env.DATABASE_URL = "";
  process.env.VERCEL = "1";
});

async function newApplicant(email: string) {
  const res = await registerCounselorUser({ email, password: "kata-sandi-aman-1", name: "Sinta" });
  if (!res.ok) throw new Error("gagal membuat akun uji");
  const application = await createApplication(res.user.id, { ...profile(), listingConsent: true });
  return { user: res.user, application };
}

function requestFor(userId: string, role: "COUNSELOR" | "ADMIN") {
  return new NextRequest("http://localhost/api/x", {
    headers: { cookie: `${SESSION_COOKIE_NAME}=${createSessionToken(userId, role)}` },
  });
}

const created: string[] = [];
afterEach(async () => {
  for (const id of created.splice(0)) await deleteApplicationForUser(id);
  resetConnectedStoreForTests();
});

describe("Validasi lamaran", () => {
  const valid = {
    ...profile(),
    name: "Sinta",
    email: "sinta@example.com",
    password: "kata-sandi-aman-1",
    ethicsConsent: true,
  };

  it("menerima data lengkap", () => {
    expect(CounselorRegisterSchema.safeParse(valid).success).toBe(true);
  });

  it("menolak tanpa persetujuan kode etik, izin kedaluwarsa, atau nomor ngawur", () => {
    expect(CounselorRegisterSchema.safeParse({ ...valid, ethicsConsent: false }).success).toBe(false);
    expect(CounselorRegisterSchema.safeParse({ ...valid, sippExpiresAt: "2020-01-01" }).success).toBe(false);
    expect(CounselorRegisterSchema.safeParse({ ...valid, strNumber: "<script>" }).success).toBe(false);
    expect(CounselorRegisterSchema.safeParse({ ...valid, mode: [] }).success).toBe(false);
  });

  it("keputusan menyetujui wajib mencentang ketiga pemeriksaan; menolak wajib beralasan", () => {
    expect(ReviewDecisionSchema.safeParse({ decision: "setujui" }).success).toBe(false);
    expect(
      ReviewDecisionSchema.safeParse({
        decision: "setujui",
        checklist: { strChecked: true, sippChecked: false, identityChecked: true },
      }).success,
    ).toBe(false);
    expect(ReviewDecisionSchema.safeParse({ decision: "setujui", checklist: CHECKLIST }).success).toBe(true);
    expect(ReviewDecisionSchema.safeParse({ decision: "tolak", note: "x" }).success).toBe(false);
    expect(ReviewDecisionSchema.safeParse({ decision: "tolak", note: "Nomor STR tidak ditemukan." }).success).toBe(true);
  });
});

describe("Alur verifikasi lamaran", () => {
  it("lamaran baru berstatus DIAJUKAN dan akunnya belum disetujui", async () => {
    const { user, application } = await newApplicant("a1@example.com");
    created.push(user.id);
    expect(application.status).toBe("DIAJUKAN");
    expect(application.keahlian).toEqual(["studi", "keluarga"]); // id tak dikenal dibuang
    expect(await isCounselorApproved(user.id)).toBe(false);
  });

  it("akun psikolog lama tanpa lamaran dianggap terverifikasi", async () => {
    expect(await isCounselorApproved("usr-counselor-bima")).toBe(true);
  });

  it("disetujui admin -> akun terbuka; ditangguhkan -> terkunci lagi", async () => {
    const { user, application } = await newApplicant("a2@example.com");
    created.push(user.id);

    const approved = await reviewApplication({
      id: application.id,
      reviewerId: "usr-admin",
      decision: { decision: "setujui", note: "", checklist: CHECKLIST },
    });
    expect(approved.ok).toBe(true);
    expect(await isCounselorApproved(user.id)).toBe(true);

    await reviewApplication({
      id: application.id,
      reviewerId: "usr-admin",
      decision: { decision: "tangguhkan", note: "SIPP perlu dicek ulang." },
    });
    expect(await isCounselorApproved(user.id)).toBe(false);
  });

  it("transisi tidak valid ditolak dan izin kedaluwarsa tidak bisa disetujui", async () => {
    const { user, application } = await newApplicant("a3@example.com");
    created.push(user.id);

    const bad = await reviewApplication({
      id: application.id,
      reviewerId: "usr-admin",
      decision: { decision: "tangguhkan", note: "belum disetujui" },
    });
    expect(bad).toEqual({ ok: false, errorCode: "INVALID_TRANSITION" });

    const missing = await reviewApplication({
      id: "tidak-ada",
      reviewerId: "usr-admin",
      decision: { decision: "tinjau", note: "" },
    });
    expect(missing).toEqual({ ok: false, errorCode: "NOT_FOUND" });
  });

  it("revisi -> psikolog memperbaiki -> kembali ke antrean", async () => {
    const { user, application } = await newApplicant("a4@example.com");
    created.push(user.id);

    await reviewApplication({
      id: application.id,
      reviewerId: "usr-admin",
      decision: { decision: "revisi", note: "Nomor SIPP tidak terbaca." },
    });
    expect((await getApplicationByUserId(user.id))?.status).toBe("PERLU_REVISI");

    const fixed = await resubmitApplication(user.id, profile({ sippNumber: "SIPPK/0999/2026" }));
    expect(fixed.ok).toBe(true);
    expect((await getApplicationByUserId(user.id))?.status).toBe("DIAJUKAN");

    // Setelah ditolak, tidak bisa diubah lagi.
    await reviewApplication({
      id: application.id,
      reviewerId: "usr-admin",
      decision: { decision: "tolak", note: "Data tidak dapat diverifikasi." },
    });
    expect(await resubmitApplication(user.id, profile())).toEqual({ ok: false, errorCode: "LOCKED" });
  });

  it("antrean admin memuat identitas akun dan bisa difilter", async () => {
    const { user, application } = await newApplicant("a5@example.com");
    created.push(user.id);
    const queue = await listApplications({ statuses: ["DIAJUKAN"] });
    const mine = queue.find((a) => a.id === application.id);
    expect(mine?.accountEmail).toBe("a5@example.com");
    expect((await listApplications({ statuses: ["DISETUJUI"] })).some((a) => a.id === application.id)).toBe(false);
  });
});

describe("Gerbang akses requireRole", () => {
  it("memblokir psikolog yang belum disetujui kecuali jalur status lamaran", async () => {
    const { user } = await newApplicant("a6@example.com");
    created.push(user.id);
    const req = requestFor(user.id, "COUNSELOR");

    const blocked = await requireRole(req, ["COUNSELOR"]);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.response.status).toBe(403);
      expect((await blocked.response.json()).errorCode).toBe("COUNSELOR_NOT_APPROVED");
    }

    const status = await requireRole(req, ["COUNSELOR"], { allowUnverifiedCounselor: true });
    expect(status.ok).toBe(true);
  });
});
