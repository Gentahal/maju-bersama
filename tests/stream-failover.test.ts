import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// hermes.ts memakai "server-only", yang tidak ada di lingkungan tes Node.
vi.mock("server-only", () => ({}));

import { streamGuidedChatReply } from "@/lib/ai/hermes";
import { resetLlmCooldownForTests } from "@/lib/ai/llm-routing";

function sse(...chunks: string[]): Response {
  const body =
    chunks.map((c) => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}\n\n`).join("") +
    "data: [DONE]\n\n";
  return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

const ENV_KEYS = [
  "HERMES_BASE_URL",
  "HERMES_API_KEY",
  "HERMES_MODEL",
  "LLM_FALLBACK_BASE_URL",
  "LLM_FALLBACK_API_KEY",
  "LLM_FALLBACK_MODELS",
  "VERCEL",
] as const;
const saved: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const k of ENV_KEYS) saved[k] = process.env[k];
  process.env.HERMES_BASE_URL = "http://primary.test/v1";
  process.env.HERMES_API_KEY = "k1";
  process.env.HERMES_MODEL = "m1";
  process.env.LLM_FALLBACK_BASE_URL = "http://backup.test/v1";
  process.env.LLM_FALLBACK_API_KEY = "k2";
  process.env.LLM_FALLBACK_MODELS = "m2";
  delete process.env.VERCEL;
  resetLlmCooldownForTests();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function collect(gen: AsyncGenerator<string>): Promise<string> {
  let out = "";
  for await (const part of gen) out += part;
  return out;
}

describe("Failover saat penyedia membalas galat sebagai isi chat", () => {
  it("melewati target yang membalas galat mentah dan memakai target berikutnya", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        calls.push(String(url));
        if (String(url).startsWith("http://primary.test")) {
          return sse(
            "custom rejected this request as malformed, so the model didn't answer. ",
            "Provider said: HTTP 400: API key not valid. Please pass a valid API key.",
          );
        }
        return sse("Capek banget ya. ", "Mau cerita bagian mana yang paling bikin kepikiran?");
      }),
    );

    const reply = await collect(
      await streamGuidedChatReply({
        messages: [{ role: "user", content: "Aku capek sama skripsi" }],
        systemInstruction: "uji",
      }),
    );

    expect(reply).toBe("Capek banget ya. Mau cerita bagian mana yang paling bikin kepikiran?");
    expect(reply).not.toMatch(/Provider said|API key/i);
    expect(calls.some((u) => u.startsWith("http://primary.test"))).toBe(true);
    expect(calls.some((u) => u.startsWith("http://backup.test"))).toBe(true);
  });

  it("balasan normal dari target pertama diteruskan utuh tanpa memanggil cadangan", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        calls.push(String(url));
        return sse("Aku dengerin. ", "Cerita pelan-pelan aja ya.");
      }),
    );
    const reply = await collect(
      await streamGuidedChatReply({
        messages: [{ role: "user", content: "Halo" }],
        systemInstruction: "uji",
      }),
    );
    expect(reply).toBe("Aku dengerin. Cerita pelan-pelan aja ya.");
    expect(calls.every((u) => u.startsWith("http://primary.test"))).toBe(true);
  });
});
