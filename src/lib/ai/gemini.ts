import "server-only";
import { GoogleGenAI, type Content } from "@google/genai";
import { z, type ZodType } from "zod";
import type { ChatMessage } from "@/lib/schemas/chat";

export class AiServiceError extends Error {
  constructor(
    public readonly code: "MISSING_API_KEY" | "UPSTREAM_ERROR" | "INVALID_JSON",
    message: string,
  ) {
    super(message);
    this.name = "AiServiceError";
  }
}

export function getActiveGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AiServiceError(
      "MISSING_API_KEY",
      "Kunci API layanan AI belum dikonfigurasi di server.",
    );
  }
  return new GoogleGenAI({ apiKey });
}

function toGeminiContents(messages: ReadonlyArray<ChatMessage>): Content[] {
  return messages.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));
}

function toGeminiJsonSchema<T>(schema: ZodType<T>): Record<string, unknown> {
  const raw = z.toJSONSchema(schema) as Record<string, unknown>;
  const rest = { ...raw };
  delete rest.$schema;
  return rest;
}

export async function streamGuidedChatReply(params: {
  messages: ReadonlyArray<ChatMessage>;
  systemInstruction: string;
}): Promise<AsyncGenerator<string>> {
  const ai = createGeminiClient();
  const model = getActiveGeminiModel();

  try {
    const responseStream = await ai.models.generateContentStream({
      model,
      contents: toGeminiContents(params.messages),
      config: {
        systemInstruction: params.systemInstruction,
        temperature: 0.45,
        maxOutputTokens: 320,
      },
    });

    async function* textGenerator(): AsyncGenerator<string> {
      for await (const chunk of responseStream) {
        if (chunk.text) {
          yield chunk.text;
        }
      }
    }

    return textGenerator();
  } catch (error) {
    if (error instanceof AiServiceError) throw error;
    throw new AiServiceError(
      "UPSTREAM_ERROR",
      "Layanan AI sedang tidak dapat dihubungi.",
    );
  }
}

/**
 * Generates structured JSON validated by Zod with 1 automatic retry on invalid JSON
 * per PRD Section 7.5 ("JSON tidak valid: satu percobaan ulang").
 * Never logs conversation contents.
 */
export async function generateValidatedJson<T>(params: {
  messages: ReadonlyArray<ChatMessage>;
  systemInstruction: string;
  schema: ZodType<T>;
  maxRetries?: number;
}): Promise<T> {
  const ai = createGeminiClient();
  const model = getActiveGeminiModel();
  const jsonSchema = toGeminiJsonSchema(params.schema);
  const attempts = (params.maxRetries ?? 1) + 1;

  const transcriptText = params.messages
    .map(
      (msg) =>
        `${msg.role === "user" ? "Pengguna" : "Pendengar AI"}: ${msg.content}`,
    )
    .join("\n\n");

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Berikut transkrip percakapan:\n\n${transcriptText}\n\nKembalikan HANYA JSON sesuai skema.`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: params.systemInstruction,
          temperature: 0.1,
          maxOutputTokens: 900,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
        },
      });

      const rawText = response.text?.trim() ?? "";
      if (!rawText) continue;

      const parsedJson: unknown = JSON.parse(rawText);
      const validated = params.schema.safeParse(parsedJson);
      if (validated.success) {
        return validated.data;
      }
    } catch (error) {
      if (error instanceof AiServiceError) throw error;
      if (attempt === attempts - 1) {
        throw new AiServiceError(
          "INVALID_JSON",
          "Respons terstruktur tidak memenuhi skema setelah percobaan ulang.",
        );
      }
    }
  }

  throw new AiServiceError(
    "INVALID_JSON",
    "Respons terstruktur tidak memenuhi skema.",
  );
}
