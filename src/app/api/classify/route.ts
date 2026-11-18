import { NextRequest } from "next/server";
import { ChatHistoryRequestSchema } from "@/lib/schemas/chat";
import {
  LlmTriageOutputSchema,
  TriageResultSchema,
} from "@/lib/schemas/triage";
import { scanConversationForCrisis } from "@/lib/safety/crisis-detector";
import { checkEphemeralRateLimit } from "@/lib/safety/rate-limit";
import { mergeTriageDecision } from "@/lib/triage/classifier";
import { TRIAGE_CLASSIFICATION_PROMPT } from "@/lib/ai/prompts";
import { AiServiceError, generateValidatedJson } from "@/lib/ai/gemini";

export const maxDuration = 30;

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
    `classify:${sessionToken || req.headers.get("x-forwarded-for") || "guest"}`,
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

  const crisisScan = scanConversationForCrisis(messages);

  // Immediate deterministic crisis escalation without waiting for AI (PRD 7.1 #2)
  if (crisisScan.signal === "explicit") {
    const immediateResult = TriageResultSchema.parse({
      level: "krisis_akut",
      ruleBaselineLevel: "krisis_akut",
      escalatedByAi: false,
      ringkasan_satu_kalimat:
        "Terdeteksi sinyal kebutuhan dukungan darurat segera dari pesan yang disampaikan.",
      alasan:
        "Sistem keselamatan deterministik memprioritaskan akses bantuan darurat langsung.",
      sinyal_terdeteksi: {
        tingkat_gangguan: null,
        durasi_kategori: "tidak_disebut",
        meminta_profesional: false,
        konfirmasi_bahaya_krisis: true,
      },
      langkah_mandiri_ids: [],
    });

    return Response.json(immediateResult, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  try {
    const llmOutput = await generateValidatedJson({
      messages,
      systemInstruction: TRIAGE_CLASSIFICATION_PROMPT,
      schema: LlmTriageOutputSchema,
      maxRetries: 1,
    });

    const merged = mergeTriageDecision(llmOutput, crisisScan);
    const validated = TriageResultSchema.parse(merged);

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
          "Penilaian ringkas AI gagal diproses. Kamu tetap dapat menyusun Lembar Cerita manual atau melihat Peta Layanan.",
      },
      { status },
    );
  }
}
