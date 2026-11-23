import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("State 'menyiapkan suara' Lira", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Lingkungan browser minimal: fetch TTS sengaja tidak pernah selesai (mensimulasikan v3 yang lambat)
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: { signal?: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
      ),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("menandai 'menyiapkan' (bukan 'bicara') selama menunggu TTS, lalu reset saat dibatalkan", async () => {
    const { speakAsLira, stopLiraSpeech, getLiraVoiceState } = await import(
      "@/lib/audio/lira-voice"
    );
    void speakAsLira("Hai, aku Lira.", "listening", "msg-1");
    expect(getLiraVoiceState().isPreparingVoice).toBe(true);
    expect(getLiraVoiceState().isSpeaking).toBe(false);
    expect(getLiraVoiceState().speakingMessageId).toBe("msg-1");

    stopLiraSpeech();
    expect(getLiraVoiceState().isPreparingVoice).toBe(false);
    expect(getLiraVoiceState().speakingMessageId).toBeNull();
  });

  it("berhenti menunggu setelah 15 detik dan beralih ke suara cadangan", async () => {
    const { speakAsLira, stopLiraSpeech, getLiraVoiceState } = await import(
      "@/lib/audio/lira-voice"
    );
    void speakAsLira("Hai lagi.", "listening", "msg-2");
    expect(getLiraVoiceState().isPreparingVoice).toBe(true);
    vi.advanceTimersByTime(15000);
    expect(getLiraVoiceState().isPreparingVoice).toBe(false);
    expect(getLiraVoiceState().isSpeaking).toBe(true);
    stopLiraSpeech();
  });
});
