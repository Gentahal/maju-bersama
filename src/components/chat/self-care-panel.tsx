"use client";

import Link from "next/link";
import selfCareSteps from "@/data/self-care-steps.json";
import type { TriageResult } from "@/lib/schemas/triage";
import { AmbientBubbles } from "@/components/layout/ambient-bubbles";
import {
  LoadingSpinner,
  LoadingStatusCard,
} from "@/components/ui/loading-indicator";
import { LiraMascot } from "@/components/mascot/lira-mascot";
import { BreathingCircle } from "./breathing-circle";
import { LiraSummaryCard } from "./lira-summary-card";
import { ViolenceSafetyCard } from "@/components/safety/violence-safety-card";

interface SelfCarePanelProps {
  triageResult: TriageResult;
  isPreparing?: boolean;
  onMoveToProfessionalSheet: () => void;
  onBackToChat?: () => void;
  onResetChat: () => void;
}

const STEP_COLORS = [
  "var(--soft-blue)",
  "var(--mustard)",
  "var(--warm-peach)",
] as const;

function StepIcon({ stepId }: { stepId: string }) {
  if (stepId.includes("visual")) {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }

  if (stepId.includes("pomodoro")) {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 1.5" />
        <path d="M9 2h6" />
      </svg>
    );
  }

  if (stepId.includes("pernapasan")) {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
        <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
        <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
      </svg>
    );
  }

  if (stepId.includes("peregangan")) {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="5" r="2" />
        <path d="m7 21 3-6v-4l-4-2" />
        <path d="m17 21-3-6v-4l4-2" />
      </svg>
    );
  }

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 6h11" />
      <path d="M9 12h11" />
      <path d="M9 18h11" />
      <path d="M4 6h.01" />
      <path d="M4 12h.01" />
      <path d="M4 18h.01" />
    </svg>
  );
}

/**
 * DESIGN 9.4 & Warm Editorial Langkah Mandiri:
 * Header Pill Soft Blue -> Latihan Pernapasan Kotak 4-4-4-4 -> Maksimal 3 langkah terkurasi -> Lanjut Lembar Cerita.
 */
export function SelfCarePanel({
  triageResult,
  isPreparing = false,
  onMoveToProfessionalSheet,
  onBackToChat,
  onResetChat,
}: SelfCarePanelProps) {
  const selectedIds = new Set(triageResult.langkah_mandiri_ids);
  let matchedSteps = selfCareSteps.filter((step) => selectedIds.has(step.id));
  if (matchedSteps.length === 0) {
    matchedSteps = selfCareSteps.slice(0, 3);
  }
  const visibleSteps = matchedSteps.slice(0, 3);

  return (
    <div className="stack-6">
      <AmbientBubbles />

      {/* Header Judul dengan Maskot Lira Lega */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div
            className="chip chip-ai mb-3 px-3.5 py-1.5 text-[0.8125rem] font-bold"
            style={{ boxShadow: "var(--shadow-xs)" }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
              aria-hidden="true"
            >
              <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
              <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
              <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
            </svg>
            <span>Ruang Napas &amp; Pengendalian Diri</span>
          </div>

          <h1
            id="konten-utama"
            tabIndex={-1}
            className="t-h1 prose-measure mb-2 font-bold tracking-tight"
          >
            {triageResult.kebutuhan === "didengar"
              ? "Terima kasih sudah bercerita"
              : "Langkah Kecil untuk Dicoba Sekarang"}
          </h1>
          <p
            className="t-body prose-measure leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            {triageResult.kebutuhan === "didengar"
              ? "Lira merangkum yang kamu ceritakan. Di bawahnya ada beberapa hal yang bisa kamu coba kapan pun kamu mau, tanpa paksaan."
              : "Lira merangkum ceritamu, lalu memilihkan langkah kecil yang cocok dari pustaka yang sudah dikurasi."}
          </p>
        </div>

        <div
          className="flex shrink-0 items-center justify-center self-start rounded-2xl p-2 sm:self-center"
          style={{
            backgroundColor: "var(--bg-light)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <LiraMascot state="relieved" size={72} showBadge />
        </div>
      </section>

      <LiraSummaryCard triageResult={triageResult} />

      {triageResult.sinyal_kekerasan && <ViolenceSafetyCard />}

      {/* Kartu Latihan Pernapasan Kotak 4-4-4-4 */}
      <section
        aria-label="Latihan Pernapasan Kotak 4-4-4-4"
        className="flex flex-col items-center rounded-3xl p-6 text-center sm:p-8"
        style={{
          backgroundColor: "var(--surface)",
          border: "1.5px solid var(--border-dark)",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        <h2 className="font-sans text-lg font-bold text-[#2D2A26]">
          Latihan Pernapasan Kotak (4-4-4-4)
        </h2>
        <p
          className="mt-1 mb-5 text-[0.8125rem]"
          style={{ color: "var(--text-secondary)" }}
        >
          Tarik napas 4 detik • Tahan 4 detik • Buang napas 4 detik • Tahan 4
          detik
        </p>

        <BreathingCircle />
      </section>

      {/* 3 Langkah Sederhana Terkurasi */}
      <section aria-labelledby="langkah-mandiri-title" className="space-y-4">
        <h2
          id="langkah-mandiri-title"
          className="px-1 text-xs font-bold tracking-wider uppercase"
          style={{ color: "var(--text-secondary)" }}
        >
          Langkah Pendukung Mandiri
        </h2>

        <ul
          role="list"
          className="space-y-4"
          style={{ listStyle: "none", padding: 0, margin: 0 }}
        >
          {visibleSteps.map((step, idx) => (
            <li
              key={step.id}
              className="flex items-start gap-4 rounded-2xl p-5"
              style={{
                backgroundColor: "var(--surface)",
                border: "1.5px solid var(--border-dark)",
                boxShadow: "var(--shadow-sm)",
                overflowWrap: "anywhere",
              }}
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: STEP_COLORS[idx % STEP_COLORS.length],
                  border: "1.5px solid var(--border-dark)",
                  boxShadow: "var(--shadow-xs)",
                }}
              >
                <StepIcon stepId={step.id} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="t-meta tnum">
                  {step.kategori} · {step.durasi}
                </p>
                <h3 className="mt-0.5 text-base font-bold leading-snug text-[#2D2A26]">
                  {idx + 1}. {step.judul}
                </h3>
                <p
                  className="mt-1 text-[0.875rem] leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {step.ringkasan}
                </p>
                <ol
                  className="mt-2.5 list-decimal space-y-1 pl-5 text-[0.875rem]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {step.langkah.map((instruction, stepIdx) => (
                    <li key={stepIdx}>{instruction}</li>
                  ))}
                </ol>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {isPreparing && (
        <LoadingStatusCard
          title="Sedang merangkum ceritamu..."
          description="Menyiapkan draf Lembar Pengantar Cerita agar kamu tidak perlu menulis ulang dari awal."
        />
      )}

      {/* Aksi Lanjut ke Lembar Cerita */}
      <div className="space-y-4 pt-1">
        <button
          type="button"
          aria-disabled={isPreparing}
          onClick={onMoveToProfessionalSheet}
          className="btn min-h-[56px] w-full justify-between rounded-2xl p-4 text-left"
          style={{
            backgroundColor: "var(--bg-light)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <span className="flex items-center gap-3 text-[0.9375rem] font-bold">
            {isPreparing ? (
              <LoadingSpinner size={18} />
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            )}
            <span>
              {isPreparing
                ? "Menyiapkan lembar cerita..."
                : "Siapkan cerita untuk konselor / psikolog"}
            </span>
          </span>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          <Link
            href="/layanan"
            className="btn btn-secondary btn-sm w-full sm:w-auto"
          >
            Lihat layanan yang cocok
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-start">
            {onBackToChat && (
              <button type="button" onClick={onBackToChat} className="btn-text">
                Kembali ke percakapan
              </button>
            )}
            <button type="button" onClick={onResetChat} className="btn-text">
              Mulai sesi baru
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
