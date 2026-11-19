import { beforeEach, describe, expect, it } from "vitest";
import {
  addManagedService,
  addStudentCheckIn,
  authenticateConnectedUser,
  buildStudentWeeklyPatternSummary,
  createCaseTicket,
  DEFAULT_DEMO_PASSWORD,
  deleteConnectedUserAccount,
  getActivePolicyConfig,
  getAnonymousAdminInsights,
  getManagedServices,
  getStudentCheckIns,
  hashPassword,
  listCaseTickets,
  loginOrCreateConnectedUser,
  overrideAndUpdateTicket,
  resetConnectedStoreForTests,
  updateActivePolicyConfig,
  verifyPassword,
} from "@/lib/db/connected-store";
import { getPrismaClient, isPostgresConfigured } from "@/lib/db/prisma";
import { detectCrisisSignals } from "@/lib/safety/crisis-detector";
import { buildWeeklyCheckInIcs } from "@/lib/calendar/ics";
import { buildStoryWhatsAppUrl } from "@/lib/pdf/story-sheet";
import {
  DEFAULT_STORY_SELECTION,
  DEFAULT_STORY_SHEET,
} from "@/lib/schemas/story";

describe("PRD v1.4 Hybrid Ecosystem (Dual-Mode, Multi-Agent Insights, Service Desk & ICS)", () => {
  beforeEach(() => {
    resetConnectedStoreForTests();
  });

  it("orders Counselor Service Desk tickets by urgency (KRISIS -> PROFESIONAL -> RINGAN) and supports Human-in-the-Loop override", () => {
    const tickets = listCaseTickets();
    expect(tickets.length).toBeGreaterThanOrEqual(3);
    expect(tickets[0].finalTriageLevel).toBe("KRISIS");

    const lowestTicket = tickets[tickets.length - 1];
    const updated = overrideAndUpdateTicket({
      ticketId: lowestTicket.id,
      counselorId: "usr-demo-counselor",
      finalTriageLevel: "KRISIS",
      status: "DIJADWALKAN",
      counselorNotes: "Di-override oleh konselor untuk sesi darurat sore ini.",
    });

    expect(updated).not.toBeNull();
    expect(updated?.finalTriageLevel).toBe("KRISIS");
    expect(updated?.isOverridden).toBe(true);
    expect(updated?.status).toBe("DIJADWALKAN");
  });

  it("computes Student 60-second check-in weekly patterns and enforces anonymous Admin insights without story leakage", () => {
    const student = loginOrCreateConnectedUser({ role: "STUDENT" });
    addStudentCheckIn({
      userId: student.id,
      moodScore: 2,
      energyScore: 2,
      triggers: ["Akademik", "Tidur"],
      shortNote: "Persiapan sidang proposal.",
    });

    const checkIns = getStudentCheckIns(student.id);
    const pattern = buildStudentWeeklyPatternSummary(checkIns);
    expect(pattern.averageMood).toBeGreaterThan(0);
    expect(pattern.narrativeSummary).toContain("suasana hatimu");

    const adminInsights = getAnonymousAdminInsights();
    expect(adminInsights.totalCheckIns).toBeGreaterThanOrEqual(checkIns.length);
    expect(adminInsights.triggerTrends.length).toBeGreaterThan(0);
    // Admin insights payload must never expose individual storySheetJson
    expect(JSON.stringify(adminInsights)).not.toContain("storySheetJson");
  });

  it("enforces UU PDP Right to Erasure (onDelete: Cascade) for connected student accounts", () => {
    const tempUser = loginOrCreateConnectedUser({
      email: "uji.hapus@student.telkomuniversity.ac.id",
      name: "Mahasiswa Uji Hapus",
      role: "STUDENT",
    });

    addStudentCheckIn({
      userId: tempUser.id,
      moodScore: 3,
      energyScore: 3,
      triggers: ["Akademik"],
    });

    createCaseTicket({
      studentId: tempUser.id,
      studentAlias: "Samaran Uji",
      aiTriageLevel: "PROFESIONAL",
      storySheetJson: {
        ...DEFAULT_STORY_SHEET,
        perasaan: "Cemas menjelang ujian.",
      },
    });

    const erased = deleteConnectedUserAccount(tempUser.id);
    expect(erased.deletedCheckIns).toBe(1);
    expect(erased.deletedTickets).toBe(1);
    expect(getStudentCheckIns(tempUser.id)).toHaveLength(0);
    expect(listCaseTickets({ studentId: tempUser.id })).toHaveLength(0);
  });

  it("generates RFC 5545 .ics calendar reminder and WhatsApp handover URL", () => {
    const ics = buildWeeklyCheckInIcs({
      day: "WE",
      hour: 19,
      minute: 30,
      studentName: "Raka Putra",
      referenceDate: new Date("2026-11-19T10:00:00Z"),
    });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=WE");
    expect(ics).toContain("BEGIN:VALARM");

    const waUrl = buildStoryWhatsAppUrl(
      {
        ...DEFAULT_STORY_SHEET,
        perasaan: "Sulit fokus kuliah dan tidur larut.",
        durasi: "2 minggu",
      },
      DEFAULT_STORY_SELECTION,
      "081122334455",
      "Unit BK Telkom University",
    );
    expect(waUrl).toContain("https://wa.me/6281122334455?text=");
    expect(decodeURIComponent(waUrl)).toContain("Sulit fokus kuliah");
  });

  it("validates encrypted scrypt password authentication, raw transcript consent (F8), Admin Policy sync to Lapis 0 (F9), and Prisma Client setup", () => {
    // Point A: Prisma Client helper
    expect(typeof isPostgresConfigured()).toBe("boolean");
    if (!isPostgresConfigured()) {
      expect(getPrismaClient()).toBeNull();
    }

    // Point B: Encrypted password hashing & authentication
    const hashed = hashPassword("RahasiaKampus2027!");
    expect(hashed.startsWith("scrypt:")).toBe(true);
    expect(verifyPassword("RahasiaKampus2027!", hashed)).toBe(true);
    expect(verifyPassword("SalahPassword", hashed)).toBe(false);

    const wrongLogin = authenticateConnectedUser({
      email: "raka.putra@student.telkomuniversity.ac.id",
      password: "PasswordSalah123",
    });
    expect(wrongLogin.ok).toBe(false);

    const validLogin = authenticateConnectedUser({
      email: "raka.putra@student.telkomuniversity.ac.id",
      password: DEFAULT_DEMO_PASSWORD,
    });
    expect(validLogin.ok).toBe(true);

    // Point C: F8 Optional Raw Chat Transcript permission
    const student = loginOrCreateConnectedUser({ role: "STUDENT" });
    const privateTicket = createCaseTicket({
      studentId: student.id,
      aiTriageLevel: "PROFESIONAL",
      storySheetJson: DEFAULT_STORY_SHEET,
      allowRawTranscript: false,
      rawTranscript: [{ role: "user", content: "Pesan rahasia" }],
    });
    expect(privateTicket.allowRawTranscript).toBe(false);
    expect(privateTicket.rawTranscript).toBeNull();

    const consentedTicket = createCaseTicket({
      studentId: student.id,
      aiTriageLevel: "PROFESIONAL",
      storySheetJson: DEFAULT_STORY_SHEET,
      allowRawTranscript: true,
      rawTranscript: [{ role: "user", content: "Transkrip diizinkan" }],
    });
    expect(consentedTicket.allowRawTranscript).toBe(true);
    expect(consentedTicket.rawTranscript).toHaveLength(1);

    // Point D: F9 PolicyConfig selfCareLibrary + real-time Lapis 0 crisis keyword sync + addManagedService
    const currentPolicy = getActivePolicyConfig();
    updateActivePolicyConfig({
      version: "v1.5-custom-test",
      reviewerName: "Dr. Psikolog Uji",
      reviewedAt: "2026-11-19",
      explicitCrisis: [
        ...currentPolicy.explicitCrisis,
        "kode darurat krisis uji 99",
      ],
      ambiguousCrisis: currentPolicy.ambiguousCrisis,
      selfCareLibrary: [
        ...currentPolicy.selfCareLibrary,
        {
          id: "grounding-54321",
          judul: "Grounding 5-4-3-2-1",
          kategori: "Menenangkan Diri",
          durasi: "3 menit",
          ringkasan: "Mengembalikan kesadaran ke saat ini.",
          langkah: ["Sebutkan 5 benda yang terlihat"],
          cocokUntuk: ["cemas mendadak"],
        },
      ],
    });

    const syncedCrisis = detectCrisisSignals(
      "Saya mengalami kode darurat krisis uji 99 malam ini.",
    );
    expect(syncedCrisis.signal).toBe("explicit");
    expect(syncedCrisis.keywordVersion).toBe("v1.5-custom-test");
    expect(getActivePolicyConfig().selfCareLibrary.length).toBe(
      currentPolicy.selfCareLibrary.length + 1,
    );

    const beforeSvcCount = getManagedServices().length;
    const addedSvc = addManagedService({
      nama: "Puskesmas Kujangsari Bandung",
      jenis: "puskesmas",
      alamat: "Jl. Terusan Buah Batu, Kota Bandung",
      kota: "Bandung",
      biaya: "bpjs",
      mode: "luring",
      kebutuhan: ["ingin_konsultasi"],
      jam: "Senin–Jumat 08.00–14.30 WIB",
      catatan: "Melayani rujukan FKTP BPJS Kesehatan.",
      sumber: "Verifikasi Admin Kampus",
    });
    expect(addedSvc.nama).toBe("Puskesmas Kujangsari Bandung");
    expect(getManagedServices().length).toBe(beforeSvcCount + 1);
  });
});

