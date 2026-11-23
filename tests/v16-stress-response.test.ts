import { describe, expect, it } from "vitest";
import selfCareSteps from "@/data/self-care-steps.json";
import { LlmTriageOutputSchema } from "@/lib/schemas/triage";
import { detectCrisisSignals } from "@/lib/safety/crisis-detector";
import { selectCopingSteps } from "@/lib/triage/coping";
import { finalizeTriageResult } from "@/lib/triage/finalize";
import { buildSoftReferral } from "@/lib/triage/soft-referral";
import { CLOSING_PROMPT, TRIAGE_CLASSIFICATION_PROMPT } from "@/lib/ai/prompts";

const fitOf = (id: string) =>
  selfCareSteps.find((s) => s.id === id)?.cocokUntukStres ?? "semua";

const NO_CRISIS = detectCrisisSignals("lagi banyak kerjaan");

function evaluate(overrides: Record<string, unknown>) {
  return finalizeTriageResult({
    llmOutput: LlmTriageOutputSchema.parse({
      level: "ringan",
      ringkasan_satu_kalimat: "Ringkasan",
      alasan: "Alasan",
      sinyal_terdeteksi: {
        tingkat_gangguan: 2,
        durasi_kategori: "kurang_2_minggu",
        meminta_profesional: false,
        konfirmasi_bahaya_krisis: false,
      },
      ...overrides,
    }),
    crisisScan: NO_CRISIS,
    messages: [{ role: "user", content: "lagi banyak kerjaan" }],
  });
}

describe("Coping sesuai jenis tekanan", () => {
  it("distress tidak mendapat langkah bernada 'semangat tantangan'", () => {
    const ids = selectCopingSteps(
      ["ubah-tegang-jadi-tenaga", "rayakan-kemajuan-kecil", "jeda-welas-diri"],
      "distress",
      "perlu_dukungan_profesional",
    );
    expect(ids).toContain("jeda-welas-diri");
    expect(ids.every((id) => fitOf(id) !== "eustress")).toBe(true);
    expect(ids.length).toBeGreaterThanOrEqual(2);
  });

  it("eustress mendapat reappraisal/pemulihan, bukan langkah khusus distress", () => {
    const ids = selectCopingSteps(["jeda-welas-diri"], "eustress", "ringan");
    expect(ids).toContain("ubah-tegang-jadi-tenaga");
    expect(ids.every((id) => fitOf(id) !== "distress")).toBe(true);
  });

  it("krisis tidak mendapat langkah mandiri", () => {
    expect(selectCopingSteps(["cyclic-sighing"], "distress", "krisis_akut")).toEqual([]);
  });

  it("setiap langkah pustaka punya label kecocokan stres", () => {
    for (const s of selfCareSteps) {
      expect(["eustress", "distress", "semua"]).toContain(s.cocokUntukStres);
    }
  });
});

describe("Penutup: kesimpulan tanpa rujukan, rujukan halus di akhir", () => {
  it("kesimpulan diteruskan ke hasil akhir", () => {
    const r = evaluate({
      jenis_stres: "eustress",
      kesimpulan: "Kamu lagi mengejar target besar dan tetap semangat menjalaninya.",
      kalimat_coping: "Biar deg-degannya jadi tenaga, coba langkah ini.",
    });
    expect(r.kesimpulan).toContain("target besar");
    expect(r.kalimat_coping).toContain("tenaga");
  });

  it("kesimpulan yang menyelipkan saran ke psikolog dibuang", () => {
    const r = evaluate({
      jenis_stres: "distress",
      kesimpulan: "Kamu sedang kewalahan, sebaiknya segera ke psikolog.",
    });
    expect(r.kesimpulan).toBe("");
    expect(r.level).toBe("perlu_dukungan_profesional");
  });

  it("rujukan distress meminta izin, menormalkan, dan tidak menghakimi", () => {
    const r = evaluate({ jenis_stres: "distress" });
    const copy = buildSoftReferral(r);
    const all = `${copy.heading} ${copy.body} ${copy.question}`.toLowerCase();
    expect(copy.heading).toContain("Boleh");
    expect(all).toContain("bukan berarti kamu lemah");
    for (const banned of ["butuh penanganan", "harus", "gangguan", "depresi", "diagnosis"]) {
      expect(all).not.toContain(banned);
    }
    expect(copy.deferLabel).toBe("Nanti dulu");
  });

  it("rujukan menyesuaikan durasi & jenis tekanan", () => {
    const longDistress = buildSoftReferral(
      evaluate({
        jenis_stres: "distress",
        sinyal_terdeteksi: {
          tingkat_gangguan: 4,
          durasi_kategori: "dua_minggu_atau_lebih",
          meminta_profesional: false,
          konfirmasi_bahaya_krisis: false,
        },
      }),
    );
    expect(longDistress.body).toContain("cukup lama");
    const eustress = buildSoftReferral(evaluate({ jenis_stres: "eustress" }));
    expect(eustress.body).toContain("tantangan");
  });

  it("prompt membedakan penutup menantang vs membebani dan melarang rujukan di kesimpulan", () => {
    expect(CLOSING_PROMPT).toContain("MENANTANG");
    expect(CLOSING_PROMPT).toContain("JANGAN menyarankan psikolog");
    expect(TRIAGE_CLASSIFICATION_PROMPT).toContain("untuk eustress");
    expect(TRIAGE_CLASSIFICATION_PROMPT).toContain("challenge vs threat");
  });
});
