import "server-only";
import { z, type ZodType } from "zod";
import type { ChatMessage } from "@/lib/schemas/chat";
import {
  createThinkTagStripper,
  extractJsonFromModelText,
  extractSseEventFromLine,
  isLocalEndpointUrl,
  parseOpenAiCompletionJson,
  stripThinkBlocks,
} from "./openai-compat";

export { isLocalEndpointUrl };

export class AiServiceError extends Error {
  constructor(
    public readonly code: "MISSING_API_KEY" | "UPSTREAM_ERROR" | "INVALID_JSON",
    message: string,
  ) {
    super(message);
    this.name = "AiServiceError";
  }
}

export interface HermesConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  isLocal: boolean;
}

const DEFAULT_HERMES_BASE_URL = "http://127.0.0.1:8642/v1";
const DEFAULT_HERMES_MODEL = "hermes-agent";
const REQUEST_TIMEOUT_MS = 28_000;

export function getActiveHermesModel(): string {
  return process.env.HERMES_MODEL?.trim() || DEFAULT_HERMES_MODEL;
}

export function getHermesConfig(): HermesConfig {
  const rawBaseUrl =
    process.env.HERMES_BASE_URL?.trim() || DEFAULT_HERMES_BASE_URL;
  const normalizedBase = rawBaseUrl
    .replace(/\/chat\/completions\/?$/, "")
    .replace(/\/+$/, "");

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(normalizedBase);
  } catch {
    throw new AiServiceError(
      "UPSTREAM_ERROR",
      "Konfigurasi HERMES_BASE_URL tidak valid.",
    );
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new AiServiceError(
      "UPSTREAM_ERROR",
      "HERMES_BASE_URL harus menggunakan protokol http atau https.",
    );
  }

  const isLocal = isLocalEndpointUrl(normalizedBase);
  const apiKey = process.env.HERMES_API_KEY?.trim() || "";

  if (!isLocal && !apiKey) {
    throw new AiServiceError(
      "MISSING_API_KEY",
      "HERMES_API_KEY belum dikonfigurasi untuk endpoint jarak jauh.",
    );
  }

  return {
    baseUrl: normalizedBase,
    apiKey,
    model: getActiveHermesModel(),
    isLocal,
  };
}

function buildHeaders(apiKey: string, acceptStream: boolean): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: acceptStream ? "text/event-stream" : "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

function toOpenAiMessages(
  systemInstruction: string,
  messages: ReadonlyArray<ChatMessage>,
): Array<{ role: "system" | "user" | "assistant"; content: string }> {
  return [
    { role: "system", content: systemInstruction },
    ...messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
  ];
}

function toOpenAiJsonSchema<T>(schema: ZodType<T>): Record<string, unknown> {
  const raw = z.toJSONSchema(schema) as Record<string, unknown>;
  const rest = { ...raw };
  delete rest.$schema;
  return rest;
}

export async function streamGuidedChatReply(params: {
  messages: ReadonlyArray<ChatMessage>;
  systemInstruction: string;
}): Promise<AsyncGenerator<string>> {
  const config = getHermesConfig();
  const endpoint = `${config.baseUrl}/chat/completions`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: buildHeaders(config.apiKey, true),
      body: JSON.stringify({
        model: config.model,
        messages: toOpenAiMessages(params.systemInstruction, params.messages),
        temperature: 0.45,
        max_tokens: 360,
        stream: true,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new AiServiceError(
      "UPSTREAM_ERROR",
      "Hermes Agent tidak dapat dihubungi.",
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new AiServiceError(
      "MISSING_API_KEY",
      "Otentikasi Hermes Agent gagal. Periksa HERMES_API_KEY.",
    );
  }

  if (!response.ok || !response.body) {
    throw new AiServiceError(
      "UPSTREAM_ERROR",
      "Layanan Hermes Agent sedang tidak dapat memproses permintaan.",
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const rawBody = await response.text();
    let data;
    try {
      data = parseOpenAiCompletionJson(rawBody);
    } catch {
      throw new AiServiceError(
        "UPSTREAM_ERROR",
        "Hermes Agent gagal memproses percakapan.",
      );
    }
    const rawContent = data.choices?.[0]?.message?.content ?? "";
    const cleanContent = stripThinkBlocks(rawContent);
    if (!cleanContent) {
      throw new AiServiceError(
        "UPSTREAM_ERROR",
        "Hermes Agent mengembalikan respons kosong.",
      );
    }
    async function* singleChunkGenerator(): AsyncGenerator<string> {
      yield cleanContent;
    }
    return singleChunkGenerator();
  }

  const body = response.body;
  async function* sseTextGenerator(): AsyncGenerator<string> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    const stripper = createThinkTagStripper();
    let buffer = "";
    let emittedLeadingWhitespaceTrimmed = false;
    let emittedChars = 0;

    const cleanChunk = (rawChunk: string): string => {
      const stripped = stripper.push(rawChunk);
      if (!stripped) return "";
      if (!emittedLeadingWhitespaceTrimmed) {
        const trimmedStart = stripped.replace(/^\s+/, "");
        if (!trimmedStart) return "";
        emittedLeadingWhitespaceTrimmed = true;
        return trimmedStart;
      }
      return stripped;
    };

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const extracted = extractSseEventFromLine(line);
          if (!extracted) continue;
          if (extracted.error) {
            throw new AiServiceError(
              "UPSTREAM_ERROR",
              "Hermes Agent gagal menyelesaikan respons.",
            );
          }
          if (extracted.done) {
            const tail = stripper.flush();
            if (tail) {
              emittedChars += tail.length;
              yield tail;
            }
            if (emittedChars === 0) {
              throw new AiServiceError(
                "UPSTREAM_ERROR",
                "Hermes Agent tidak menghasilkan teks balasan.",
              );
            }
            return;
          }
          if (extracted.text) {
            const out = cleanChunk(extracted.text);
            if (out) {
              emittedChars += out.length;
              yield out;
            }
          }
        }
      }

      if (buffer.trim()) {
        const extracted = extractSseEventFromLine(buffer);
        if (extracted?.error) {
          throw new AiServiceError(
            "UPSTREAM_ERROR",
            "Hermes Agent gagal menyelesaikan respons.",
          );
        }
        if (extracted?.text) {
          const out = cleanChunk(extracted.text);
          if (out) {
            emittedChars += out.length;
            yield out;
          }
        }
      }
      const tail = stripper.flush();
      if (tail) {
        emittedChars += tail.length;
        yield tail;
      }
      if (emittedChars === 0) {
        throw new AiServiceError(
          "UPSTREAM_ERROR",
          "Hermes Agent tidak menghasilkan teks balasan.",
        );
      }
    } finally {
      reader.releaseLock();
    }
  }

  return sseTextGenerator();
}

async function requestStructuredCompletion(params: {
  config: HermesConfig;
  systemInstruction: string;
  userContent: string;
  jsonSchema: Record<string, unknown>;
  mode: "json_schema" | "json_object" | "plain";
}): Promise<{ ok: true; text: string } | { ok: false; status: number }> {
  const body: Record<string, unknown> = {
    model: params.config.model,
    messages: [
      { role: "system", content: params.systemInstruction },
      { role: "user", content: params.userContent },
    ],
    temperature: 0.1,
    max_tokens: 900,
    stream: false,
  };

  if (params.mode === "json_schema") {
    body.response_format = {
      type: "json_schema",
      json_schema: {
        name: "jembatan_curhat_output",
        strict: true,
        schema: params.jsonSchema,
      },
    };
  } else if (params.mode === "json_object") {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch(`${params.config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: buildHeaders(params.config.apiKey, false),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (response.status === 401 || response.status === 403) {
    throw new AiServiceError(
      "MISSING_API_KEY",
      "Otentikasi Hermes Agent gagal. Periksa HERMES_API_KEY.",
    );
  }

  if (!response.ok) {
    return { ok: false, status: response.status };
  }

  const rawBody = await response.text();
  try {
    const data = parseOpenAiCompletionJson(rawBody);
    const text = data.choices?.[0]?.message?.content?.trim() ?? "";
    return { ok: true, text };
  } catch {
    return { ok: false, status: 502 };
  }
}

/**
 * Menghasilkan JSON tervalidasi Zod melalui Hermes Agent (OpenAI-compatible)
 * dengan fallback mode `response_format` dan 1x percobaan ulang otomatis (PRD 7.5).
 * Tidak pernah menulis log isi percakapan.
 */
export async function generateValidatedJson<T>(params: {
  messages: ReadonlyArray<ChatMessage>;
  systemInstruction: string;
  schema: ZodType<T>;
  maxRetries?: number;
}): Promise<T> {
  const config = getHermesConfig();
  const jsonSchema = toOpenAiJsonSchema(params.schema);
  const attempts = (params.maxRetries ?? 1) + 1;

  const transcriptText = params.messages
    .map(
      (msg) =>
        `${msg.role === "user" ? "Pengguna" : "Pendengar AI"}: ${msg.content}`,
    )
    .join("\n\n");

  const userPrompt = [
    "Berikut transkrip percakapan:",
    "",
    transcriptText,
    "",
    "Kembalikan HANYA satu objek JSON valid (tanpa markdown code fence dan tanpa teks tambahan) sesuai skema berikut:",
    JSON.stringify(jsonSchema),
  ].join("\n");

  const modes: Array<"json_schema" | "json_object" | "plain"> = [
    "json_schema",
    "json_object",
    "plain",
  ];
  let modeIndex = 0;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      let result = await requestStructuredCompletion({
        config,
        systemInstruction: params.systemInstruction,
        userContent: userPrompt,
        jsonSchema,
        mode: modes[modeIndex],
      });

      while (
        !result.ok &&
        (result.status === 400 || result.status === 422) &&
        modeIndex < modes.length - 1
      ) {
        modeIndex += 1;
        result = await requestStructuredCompletion({
          config,
          systemInstruction: params.systemInstruction,
          userContent: userPrompt,
          jsonSchema,
          mode: modes[modeIndex],
        });
      }

      if (!result.ok || !result.text) {
        continue;
      }

      const parsedJson = extractJsonFromModelText(result.text);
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
