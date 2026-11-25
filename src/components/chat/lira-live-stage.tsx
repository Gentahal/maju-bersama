"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LoadingSpinner } from "@/components/ui/loading-indicator";
import {
  getLiraStageMoodInfo,
  LIRA_EMOTION_META,
  LiraMascot,
  type LiraEmotionState,
} from "../mascot/lira-mascot";

const WAVE_MULTIPLIERS = [0.42, 0.72, 0.94, 0.68, 1, 0.76, 0.9, 0.62, 0.45];

interface LiraLiveStageProps {
  activeState: LiraEmotionState;
  isTyping: boolean;
  isStreaming: boolean;
  isAnalyzing: boolean;
  isRecording: boolean;
  recordingLevels: ReadonlyArray<number>;
  isSpeaking: boolean;
  /** Suara Lira sedang disiapkan (menunggu TTS), belum terdengar. */
  isPreparingVoice?: boolean;
  speakingLevel: number;
  autoSpeakEnabled: boolean;
  onToggleAutoSpeak: () => void;
  onMascotSpeakToggle: () => void;
  onStopSpeaking: () => void;
  /** Slot di dasar kartu (mis. pilihan mode ngobrol di mobile). */
  modeSlot?: ReactNode;
}

/**
 * Panggung Pendamping Real-Time Lira (Kolom Kiri pada /cerita).
 * Ekspresi, warna aura, dan reaksi Lira menyesuaikan otomatis mengikuti
 * perasaan pengguna secara real-time tanpa perlu memilih mood secara manual.
 */
export function LiraLiveStage({
  activeState,
  isTyping,
  isStreaming,
  isAnalyzing,
  isRecording,
  recordingLevels,
  isSpeaking,
  isPreparingVoice = false,
  speakingLevel,
  autoSpeakEnabled,
  onToggleAutoSpeak,
  onMascotSpeakToggle,
  onStopSpeaking,
  modeSlot,
}: LiraLiveStageProps) {
  const [motionPaused, setMotionPaused] = useState(false);
  // Gelombang "ancang-ancang bicara" saat suara disiapkan: denyut berjalan dari kiri ke kanan.
  const [preparePhase, setPreparePhase] = useState(0);
  useEffect(() => {
    if (!isPreparingVoice || motionPaused) return;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;
    const timer = window.setInterval(() => setPreparePhase((p) => p + 1), 110);
    return () => window.clearInterval(timer);
  }, [isPreparingVoice, motionPaused]);

  const meta = LIRA_EMOTION_META[activeState] ?? LIRA_EMOTION_META.listening;
  const moodInfo = getLiraStageMoodInfo(activeState);

  const liveStatusText = isSpeaking
    ? "Lira bicara"
    : isPreparingVoice
      ? "Menyiapkan suara..."
    : isRecording
      ? "Merekam..."
      : isStreaming || isAnalyzing
        ? "Merangkai..."
        : isTyping
          ? "Mengetik..."
          : "Live";

  const activeLevel = isSpeaking
    ? Math.max(0.18, speakingLevel)
    : isRecording
      ? Math.max(
          0.18,
          recordingLevels.reduce((acc, v) => acc + v, 0) /
            Math.max(1, recordingLevels.length),
        )
      : isStreaming
        ? 0.42
        : isTyping
          ? 0.28
          : 0.1;

  const ringScaleOuter = motionPaused ? 1 : 1 + activeLevel * 0.22;
  const ringScaleInner = motionPaused ? 1 : 1 + activeLevel * 0.12;

  return (
    <aside
      aria-label="Panggung pendamping real-time Lira"
      className={`lira-stage-card ${motionPaused ? "lira-stage-card--paused" : ""}`}
      style={{ backgroundImage: moodInfo.stageGradient }}
    >
      {/* Top Bar: Status LIVE + Kontrol Suara & Animasi */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#2D2A26] bg-[#FFFFFF] px-3 py-1 text-[0.75rem] font-bold text-[#2D2A26] shadow-[2px_2px_0px_#2D2A26]">
          <span
            aria-hidden="true"
            className={`lira-live-dot ${
              isSpeaking || isPreparingVoice
                ? "bg-[#F9D05F]"
                : isRecording
                  ? "bg-[#F4BCA9]"
                  : "bg-[#BCE3C5]"
            }`}
          />
          <span>{liveStatusText}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMotionPaused((prev) => !prev)}
            aria-label={
              motionPaused
                ? "Lanjutkan animasi panggung"
                : "Jeda animasi panggung"
            }
            title={motionPaused ? "Lanjutkan animasi" : "Jeda animasi"}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border-[1.5px] border-[#2D2A26] bg-[#FFFFFF] px-2.5 text-[0.72rem] font-bold text-[#2D2A26] shadow-[2px_2px_0px_#2D2A26] transition hover:-translate-y-0.5"
          >
            {motionPaused ? "Play" : "Jeda"}
          </button>

          <button
            type="button"
            aria-pressed={autoSpeakEnabled}
            onClick={onToggleAutoSpeak}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[1.5px] border-[#2D2A26] px-3 text-[0.72rem] font-bold text-[#2D2A26] shadow-[2px_2px_0px_#2D2A26] transition hover:-translate-y-0.5"
            style={{
              backgroundColor: autoSpeakEnabled
                ? "var(--mustard)"
                : "var(--surface)",
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              {autoSpeakEnabled ? (
                <>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </>
              ) : (
                <>
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </>
              )}
            </svg>
            <span>{autoSpeakEnabled ? "Suara On" : "Suara Off"}</span>
          </button>
        </div>
      </div>

      {/* Center Interactive Avatar Stage */}
      <div className="my-auto flex flex-col items-center py-4 text-center">
        <div className="lira-stage-orbit">
          <span
            aria-hidden="true"
            className="lira-stage-ring lira-stage-ring--outer"
            style={{
              backgroundColor: moodInfo.auraColor,
              transform: `scale(${ringScaleOuter.toFixed(3)})`,
              opacity: isSpeaking || isRecording ? 0.36 : 0.2,
            }}
          />
          <span
            aria-hidden="true"
            className="lira-stage-ring lira-stage-ring--inner"
            style={{
              backgroundColor: moodInfo.auraColor,
              transform: `scale(${ringScaleInner.toFixed(3)})`,
            }}
          />

          <div
            className={`lira-stage-avatar ${
              !motionPaused && !isSpeaking ? "lira-stage-avatar--float" : ""
            }`}
          >
            <LiraMascot
              state={activeState}
              size={172}
              animated={!motionPaused}
              isSpeaking={isSpeaking && !motionPaused}
              speakingLevel={speakingLevel}
              onClick={onMascotSpeakToggle}
              alt={`Lira sedang ${meta.labelId.toLowerCase()} — klik untuk mendengar suara Lira`}
            />
          </div>
        </div>

        {/* Live Waveform Spectrum Bar */}
        <div
          className="mt-4 flex h-8 items-center justify-center gap-1.5"
          aria-hidden="true"
        >
          {WAVE_MULTIPLIERS.map((mult, idx) => {
            const prepareWave =
              0.2 +
              0.55 *
                Math.max(0, Math.sin((preparePhase - idx * 1.1) * 0.55));
            const rawBar = isRecording
              ? (recordingLevels[idx % recordingLevels.length] ?? 0.25)
              : isPreparingVoice
                ? prepareWave
                : isSpeaking
                ? Math.min(1, Math.max(0.18, speakingLevel * mult * 1.25))
                : isStreaming
                  ? 0.24 + (idx % 3) * 0.16
                  : isTyping
                    ? 0.2 + (idx % 2) * 0.14
                    : 0.14;
            const scaleY = motionPaused
              ? 0.22
              : Math.min(1, Math.max(0.16, rawBar));

            return (
              <span
                key={idx}
                className="lira-stage-wave-bar"
                style={{
                  backgroundColor:
                    isSpeaking || isRecording || isPreparingVoice
                      ? "var(--border-dark)"
                      : "rgba(45, 42, 38, 0.45)",
                  transform: `scaleY(${scaleY.toFixed(2)})`,
                }}
              />
            );
          })}
        </div>

        {/* Nama + Badge Mood Otomatis */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <h1
            id="konten-utama"
            tabIndex={-1}
            className="text-xl font-bold tracking-tight text-[#2D2A26] sm:text-2xl"
            style={{ fontFamily: "var(--font-serif-editorial)" }}
          >
            Lira
          </h1>
          <span
            className="inline-flex items-center rounded-full border-[1.5px] border-[#2D2A26] px-2.5 py-0.5 text-[0.75rem] font-bold text-[#2D2A26]"
            style={{
              backgroundColor: moodInfo.auraColor,
              boxShadow: "2px 2px 0px #2D2A26",
            }}
          >
            {moodInfo.detectedMoodLabel}
          </span>
        </div>

        {/* Gelembung Reaksi Empatik Otomatis */}
        <p
          role="status"
          aria-live="polite"
          className="mt-3 w-full rounded-2xl border-[1.5px] border-[#2D2A26] bg-[#FFFFFF] px-4 py-3 text-[0.875rem] leading-relaxed text-[#2D2A26] shadow-[3px_3px_0px_#2D2A26]"
        >
          &ldquo;
          {isPreparingVoice
            ? "Sebentar ya, aku lagi siapin suaraku..."
            : moodInfo.liveReaction}
          &rdquo;
        </p>
      </div>

      {/* Footer Panggung: Tombol Putar / Hentikan suara */}
      <div
        className="flex items-center justify-center pt-3"
        style={{ borderTop: "1px solid var(--line-soft)" }}
      >
        {isPreparingVoice ? (
          <button
            type="button"
            onClick={onStopSpeaking}
            aria-label="Batalkan suara Lira yang sedang disiapkan"
            className="btn btn-secondary btn-sm min-h-[40px] w-full rounded-full px-4 text-xs"
            style={{ backgroundColor: "var(--mustard)" }}
          >
            <LoadingSpinner size={14} />
            <span>Menyiapkan suara... · Batal</span>
          </button>
        ) : isSpeaking ? (
          <button
            type="button"
            onClick={onStopSpeaking}
            className="btn btn-secondary btn-sm min-h-[40px] w-full rounded-full px-4 text-xs"
            style={{ backgroundColor: "var(--warm-peach)" }}
          >
            Hentikan suara
          </button>
        ) : (
          <button
            type="button"
            onClick={onMascotSpeakToggle}
            className="btn btn-secondary btn-sm min-h-[40px] w-full rounded-full px-4 text-xs"
            style={{ backgroundColor: "var(--surface)" }}
          >
            Dengar suara Lira
          </button>
        )}
      </div>
      {modeSlot}
    </aside>
  );
}
