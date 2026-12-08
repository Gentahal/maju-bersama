import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  blockEngine,
  cacheKeyFor,
  getEngineOrder,
  isEngineBlocked,
  isNeuralEngine,
  readDiskCache,
  reserveChars,
  writeDiskCache,
} from "@/lib/audio/tts-engines";

describe("Suara Lira yang stabil & gratis", () => {
  const saved = { ...process.env };
  beforeEach(() => {
    process.env.VERCEL = "1"; // pakai direktori sementara, bukan .data proyek
    globalThis.__liraTtsBlocked = undefined;
  });
  afterEach(() => {
    process.env = { ...saved };
  });

  it("urutan mesin default mendahulukan ElevenLabs, lalu Azure, dan mengabaikan nama tidak dikenal", () => {
    delete process.env.TTS_ENGINE_ORDER;
    expect(getEngineOrder()).toEqual(["elevenlabs", "azure", "google", "openai", "system"]);
    process.env.TTS_ENGINE_ORDER = "azure, elevenlabs ,ngawur";
    expect(getEngineOrder()).toEqual(["azure", "elevenlabs"]);
    process.env.TTS_ENGINE_ORDER = "ngawur";
    expect(getEngineOrder()[0]).toBe("elevenlabs");
  });

  it("anggaran karakter bulanan menolak pemakaian melewati batas gratis", () => {
    const engine = `uji-${Date.now()}`;
    expect(reserveChars(engine, 600, 1000)).toBe(true);
    expect(reserveChars(engine, 300, 1000)).toBe(true);
    expect(reserveChars(engine, 200, 1000)).toBe(false);
  });

  it("pemutus sirkuit melewati mesin yang kuotanya habis lalu pulih", () => {
    expect(isEngineBlocked("elevenlabs")).toBe(false);
    blockEngine("elevenlabs", 60_000, "uji");
    expect(isEngineBlocked("elevenlabs")).toBe(true);
    blockEngine("elevenlabs", -1, "uji kedaluwarsa");
    expect(isEngineBlocked("elevenlabs")).toBe(false);
  });

  it("cache disk menyimpan suara neural, tetapi tidak suara sistem yang datar", () => {
    const key = cacheKeyFor("welcome", `halo-${Date.now()}`);
    const audio = Buffer.alloc(2048, 7);
    writeDiskCache(key, "system", audio);
    expect(readDiskCache(key)).toBeNull();
    writeDiskCache(key, "azure", audio);
    const hit = readDiskCache(key);
    expect(hit?.engine).toBe("azure");
    expect(hit?.buffer.length).toBe(2048);
    expect(isNeuralEngine("system")).toBe(false);
  });

  it("kunci cache berubah bila suara diganti", () => {
    process.env.AZURE_SPEECH_VOICE = "id-ID-GadisNeural";
    const a = cacheKeyFor("welcome", "halo");
    process.env.AZURE_SPEECH_VOICE = "id-ID-ArdiNeural";
    expect(cacheKeyFor("welcome", "halo")).not.toBe(a);
  });
});
