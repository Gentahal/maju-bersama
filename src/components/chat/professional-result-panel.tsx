"use client";

import Link from "next/link";
import { AmbientBubbles } from "@/components/layout/ambient-bubbles";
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

      <section>
        <h1 id="konten-utama" tabIndex={-1} className="t-h1 prose-measure">
          Bicara dengan profesional bisa membantu.
        </h1>
        <p
          className="t-body-lg prose-measure mt-3"
          style={{ color: "var(--text-secondary)" }}
        >
          Siapkan ceritamu supaya lebih mudah memulai saat bertemu konselor atau
          psikolog.
        </p>
      </section>

      <section aria-label="Ringkasan ceritamu" className="glass panel stack-4">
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

      <div
        className="flex flex-wrap items-center gap-3"
        style={{ borderTop: "1px solid var(--line)", paddingTop: "1.5rem" }}
      >
        <button
          type="button"
          onClick={onPrepareStorySheet}
          aria-disabled={isPreparing}
          className="btn btn-primary"
        >
          {isPreparing ? "Menyiapkan ceritamu..." : "Siapkan ceritamu"}
        </button>
        <Link
          href="/layanan?kebutuhan=ingin_konsultasi"
          className="btn btn-secondary"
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

