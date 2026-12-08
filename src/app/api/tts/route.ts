import { execFile } from "node:child_process";
import { getSessionUserFromRequest } from "@/lib/auth/session";
import { clientIp, consumeRateLimit, LIMITS } from "@/lib/safety/shared-rate-limit";
import { clampPublicEmotion, isPublicVoicePhrase } from "@/lib/audio/public-phrases";
import { blockMsUntilReset, classifyElevenLabsFailure } from "@/lib/audio/elevenlabs-quota";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prepareTextForSpeech } from "@/lib/audio/speech-text";
import {
  blockEngineShared,
  cacheKeyFor,
  getEngineOrder,
  isEngineBlockedShared,
  limitFromEnv,
  logEngineFailure,
  reserveCharsShared,
  readDiskCache,
  synthesizeWithAzure,
  synthesizeWithGoogleTts,
  writeDiskCache,
  type VoiceEngine,
} from "@/lib/audio/tts-engines";

const execFileAsync = promisify(execFile);

export const maxDuration = 30;

const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(1200),
  emotion: z.string().max(40).optional(),
});

type LiraVoiceEngine = VoiceEngine;

interface CachedAudio {
  buffer: Buffer;
  mimeType: string;
  engine: LiraVoiceEngine;
}

// Cache in-memory untuk frasa populer Lira agar pemutaran instan
const audioMemoryCache = new Map<string, CachedAudio>();

/**
 * Gaya suara Lira: dasarnya selalu ceria & hangat.
 * Untuk emosi berat (sedih, lelah, krisis) Lira tetap hangat tetapi lebih lembut,
 * agar tidak terdengar meremehkan perasaan pengguna.
 */
interface LiraVoiceStyle {
  /** Kecepatan bicara macOS (kata/menit) */
  rate: number;
  /** Rentang naik-turun nada (pitch modulation) macOS */
  pitchRange: number;
  /** Seberapa ekspresif (ElevenLabs style 0..1) */
  expressiveness: number;
  /** Stabilitas suara ElevenLabs (rendah = lebih ekspresif) */
  stability: number;
  /** Arahan gaya bicara untuk model TTS berbasis instruksi */
  instruction: string;
  /** Kecepatan bicara ElevenLabs (0.7–1.2) */
  speed: number;
}

const NATURAL_BASE_INSTRUCTION =
  "Kamu adalah Lira, perempuan Indonesia berusia sekitar 23 tahun yang hangat dan santai. Bicara seperti sedang mengirim voice note ke teman: bahasa Indonesia sehari-hari anak muda, tempo santai dan wajar (tidak terburu-buru), intonasi alami seperti orang ngobrol, sesekali jeda kecil untuk berpikir, dan nada sedikit naik di akhir pertanyaan. Jangan terdengar seperti penyiar, pembaca berita, atau asisten virtual. Jangan berlebihan ceria.";

function getLiraVoiceStyle(emotion?: string): LiraVoiceStyle {
  switch (emotion) {
    case "welcome":
    case "hopeful":
    case "proud":
    case "grateful":
    case "curious":
      return {
        rate: 188,
        pitchRange: 0,
        expressiveness: 0.35,
        stability: 0.42,
        speed: 1.0,
        instruction: `${NATURAL_BASE_INSTRUCTION} Suasananya ringan dan ramah, ada senyum di suara.`,
      };
    case "sad":
    case "lonely":
    case "tired":
    case "sorry":
    case "overwhelmed":
    case "anxious":
      return {
        rate: 168,
        pitchRange: 0,
        expressiveness: 0.2,
        stability: 0.52,
        speed: 0.94,
        instruction: `${NATURAL_BASE_INSTRUCTION} Pengguna sedang merasa berat: bicara lebih pelan, lembut, dan menenangkan, seperti duduk di sebelahnya. Tidak ceria.`,
      };
    case "serious":
      return {
        rate: 170,
        pitchRange: 0,
        expressiveness: 0.1,
        stability: 0.62,
        speed: 0.95,
        instruction:
          "Kamu adalah Lira. Bicara dalam bahasa Indonesia dengan tenang, jelas, pelan, dan penuh kepedulian, seperti orang terdekat yang serius peduli. Ini situasi penting: tidak ceria, tidak bercanda.",
      };
    case "grounded":
    case "relieved":
    case "safe":
      return {
        rate: 172,
        pitchRange: 0,
        expressiveness: 0.25,
        stability: 0.5,
        speed: 0.96,
        instruction: `${NATURAL_BASE_INSTRUCTION} Suasananya tenang dan lega.`,
      };
    default:
      return {
        rate: 182,
        pitchRange: 0,
        expressiveness: 0.3,
        stability: 0.45,
        speed: 1.0,
        instruction: NATURAL_BASE_INSTRUCTION,
      };
  }
}

function cleanTextForSpeech(raw: string): string {
  return prepareTextForSpeech(raw);
}

function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?…]+[.!?…]*/g) ?? [text];
  return parts.map((p) => p.trim()).filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* 1. ElevenLabs (neural, sangat ekspresif) — opsional via env         */
/* ------------------------------------------------------------------ */
/** ElevenLabs diberi waktu lebih pendek dari batas tunggu klien (15 dtk) agar Azure sempat menolong. */
const ELEVENLABS_TIMEOUT_MS = 8_000;

function elevenLabsConfigured(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY?.trim() && process.env.ELEVENLABS_VOICE_ID?.trim());
}

/** Tanggal reset kredit dari akun ElevenLabs (butuh izin user_read pada kunci); null bila tidak terbaca. */
async function fetchElevenLabsResetUnix(apiKey: string): Promise<number | null> {
  try {
    const res = await fetch("https://api.elevenlabs.io/v1/user/subscription", {
      headers: { "xi-api-key": apiKey },
      signal: AbortSignal.timeout(4_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { next_character_count_reset_unix?: number };
    return typeof data.next_character_count_reset_unix === "number"
      ? data.next_character_count_reset_unix
      : null;
  } catch {
    return null;
  }
}

async function synthesizeWithElevenLabs(
  text: string,
  style: LiraVoiceStyle,
): Promise<Buffer | null> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim();
  if (!apiKey || !voiceId || (await isEngineBlockedShared("elevenlabs"))) return null;

  // Anggaran sendiri bersifat opsional (ELEVENLABS_MONTHLY_CHAR_LIMIT); tanpa itu, galat kuota dari
  // ElevenLabs sendiri yang menjadi penentu kapan pindah ke Azure.
  const ownLimit = limitFromEnv("ELEVENLABS_MONTHLY_CHAR_LIMIT", 0);
  if (ownLimit > 0 && !(await reserveCharsShared("elevenlabs", text.length, ownLimit))) {
    await blockEngineShared("elevenlabs", 24 * 60 * 60_000, "anggaran karakter sendiri habis");
    return null;
  }

  const model =
    process.env.ELEVENLABS_MODEL?.trim() || "eleven_turbo_v2_5";
  // Paksa pelafalan bahasa Indonesia. multilingual_v2 tidak menerima language_code
  // (bahasanya ditebak dari teks, sering terdengar beraksen Inggris), jadi hanya dikirim
  // untuk model yang mendukung: turbo/flash v2.5 dan v3.
  const languageCode = process.env.ELEVENLABS_LANGUAGE?.trim() || "id";
  const supportsLanguageCode = /(_v2_5|_v3)$/.test(model) || model === "eleven_v3";

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
          "xi-api-key": apiKey,
        },
        body: JSON.stringify({
          text,
          model_id: model,
          ...(supportsLanguageCode && languageCode
            ? { language_code: languageCode }
            : {}),
          voice_settings: {
            stability: style.stability,
            similarity_boost: 0.8,
            style: style.expressiveness,
            use_speaker_boost: true,
            speed: style.speed,
          },
        }),
        signal: AbortSignal.timeout(ELEVENLABS_TIMEOUT_MS),
      },
    );
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      logEngineFailure("elevenlabs", res.status, detail);
      const failure = classifyElevenLabsFailure(res.status, detail);
      if (failure.kind === "quota") {
        // Kredit habis: lewati ElevenLabs sampai tanggal reset bulanan, lalu otomatis kembali.
        const resetUnix = await fetchElevenLabsResetUnix(apiKey);
        await blockEngineShared(
          "elevenlabs",
          blockMsUntilReset(resetUnix, failure.blockMs),
          "kredit habis",
        );
      } else if (failure.blockMs > 0) {
        await blockEngineShared("elevenlabs", failure.blockMs, `HTTP ${res.status} (${failure.kind})`);
      }
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 1000 ? buf : null;
  } catch (error) {
    logEngineFailure("elevenlabs", "jaringan", String(error));
    return null;
  }
}

/**
 * Frasa yang dulu dibuat Azure (saat kredit ElevenLabs habis) dibuat ulang dengan ElevenLabs begitu
 * kreditnya pulih dan ElevenLabs berada di urutan teratas, supaya suara Lira kembali konsisten.
 * Setiap frasa hanya "naik kelas" sekali, karena hasilnya lalu tersimpan sebagai audio ElevenLabs.
 */
async function shouldUpgradeCached(cachedEngine: LiraVoiceEngine): Promise<boolean> {
  const top = getEngineOrder()[0];
  if (top !== "elevenlabs" || cachedEngine === "elevenlabs") return false;
  if (!elevenLabsConfigured()) return false;
  return !(await isEngineBlockedShared("elevenlabs"));
}

const loggedTtsFailures = new Set<string>();

/**
 * Mencatat alasan kegagalan TTS neural sekali per jenis error di terminal server,
 * agar tidak "diam-diam" jatuh ke suara sistem. Kunci API tidak pernah dicetak.
 */
async function logTtsFailure(engine: string, res: Response): Promise<void> {
  let detail = "";
  try {
    const body = (await res.json()) as {
      detail?: { code?: string; message?: string } | string;
      error?: { message?: string };
    };
    detail =
      typeof body.detail === "string"
        ? body.detail
        : body.detail?.message || body.error?.message || "";
    if (typeof body.detail === "object" && body.detail?.code) {
      detail = `${body.detail.code}: ${detail}`;
    }
  } catch {
    // respons bukan JSON
  }
  detail = detail.trim().replace(/\.+$/, "");
  const key = `${engine}:${res.status}:${detail}`;
  if (loggedTtsFailures.has(key)) return;
  loggedTtsFailures.add(key);
  console.warn(
    `[tts] ${engine} gagal (HTTP ${res.status})${detail ? ` — ${detail}` : ""}. Memakai mesin suara cadangan.`,
  );
}

/* ------------------------------------------------------------------ */
/* 2. TTS OpenAI-compatible (mis. gpt-4o-mini-tts + instruksi gaya)    */
/* ------------------------------------------------------------------ */
async function synthesizeWithOpenAiCompatible(
  text: string,
  style: LiraVoiceStyle,
): Promise<Buffer | null> {
  const apiKey = process.env.TTS_API_KEY?.trim();
  if (!apiKey) return null;

  const baseUrl = (
    process.env.TTS_BASE_URL?.trim() || "https://api.openai.com/v1"
  ).replace(/\/+$/, "");
  const model = process.env.TTS_MODEL?.trim() || "gpt-4o-mini-tts";
  const voice = process.env.TTS_VOICE?.trim() || "coral";

  try {
    const res = await fetch(`${baseUrl}/audio/speech`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        voice,
        input: text,
        instructions: style.instruction,
        response_format: "mp3",
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      await logTtsFailure("TTS OpenAI-compatible", res);
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 1000 ? buf : null;
  } catch (error) {
    console.warn("[tts] TTS OpenAI-compatible tidak dapat dihubungi:", (error as Error).message);
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* 3. Fallback lokal macOS "Damayanti" dengan skrip intonasi ekspresif */
/* ------------------------------------------------------------------ */

/**
 * Menyusun skrip bicara dengan perintah prosodi tersemat macOS
 * ([[rate]], [[pbas]], [[pmod]], [[slnc]]) per kalimat, sehingga nada
 * naik-turun, ada jeda alami, dan kalimat seru/tanya terdengar hidup.
 */
function buildExpressiveSayScript(text: string, style: LiraVoiceStyle): string {
  // Prosodi dibuat halus: tempo stabil, jeda alami di koma & titik, tanpa zig-zag nada per kalimat
  // (pola zig-zag justru membuat suara terdengar seperti robot bernyanyi).
  const sentences = splitSentences(text);
  return sentences
    .map((sentence) => {
      const isQuestion = /\?$/.test(sentence);
      const body = sentence.replace(/,\s*/g, ", [[slnc 110]] ");
      const pause = isQuestion ? 320 : 260;
      return `[[rate ${style.rate}]] ${body} [[slnc ${pause}]]`;
    })
    .join(" ");
}

let cachedMacVoice: string | null | undefined;

/** Memilih suara Indonesia terbaik yang terpasang (Premium/Enhanced lebih natural dari standar). */
async function pickBestMacIndonesianVoice(): Promise<string | null> {
  if (cachedMacVoice !== undefined) return cachedMacVoice;
  try {
    const { stdout } = await execFileAsync("/usr/bin/say", ["-v", "?"], { timeout: 5000 });
    const names = stdout
      .split("\n")
      .filter((line) => /\bid_ID\b/.test(line))
      .map((line) => line.split(/\s{2,}/)[0].trim())
      .filter(Boolean);
    const rank = (n: string) => (/premium/i.test(n) ? 0 : /enhanced|ditingkatkan/i.test(n) ? 1 : 2);
    cachedMacVoice = names.sort((a, b) => rank(a) - rank(b))[0] ?? null;
  } catch {
    cachedMacVoice = null;
  }
  return cachedMacVoice;
}

async function synthesizeWithMacSay(
  text: string,
  style: LiraVoiceStyle,
): Promise<Buffer | null> {
  if (process.platform !== "darwin" || !fs.existsSync("/usr/bin/say")) {
    return null;
  }

  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tmpWav = path.join(os.tmpdir(), `lira-tts-${stamp}.wav`);
  const tmpTxt = path.join(os.tmpdir(), `lira-tts-${stamp}.txt`);

  const voiceName = await pickBestMacIndonesianVoice();
  if (!voiceName) return null;

  try {
    fs.writeFileSync(tmpTxt, buildExpressiveSayScript(text, style), "utf8");
    await execFileAsync(
      "/usr/bin/say",
      [
        "-v",
        voiceName,
        "-r",
        String(style.rate),
        "--data-format=LEI16@24000",
        "-o",
        tmpWav,
        "-f",
        tmpTxt,
      ],
      { timeout: 15000 },
    );

    if (!fs.existsSync(tmpWav)) return null;
    // File WAV kosong hanya berisi header (~4KB); pastikan ada sampel audio nyata
    if (fs.statSync(tmpWav).size <= 4500) return null;
    return fs.readFileSync(tmpWav);
  } catch {
    return null;
  } finally {
    for (const file of [tmpWav, tmpTxt]) {
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch {
        // Abaikan kegagalan hapus file sementara
      }
    }
  }
}

function audioResponse(audio: CachedAudio): NextResponse {
  return new NextResponse(new Uint8Array(audio.buffer), {
    status: 200,
    headers: {
      "Content-Type": audio.mimeType,
      "Cache-Control": "private, max-age=3600",
      "X-Lira-Voice-Engine": audio.engine,
    },
  });
}

export async function POST(req: NextRequest) {
  // Teks bebas hanya untuk pengguna yang sudah masuk. Pengunjung (beranda/onboarding) hanya boleh
  // memutar frasa sapaan tetap, dengan batas laju per IP, supaya kuota gratis Azure aman.
  // Peran apa pun yang sudah masuk boleh, termasuk psikolog yang lamarannya belum disetujui.
  const sessionUser = await getSessionUserFromRequest(req);
  const isGuest = !sessionUser;
  if (isGuest) {
    const rl = await consumeRateLimit(
      `tts-public:${clientIp(req)}`,
      LIMITS.publicVoice.limit,
      LIMITS.publicVoice.windowMs,
    );
    if (!rl.allowed) {
      return NextResponse.json(
        { errorCode: "RATE_LIMITED", message: "Terlalu banyak permintaan suara. Coba lagi sebentar." },
        { status: 429 },
      );
    }
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format TTS tidak valid." },
      { status: 400 },
    );
  }

  const parsed = TtsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Teks suara tidak valid." },
      { status: 400 },
    );
  }

  const cleanedText = cleanTextForSpeech(parsed.data.text);
  if (!cleanedText) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Teks suara kosong." },
      { status: 400 },
    );
  }

  if (isGuest && !isPublicVoicePhrase(parsed.data.text)) {
    return NextResponse.json(
      { errorCode: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." },
      { status: 401 },
    );
  }

  const emotion = isGuest ? clampPublicEmotion(parsed.data.emotion) : (parsed.data.emotion ?? "listening");
  const cacheKey = `${emotion}::${cleanedText}`;
  const cached = audioMemoryCache.get(cacheKey);
  if (cached && !(await shouldUpgradeCached(cached.engine))) return audioResponse(cached);

  // Cache permanen di disk: kalimat yang pernah dibuat tidak memakai kuota lagi.
  const diskKey = cacheKeyFor(emotion, cleanedText);
  const onDisk = readDiskCache(diskKey);
  if (onDisk && !(await shouldUpgradeCached(onDisk.engine))) {
    const hit: CachedAudio = {
      buffer: onDisk.buffer,
      mimeType: "audio/mpeg",
      engine: onDisk.engine,
    };
    audioMemoryCache.set(cacheKey, hit);
    return audioResponse(hit);
  }

  const style = getLiraVoiceStyle(emotion);

  let result: CachedAudio | null = null;

  // Urutan dari TTS_ENGINE_ORDER (default: Azure -> Google -> ElevenLabs -> OpenAI -> sistem).
  for (const engine of getEngineOrder()) {
    let audio: Buffer | null = null;
    let mimeType = "audio/mpeg";
    if (engine === "azure") {
      audio = await synthesizeWithAzure(cleanedText, style);
    } else if (engine === "google") {
      audio = await synthesizeWithGoogleTts(cleanedText, style);
    } else if (engine === "elevenlabs") {
      audio = await synthesizeWithElevenLabs(cleanedText, style);
    } else if (engine === "openai") {
      audio = await synthesizeWithOpenAiCompatible(cleanedText, style);
    } else {
      audio = await synthesizeWithMacSay(cleanedText, style);
      mimeType = "audio/wav";
    }
    if (audio) {
      result = { buffer: audio, mimeType, engine };
      break;
    }
  }

  if (result) {
    if (audioMemoryCache.size > 40) {
      const firstKey = audioMemoryCache.keys().next().value;
      if (firstKey) audioMemoryCache.delete(firstKey);
    }
    audioMemoryCache.set(cacheKey, result);
    writeDiskCache(diskKey, result.engine, result.buffer);
    return audioResponse(result);
  }

  return NextResponse.json(
    {
      errorCode: "TTS_FALLBACK_CLIENT",
      message: "Menggunakan suara Lira di browser.",
    },
    { status: 202 },
  );
}
