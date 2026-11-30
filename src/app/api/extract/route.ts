import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { ChatHistoryRequestSchema } from "@/lib/schemas/chat";
import {
  DEFAULT_STORY_SHEET,
  StorySheetSchema,
  type StorySheet,
} from "@/lib/schemas/story";
import { consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";
import { STORY_EXTRACTION_PROMPT } from "@/lib/ai/prompts";
import { generateValidatedJson } from "@/lib/ai/hermes";

export const maxDuration = 30;

function buildPartialManualFallback(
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

  const { messages } = parsed.data;
  const rateCheck = await consumeRateLimit(
    `extract:${auth.user.id}`,
    LIMITS.aiSummary.limit,
    LIMITS.aiSummary.windowMs,
  );
  if (!rateCheck.allowed) {
    return Response.json(
      {
        errorCode: "RATE_LIMITED",
        message: "Terlalu banyak permintaan ekstraksi.",
      },
      { status: 429 },
    );
  }

  try {
    const extracted = await generateValidatedJson({
      messages,
      systemInstruction: STORY_EXTRACTION_PROMPT,
      schema: StorySheetSchema,
      maxRetries: 1,
    });

    return Response.json(
      {
        story: extracted,
        fallback: false,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // PRD 7.5: "JSON tidak valid: satu percobaan ulang, lalu form manual terisi sebagian."
    return Response.json(
      {
        story: buildPartialManualFallback(messages),
        fallback: true,
        message:
          "Ringkasan belum bisa dibuat otomatis. Isi lembar ini sendiri, beberapa bagian sudah kami isi.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }
}
