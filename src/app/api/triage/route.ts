import { FRIENDLY_AI_UNAVAILABLE, looksLikeProviderError } from "@/lib/ai/reply-guard";
import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { ChatHistoryRequestSchema } from "@/lib/schemas/chat";
import {
  containsForbiddenAiOutput,
  detectPromptInjectionAttempt,
  scanConversationForCrisis,
} from "@/lib/safety/crisis-detector";
import { getActivePolicyConfig } from "@/lib/db/connected-store";
import { consumeDailyMessage, consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";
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

  const { messages, kebutuhan, topik } = parsed.data;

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

  // Batas laju dan kuota harian dicek SETELAH pemeriksaan krisis: pesan krisis tidak pernah diblokir.
  // Identitas memakai id akun dari sesi (bukan token dari klien yang bisa diganti-ganti).
  const burst = await consumeRateLimit(
    `triage:${auth.user.id}`,
    LIMITS.aiBurst.limit,
    LIMITS.aiBurst.windowMs,
  );
  if (!burst.allowed) {
    return Response.json(
      {
        errorCode: "RATE_LIMITED",
        message: "Permintaan terlalu cepat. Tunggu sebentar lalu coba kirim lagi.",
      },
      { status: 429, headers: { "Retry-After": String(burst.retryAfterSec) } },
    );
  }
  const daily = await consumeDailyMessage(auth.user.id);
  if (!daily.allowed) {
    return Response.json(
      {
        errorCode: "DAILY_LIMIT",
        message:
          "Batas cerita harianmu ke Lira sudah tercapai. Istirahat dulu ya. Besok kita lanjut. Kalau butuh bantuan sekarang, tombol Bantuan segera selalu bisa dibuka.",
      },
      { status: 429, headers: { "Retry-After": String(daily.retryAfterSec) } },
    );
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

          // Jaring pengaman terakhir: balasan yang ternyata galat penyedia diganti pesan ramah.
          if (looksLikeProviderError(fullReply)) {
            controller.enqueue(
              encodeNdjsonLine({ type: "replace", text: FRIENDLY_AI_UNAVAILABLE }),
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
                "Lira belum bisa membalas sekarang. Coba kirim lagi sebentar lagi.",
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
    // Semua penyedia AI gagal: tetap beri balasan pendengar sederhana (tanpa AI) agar pengguna
    // tidak menemui jalan buntu. Pengguna diarahkan ke ringkasan dan langkah mandiri yang statis.
    if (!(error instanceof AiServiceError && error.code === "MISSING_API_KEY")) {
      const fallback =
        "Terima kasih sudah menceritakannya. Saat ini aku sedang kesulitan merangkai balasan yang pas, " +
        "tapi ceritamu sudah kuterima. Kamu bisa lanjut menulis, atau tekan \"Selesai & lihat ringkasan\" " +
        "supaya ceritamu dirapikan untuk psikolog.";
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(encodeNdjsonLine({ type: "delta", text: fallback }));
          controller.enqueue(
            encodeNdjsonLine({
              type: "done",
              signal: preScan.signal,
              violence: violenceDetected,
              domains: detectedDomains,
              degraded: true,
            }),
          );
          controller.close();
        },
      });
      return new Response(body, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }
    const status = 503;
    return Response.json(
      {
        errorCode:
          error instanceof AiServiceError ? error.code : "UPSTREAM_ERROR",
        message:
          "Lira belum bisa membalas sekarang. Coba kirim lagi sebentar lagi.",
      },
      { status },
    );
  }
}
