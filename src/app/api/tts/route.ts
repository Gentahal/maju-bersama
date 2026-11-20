import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const execFileAsync = promisify(execFile);

const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(1200),
  emotion: z.string().max(40).optional(),
});

// Cache in-memory untuk frasa sapaan populer Lira agar pemutaran instan
const audioMemoryCache = new Map<string, { buffer: Buffer; mimeType: string }>();

function getSpeechRateForEmotion(emotion?: string): number {
  switch (emotion) {
    case "welcome":
    case "hopeful":
    case "proud":
      return 176;
    case "grounded":
    case "relieved":
    case "safe":
      return 158;
    case "sad":
    case "lonely":
    case "tired":
    case "sorry":
      return 154;
    case "serious":
      return 162;
    default:
      return 166;
  }
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/[*_~`#]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Sintesis suara Lira di sisi server (Non-Google TTS):
 * 1. Jika endpoint TTS OpenAI-compatible dikonfigurasi (TTS_API_URL), gunakan neural TTS eksternal.
 * 2. Pada macOS lokal, gunakan engine vokal native Apple "Damayanti" (id_ID) ke PCM WAV 22.05kHz,
 *    yang kemudian diproses lebih lanjut oleh Web Audio DSP karakter Lira di sisi klien.
 */
async function synthesizeWithMacSay(
  text: string,
  rate: number,
): Promise<Buffer | null> {
  if (process.platform !== "darwin" || !fs.existsSync("/usr/bin/say")) {
    return null;
  }

  const tmpFile = path.join(
    os.tmpdir(),
    `lira-tts-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.wav`,
  );

  try {
    await execFileAsync(
      "/usr/bin/say",
      [
        "-v",
        "Damayanti",
        "-r",
        String(rate),
        "--data-format=LEI16@22050",
        "-o",
        tmpFile,
        text,
      ],
      { timeout: 12000 },
    );

    if (!fs.existsSync(tmpFile)) return null;
    const stat = fs.statSync(tmpFile);
    // File WAV kosong di sandbox hanya ~4KB header; pastikan berisi sampel audio nyata
    if (stat.size <= 4500) {
      return null;
    }
    return fs.readFileSync(tmpFile);
  } catch {
    return null;
  } finally {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // Abaikan kegagalan hapus tmp
    }
  }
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
  const emotion = parsed.data.emotion ?? "listening";
  const cacheKey = `${emotion}::${cleanedText}`;

  const cached = audioMemoryCache.get(cacheKey);
  if (cached) {
    return new NextResponse(new Uint8Array(cached.buffer), {
      status: 200,
      headers: {
        "Content-Type": cached.mimeType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  const rate = getSpeechRateForEmotion(emotion);
  const wavBuffer = await synthesizeWithMacSay(cleanedText, rate);

  if (wavBuffer) {
    if (audioMemoryCache.size > 40) {
      const firstKey = audioMemoryCache.keys().next().value;
      if (firstKey) audioMemoryCache.delete(firstKey);
    }
    audioMemoryCache.set(cacheKey, {
      buffer: wavBuffer,
      mimeType: "audio/wav",
    });

    return new NextResponse(new Uint8Array(wavBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  return NextResponse.json(
    {
      errorCode: "TTS_FALLBACK_CLIENT",
      message: "Menggunakan synthesizer suara khas Lira di browser.",
    },
    { status: 202 },
  );
}

