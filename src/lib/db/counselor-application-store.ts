import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DOMAIN_LABELS } from "@/lib/ai/domain-knowledge";
import { getConnectedUserById, isEmailVerified } from "@/lib/db/connected-store";
import { getPrismaClient } from "@/lib/db/prisma";
import type {
  ApplicationProfile,
  ApplicationRecord,
  ApplicationStatus,
  ApplicationWithAccount,
  ReviewDecision,
} from "@/lib/schemas/counselor-application";

/**
 * Lamaran psikolog/konselor untuk bergabung sebagai mitra.
 * Memakai PostgreSQL (Prisma) bila DATABASE_URL tersedia; selain itu berkas JSON lokal untuk pengembangan.
 *
 * Aturan akses: akun COUNSELOR tanpa lamaran dianggap sudah terverifikasi (akun seed/admin lama).
 * Akun dari formulir lamaran baru terbuka setelah admin menyetujui dan izin praktik belum kedaluwarsa.
 */

type Checklist = NonNullable<ApplicationRecord["checklist"]>;

export interface NewApplicationInput extends ApplicationProfile {
  listingConsent: boolean;
}

function localFile(): string {
  const base = process.env.VERCEL
    ? path.join(os.tmpdir(), "lira")
    : path.join(process.cwd(), ".data");
  return path.join(base, "counselor-applications.json");
}

function loadLocal(): ApplicationRecord[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(localFile(), "utf8")) as unknown;
    return Array.isArray(parsed) ? (parsed as ApplicationRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocal(rows: ApplicationRecord[]): void {
  try {
    fs.mkdirSync(path.dirname(localFile()), { recursive: true });
    fs.writeFileSync(localFile(), JSON.stringify(rows, null, 2));
  } catch {
    /* filesystem baca-saja di serverless */
  }
}

/** Hanya bidang keahlian yang dikenal sistem yang disimpan. */
function cleanKeahlian(list: ReadonlyArray<string>): string[] {
  return [...new Set(list.filter((k) => k in DOMAIN_LABELS))];
}

function normalizePhone(value: string | undefined): string {
  return (value ?? "").replace(/[^\d+]/g, "");
}

function toDateOnly(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : "";
}

type PrismaApplication = {
  id: string;
  userId: string;
  status: ApplicationStatus;
  fullName: string;
  gelar: string;
  profesi: string;
  strNumber: string;
  sippNumber: string;
  sippExpiresAt: Date | null;
  kota: string;
  mode: string[];
  keahlian: string[];
  pendekatan: string | null;
  whatsappPraktik: string | null;
  ethicsConsentAt: Date;
  listingConsentAt: Date | null;
  checklist: unknown;
  reviewerNote: string | null;
  reviewedAt: Date | null;
  reviewedById: string | null;
  submittedAt: Date;
  updatedAt: Date;
};

function fromPrisma(row: PrismaApplication): ApplicationRecord {
  return {
    id: row.id,
    userId: row.userId,
    status: row.status,
    fullName: row.fullName,
    gelar: row.gelar,
    profesi: row.profesi as ApplicationRecord["profesi"],
    strNumber: row.strNumber,
    sippNumber: row.sippNumber,
    sippExpiresAt: toDateOnly(row.sippExpiresAt),
    kota: row.kota,
    mode: row.mode as ApplicationRecord["mode"],
    keahlian: row.keahlian,
    pendekatan: row.pendekatan ?? "",
    whatsappPraktik: row.whatsappPraktik ?? "",
    ethicsConsentAt: row.ethicsConsentAt.toISOString(),
    listingConsentAt: row.listingConsentAt?.toISOString() ?? null,
    checklist: (row.checklist as Checklist | null) ?? null,
    reviewerNote: row.reviewerNote,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    reviewedById: row.reviewedById,
    submittedAt: row.submittedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function isExpired(expiresAt: string): boolean {
  if (!expiresAt) return false;
  return Date.parse(`${expiresAt}T23:59:59`) < Date.now();
}

/* ------------------------------------------------------------------ */
/* Baca                                                                */
/* ------------------------------------------------------------------ */
export async function getApplicationByUserId(userId: string): Promise<ApplicationRecord | null> {
  const prisma = getPrismaClient();
  if (prisma) {
    const row = await prisma.counselorApplication.findUnique({ where: { userId } });
    return row ? fromPrisma(row) : null;
  }
  return loadLocal().find((a) => a.userId === userId) ?? null;
}

/**
 * Akun psikolog boleh membuka dasbor bila tidak punya lamaran (akun lama) atau
 * lamarannya disetujui dan izin praktiknya belum kedaluwarsa.
 */
export async function isCounselorApproved(userId: string): Promise<boolean> {
  const application = await getApplicationByUserId(userId);
  if (!application) return true;
  return application.status === "DISETUJUI" && !isExpired(application.sippExpiresAt);
}

export async function listApplications(filter?: {
  statuses?: ReadonlyArray<ApplicationStatus>;
}): Promise<ApplicationWithAccount[]> {
  const prisma = getPrismaClient();
  if (prisma) {
    const rows = await prisma.counselorApplication.findMany({
      where: filter?.statuses?.length ? { status: { in: [...filter.statuses] } } : undefined,
      include: { user: { select: { name: true, email: true, googleSub: true, emailVerifiedAt: true } } },
      orderBy: { submittedAt: "asc" },
      take: 300,
    });
    return rows.map((r) => ({
      ...fromPrisma(r),
      accountName: r.user.name,
      accountEmail: r.user.email,
      accountEmailVerified: isEmailVerified(r.user),
    }));
  }

  const rows = loadLocal()
    .filter((a) => !filter?.statuses?.length || filter.statuses.includes(a.status))
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  return Promise.all(
    rows.map(async (a) => {
      const user = await getConnectedUserById(a.userId);
      return {
        ...a,
        accountName: user?.name ?? "-",
        accountEmail: user?.email ?? "-",
        accountEmailVerified: user?.emailVerified ?? false,
      };
    }),
  );
}

/* ------------------------------------------------------------------ */
/* Tulis                                                               */
/* ------------------------------------------------------------------ */
export async function createApplication(
  userId: string,
  input: NewApplicationInput,
): Promise<ApplicationRecord> {
  const now = new Date();
  const data = {
    fullName: input.fullName.trim(),
    gelar: input.gelar.trim(),
    profesi: input.profesi,
    strNumber: input.strNumber.trim(),
    sippNumber: input.sippNumber.trim(),
    kota: input.kota.trim(),
    mode: input.mode,
    keahlian: cleanKeahlian(input.keahlian),
    pendekatan: input.pendekatan?.trim() || null,
    whatsappPraktik: normalizePhone(input.whatsappPraktik) || null,
  };

  const prisma = getPrismaClient();
  if (prisma) {
    const created = await prisma.counselorApplication.create({
      data: {
        ...data,
        userId,
        sippExpiresAt: new Date(`${input.sippExpiresAt}T00:00:00.000Z`),
        ethicsConsentAt: now,
        listingConsentAt: input.listingConsent ? now : null,
      },
    });
    return fromPrisma(created);
  }

  const record: ApplicationRecord = {
    id: `app-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    userId,
    status: "DIAJUKAN",
    ...data,
    pendekatan: data.pendekatan ?? "",
    whatsappPraktik: data.whatsappPraktik ?? "",
    sippExpiresAt: input.sippExpiresAt,
    ethicsConsentAt: now.toISOString(),
    listingConsentAt: input.listingConsent ? now.toISOString() : null,
    checklist: null,
    reviewerNote: null,
    reviewedAt: null,
    reviewedById: null,
    submittedAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  saveLocal([...loadLocal(), record]);
  return record;
}

export type UpdateResult =
  | { ok: true; application: ApplicationRecord }
  | { ok: false; errorCode: "NOT_FOUND" | "LOCKED" };

/**
 * Psikolog memperbaiki lamaran saat menunggu, diminta revisi, atau izin praktiknya kedaluwarsa;
 * lamaran kembali masuk antrean verifikasi.
 */
export async function resubmitApplication(
  userId: string,
  profile: ApplicationProfile,
): Promise<UpdateResult> {
  const existing = await getApplicationByUserId(userId);
  if (!existing) return { ok: false, errorCode: "NOT_FOUND" };
  // Disetujui tetapi izin praktik kedaluwarsa: psikolog boleh memperbarui data untuk diverifikasi ulang.
  const expiredApproval = existing.status === "DISETUJUI" && isExpired(existing.sippExpiresAt);
  if (existing.status !== "DIAJUKAN" && existing.status !== "PERLU_REVISI" && !expiredApproval) {
    return { ok: false, errorCode: "LOCKED" };
  }

  const now = new Date();
  const data = {
    fullName: profile.fullName.trim(),
    gelar: profile.gelar.trim(),
    profesi: profile.profesi,
    strNumber: profile.strNumber.trim(),
    sippNumber: profile.sippNumber.trim(),
    kota: profile.kota.trim(),
    mode: profile.mode,
    keahlian: cleanKeahlian(profile.keahlian),
    pendekatan: profile.pendekatan?.trim() || null,
    whatsappPraktik: normalizePhone(profile.whatsappPraktik) || null,
  };

  const prisma = getPrismaClient();
  if (prisma) {
    const updated = await prisma.counselorApplication.update({
      where: { userId },
      data: {
        ...data,
        sippExpiresAt: new Date(`${profile.sippExpiresAt}T00:00:00.000Z`),
        status: "DIAJUKAN",
        submittedAt: now,
      },
    });
    return { ok: true, application: fromPrisma(updated) };
  }

  const rows = loadLocal();
  const index = rows.findIndex((a) => a.userId === userId);
  const next: ApplicationRecord = {
    ...rows[index],
    ...data,
    pendekatan: data.pendekatan ?? "",
    whatsappPraktik: data.whatsappPraktik ?? "",
    sippExpiresAt: profile.sippExpiresAt,
    status: "DIAJUKAN",
    submittedAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  rows[index] = next;
  saveLocal(rows);
  return { ok: true, application: next };
}

/* ------------------------------------------------------------------ */
/* Peninjauan admin                                                    */
/* ------------------------------------------------------------------ */
const TRANSITIONS: Record<
  ReviewDecision["decision"],
  { from: ReadonlyArray<ApplicationStatus>; to: ApplicationStatus }
> = {
  tinjau: { from: ["DIAJUKAN"], to: "DITINJAU" },
  setujui: { from: ["DIAJUKAN", "DITINJAU"], to: "DISETUJUI" },
  revisi: { from: ["DIAJUKAN", "DITINJAU"], to: "PERLU_REVISI" },
  tolak: { from: ["DIAJUKAN", "DITINJAU", "PERLU_REVISI"], to: "DITOLAK" },
  tangguhkan: { from: ["DISETUJUI"], to: "DITANGGUHKAN" },
  aktifkan: { from: ["DITANGGUHKAN"], to: "DISETUJUI" },
};

export type ReviewResult =
  | { ok: true; application: ApplicationRecord }
  | { ok: false; errorCode: "NOT_FOUND" | "INVALID_TRANSITION" | "SIPP_EXPIRED" };

export async function reviewApplication(params: {
  id: string;
  reviewerId: string;
  decision: ReviewDecision;
}): Promise<ReviewResult> {
  const { id, reviewerId, decision } = params;
  const rule = TRANSITIONS[decision.decision];
  const now = new Date();

  const prisma = getPrismaClient();
  let current: ApplicationRecord | null;
  if (prisma) {
    const row = await prisma.counselorApplication.findUnique({ where: { id } });
    current = row ? fromPrisma(row) : null;
  } else {
    current = loadLocal().find((a) => a.id === id) ?? null;
  }
  if (!current) return { ok: false, errorCode: "NOT_FOUND" };
  if (!rule.from.includes(current.status)) return { ok: false, errorCode: "INVALID_TRANSITION" };
  if (rule.to === "DISETUJUI" && isExpired(current.sippExpiresAt)) {
    return { ok: false, errorCode: "SIPP_EXPIRED" };
  }

  const approving = rule.to === "DISETUJUI";
  const checklist = approving ? (decision.checklist ?? null) : current.checklist;
  const note = decision.note || (approving ? null : current.reviewerNote);

  if (prisma) {
    const updated = await prisma.counselorApplication.update({
      where: { id },
      data: {
        status: rule.to,
        reviewerNote: note,
        reviewedAt: now,
        reviewedById: reviewerId,
        checklist: checklist ?? undefined,
      },
    });
    return { ok: true, application: fromPrisma(updated) };
  }

  const rows = loadLocal();
  const index = rows.findIndex((a) => a.id === id);
  const next: ApplicationRecord = {
    ...rows[index],
    status: rule.to,
    reviewerNote: note,
    reviewedAt: now.toISOString(),
    reviewedById: reviewerId,
    checklist,
    updatedAt: now.toISOString(),
  };
  rows[index] = next;
  saveLocal(rows);
  return { ok: true, application: next };
}

/** Menghapus lamaran satu akun (dipakai saat pembuatan akun gagal atau akun dihapus di mode lokal). */
export async function deleteApplicationForUser(userId: string): Promise<void> {
  const prisma = getPrismaClient();
  if (prisma) {
    await prisma.counselorApplication.deleteMany({ where: { userId } });
    return;
  }
  saveLocal(loadLocal().filter((a) => a.userId !== userId));
}
