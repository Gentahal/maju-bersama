import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import crisisKeywordsData from "@/data/crisis-keywords.json";
import selfCareStepsData from "@/data/self-care-steps.json";
import servicesData from "@/data/services.json";
import { deleteAllConversations } from "@/lib/db/conversation-store";
import { getPrismaClient } from "@/lib/db/prisma";
import { deleteReminderDataForUser } from "@/lib/reminders/store";
import type { StorySheet } from "@/lib/schemas/story";
import type {
  ServiceCost,
  ServiceEntry,
  ServiceMode,
  ServiceNeed,
  ServiceType,
} from "@/lib/services/directory";

export type UserRole = "STUDENT" | "COUNSELOR" | "ADMIN";
export type DbTriageLevel = "RINGAN" | "PROFESIONAL" | "KRISIS";
export type DbTicketStatus = "BARU" | "DITINJAU" | "DIJADWALKAN" | "SELESAI";

export interface SelfCareStepEntry {
  id: string;
  judul: string;
  kategori: string;
  durasi: string;
  ringkasan: string;
  langkah: string[];
  cocokUntuk: string[];
}

export interface RawTranscriptMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ConnectedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  faculty: string | null;
  hasPassword?: boolean;
  /** Email sudah dibuktikan (verifikasi email, reset sandi, atau login Google). */
  emailVerified?: boolean;
  createdAt: string;
}

interface StoredConnectedUser extends ConnectedUser {
  /** null = akun tanpa kata sandi (mis. hanya masuk lewat Google). */
  passwordHash: string | null;
  googleSub?: string | null;
  consentAt?: string | null;
  emailVerifiedAt?: string | null;
}

export interface CheckInRecord {
  id: string;
  userId: string;
  moodScore: number; // 1 - 5
  energyScore: number; // 1 - 5
  triggers: string[];
  shortNote: string | null;
  createdAt: string;
}

export interface CaseTicketRecord {
  id: string;
  studentId: string;
  studentAlias: string;
  studentFaculty: string | null;
  counselorId: string | null;
  aiTriageLevel: DbTriageLevel;
  finalTriageLevel: DbTriageLevel;
  isOverridden: boolean;
  storySheetJson: StorySheet;
  allowRawTranscript: boolean;
  rawTranscript: RawTranscriptMessage[] | null;
  status: DbTicketStatus;
  counselorNotes: string | null;
  /** PRD v1.6 — profil psikolog yang dipilih pengguna (null = antrean umum). */
  counselorProfileId?: string | null;
  consultMode?: "daring" | "luring" | null;
  scheduledAt?: string | null;
  meetingDetail?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PolicyConfigRecord {
  id: string;
  version: string;
  reviewerName: string;
  reviewedAt: string;
  explicitCrisis: string[];
  ambiguousCrisis: string[];
  selfCareLibrary: SelfCareStepEntry[];
  isActive: boolean;
}

interface ConnectedDatabaseState {
  users: StoredConnectedUser[];
  checkIns: CheckInRecord[];
  tickets: CaseTicketRecord[];
  policyConfig: PolicyConfigRecord;
  services: ServiceEntry[];
}

export const DEFAULT_DEMO_PASSWORD = "DemoJembatan2027!";
const DEMO_FIXED_SALT = "jc2027demosalt01";

/**
 * Enkripsi kata sandi menggunakan algoritma kriptografi Node.js scrypt + salt (PRD Bagian 16).
 */
export function hashPassword(
  password: string,
  salt: string = randomBytes(16).toString("hex"),
): string {
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(
  password: string,
  storedHash: string | null | undefined,
): boolean {
  if (!storedHash || !storedHash.startsWith("scrypt:")) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const actualBuf = scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

/** Email dianggap terverifikasi: sudah diverifikasi/reset, login Google, atau akun uji bawaan (@lira.test). */
export function isEmailVerified(user: {
  email: string;
  googleSub?: string | null;
  emailVerifiedAt?: Date | string | null;
}): boolean {
  return (
    Boolean(user.emailVerifiedAt) ||
    Boolean(user.googleSub) ||
    user.email.toLowerCase().endsWith("@lira.test")
  );
}

function toPublicUser(user: {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  faculty: string | null;
  passwordHash?: string | null;
  googleSub?: string | null;
  emailVerifiedAt?: Date | string | null;
  createdAt: Date | string;
}): ConnectedUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    faculty: user.faculty,
    hasPassword: Boolean(user.passwordHash),
    // Akun Google sudah terverifikasi oleh Google; akun uji bawaan (@lira.test) dianggap terverifikasi.
    emailVerified: isEmailVerified(user),
    createdAt:
      user.createdAt instanceof Date
        ? user.createdAt.toISOString()
        : user.createdAt,
  };
}

/**
 * Mengembalikan PrismaClient aktif jika tidak sedang di lingkungan Vitest sandboxed.
 */
function getActivePrisma() {
  if (process.env.VITEST) {
    return null;
  }
  return getPrismaClient();
}

export const DEMO_ACCOUNTS: Record<
  UserRole,
  {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    faculty: string;
    demoPassword: string;
  }
> = {
  STUDENT: {
    id: "usr-demo-student",
    email: "raka@lira.test",
    name: "Raka Putra",
    role: "STUDENT",
    faculty: "Pengguna Umum",
    demoPassword: DEFAULT_DEMO_PASSWORD,
  },
  COUNSELOR: {
    id: "usr-demo-counselor",
    email: "nadia.kusuma@lira.test",
    name: "Nadia Kusuma, M.Psi., Psikolog",
    role: "COUNSELOR",
    faculty: "Praktik Psikolog & Konselor Profesional",
    demoPassword: DEFAULT_DEMO_PASSWORD,
  },
  ADMIN: {
    id: "usr-demo-admin",
    email: "admin@lira.test",
    name: "Admin Layanan LIRA",
    role: "ADMIN",
    faculty: "Tim Pengelola Layanan",
    demoPassword: DEFAULT_DEMO_PASSWORD,
  },
};

function createInitialState(): ConnectedDatabaseState {
  const now = new Date();
  const daysAgo = (d: number) =>
    new Date(now.getTime() - d * 24 * 60 * 60 * 1000).toISOString();
  const demoHash = hashPassword(DEFAULT_DEMO_PASSWORD, DEMO_FIXED_SALT);

  return {
    users: [
      {
        id: DEMO_ACCOUNTS.STUDENT.id,
        email: DEMO_ACCOUNTS.STUDENT.email,
        name: DEMO_ACCOUNTS.STUDENT.name,
        role: DEMO_ACCOUNTS.STUDENT.role,
        faculty: DEMO_ACCOUNTS.STUDENT.faculty,
        passwordHash: demoHash,
        createdAt: daysAgo(14),
      },
      {
        id: "usr-student-2",
        email: "alya@lira.test",
        name: "Alya (Nama Panggilan)",
        role: "STUDENT",
        faculty: "Pengguna Umum",
        passwordHash: demoHash,
        createdAt: daysAgo(10),
      },
      {
        id: "usr-student-3",
        email: "dimas@lira.test",
        name: "Dimas (Samaran)",
        role: "STUDENT",
        faculty: "Pengguna Umum",
        passwordHash: demoHash,
        createdAt: daysAgo(8),
      },
      {
        id: DEMO_ACCOUNTS.COUNSELOR.id,
        email: DEMO_ACCOUNTS.COUNSELOR.email,
        name: DEMO_ACCOUNTS.COUNSELOR.name,
        role: DEMO_ACCOUNTS.COUNSELOR.role,
        faculty: DEMO_ACCOUNTS.COUNSELOR.faculty,
        passwordHash: demoHash,
        createdAt: daysAgo(30),
      },
      {
        id: "usr-counselor-bima",
        email: "bima.pratama@lira.test",
        name: "Bima Pratama, M.Psi., Psikolog",
        role: "COUNSELOR",
        faculty: "Psikolog & Konselor Profesional (profil simulasi)",
        passwordHash: demoHash,
        createdAt: daysAgo(60),
      },
      {
        id: "usr-counselor-sari",
        email: "sari.wulandari@lira.test",
        name: "Sari Wulandari, S.Psi., M.Pd., Konselor",
        role: "COUNSELOR",
        faculty: "Psikolog & Konselor Profesional (profil simulasi)",
        passwordHash: demoHash,
        createdAt: daysAgo(60),
      },
      {
        id: "usr-counselor-rahmat",
        email: "rahmat.hidayat@lira.test",
        name: "Rahmat Hidayat, M.Psi., Psikolog",
        role: "COUNSELOR",
        faculty: "Psikolog & Konselor Profesional (profil simulasi)",
        passwordHash: demoHash,
        createdAt: daysAgo(60),
      },
      {
        id: DEMO_ACCOUNTS.ADMIN.id,
        email: DEMO_ACCOUNTS.ADMIN.email,
        name: DEMO_ACCOUNTS.ADMIN.name,
        role: DEMO_ACCOUNTS.ADMIN.role,
        faculty: DEMO_ACCOUNTS.ADMIN.faculty,
        passwordHash: demoHash,
        createdAt: daysAgo(30),
      },
    ],
    checkIns: [
      {
        id: "chk-1",
        userId: DEMO_ACCOUNTS.STUDENT.id,
        moodScore: 4,
        energyScore: 4,
        triggers: ["Pekerjaan / Studi"],
        shortNote: "Mulai menyicil pekerjaan yang sempat tertunda.",
        createdAt: daysAgo(5),
      },
      {
        id: "chk-2",
        userId: DEMO_ACCOUNTS.STUDENT.id,
        moodScore: 3,
        energyScore: 3,
        triggers: ["Pekerjaan / Studi", "Tidur"],
        shortNote: "Tidur baru jam 2 pagi karena lembur menyelesaikan target.",
        createdAt: daysAgo(4),
      },
      {
        id: "chk-3",
        userId: DEMO_ACCOUNTS.STUDENT.id,
        moodScore: 2,
        energyScore: 2,
        triggers: ["Pekerjaan / Studi", "Tidur", "Keuangan"],
        shortNote: "Rabu terasa berat, kepala penuh memikirkan tenggat dan tagihan.",
        createdAt: daysAgo(3),
      },
      {
        id: "chk-4",
        userId: DEMO_ACCOUNTS.STUDENT.id,
        moodScore: 3,
        energyScore: 2,
        triggers: ["Tidur", "Relasi"],
        shortNote: "Mencoba teknik napas 4-4-4 sebelum tidur.",
        createdAt: daysAgo(2),
      },
      {
        id: "chk-5",
        userId: DEMO_ACCOUNTS.STUDENT.id,
        moodScore: 3,
        energyScore: 3,
        triggers: ["Pekerjaan / Studi"],
        shortNote: "Sudah menyusun lembar cerita untuk dibawa ke sesi konseling.",
        createdAt: daysAgo(1),
      },
      {
        id: "chk-6",
        userId: "usr-student-2",
        moodScore: 2,
        energyScore: 2,
        triggers: ["Keluarga", "Pekerjaan / Studi"],
        shortNote: null,
        createdAt: daysAgo(2),
      },
      {
        id: "chk-7",
        userId: "usr-student-3",
        moodScore: 2,
        energyScore: 1,
        triggers: ["Tidur", "Pekerjaan / Studi", "Keuangan"],
        shortNote: null,
        createdAt: daysAgo(1),
      },
    ],
    tickets: [
      {
        id: "TCK-2026-0101",
        studentId: "usr-student-3",
        studentAlias: "Dimas (Samaran)",
        studentFaculty: "Pengguna Umum",
        counselorId: DEMO_ACCOUNTS.COUNSELOR.id,
        aiTriageLevel: "KRISIS",
        finalTriageLevel: "KRISIS",
        isOverridden: false,
        storySheetJson: {
          perasaan:
            "Merasa sangat putus asa, tidak sanggup lagi menghadapi tekanan bulan ini, dan sempat terpikir ingin mengakhiri semuanya karena takut mengecewakan keluarga.",
          durasi: "Hampir 1 bulan terakhir, memburuk 3 hari ini",
          pemicu:
            "Evaluasi proyek kerja menurun drastis dan tekanan biaya bulanan menumpuk",
          tingkat_gangguan: 5,
          yang_sudah_dicoba:
            "Mengurung diri di kamar dan mematikan notifikasi ponsel",
          pertanyaan:
            "Bagaimana supaya pikiran ingin menyerah ini berhenti dan saya bisa bicara dengan aman?",
          kalimat_pembuka:
            "Saya sedang merasa tidak aman dengan pikiran saya sendiri dan butuh pertolongan segera.",
        },
        allowRawTranscript: true,
        rawTranscript: [
          {
            role: "user",
            content:
              "Target proyekku berantakan dan tekanan biaya bulanan menumpuk. Rasanya buntu sekali sebulan ini.",
          },
          {
            role: "assistant",
            content:
              "Terima kasih sudah berbagi. Kedengarannya beban pekerjaan dan biaya bulanan datang bersamaan. Seberapa besar hal ini mengganggu aktivitas harianmu (skala 1-5)?",
          },
          {
            role: "user",
            content:
              "Skala 5. Tiga hari ini aku mengurung diri di kamar dan sempat terpikir tidak sanggup lagi melanjutkan semuanya.",
          },
        ],
        status: "DITINJAU",
        counselorNotes:
          "Prioritas utama: sudah dihubungi via kontak darurat & dijadwalkan pendampingan tatap muka hari ini bersama tim konselor.",
        createdAt: daysAgo(1),
        updatedAt: daysAgo(0),
      },
      {
        id: "TCK-2026-0102",
        studentId: DEMO_ACCOUNTS.STUDENT.id,
        studentAlias: "Raka Putra",
        studentFaculty: "Pengguna Umum",
        counselorId: DEMO_ACCOUNTS.COUNSELOR.id,
        aiTriageLevel: "PROFESIONAL",
        finalTriageLevel: "PROFESIONAL",
        isOverridden: false,
        storySheetJson: {
          perasaan:
            "Merasa sangat lelah secara fisik dan mental, cemas terus-menerus setiap membuka laptop untuk bekerja, dan dada terasa sesak saat malam.",
          durasi: "Sekitar 3 minggu terakhir sejak tenggat proyek besar",
          pemicu:
            "Ekspektasi tinggi terhadap target pekerjaan dan pola tidur yang berantakan",
          tingkat_gangguan: 4,
          yang_sudah_dicoba:
            "Mencoba teknik Pomodoro 25/5 dan latihan napas kotak, tetapi masih sulit tidur",
          pertanyaan:
            "Bagaimana cara mengelola rasa takut gagal saat evaluasi kerja dan mengatur ritme tidur?",
          kalimat_pembuka:
            "Aku bingung mulai dari mana, tapi tiga minggu ini aku sulit tidur setiap memikirkan beban pekerjaanku.",
        },
        allowRawTranscript: false,
        rawTranscript: null,
        status: "DIJADWALKAN",
        counselorNotes:
          "Sesi konseling perdana dijadwalkan Kamis pukul 13.30 WIB (daring / tatap muka sesuai pilihan pengguna).",
        createdAt: daysAgo(2),
        updatedAt: daysAgo(1),
      },
      {
        id: "TCK-2026-0103",
        studentId: "usr-student-2",
        studentAlias: "Alya (Nama Panggilan)",
        studentFaculty: "Pengguna Umum",
        counselorId: null,
        aiTriageLevel: "RINGAN",
        finalTriageLevel: "PROFESIONAL",
        isOverridden: true,
        storySheetJson: {
          perasaan:
            "Kewalahan membagi waktu antara tuntutan pekerjaan kreatif dan ekspektasi keluarga di rumah.",
          durasi: "2 minggu terakhir",
          pemicu: "Konflik komunikasi dengan keluarga dan tenggat proyek klien",
          tingkat_gangguan: 3,
          yang_sudah_dicoba: "Menulis 3 prioritas harian dan bercerita ke teman",
          pertanyaan:
            "Bagaimana menetapkan batas yang sehat dengan keluarga tanpa merasa bersalah?",
          kalimat_pembuka:
            "Saya ingin belajar cara berkomunikasi dengan keluarga soal beban aktivitas harian saya.",
        },
        allowRawTranscript: false,
        rawTranscript: null,
        status: "BARU",
        counselorNotes:
          "Di-upgrade ke Perlu Dukungan Profesional karena pemicu keluarga sudah berlangsung 2 minggu.",
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
    ],
    policyConfig: {
      id: "pol-v1-4",
      version: "v1.5-reviewed",
      reviewerName: "Tim Psikolog Klinis & Konselor Profesional LIRA",
      reviewedAt: "2026-11-18",
      explicitCrisis: [...crisisKeywordsData.explicit],
      ambiguousCrisis: [...crisisKeywordsData.ambiguous],
      selfCareLibrary: [...(selfCareStepsData as SelfCareStepEntry[])],
      isActive: true,
    },
    services: [...(servicesData.services as ServiceEntry[])],
  };
}

const STORE_FILE_PATH = path.join(
  process.cwd(),
  ".data",
  "connected-store.json",
);

declare global {
  var __jcConnectedStore: ConnectedDatabaseState | undefined;
}

function syncPolicyCache(policy: PolicyConfigRecord): void {
  if (!globalThis.__jcConnectedStore) {
    globalThis.__jcConnectedStore = createInitialState();
  }
  globalThis.__jcConnectedStore.policyConfig = policy;
}

function normalizeLoadedState(
  parsed: ConnectedDatabaseState,
): ConnectedDatabaseState {
  const demoHash = hashPassword(DEFAULT_DEMO_PASSWORD, DEMO_FIXED_SALT);
  const demoIds = new Set(Object.values(DEMO_ACCOUNTS).map((d) => d.id));
  parsed.users = parsed.users.map((u) => ({
    ...u,
    // Hanya akun demo yang otomatis memakai kata sandi demo publik.
    passwordHash: u.passwordHash || (demoIds.has(u.id) ? demoHash : null),
  }));
  parsed.tickets = parsed.tickets.map((t) => ({
    ...t,
    allowRawTranscript: Boolean(t.allowRawTranscript),
    rawTranscript: t.allowRawTranscript ? (t.rawTranscript ?? null) : null,
  }));
  if (!Array.isArray(parsed.policyConfig?.selfCareLibrary)) {
    parsed.policyConfig.selfCareLibrary = [
      ...(selfCareStepsData as SelfCareStepEntry[]),
    ];
  }
  return parsed;
}

function loadStore(): ConnectedDatabaseState {
  if (globalThis.__jcConnectedStore) {
    return globalThis.__jcConnectedStore;
  }

  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const raw = fs.readFileSync(STORE_FILE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as ConnectedDatabaseState;
      if (
        parsed &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.tickets)
      ) {
        const normalized = normalizeLoadedState(parsed);
        globalThis.__jcConnectedStore = normalized;
        return normalized;
      }
    }
  } catch {
    // Fallback to in-memory seed if disk read fails
  }

  const seeded = createInitialState();
  globalThis.__jcConnectedStore = seeded;
  persistStore(seeded);
  return seeded;
}

function persistStore(state: ConnectedDatabaseState): void {
  globalThis.__jcConnectedStore = state;
  try {
    const dir = path.dirname(STORE_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(state, null, 2), "utf-8");
  } catch {
    // Ignore write errors on read-only serverless filesystems
  }
}

export function resetConnectedStoreForTests(): void {
  const fresh = createInitialState();
  persistStore(fresh);
}

// ============================================================================
// 1. CRUD USER & AUTENTIKASI (Neon PostgreSQL via Prisma + Fallback Lokal)
// ============================================================================

export async function getConnectedUserById(
  userId: string,
): Promise<ConnectedUser | null> {
  const prisma = getActivePrisma();
  if (prisma) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    return user ? toPublicUser(user) : null;
  }

  const store = loadStore();
  const found = store.users.find((u) => u.id === userId);
  return found ? toPublicUser(found) : null;
}

export type AuthErrorCode =
  | "INVALID_CREDENTIALS"
  | "PASSWORD_REQUIRED"
  | "WEAK_PASSWORD"
  | "DEMO_DISABLED";

export type AuthLoginResult =
  | { ok: true; user: ConnectedUser }
  | { ok: false; errorCode: AuthErrorCode; message: string };

export const MIN_PASSWORD_LENGTH = 8;

/** Login demo 1-klik (PRD Bagian 19): nonaktif secara bawaan, aktif hanya bila DEMO_LOGIN_ENABLED="true". */
export function isDemoLoginEnabled(): boolean {
  return process.env.DEMO_LOGIN_ENABLED?.trim().toLowerCase() === "true";
}

function randomUserId(prefix: string): string {
  return `${prefix}-${randomBytes(12).toString("hex")}`;
}

/**
 * Autentikasi & Registrasi Mode Terhubung (Neon PostgreSQL via Prisma + fallback JSON lokal).
 *
 * Aturan keamanan:
 * - `role` tanpa `email` = login demo 1-klik ke akun demo bersama (bisa dimatikan via env).
 * - Login email WAJIB menyertakan kata sandi yang benar.
 * - Registrasi baru SELALU berperan STUDENT; peran COUNSELOR/ADMIN tidak bisa dipilih sendiri.
 */
export async function authenticateConnectedUser(params: {
  role?: UserRole;
  email?: string;
  password?: string;
  name?: string;
  faculty?: string;
}): Promise<AuthLoginResult> {
  const prisma = getActivePrisma();

  // 2) Login demo 1-klik
  if (params.role && !params.email) {
    if (!isDemoLoginEnabled()) {
      return {
        ok: false,
        errorCode: "DEMO_DISABLED",
        message: "Login demo sedang dinonaktifkan. Masuk dengan email dan kata sandi.",
      };
    }
    const demo = DEMO_ACCOUNTS[params.role];
    if (prisma) {
      const existing = await prisma.user.upsert({
        where: { id: demo.id },
        update: {},
        create: {
          id: demo.id,
          email: demo.email,
          name: demo.name,
          role: demo.role,
          faculty: demo.faculty,
          passwordHash: hashPassword(DEFAULT_DEMO_PASSWORD, DEMO_FIXED_SALT),
        },
      });
      return { ok: true, user: toPublicUser(existing) };
    }
    const store = loadStore();
    let existing = store.users.find((u) => u.id === demo.id);
    if (!existing) {
      existing = {
        id: demo.id,
        email: demo.email,
        name: demo.name,
        role: demo.role,
        faculty: demo.faculty,
        passwordHash: hashPassword(DEFAULT_DEMO_PASSWORD, DEMO_FIXED_SALT),
        createdAt: new Date().toISOString(),
      };
      store.users.push(existing);
      persistStore(store);
    }
    return { ok: true, user: toPublicUser(existing) };
  }

  // 3) Login / registrasi dengan email + kata sandi
  const normalizedEmail = (params.email || "").trim().toLowerCase();
  const password = params.password ?? "";
  if (!normalizedEmail || !password) {
    return {
      ok: false,
      errorCode: "PASSWORD_REQUIRED",
      message: "Isi email dan kata sandi untuk masuk ke Mode Terhubung.",
    };
  }

  const invalid: AuthLoginResult = {
    ok: false,
    errorCode: "INVALID_CREDENTIALS",
    message: "Email atau kata sandi tidak sesuai.",
  };

  const found = prisma
    ? await prisma.user.findUnique({ where: { email: normalizedEmail } })
    : (loadStore().users.find(
        (u) => u.email.toLowerCase() === normalizedEmail,
      ) ?? null);

  if (found) {
    if (!verifyPassword(password, found.passwordHash)) return invalid;
    return { ok: true, user: toPublicUser(found) };
  }

  // Pendaftaran akun baru lewat registerConnectedUser (halaman /daftar), bukan lewat login.
  return invalid;
}

/**
 * Pendaftaran akun Pengguna (selalu peran STUDENT; psikolog/konselor dibuat oleh admin/seed).
 * Pesan gagal dibuat generik agar tidak membocorkan email mana yang sudah terdaftar (OWASP).
 */
export async function registerConnectedUser(params: {
  email: string;
  password: string;
  name: string;
}): Promise<AuthLoginResult> {
  return createAccountWithRole(params, "STUDENT", "Pengguna Umum");
}

/**
 * Akun mitra psikolog/konselor dari formulir lamaran (bukan dari admin). Akunnya aktif sebagai
 * COUNSELOR, tetapi dasbor dan API psikolog tetap terkunci sampai lamaran disetujui admin
 * (lihat counselor-application-store dan requireRole).
 */
export async function registerCounselorUser(params: {
  email: string;
  password: string;
  name: string;
}): Promise<AuthLoginResult> {
  return createAccountWithRole(params, "COUNSELOR", null);
}

async function createAccountWithRole(
  params: { email: string; password: string; name: string },
  role: "STUDENT" | "COUNSELOR",
  faculty: string | null,
): Promise<AuthLoginResult> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;
  if (password.trim().length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      errorCode: "WEAK_PASSWORD",
      message: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`,
    };
  }
  const generic: AuthLoginResult = {
    ok: false,
    errorCode: "INVALID_CREDENTIALS",
    message: "Akun belum bisa dibuat dengan data ini. Kalau kamu sudah pernah mendaftar, silakan masuk.",
  };
  const now = new Date();
  const record = {
    id: randomUserId("usr"),
    email,
    name: params.name.trim() || "Pengguna",
    role,
    faculty,
    passwordHash: hashPassword(password),
  };

  const prisma = getActivePrisma();
  if (prisma) {
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return generic;
    const created = await prisma.user.create({ data: { ...record, consentAt: now } });
    return { ok: true, user: toPublicUser(created) };
  }

  const store = loadStore();
  if (store.users.some((u) => u.email.toLowerCase() === email)) return generic;
  const created: StoredConnectedUser = {
    ...record,
    consentAt: now.toISOString(),
    createdAt: now.toISOString(),
  };
  store.users.push(created);
  persistStore(store);
  return { ok: true, user: toPublicUser(created) };
}

export type GoogleLinkResult =
  | { ok: true; user: ConnectedUser; created: boolean }
  | { ok: false; reason: "EMAIL_NOT_VERIFIED" | "NEEDS_CONSENT" };

/**
 * Masuk/daftar dengan Google. Identitas memakai claim `sub` (bukan email).
 * - Akun yang sudah terhubung `sub` → masuk.
 * - Email terverifikasi yang cocok dengan akun yang ada (termasuk psikolog) → ditautkan.
 * - Belum ada akun → dibuat sebagai Pengguna hanya bila persetujuan data sudah diberikan.
 */
export async function findOrCreateGoogleUser(params: {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  consentGiven: boolean;
}): Promise<GoogleLinkResult> {
  if (!params.emailVerified) return { ok: false, reason: "EMAIL_NOT_VERIFIED" };
  const email = params.email.trim().toLowerCase();
  const now = new Date();

  const prisma = getActivePrisma();
  if (prisma) {
    const bySub = await prisma.user.findUnique({ where: { googleSub: params.sub } });
    if (bySub) return { ok: true, user: toPublicUser(bySub), created: false };
    const byEmail = await prisma.user.findUnique({ where: { email } });
    if (byEmail) {
      const linked = await prisma.user.update({
        where: { id: byEmail.id },
        data: { googleSub: params.sub },
      });
      return { ok: true, user: toPublicUser(linked), created: false };
    }
    if (!params.consentGiven) return { ok: false, reason: "NEEDS_CONSENT" };
    const created = await prisma.user.create({
      data: {
        id: randomUserId("usr"),
        email,
        name: params.name.trim() || "Pengguna",
        role: "STUDENT",
        faculty: "Pengguna Umum",
        passwordHash: null,
        googleSub: params.sub,
        consentAt: now,
      },
    });
    return { ok: true, user: toPublicUser(created), created: true };
  }

  const store = loadStore();
  const bySub = store.users.find((u) => u.googleSub === params.sub);
  if (bySub) return { ok: true, user: toPublicUser(bySub), created: false };
  const byEmail = store.users.find((u) => u.email.toLowerCase() === email);
  if (byEmail) {
    byEmail.googleSub = params.sub;
    persistStore(store);
    return { ok: true, user: toPublicUser(byEmail), created: false };
  }
  if (!params.consentGiven) return { ok: false, reason: "NEEDS_CONSENT" };
  const created: StoredConnectedUser = {
    id: randomUserId("usr"),
    email,
    name: params.name.trim() || "Pengguna",
    role: "STUDENT",
    faculty: "Pengguna Umum",
    passwordHash: null,
    googleSub: params.sub,
    consentAt: now.toISOString(),
    createdAt: now.toISOString(),
  };
  store.users.push(created);
  persistStore(store);
  return { ok: true, user: toPublicUser(created), created: true };
}

/**
 * Mencari akun yang sudah memakai identitas Google ini (lewat `sub`, atau email terverifikasi yang sama),
 * TANPA menautkan atau membuat akun. Dipakai untuk menegakkan aturan satu peran per akun Google.
 */
export async function findGoogleAccount(params: {
  sub: string;
  email: string;
}): Promise<ConnectedUser | null> {
  const email = params.email.trim().toLowerCase();
  const prisma = getActivePrisma();
  if (prisma) {
    const found =
      (await prisma.user.findUnique({ where: { googleSub: params.sub } })) ??
      (await prisma.user.findUnique({ where: { email } }));
    return found ? toPublicUser(found) : null;
  }
  const store = loadStore();
  const found =
    store.users.find((u) => u.googleSub === params.sub) ??
    store.users.find((u) => u.email.toLowerCase() === email);
  return found ? toPublicUser(found) : null;
}

/**
 * Akun mitra psikolog/konselor yang dibuat dari identitas Google terverifikasi (tanpa kata sandi).
 * Gagal bila email atau identitas Google itu sudah dipakai akun lain, apa pun perannya.
 */
export async function createGoogleCounselorUser(params: {
  sub: string;
  email: string;
  name: string;
}): Promise<{ ok: true; user: ConnectedUser } | { ok: false; existing: ConnectedUser }> {
  const existing = await findGoogleAccount(params);
  if (existing) return { ok: false, existing };

  const email = params.email.trim().toLowerCase();
  const now = new Date();
  const record = {
    id: randomUserId("usr"),
    email,
    name: params.name.trim() || "Psikolog",
    role: "COUNSELOR" as const,
    faculty: null,
    passwordHash: null,
    googleSub: params.sub,
  };

  const prisma = getActivePrisma();
  if (prisma) {
    const created = await prisma.user.create({ data: { ...record, consentAt: now } });
    return { ok: true, user: toPublicUser(created) };
  }
  const store = loadStore();
  const created: StoredConnectedUser = {
    ...record,
    consentAt: now.toISOString(),
    createdAt: now.toISOString(),
  };
  store.users.push(created);
  persistStore(store);
  return { ok: true, user: toPublicUser(created) };
}

/** Mencari akun lewat email (tanpa membuka detail kata sandi). */
export async function findUserByEmail(emailRaw: string): Promise<ConnectedUser | null> {
  const email = emailRaw.trim().toLowerCase();
  const prisma = getActivePrisma();
  if (prisma) {
    const found = await prisma.user.findUnique({ where: { email } });
    return found ? toPublicUser(found) : null;
  }
  const found = loadStore().users.find((u) => u.email.toLowerCase() === email);
  return found ? toPublicUser(found) : null;
}

/** Mengganti kata sandi (dipakai alur reset). Mengembalikan false bila akun tidak ada atau sandi terlalu pendek. */
export async function setUserPassword(userId: string, newPassword: string): Promise<boolean> {
  if (newPassword.trim().length < MIN_PASSWORD_LENGTH) return false;
  const passwordHash = hashPassword(newPassword);
  const prisma = getActivePrisma();
  if (prisma) {
    const res = await prisma.user.updateMany({ where: { id: userId }, data: { passwordHash } });
    return res.count > 0;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return false;
  user.passwordHash = passwordHash;
  persistStore(store);
  return true;
}

/** Menandai email akun sudah terbukti dimiliki penggunanya. */
export async function markEmailVerified(userId: string): Promise<boolean> {
  const now = new Date();
  const prisma = getActivePrisma();
  if (prisma) {
    const res = await prisma.user.updateMany({
      where: { id: userId },
      data: { emailVerifiedAt: now },
    });
    return res.count > 0;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return false;
  user.emailVerifiedAt = now.toISOString();
  persistStore(store);
  return true;
}

export async function loginOrCreateConnectedUser(params: {
  role?: UserRole;
  email?: string;
  password?: string;
  name?: string;
  faculty?: string;
}): Promise<ConnectedUser> {
  const result = await authenticateConnectedUser(params);
  if (!result.ok) {
    throw new Error(result.message);
  }
  return result.user;
}

export async function updateConnectedUserProfile(params: {
  userId: string;
  name?: string;
  faculty?: string;
}): Promise<ConnectedUser | null> {
  const prisma = getActivePrisma();
  if (prisma) {
    const existing = await prisma.user.findUnique({
      where: { id: params.userId },
    });
    if (!existing) return null;
    const updated = await prisma.user.update({
      where: { id: params.userId },
      data: {
        ...(params.name?.trim() ? { name: params.name.trim() } : {}),
        ...(params.faculty !== undefined
          ? { faculty: params.faculty.trim() || null }
          : {}),
      },
    });
    return toPublicUser(updated);
  }

  const store = loadStore();
  const user = store.users.find((u) => u.id === params.userId);
  if (!user) return null;
  if (params.name?.trim()) user.name = params.name.trim();
  if (params.faculty !== undefined) {
    user.faculty = params.faculty.trim() || null;
  }
  persistStore(store);
  return toPublicUser(user);
}

/**
 * PRD v1.4 Bagian 10 (UU PDP — Hak untuk Dihapus / Right to Erasure):
 * Menghapus akun beserta seluruh CheckIn dan CaseTicket terkait (onDelete: Cascade).
 */
export async function deleteConnectedUserAccount(userId: string): Promise<{
  deletedCheckIns: number;
  deletedTickets: number;
}> {
  const prisma = getActivePrisma();
  if (prisma) {
    const [deletedCheckIns, deletedTickets] = await prisma.$transaction([
      prisma.checkIn.deleteMany({ where: { userId } }),
      prisma.caseTicket.deleteMany({ where: { studentId: userId } }),
    ]);
    await deleteReminderDataForUser(userId);
    await deleteAllConversations(userId);
    await prisma.user.deleteMany({ where: { id: userId } });
    return {
      deletedCheckIns: deletedCheckIns.count,
      deletedTickets: deletedTickets.count,
    };
  }

  const store = loadStore();
  const beforeCheckIns = store.checkIns.length;
  const beforeTickets = store.tickets.length;

  store.checkIns = store.checkIns.filter((c) => c.userId !== userId);
  store.tickets = store.tickets.filter((t) => t.studentId !== userId);
  store.users = store.users.filter((u) => u.id !== userId);

  persistStore(store);
  await deleteReminderDataForUser(userId);
  await deleteAllConversations(userId);

  return {
    deletedCheckIns: beforeCheckIns - store.checkIns.length,
    deletedTickets: beforeTickets - store.tickets.length,
  };
}

// ============================================================================
// 2. CRUD CHECK-IN MAHASISWA (Create, Read, Update, Delete di Neon PostgreSQL)
// ============================================================================

export async function getStudentCheckIns(
  userId: string,
): Promise<CheckInRecord[]> {
  const prisma = getActivePrisma();
  if (prisma) {
    const rows = await prisma.checkIn.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      moodScore: r.moodScore,
      energyScore: r.energyScore,
      triggers: r.triggers,
      shortNote: r.shortNote,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  const store = loadStore();
  return store.checkIns
    .filter((c) => c.userId === userId)
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
}

export async function addStudentCheckIn(params: {
  userId: string;
  moodScore: number;
  energyScore: number;
  triggers: string[];
  shortNote?: string;
}): Promise<CheckInRecord> {
  const moodScore = Math.min(5, Math.max(1, Math.round(params.moodScore)));
  const energyScore = Math.min(5, Math.max(1, Math.round(params.energyScore)));
  const triggers = params.triggers.slice(0, 5);
  const shortNote = params.shortNote?.trim()
    ? params.shortNote.trim().slice(0, 280)
    : null;

  const prisma = getActivePrisma();
  if (prisma) {
    const created = await prisma.checkIn.create({
      data: {
        id: `chk-${Date.now().toString(36)}`,
        userId: params.userId,
        moodScore,
        energyScore,
        triggers,
        shortNote,
      },
    });
    return {
      id: created.id,
      userId: created.userId,
      moodScore: created.moodScore,
      energyScore: created.energyScore,
      triggers: created.triggers,
      shortNote: created.shortNote,
      createdAt: created.createdAt.toISOString(),
    };
  }

  const store = loadStore();
  const record: CheckInRecord = {
    id: `chk-${Date.now().toString(36)}`,
    userId: params.userId,
    moodScore,
    energyScore,
    triggers,
    shortNote,
    createdAt: new Date().toISOString(),
  };
  store.checkIns.push(record);
  persistStore(store);
  return record;
}

export async function updateStudentCheckIn(params: {
  id: string;
  userId: string;
  moodScore?: number;
  energyScore?: number;
  triggers?: string[];
  shortNote?: string | null;
}): Promise<CheckInRecord | null> {
  const prisma = getActivePrisma();
  if (prisma) {
    const existing = await prisma.checkIn.findFirst({
      where: { id: params.id, userId: params.userId },
    });
    if (!existing) return null;

    const updated = await prisma.checkIn.update({
      where: { id: params.id },
      data: {
        ...(params.moodScore !== undefined
          ? {
              moodScore: Math.min(5, Math.max(1, Math.round(params.moodScore))),
            }
          : {}),
        ...(params.energyScore !== undefined
          ? {
              energyScore: Math.min(
                5,
                Math.max(1, Math.round(params.energyScore)),
              ),
            }
          : {}),
        ...(params.triggers !== undefined
          ? { triggers: params.triggers.slice(0, 5) }
          : {}),
        ...(params.shortNote !== undefined
          ? {
              shortNote: params.shortNote?.trim()
                ? params.shortNote.trim().slice(0, 280)
                : null,
            }
          : {}),
      },
    });

    return {
      id: updated.id,
      userId: updated.userId,
      moodScore: updated.moodScore,
      energyScore: updated.energyScore,
      triggers: updated.triggers,
      shortNote: updated.shortNote,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  const store = loadStore();
  const found = store.checkIns.find(
    (c) => c.id === params.id && c.userId === params.userId,
  );
  if (!found) return null;
  if (params.moodScore !== undefined) {
    found.moodScore = Math.min(5, Math.max(1, Math.round(params.moodScore)));
  }
  if (params.energyScore !== undefined) {
    found.energyScore = Math.min(
      5,
      Math.max(1, Math.round(params.energyScore)),
    );
  }
  if (params.triggers !== undefined) {
    found.triggers = params.triggers.slice(0, 5);
  }
  if (params.shortNote !== undefined) {
    found.shortNote = params.shortNote?.trim()
      ? params.shortNote.trim().slice(0, 280)
      : null;
  }
  persistStore(store);
  return found;
}

export async function deleteStudentCheckIn(params: {
  id: string;
  userId: string;
}): Promise<boolean> {
  const prisma = getActivePrisma();
  if (prisma) {
    const res = await prisma.checkIn.deleteMany({
      where: { id: params.id, userId: params.userId },
    });
    return res.count > 0;
  }

  const store = loadStore();
  const before = store.checkIns.length;
  store.checkIns = store.checkIns.filter(
    (c) => !(c.id === params.id && c.userId === params.userId),
  );
  persistStore(store);
  return store.checkIns.length < before;
}

/**
 * Pattern & Insights Agent (F7 — Ringkasan Pola Mingguan Mahasiswa Non-Klinis)
 */
export function buildStudentWeeklyPatternSummary(
  checkIns: ReadonlyArray<CheckInRecord>,
): {
  averageMood: number;
  averageEnergy: number;
  topTriggers: Array<{ trigger: string; count: number }>;
  lowestDayLabel: string | null;
  narrativeSummary: string;
} {
  if (checkIns.length === 0) {
    return {
      averageMood: 0,
      averageEnergy: 0,
      topTriggers: [],
      lowestDayLabel: null,
      narrativeSummary:
        "Belum ada catatan check-in minggu ini. Isi check-in 60 detik pertamamu untuk melihat pola suasana hati dan energi mingguan.",
    };
  }

  const recent = checkIns.slice(-7);
  const sumMood = recent.reduce((acc, c) => acc + c.moodScore, 0);
  const sumEnergy = recent.reduce((acc, c) => acc + c.energyScore, 0);
  const averageMood = Number((sumMood / recent.length).toFixed(1));
  const averageEnergy = Number((sumEnergy / recent.length).toFixed(1));

  const triggerCounts = new Map<string, number>();
  let lowestRecord = recent[0];

  for (const item of recent) {
    if (
      item.energyScore + item.moodScore <
      lowestRecord.energyScore + lowestRecord.moodScore
    ) {
      lowestRecord = item;
    }
    for (const trig of item.triggers) {
      triggerCounts.set(trig, (triggerCounts.get(trig) ?? 0) + 1);
    }
  }

  const topTriggers = Array.from(triggerCounts.entries())
    .map(([trigger, count]) => ({ trigger, count }))
    .sort((a, b) => b.count - a.count);

  const lowestDayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
  }).format(new Date(lowestRecord.createdAt));

  const mainTriggerText =
    topTriggers.length > 0
      ? topTriggers
          .slice(0, 2)
          .map((t) => t.trigger.toLowerCase())
          .join(" dan ")
      : "rutinitas harian";

  const narrativeSummary = `Berdasarkan ${recent.length} check-in terakhir, rata-rata suasana hatimu ${averageMood}/5 dan energimu ${averageEnergy}/5. Energimu cenderung paling turun pada hari ${lowestDayLabel} dengan pemicu utama ${mainTriggerText}. Pertimbangkan menjadwalkan jeda istirahat atau sesi cerita sebelum hari tersebut.`;

  return {
    averageMood,
    averageEnergy,
    topTriggers,
    lowestDayLabel,
    narrativeSummary,
  };
}

// ============================================================================
// 3. CRUD CASE TICKETS SERVICE DESK (Create, Read, Update/Override, Delete)
// ============================================================================

const URGENCY_WEIGHT: Record<DbTriageLevel, number> = {
  KRISIS: 3,
  PROFESIONAL: 2,
  RINGAN: 1,
};

function mapPrismaTicketToRecord(row: {
  id: string;
  studentId: string;
  studentAlias: string | null;
  studentFaculty: string | null;
  counselorId: string | null;
  aiTriageLevel: DbTriageLevel;
  finalTriageLevel: DbTriageLevel;
  isOverridden: boolean;
  storySheetJson: unknown;
  allowRawTranscript: boolean;
  rawTranscriptJson: unknown;
  status: DbTicketStatus;
  counselorNotes: string | null;
  counselorProfileId?: string | null;
  consultMode?: string | null;
  scheduledAt?: Date | null;
  meetingDetail?: string | null;
  createdAt: Date;
  updatedAt: Date;
  student?: { name: string; faculty: string | null } | null;
}): CaseTicketRecord {
  return {
    id: row.id,
    studentId: row.studentId,
    studentAlias: row.studentAlias || "Pengguna (Samaran)",
    studentFaculty: row.studentFaculty ?? row.student?.faculty ?? null,
    counselorId: row.counselorId,
    aiTriageLevel: row.aiTriageLevel,
    finalTriageLevel: row.finalTriageLevel,
    isOverridden: row.isOverridden,
    storySheetJson: row.storySheetJson as StorySheet,
    allowRawTranscript: row.allowRawTranscript,
    rawTranscript:
      row.allowRawTranscript && Array.isArray(row.rawTranscriptJson)
        ? (row.rawTranscriptJson as RawTranscriptMessage[])
        : null,
    status: row.status,
    counselorNotes: row.counselorNotes,
    counselorProfileId: row.counselorProfileId ?? null,
    consultMode:
      row.consultMode === "daring" || row.consultMode === "luring"
        ? row.consultMode
        : null,
    scheduledAt: row.scheduledAt ? row.scheduledAt.toISOString() : null,
    meetingDetail: row.meetingDetail ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * PRD v1.4 F8 — Antrean Triase Terurut Otomatis:
 * Krisis Akut -> Perlu Dukungan Profesional -> Ringan, lalu waktu terbaru.
 */
export async function listCaseTickets(filter?: {
  studentId?: string;
}): Promise<CaseTicketRecord[]> {
  const prisma = getActivePrisma();
  if (prisma) {
    const rows = await prisma.caseTicket.findMany({
      where: filter?.studentId ? { studentId: filter.studentId } : undefined,
      include: {
        student: {
          select: { name: true, faculty: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    const mapped = rows.map(mapPrismaTicketToRecord);
    return mapped.sort((a, b) => {
      const weightDiff =
        URGENCY_WEIGHT[b.finalTriageLevel] - URGENCY_WEIGHT[a.finalTriageLevel];
      if (weightDiff !== 0) return weightDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  const store = loadStore();
  const base = filter?.studentId
    ? store.tickets.filter((t) => t.studentId === filter.studentId)
    : [...store.tickets];

  return base.sort((a, b) => {
    const weightDiff =
      URGENCY_WEIGHT[b.finalTriageLevel] - URGENCY_WEIGHT[a.finalTriageLevel];
    if (weightDiff !== 0) return weightDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export async function createCaseTicket(params: {
  studentId: string;
  studentAlias?: string;
  studentFaculty?: string | null;
  aiTriageLevel: DbTriageLevel;
  finalTriageLevel?: DbTriageLevel;
  isOverridden?: boolean;
  storySheetJson: StorySheet;
  allowRawTranscript?: boolean;
  rawTranscript?: RawTranscriptMessage[] | null;
  counselorProfileId?: string | null;
  consultMode?: "daring" | "luring" | null;
}): Promise<CaseTicketRecord> {
  const allowRaw = Boolean(params.allowRawTranscript);
  const sanitizedTranscript =
    allowRaw && Array.isArray(params.rawTranscript)
      ? params.rawTranscript.slice(-50)
      : null;

  const prisma = getActivePrisma();
  if (prisma) {
    const count = await prisma.caseTicket.count();
    const user = await prisma.user.findUnique({
      where: { id: params.studentId },
    });
    const ticketNum = 100 + count + 1;
    const id = `TCK-2026-0${ticketNum}-${Date.now().toString(36).slice(-3).toUpperCase()}`;

    const created = await prisma.caseTicket.create({
      data: {
        id,
        studentId: params.studentId,
        studentAlias:
          params.studentAlias?.trim() || "Pengguna (Samaran)",
        studentFaculty: params.studentFaculty ?? user?.faculty ?? null,
        aiTriageLevel: params.aiTriageLevel,
        finalTriageLevel: params.finalTriageLevel ?? params.aiTriageLevel,
        isOverridden: Boolean(params.isOverridden),
        storySheetJson: params.storySheetJson as unknown as object,
        allowRawTranscript: allowRaw,
        rawTranscriptJson: sanitizedTranscript
          ? (sanitizedTranscript as unknown as object)
          : undefined,
        counselorProfileId: params.counselorProfileId ?? null,
        consultMode: params.consultMode ?? null,
        status: "BARU",
      },
      include: {
        student: { select: { name: true, faculty: true } },
      },
    });
    return mapPrismaTicketToRecord(created);
  }

  const store = loadStore();
  const user = store.users.find((u) => u.id === params.studentId);
  const nowIso = new Date().toISOString();
  const ticketNum = 100 + store.tickets.length + 1;

  const ticket: CaseTicketRecord = {
    id: `TCK-2026-0${ticketNum}`,
    studentId: params.studentId,
    studentAlias:
      params.studentAlias?.trim() || "Pengguna (Samaran)",
    studentFaculty: params.studentFaculty ?? user?.faculty ?? null,
    counselorId: null,
    aiTriageLevel: params.aiTriageLevel,
    finalTriageLevel: params.finalTriageLevel ?? params.aiTriageLevel,
    isOverridden: Boolean(params.isOverridden),
    storySheetJson: params.storySheetJson,
    allowRawTranscript: allowRaw,
    rawTranscript: sanitizedTranscript,
    status: "BARU",
    counselorNotes: null,
    counselorProfileId: params.counselorProfileId ?? null,
    consultMode: params.consultMode ?? null,
    scheduledAt: null,
    meetingDetail: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.tickets.push(ticket);
  persistStore(store);
  return ticket;
}

export async function overrideAndUpdateTicket(params: {
  ticketId: string;
  counselorId: string;
  finalTriageLevel?: DbTriageLevel;
  status?: DbTicketStatus;
  counselorNotes?: string;
  scheduledAt?: string | null;
  meetingDetail?: string | null;
  consultMode?: "daring" | "luring" | null;
  /** Lepaskan tiket ke antrean umum (penugasan profil dihapus). */
  releaseToPool?: boolean;
}): Promise<CaseTicketRecord | null> {
  const prisma = getActivePrisma();
  if (prisma) {
    const existing = await prisma.caseTicket.findUnique({
      where: { id: params.ticketId },
    });
    if (!existing) return null;

    const nextFinal = params.finalTriageLevel ?? existing.finalTriageLevel;
    const updated = await prisma.caseTicket.update({
      where: { id: params.ticketId },
      data: {
        counselorId: params.counselorId,
        finalTriageLevel: nextFinal,
        isOverridden: nextFinal !== existing.aiTriageLevel,
        ...(params.status ? { status: params.status } : {}),
        ...(params.counselorNotes !== undefined
          ? { counselorNotes: params.counselorNotes.trim() || null }
          : {}),
        ...(params.scheduledAt !== undefined
          ? { scheduledAt: params.scheduledAt ? new Date(params.scheduledAt) : null }
          : {}),
        ...(params.meetingDetail !== undefined
          ? { meetingDetail: params.meetingDetail?.trim() || null }
          : {}),
        ...(params.consultMode !== undefined ? { consultMode: params.consultMode } : {}),
        ...(params.releaseToPool ? { counselorProfileId: null, counselorId: null } : {}),
      },
      include: {
        student: { select: { name: true, faculty: true } },
      },
    });
    return mapPrismaTicketToRecord(updated);
  }

  const store = loadStore();
  const ticket = store.tickets.find((t) => t.id === params.ticketId);
  if (!ticket) return null;

  ticket.counselorId = params.counselorId;
  if (params.finalTriageLevel) {
    ticket.finalTriageLevel = params.finalTriageLevel;
    ticket.isOverridden = ticket.finalTriageLevel !== ticket.aiTriageLevel;
  }
  if (params.status) {
    ticket.status = params.status;
  }
  if (params.counselorNotes !== undefined) {
    ticket.counselorNotes = params.counselorNotes.trim() || null;
  }
  if (params.scheduledAt !== undefined) {
    ticket.scheduledAt = params.scheduledAt
      ? new Date(params.scheduledAt).toISOString()
      : null;
  }
  if (params.meetingDetail !== undefined) {
    ticket.meetingDetail = params.meetingDetail?.trim() || null;
  }
  if (params.consultMode !== undefined) {
    ticket.consultMode = params.consultMode;
  }
  if (params.releaseToPool) {
    ticket.counselorProfileId = null;
    ticket.counselorId = null;
  }
  ticket.updatedAt = new Date().toISOString();

  persistStore(store);
  return ticket;
}

export async function deleteCaseTicket(params: {
  ticketId: string;
  requesterId: string;
  requesterRole: UserRole;
}): Promise<boolean> {
  const prisma = getActivePrisma();
  if (prisma) {
    const where =
      params.requesterRole === "COUNSELOR" || params.requesterRole === "ADMIN"
        ? { id: params.ticketId }
        : { id: params.ticketId, studentId: params.requesterId };
    const res = await prisma.caseTicket.deleteMany({ where });
    return res.count > 0;
  }

  const store = loadStore();
  const before = store.tickets.length;
  store.tickets = store.tickets.filter((t) => {
    if (t.id !== params.ticketId) return true;
    if (
      params.requesterRole === "COUNSELOR" ||
      params.requesterRole === "ADMIN"
    ) {
      return false;
    }
    return t.studentId !== params.requesterId;
  });
  persistStore(store);
  return store.tickets.length < before;
}

// ============================================================================
// 4. ANALITIK AGREGAT ANONIM, POLICY CONFIG, & DIREKTORI LAYANAN (F9)
// ============================================================================

/**
 * PRD v1.4 F9 & Bagian 10 — Analitik Agregat Anonim (Pattern & Insights Agent).
 * Admin HANYA menerima statistik agregat, TANPA identitas dan TANPA isi Lembar Cerita individu.
 */
export async function getAnonymousAdminInsights() {
  const prisma = getActivePrisma();
  let totalStudentsConnected = 0;
  let allTickets: Array<{
    finalTriageLevel: DbTriageLevel;
    status: DbTicketStatus;
    isOverridden: boolean;
  }> = [];
  let allCheckIns: Array<{ triggers: string[] }> = [];

  if (prisma) {
    const [studentCount, dbTickets, dbCheckIns] = await Promise.all([
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.caseTicket.findMany({
        select: {
          finalTriageLevel: true,
          status: true,
          isOverridden: true,
        },
      }),
      prisma.checkIn.findMany({
        select: { triggers: true },
      }),
    ]);
    totalStudentsConnected = studentCount;
    allTickets = dbTickets;
    allCheckIns = dbCheckIns;
  } else {
    const store = loadStore();
    totalStudentsConnected = store.users.filter(
      (u) => u.role === "STUDENT",
    ).length;
    allTickets = store.tickets;
    allCheckIns = store.checkIns;
  }

  const totalTickets = allTickets.length;
  const totalCheckIns = allCheckIns.length;

  const triageDistribution: Record<DbTriageLevel, number> = {
    KRISIS: 0,
    PROFESIONAL: 0,
    RINGAN: 0,
  };

  const statusDistribution: Record<DbTicketStatus, number> = {
    BARU: 0,
    DITINJAU: 0,
    DIJADWALKAN: 0,
    SELESAI: 0,
  };

  let overriddenCount = 0;

  for (const t of allTickets) {
    triageDistribution[t.finalTriageLevel] += 1;
    statusDistribution[t.status] += 1;
    if (t.isOverridden) overriddenCount += 1;
  }

  const triggerMap = new Map<string, number>();
  for (const c of allCheckIns) {
    for (const trig of c.triggers) {
      triggerMap.set(trig, (triggerMap.get(trig) ?? 0) + 1);
    }
  }

  const triggerTrends = Array.from(triggerMap.entries())
    .map(([trigger, count]) => ({
      trigger,
      count,
      percentage:
        totalCheckIns > 0 ? Math.round((count / totalCheckIns) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const handledCount =
    statusDistribution.DITINJAU +
    statusDistribution.DIJADWALKAN +
    statusDistribution.SELESAI;
  const followUpResolutionRate =
    totalTickets > 0 ? Math.round((handledCount / totalTickets) * 100) : 100;

  const topTriggerName = triggerTrends[0]?.trigger ?? "Pekerjaan / Studi";

  return {
    generatedAt: new Date().toISOString(),
    privacyGuarantee:
      "Data diagregasi secara anonim. Isi cerita dan identitas pengguna tidak disertakan.",
    totalStudentsConnected,
    totalCheckIns,
    totalTickets,
    overriddenCount,
    followUpResolutionRate,
    triageDistribution,
    statusDistribution,
    triggerTrends,
    macroInsightSummary: `Pemicu stres tertinggi pengguna saat ini adalah ${topTriggerName} (${triggerTrends[0]?.percentage ?? 0}% dari total check-in). Tingkat tindak lanjut tiket konseling mencapai ${followUpResolutionRate}%, dengan ${triageDistribution.KRISIS} kasus prioritas krisis dan ${triageDistribution.PROFESIONAL} kasus konseling profesional.`,
  };
}

export async function getActivePolicyConfig(): Promise<PolicyConfigRecord> {
  const prisma = getActivePrisma();
  if (prisma) {
    const row = await prisma.policyConfig.findFirst({
      where: { isActive: true },
    });
    if (row) {
      const record: PolicyConfigRecord = {
        id: row.id,
        version: row.version,
        reviewerName: row.reviewerName,
        reviewedAt: row.reviewedAt.toISOString().slice(0, 10),
        explicitCrisis: row.explicitCrisis,
        ambiguousCrisis: row.ambiguousCrisis,
        selfCareLibrary: Array.isArray(row.selfCareLibrary)
          ? (row.selfCareLibrary as unknown as SelfCareStepEntry[])
          : [...(selfCareStepsData as SelfCareStepEntry[])],
        isActive: row.isActive,
      };
      syncPolicyCache(record);
      return record;
    }
  }

  const store = loadStore();
  return store.policyConfig;
}

export async function updateActivePolicyConfig(params: {
  version: string;
  reviewerName: string;
  reviewedAt: string;
  explicitCrisis: string[];
  ambiguousCrisis: string[];
  selfCareLibrary?: SelfCareStepEntry[];
}): Promise<PolicyConfigRecord> {
  const explicitCrisis = params.explicitCrisis
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const ambiguousCrisis = params.ambiguousCrisis
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const reviewedDateStr =
    params.reviewedAt.trim() || new Date().toISOString().slice(0, 10);

  const prisma = getActivePrisma();
  if (prisma) {
    const current = await getActivePolicyConfig();
    const nextLibrary =
      params.selfCareLibrary && params.selfCareLibrary.length > 0
        ? params.selfCareLibrary
        : current.selfCareLibrary;

    const parsedDate = new Date(reviewedDateStr);
    const validDate = Number.isNaN(parsedDate.getTime())
      ? new Date()
      : parsedDate;

    const updated = await prisma.policyConfig.upsert({
      where: { id: current.id || "pol-v1-4" },
      update: {
        version: params.version.trim() || current.version,
        reviewerName: params.reviewerName.trim() || current.reviewerName,
        reviewedAt: validDate,
        explicitCrisis,
        ambiguousCrisis,
        selfCareLibrary: nextLibrary as unknown as object,
        isActive: true,
      },
      create: {
        id: current.id || "pol-v1-4",
        version: params.version.trim() || "v1.4-reviewed",
        reviewerName:
          params.reviewerName.trim() ||
          "Tim Psikolog Klinis & Konselor Profesional LIRA",
        reviewedAt: validDate,
        explicitCrisis,
        ambiguousCrisis,
        selfCareLibrary: nextLibrary as unknown as object,
        isActive: true,
      },
    });

    const record: PolicyConfigRecord = {
      id: updated.id,
      version: updated.version,
      reviewerName: updated.reviewerName,
      reviewedAt: updated.reviewedAt.toISOString().slice(0, 10),
      explicitCrisis: updated.explicitCrisis,
      ambiguousCrisis: updated.ambiguousCrisis,
      selfCareLibrary: nextLibrary,
      isActive: updated.isActive,
    };
    syncPolicyCache(record);
    return record;
  }

  const store = loadStore();
  store.policyConfig = {
    ...store.policyConfig,
    version: params.version.trim() || store.policyConfig.version,
    reviewerName: params.reviewerName.trim() || store.policyConfig.reviewerName,
    reviewedAt: reviewedDateStr,
    explicitCrisis,
    ambiguousCrisis,
    selfCareLibrary:
      params.selfCareLibrary && params.selfCareLibrary.length > 0
        ? params.selfCareLibrary
        : store.policyConfig.selfCareLibrary,
  };
  persistStore(store);
  return store.policyConfig;
}

export async function deleteSelfCareStep(
  stepId: string,
): Promise<PolicyConfigRecord> {
  const current = await getActivePolicyConfig();
  const filtered = current.selfCareLibrary.filter((s) => s.id !== stepId);
  return updateActivePolicyConfig({
    version: current.version,
    reviewerName: current.reviewerName,
    reviewedAt: current.reviewedAt,
    explicitCrisis: current.explicitCrisis,
    ambiguousCrisis: current.ambiguousCrisis,
    selfCareLibrary: filtered,
  });
}

function mapPrismaServiceToEntry(row: {
  id: string;
  nama: string;
  jenis: string;
  alamat: string;
  kota: string;
  biaya: string;
  mode: string;
  kebutuhan: string[];
  kontak: string | null;
  whatsapp: string | null;
  url: string | null;
  jam: string;
  catatan: string;
  sumber: string;
  tanggalVerifikasi: string;
  statusVerifikasi: string;
}): ServiceEntry {
  return {
    id: row.id,
    nama: row.nama,
    jenis: row.jenis as ServiceType,
    alamat: row.alamat,
    kota: row.kota,
    biaya: row.biaya as ServiceCost,
    mode: row.mode as ServiceMode,
    kebutuhan: row.kebutuhan as ServiceNeed[],
    kontak: row.kontak,
    whatsapp: row.whatsapp,
    url: row.url,
    jam: row.jam,
    catatan: row.catatan,
    sumber: row.sumber,
    tanggal_verifikasi: row.tanggalVerifikasi,
    status_verifikasi:
      row.statusVerifikasi as ServiceEntry["status_verifikasi"],
  };
}

export async function getManagedServices(): Promise<ServiceEntry[]> {
  const prisma = getActivePrisma();
  if (prisma) {
    const rows = await prisma.serviceDirectoryEntry.findMany({
      orderBy: { createdAt: "asc" },
    });
    if (rows.length > 0) {
      return rows.map(mapPrismaServiceToEntry);
    }
  }

  const store = loadStore();
  return store.services;
}

export async function updateServiceVerificationDate(
  serviceId: string,
  verificationDateIso: string,
): Promise<ServiceEntry | null> {
  const prisma = getActivePrisma();
  if (prisma) {
    const existing = await prisma.serviceDirectoryEntry.findUnique({
      where: { id: serviceId },
    });
    if (!existing) return null;
    const updated = await prisma.serviceDirectoryEntry.update({
      where: { id: serviceId },
      data: {
        tanggalVerifikasi: verificationDateIso,
        statusVerifikasi: "terverifikasi",
      },
    });
    return mapPrismaServiceToEntry(updated);
  }

  const store = loadStore();
  const target = store.services.find((s) => s.id === serviceId);
  if (!target) return null;
  target.tanggal_verifikasi = verificationDateIso;
  target.status_verifikasi = "terverifikasi";
  persistStore(store);
  return target;
}

export async function addManagedService(input: {
  nama: string;
  jenis: ServiceType;
  alamat: string;
  kota: string;
  biaya: ServiceCost;
  mode: ServiceMode;
  kebutuhan: ServiceNeed[];
  kontak?: string | null;
  whatsapp?: string | null;
  url?: string | null;
  jam: string;
  catatan: string;
  sumber: string;
  tanggal_verifikasi?: string;
}): Promise<ServiceEntry> {
  const slug = input.nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
  const id = `${slug || "layanan"}-${Date.now().toString(36)}`;
  const tanggalVerifikasi =
    input.tanggal_verifikasi?.trim() || new Date().toISOString().slice(0, 10);
  const kebutuhan: ServiceNeed[] =
    input.kebutuhan.length > 0 ? input.kebutuhan : ["ingin_konsultasi"];

  const prisma = getActivePrisma();
  if (prisma) {
    const created = await prisma.serviceDirectoryEntry.create({
      data: {
        id,
        nama: input.nama.trim(),
        jenis: input.jenis,
        alamat: input.alamat.trim(),
        kota: input.kota.trim() || "Bandung",
        biaya: input.biaya,
        mode: input.mode,
        kebutuhan,
        kontak: input.kontak?.trim() || null,
        whatsapp: input.whatsapp?.trim() || null,
        url: input.url?.trim() || null,
        jam: input.jam.trim() || "Senin–Jumat 08.00–16.00 WIB",
        catatan: input.catatan.trim(),
        sumber: input.sumber.trim() || "Verifikasi Admin",
        tanggalVerifikasi,
        statusVerifikasi: "terverifikasi",
      },
    });
    return mapPrismaServiceToEntry(created);
  }

  const store = loadStore();
  const created: ServiceEntry = {
    id,
    nama: input.nama.trim(),
    jenis: input.jenis,
    alamat: input.alamat.trim(),
    kota: input.kota.trim() || "Bandung",
    biaya: input.biaya,
    mode: input.mode,
    kebutuhan,
    kontak: input.kontak?.trim() || null,
    whatsapp: input.whatsapp?.trim() || null,
    url: input.url?.trim() || null,
    jam: input.jam.trim() || "Senin–Jumat 08.00–16.00 WIB",
    catatan: input.catatan.trim(),
    sumber: input.sumber.trim() || "Verifikasi Admin",
    tanggal_verifikasi: tanggalVerifikasi,
    status_verifikasi: "terverifikasi",
  };

  store.services.push(created);
  persistStore(store);
  return created;
}

export async function deleteManagedService(
  serviceId: string,
): Promise<boolean> {
  const prisma = getActivePrisma();
  if (prisma) {
    const res = await prisma.serviceDirectoryEntry.deleteMany({
      where: { id: serviceId },
    });
    return res.count > 0;
  }

  const store = loadStore();
  const before = store.services.length;
  store.services = store.services.filter((s) => s.id !== serviceId);
  persistStore(store);
  return store.services.length < before;
}
