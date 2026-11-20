import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const execFileAsync = promisify(execFile);

export const maxDuration = 30;

const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(1200),
  emotion: z.string().max(40).optional(),
});

type LiraVoiceEngine = "elevenlabs" | "openai" | "system";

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
}

const CHEERFUL_BASE_INSTRUCTION =
  "Kamu adalah Lira, teman AI perempuan muda yang ceria, hangat, dan ramah. Bicara dalam bahasa Indonesia yang santai dan natural seperti teman dekat, dengan senyum yang terdengar di suara, intonasi naik-turun yang hidup, jeda alami di koma dan titik, dan nada sedikit naik di akhir pertanyaan. Jangan terdengar kaku, datar, atau seperti robot pembaca berita.";

function getLiraVoiceStyle(emotion?: string): LiraVoiceStyle {
  switch (emotion) {
    case "welcome":
    case "hopeful":
    case "proud":
    case "grateful":
    case "curious":
      return {
        rate: 188,
        pitchRange: 62,
        expressiveness: 0.7,
        stability: 0.28,
        instruction: `${CHEERFUL_BASE_INSTRUCTION} Suasananya riang dan bersemangat, penuh energi positif.`,
      };
    case "sad":
    case "lonely":
    case "tired":
    case "sorry":
    case "overwhelmed":
    case "anxious":
      return {
        rate: 168,
        pitchRange: 44,
        expressiveness: 0.45,
        stability: 0.4,
        instruction: `${CHEERFUL_BASE_INSTRUCTION} Pengguna sedang merasa berat, jadi tetap hangat dan menyemangati tetapi lebih lembut, pelan, dan menenangkan. Jangan terlalu riang.`,
      };
    case "serious":
      return {
        rate: 170,
        pitchRange: 34,
        expressiveness: 0.25,
        stability: 0.55,
        instruction:
          "Kamu adalah Lira. Bicara dalam bahasa Indonesia dengan tenang, jelas, hangat, dan penuh kepedulian. Ini situasi penting, jadi jangan bernada ceria atau bercanda.",
      };
    case "grounded":
    case "relieved":
    case "safe":
      return {
        rate: 172,
        pitchRange: 50,
        expressiveness: 0.5,
        stability: 0.38,
        instruction: `${CHEERFUL_BASE_INSTRUCTION} Suasananya tenang, lega, dan menenangkan sambil tetap tersenyum.`,
      };
    default:
      return {
        rate: 180,
        pitchRange: 56,
        expressiveness: 0.6,
        stability: 0.32,
        instruction: CHEERFUL_BASE_INSTRUCTION,
      };
  }
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~`#>\[\]]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?…]+[.!?…]*/g) ?? [text];
  return parts.map((p) => p.trim()).filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* 1. ElevenLabs (neural, sangat ekspresif) — opsional via env         */
/* ------------------------------------------------------------------ */
async function synthesizeWithElevenLabs(
  text: string,
  style: LiraVoiceStyle,
): Promise<Buffer | null> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim();
  if (!apiKey || !voiceId) return null;

  const model =
    process.env.ELEVENLABS_MODEL?.trim() || "eleven_multilingual_v2";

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
          voice_settings: {
            stability: style.stability,
            similarity_boost: 0.75,
            style: style.expressiveness,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(20000),
      },
    );
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 1000 ? buf : null;
  } catch {
    return null;
  }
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
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 1000 ? buf : null;
  } catch {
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
  const sentences = splitSentences(text);
  let currentPitchOffset = 0;
  let currentRange = 0;

  return sentences
    .map((sentence, idx) => {
      const isQuestion = /\?$/.test(sentence);
      const isExclaim = /!$/.test(sentence);

      // Pola melodi: kalimat pertama sedikit tinggi (menyapa), lalu bergelombang
      const targetPitch =
        (isQuestion ? 5 : isExclaim ? 4 : 0) +
        (idx === 0 ? 3 : idx % 2 === 0 ? 1 : -1);
      const targetRange =
        style.pitchRange + (isExclaim ? 14 : isQuestion ? 10 : 0);
      const rate =
        style.rate + (isExclaim ? 10 : 0) + (idx % 3 === 1 ? -8 : 0);

      const pitchDelta = targetPitch - currentPitchOffset;
      const rangeDelta = targetRange - currentRange;
      currentPitchOffset = targetPitch;
      currentRange = targetRange;

      const body = sentence.replace(/,\s*/g, ", [[slnc 140]] ");
      const pause = isQuestion ? 300 : isExclaim ? 240 : 220;

      return [
        `[[rate ${rate}]]`,
        `[[pbas ${pitchDelta >= 0 ? "+" : ""}${pitchDelta}]]`,
        `[[pmod ${rangeDelta >= 0 ? "+" : ""}${rangeDelta}]]`,
        body,
        `[[slnc ${pause}]]`,
      ].join(" ");
    })
    .join(" ");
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

  try {
    fs.writeFileSync(tmpTxt, buildExpressiveSayScript(text, style), "utf8");
    await execFileAsync(
      "/usr/bin/say",
      [
        "-v",
        "Damayanti",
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

  const emotion = parsed.data.emotion ?? "listening";
  const cacheKey = `${emotion}::${cleanedText}`;
  const cached = audioMemoryCache.get(cacheKey);
  if (cached) return audioResponse(cached);

  const style = getLiraVoiceStyle(emotion);

  let result: CachedAudio | null = null;

  const eleven = await synthesizeWithElevenLabs(cleanedText, style);
  if (eleven) {
    result = { buffer: eleven, mimeType: "audio/mpeg", engine: "elevenlabs" };
  }

  if (!result) {
    const openai = await synthesizeWithOpenAiCompatible(cleanedText, style);
    if (openai) {
      result = { buffer: openai, mimeType: "audio/mpeg", engine: "openai" };
    }
  }

  if (!result) {
    const wav = await synthesizeWithMacSay(cleanedText, style);
    if (wav) {
      result = { buffer: wav, mimeType: "audio/wav", engine: "system" };
    }
  }

  if (result) {
    if (audioMemoryCache.size > 40) {
      const firstKey = audioMemoryCache.keys().next().value;
      if (firstKey) audioMemoryCache.delete(firstKey);
    }
    audioMemoryCache.set(cacheKey, result);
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
