"use client";

import Link from "next/link";
import selfCareSteps from "@/data/self-care-steps.json";
import type { TriageResult } from "@/lib/schemas/triage";
import { AmbientBubbles } from "@/components/layout/ambient-bubbles";
import { BreathingCircle } from "./breathing-circle";

interface SelfCarePanelProps {
  triageResult: TriageResult;
  onMoveToProfessionalSheet: () => void;
  onResetChat: () => void;
}

/**
 * DESIGN 9.4 — tiga keluaran dengan gaya yang sama. Tidak ada warna
 * "tingkat keparahan", tidak ada skor. Satu aksi utama amber per layar.
 */
export function SelfCarePanel({
  triageResult,
  onMoveToProfessionalSheet,
  onResetChat,
}: SelfCarePanelProps) {
  const selectedIds = new Set(triageResult.langkah_mandiri_ids);
  let matchedSteps = selfCareSteps.filter((step) => selectedIds.has(step.id));
  if (matchedSteps.length === 0) {
    matchedSteps = selfCareSteps.slice(0, 3);
  }
  const visibleSteps = matchedSteps.slice(0, 3);
  const includesBreathingStep = visibleSteps.some(
    (step) => step.id === "pernapasan-kotak-4-4-4",
  );

  return (
    <div className="stack-6">
      <AmbientBubbles />

      <section>
        <h1 id="konten-utama" tabIndex={-1} className="t-h1 prose-measure">
          Beberapa langkah kecil yang bisa dicoba sekarang.
        </h1>
        <p
          className="t-body-lg prose-measure mt-3"
          style={{ color: "var(--text-secondary)" }}
        >
          {triageResult.ringkasan_satu_kalimat}
        </p>
      </section>

      <section aria-labelledby="langkah-mandiri-title" className="stack-4">
        <h2 id="langkah-mandiri-title" className="t-h3">
          Pilih satu untuk dimulai
        </h2>

        <ul
          role="list"
          className="stack-4"
          style={{ listStyle: "none", padding: 0, margin: 0 }}
        >
          {visibleSteps.map((step) => (
            <li key={step.id} className="glass card">
              <p className="t-meta tnum">
                {step.kategori} · {step.durasi}
              </p>
              <h3 className="t-h3 mt-1">{step.judul}</h3>
              <p
                className="t-body mt-1"
                style={{ color: "var(--text-secondary)" }}
              >
                {step.ringkasan}
              </p>
              <ol
                className="t-body mt-3 list-decimal space-y-1.5 pl-5"
                style={{ color: "var(--text-secondary)" }}
              >
                {step.langkah.map((instruction, index) => (
                  <li key={index}>{instruction}</li>
                ))}
              </ol>
              {step.id === "pernapasan-kotak-4-4-4" && (
                <div
                  className="mt-4"
                  style={{
                    borderTop: "1px solid var(--line)",
                    paddingTop: "1rem",
                  }}
                >
                  <BreathingCircle />
                </div>
              )}
            </li>
          ))}
        </ul>

        {!includesBreathingStep && (
          <div className="glass card">
            <h3 className="t-h3">Latihan napas singkat</h3>
            <p
              className="t-body mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Jika tubuh terasa tegang, coba ikuti ritme pernapasan kotak 4-4-4-4
              di bawah ini.
            </p>
            <BreathingCircle />
          </div>
        )}
      </section>

      <div
        className="flex flex-wrap items-center gap-3"
        style={{ borderTop: "1px solid var(--line)", paddingTop: "1.5rem" }}
      >
        <button
          type="button"
          onClick={onMoveToProfessionalSheet}
          className="btn btn-primary"
        >
          Siapkan ceritamu
        </button>
        <Link href="/layanan" className="btn btn-secondary">
          Lihat layanan yang cocok
        </Link>
        <button type="button" onClick={onResetChat} className="btn-text">
          Mulai sesi baru
        </button>
      </div>
    </div>
  );
}
