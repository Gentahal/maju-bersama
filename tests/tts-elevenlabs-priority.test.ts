import { NextRequest } from "next/server";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/tts/route";
import { blockMsUntilReset, classifyElevenLabsFailure } from "@/lib/audio/elevenlabs-quota";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { resetConnectedStoreForTests } from "@/lib/db/connected-store";
import {
  consumeAmount,
  getSharedFlagUntil,
  setSharedFlag,
} from "@/lib/safety/shared-rate-limit";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("Klasifikasi galat ElevenLabs", () => {
  it("kredit habis (401 quota_exceeded atau 402) -> pindah sampai reset, bukan sekadar 6 jam", () => {
    const f1 = classifyElevenLabsFailure(401, JSON.stringify({ detail: { status: "quota_exceeded" } }));
    expect(f1.kind).toBe("quota");
    expect(classifyElevenLabsFailure(402, "").kind).toBe("quota");
    expect(classifyElevenLabsFailure(400, "This request exceeds your quota limit").kind).toBe("quota");
  });

  it("kunci ditolak -> blokir 1 jam; sibuk 429 -> hanya 2 menit; galat lain -> tidak diblokir", () => {
    expect(classifyElevenLabsFailure(401, "invalid_api_key")).toEqual({ kind: "auth", blockMs: HOUR });
    expect(classifyElevenLabsFailure(429, "too_many_concurrent_requests")).toEqual({ kind: "busy", blockMs: 2 * MINUTE });
    expect(classifyElevenLabsFailure(500, "")).toEqual({ kind: "other", blockMs: 0 });
  });

  it("lama blokir mengikuti tanggal reset dan dibatasi wajar", () => {
    const now = 1_000_000_000_000;
    const in10Days = Math.floor((now + 10 * DAY) / 1000);
    expect(blockMsUntilReset(in10Days, DAY, now)).toBeGreaterThan(9.9 * DAY);
    expect(blockMsUntilReset(null, DAY, now)).toBe(DAY);
    expect(blockMsUntilReset(Math.floor((now - 5000) / 1000), DAY, now)).toBe(DAY);
    expect(blockMsUntilReset(Math.floor((now + 99 * DAY) / 1000), DAY, now)).toBe(32 * DAY);
    expect(blockMsUntilReset(Math.floor((now + 1000) / 1000), DAY, now)).toBe(5 * MINUTE);
  });
});

describe("Penanda dan anggaran bersama (jalur memori)", () => {
  it("penanda menyala sampai waktunya lalu padam", async () => {
    const key = `uji-flag-${Date.now()}`;
    expect(await getSharedFlagUntil(key)).toBeNull();
    await setSharedFlag(key, Date.now() + 60_000);
    expect(await getSharedFlagUntil(key)).not.toBeNull();
    await setSharedFlag(key, Date.now() - 1000);
    expect(await getSharedFlagUntil(key)).toBeNull();
  });

  it("anggaran bersama menolak setelah melewati batas", async () => {
    const key = `uji-budget-${Date.now()}`;
    expect(await consumeAmount(key, 600, 1000, DAY)).toBe(true);
    expect(await consumeAmount(key, 300, 1000, DAY)).toBe(true);
    expect(await consumeAmount(key, 200, 1000, DAY)).toBe(false);
  });
});

const audio = () => new Uint8Array(4096).fill(9);

function ttsRequest(text: string, cookie: string, ip: string) {
  return new NextRequest("http://localhost/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie, "x-forwarded-for": ip },
    body: JSON.stringify({ text, emotion: "listening" }),
  });
}

describe("/api/tts: ElevenLabs dulu, Azure saat kredit habis", () => {
  const saved = { ...process.env };
  let cookie = "";
  const urls: string[] = [];

  beforeAll(() => {
    process.env.DATABASE_URL = "";
    process.env.VERCEL = "1";
  });
  beforeEach(() => {
    resetConnectedStoreForTests();
    cookie = `${SESSION_COOKIE_NAME}=${createSessionToken("usr-demo-student", "STUDENT")}`;
    process.env.TTS_ENGINE_ORDER = "elevenlabs,azure,system";
    process.env.ELEVENLABS_API_KEY = "el-key";
    process.env.ELEVENLABS_VOICE_ID = "voice-1";
    process.env.AZURE_SPEECH_KEY = "az-key";
    process.env.AZURE_SPEECH_REGION = "southeastasia";
    delete process.env.ELEVENLABS_MONTHLY_CHAR_LIMIT;
    urls.length = 0;
    globalThis.__liraTtsBlocked = undefined;
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    process.env = { ...saved };
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("memakai ElevenLabs bila kreditnya masih ada", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        urls.push(String(url));
        return new Response(audio(), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
      }),
    );
    const res = await POST(ttsRequest(`Halo ElevenLabs masih punya kredit ${Date.now()}`, cookie, "7.7.7.1"));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-lira-voice-engine")).toBe("elevenlabs");
    expect(urls.every((u) => u.includes("elevenlabs.io"))).toBe(true);
  });

  it("kredit habis -> pindah ke Azure dan permintaan berikutnya tidak lagi menembak ElevenLabs", async () => {
    const resetUnix = Math.floor((Date.now() + 10 * DAY) / 1000);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const u = String(url);
        urls.push(u);
        if (u.includes("elevenlabs.io/v1/text-to-speech")) {
          return new Response(JSON.stringify({ detail: { status: "quota_exceeded", message: "exceeds your quota" } }), { status: 401 });
        }
        if (u.includes("elevenlabs.io/v1/user/subscription")) {
          return new Response(JSON.stringify({ next_character_count_reset_unix: resetUnix }), { status: 200 });
        }
        return new Response(audio(), { status: 200, headers: { "Content-Type": "audio/mpeg" } }); // Azure
      }),
    );

    const first = await POST(ttsRequest(`Kredit habis pertama ${Date.now()}`, cookie, "7.7.7.2"));
    expect(first.status).toBe(200);
    expect(first.headers.get("x-lira-voice-engine")).toBe("azure");
    expect(urls.filter((u) => u.includes("elevenlabs.io/v1/text-to-speech"))).toHaveLength(1);
    expect(urls.some((u) => u.includes("elevenlabs.io/v1/user/subscription"))).toBe(true);

    urls.length = 0;
    const second = await POST(ttsRequest(`Kredit habis kedua ${Date.now()}`, cookie, "7.7.7.3"));
    expect(second.headers.get("x-lira-voice-engine")).toBe("azure");
    expect(urls.some((u) => u.includes("elevenlabs.io/v1/text-to-speech"))).toBe(false); // sudah dilewati

    const until = await getSharedFlagUntil("tts-block:elevenlabs");
    expect(until).not.toBeNull();
    expect(until! - Date.now()).toBeGreaterThan(9 * DAY); // diblokir sampai tanggal reset, bukan 6 jam
  });
});
