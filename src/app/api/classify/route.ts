import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { ChatHistoryRequestSchema } from "@/lib/schemas/chat";
import { scanConversationForCrisis } from "@/lib/safety/crisis-detector";
import { consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";
import { runTriageEvaluation } from "@/lib/triage/run-evaluation";
import {
  buildImmediateCrisisResult,
  finalizeTriageResult,
} from "@/lib/triage/finalize";
import { getActivePolicyConfig } from "@/lib/db/connected-store";
import { AiServiceError } from "@/lib/ai/hermes";

export const maxDuration = 30;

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
    `classify:${authUserId}`,
    LIMITS.aiSummary.limit,
    LIMITS.aiSummary.windowMs,
  );
  if (!rateCheck.allowed) {
    return Response.json(
      {
        errorCode: "RATE_LIMITED",
        message: "Terlalu banyak permintaan klasifikasi.",
      },
      { status: 429 },
    );
  }

  // Muat kata kunci krisis aktif (termasuk tambahan Admin) sebelum Lapis 0
  await getActivePolicyConfig();
  const crisisScan = scanConversationForCrisis(messages);

  // Immediate deterministic crisis escalation without waiting for AI (PRD 7.1 #2)
  if (crisisScan.signal === "explicit") {
    const immediateResult = buildImmediateCrisisResult(messages);

    return Response.json(immediateResult, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  try {
    const llmOutput = await runTriageEvaluation(messages, topik ?? []);

    const validated = finalizeTriageResult({
      llmOutput,
      crisisScan,
      messages,
      userSelectedNeed: kebutuhan,
    });

    return Response.json(validated, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const status =
      error instanceof AiServiceError && error.code === "MISSING_API_KEY"
        ? 503
        : 502;
    return Response.json(
      {
        errorCode:
          error instanceof AiServiceError ? error.code : "CLASSIFY_FAILED",
        message:
          "Ringkasan belum bisa dibuat otomatis. Kamu bisa mengisi lembarnya sendiri.",
      },
      { status },
    );
  }
}
