"use client";

import { useEffect, useState } from "react";

interface BreathingPhase {
  key: "inhale" | "hold-full" | "exhale" | "hold-empty";
  label: string;
  scale: number;
  durationSec: number;
}

const PHASES: readonly BreathingPhase[] = [
  { key: "inhale", label: "Tarik napas", scale: 1, durationSec: 4 },
  { key: "hold-full", label: "Tahan", scale: 1, durationSec: 4 },
  { key: "exhale", label: "Buang napas", scale: 0.6, durationSec: 4 },
  { key: "hold-empty", label: "Tahan", scale: 0.6, durationSec: 4 },
];

/**
 * DESIGN 10 (P1) — latihan pernapasan kotak 4-4-4-4.
 * Lingkaran berdiameter 220 px, garis --teal, tanpa suara atau getar otomatis.
 * Saat prefers-reduced-motion aktif, lingkaran tidak berubah ukuran dan hanya
 * menampilkan teks fase serta hitungan mundur.
 */
export function BreathingCircle() {
  const [isRunning, setIsRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    if (!isRunning) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prevSeconds) => {
        if (prevSeconds > 1) {
          return prevSeconds - 1;
        }
        setPhaseIndex((prevPhase) => {
          const nextPhase = (prevPhase + 1) % PHASES.length;
          if (nextPhase === 0) {
            setCycles((c) => c + 1);
          }
          return nextPhase;
        });
        return 4;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning]);

  const activePhase = PHASES[phaseIndex];
  const scaleValue = isRunning ? activePhase.scale : 0.6;

  const handleToggle = () => {
    if (isRunning) {
      setIsRunning(false);
      setPhaseIndex(0);
      setSecondsLeft(4);
    } else {
      setCycles(0);
      setPhaseIndex(0);
      setSecondsLeft(4);
      setIsRunning(true);
    }
  };

  return (
    <div className="breath-wrap">
      <div
        className="breath-stage"
        style={{ ["--breath-scale" as string]: scaleValue }}
      >
        <div className="breath-ring" aria-hidden="true" />
        <div className="breath-readout">
          <p className="t-h3">
            {isRunning ? activePhase.label : "Pernapasan 4-4-4-4"}
          </p>
          <p
            className="t-display tnum mt-1"
            style={{ color: "var(--teal)" }}
            aria-hidden="true"
          >
            {isRunning ? secondsLeft : "4"}
          </p>
          <p className="t-meta mt-1">
            {isRunning ? `Siklus ${cycles + 1}` : "Tekan mulai bila siap"}
          </p>
        </div>
      </div>

      <p className="visually-hidden" aria-live="polite">
        {isRunning ? `${activePhase.label}, 4 hitungan` : ""}
      </p>

      <button
        type="button"
        onClick={handleToggle}
        className="btn btn-secondary btn-sm"
      >
        {isRunning ? "Berhenti" : "Mulai"}
      </button>
    </div>
  );
}

