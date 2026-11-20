"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LiraMascot } from "@/components/mascot/lira-mascot";
import { speakAsLira } from "@/lib/audio/lira-voice";

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const unmountTimerRef = useRef<number | null>(null);

  const dismissSplash = useCallback((withGreetingVoice = false) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (withGreetingVoice) {
      void speakAsLira(
        "Halo, aku Lira. Selamat datang di Jembatan Curhat.",
        "welcome"
      );
    }

    setClosing(true);

    if (unmountTimerRef.current) {
      window.clearTimeout(unmountTimerRef.current);
    }
    unmountTimerRef.current = window.setTimeout(() => {
      setVisible(false);
    }, 420);
  }, []);

  useEffect(() => {
    closeTimerRef.current = window.setTimeout(() => {
      setClosing(true);
      unmountTimerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 420);
    }, 2400);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismissSplash(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
      if (unmountTimerRef.current) {
        window.clearTimeout(unmountTimerRef.current);
      }
    };
  }, [dismissSplash]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Layar pembuka Jembatan Curhat bersama Lira"
      className={`fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-4 transition-all duration-400 ease-out ${
        closing
          ? "pointer-events-none translate-y-[-14px] scale-[1.015] opacity-0"
          : "translate-y-0 scale-100 opacity-100"
      }`}
    >
      {/* Warm paper grid & ambient radial light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 35%, rgba(249, 208, 95, 0.36) 0%, rgba(162, 210, 223, 0.2) 38%, rgba(244, 239, 230, 0) 72%)",
        }}
      />

      {/* Decorative floating Soft Neo-Brutalist badges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto max-w-[680px]"
      >
        <span className="lira-splash-float-slow absolute top-[16%] left-[10%] hidden rounded-full border-2 border-[var(--border-ink)] bg-[#F9D05F] px-3 py-1 text-xs font-bold text-[var(--text-primary)] shadow-[3px_3px_0px_#2D2A26] sm:inline-flex items-center gap-1.5">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5 fill-none stroke-current"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
          </svg>
          Ruang Aman
        </span>
        <span className="lira-splash-float-delayed absolute top-[20%] right-[10%] hidden rounded-full border-2 border-[var(--border-ink)] bg-[#BCE3C5] px-3 py-1 text-xs font-bold text-[var(--text-primary)] shadow-[3px_3px_0px_#2D2A26] sm:inline-flex">
          Anonim &amp; Tenang
        </span>
        <span className="lira-splash-float-slow absolute bottom-[18%] left-[14%] hidden rounded-full border-2 border-[var(--border-ink)] bg-[#A2D2DF] px-3 py-1 text-xs font-bold text-[var(--text-primary)] shadow-[3px_3px_0px_#2D2A26] sm:inline-flex">
          23 Ekspresi Reaktif
        </span>
        <span className="lira-splash-float-delayed absolute bottom-[20%] right-[14%] hidden rounded-full border-2 border-[var(--border-ink)] bg-[#F4BCA9] px-3 py-1 text-xs font-bold text-[var(--text-primary)] shadow-[3px_3px_0px_#2D2A26] sm:inline-flex">
          Suara Khas Lira
        </span>
      </div>

      {/* Main Splash Card */}
      <div className="lira-splash-card relative w-full max-w-[440px] rounded-[28px] border-2 border-[var(--border-ink)] bg-[var(--bg-card)] p-6 text-center shadow-[6px_6px_0px_#2D2A26] sm:p-8">
        {/* Top Tag */}
        <div className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3.5 py-1 text-xs font-bold tracking-wide text-[var(--text-primary)] shadow-[2px_2px_0px_#2D2A26]">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[#F9D05F] ring-2 ring-[var(--border-ink)]"
          />
          JEMBATAN CURHAT
        </div>

        {/* Animated Lira Mascot Stage */}
        <div className="relative mx-auto my-5 flex h-[146px] w-[146px] items-center justify-center">
          <div
            aria-hidden="true"
            className="lira-splash-halo absolute inset-1 rounded-full border-2 border-dashed border-[var(--border-ink)] bg-[#F9D05F]/35"
          />
          <div
            aria-hidden="true"
            className=" absolute -top-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--border-ink)] bg-[#F9D05F] text-sm font-bold shadow-[2px_2px_0px_#2D2A26]"
          >
            ✦
          </div>
          <LiraMascot
            state="welcome"
            size={124}
            showBadge
            onClick={() => dismissSplash(true)}
          />
        </div>

        {/* Editorial Heading & Tagline */}
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Halo, aku Lira.
        </h1>
        <p className="mt-1 font-display text-sm italic text-[var(--text-secondary)]">
          &ldquo;A Little Light Along the Way&rdquo;
        </p>
        <p className="mx-auto mt-2.5 max-w-[32ch] text-sm text-[var(--text-secondary)]">
          Teman AI pendengarmu untuk bercerita dengan tenang dan terhubung ke konselor kampus.
        </p>

        {/* Animated Editorial Progress Bar */}
        <div
          aria-hidden="true"
          className="mx-auto mt-5 h-2.5 w-full max-w-[260px] overflow-hidden rounded-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)]"
        >
          <div className="lira-splash-progress h-full bg-[#F9D05F]" />
        </div>

        {/* Interactive Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => dismissSplash(true)}
            className="btn-primary min-h-[44px] px-4 py-2 text-xs sm:text-sm"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-none stroke-current"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
            Masuk &amp; Sapa Lira
          </button>
          <button
            type="button"
            onClick={() => dismissSplash(false)}
            className="btn-secondary min-h-[44px] px-4 py-2 text-xs sm:text-sm"
          >
            Lewati
          </button>
        </div>
      </div>
    </div>
  );
}
