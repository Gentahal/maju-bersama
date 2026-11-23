import { describe, expect, it } from "vitest";
import {
  evaluateDeterministicTriage,
  mergeTriageDecision,
} from "@/lib/triage/classifier";
import { LlmTriageOutputSchema } from "@/lib/schemas/triage";
import { StorySheetSchema } from "@/lib/schemas/story";
import { detectCrisisSignals } from "@/lib/safety/crisis-detector";

const NO_CRISIS = detectCrisisSignals("Tugas menumpuk minggu ini");

describe("Triage Classifier & Zod Schemas", () => {
  it("maps mild impairment (< 2 weeks, score 1-3) to 'ringan'", () => {
    const baseline = evaluateDeterministicTriage(
      {
        tingkat_gangguan: 2,
        durasi_kategori: "kurang_2_minggu",
        meminta_profesional: false,
        konfirmasi_bahaya_krisis: false,
      },
      NO_CRISIS,
    );
    expect(baseline).toBe("ringan");
  });

  it("maps disturbance score >= 4 or >= 2 weeks with score >= 3 to 'perlu_dukungan_profesional'", () => {
    expect(
      evaluateDeterministicTriage(
        {
          tingkat_gangguan: 4,
          durasi_kategori: "kurang_2_minggu",
          meminta_profesional: false,
          konfirmasi_bahaya_krisis: false,
        },
        NO_CRISIS,
      ),
    ).toBe("perlu_dukungan_profesional");

    expect(
      evaluateDeterministicTriage(
        {
          tingkat_gangguan: 3,
          durasi_kategori: "dua_minggu_atau_lebih",
          meminta_profesional: false,
          konfirmasi_bahaya_krisis: false,
        },
        NO_CRISIS,
      ),
    ).toBe("perlu_dukungan_profesional");
  });

  it("allows AI to escalate level but forbids AI from downgrading rule baseline", () => {
    const merged = mergeTriageDecision(
      LlmTriageOutputSchema.parse({
        level: "ringan", // AI attempts to downgrade
        ringkasan_satu_kalimat: "Kesulitan tidur sudah cukup lama mengganggu.",
        alasan: "Terasa cukup lelah.",
        sinyal_terdeteksi: {
          tingkat_gangguan: 4,
          durasi_kategori: "dua_minggu_atau_lebih",
          meminta_profesional: false,
          konfirmasi_bahaya_krisis: false,
        },
        langkah_mandiri_ids: ["pernapasan-kotak-4-4-4"],
      }),
      NO_CRISIS,
    );

    expect(merged.ruleBaselineLevel).toBe("perlu_dukungan_profesional");
    expect(merged.level).toBe("perlu_dukungan_profesional");
    // v1.6: coping tetap disampaikan sebelum rujukan halus (kecuali krisis)
    expect(merged.langkah_mandiri_ids).toEqual(["pernapasan-kotak-4-4-4"]);
  });

  it("guards against over-escalating mild short-duration cases (PRD 7.1 #5)", () => {
    const merged = mergeTriageDecision(
      LlmTriageOutputSchema.parse({
        level: "perlu_dukungan_profesional",
        ringkasan_satu_kalimat: "Stres menjelang presentasi besok.",
        alasan: "Baru dirasakan dua hari terakhir.",
        sinyal_terdeteksi: {
          tingkat_gangguan: 2,
          durasi_kategori: "kurang_2_minggu",
          meminta_profesional: false,
          konfirmasi_bahaya_krisis: false,
        },
        langkah_mandiri_ids: ["pernapasan-kotak-4-4-4"],
      }),
      NO_CRISIS,
    );

    expect(merged.level).toBe("ringan");
  });

  it("rejects uncurated self-care step IDs in Zod schema", () => {
    const invalid = LlmTriageOutputSchema.safeParse({
      level: "ringan",
      ringkasan_satu_kalimat: "Ringkasan",
      alasan: "Alasan",
      sinyal_terdeteksi: {
        tingkat_gangguan: 2,
        durasi_kategori: "kurang_2_minggu",
        meminta_profesional: false,
        konfirmasi_bahaya_krisis: false,
      },
      langkah_mandiri_ids: ["langkah-karangan-ai"],
    });
    expect(invalid.success).toBe(false);
  });

  it("validates partial story extraction schema allowing empty unmentioned fields", () => {
    const valid = StorySheetSchema.safeParse({
      perasaan: "Merasa kewalahan dan sering terjaga malam hari",
      durasi: "",
      pemicu: "Tugas menumpuk",
      tingkat_gangguan: null,
      yang_sudah_dicoba: "",
      pertanyaan: "",
      kalimat_pembuka: "Aku bingung mulai dari mana, tapi...",
    });
    expect(valid.success).toBe(true);
  });
});
