import {
  TriageResultSchema,
  type LlmTriageOutput,
  type SupportNeed,
  type TriageResult,
} from "@/lib/schemas/triage";
import {
  containsForbiddenAiOutput,
  type CrisisDetectionResult,
} from "@/lib/safety/crisis-detector";
import { scanConversationForViolence } from "@/lib/ai/domain-knowledge";
import { mergeTriageDecision } from "@/lib/triage/classifier";

type ChatLike = ReadonlyArray<{ role: "user" | "assistant"; content: string }>;

const REFERRAL_PATTERN = /\b(psikolog|psikiater|konselor|profesional|terapis|terapi)\b/i;

const SAFE_VALIDATION =
  "Terima kasih sudah mau bercerita sejauh ini. Apa yang kamu rasakan itu nyata dan layak didengar.";

/**
 * Menggabungkan keluaran LLM dengan aturan deterministik (PRD §7 & v1.6), lalu
 * menyaring teks hasil AI (ringkasan, poin, validasi) dari diagnosis/saran obat.
 */
export function finalizeTriageResult(params: {
  llmOutput: LlmTriageOutput;
  crisisScan: CrisisDetectionResult;
  messages: ChatLike;
  userSelectedNeed?: SupportNeed;
}): TriageResult {
  const merged = mergeTriageDecision(params.llmOutput, params.crisisScan, {
    userSelectedNeed: params.userSelectedNeed,
    violenceDetected: scanConversationForViolence(params.messages),
  });

  const safe = (text: string, fallback: string) =>
    containsForbiddenAiOutput(text) ? fallback : text;
  // Kesimpulan tidak boleh berisi rujukan: rujukan disampaikan terpisah di akhir dengan cara yang halus.
  const safeNoReferral = (text: string) =>
    containsForbiddenAiOutput(text) || REFERRAL_PATTERN.test(text) ? "" : text;

  return TriageResultSchema.parse({
    ...merged,
    ringkasan_satu_kalimat: safe(
      merged.ringkasan_satu_kalimat,
      "Kamu sedang menghadapi beberapa hal yang terasa membebani.",
    ),
    alasan: safe(merged.alasan, "Berdasarkan cerita yang kamu sampaikan."),
    poin_pembahasan: merged.poin_pembahasan.filter(
      (p) => !containsForbiddenAiOutput(p),
    ),
    validasi: safe(merged.validasi, SAFE_VALIDATION),
    kesimpulan: safeNoReferral(merged.kesimpulan),
    kalimat_coping: safe(merged.kalimat_coping, ""),
  });
}

/** Hasil instan Lapis 0 untuk sinyal krisis eksplisit (tanpa menunggu LLM). */
export function buildImmediateCrisisResult(messages: ChatLike): TriageResult {
  return TriageResultSchema.parse({
    level: "krisis_akut",
    ruleBaselineLevel: "krisis_akut",
    escalatedByAi: false,
    ringkasan_satu_kalimat:
      "Terdeteksi sinyal kebutuhan dukungan darurat segera dari pesan yang disampaikan.",
    alasan:
      "Lapis 0 Deterministic Safety Guard memprioritaskan akses bantuan darurat langsung.",
    sinyal_terdeteksi: {
      tingkat_gangguan: null,
      durasi_kategori: "tidak_disebut",
      meminta_profesional: false,
      konfirmasi_bahaya_krisis: true,
    },
    langkah_mandiri_ids: [],
    sinyal_kekerasan: scanConversationForViolence(messages),
  });
}
