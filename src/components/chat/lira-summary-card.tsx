"use client";

import type { TriageResult } from "@/lib/schemas/triage";
import { DOMAIN_LABELS } from "@/lib/ai/domain-knowledge";

/**
 * Ringkasan akhir dari Lira (PRD v1.6): poin pembahasan dengan kata-kata pengguna
 * dan validasi hangat. Tidak pernah menampilkan label jenis stres, skor, atau istilah klinis.
 */
export function LiraSummaryCard({ triageResult }: { triageResult: TriageResult }) {
  const points =
    triageResult.poin_pembahasan.length > 0
      ? triageResult.poin_pembahasan
      : [triageResult.ringkasan_satu_kalimat];
  const topics = triageResult.domain
    .map((id) => DOMAIN_LABELS[id])
    .filter(Boolean);

  return (
    <section
      aria-labelledby="ringkasan-lira-heading"
      className="card-elevated stack-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="ringkasan-lira-heading" className="t-h3">
          Ringkasan dari Lira
        </h2>
        {topics.length > 0 && (
          <ul
            className="flex flex-wrap gap-1.5"
            aria-label="Topik yang kamu ceritakan"
            style={{ listStyle: "none", padding: 0, margin: 0 }}
          >
            {topics.map((t) => (
              <li key={t} className="chip px-2.5 py-0.5 text-[0.75rem]">
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>

      {triageResult.kesimpulan && (
        <p className="t-body-lg prose-measure font-medium text-[#2D2A26]">
          {triageResult.kesimpulan}
        </p>
      )}

      <div>
        <p className="t-label mb-2">Yang sudah kamu ceritakan</p>
        <ul
          className="list-disc space-y-1.5 pl-5 t-body prose-measure"
          style={{ color: "var(--text-secondary)" }}
        >
          {points.map((p, idx) => (
            <li key={idx}>{p}</li>
          ))}
        </ul>
      </div>

      {triageResult.validasi && (
        <blockquote
          className="paper-quote prose-measure rounded-2xl p-4 t-body"
          style={{
            backgroundColor: "var(--bg-light)",
            borderLeft: "3px solid var(--soft-blue)",
          }}
        >
          {triageResult.validasi}
        </blockquote>
      )}
    </section>
  );
}
