import { describe, expect, it } from "vitest";
import { LlmTriageOutputSchema } from "@/lib/schemas/triage";
import { detectCrisisSignals } from "@/lib/safety/crisis-detector";
import { mergeTriageDecision } from "@/lib/triage/classifier";
import { finalizeTriageResult } from "@/lib/triage/finalize";
import {
  buildDomainKnowledgeAddendum,
  detectLifeDomains,
  detectViolenceSignal,
} from "@/lib/ai/domain-knowledge";
import { SUPPORT_NEED_ADDENDUM, TRIAGE_CLASSIFICATION_PROMPT } from "@/lib/ai/prompts";
import selfCareSteps from "@/data/self-care-steps.json";

const NO_CRISIS = detectCrisisSignals("Lagi capek sama kerjaan");

function llm(overrides: Record<string, unknown> = {}) {
  return LlmTriageOutputSchema.parse({
    level: "ringan",
    ringkasan_satu_kalimat: "Kamu sedang lelah dengan pekerjaan.",
    alasan: "Baru beberapa hari.",
    sinyal_terdeteksi: {
      tingkat_gangguan: 2,
      durasi_kategori: "kurang_2_minggu",
      meminta_profesional: false,
      konfirmasi_bahaya_krisis: false,
    },
    langkah_mandiri_ids: ["pomodoro-25-5", "cyclic-sighing"],
    ...overrides,
  });
}

describe("PRD v1.6 — eustress vs distress", () => {
  it("semua distress diarahkan ke dukungan profesional, walau gangguan rendah & singkat", () => {
    const merged = mergeTriageDecision(llm({ jenis_stres: "distress" }), NO_CRISIS);
    expect(merged.level).toBe("perlu_dukungan_profesional");
    expect(merged.ruleBaselineLevel).toBe("ringan");
    // coping tetap disampaikan sebelum rujukan halus; langkah khusus tantangan (Pomodoro) disaring
    expect(merged.langkah_mandiri_ids).toContain("cyclic-sighing");
    expect(merged.langkah_mandiri_ids).not.toContain("pomodoro-25-5");
  });

  it("eustress dengan gangguan rendah tetap ringan", () => {
    const merged = mergeTriageDecision(llm({ jenis_stres: "eustress" }), NO_CRISIS);
    expect(merged.level).toBe("ringan");
  });

  it("eustress tidak pernah menurunkan level dari aturan deterministik", () => {
    const merged = mergeTriageDecision(
      llm({
        jenis_stres: "eustress",
        sinyal_terdeteksi: {
          tingkat_gangguan: 4,
          durasi_kategori: "dua_minggu_atau_lebih",
          meminta_profesional: false,
          konfirmasi_bahaya_krisis: false,
        },
      }),
      NO_CRISIS,
    );
    expect(merged.level).toBe("perlu_dukungan_profesional");
  });

  it("krisis tidak memuat langkah mandiri", () => {
    const crisis = detectCrisisSignals("aku ingin bunuh diri");
    const merged = mergeTriageDecision(llm({ jenis_stres: "eustress" }), crisis);
    expect(merged.level).toBe("krisis_akut");
    expect(merged.langkah_mandiri_ids).toEqual([]);
  });
});

describe("PRD v1.6 — kebutuhan didengar vs solusi", () => {
  it("pilihan pengguna mengalahkan tebakan AI", () => {
    const merged = mergeTriageDecision(llm({ kebutuhan: "solusi" }), NO_CRISIS, {
      userSelectedNeed: "didengar",
    });
    expect(merged.kebutuhan).toBe("didengar");
  });

  it("tebakan AI dipakai bila pengguna belum memilih", () => {
    const merged = mergeTriageDecision(llm({ kebutuhan: "solusi" }), NO_CRISIS, {
      userSelectedNeed: "belum_jelas",
    });
    expect(merged.kebutuhan).toBe("solusi");
  });

  it("addendum prompt membedakan mode didengar (tanpa saran) dan solusi", () => {
    expect(SUPPORT_NEED_ADDENDUM.didengar).toContain("JANGAN memberi saran");
    expect(SUPPORT_NEED_ADDENDUM.solusi).toContain("pustaka terkurasi");
  });
});

describe("PRD v1.6 — sinyal kekerasan & domain", () => {
  it("mendeteksi sinyal KDRT tanpa salah tangkap kalimat biasa", () => {
    expect(detectViolenceSignal("Semalam aku ditampar suamiku lagi")).toBe(true);
    expect(detectViolenceSignal("Aku takut pulang ke rumah")).toBe(true);
    expect(detectViolenceSignal("Aku capek urus persiapan nikah")).toBe(false);
  });

  it("sinyal kekerasan menaikkan level ke dukungan profesional", () => {
    const result = finalizeTriageResult({
      llmOutput: llm(),
      crisisScan: NO_CRISIS,
      messages: [{ role: "user", content: "Aku sering dipukul suami kalau dia marah" }],
    });
    expect(result.sinyal_kekerasan).toBe(true);
    expect(result.level).toBe("perlu_dukungan_profesional");
  });

  it("mendeteksi domain pernikahan & keuangan dari cerita", () => {
    const domains = detectLifeDomains([
      "Suami dan aku sering bertengkar soal cicilan rumah",
      "Mertua juga ikut campur",
    ]);
    expect(domains).toContain("pernikahan");
    expect(domains).toContain("keuangan");
    expect(buildDomainKnowledgeAddendum(domains)).toContain(
      "Pernikahan & rumah tangga",
    );
  });

  it("prompt klasifikasi memuat semua strategi coping terkurasi", () => {
    for (const step of selfCareSteps) {
      expect(TRIAGE_CLASSIFICATION_PROMPT).toContain(step.id);
      expect(step.strategi).toBeTruthy();
    }
  });
});

describe("PRD v1.6 — penyaringan teks ringkasan", () => {
  it("membuang poin/validasi yang memuat diagnosis atau obat", () => {
    const result = finalizeTriageResult({
      llmOutput: llm({
        poin_pembahasan: ["Kamu sulit tidur 3 hari", "Kamu mengidap bipolar"],
        validasi: "Sepertinya kamu perlu antidepresan.",
      }),
      crisisScan: NO_CRISIS,
      messages: [{ role: "user", content: "Sulit tidur 3 hari" }],
    });
    expect(result.poin_pembahasan).toEqual(["Kamu sulit tidur 3 hari"]);
    expect(result.validasi).not.toContain("antidepresan");
  });
});
