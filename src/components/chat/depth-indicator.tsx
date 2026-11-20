"use client";

import { useSessionStore } from "@/store/session-store";

export const TOTAL_QUESTIONS = 5;

/**
 * Indikator progres refleksi (tali selam) tanpa batas jumlah pesan.
 */
export function DepthIndicator() {
  const stage = useSessionStore((s) => s.stage);
  const messages = useSessionStore((s) => s.messages);

  const userCount = messages.filter((m) => m.role === "user").length;
  const answered = Math.min(TOTAL_QUESTIONS, userCount);
  const surfaced = stage !== "chat";
  const progress = surfaced ? 0 : answered / TOTAL_QUESTIONS;

  const label = surfaced
    ? "Ringkasan siap"
    : userCount === 0
      ? "Mulai bercerita"
      : userCount < TOTAL_QUESTIONS
        ? "Mendalami ceritamu"
        : "Siap dirangkum kapan saja";

  return (
    <>
      <div className="tali tali--h mb-4" style={{ ["--p" as string]: progress }}>
        <div
          role="progressbar"
          aria-label={label}
          aria-valuenow={answered}
          aria-valuemin={0}
          aria-valuemax={TOTAL_QUESTIONS}
          aria-valuetext={label}
          className="tali-track"
        >
          <span className="tali-dot" aria-hidden="true" />
        </div>
        <p className="t-meta mt-2">{label}</p>
      </div>

      <div
        className="tali tali--v"
        style={{ ["--p" as string]: progress }}
        aria-hidden="true"
      >
        <div className="tali-track">
          <span className="tali-dot" />
        </div>
      </div>

      <p className="visually-hidden" aria-live="polite">
        {label}
      </p>
    </>
  );
}
