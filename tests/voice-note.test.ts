import { describe, expect, it } from "vitest";
import {
  formatDuration,
  getMicrophoneErrorMessage,
  mergeTranscriptText,
  selectSupportedAudioMimeType,
  toApiChatMessages,
} from "@/lib/audio/voice-note";
import type { SessionChatMessage } from "@/lib/schemas/chat";

describe("Voice Note Helpers", () => {
  it("formats recording duration cleanly in m:ss", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(7)).toBe("0:07");
    expect(formatDuration(75)).toBe("1:15");
    expect(formatDuration(-5)).toBe("0:00");
  });

  it("selects the first supported audio MIME type in preference order", () => {
    expect(
      selectSupportedAudioMimeType((mime) => mime === "audio/mp4"),
    ).toBe("audio/mp4");
    expect(selectSupportedAudioMimeType(() => false)).toBeUndefined();
    expect(selectSupportedAudioMimeType(undefined)).toBeUndefined();
  });

  it("merges existing draft input with final and interim transcripts", () => {
    expect(mergeTranscriptText("", "aku capek banget", "akhir ini")).toBe(
      "aku capek banget akhir ini",
    );
    expect(mergeTranscriptText("Hari ini:", "tugas menumpuk")).toBe(
      "Hari ini: tugas menumpuk",
    );
    expect(mergeTranscriptText("Sudah diketik", "")).toBe("Sudah diketik");
  });

  it("maps browser microphone errors to calm Indonesian messages", () => {
    const denied = Object.assign(new Error("denied"), {
      name: "NotAllowedError",
    });
    const missing = Object.assign(new Error("none"), {
      name: "NotFoundError",
    });
    expect(getMicrophoneErrorMessage(denied)).toContain("Izin mikrofon ditolak");
    expect(getMicrophoneErrorMessage(missing)).toContain("Mikrofon tidak ditemukan");
  });

  it("strips local voiceNote objectUrl attachments before sending history to API routes", () => {
    const sessionMessages: SessionChatMessage[] = [
      {
        id: "user-1",
        role: "user",
        content: "Aku lagi kewalahan tugas kuliah.",
        voiceNote: {
          objectUrl: "blob:http://localhost:3000/test-audio",
          mimeType: "audio/webm",
          durationSec: 12,
        },
      },
      {
        role: "assistant",
        content: "Terima kasih sudah bercerita.",
      },
    ];

    const sanitized = toApiChatMessages(sessionMessages);
    expect(sanitized).toEqual([
      {
        id: "user-1",
        role: "user",
        content: "Aku lagi kewalahan tugas kuliah.",
      },
      {
        role: "assistant",
        content: "Terima kasih sudah bercerita.",
      },
    ]);
    expect("voiceNote" in sanitized[0]).toBe(false);
  });
});

