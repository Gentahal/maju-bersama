"use client";

import Link from "next/link";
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
            Ini rangkuman dari Lira tentang hal-hal yang kamu ceritakan.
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

      {triageResult.kebutuhan === "solusi" &&
        triageResult.langkah_mandiri_ids.length > 0 && (
          <section aria-labelledby="coping-heading" className="stack-3">
            <h2 id="coping-heading" className="t-h3">
              Beberapa langkah kecil yang bisa dicoba
            </h2>
            <CopingStepList stepIds={triageResult.langkah_mandiri_ids} />
          </section>
        )}

      <section
        aria-labelledby="rujukan-halus-heading"
        className="card stack-3"
        style={{ backgroundColor: "var(--bg-light)" }}
      >
        <h2 id="rujukan-halus-heading" className="t-h3">
          Kamu tidak harus memikul ini sendirian
        </h2>
        <p className="t-body prose-measure" style={{ color: "var(--text-secondary)" }}>
          Banyak orang merasa lebih ringan setelah ngobrol dengan psikolog atau
          konselor tentang hal seperti ini. Kalau kamu mau, Lira bisa bantu
          menyiapkan ceritamu supaya tidak perlu mengulang dari awal. Kamu yang
          memutuskan kapan dan dengan siapa — di langkah berikutnya kamu bisa
          memilih psikolog atau konselor yang cocok dengan ceritamu.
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

