"use client";

import Link from "next/link";
import { AmbientBubbles } from "@/components/layout/ambient-bubbles";
import {
  LoadingSpinner,
  LoadingStatusCard,
} from "@/components/ui/loading-indicator";
import { LiraMascot } from "@/components/mascot/lira-mascot";
import type { TriageResult } from "@/lib/schemas/triage";

interface ProfessionalResultPanelProps {
  triageResult: TriageResult;
  isPreparing: boolean;
  onPrepareStorySheet: () => void;
  onBackToChat: () => void;
  onResetChat: () => void;
}

/**
 * DESIGN 8, 9.4 & 15 — Layar "Hasil dan Langkah Berikutnya" untuk jalur
 * Perlu Dukungan Profesional. Satu aksi utama amber, tanpa skor klinis.
 */
export function ProfessionalResultPanel({
  triageResult,
  isPreparing,
  onPrepareStorySheet,
  onBackToChat,
  onResetChat,
}: ProfessionalResultPanelProps) {
  return (
    <div className="stack-6">
      <AmbientBubbles />

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h1 id="konten-utama" tabIndex={-1} className="t-h1 prose-measure">
            Bicara dengan profesional bisa membantu.
          </h1>
          <p
            className="t-body-lg prose-measure mt-3"
            style={{ color: "var(--text-secondary)" }}
          >
            Siapkan ceritamu bersama Lira supaya lebih mudah memulai saat
            bertemu konselor atau psikolog.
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

      <section aria-label="Ringkasan ceritamu" className="card-elevated stack-4">
        <p className="t-label">Dari yang kamu ceritakan</p>
        <p className="t-body-lg prose-measure">
          {triageResult.ringkasan_satu_kalimat}
        </p>
        <p
          className="t-body prose-measure"
          style={{ color: "var(--text-secondary)" }}
        >
          {triageResult.alasan}
        </p>
      </section>

      {isPreparing && (
        <LoadingStatusCard
          title="Sedang menyusun draf Lembar Cerita..."
          description="Merapikan keluhan, pemicu, dan pertanyaan pentingmu sebelum masuk ke editor."
        />
      )}

      <div
        className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
        style={{ borderTop: "1px solid var(--line-soft)", paddingTop: "1.5rem" }}
      >
        <button
          type="button"
          onClick={onPrepareStorySheet}
          aria-disabled={isPreparing}
          className="btn btn-primary w-full sm:w-auto"
        >
          {isPreparing && <LoadingSpinner size={18} />}
          <span>
            {isPreparing ? "Menyiapkan ceritamu..." : "Siapkan ceritamu"}
          </span>
        </button>
        <Link
          href="/layanan?kebutuhan=ingin_konsultasi"
          className="btn btn-secondary w-full sm:w-auto"
        >
          Lihat layanan yang cocok
        </Link>
      </div>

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

