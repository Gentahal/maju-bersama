import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { ChatHistoryRequestSchema } from "@/lib/schemas/chat";
import {
  containsForbiddenAiOutput,
  detectPromptInjectionAttempt,
  scanConversationForCrisis,
} from "@/lib/safety/crisis-detector";
import { getActivePolicyConfig } from "@/lib/db/connected-store";
import { checkEphemeralRateLimit } from "@/lib/safety/rate-limit";
import {
  AMBIGUOUS_CRISIS_ADDENDUM,
  GUIDED_CHAT_SYSTEM_PROMPT,
  NEED_SWITCHED_TO_LISTEN_ADDENDUM,
  NEED_SWITCHED_TO_SOLUTION_ADDENDUM,
  SOFT_SOLUTION_OFFER_ADDENDUM,
  SUPPORT_NEED_ADDENDUM,
  VIOLENCE_SAFETY_ADDENDUM,
} from "@/lib/ai/prompts";
import {
  buildDomainKnowledgeAddendum,
  scanConversationForViolence,
} from "@/lib/ai/domain-knowledge";
import {
  buildTopicAddendum,
  resolveConversationTopics,
} from "@/lib/ai/story-topics";
import { AiServiceError, streamGuidedChatReply } from "@/lib/ai/hermes";
import { resolveEffectiveNeed } from "@/lib/ai/support-intent";

export const maxDuration = 30;

function encodeNdjsonLine(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(payload)}\n`);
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
      {
        errorCode: "VALIDATION_ERROR",
        message: "Riwayat pesan tidak memenuhi format yang diharapkan.",
      },
      { status: 400 },
    );
  }

  const { messages, sessionToken, kebutuhan, topik } = parsed.data;
  const rateLimitId =
    sessionToken || req.headers.get("x-forwarded-for") || "guest";
  const rateCheck = checkEphemeralRateLimit(rateLimitId);
  if (!rateCheck.allowed) {
    return Response.json(
      {
        errorCode: "RATE_LIMITED",
        message:
          "Permintaan terlalu cepat. Tunggu sebentar lalu coba kirim lagi.",
      },
      { status: 429 },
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

  // Konteks tambahan: kebutuhan pengguna, kartu pengetahuan domain, dan sinyal keselamatan
  // Pilihan awal hanya titik mulai: permintaan saran / didengar saja di pesan terakhir menyesuaikan Lira.
  const effectiveNeed = resolveEffectiveNeed(kebutuhan, latestUserMsg);
  const violenceDetected = scanConversationForViolence(messages);
  const topicResolution = resolveConversationTopics(
    messages.filter((m) => m.role === "user").map((m) => m.content),
    topik ?? [],
  );
  const detectedDomains = topicResolution.domains;
  const systemInstruction = [
    GUIDED_CHAT_SYSTEM_PROMPT,
    SUPPORT_NEED_ADDENDUM[effectiveNeed.need],
    effectiveNeed.switched && effectiveNeed.need === "seimbang"
      ? NEED_SWITCHED_TO_SOLUTION_ADDENDUM
      : "",
    effectiveNeed.switched && effectiveNeed.need === "didengar"
      ? NEED_SWITCHED_TO_LISTEN_ADDENDUM
      : "",
    effectiveNeed.intent === "soft" && effectiveNeed.need === "didengar"
      ? SOFT_SOLUTION_OFFER_ADDENDUM
      : "",
    buildTopicAddendum(topik ?? [], topicResolution),
    buildDomainKnowledgeAddendum(detectedDomains),
    preScan.signal === "ambiguous" ? AMBIGUOUS_CRISIS_ADDENDUM : "",
    violenceDetected ? VIOLENCE_SAFETY_ADDENDUM : "",
  ].join("");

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
              violence: violenceDetected,
              domains: detectedDomains,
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
