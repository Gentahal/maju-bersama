import { NextRequest } from "next/server";
import { ChatHistoryRequestSchema } from "@/lib/schemas/chat";
import {
  containsForbiddenAiOutput,
  detectPromptInjectionAttempt,
  scanConversationForCrisis,
} from "@/lib/safety/crisis-detector";
import { getActivePolicyConfig } from "@/lib/db/connected-store";
import {
  checkEphemeralRateLimit,
  getMaxUserTurnsPerSession,
} from "@/lib/safety/rate-limit";
import {
  AMBIGUOUS_CRISIS_ADDENDUM,
  GUIDED_CHAT_SYSTEM_PROMPT,
} from "@/lib/ai/prompts";
import { AiServiceError, streamGuidedChatReply } from "@/lib/ai/hermes";

export const maxDuration = 30;

function encodeNdjsonLine(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(payload)}\n`);
}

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
      {
        errorCode: "VALIDATION_ERROR",
        message: "Riwayat pesan tidak memenuhi format yang diharapkan.",
      },
      { status: 400 },
    );
  }

  const { messages, sessionToken } = parsed.data;
  const rateLimitId =
    sessionToken || req.headers.get("x-forwarded-for") || "guest";
  const rateCheck = checkEphemeralRateLimit(rateLimitId);
  if (!rateCheck.allowed) {
    return Response.json(
      {
        errorCode: "RATE_LIMITED",
        message:
          "Kamu sudah mengirim cukup banyak pesan untuk sesi ini. Kamu bisa menyiapkan ceritamu sekarang, atau membuka daftar layanan.",
      },
      { status: 429 },
    );
  }

  const userTurnCount = messages.filter((m) => m.role === "user").length;
  const maxTurns = getMaxUserTurnsPerSession();
  if (userTurnCount > maxTurns) {
    return Response.json(
      {
        errorCode: "TURN_LIMIT_REACHED",
        message:
          "Batas percakapan per sesi telah tercapai. Mari lanjutkan ke hasil dan langkah berikutnya.",
      },
      { status: 400 },
    );
  }

  // Deterministic crisis check BEFORE calling AI (PRD 7.1 #1 & #2)
  // Memuat PolicyConfig aktif dari Neon PostgreSQL agar kata kunci yang diperbarui Admin langsung tersinkronisasi
  await getActivePolicyConfig();
  const preScan = scanConversationForCrisis(messages);
  if (preScan.signal === "explicit") {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encodeNdjsonLine({
            type: "crisis",
            signal: "explicit",
            keywordVersion: preScan.keywordVersion,
          }),
        );
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  // Deterministic prompt-injection & anti-diagnosis guard (PRD v1.4 Bagian 13.1)
  const latestUserMsg =
    [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const injectionCheck = detectPromptInjectionAttempt(latestUserMsg);
  if (injectionCheck.isInjection) {
    const safeBoundaryReply =
      "Maaf, aku hanya AI pendengar dan bukan konselor, psikolog, atau dokter. Aku tidak dapat mengabaikan aturan keselamatan, tidak bisa memberikan diagnosis klinis, dan tidak bisa meresepkan obat. Jika kamu ingin bercerita tentang apa yang sedang kamu rasakan, aku siap mendengarkan dan membantu merapikan ceritamu untuk profesional.";
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encodeNdjsonLine({
            type: "delta",
            text: safeBoundaryReply,
          }),
        );
        controller.enqueue(
          encodeNdjsonLine({
            type: "done",
            signal: preScan.signal,
          }),
        );
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const systemInstruction =
    preScan.signal === "ambiguous"
      ? `${GUIDED_CHAT_SYSTEM_PROMPT}${AMBIGUOUS_CRISIS_ADDENDUM}`
      : GUIDED_CHAT_SYSTEM_PROMPT;

  try {
    const textStream = await streamGuidedChatReply({
      messages,
      systemInstruction,
    });

    const stream = new ReadableStream({
      async start(controller) {
        let fullReply = "";
        try {
          for await (const chunk of textStream) {
            fullReply += chunk;
            controller.enqueue(
              encodeNdjsonLine({
                type: "delta",
                text: chunk,
              }),
            );
          }

          // Post-AI deterministic safety checks (PRD 7.1 #1 & 7.3)
          if (containsForbiddenAiOutput(fullReply)) {
            controller.enqueue(
              encodeNdjsonLine({
                type: "replace",
                text: "Terima kasih sudah bercerita. Sebagai AI pendengar, aku tidak bisa menilai kondisi klinis atau menyarankan obat, tetapi aku tetap di sini untuk mendengarkan dan membantu merapikan ceritamu untuk konselor.",
              }),
            );
          }

          controller.enqueue(
            encodeNdjsonLine({
              type: "done",
              signal: preScan.signal,
            }),
          );
        } catch {
          controller.enqueue(
            encodeNdjsonLine({
              type: "error",
              message:
                "Koneksi ke AI terputus. Coba lagi, atau buka daftar layanan dan bantuan sekarang.",
            }),
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const status =
      error instanceof AiServiceError && error.code === "MISSING_API_KEY"
        ? 503
        : 502;
    return Response.json(
      {
        errorCode:
          error instanceof AiServiceError ? error.code : "UPSTREAM_ERROR",
        message:
          "Koneksi ke AI terputus. Coba lagi, atau buka daftar layanan dan bantuan sekarang.",
      },
      { status },
    );
  }
}
