import { NextRequest } from "next/server";
import { ChatHistoryRequestSchema } from "@/lib/schemas/chat";
import {
  LlmTriageOutputSchema,
  TriageResultSchema,
  type TriageResult,
} from "@/lib/schemas/triage";
import {
  DEFAULT_STORY_SHEET,
  StorySheetSchema,
  type StorySheet,
} from "@/lib/schemas/story";
import { scanConversationForCrisis } from "@/lib/safety/crisis-detector";
import { checkEphemeralRateLimit } from "@/lib/safety/rate-limit";
import { mergeTriageDecision } from "@/lib/triage/classifier";
import {
  STORY_EXTRACTION_PROMPT,
  TRIAGE_CLASSIFICATION_PROMPT,
} from "@/lib/ai/prompts";
import { generateValidatedJson } from "@/lib/ai/hermes";

export const maxDuration = 30;

function buildFallbackStory(
  messages: ReadonlyArray<{ role: "user" | "assistant"; content: string }>,
): StorySheet {
  const userText = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content.trim())
    .filter(Boolean)
    .join(" ");

  return {
    ...DEFAULT_STORY_SHEET,
    perasaan: userText.slice(0, 1000),
    kalimat_pembuka:
      "Aku bingung mulai dari mana, tapi ada beberapa hal yang sedang membebaniku belakangan ini.",
  };
}

/**
 * PRD v1.4 Bagian 7 & 9.3 — POST /api/agents/evaluate
 * Orkestrasi berurutan/paralel:
 * - Lapis 0: Deterministic Safety Guard
 * - Agen 2: Safety & Triage Agent (Hanya boleh menaikkan level, dilarang menurunkan)
 * - Agen 3: Handover & Care Agent (Memilih maks. 3 Langkah Mandiri atau mengekstrak JSON Lembar Cerita)
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { errorCode: "BAD_REQUEST", message: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const parsed = ChatHistoryRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { errorCode: "VALIDATION_ERROR", message: "Riwayat pesan tidak valid." },
      { status: 400 },
    );
  }

  const { messages, sessionToken } = parsed.data;
  const rateCheck = checkEphemeralRateLimit(
    `evaluate:${sessionToken || req.headers.get("x-forwarded-for") || "guest"}`,
  );
  if (!rateCheck.allowed) {
    return Response.json(
      {
        errorCode: "RATE_LIMITED",
        message: "Terlalu banyak permintaan evaluasi.",
      },
      { status: 429 },
    );
  }

  const crisisScan = scanConversationForCrisis(messages);

  // Lapis 0: Sinyal eksplisit langsung mengaktifkan krisis_akut tanpa menunggu LLM
  if (crisisScan.signal === "explicit") {
    const immediateTriage: TriageResult = TriageResultSchema.parse({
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
    });

    return Response.json(
      {
        agentPipeline: ["Lapis0:SafetyGuard"],
        triage: immediateTriage,
        story: buildFallbackStory(messages),
        storyFallback: true,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  // Jalankan Agen 2 (Safety & Triage) dan Agen 3 (Handover & Care) secara paralel
  const [triageSettled, storySettled] = await Promise.allSettled([
    generateValidatedJson({
      messages,
      systemInstruction: TRIAGE_CLASSIFICATION_PROMPT,
      schema: LlmTriageOutputSchema,
      maxRetries: 1,
    }),
    generateValidatedJson({
      messages,
      systemInstruction: STORY_EXTRACTION_PROMPT,
      schema: StorySheetSchema,
      maxRetries: 1,
    }),
  ]);

  const story: StorySheet =
    storySettled.status === "fulfilled"
      ? storySettled.value
      : buildFallbackStory(messages);
  const storyFallback = storySettled.status !== "fulfilled";

  if (triageSettled.status === "fulfilled") {
    const merged = mergeTriageDecision(triageSettled.value, crisisScan);
    const validatedTriage = TriageResultSchema.parse(merged);

    return Response.json(
      {
        agentPipeline: [
          "Lapis0:SafetyGuard",
          "Agen2:SafetyAndTriage",
          "Agen3:HandoverAndCare",
        ],
        triage: validatedTriage,
        story,
        storyFallback,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(
    {
      errorCode: "EVALUATE_FALLBACK",
      agentPipeline: ["Lapis0:SafetyGuard", "Agen3:ManualFallback"],
      triage: null,
      story,
      storyFallback: true,
      message:
        "Ringkasan belum bisa dibuat otomatis. Isi atau sunting lembar ini sendiri.",
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

