export function isLocalEndpointUrl(rawUrl: string): boolean {
  try {
    const { hostname } = new URL(rawUrl);
    return (
      hostname === "127.0.0.1" ||
      hostname === "localhost" ||
      hostname === "::1" ||
      hostname === "[::1]"
    );
  } catch {
    return false;
  }
}

/**
 * Menghapus blok penalaran `<think>...</think>` secara bertahap (streaming-safe)
 * agar tag internal model open-source tidak bocor ke gelembung percakapan.
 */
export function createThinkTagStripper(): {
  push: (chunk: string) => string;
  flush: () => string;
} {
  const OPEN_TAG = "<think>";
  const CLOSE_TAG = "</think>";
  let insideThink = false;
  let pending = "";

  const tailOverlapLength = (text: string, marker: string): number => {
    const maxCheck = Math.min(text.length, marker.length - 1);
    for (let len = maxCheck; len > 0; len -= 1) {
      if (text.endsWith(marker.slice(0, len))) {
        return len;
      }
    }
    return 0;
  };

  const push = (chunk: string): string => {
    pending += chunk;
    let output = "";

    while (pending.length > 0) {
      if (insideThink) {
        const closeIdx = pending.indexOf(CLOSE_TAG);
        if (closeIdx === -1) {
          const keep = tailOverlapLength(pending, CLOSE_TAG);
          pending = keep > 0 ? pending.slice(-keep) : "";
          break;
        }
        pending = pending.slice(closeIdx + CLOSE_TAG.length);
        insideThink = false;
      } else {
        const openIdx = pending.indexOf(OPEN_TAG);
        if (openIdx === -1) {
          const keep = tailOverlapLength(pending, OPEN_TAG);
          if (keep > 0) {
            output += pending.slice(0, -keep);
            pending = pending.slice(-keep);
          } else {
            output += pending;
            pending = "";
          }
          break;
        }
        output += pending.slice(0, openIdx);
        pending = pending.slice(openIdx + OPEN_TAG.length);
        insideThink = true;
      }
    }

    return output;
  };

  const flush = (): string => {
    if (insideThink) {
      pending = "";
      return "";
    }
    const rest = pending;
    pending = "";
    return rest;
  };

  return { push, flush };
}

export function stripThinkBlocks(text: string): string {
  const stripper = createThinkTagStripper();
  return `${stripper.push(text)}${stripper.flush()}`.trim();
}

export function extractJsonFromModelText(rawText: string): unknown {
  const withoutThink = stripThinkBlocks(rawText);
  const withoutFences = withoutThink
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(withoutFences);
  } catch {
    const firstBrace = withoutFences.indexOf("{");
    const lastBrace = withoutFences.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(withoutFences.slice(firstBrace, lastBrace + 1));
    }
    throw new SyntaxError("No valid JSON object found in model output");
  }
}

export interface OpenAiChatCompletionChunk {
  choices?: Array<{
    delta?: {
      content?: string | null;
      reasoning_content?: string | null;
    };
    message?: {
      content?: string | null;
    };
    finish_reason?: string | null;
  }>;
  error?: {
    message?: string;
  } | null;
  hermes?: {
    failed?: boolean;
    error?: string;
  } | null;
}

export function isHermesErrorPayload(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") {
    return false;
  }
  const record = payload as OpenAiChatCompletionChunk;
  if (record.error || record.hermes?.failed === true) {
    return true;
  }
  return record.choices?.[0]?.finish_reason === "error";
}

export function parseOpenAiCompletionJson(rawText: string): OpenAiChatCompletionChunk {
  const cleaned = rawText
    .trim()
    .replace(/\s*data:\s*\[DONE\]\s*$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned) as OpenAiChatCompletionChunk;
  if (isHermesErrorPayload(parsed)) {
    throw new Error("Upstream Hermes Agent execution error");
  }
  return parsed;
}

export function extractSseEventFromLine(
  rawLine: string,
): { done: boolean; text: string; error?: boolean } | null {
  const trimmed = rawLine.trim();
  if (!trimmed || !trimmed.startsWith("data:")) {
    return null;
  }

  const dataStr = trimmed.slice(5).trim();
  if (dataStr === "[DONE]") {
    return { done: true, text: "" };
  }

  try {
    const parsed = JSON.parse(dataStr) as OpenAiChatCompletionChunk;
    if (isHermesErrorPayload(parsed)) {
      return { done: true, text: "", error: true };
    }
    const choice = parsed.choices?.[0];
    const deltaText =
      typeof choice?.delta?.content === "string"
        ? choice.delta.content
        : typeof choice?.message?.content === "string"
          ? choice.message.content
          : "";
    return { done: false, text: deltaText };
  } catch {
    return null;
  }
}

export function extractDeltaTextFromSseLine(
  rawLine: string,
): { done: boolean; text: string } | null {
  const result = extractSseEventFromLine(rawLine);
  if (!result) return null;
  return { done: result.done, text: result.text };
}

