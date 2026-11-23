import {
  type LlmTriageOutput,
  type StructuredSignals,
  type SupportNeed,
  type TriageLevel,
  type TriageResult,
} from "@/lib/schemas/triage";
import type { CrisisDetectionResult } from "@/lib/safety/crisis-detector";
import { selectCopingSteps } from "@/lib/triage/coping";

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

export interface MergeTriageContext {
  /** Kebutuhan yang dipilih pengguna lewat tombol (mengalahkan tebakan AI). */
  userSelectedNeed?: SupportNeed;
  /** Sinyal kekerasan deterministik (KDRT, kekerasan seksual, ancaman). */
  violenceDetected?: boolean;
}

/**
 * Combines deterministic rule baseline with LLM output per PRD 7.1 #4 & PRD v1.6:
 * - Deterministic rules establish the minimum floor; the LLM may only ESCALATE, never downgrade.
 * - Distress (keputusan tim v1.6): SEMUA distress diarahkan ke dukungan profesional
 *   (minimal "perlu_dukungan_profesional"), disampaikan dengan halus di akhir percakapan.
 * - Eustress tidak pernah menurunkan level (mis. persiapan nikah yang mengganggu tidur 3 minggu tetap profesional).
 * - Sinyal kekerasan menaikkan level minimal ke dukungan profesional.
 * - Low impairment + short duration cannot be escalated by ambiguity alone (PRD 7.1 #5),
 *   kecuali ada distress atau sinyal kekerasan.
 * - Langkah mandiri (maks. 3, dari pustaka) tetap tersedia untuk semua level kecuali krisis,
 *   karena coping disampaikan sebelum rujukan halus.
 */
export function mergeTriageDecision(
  llmOutput: LlmTriageOutput,
  crisisScan: CrisisDetectionResult,
  context: MergeTriageContext = {},
): TriageResult {
  const signals = llmOutput.sinyal_terdeteksi;
  const ruleBaselineLevel = evaluateDeterministicTriage(signals, crisisScan);

  const violence = Boolean(context.violenceDetected || llmOutput.sinyal_kekerasan);
  const isDistress = llmOutput.jenis_stres === "distress";

  const lowScoreShortDuration =
    signals.durasi_kategori === "kurang_2_minggu" &&
    signals.tingkat_gangguan !== null &&
    signals.tingkat_gangguan <= 2 &&
    !signals.meminta_profesional &&
    crisisScan.signal === "none" &&
    !signals.konfirmasi_bahaya_krisis &&
    !isDistress &&
    !violence;

  let finalLevel = maxTriageLevel(ruleBaselineLevel, llmOutput.level);

  // Guard per PRD 7.1 #5: don't escalate to professional solely on mild, short-duration stress
  if (
    lowScoreShortDuration &&
    ruleBaselineLevel === "ringan" &&
    llmOutput.level === "perlu_dukungan_profesional"
  ) {
    finalLevel = "ringan";
  }

  if (isDistress || violence) {
    finalLevel = maxTriageLevel(finalLevel, "perlu_dukungan_profesional");
  }

  const escalatedByAi = LEVEL_RANK[finalLevel] > LEVEL_RANK[ruleBaselineLevel];

  const kebutuhan: SupportNeed =
    context.userSelectedNeed && context.userSelectedNeed !== "belum_jelas"
      ? context.userSelectedNeed
      : llmOutput.kebutuhan;

  return {
    level: finalLevel,
    ruleBaselineLevel,
    escalatedByAi,
    ringkasan_satu_kalimat: llmOutput.ringkasan_satu_kalimat,
    alasan: llmOutput.alasan,
    sinyal_terdeteksi: signals,
    langkah_mandiri_ids: selectCopingSteps(
      llmOutput.langkah_mandiri_ids,
      llmOutput.jenis_stres,
      finalLevel,
    ),
    kebutuhan,
    jenis_stres: llmOutput.jenis_stres,
    domain: llmOutput.domain,
    poin_pembahasan: llmOutput.poin_pembahasan,
    validasi: llmOutput.validasi,
    sinyal_kekerasan: violence,
    kesimpulan: llmOutput.kesimpulan,
    kalimat_coping: llmOutput.kalimat_coping,
  };
}
