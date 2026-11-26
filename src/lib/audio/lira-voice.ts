"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { prepareTextForSpeech } from "@/lib/audio/speech-text";
import type { LiraEmotionState } from "@/components/mascot/lira-mascot";

interface LiraVoiceState {
  isSpeaking: boolean;
  /** Suara sedang disiapkan (menunggu TTS), belum terdengar. */
  isPreparingVoice: boolean;
  speakingLevel: number; // 0.0 - 1.0 real-time amplitude for reactive mascot UI
  speakingMessageId: string | null;
  autoSpeakEnabled: boolean;
}

let voiceState: LiraVoiceState = {
  isSpeaking: false,
  isPreparingVoice: false,
  speakingLevel: 0,
  speakingMessageId: null,
  autoSpeakEnabled: true,
};

const listeners = new Set<() => void>();

function emitVoiceState(patch: Partial<LiraVoiceState>) {
  voiceState = { ...voiceState, ...patch };
  for (const listener of listeners) {
    listener();
  }
}

function subscribeVoice(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getVoiceSnapshot(): LiraVoiceState {
  return voiceState;
}

/** Snapshot state suara (dipakai juga oleh tes). */
export function getLiraVoiceState(): Readonly<LiraVoiceState> {
  return voiceState;
}

let sharedAudioCtx: AudioContext | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;
let activeRafId: number | null = null;
let activeAbortController: AbortController | null = null;
let activeSyllableTimer: number | null = null;
let activePrepareTimer: number | null = null;

/** Batas tunggu suara neural sebelum beralih ke suara cadangan agar pengguna tidak menunggu terlalu lama. */
const VOICE_PREPARE_TIMEOUT_MS = 15000;

function clearPrepareTimer() {
  if (activePrepareTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(activePrepareTimer);
  }
  activePrepareTimer = null;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

let activeExtraNodes: AudioScheduledSourceNode[] = [];

/**
 * Penyesuaian nada sangat tipis untuk suara sistem lokal (cents).
 * Versi sebelumnya menaikkan nada 100–120 cents plus lengkung ±70 cents dan getaran 0,9 Hz;
 * itu membuat suara bergetar & sedikit dipercepat sehingga terdengar "AI banget".
 * Sekarang hanya pergeseran kecil yang konstan agar timbre sedikit lebih muda tanpa artefak.
 */
function getLiraCharacterDetuneCents(emotion: LiraEmotionState): number {
  switch (emotion) {
    case "welcome":
    case "hopeful":
    case "proud":
    case "curious":
    case "grateful":
      return 35;
    case "sad":
    case "lonely":
    case "tired":
    case "sorry":
    case "serious":
      return 0;
    default:
      return 20;
  }
}

function applyLiraIntonation(
  ctx: AudioContext,
  source: AudioBufferSourceNode,
  emotion: LiraEmotionState,
): void {
  source.detune.setValueAtTime(getLiraCharacterDetuneCents(emotion), ctx.currentTime);
}

const EMOTION_CHIME_NOTES: Record<LiraEmotionState, number[]> = {
  welcome: [523.25, 659.25, 783.99, 880.0], // C5 - E5 - G5 - A5
  hopeful: [587.33, 739.99, 880.0], // D5 - F#5 - A5
  proud: [523.25, 659.25, 783.99, 1046.5], // C5 - E5 - G5 - C6
  relieved: [440.0, 554.37, 659.25], // A4 - C#5 - E5
  grateful: [523.25, 659.25, 880.0],
  grounded: [349.23, 440.0, 523.25], // F4 - A4 - C5
  curious: [587.33, 659.25, 880.0],
  supported: [440.0, 523.25, 659.25],
  safe: [523.25, 659.25, 783.99],
  neutral: [523.25, 659.25],
  listening: [523.25, 587.33, 659.25],
  reflect: [493.88, 587.33, 659.25],
  thinking: [587.33, 659.25],
  confused: [523.25, 622.25, 587.33],
  sad: [440.0, 523.25, 493.88],
  anxious: [523.25, 587.33],
  overwhelmed: [440.0, 493.88],
  angry: [440.0, 523.25],
  numb: [440.0, 440.0],
  lonely: [392.0, 493.88, 587.33],
  tired: [493.88, 440.0, 392.0],
  sorry: [493.88, 440.0],
  serious: [440.0],
};

/**
 * Memainkan nada sapaan kristal/kalimba hangat khas Lira saat emosi berubah atau mulai bicara.
 */
export function playLiraEmotionChime(
  emotion: LiraEmotionState = "welcome",
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = EMOTION_CHIME_NOTES[emotion] ?? EMOTION_CHIME_NOTES.neutral;
  const now = ctx.currentTime;

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.085;
    const duration = 0.28;

    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);

    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(freq * 2, start);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.055, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    subOsc.start(start);
    osc.stop(start + duration + 0.02);
    subOsc.stop(start + duration + 0.02);
  });
}

/**
 * Menghentikan pemutaran suara Lira yang sedang berjalan.
 */
export function stopLiraSpeech(): void {
  clearPrepareTimer();
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
  if (activeRafId !== null && typeof window !== "undefined") {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = null;
  }
  if (activeSyllableTimer !== null && typeof window !== "undefined") {
    window.clearInterval(activeSyllableTimer);
    activeSyllableTimer = null;
  }
  if (activeSourceNode) {
    try {
      activeSourceNode.stop();
      activeSourceNode.disconnect();
    } catch {
      // Abaikan jika sudah berhenti
    }
    activeSourceNode = null;
  }
  for (const node of activeExtraNodes) {
    try {
      node.stop();
      node.disconnect();
    } catch {
      // Abaikan jika sudah berhenti
    }
  }
  activeExtraNodes = [];
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  emitVoiceState({
    isSpeaking: false,
    isPreparingVoice: false,
    speakingLevel: 0,
    speakingMessageId: null,
  });
}

/**
 * Fallback Synthesizer Suku Kata Melodis Lira + Non-Google Native Voice
 * jika server /api/tts tidak terjangkau (misal saat mode offline).
 */
function playClientLiraFallbackVoice(
  rawText: string,
  emotion: LiraEmotionState,
  messageId: string | null,
): void {
  const text = prepareTextForSpeech(rawText);
  const ctx = getAudioContext();
  const cleanWords = text
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  // Pilih hanya suara non-Google (misal Damayanti / Gadis / Apple) jika ada di perangkat
  let usedNativeNonGoogle = false;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    const voices = window.speechSynthesis.getVoices();
    const indoVoices = voices.filter(
      (v) =>
        (v.lang.toLowerCase().startsWith("id") ||
          v.name.toLowerCase().includes("damayanti") ||
          v.name.toLowerCase().includes("gadis")) &&
        !v.name.toLowerCase().includes("google"),
    );
    // Utamakan suara neural/natural (mis. "Microsoft Gadis Online (Natural)" di Edge, atau Premium/Enhanced di macOS)
    const naturalRank = (v: SpeechSynthesisVoice) =>
      /natural|neural|online/i.test(v.name)
        ? 0
        : /premium|enhanced|ditingkatkan/i.test(v.name)
          ? 1
          : 2;
    const nonGoogleIndo = [...indoVoices].sort(
      (a, b) => naturalRank(a) - naturalRank(b),
    )[0];

    if (nonGoogleIndo) {
      usedNativeNonGoogle = true;
      const isSoft =
        emotion === "sad" ||
        emotion === "lonely" ||
        emotion === "tired" ||
        emotion === "sorry" ||
        emotion === "serious";
      const basePitch = isSoft ? 1.0 : 1.05;
      const baseRate = isSoft ? 0.92 : 1.0;

      // Bicara per kalimat dengan nada berbeda agar intonasi naik-turun (tidak datar)
      const sentences = (text.match(/[^.!?…]+[.!?…]*/g) ?? [text])
        .map((s) => s.trim())
        .filter(Boolean);

      sentences.forEach((sentence, idx) => {
        const isQuestion = /\?$/.test(sentence);
        const utterance = new SpeechSynthesisUtterance(sentence);
        utterance.voice = nonGoogleIndo;
        utterance.lang = "id-ID";
        utterance.pitch = basePitch + (isQuestion ? 0.05 : 0);
        utterance.rate = baseRate;

        if (idx === sentences.length - 1) {
          utterance.onend = () => {
            stopLiraSpeech();
          };
        }
        utterance.onerror = () => {
          stopLiraSpeech();
        };
        window.speechSynthesis.speak(utterance);
      });
    }
  }

  // Animasi gelombang reaktif + gumaman melodis lembut khas Lira
  const notes = EMOTION_CHIME_NOTES[emotion] ?? EMOTION_CHIME_NOTES.listening;
  let wordIdx = 0;
  const totalSteps = Math.max(8, Math.min(cleanWords.length * 2, 48));

  clearPrepareTimer();
  emitVoiceState({
    isSpeaking: true,
    isPreparingVoice: false,
    speakingLevel: 0.45,
    speakingMessageId: messageId,
  });

  activeSyllableTimer = window.setInterval(() => {
    if (wordIdx >= totalSteps) {
      if (!usedNativeNonGoogle) {
        stopLiraSpeech();
      } else {
        emitVoiceState({ speakingLevel: 0.25 });
      }
      if (activeSyllableTimer !== null) {
        window.clearInterval(activeSyllableTimer);
        activeSyllableTimer = null;
      }
      return;
    }

    const pulse = 0.3 + Math.abs(Math.sin(wordIdx * 1.35)) * 0.65;
    emitVoiceState({ speakingLevel: Number(pulse.toFixed(2)) });

    // Jika tidak ada native non-Google voice, mainkan suku kata formant melodis Lira
    if (!usedNativeNonGoogle && ctx) {
      const freq =
        notes[wordIdx % notes.length] * (0.96 + (wordIdx % 3) * 0.04);
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, now + 0.07);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100, now);
      filter.Q.setValueAtTime(2.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.1);
    }

    wordIdx += 1;
  }, 115);
}

/**
 * Memutar suara Lira yang khas dengan Web Audio API Character DSP (pitch formant + warm filter)
 * dan menyalurkan amplitudo suara real-time (60fps) ke komponen maskot <LiraMascot />.
 */
export async function speakAsLira(
  text: string,
  emotion: LiraEmotionState = "listening",
  messageId: string | null = null,
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed || typeof window === "undefined") return;

  stopLiraSpeech();
  // Bunyi kalimba hanya untuk sapaan pertama; diputar di setiap balasan terasa seperti notifikasi bot.
  if (emotion === "welcome") playLiraEmotionChime(emotion);

  const abortController = new AbortController();
  activeAbortController = abortController;

  // Tahap "menyiapkan suara": TTS neural (mis. ElevenLabs v3) butuh beberapa detik.
  emitVoiceState({
    isSpeaking: false,
    isPreparingVoice: true,
    speakingLevel: 0,
    speakingMessageId: messageId,
  });
  activePrepareTimer = window.setTimeout(() => {
    activePrepareTimer = null;
    if (activeAbortController === abortController) {
      abortController.abort();
      activeAbortController = null;
      playClientLiraFallbackVoice(trimmed, emotion, messageId);
    }
  }, VOICE_PREPARE_TIMEOUT_MS);

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: trimmed, emotion }),
      signal: abortController.signal,
    });

    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || res.status === 202 || !contentType.includes("audio/")) {
      playClientLiraFallbackVoice(trimmed, emotion, messageId);
      return;
    }

    const arrayBuffer = await res.arrayBuffer();
    if (abortController.signal.aborted) return;

    const ctx = getAudioContext();
    if (!ctx) {
      playClientLiraFallbackVoice(trimmed, emotion, messageId);
      return;
    }

    const decodedBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    if (abortController.signal.aborted) return;

    const source = ctx.createBufferSource();
    source.buffer = decodedBuffer;

    // Suara neural (ElevenLabs / OpenAI) sudah ekspresif & natural: jangan diubah nadanya.
    // Suara sistem lokal yang datar diberi lengkung intonasi & lilt agar terdengar ceria.
    const engine = res.headers.get("x-lira-voice-engine") || "system";
    const isNeural = ["elevenlabs", "openai", "azure", "google"].includes(engine);
    if (!isNeural) {
      applyLiraIntonation(ctx, source, emotion);
    }

    // Filter akustik hangat: angkat low-mid lembut
    const warmShelf = ctx.createBiquadFilter();
    warmShelf.type = "lowshelf";
    warmShelf.frequency.value = 260;
    warmShelf.gain.value = isNeural ? 0.8 : 1.6;

    // "Senyum" di suara: sedikit kehadiran di 3kHz agar terdengar cerah
    const presence = ctx.createBiquadFilter();
    presence.type = "peaking";
    presence.frequency.value = 3000;
    presence.Q.value = 0.9;
    presence.gain.value = isNeural ? 0.8 : 1.5;

    const smoothHigh = ctx.createBiquadFilter();
    smoothHigh.type = "lowpass";
    smoothHigh.frequency.value = isNeural ? 14000 : 9500;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;

    source.connect(warmShelf);
    warmShelf.connect(presence);
    presence.connect(smoothHigh);
    smoothHigh.connect(analyser);
    analyser.connect(ctx.destination);

    activeSourceNode = source;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const trackAmplitude = () => {
      if (!activeSourceNode) return;
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      const speechBins = Math.min(48, dataArray.length);
      for (let i = 2; i < speechBins; i += 1) {
        sum += dataArray[i];
      }
      const avg = sum / speechBins;
      const normalized = Math.min(1, Math.max(0.08, avg / 135));
      emitVoiceState({ speakingLevel: Number(normalized.toFixed(2)) });
      activeRafId = window.requestAnimationFrame(trackAmplitude);
    };

    source.onended = () => {
      stopLiraSpeech();
    };

    clearPrepareTimer();
    emitVoiceState({ isPreparingVoice: false, isSpeaking: true, speakingLevel: 0.25 });
    source.start(0);
    activeRafId = window.requestAnimationFrame(trackAmplitude);
  } catch {
    if (!abortController.signal.aborted) {
      playClientLiraFallbackVoice(trimmed, emotion, messageId);
    }
  }
}

export function setLiraAutoSpeak(enabled: boolean): void {
  emitVoiceState({ autoSpeakEnabled: enabled });
  if (!enabled) {
    stopLiraSpeech();
  }
}

export function useLiraVoice() {
  const snapshot = useSyncExternalStore(
    subscribeVoice,
    getVoiceSnapshot,
    getVoiceSnapshot,
  );

  const speak = useCallback(
    (
      text: string,
      emotion: LiraEmotionState = "listening",
      messageId: string | null = null,
    ) => {
      void speakAsLira(text, emotion, messageId);
    },
    [],
  );

  const stop = useCallback(() => {
    stopLiraSpeech();
  }, []);

  const toggleAutoSpeak = useCallback(() => {
    setLiraAutoSpeak(!voiceState.autoSpeakEnabled);
  }, []);

  const chime = useCallback((emotion: LiraEmotionState = "welcome") => {
    playLiraEmotionChime(emotion);
  }, []);

  useEffect(() => {
    return () => {
      // Biarkan suara tetap berjalan kecuali halaman ditutup
    };
  }, []);

  return {
    ...snapshot,
    speak,
    stop,
    toggleAutoSpeak,
    chime,
  };
}

