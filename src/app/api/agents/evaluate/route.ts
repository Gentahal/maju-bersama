import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { ChatHistoryRequestSchema } from "@/lib/schemas/chat";
import type { TriageResult } from "@/lib/schemas/triage";
import {
  DEFAULT_STORY_SHEET,
  StorySheetSchema,
  type StorySheet,
} from "@/lib/schemas/story";
import { scanConversationForCrisis } from "@/lib/safety/crisis-detector";
import { consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";
import { runTriageEvaluation } from "@/lib/triage/run-evaluation";
import {
  buildImmediateCrisisResult,
  finalizeTriageResult,
} from "@/lib/triage/finalize";
import { getActivePolicyConfig } from "@/lib/db/connected-store";
import { STORY_EXTRACTION_PROMPT } from "@/lib/ai/prompts";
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
  // Fitur AI hanya untuk pengguna yang sudah masuk (tidak ada lagi mode tamu).
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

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

  const { messages, kebutuhan, topik } = parsed.data;
  const authUserId = auth.user.id;
  const rateCheck = await consumeRateLimit(
    `evaluate:${authUserId}`,
    LIMITS.aiSummary.limit,
    LIMITS.aiSummary.windowMs,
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

  // Muat kata kunci krisis aktif (termasuk tambahan Admin) sebelum Lapis 0
  await getActivePolicyConfig();
  const crisisScan = scanConversationForCrisis(messages);

  // Lapis 0: Sinyal eksplisit langsung mengaktifkan krisis_akut tanpa menunggu LLM
  if (crisisScan.signal === "explicit") {
    const immediateTriage: TriageResult = buildImmediateCrisisResult(messages);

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
    runTriageEvaluation(messages, topik ?? []),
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
    const validatedTriage = finalizeTriageResult({
      llmOutput: triageSettled.value,
      crisisScan,
      messages,
      userSelectedNeed: kebutuhan,
    });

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

