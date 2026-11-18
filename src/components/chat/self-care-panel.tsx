"use client";

import Link from "next/link";
import selfCareSteps from "@/data/self-care-steps.json";
import type { TriageResult } from "@/lib/schemas/triage";

interface SelfCarePanelProps {
  triageResult: TriageResult;
  onMoveToProfessionalSheet: () => void;
  onResetChat: () => void;
}

export function SelfCarePanel({
  triageResult,
  onMoveToProfessionalSheet,
  onResetChat,
}: SelfCarePanelProps) {
  // Strictly select from curated library, max 3 items (PRD F3)
  const selectedIds = new Set(triageResult.langkah_mandiri_ids);
  let matchedSteps = selfCareSteps.filter((step) => selectedIds.has(step.id));
  if (matchedSteps.length === 0) {
    matchedSteps = selfCareSteps.slice(0, 3);
  }
  const visibleSteps = matchedSteps.slice(0, 3);

  return (
    <section
      aria-labelledby="langkah-mandiri-title"
      className="space-y-6 rounded-3xl border border-sky-200/20 bg-[#0d1e30]/90 p-6 sm:p-8"
    >
      <div className="space-y-2">
        <span className="inline-block rounded-full border border-emerald-300/35 bg-emerald-950/50 px-3 py-1 text-xs font-semibold text-emerald-200">
          Dukungan yang disarankan: Langkah Mandiri
        </span>
        <h2
          id="langkah-mandiri-title"
          className="text-2xl font-bold text-slate-50"
        >
          Naik ke permukaan dengan 3 langkah ringan
        </h2>
        <p className="max-w-[65ch] text-base text-slate-200">
          {triageResult.ringkasan_satu_kalimat}
        </p>
        <p className="text-xs text-slate-300">
          Catatan: {triageResult.alasan}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {visibleSteps.map((step) => (
          <article
            key={step.id}
            className="flex flex-col rounded-2xl border border-sky-200/20 bg-slate-900/70 p-4"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-sky-300">
              <span className="font-semibold">{step.kategori}</span>
              <span>{step.durasi}</span>
            </div>
            <h3 className="mt-2 text-lg font-bold text-slate-50">
              {step.judul}
            </h3>
            <p className="mt-1 text-sm text-slate-300">{step.ringkasan}</p>
            <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-sm text-slate-200">
              {step.langkah.map((instruction, index) => (
                <li key={index}>{instruction}</li>
              ))}
            </ol>
          </article>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/80 pt-5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onMoveToProfessionalSheet}
            className="inline-flex min-h-[44px] items-center rounded-xl bg-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#07131f] hover:bg-[#fbbf24]"
          >
            Saya ingin bicara dengan profesional
          </button>
          <Link
            href="/layanan"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-sky-300/40 px-4 py-2.5 text-sm font-semibold text-sky-200 hover:bg-slate-800"
          >
            Lihat layanan konseling
          </Link>
        </div>

        <button
          type="button"
          onClick={onResetChat}
          className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-600 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
        >
          Mulai sesi baru
        </button>
      </div>
    </section>
  );
}
