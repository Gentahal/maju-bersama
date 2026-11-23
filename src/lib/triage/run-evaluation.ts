import "server-only";
import {
  LlmClosingSchema,
  LlmSummarySchema,
  LlmTriageCoreSchema,
  LlmTriageOutputSchema,
  type LlmTriageOutput,
} from "@/lib/schemas/triage";
import {
  CLOSING_PROMPT,
  FINAL_SUMMARY_PROMPT,
  TRIAGE_CLASSIFICATION_PROMPT,
} from "@/lib/ai/prompts";
import { generateValidatedJson } from "@/lib/ai/hermes";
import { resolveConversationTopics } from "@/lib/ai/story-topics";
import type { ChatMessage } from "@/lib/schemas/chat";

/**
 * Agen 2 (Safety & Triage) + ringkasan akhir + penutup (kesimpulan), dijalankan paralel dengan keluaran ringkas
 * agar tidak terpotong batas panjang gateway LLM. Domain dihitung deterministik.
 * - Kegagalan klasifikasi inti dilempar (pemanggil memakai fallback lembar manual).
 * - Kegagalan ringkasan TIDAK fatal: kartu ringkasan memakai ringkasan satu kalimat.
 */
export async function runTriageEvaluation(
  messages: ReadonlyArray<ChatMessage>,
  chosenTopics: ReadonlyArray<string> = [],
): Promise<LlmTriageOutput> {
  const [coreSettled, summarySettled, closingSettled] = await Promise.allSettled([
    generateValidatedJson({
      messages,
      systemInstruction: TRIAGE_CLASSIFICATION_PROMPT,
      schema: LlmTriageCoreSchema,
      maxRetries: 1,
    }),
    generateValidatedJson({
      messages,
      systemInstruction: FINAL_SUMMARY_PROMPT,
      schema: LlmSummarySchema,
      maxRetries: 1,
    }),
    generateValidatedJson({
      messages,
      systemInstruction: CLOSING_PROMPT,
      schema: LlmClosingSchema,
      maxRetries: 1,
    }),
  ]);

  if (coreSettled.status === "rejected") {
    throw coreSettled.reason;
  }

  const summary =
    summarySettled.status === "fulfilled"
      ? summarySettled.value
      : { poin_pembahasan: [], validasi: "" };

  const closing =
    closingSettled.status === "fulfilled"
      ? closingSettled.value
      : { kesimpulan: "", kalimat_coping: "" };

  return LlmTriageOutputSchema.parse({
    ...coreSettled.value,
    ...summary,
    ...closing,
    domain: resolveConversationTopics(
      messages.filter((m) => m.role === "user").map((m) => m.content),
      chosenTopics,
    ).domains,
  });
}
