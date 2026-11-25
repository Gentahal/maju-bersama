import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getPrismaClient } from "@/lib/db/prisma";

/**
 * Penyimpanan pengingat WhatsApp: preferensi (nomor + opt-in), OTP verifikasi, dan tindak lanjut.
 * Memakai PostgreSQL (Prisma) bila DATABASE_URL tersedia; selain itu berkas JSON lokal untuk pengembangan.
 */

export type SupportNeedValue = "didengar" | "seimbang" | "solusi" | "belum_jelas";

export interface ReminderPreferenceRecord {
  userId: string;
  phone: string | null;
  phoneVerifiedAt: string | null;
  enabled: boolean;
  consentAt: string | null;
  decidedAt: string | null;
}

interface VerificationRecord {
  id: string;
  userId: string;
  phone: string;
  codeHash: string;
  attempts: number;
  expiresAt: string;
  createdAt: string;
}

export interface FollowUpRecord {
  id: string;
  userId: string;
  topics: string[];
  supportNeed: SupportNeedValue;
  contextNote: string;
  dueAt: string;
  sentAt: string | null;
  openedAt: string | null;
  createdAt: string;
}

interface LocalState {
  prefs: ReminderPreferenceRecord[];
  verifications: VerificationRecord[];
  followUps: FollowUpRecord[];
}

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

/** Dilempar saat tabel pengingat belum dibuat di database (perlu `prisma db push`). */
export class ReminderStorageUnavailableError extends Error {
  constructor() {
    super("Tabel pengingat belum tersedia di database.");
    this.name = "ReminderStorageUnavailableError";
  }
}

/* ------------------------------------------------------------------ */
/* Backend lokal (JSON)                                                */
/* ------------------------------------------------------------------ */

const FILE_PATH = path.join(process.cwd(), ".data", "reminders-store.json");

declare global {
  var __jcReminderState: LocalState | undefined;
}

function emptyState(): LocalState {
  return { prefs: [], verifications: [], followUps: [] };
}

function loadLocal(): LocalState {
  if (globalThis.__jcReminderState) return globalThis.__jcReminderState;
  let state = emptyState();
  if (!process.env.VITEST) {
    try {
      if (fs.existsSync(FILE_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(FILE_PATH, "utf-8")) as LocalState;
        if (parsed && Array.isArray(parsed.prefs)) {
          state = {
            prefs: parsed.prefs,
            verifications: parsed.verifications ?? [],
            followUps: parsed.followUps ?? [],
          };
        }
      }
    } catch {
      // abaikan; mulai kosong
    }
  }
  globalThis.__jcReminderState = state;
  return state;
}

function saveLocal(state: LocalState): void {
  globalThis.__jcReminderState = state;
  if (process.env.VITEST) return;
  try {
    fs.mkdirSync(path.dirname(FILE_PATH), { recursive: true });
    fs.writeFileSync(FILE_PATH, JSON.stringify(state, null, 2), "utf-8");
  } catch {
    // sistem berkas hanya-baca (serverless): abaikan
  }
}

export function resetReminderStoreForTests(): void {
  globalThis.__jcReminderState = emptyState();
}

function getPrisma() {
  if (process.env.VITEST) return null;
  return getPrismaClient();
}

/** Tabel belum ada → kode P2021 (Prisma). */
function rethrowIfMissingTable(error: unknown): never {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  if (code === "P2021" || code === "P2022") {
    throw new ReminderStorageUnavailableError();
  }
  throw error;
}

/* ------------------------------------------------------------------ */
/* Util hash                                                           */
/* ------------------------------------------------------------------ */

function hmacSecret(): string {
  return process.env.SESSION_SECRET?.trim() || "dev-only-reminder-secret";
}

function hashOtp(userId: string, phone: string, code: string): string {
  return createHmac("sha256", hmacSecret()).update(`${userId}:${phone}:${code}`).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

function emptyPref(userId: string): ReminderPreferenceRecord {
  return {
    userId,
    phone: null,
    phoneVerifiedAt: null,
    enabled: false,
    consentAt: null,
    decidedAt: null,
  };
}

/* ------------------------------------------------------------------ */
/* Preferensi                                                          */
/* ------------------------------------------------------------------ */

export async function getReminderPreference(
  userId: string,
): Promise<ReminderPreferenceRecord> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const row = await prisma.reminderPreference.findUnique({ where: { userId } });
      if (!row) return emptyPref(userId);
      return {
        userId,
        phone: row.phone,
        phoneVerifiedAt: row.phoneVerifiedAt?.toISOString() ?? null,
        enabled: row.enabled,
        consentAt: row.consentAt?.toISOString() ?? null,
        decidedAt: row.decidedAt?.toISOString() ?? null,
      };
    } catch (error) {
      rethrowIfMissingTable(error);
    }
  }
  const state = loadLocal();
  return state.prefs.find((p) => p.userId === userId) ?? emptyPref(userId);
}

async function savePreference(
  userId: string,
  patch: Partial<Omit<ReminderPreferenceRecord, "userId">>,
): Promise<ReminderPreferenceRecord> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const data = {
        ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        ...(patch.phoneVerifiedAt !== undefined
          ? { phoneVerifiedAt: patch.phoneVerifiedAt ? new Date(patch.phoneVerifiedAt) : null }
          : {}),
        ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
        ...(patch.consentAt !== undefined
          ? { consentAt: patch.consentAt ? new Date(patch.consentAt) : null }
          : {}),
        ...(patch.decidedAt !== undefined
          ? { decidedAt: patch.decidedAt ? new Date(patch.decidedAt) : null }
          : {}),
      };
      await prisma.reminderPreference.upsert({
        where: { userId },
        create: { userId, ...data },
        update: data,
      });
    } catch (error) {
      rethrowIfMissingTable(error);
    }
    return getReminderPreference(userId);
  }
  const state = loadLocal();
  const existing = state.prefs.find((p) => p.userId === userId);
  if (existing) {
    Object.assign(existing, patch);
  } else {
    state.prefs.push({ ...emptyPref(userId), ...patch });
  }
  saveLocal(state);
  return state.prefs.find((p) => p.userId === userId)!;
}

/** Pengguna memilih "lewati dulu" pada onboarding. */
export async function skipReminderOnboarding(userId: string) {
  return savePreference(userId, { decidedAt: new Date().toISOString() });
}

/** Mengaktifkan/mematikan pengingat. Mengaktifkan hanya boleh bila nomor sudah terverifikasi. */
export async function setReminderEnabled(
  userId: string,
  enabled: boolean,
): Promise<
  { ok: true; pref: ReminderPreferenceRecord } | { ok: false; reason: "PHONE_NOT_VERIFIED" }
> {
  const current = await getReminderPreference(userId);
  if (enabled && (!current.phone || !current.phoneVerifiedAt)) {
    return { ok: false, reason: "PHONE_NOT_VERIFIED" };
  }
  const now = new Date().toISOString();
  const pref = await savePreference(userId, {
    enabled,
    decidedAt: now,
    ...(enabled ? { consentAt: now } : {}),
  });
  if (!enabled) await cancelPendingFollowUps(userId);
  return { ok: true, pref };
}

/** Menghapus nomor, mematikan pengingat, dan membatalkan tindak lanjut yang belum terkirim. */
export async function removeReminderPhone(userId: string) {
  const pref = await savePreference(userId, {
    phone: null,
    phoneVerifiedAt: null,
    enabled: false,
    consentAt: null,
    decidedAt: new Date().toISOString(),
  });
  await clearVerifications(userId);
  await cancelPendingFollowUps(userId);
  return pref;
}

/* ------------------------------------------------------------------ */
/* OTP                                                                 */
/* ------------------------------------------------------------------ */

async function latestVerification(userId: string): Promise<VerificationRecord | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const row = await prisma.phoneVerification.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });
      return row
        ? {
            id: row.id,
            userId: row.userId,
            phone: row.phone,
            codeHash: row.codeHash,
            attempts: row.attempts,
            expiresAt: row.expiresAt.toISOString(),
            createdAt: row.createdAt.toISOString(),
          }
        : null;
    } catch (error) {
      rethrowIfMissingTable(error);
    }
  }
  const state = loadLocal();
  return (
    state.verifications
      .filter((v) => v.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
  );
}

async function clearVerifications(userId: string): Promise<void> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.phoneVerification.deleteMany({ where: { userId } });
    } catch (error) {
      rethrowIfMissingTable(error);
    }
    return;
  }
  const state = loadLocal();
  state.verifications = state.verifications.filter((v) => v.userId !== userId);
  saveLocal(state);
}

/** Membuat kode OTP baru (kode asli dikembalikan hanya agar bisa dikirim; yang disimpan hanya hash-nya). */
export async function createPhoneVerification(
  userId: string,
  phone: string,
): Promise<
  | { ok: true; code: string }
  | { ok: false; reason: "COOLDOWN"; retryAfterSec: number }
> {
  const last = await latestVerification(userId);
  if (last) {
    const wait = OTP_RESEND_COOLDOWN_MS - (Date.now() - new Date(last.createdAt).getTime());
    if (wait > 0) {
      return { ok: false, reason: "COOLDOWN", retryAfterSec: Math.ceil(wait / 1000) };
    }
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = Date.now();
  const record = {
    userId,
    phone,
    codeHash: hashOtp(userId, phone, code),
    attempts: 0,
    expiresAt: new Date(now + OTP_TTL_MS),
  };

  await clearVerifications(userId);
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.phoneVerification.create({ data: record });
    } catch (error) {
      rethrowIfMissingTable(error);
    }
  } else {
    const state = loadLocal();
    state.verifications.push({
      id: randomBytes(8).toString("hex"),
      ...record,
      expiresAt: record.expiresAt.toISOString(),
      createdAt: new Date(now).toISOString(),
    });
    saveLocal(state);
  }
  return { ok: true, code };
}

export type VerifyOtpResult =
  | { ok: true; pref: ReminderPreferenceRecord }
  | { ok: false; reason: "NO_CODE" | "EXPIRED" | "TOO_MANY_ATTEMPTS" | "WRONG_CODE" };

/** Memeriksa kode OTP; bila benar nomor ditandai terverifikasi dan pengingat diaktifkan (persetujuan diberikan di langkah yang sama). */
export async function confirmPhoneVerification(
  userId: string,
  code: string,
): Promise<VerifyOtpResult> {
  const rec = await latestVerification(userId);
  if (!rec) return { ok: false, reason: "NO_CODE" };
  if (new Date(rec.expiresAt).getTime() < Date.now()) {
    return { ok: false, reason: "EXPIRED" };
  }
  if (rec.attempts >= OTP_MAX_ATTEMPTS) {
    return { ok: false, reason: "TOO_MANY_ATTEMPTS" };
  }

  const matches = safeEqualHex(rec.codeHash, hashOtp(userId, rec.phone, code));
  if (!matches) {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await prisma.phoneVerification.update({
          where: { id: rec.id },
          data: { attempts: { increment: 1 } },
        });
      } catch (error) {
        rethrowIfMissingTable(error);
      }
    } else {
      const state = loadLocal();
      const target = state.verifications.find((v) => v.id === rec.id);
      if (target) target.attempts += 1;
      saveLocal(state);
    }
    return { ok: false, reason: "WRONG_CODE" };
  }

  const now = new Date().toISOString();
  await clearVerifications(userId);
  const pref = await savePreference(userId, {
    phone: rec.phone,
    phoneVerifiedAt: now,
    enabled: true,
    consentAt: now,
    decidedAt: now,
  });
  return { ok: true, pref };
}

/* ------------------------------------------------------------------ */
/* Tindak lanjut (follow-up)                                           */
/* ------------------------------------------------------------------ */

function rowToFollowUp(row: {
  id: string;
  userId: string;
  topics: string[];
  supportNeed: string;
  contextNote: string;
  dueAt: Date;
  sentAt: Date | null;
  openedAt: Date | null;
  createdAt: Date;
}): FollowUpRecord {
  return {
    id: row.id,
    userId: row.userId,
    topics: row.topics,
    supportNeed: row.supportNeed as SupportNeedValue,
    contextNote: row.contextNote,
    dueAt: row.dueAt.toISOString(),
    sentAt: row.sentAt?.toISOString() ?? null,
    openedAt: row.openedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

async function cancelPendingFollowUps(userId: string): Promise<void> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.followUp.deleteMany({ where: { userId, sentAt: null } });
    } catch (error) {
      rethrowIfMissingTable(error);
    }
    return;
  }
  const state = loadLocal();
  state.followUps = state.followUps.filter((f) => !(f.userId === userId && !f.sentAt));
  saveLocal(state);
}

/** Pukul 19.00 WIB pada hari berikutnya (WIB = UTC+7, tanpa DST). */
export function nextEveningWib(from: Date = new Date()): Date {
  const wib = new Date(from.getTime() + 7 * 3600 * 1000);
  const target = Date.UTC(
    wib.getUTCFullYear(),
    wib.getUTCMonth(),
    wib.getUTCDate() + 1,
    19,
    0,
    0,
  );
  return new Date(target - 7 * 3600 * 1000);
}

/**
 * Waktu kirim bawaan: 19.00 WIB keesokan harinya. Untuk uji lokal, isi REMINDER_TEST_DELAY_MINUTES
 * (mis. 1) agar jatuh tempo beberapa menit lagi. Diabaikan di produksi.
 */
function defaultFollowUpDueAt(): Date {
  const minutes = Number(process.env.REMINDER_TEST_DELAY_MINUTES);
  if (process.env.NODE_ENV !== "production" && Number.isFinite(minutes) && minutes >= 0) {
    return new Date(Date.now() + minutes * 60 * 1000);
  }
  return nextEveningWib();
}

/**
 * Menjadwalkan satu tindak lanjut (menggantikan yang belum terkirim).
 * Hanya dibuat bila pengguna sudah mengaktifkan pengingat dengan nomor terverifikasi.
 */
export async function scheduleFollowUp(params: {
  userId: string;
  topics: string[];
  supportNeed: SupportNeedValue;
  contextNote: string;
  dueAt?: Date;
}): Promise<{ ok: true; id: string; dueAt: string } | { ok: false; reason: "NOT_ENABLED" }> {
  const pref = await getReminderPreference(params.userId);
  if (!pref.enabled || !pref.phone || !pref.phoneVerifiedAt) {
    return { ok: false, reason: "NOT_ENABLED" };
  }
  // ID acak 128-bit sekaligus token tautan; hanya pemilik akun yang bisa membukanya.
  const id = randomBytes(16).toString("base64url");
  const dueAt = params.dueAt ?? defaultFollowUpDueAt();
  const data = {
    id,
    userId: params.userId,
    topics: params.topics.slice(0, 3),
    supportNeed: params.supportNeed,
    contextNote: params.contextNote.slice(0, 400),
    dueAt,
  };

  await cancelPendingFollowUps(params.userId);
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.followUp.create({ data });
    } catch (error) {
      rethrowIfMissingTable(error);
    }
  } else {
    const state = loadLocal();
    state.followUps.push({
      ...data,
      dueAt: dueAt.toISOString(),
      sentAt: null,
      openedAt: null,
      createdAt: new Date().toISOString(),
    });
    saveLocal(state);
  }
  return { ok: true, id, dueAt: dueAt.toISOString() };
}

/** Tindak lanjut yang sudah jatuh tempo dan belum dikirim. */
export async function listDueFollowUps(now: Date = new Date()): Promise<FollowUpRecord[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.followUp.findMany({
        where: { sentAt: null, dueAt: { lte: now } },
        orderBy: { dueAt: "asc" },
        take: 100,
      });
      return rows.map(rowToFollowUp);
    } catch (error) {
      rethrowIfMissingTable(error);
    }
  }
  const state = loadLocal();
  return state.followUps
    .filter((f) => !f.sentAt && new Date(f.dueAt).getTime() <= now.getTime())
    .slice(0, 100);
}

export async function markFollowUpSent(id: string): Promise<void> {
  const now = new Date();
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.followUp.update({ where: { id }, data: { sentAt: now } });
    } catch (error) {
      rethrowIfMissingTable(error);
    }
    return;
  }
  const state = loadLocal();
  const target = state.followUps.find((f) => f.id === id);
  if (target) target.sentAt = now.toISOString();
  saveLocal(state);
}

/**
 * Membuka konteks tindak lanjut dari tautan WhatsApp. Token (= id) harus milik pengguna yang sedang
 * masuk dan sudah pernah dikirim. Konteks boleh dibuka ulang (mis. refresh halaman).
 */
export async function resumeFollowUp(
  userId: string,
  token: string,
): Promise<FollowUpRecord | null> {
  let rec: FollowUpRecord | null = null;

  const prisma = getPrisma();
  if (prisma) {
    try {
      const row = await prisma.followUp.findUnique({ where: { id: token } });
      rec = row ? rowToFollowUp(row) : null;
    } catch (error) {
      rethrowIfMissingTable(error);
    }
  } else {
    rec = loadLocal().followUps.find((f) => f.id === token) ?? null;
  }

  if (!rec || rec.userId !== userId || !rec.sentAt) return null;

  if (!rec.openedAt) {
    const now = new Date();
    if (prisma) {
      await prisma.followUp.update({ where: { id: rec.id }, data: { openedAt: now } });
    } else {
      const state = loadLocal();
      const target = state.followUps.find((f) => f.id === rec!.id);
      if (target) target.openedAt = now.toISOString();
      saveLocal(state);
    }
    rec = { ...rec, openedAt: now.toISOString() };
  }
  return rec;
}

/** Menghapus semua data pengingat milik pengguna (hak untuk dihapus). */
export async function deleteReminderDataForUser(userId: string): Promise<void> {
  const prisma = getPrisma();
  if (prisma) {
    // Preferensi & follow-up ikut terhapus lewat cascade relasi User; OTP tidak berelasi.
    try {
      await prisma.phoneVerification.deleteMany({ where: { userId } });
    } catch (error) {
      // Tabel belum dibuat = tidak ada data yang perlu dihapus.
      if (!(error instanceof ReminderStorageUnavailableError)) {
        const code = (error as { code?: string }).code;
        if (code !== "P2021") throw error;
      }
    }
    return;
  }
  const state = loadLocal();
  state.prefs = state.prefs.filter((p) => p.userId !== userId);
  state.verifications = state.verifications.filter((v) => v.userId !== userId);
  state.followUps = state.followUps.filter((f) => f.userId !== userId);
  saveLocal(state);
}
