import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { consumeAmount, getSharedFlagUntil, setSharedFlag } from "@/lib/safety/shared-rate-limit";

/**
 * Pendukung suara Lira yang stabil & hemat biaya:
 * - cache audio permanen di disk (kalimat yang sama tidak pernah dibuat ulang),
 * - pemutus sirkuit (mesin yang kuotanya habis dilewati, tidak membuang 1 detik per permintaan),
 * - anggaran karakter bulanan sendiri agar tidak pernah melewati kuota gratis,
 * - mesin suara neural gratis resmi: Azure Speech (F0) dan Google Cloud TTS.
 */

export type NeuralEngine = "elevenlabs" | "azure" | "google" | "openai";
export type VoiceEngine = NeuralEngine | "system";

export interface SpeechTuning {
  /** 0.7–1.2, 1 = normal */
  speed: number;
}

const NEURAL_ENGINES: ReadonlySet<string> = new Set([
  "elevenlabs",
  "azure",
  "google",
  "openai",
]);

export function isNeuralEngine(engine: string): engine is NeuralEngine {
  return NEURAL_ENGINES.has(engine);
}

/**
 * Urutan mesin dari env TTS_ENGINE_ORDER.
 * Bawaan: ElevenLabs dulu (paling ekspresif; kreditnya reset tiap bulan), lalu Azure saat kreditnya habis.
 */
export function getEngineOrder(): VoiceEngine[] {
  const raw =
    process.env.TTS_ENGINE_ORDER?.trim() ||
    "elevenlabs,azure,google,openai,system";
  const valid = new Set(["azure", "google", "elevenlabs", "openai", "system"]);
  const order = raw
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter((x): x is VoiceEngine => valid.has(x));
  return order.length ? order : ["elevenlabs", "azure", "google", "openai", "system"];
}

/* ------------------------------------------------------------------ */
/* Penyimpanan (disk lokal; di Vercel memakai direktori sementara)     */
/* ------------------------------------------------------------------ */
function storageDir(): string {
  const base = process.env.VERCEL
    ? path.join(os.tmpdir(), "lira")
    : path.join(process.cwd(), ".data");
  const dir = path.join(base, "tts-cache");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function usageFile(): string {
  return path.join(storageDir(), "usage.json");
}

/* ------------------------------------------------------------------ */
/* Cache audio permanen                                                */
/* ------------------------------------------------------------------ */
export function cacheKeyFor(emotion: string, text: string): string {
  const voiceSignature = [
    process.env.AZURE_SPEECH_VOICE,
    process.env.GOOGLE_TTS_VOICE,
    process.env.ELEVENLABS_VOICE_ID,
  ].join("|");
  return createHash("sha256")
    .update(`${emotion}::${text}::${voiceSignature}`)
    .digest("hex")
    .slice(0, 40);
}

export interface DiskCachedAudio {
  buffer: Buffer;
  engine: NeuralEngine;
}

export function readDiskCache(key: string): DiskCachedAudio | null {
  try {
    const dir = storageDir();
    for (const engine of NEURAL_ENGINES) {
      const file = path.join(dir, `${key}.${engine}.mp3`);
      if (fs.existsSync(file)) {
        return { buffer: fs.readFileSync(file), engine: engine as NeuralEngine };
      }
    }
  } catch {
    /* cache bersifat opsional */
  }
  return null;
}

export function writeDiskCache(
  key: string,
  engine: string,
  buffer: Buffer,
): void {
  if (!isNeuralEngine(engine)) return; // suara cadangan datar tidak disimpan permanen
  try {
    fs.writeFileSync(path.join(storageDir(), `${key}.${engine}.mp3`), buffer);
  } catch {
    /* cache bersifat opsional */
  }
}

/* ------------------------------------------------------------------ */
/* Pemutus sirkuit                                                     */
/* ------------------------------------------------------------------ */
declare global {
  var __liraTtsBlocked: Map<string, number> | undefined;
}

function blocked(): Map<string, number> {
  if (!globalThis.__liraTtsBlocked) globalThis.__liraTtsBlocked = new Map();
  return globalThis.__liraTtsBlocked;
}

export function isEngineBlocked(engine: string): boolean {
  const until = blocked().get(engine);
  if (!until) return false;
  if (Date.now() >= until) {
    blocked().delete(engine);
    return false;
  }
  return true;
}

export function blockEngine(engine: string, ms: number, reason: string): void {
  blocked().set(engine, Date.now() + ms);
  console.warn(
    `[tts] ${engine} dilewati ${Math.round(ms / 60000)} menit: ${reason}`,
  );
}

/** Seperti isEngineBlocked, tetapi juga memeriksa penanda bersama antar instance (Vercel). */
export async function isEngineBlockedShared(engine: string): Promise<boolean> {
  if (isEngineBlocked(engine)) return true;
  const until = await getSharedFlagUntil(`tts-block:${engine}`);
  if (until) {
    blocked().set(engine, until); // ingat di instance ini sampai penanda berakhir
    return true;
  }
  return false;
}

/** Seperti blockEngine, tetapi dibagikan ke semua instance. */
export async function blockEngineShared(engine: string, ms: number, reason: string): Promise<void> {
  blockEngine(engine, ms, reason);
  await setSharedFlag(`tts-block:${engine}`, Date.now() + ms);
}

export function logEngineFailure(
  engine: string,
  status: number | string,
  detail: string,
): void {
  console.warn(`[tts] ${engine} gagal (${status}): ${detail.slice(0, 160)}`);
}

/* ------------------------------------------------------------------ */
/* Anggaran karakter bulanan (agar tidak pernah kena biaya)            */
/* ------------------------------------------------------------------ */
interface UsageState {
  month: string;
  chars: Record<string, number>;
}

function readUsage(): UsageState {
  const month = new Date().toISOString().slice(0, 7);
  try {
    const parsed = JSON.parse(fs.readFileSync(usageFile(), "utf8")) as UsageState;
    if (parsed.month === month && parsed.chars) return parsed;
  } catch {
    /* mulai baru */
  }
  return { month, chars: {} };
}

/** Mengambil jatah karakter; false bila anggaran bulan ini habis. */
export function reserveChars(
  engine: string,
  count: number,
  monthlyLimit: number,
): boolean {
  const usage = readUsage();
  const used = usage.chars[engine] ?? 0;
  if (used + count > monthlyLimit) return false;
  usage.chars[engine] = used + count;
  try {
    fs.writeFileSync(usageFile(), JSON.stringify(usage));
  } catch {
    /* pencatatan opsional */
  }
  return true;
}

/** Anggaran karakter bulanan yang dibagi antar instance (menggantikan berkas usage.json per instance di Vercel). */
export async function reserveCharsShared(
  engine: string,
  count: number,
  monthlyLimit: number,
): Promise<boolean> {
  const month = new Date().toISOString().slice(0, 7);
  return consumeAmount(`tts-chars:${engine}:${month}`, count, monthlyLimit, 35 * 24 * 60 * 60_000);
}

export function limitFromEnv(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/* ------------------------------------------------------------------ */
/* Azure Speech (F0: 500 ribu karakter neural gratis per bulan)        */
/* ------------------------------------------------------------------ */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function synthesizeWithAzure(
  text: string,
  tuning: SpeechTuning,
): Promise<Buffer | null> {
  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const region = process.env.AZURE_SPEECH_REGION?.trim();
  if (!key || !region || (await isEngineBlockedShared("azure"))) return null;

  const limit = limitFromEnv("AZURE_TTS_MONTHLY_CHAR_LIMIT", 450_000);
  if (!(await reserveCharsShared("azure", text.length, limit))) {
    logEngineFailure("azure", "anggaran", "jatah karakter bulan ini habis");
    return null;
  }

  const voice = process.env.AZURE_SPEECH_VOICE?.trim() || "id-ID-GadisNeural";
  const ratePct = Math.round((tuning.speed - 1) * 100);
  const rate = `${ratePct >= 0 ? "+" : ""}${ratePct}%`;
  const ssml =
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="id-ID">` +
    `<voice name="${escapeXml(voice)}"><prosody rate="${rate}">${escapeXml(text)}</prosody></voice></speak>`;

  try {
    const res = await fetch(
      `https://${encodeURIComponent(region)}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
          "User-Agent": "lira-app",
        },
        body: ssml,
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!res.ok) {
      logEngineFailure("azure", res.status, await res.text().catch(() => ""));
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        await blockEngineShared("azure", 30 * 60_000, `HTTP ${res.status}`);
      }
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 1000 ? buf : null;
  } catch (error) {
    logEngineFailure("azure", "jaringan", String(error));
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Google Cloud TTS (WaveNet/Standard: 4 juta karakter gratis/bulan)   */
/* ------------------------------------------------------------------ */
export async function synthesizeWithGoogleTts(
  text: string,
  tuning: SpeechTuning,
): Promise<Buffer | null> {
  const key = process.env.GOOGLE_TTS_API_KEY?.trim();
  if (!key || (await isEngineBlockedShared("google"))) return null;

  const limit = limitFromEnv("GOOGLE_TTS_MONTHLY_CHAR_LIMIT", 3_500_000);
  if (!(await reserveCharsShared("google", text.length, limit))) {
    logEngineFailure("google", "anggaran", "jatah karakter bulan ini habis");
    return null;
  }

  const voice = process.env.GOOGLE_TTS_VOICE?.trim() || "id-ID-Wavenet-A";
  try {
    const res = await fetch(
      "https://texttospeech.googleapis.com/v1/text:synthesize",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          input: { text },
          voice: { languageCode: "id-ID", name: voice },
          audioConfig: {
            audioEncoding: "MP3",
            speakingRate: Math.min(1.2, Math.max(0.7, tuning.speed)),
            pitch: tuning.speed < 0.97 ? -1 : 0,
          },
        }),
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!res.ok) {
      logEngineFailure("google", res.status, await res.text().catch(() => ""));
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        await blockEngineShared("google", 30 * 60_000, `HTTP ${res.status}`);
      }
      return null;
    }
    const data = (await res.json()) as { audioContent?: string };
    if (!data.audioContent) return null;
    const buf = Buffer.from(data.audioContent, "base64");
    return buf.length > 1000 ? buf : null;
  } catch (error) {
    logEngineFailure("google", "jaringan", String(error));
    return null;
  }
}
