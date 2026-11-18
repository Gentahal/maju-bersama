import { describe, expect, it } from "vitest";
import {
  createThinkTagStripper,
  extractDeltaTextFromSseLine,
  extractJsonFromModelText,
  extractSseEventFromLine,
  isHermesErrorPayload,
  isLocalEndpointUrl,
  parseOpenAiCompletionJson,
  stripThinkBlocks,
} from "@/lib/ai/openai-compat";

describe("Hermes / OpenAI-compatible AI helpers", () => {
  it("strips <think> reasoning blocks across fragmented streaming chunks", () => {
    const stripper = createThinkTagStripper();
    const chunks = [
      "<thi",
      "nk>analisis internal",
      " rahasia</thi",
      "nk>Halo, aku ",
      "mendengarkanmu.",
    ];
    const emitted = chunks.map((c) => stripper.push(c)).join("") + stripper.flush();
    expect(emitted).toBe("Halo, aku mendengarkanmu.");
  });

  it("extracts JSON from fenced markdown and <think> wrapped model outputs", () => {
    const raw = `<think>pertimbangan</think>
\`\`\`json
{"level":"ringan","ringkasan_satu_kalimat":"Lelah karena tugas."}
\`\`\`
Semoga membantu.`;

    expect(extractJsonFromModelText(raw)).toEqual({
      level: "ringan",
      ringkasan_satu_kalimat: "Lelah karena tugas.",
    });
    expect(stripThinkBlocks("<think>a</think>  Hai")).toBe("Hai");
  });

  it("parses OpenAI SSE lines and ignores reasoning_content", () => {
    expect(
      extractDeltaTextFromSseLine(
        'data: {"choices":[{"delta":{"reasoning_content":"rahasia","content":null}}]}',
      ),
    ).toEqual({ done: false, text: "" });

    expect(
      extractDeltaTextFromSseLine(
        'data: {"choices":[{"delta":{"content":"Halo"}}]}',
      ),
    ).toEqual({ done: false, text: "Halo" });

    expect(extractDeltaTextFromSseLine("data: [DONE]")).toEqual({
      done: true,
      text: "",
    });
  });

  it("identifies local vs remote endpoint URLs cleanly", () => {
    expect(isLocalEndpointUrl("http://127.0.0.1:8642/v1")).toBe(true);
    expect(isLocalEndpointUrl("http://localhost:8642/v1")).toBe(true);
    expect(isLocalEndpointUrl("https://hermes.example.com/v1")).toBe(false);
  });

  it("handles trailing SSE terminator and rejects Hermes error payloads", () => {
    const withDone =
      '{"choices":[{"message":{"content":"{\\"ok\\":true}"},"finish_reason":"stop"}]}data: [DONE]\n';
    expect(parseOpenAiCompletionJson(withDone)).toEqual({
      choices: [{ message: { content: '{"ok":true}' }, finish_reason: "stop" }],
    });

    const hermesErrorJson =
      '{"choices":[{"message":{"content":"Provider rejected"},"finish_reason":"error"}],"hermes":{"failed":true}}';
    expect(isHermesErrorPayload(JSON.parse(hermesErrorJson))).toBe(true);
    expect(() => parseOpenAiCompletionJson(hermesErrorJson)).toThrow();

    expect(
      extractSseEventFromLine(
        'data: {"choices":[{"delta":{},"finish_reason":"error"}],"error":{"message":"Upstream error"}}',
      ),
    ).toEqual({ done: true, text: "", error: true });
  });
});

