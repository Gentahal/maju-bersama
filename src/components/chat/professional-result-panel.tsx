"use client";

import { useState } from "react";
import Link from "next/link";
import { buildSoftReferral } from "@/lib/triage/soft-referral";
import { AmbientBubbles } from "@/components/layout/ambient-bubbles";
import {
  LoadingSpinner,
  LoadingStatusCard,
} from "@/components/ui/loading-indicator";
import { LiraMascot } from "@/components/mascot/lira-mascot";
import type { TriageResult } from "@/lib/schemas/triage";
import { LiraSummaryCard } from "./lira-summary-card";
import { CopingStepList } from "./coping-step-list";
import { ViolenceSafetyCard } from "@/components/safety/violence-safety-card";

interface ProfessionalResultPanelProps {
  triageResult: TriageResult;
  isPreparing: boolean;
  onPrepareStorySheet: () => void;
  onBackToChat: () => void;
  onResetChat: () => void;
}

/**
 * PRD v1.6 — Hasil untuk jalur dukungan profesional (termasuk semua distress).
 * Urutan sesuai feedback: ringkasan → validasi/coping sesuai kebutuhan → rujukan HALUS di akhir.
 * Tidak ada kalimat "kamu butuh penanganan", label stres, skor, atau istilah klinis.
 */
export function ProfessionalResultPanel({
  triageResult,
  isPreparing,
  onPrepareStorySheet,
  onBackToChat,
  onResetChat,
}: ProfessionalResultPanelProps) {
  const [deferred, setDeferred] = useState(false);
  const referral = buildSoftReferral(triageResult);
  return (
    <div className="stack-6">
      <AmbientBubbles />

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h1 id="konten-utama" tabIndex={-1} className="t-h1 prose-measure">
            Terima kasih sudah bercerita sejauh ini.
          </h1>
          <p
            className="t-body-lg prose-measure mt-3"
            style={{ color: "var(--text-secondary)" }}
          >
            Ini rangkuman dari Lira.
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
          <LiraMascot state="supported" size={76} showBadge />
        </div>
      </section>

      <LiraSummaryCard triageResult={triageResult} />

      {triageResult.sinyal_kekerasan && <ViolenceSafetyCard />}

      {triageResult.langkah_mandiri_ids.length > 0 && (
        <section aria-labelledby="coping-heading" className="stack-3">
          <h2 id="coping-heading" className="t-h3">
            {triageResult.kebutuhan === "didengar"
              ? "Kalau kamu mau mencoba sesuatu"
              : "Langkah kecil yang bisa dicoba"}
          </h2>
          {triageResult.kalimat_coping && (
            <p className="t-body prose-measure" style={{ color: "var(--text-secondary)" }}>
              {triageResult.kalimat_coping}
            </p>
          )}
          <CopingStepList stepIds={triageResult.langkah_mandiri_ids} />
        </section>
      )}

      {/* Rujukan halus di akhir: minta izin → normalisasi → pengguna memutuskan (Motivational Interviewing) */}
      <section
        aria-labelledby="rujukan-halus-heading"
        className="card stack-3"
        style={{ backgroundColor: "var(--bg-light)" }}
      >
        <h2 id="rujukan-halus-heading" className="t-h3">
          {referral.heading}
        </h2>
        <p className="t-body prose-measure" style={{ color: "var(--text-secondary)" }}>
          {referral.body}
        </p>
        <p className="t-body prose-measure text-[#2D2A26]">{referral.question}</p>

        {isPreparing && (
          <LoadingStatusCard
            title="Menyiapkan lembar cerita..."
            description="Sebentar ya."
          />
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={onPrepareStorySheet}
            aria-disabled={isPreparing}
            className="btn btn-primary w-full sm:w-auto"
          >
            {isPreparing && <LoadingSpinner size={18} />}
            <span>{isPreparing ? "Menyiapkan ceritamu..." : referral.acceptLabel}</span>
          </button>
          {!deferred && (
            <button
              type="button"
              onClick={() => setDeferred(true)}
              className="btn btn-secondary w-full sm:w-auto"
            >
              {referral.deferLabel}
            </button>
          )}
        </div>
        {deferred && (
          <p role="status" className="t-meta">
            {referral.deferredNote}{" "}
            <Link href="/layanan?kebutuhan=ingin_konsultasi" className="btn-text">
              Lihat layanan
            </Link>
          </p>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={onBackToChat} className="btn-text">
          Kembali ke percakapan
        </button>
        <button type="button" onClick={onResetChat} className="btn-text">
          Mulai sesi baru
        </button>
      </div>
    </div>
  );
}

