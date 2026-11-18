"use client";

import { useSessionStore } from "@/store/session-store";

/** Jumlah pertanyaan terpandu pada satu sesi (DESIGN 4.2). */
export const TOTAL_QUESTIONS = 5;

/**
 * DESIGN 4.2 — tali selam.
 * Garis tipis 2px dengan satu titik amber yang turun mengikuti kemajuan:
 * vertikal di sisi kiri layar (desktop), horizontal di bawah header (mobile).
 * Kemajuan tidak pernah mundur selama sesi; saat hasil muncul titik naik lagi.
 */
export function DepthIndicator() {
  const stage = useSessionStore((s) => s.stage);
  const messages = useSessionStore((s) => s.messages);

  const answered = Math.min(
    TOTAL_QUESTIONS,
    messages.filter((m) => m.role === "user").length,
  );
  const surfaced = stage !== "chat";
  const progress = surfaced ? 0 : answered / TOTAL_QUESTIONS;

  const label = surfaced
    ? "Kembali ke permukaan"
    : `Pertanyaan ${Math.min(answered + 1, TOTAL_QUESTIONS)} dari ${TOTAL_QUESTIONS}`;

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
        <p className="t-meta mt-2 tnum">{label}</p>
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
