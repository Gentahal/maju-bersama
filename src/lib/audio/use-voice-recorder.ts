"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { VoiceNoteAttachment } from "@/lib/schemas/chat";
import {
  formatDuration,
  getMicrophoneErrorMessage,
  MAX_VOICE_NOTE_SECONDS,
  mergeTranscriptText,
  selectSupportedAudioMimeType,
} from "./voice-note";

interface SpeechRecognitionResultItem {
  transcript?: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0?: SpeechRecognitionResultItem;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface WindowWithVoiceApis extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
  webkitAudioContext?: typeof AudioContext;
}

const INITIAL_LEVELS = [0.22, 0.22, 0.22, 0.22, 0.22];
const subscribeNoop = () => () => {};

function getSpeechRecognitionConstructor():
  | SpeechRecognitionConstructor
  | undefined {
  if (typeof window === "undefined") return undefined;
  const win = window as WindowWithVoiceApis;
  return win.SpeechRecognition || win.webkitSpeechRecognition;
}

function getSpeechSupportedSnapshot(): boolean {
  return Boolean(getSpeechRecognitionConstructor());
}

function getAudioContextConstructor(): typeof AudioContext | undefined {
  if (typeof window === "undefined") return undefined;
  const win = window as WindowWithVoiceApis;
  return window.AudioContext || win.webkitAudioContext;
}

export function useVoiceRecorder({
  input,
  onInputChange,
  onTranscriptReady,
  onAutoSend,
}: {
  input: string;
  onInputChange: (nextValue: string) => void;
  onTranscriptReady?: () => void;
  onAutoSend?: (payload: {
    text: string;
    voiceNote: VoiceNoteAttachment;
  }) => void;
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levels, setLevels] = useState<number[]>(INITIAL_LEVELS);
  const [draft, setDraft] = useState<VoiceNoteAttachment | null>(null);
  const speechSupported = useSyncExternalStore(
    subscribeNoop,
    getSpeechSupportedSnapshot,
    () => false,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number>(0);
  const cancelRequestedRef = useRef(false);
  const isRecordingRef = useRef(false);
  const isStartingRef = useRef(false);
  const baseInputRef = useRef("");
  const finalTranscriptRef = useRef("");
  const latestTranscriptRef = useRef("");
  const unsentDraftUrlRef = useRef<string | null>(null);
  const onInputChangeRef = useRef(onInputChange);
  const onTranscriptReadyRef = useRef(onTranscriptReady);
  const onAutoSendRef = useRef(onAutoSend);

  useEffect(() => {
    onInputChangeRef.current = onInputChange;
  }, [onInputChange]);

  useEffect(() => {
    onTranscriptReadyRef.current = onTranscriptReady;
  }, [onTranscriptReady]);

  useEffect(() => {
    onAutoSendRef.current = onAutoSend;
  }, [onAutoSend]);

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    setLevels(INITIAL_LEVELS);
  }, []);

  const stopTimersAndStream = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    stopAudioMeter();
  }, [stopAudioMeter]);

  const stopRecognition = useCallback((abortMode: boolean) => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (!rec) return;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      if (abortMode) rec.abort();
      else rec.stop();
    } catch {
      // Abaikan jika SpeechRecognition sudah berhenti lebih dulu
    }
  }, []);

  const revokeUnsentDraftUrl = useCallback(() => {
    if (
      unsentDraftUrlRef.current &&
      typeof URL !== "undefined" &&
      typeof URL.revokeObjectURL === "function"
    ) {
      URL.revokeObjectURL(unsentDraftUrlRef.current);
    }
    unsentDraftUrlRef.current = null;
  }, []);

  const clearDraft = useCallback(
    (announce = false) => {
      revokeUnsentDraftUrl();
      setDraft(null);
      if (announce) {
        setStatusMessage("Rekaman suara dihapus.");
      }
    },
    [revokeUnsentDraftUrl],
  );

  /**
   * Memindahkan kepemilikan blob URL rekaman dari draf ke pesan chat di Zustand store
   * agar URL audio tetap dapat diputar selama sesi berlangsung tanpa dicabut saat dikirim.
   */
  const detachDraftForSend = useCallback((): VoiceNoteAttachment | null => {
    const current = draft;
    if (!current) return null;
    unsentDraftUrlRef.current = null;
    setDraft(null);
    setStatusMessage(null);
    setVoiceError(null);
    return current;
  }, [draft]);

  const stopRecording = useCallback(() => {
    if (!isRecordingRef.current) return;
    isRecordingRef.current = false;
    setIsRecording(false);
    stopRecognition(false);
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    } else {
      stopTimersAndStream();
    }
  }, [stopRecognition, stopTimersAndStream]);

  const cancelRecording = useCallback(() => {
    if (!isRecordingRef.current) return;
    cancelRequestedRef.current = true;
    isRecordingRef.current = false;
    setIsRecording(false);
    stopRecognition(true);
    onInputChangeRef.current(baseInputRef.current);
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    } else {
      stopTimersAndStream();
    }
    setElapsedSec(0);
    setStatusMessage("Rekaman suara dibatalkan.");
  }, [stopRecognition, stopTimersAndStream]);

  const startRecording = useCallback(async () => {
    if (isRecordingRef.current || isStartingRef.current) return;
    setVoiceError(null);
    setStatusMessage("Menyiapkan mikrofon...");

    if (
      typeof window === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setVoiceError(
        "Browser ini belum mendukung rekaman suara langsung. Kamu tetap bisa menulis ceritamu di sini.",
      );
      setStatusMessage(null);
      return;
    }

    isStartingRef.current = true;
    setIsStarting(true);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      isStartingRef.current = false;
      setIsStarting(false);
      setStatusMessage(null);
      setVoiceError(getMicrophoneErrorMessage(error));
      return;
    }
    isStartingRef.current = false;
    setIsStarting(false);

    // Cabut draf lama bila pengguna merekam ulang sebelum mengirim
    revokeUnsentDraftUrl();
    setDraft(null);

    streamRef.current = stream;
    chunksRef.current = [];
    cancelRequestedRef.current = false;
    baseInputRef.current = input;
    finalTranscriptRef.current = "";
    latestTranscriptRef.current = input.trim();

    const preferredMime = selectSupportedAudioMimeType((mime) =>
      MediaRecorder.isTypeSupported(mime),
    );
    let recorder: MediaRecorder;
    try {
      recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
    } catch {
      stopTimersAndStream();
      setVoiceError(
        "Perekam suara gagal disiapkan di perangkat ini. Kamu tetap bisa bercerita lewat tulisan.",
      );
      return;
    }

    mediaRecorderRef.current = recorder;
    startedAtRef.current = Date.now();
    setElapsedSec(0);

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const wasCancelled = cancelRequestedRef.current;
      const recordedSec = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 1000),
      );
      const mimeType = recorder.mimeType || preferredMime || "audio/webm";
      const chunks = [...chunksRef.current];
      chunksRef.current = [];
      mediaRecorderRef.current = null;
      stopTimersAndStream();

      if (wasCancelled) {
        return;
      }

      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size === 0) {
        setVoiceError(
          "Tidak ada audio yang tertangkap. Pastikan mikrofon aktif lalu coba lagi.",
        );
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      const voiceNote: VoiceNoteAttachment = {
        objectUrl,
        mimeType,
        durationSec: recordedSec,
      };

      const capturedText = (
        latestTranscriptRef.current ||
        mergeTranscriptText(baseInputRef.current, finalTranscriptRef.current)
      ).trim();

      if (capturedText && onAutoSendRef.current) {
        unsentDraftUrlRef.current = null;
        setDraft(null);
        setStatusMessage(
          `Pesan suara (${formatDuration(recordedSec)}) langsung dikirim.`,
        );
        onAutoSendRef.current({ text: capturedText, voiceNote });
        return;
      }

      unsentDraftUrlRef.current = objectUrl;
      setDraft(voiceNote);

      const hasTranscript = Boolean(capturedText);
      setStatusMessage(
        hasTranscript
          ? `Rekaman selesai, durasi ${formatDuration(recordedSec)}. Periksa transkrip di kolom pesan lalu kirim.`
          : `Rekaman selesai, durasi ${formatDuration(recordedSec)}. Suara belum terbaca otomatis — ketik ringkas ceritamu lalu kirim.`,
      );
      onTranscriptReadyRef.current?.();
    };

    recorder.start(250);
    isRecordingRef.current = true;
    setIsRecording(true);
    setStatusMessage(
      "Rekaman suara dimulai. Bicara pelan-pelan, maksimal 2 menit.",
    );

    // Visualisasi level audio dengan hormati prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const AudioCtx = getAudioContextConstructor();
    if (!prefersReducedMotion && AudioCtx) {
      try {
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 32;
        source.connect(analyser);
        const bins = new Uint8Array(analyser.frequencyBinCount);

        const updateMeter = () => {
          if (!isRecordingRef.current) return;
          analyser.getByteFrequencyData(bins);
          const next = [0, 1, 2, 3, 4].map((index) => {
            const sample = bins[index + 1] ?? 0;
            return Math.max(0.2, Math.min(1, sample / 190));
          });
          setLevels(next);
          rafRef.current = requestAnimationFrame(updateMeter);
        };
        rafRef.current = requestAnimationFrame(updateMeter);
      } catch {
        // Fallback tanpa visualizer level tetap aman
      }
    }

    timerRef.current = setInterval(() => {
      const nextSec = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setElapsedSec(nextSec);
      if (nextSec >= MAX_VOICE_NOTE_SECONDS) {
        setStatusMessage(
          "Batas durasi satu pesan suara (2 menit) tercapai. Rekaman siap ditinjau.",
        );
        stopRecording();
      }
    }, 500);

    // Transkripsi otomatis di sisi browser bila SpeechRecognition tersedia
    const SpeechRec = getSpeechRecognitionConstructor();
    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        recognition.lang = "id-ID";
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event) => {
          if (!isRecordingRef.current) return;
          let interim = "";
          let aggregatedFinal = "";
          for (let i = 0; i < event.results.length; i += 1) {
            const result = event.results[i];
            const piece = result[0]?.transcript ?? "";
            if (result.isFinal) {
              aggregatedFinal += `${piece} `;
            } else {
              interim += `${piece} `;
            }
          }
          finalTranscriptRef.current = aggregatedFinal.trim();
          const merged = mergeTranscriptText(
            baseInputRef.current,
            finalTranscriptRef.current,
            interim.trim(),
          );
          latestTranscriptRef.current = merged.trim();
          onInputChangeRef.current(merged);
        };

        recognition.onerror = () => {
          // Biarkan rekaman audio MediaRecorder tetap berlanjut
        };

        recognition.start();
        recognitionRef.current = recognition;
      } catch {
        // Lanjutkan perekaman audio walau SpeechRecognition gagal mulai
      }
    }
  }, [
    input,
    revokeUnsentDraftUrl,
    stopRecording,
    stopTimersAndStream,
  ]);

  useEffect(() => {
    return () => {
      isRecordingRef.current = false;
      stopRecognition(true);
      if (mediaRecorderRef.current?.state === "recording") {
        cancelRequestedRef.current = true;
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Abaikan saat unmount
        }
      }
      stopTimersAndStream();
      revokeUnsentDraftUrl();
    };
  }, [revokeUnsentDraftUrl, stopRecognition, stopTimersAndStream]);

  return {
    isRecording,
    isStarting,
    elapsedSec,
    levels,
    draft,
    speechSupported,
    statusMessage,
    voiceError,
    startRecording,
    stopRecording,
    cancelRecording,
    clearDraft,
    detachDraftForSend,
    clearFeedback: () => {
      setVoiceError(null);
      setStatusMessage(null);
    },
  };
}
