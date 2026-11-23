import { beforeEach, describe, expect, it } from "vitest";
import {
  buildCounselorWhatsAppUrl,
  isListable,
  listCounselorProfiles,
  matchCounselors,
  type CounselorProfile,
} from "@/lib/counselors/directory";
import { canCounselorSeeTicket } from "@/lib/counselors/visibility";
import {
  createCaseTicket,
  listCaseTickets,
  overrideAndUpdateTicket,
  resetConnectedStoreForTests,
  type CaseTicketRecord,
} from "@/lib/db/connected-store";
import { DEFAULT_STORY_SHEET } from "@/lib/schemas/story";

const realProfile = (over: Partial<CounselorProfile> = {}): CounselorProfile => ({
  id: "psi-uji",
  nama: "Psikolog Uji",
  gelar: "M.Psi., Psikolog",
  profesi: "psikolog_klinis",
  sipp: "1234-56-7-8",
  keahlian: ["pernikahan"],
  pendekatan: "-",
  mode: ["daring"],
  kota: "Bandung",
  lokasiPraktik: "-",
  biaya: "berbayar",
  infoBiaya: "-",
  whatsappPraktik: "6281200000000",
  jadwal: "-",
  userId: null,
  isSimulasi: false,
  persetujuanTampil: { disetujui: true, tanggal: "2026-11-30" },
  aktif: true,
  ...over,
});

describe("PRD v1.6 — profil psikolog simulasi & nyata", () => {
  it("profil nyata hanya tampil dengan persetujuan tertulis dan SIPP", () => {
    expect(isListable(realProfile())).toBe(true);
    expect(isListable(realProfile({ persetujuanTampil: { disetujui: false, tanggal: null } }))).toBe(false);
    expect(isListable(realProfile({ sipp: null }))).toBe(false);
    expect(isListable(realProfile({ aktif: false }))).toBe(false);
  });

  it("semua profil simulasi bawaan ditandai dan tidak memakai nomor WhatsApp", () => {
    const sims = listCounselorProfiles().filter((p) => p.isSimulasi);
    expect(sims.length).toBeGreaterThan(0);
    for (const p of sims) {
      expect(p.whatsappPraktik).toBeNull();
      expect(buildCounselorWhatsAppUrl(p, "TCK-1")).toBeNull();
    }
    expect(buildCounselorWhatsAppUrl(realProfile(), "TCK-9")).toContain(
      "https://wa.me/6281200000000?text=",
    );
  });
});

describe("PRD v1.6 — pencocokan berbasis aturan", () => {
  it("mengutamakan keahlian sesuai topik & menyaring mode, dengan alasan", () => {
    const [top] = matchCounselors({ domains: ["pernikahan"], mode: "daring" });
    expect(top.profile.keahlian).toContain("pernikahan");
    expect(top.reasons.join(" ")).toContain("Pernikahan");

    const luring = matchCounselors({ domains: ["keuangan"], mode: "luring" });
    expect(luring.every((m) => m.profile.mode.includes("luring"))).toBe(true);
  });

  it("deterministik untuk input yang sama", () => {
    const a = matchCounselors({ domains: ["duka"], mode: "luring" }).map((m) => m.profile.id);
    const b = matchCounselors({ domains: ["duka"], mode: "luring" }).map((m) => m.profile.id);
    expect(a).toEqual(b);
  });
});

describe("PRD v1.6 — penugasan tiket & visibilitas konselor", () => {
  beforeEach(() => resetConnectedStoreForTests());

  const ticket = (over: Partial<CaseTicketRecord>): CaseTicketRecord =>
    ({ finalTriageLevel: "PROFESIONAL", counselorProfileId: null, ...over }) as CaseTicketRecord;

  it("tiket untuk profil lain yang punya akun tidak terlihat, kecuali krisis", () => {
    // sim-nadia-kusuma terhubung ke akun usr-demo-counselor
    expect(canCounselorSeeTicket(ticket({ counselorProfileId: "sim-nadia-kusuma" }), "usr-lain")).toBe(false);
    expect(canCounselorSeeTicket(ticket({ counselorProfileId: "sim-nadia-kusuma" }), "usr-demo-counselor")).toBe(true);
    expect(
      canCounselorSeeTicket(
        ticket({ counselorProfileId: "sim-nadia-kusuma", finalTriageLevel: "KRISIS" }),
        "usr-lain",
      ),
    ).toBe(true);
    expect(canCounselorSeeTicket(ticket({}), "usr-lain")).toBe(true);
  });

  it("menyimpan pilihan psikolog, mode, jadwal, dan bisa dilepas ke antrean umum", async () => {
    const created = await createCaseTicket({
      studentId: "usr-demo-student",
      aiTriageLevel: "PROFESIONAL",
      storySheetJson: DEFAULT_STORY_SHEET,
      counselorProfileId: "sim-nadia-kusuma",
      consultMode: "luring",
    });
    expect(created.counselorProfileId).toBe("sim-nadia-kusuma");

    const scheduled = await overrideAndUpdateTicket({
      ticketId: created.id,
      counselorId: "usr-demo-counselor",
      status: "DIJADWALKAN",
      scheduledAt: "2026-12-01T03:00:00.000Z",
      meetingDetail: "Ruang 2",
    });
    expect(scheduled?.scheduledAt).toBe("2026-12-01T03:00:00.000Z");
    expect(scheduled?.meetingDetail).toBe("Ruang 2");

    await overrideAndUpdateTicket({
      ticketId: created.id,
      counselorId: "usr-demo-counselor",
      releaseToPool: true,
    });
    const after = (await listCaseTickets()).find((t) => t.id === created.id);
    expect(after?.counselorProfileId).toBeNull();
  });
});
