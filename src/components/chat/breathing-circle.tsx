"use client";

import { useEffect, useState, type CSSProperties } from "react";

interface BreathingPhase {
  key: "inhale" | "hold-full" | "exhale" | "hold-empty";
  label: string;
  scale: number;
  bgColor: string;
}

const PHASES: readonly BreathingPhase[] = [
  {
    key: "inhale",
    label: "Tarik Napas",
    scale: 1,
    bgColor: "var(--soft-blue)",
  },
  {
    key: "hold-full",
    label: "Tahan",
    scale: 1,
    bgColor: "var(--mustard)",
  },
  {
    key: "exhale",
    label: "Buang Napas",
    scale: 0.72,
    bgColor: "var(--mint)",
  },
  {
    key: "hold-empty",
    label: "Tahan",
    scale: 0.72,
    bgColor: "var(--bg-light)",
  },
];

/**
 * DESIGN 10 — latihan pernapasan kotak 4-4-4-4 (Box Breathing).
 * Transisi warna & ukuran halus (#A2D2DF -> #F9D05F -> #BCE3C5 -> #FAF8F3),
 * kontrol Jeda/Lanjutkan dan Mulai Ulang, serta ramah prefers-reduced-motion.
 */
export function BreathingCircle() {
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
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
  const scaleValue = isRunning ? activePhase.scale : 0.74;
  const ringBg = isRunning ? activePhase.bgColor : "var(--bg-light)";

  const handleTogglePause = () => {
    if (!hasStarted) {
      setHasStarted(true);
      setPhaseIndex(0);
      setSecondsLeft(4);
      setCycles(0);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  const handleRestart = () => {
    setHasStarted(true);
    setCycles(0);
    setPhaseIndex(0);
    setSecondsLeft(4);
    setIsRunning(true);
  };

  const ringStyle = {
    ["--breath-scale" as string]: scaleValue,
    ["--breath-bg" as string]: ringBg,
  } as CSSProperties;

  return (
    <div className="breath-wrap">
      <div className="breath-stage" style={ringStyle}>
        <div className="breath-ring" aria-hidden="true" />
        <div className="breath-readout">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mb-1"
            aria-hidden="true"
          >
            <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
            <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
            <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
          </svg>
          <p className="text-lg font-bold leading-tight text-[#2D2A26]">
            {isRunning
              ? activePhase.label
              : hasStarted
                ? "Latihan Dijeda"
                : "Siap Mulai"}
          </p>
          <p
            className="tnum mt-0.5 text-2xl font-bold"
            style={{
              fontFamily: "var(--font-serif-editorial)",
              color: "var(--text-primary)",
            }}
            aria-hidden="true"
          >
            {isRunning || hasStarted ? `${secondsLeft}d` : "4d"}
          </p>
          <p
            className="mt-1 text-[0.75rem] font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            {isRunning
              ? `Ikuti irama · Siklus ${cycles + 1}`
              : hasStarted
                ? "Tekan lanjutkan atau ulangi"
                : "Ikuti irama lingkaran"}
          </p>
        </div>
      </div>

      <p className="visually-hidden" aria-live="polite">
        {isRunning ? `${activePhase.label}, 4 hitungan` : ""}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleTogglePause}
          className="btn btn-secondary btn-sm rounded-xl px-5"
          style={{ backgroundColor: "var(--bg-light)" }}
        >
          {!hasStarted
            ? "Mulai Latihan"
            : isRunning
              ? "Jeda Latihan"
              : "Lanjutkan"}
        </button>
        <button
          type="button"
          onClick={handleRestart}
          className="btn btn-primary btn-sm rounded-xl px-5"
        >
          Mulai Ulang
        </button>
      </div>
    </div>
  );
}
