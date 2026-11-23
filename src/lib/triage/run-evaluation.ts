import "server-only";
import {
  LlmSummarySchema,
  LlmTriageCoreSchema,
  LlmTriageOutputSchema,
  type LlmTriageOutput,
} from "@/lib/schemas/triage";
import { FINAL_SUMMARY_PROMPT, TRIAGE_CLASSIFICATION_PROMPT } from "@/lib/ai/prompts";
import { generateValidatedJson } from "@/lib/ai/hermes";
import { detectLifeDomains } from "@/lib/ai/domain-knowledge";
import { topicsToDomains } from "@/lib/ai/story-topics";
import type { ChatMessage } from "@/lib/schemas/chat";

/**
 * Agen 2 (Safety & Triage) + ringkasan akhir, dijalankan paralel dengan keluaran ringkas
 * agar tidak terpotong batas panjang gateway LLM. Domain dihitung deterministik.
 * - Kegagalan klasifikasi inti dilempar (pemanggil memakai fallback lembar manual).
 * - Kegagalan ringkasan TIDAK fatal: kartu ringkasan memakai ringkasan satu kalimat.
 */
export async function runTriageEvaluation(
  messages: ReadonlyArray<ChatMessage>,
  chosenTopics: ReadonlyArray<string> = [],
): Promise<LlmTriageOutput> {
  const [coreSettled, summarySettled] = await Promise.allSettled([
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
  ]);

  if (coreSettled.status === "rejected") {
    throw coreSettled.reason;
  }

  const summary =
    summarySettled.status === "fulfilled"
      ? summarySettled.value
      : { poin_pembahasan: [], validasi: "" };

  return LlmTriageOutputSchema.parse({
    ...coreSettled.value,
    ...summary,
    domain: Array.from(
      new Set([
        ...topicsToDomains(chosenTopics),
        ...detectLifeDomains(
          messages.filter((m) => m.role === "user").map((m) => m.content),
          3,
        ),
      ]),
    ).slice(0, 3),
  });
}
