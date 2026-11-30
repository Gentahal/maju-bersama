import { describe, expect, it } from "vitest";
import { looksLikeProviderError } from "@/lib/ai/reply-guard";

describe("Penjaga balasan galat penyedia", () => {
  it("mengenali galat mentah yang tadinya tampil sebagai ucapan Lira", () => {
    const observed =
      "custom rejected this request as malformed, so the model didn't answer. Start a clean session with /new or switch models with /model; if it keeps happening, run `hermes doctor`. Provider said: HTTP 400: [400]: { \"error\": { \"code\": 400, \"message\": \"API key not valid. Please pass a valid API key.\", \"status\": \"INVALID_ARGUMENT\" } }";
    expect(looksLikeProviderError(observed)).toBe(true);
  });

  it("mengenali pola galat umum lain", () => {
    for (const text of [
      'Error: 429 {"error": {"message": "quota exceeded"}}',
      "Traceback (most recent call last): ...",
      "RESOURCE_EXHAUSTED: please retry later",
      "Request to https://generativelanguage.googleapis.com/v1beta failed",
    ]) {
      expect(looksLikeProviderError(text)).toBe(true);
    }
  });

  it("tidak salah memblokir balasan Lira yang wajar", () => {
    for (const text of [
      "Capek banget ya ngurusin skripsi sambil dosen susah ditemui. Mau cerita bagian mana yang paling bikin kepikiran?",
      "Aku dengerin. Kalau kamu mau, kita coba tarik napas pelan dulu, terus lanjut cerita.",
      "Kamu bilang HTTP kampusmu error terus? Itu pasti nyebelin, apalagi pas deadline.",
      "",
    ]) {
      expect(looksLikeProviderError(text)).toBe(false);
    }
  });
});
