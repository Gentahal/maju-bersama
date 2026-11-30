import { NextRequest } from "next/server";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { POST } from "@/app/api/tts/route";
import {
  clampPublicEmotion,
  isPublicVoicePhrase,
  LANDING_GREETING,
  ONBOARDING_CAPTION_GUEST,
} from "@/lib/audio/public-phrases";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { resetConnectedStoreForTests } from "@/lib/db/connected-store";

function ttsRequest(text: string, headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ text, emotion: "welcome" }),
  });
}

beforeAll(() => {
  // Tanpa mesin suara yang aktif: jawaban 202 berarti lolos gerbang akses lalu jatuh ke cadangan klien.
  process.env.TTS_ENGINE_ORDER = "elevenlabs";
  delete process.env.ELEVENLABS_API_KEY;
  process.env.DATABASE_URL = "";
  process.env.VERCEL = "1";
});
afterEach(() => resetConnectedStoreForTests());

describe("Frasa suara publik", () => {
  it("mengenali sapaan tetap meski spasinya berbeda, dan menolak teks lain", () => {
    expect(isPublicVoicePhrase(LANDING_GREETING)).toBe(true);
    expect(isPublicVoicePhrase(`  ${ONBOARDING_CAPTION_GUEST.replace(" ", "   ")}  `)).toBe(true);
    expect(isPublicVoicePhrase("Teks bebas buatan orang asing")).toBe(false);
    expect(isPublicVoicePhrase(`${LANDING_GREETING} Tambahan.`)).toBe(false);
  });

  it("emosi untuk pengunjung dibatasi agar cache tidak membengkak", () => {
    expect(clampPublicEmotion("safe")).toBe("safe");
    expect(clampPublicEmotion("crisis")).toBe("welcome");
    expect(clampPublicEmotion(undefined)).toBe("welcome");
  });
});

describe("/api/tts untuk pengunjung", () => {
  it("menolak teks bebas tanpa login (401), tetapi menerima sapaan landing", async () => {
    const blocked = await POST(ttsRequest("Tolong bacakan teks bebas ini", { "x-forwarded-for": "10.0.0.1" }));
    expect(blocked.status).toBe(401);

    const allowed = await POST(ttsRequest(LANDING_GREETING, { "x-forwarded-for": "10.0.0.2" }));
    expect(allowed.status).toBe(202); // lolos gerbang; tanpa mesin aktif -> cadangan klien
  });

  it("pengguna yang sudah masuk, apa pun perannya, boleh memutar teks bebas", async () => {
    resetConnectedStoreForTests();
    const cookie = `${SESSION_COOKIE_NAME}=${createSessionToken("usr-demo-student", "STUDENT")}`;
    const res = await POST(ttsRequest("Teks bebas dari pengguna yang sudah masuk.", { cookie, "x-forwarded-for": "10.0.0.3" }));
    expect(res.status).toBe(202);
  });
});
