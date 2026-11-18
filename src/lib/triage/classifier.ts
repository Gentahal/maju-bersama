import {
  type LlmTriageOutput,
  type StructuredSignals,
  type TriageLevel,
  type TriageResult,
} from "@/lib/schemas/triage";
import type { CrisisDetectionResult } from "@/lib/safety/crisis-detector";

const LEVEL_RANK: Record<TriageLevel, number> = {
  ringan: 1,
  perlu_dukungan_profesional: 2,
  krisis_akut: 3,
};

export function maxTriageLevel(a: TriageLevel, b: TriageLevel): TriageLevel {
  return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
}

/**
 * Deterministic rule-based baseline classification per PRD Section 7.2:
 * - krisis_akut: explicit crisis signal OR confirmed danger in ambiguous check-in
 * - perlu_dukungan_profesional:
 *     - disturbance scale 4-5, OR
 *     - long duration (>= ~2 weeks) with disturbance >= 3, OR
 *     - user explicitly requests speaking with a professional
 * - ringan: disturbance 1-3 and duration < ~2 weeks without professional request
 */
export function evaluateDeterministicTriage(
  signals: StructuredSignals,
  crisisScan: CrisisDetectionResult,
): TriageLevel {
  if (crisisScan.signal === "explicit" || signals.konfirmasi_bahaya_krisis) {
    return "krisis_akut";
  }

  if (signals.meminta_profesional) {
    return "perlu_dukungan_profesional";
  }

  const score = signals.tingkat_gangguan;
  if (score !== null && score >= 4) {
    return "perlu_dukungan_profesional";
  }

  if (
    signals.durasi_kategori === "dua_minggu_atau_lebih" &&
    score !== null &&
    score >= 3
  ) {
    return "perlu_dukungan_profesional";
  }

  return "ringan";
}

/**
 * Combines deterministic rule baseline with LLM output per PRD 7.1 #4:
 * - Deterministic rules establish the minimum floor.
 * - LLM can ESCALATE (naikkan level) if it detects missed distress signals.
 * - LLM is strictly FORBIDDEN from downgrading (menurunkan level).
 * - Low impairment + short duration cannot be unnecessarily escalated by ambiguity alone (PRD 7.1 #5).
 */
export function mergeTriageDecision(
  llmOutput: LlmTriageOutput,
  crisisScan: CrisisDetectionResult,
): TriageResult {
  const ruleBaselineLevel = evaluateDeterministicTriage(
    llmOutput.sinyal_terdeteksi,
    crisisScan,
  );

  const lowScoreShortDuration =
    llmOutput.sinyal_terdeteksi.durasi_kategori === "kurang_2_minggu" &&
    llmOutput.sinyal_terdeteksi.tingkat_gangguan !== null &&
    llmOutput.sinyal_terdeteksi.tingkat_gangguan <= 2 &&
    !llmOutput.sinyal_terdeteksi.meminta_profesional &&
    crisisScan.signal === "none" &&
    !llmOutput.sinyal_terdeteksi.konfirmasi_bahaya_krisis;

  let finalLevel = maxTriageLevel(ruleBaselineLevel, llmOutput.level);

  // Guard per PRD 7.1 #5: don't escalate to professional solely on mild, short-duration stress
  if (
    lowScoreShortDuration &&
    ruleBaselineLevel === "ringan" &&
    llmOutput.level === "perlu_dukungan_profesional"
  ) {
    finalLevel = "ringan";
  }

  const escalatedByAi = LEVEL_RANK[finalLevel] > LEVEL_RANK[ruleBaselineLevel];

  return {
    level: finalLevel,
    ruleBaselineLevel,
    escalatedByAi,
    ringkasan_satu_kalimat: llmOutput.ringkasan_satu_kalimat,
    alasan: llmOutput.alasan,
    sinyal_terdeteksi: llmOutput.sinyal_terdeteksi,
    langkah_mandiri_ids:
      finalLevel === "ringan" ? llmOutput.langkah_mandiri_ids.slice(0, 3) : [],
  };
}
