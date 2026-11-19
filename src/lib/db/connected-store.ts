import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import crisisKeywordsData from "@/data/crisis-keywords.json";
import selfCareStepsData from "@/data/self-care-steps.json";
import servicesData from "@/data/services.json";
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
  createdAt: string;
}

interface StoredConnectedUser extends ConnectedUser {
  passwordHash: string;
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

function toPublicUser(user: StoredConnectedUser): ConnectedUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    faculty: user.faculty,
    hasPassword: Boolean(user.passwordHash),
    createdAt: user.createdAt,
  };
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
    email: "raka.putra@student.telkomuniversity.ac.id",
    name: "Raka Putra",
    role: "STUDENT",
    faculty: "Fakultas Informatika",
    demoPassword: DEFAULT_DEMO_PASSWORD,
  },
  COUNSELOR: {
    id: "usr-demo-counselor",
    email: "nadia.psikolog@telkomuniversity.ac.id",
    name: "Nadia Kusuma, M.Psi., Psikolog",
    role: "COUNSELOR",
    faculty: "Unit BK Kemahasiswaan",
    demoPassword: DEFAULT_DEMO_PASSWORD,
  },
  ADMIN: {
    id: "usr-demo-admin",
    email: "admin.kemahasiswaan@telkomuniversity.ac.id",
    name: "Admin Direktorat Kemahasiswaan",
    role: "ADMIN",
    faculty: "Direktorat Kemahasiswaan",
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
        email: "alya.sari@student.telkomuniversity.ac.id",
        name: "Alya (Nama Panggilan)",
        role: "STUDENT",
        faculty: "Fakultas Industri Kreatif",
        passwordHash: demoHash,
        createdAt: daysAgo(10),
      },
      {
        id: "usr-student-3",
        email: "dimas.pradana@student.telkomuniversity.ac.id",
        name: "Dimas (Samaran)",
        role: "STUDENT",
        faculty: "Fakultas Teknik Elektro",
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
        triggers: ["Akademik"],
        shortNote: "Mulai menyicil bab revisi tugas akhir.",
        createdAt: daysAgo(5),
      },
      {
        id: "chk-2",
        userId: DEMO_ACCOUNTS.STUDENT.id,
        moodScore: 3,
        energyScore: 3,
        triggers: ["Akademik", "Tidur"],
        shortNote: "Tidur baru jam 2 pagi karena praktikum.",
        createdAt: daysAgo(4),
      },
      {
        id: "chk-3",
        userId: DEMO_ACCOUNTS.STUDENT.id,
        moodScore: 2,
        energyScore: 2,
        triggers: ["Akademik", "Tidur", "Keuangan"],
        shortNote: "Rabu terasa berat, kepala penuh memikirkan jadwal bimbingan.",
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
        triggers: ["Akademik"],
        shortNote: "Sudah menyusun lembar cerita untuk dibawa ke BK kampus.",
        createdAt: daysAgo(1),
      },
      {
        id: "chk-6",
        userId: "usr-student-2",
        moodScore: 2,
        energyScore: 2,
        triggers: ["Keluarga", "Akademik"],
        shortNote: null,
        createdAt: daysAgo(2),
      },
      {
        id: "chk-7",
        userId: "usr-student-3",
        moodScore: 2,
        energyScore: 1,
        triggers: ["Tidur", "Akademik", "Keuangan"],
        shortNote: null,
        createdAt: daysAgo(1),
      },
    ],
    tickets: [
      {
        id: "TCK-2026-0101",
        studentId: "usr-student-3",
        studentAlias: "Dimas (Samaran)",
        studentFaculty: "Fakultas Teknik Elektro",
        counselorId: DEMO_ACCOUNTS.COUNSELOR.id,
        aiTriageLevel: "KRISIS",
        finalTriageLevel: "KRISIS",
        isOverridden: false,
        storySheetJson: {
          perasaan:
            "Merasa sangat putus asa, tidak sanggup lagi melanjutkan semester ini, dan sempat terpikir ingin mengakhiri semuanya karena takut mengecewakan orang tua.",
          durasi: "Hampir 1 bulan terakhir, memburuk 3 hari ini",
          pemicu:
            "Nilai proyek semester turun drastis dan kiriman biaya bulanan terlambat",
          tingkat_gangguan: 5,
          yang_sudah_dicoba:
            "Mengurung diri di kamar kos dan mematikan notifikasi ponsel",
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
              "Nilai proyek semesterku anjlok dan kiriman uang kos terlambat. Rasanya buntu sekali sebulan ini.",
          },
          {
            role: "assistant",
            content:
              "Terima kasih sudah berbagi. Kedengarannya beban kuliah dan biaya bulanan datang bersamaan. Seberapa besar hal ini mengganggu aktivitas harianmu (skala 1-5)?",
          },
          {
            role: "user",
            content:
              "Skala 5. Tiga hari ini aku mengurung diri di kamar kos dan sempat terpikir tidak sanggup lagi melanjutkan semuanya.",
          },
        ],
        status: "DITINJAU",
        counselorNotes:
          "Prioritas utama: sudah dihubungi via kontak darurat & dijadwalkan pendampingan tatap muka hari ini bersama Unit BK.",
        createdAt: daysAgo(1),
        updatedAt: daysAgo(0),
      },
      {
        id: "TCK-2026-0102",
        studentId: DEMO_ACCOUNTS.STUDENT.id,
        studentAlias: "Raka Putra",
        studentFaculty: "Fakultas Informatika",
        counselorId: DEMO_ACCOUNTS.COUNSELOR.id,
        aiTriageLevel: "PROFESIONAL",
        finalTriageLevel: "PROFESIONAL",
        isOverridden: false,
        storySheetJson: {
          perasaan:
            "Merasa sangat lelah secara fisik dan mental, cemas terus-menerus setiap membuka laptop untuk skripsi, dan dada terasa sesak saat malam.",
          durasi: "Sekitar 3 minggu terakhir sejak revisi proposal",
          pemicu:
            "Ekspektasi tinggi terhadap tugas akhir dan pola tidur berantakan di kos Bojongsoang",
          tingkat_gangguan: 4,
          yang_sudah_dicoba:
            "Mencoba teknik Pomodoro 25/5 dan latihan napas kotak, tetapi masih sulit tidur",
          pertanyaan:
            "Bagaimana cara mengelola rasa takut gagal saat bimbingan dan mengatur ritme tidur?",
          kalimat_pembuka:
            "Aku bingung mulai dari mana, tapi tiga minggu ini aku sulit tidur setiap memikirkan tugas akhir.",
        },
        allowRawTranscript: false,
        rawTranscript: null,
        status: "DIJADWALKAN",
        counselorNotes:
          "Sesi konseling perdana dijadwalkan Kamis pukul 13.30 WIB di Ruang Konseling Gedung Bangkit Lt. 2.",
        createdAt: daysAgo(2),
        updatedAt: daysAgo(1),
      },
      {
        id: "TCK-2026-0103",
        studentId: "usr-student-2",
        studentAlias: "Alya (Nama Panggilan)",
        studentFaculty: "Fakultas Industri Kreatif",
        counselorId: null,
        aiTriageLevel: "RINGAN",
        finalTriageLevel: "PROFESIONAL",
        isOverridden: true,
        storySheetJson: {
          perasaan:
            "Kewalahan membagi waktu antara tugas studio desain dan tuntutan keluarga di rumah.",
          durasi: "2 minggu terakhir",
          pemicu: "Konflik komunikasi dengan orang tua dan deadline pameran studio",
          tingkat_gangguan: 3,
          yang_sudah_dicoba: "Menulis 3 prioritas harian dan bercerita ke teman",
          pertanyaan:
            "Bagaimana menetapkan batas yang sehat dengan keluarga tanpa merasa bersalah?",
          kalimat_pembuka:
            "Saya ingin belajar cara berkomunikasi dengan orang tua soal beban kuliah saya.",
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
      version: "v1.4-reviewed",
      reviewerName: "Tim Psikolog & Konselor Mitra Unit BK Kampus",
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

function normalizeLoadedState(
  parsed: ConnectedDatabaseState,
): ConnectedDatabaseState {
  const demoHash = hashPassword(DEFAULT_DEMO_PASSWORD, DEMO_FIXED_SALT);
  parsed.users = parsed.users.map((u) => ({
    ...u,
    passwordHash: u.passwordHash || demoHash,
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

export function getConnectedUserById(userId: string): ConnectedUser | null {
  const store = loadStore();
  const found = store.users.find((u) => u.id === userId);
  return found ? toPublicUser(found) : null;
}

export type AuthLoginResult =
  | { ok: true; user: ConnectedUser }
  | { ok: false; errorCode: "INVALID_CREDENTIALS"; message: string };

/**
 * Autentikasi & Registrasi Mode Terhubung dengan enkripsi password scrypt (PRD Bagian 6 F1 & Bagian 16).
 */
export function authenticateConnectedUser(params: {
  role?: UserRole;
  email?: string;
  password?: string;
  name?: string;
  faculty?: string;
}): AuthLoginResult {
  const store = loadStore();

  // 1-Click Demo Login (tanpa email kustom)
  if (params.role && !params.email) {
    const demo = DEMO_ACCOUNTS[params.role];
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
    } else if (params.name?.trim()) {
      existing.name = params.name.trim();
      persistStore(store);
    }
    return { ok: true, user: toPublicUser(existing) };
  }

  const normalizedEmail = (params.email || "").trim().toLowerCase();
  const found = store.users.find(
    (u) => u.email.toLowerCase() === normalizedEmail,
  );

  if (found) {
    if (params.password !== undefined) {
      const valid = verifyPassword(params.password, found.passwordHash);
      if (!valid) {
        return {
          ok: false,
          errorCode: "INVALID_CREDENTIALS",
          message:
            "Email atau kata sandi tidak sesuai. Untuk akun demo, gunakan kata sandi: DemoJembatan2027!",
        };
      }
    }
    if (params.name?.trim()) {
      found.name = params.name.trim();
      persistStore(store);
    }
    return { ok: true, user: toPublicUser(found) };
  }

  const rawPassword = params.password?.trim() || DEFAULT_DEMO_PASSWORD;
  const created: StoredConnectedUser = {
    id: `usr-${Date.now().toString(36)}`,
    email:
      normalizedEmail ||
      `mahasiswa.${Date.now().toString(36)}@telkomuniversity.ac.id`,
    name: params.name?.trim() || "Mahasiswa Terhubung",
    role: params.role ?? "STUDENT",
    faculty: params.faculty?.trim() || "Fakultas Informatika",
    passwordHash: hashPassword(rawPassword),
    createdAt: new Date().toISOString(),
  };
  store.users.push(created);
  persistStore(store);
  return { ok: true, user: toPublicUser(created) };
}

export function loginOrCreateConnectedUser(params: {
  role?: UserRole;
  email?: string;
  password?: string;
  name?: string;
  faculty?: string;
}): ConnectedUser {
  const result = authenticateConnectedUser(params);
  if (!result.ok) {
    throw new Error(result.message);
  }
  return result.user;
}

/**
 * PRD v1.4 Bagian 10 (UU PDP — Hak untuk Dihapus / Right to Erasure):
 * Menghapus akun beserta seluruh CheckIn dan CaseTicket terkait (onDelete: Cascade).
 */
export function deleteConnectedUserAccount(userId: string): {
  deletedCheckIns: number;
  deletedTickets: number;
} {
  const store = loadStore();
  const beforeCheckIns = store.checkIns.length;
  const beforeTickets = store.tickets.length;

  store.checkIns = store.checkIns.filter((c) => c.userId !== userId);
  store.tickets = store.tickets.filter((t) => t.studentId !== userId);
  store.users = store.users.filter((u) => u.id !== userId);

  persistStore(store);

  return {
    deletedCheckIns: beforeCheckIns - store.checkIns.length,
    deletedTickets: beforeTickets - store.tickets.length,
  };
}

export function getStudentCheckIns(userId: string): CheckInRecord[] {
  const store = loadStore();
  return store.checkIns
    .filter((c) => c.userId === userId)
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
}

export function addStudentCheckIn(params: {
  userId: string;
  moodScore: number;
  energyScore: number;
  triggers: string[];
  shortNote?: string;
}): CheckInRecord {
  const store = loadStore();
  const record: CheckInRecord = {
    id: `chk-${Date.now().toString(36)}`,
    userId: params.userId,
    moodScore: Math.min(5, Math.max(1, Math.round(params.moodScore))),
    energyScore: Math.min(5, Math.max(1, Math.round(params.energyScore))),
    triggers: params.triggers.slice(0, 5),
    shortNote: params.shortNote?.trim()
      ? params.shortNote.trim().slice(0, 280)
      : null,
    createdAt: new Date().toISOString(),
  };
  store.checkIns.push(record);
  persistStore(store);
  return record;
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

const URGENCY_WEIGHT: Record<DbTriageLevel, number> = {
  KRISIS: 3,
  PROFESIONAL: 2,
  RINGAN: 1,
};

/**
 * PRD v1.4 F8 — Antrean Triase Terurut Otomatis:
 * Krisis Akut -> Perlu Dukungan Profesional -> Ringan, lalu waktu terbaru.
 */
export function listCaseTickets(filter?: {
  studentId?: string;
}): CaseTicketRecord[] {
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

export function createCaseTicket(params: {
  studentId: string;
  studentAlias?: string;
  studentFaculty?: string | null;
  aiTriageLevel: DbTriageLevel;
  finalTriageLevel?: DbTriageLevel;
  isOverridden?: boolean;
  storySheetJson: StorySheet;
  allowRawTranscript?: boolean;
  rawTranscript?: RawTranscriptMessage[] | null;
}): CaseTicketRecord {
  const store = loadStore();
  const user = store.users.find((u) => u.id === params.studentId);
  const nowIso = new Date().toISOString();
  const ticketNum = 100 + store.tickets.length + 1;
  const allowRaw = Boolean(params.allowRawTranscript);

  const ticket: CaseTicketRecord = {
    id: `TCK-2026-0${ticketNum}`,
    studentId: params.studentId,
    studentAlias:
      params.studentAlias?.trim() || user?.name || "Mahasiswa (Samaran)",
    studentFaculty: params.studentFaculty ?? user?.faculty ?? null,
    counselorId: null,
    aiTriageLevel: params.aiTriageLevel,
    finalTriageLevel: params.finalTriageLevel ?? params.aiTriageLevel,
    isOverridden: Boolean(params.isOverridden),
    storySheetJson: params.storySheetJson,
    allowRawTranscript: allowRaw,
    rawTranscript:
      allowRaw && Array.isArray(params.rawTranscript)
        ? params.rawTranscript.slice(0, 25)
        : null,
    status: "BARU",
    counselorNotes: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.tickets.push(ticket);
  persistStore(store);
  return ticket;
}

export function overrideAndUpdateTicket(params: {
  ticketId: string;
  counselorId: string;
  finalTriageLevel?: DbTriageLevel;
  status?: DbTicketStatus;
  counselorNotes?: string;
}): CaseTicketRecord | null {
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
  ticket.updatedAt = new Date().toISOString();

  persistStore(store);
  return ticket;
}

/**
 * PRD v1.4 F9 & Bagian 10 — Analitik Agregat Anonim (Pattern & Insights Agent).
 * Admin HANYA menerima statistik agregat, TANPA identitas dan TANPA isi Lembar Cerita individu.
 */
export function getAnonymousAdminInsights() {
  const store = loadStore();
  const totalTickets = store.tickets.length;
  const totalCheckIns = store.checkIns.length;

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

  for (const t of store.tickets) {
    triageDistribution[t.finalTriageLevel] += 1;
    statusDistribution[t.status] += 1;
    if (t.isOverridden) overriddenCount += 1;
  }

  const triggerMap = new Map<string, number>();
  for (const c of store.checkIns) {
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

  const topTriggerName = triggerTrends[0]?.trigger ?? "Akademik";

  return {
    generatedAt: new Date().toISOString(),
    privacyGuarantee:
      "Data diagregasi secara anonim (UU PDP & PRD Bagian 10). Isi Lembar Cerita dan identitas individu tidak disertakan.",
    totalStudentsConnected: store.users.filter((u) => u.role === "STUDENT")
      .length,
    totalCheckIns,
    totalTickets,
    overriddenCount,
    followUpResolutionRate,
    triageDistribution,
    statusDistribution,
    triggerTrends,
    macroInsightSummary: `Pemicu stres tertinggi mahasiswa saat ini adalah ${topTriggerName} (${triggerTrends[0]?.percentage ?? 0}% dari total check-in). Tingkat tindak lanjut tiket konseling mencapai ${followUpResolutionRate}%, dengan ${triageDistribution.KRISIS} kasus prioritas krisis dan ${triageDistribution.PROFESIONAL} kasus konseling profesional.`,
  };
}

export function getActivePolicyConfig(): PolicyConfigRecord {
  const store = loadStore();
  return store.policyConfig;
}

export function updateActivePolicyConfig(params: {
  version: string;
  reviewerName: string;
  reviewedAt: string;
  explicitCrisis: string[];
  ambiguousCrisis: string[];
  selfCareLibrary?: SelfCareStepEntry[];
}): PolicyConfigRecord {
  const store = loadStore();
  store.policyConfig = {
    ...store.policyConfig,
    version: params.version.trim() || store.policyConfig.version,
    reviewerName: params.reviewerName.trim() || store.policyConfig.reviewerName,
    reviewedAt:
      params.reviewedAt.trim() || new Date().toISOString().slice(0, 10),
    explicitCrisis: params.explicitCrisis
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    ambiguousCrisis: params.ambiguousCrisis
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    selfCareLibrary:
      params.selfCareLibrary && params.selfCareLibrary.length > 0
        ? params.selfCareLibrary
        : store.policyConfig.selfCareLibrary,
  };
  persistStore(store);
  return store.policyConfig;
}

export function getManagedServices(): ServiceEntry[] {
  const store = loadStore();
  return store.services;
}

export function updateServiceVerificationDate(
  serviceId: string,
  verificationDateIso: string,
): ServiceEntry | null {
  const store = loadStore();
  const target = store.services.find((s) => s.id === serviceId);
  if (!target) return null;
  target.tanggal_verifikasi = verificationDateIso;
  target.status_verifikasi = "terverifikasi";
  persistStore(store);
  return target;
}

export function addManagedService(input: {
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
}): ServiceEntry {
  const store = loadStore();
  const slug = input.nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);

  const created: ServiceEntry = {
    id: `${slug || "layanan"}-${Date.now().toString(36)}`,
    nama: input.nama.trim(),
    jenis: input.jenis,
    alamat: input.alamat.trim(),
    kota: input.kota.trim() || "Bandung",
    biaya: input.biaya,
    mode: input.mode,
    kebutuhan:
      input.kebutuhan.length > 0 ? input.kebutuhan : ["ingin_konsultasi"],
    kontak: input.kontak?.trim() || null,
    whatsapp: input.whatsapp?.trim() || null,
    url: input.url?.trim() || null,
    jam: input.jam.trim() || "Senin–Jumat 08.00–16.00 WIB",
    catatan: input.catatan.trim(),
    sumber: input.sumber.trim() || "Verifikasi Admin Kampus",
    tanggal_verifikasi:
      input.tanggal_verifikasi?.trim() || new Date().toISOString().slice(0, 10),
    status_verifikasi: "terverifikasi",
  };

  store.services.push(created);
  persistStore(store);
  return created;
}
