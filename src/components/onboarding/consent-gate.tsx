"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSessionStore } from "@/store/session-store";

/**
 * Hero Onboarding Beranda — Tata letak dua kolom Warm Editorial & Soft Neo-Brutalism:
 * Kolom kiri: badge status, headline editorial, pengantar, dan 3 pilar transparansi F1.
 * Kolom kanan: kartu persetujuan 18+, satu CTA utama mustard, tautan sekunder, & jalur <18.
 */
export function ConsentGate({
  providerLabel,
  isLocalAi,
}: {
  providerLabel: string;
  isLocalAi: boolean;
}) {
  const router = useRouter();
  const hasConsented = useSessionStore((s) => s.hasConsented);
  const ageStatus = useSessionStore((s) => s.ageStatus);
  const acceptOnboarding = useSessionStore((s) => s.acceptOnboarding);
  const markUnder18 = useSessionStore((s) => s.markUnder18);
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);

  const [ageConfirmed, setAgeConfirmed] = useState(hasConsented);
  const [dataConfirmed, setDataConfirmed] = useState(hasConsented);
  const [showUnder18, setShowUnder18] = useState(ageStatus === "under_18");

  const canStart = ageConfirmed && dataConfirmed;

  const handleStart = () => {
    if (!canStart) return;
    acceptOnboarding();
    router.push("/cerita");
  };

  const handleToggleUnder18 = () => {
    setShowUnder18((prev) => {
      const next = !prev;
      if (next) {
        markUnder18();
        setAgeConfirmed(false);
      }
      return next;
    });
  };

  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
      {/* Kolom Kiri: Headline, Nilai Utama, dan 3 Pilar Transparansi (7 Kolom) */}
      <section className="min-w-0 space-y-6 lg:col-span-7">
        <div
          className="chip chip-ai max-w-full px-3.5 py-1.5 text-[0.8125rem] font-bold"
          style={{ boxShadow: "var(--shadow-xs)" }}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: "var(--border-dark)" }}
            aria-hidden="true"
          />
          <span>Tanpa Akun • Tanpa Jejak • Ramah Beban Pikiran</span>
        </div>

        <h1
          id="konten-utama"
          tabIndex={-1}
          className="text-balance font-bold tracking-tight"
          style={{
            fontFamily: "var(--font-serif-editorial)",
            fontSize: "clamp(2rem, 1.35rem + 2.1vw, 2.75rem)",
            lineHeight: 1.15,
            color: "var(--text-primary)",
          }}
        >
          Tidak apa-apa kalau belum tahu mulai dari mana.
        </h1>

        <p
          className="t-body-lg max-w-xl"
          style={{ color: "var(--text-secondary)" }}
        >
          Ceritakan pelan-pelan. Jembatan Curhat membantumu menamai apa yang
          dirasakan, merapikannya ke dalam lembar ringkas, lalu menghubungkanmu
          ke konselor atau faskes BPJS terdekat tanpa penghakiman.
        </p>

        {/* 3 Pilar Transparansi PRD F1 — Horizontal ringkas di mobile, 3 kolom vertikal di sm+ */}
        <div className="grid grid-cols-1 gap-3.5 pt-2 sm:grid-cols-3 sm:gap-4">
          <div className="card flex items-start gap-3.5 bg-[#FFFFFF] p-4 sm:flex-col sm:justify-between sm:gap-0 sm:p-5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:mb-3"
              style={{
                backgroundColor: "var(--soft-blue)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0" />
                <path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2
                className="mb-1 text-[0.9375rem] font-bold sm:mb-1.5"
                style={{
                  fontFamily: "var(--font-sans-body)",
                  color: "var(--text-primary)",
                }}
              >
                Mendengar Netral
              </h2>
              <p
                className="text-[0.8125rem] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                Membantu menamai perasaan tanpa interupsi atau nasihat klise.
              </p>
            </div>
          </div>

          <div className="card flex items-start gap-3.5 bg-[#FFFFFF] p-4 sm:flex-col sm:justify-between sm:gap-0 sm:p-5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:mb-3"
              style={{
                backgroundColor: "var(--warm-peach)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="4" y="7" width="16" height="12" rx="3" />
                <path d="M12 3v4" />
                <circle cx="9.5" cy="12.5" r="1" fill="currentColor" />
                <circle cx="14.5" cy="12.5" r="1" fill="currentColor" />
                <path d="M9 16h6" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2
                className="mb-1 text-[0.9375rem] font-bold sm:mb-1.5"
                style={{
                  fontFamily: "var(--font-sans-body)",
                  color: "var(--text-primary)",
                }}
              >
                Bukan Konselor
              </h2>
              <p
                className="text-[0.8125rem] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                Ini AI pendengar, bukan diagnosis klinis atau saran medis.
              </p>
            </div>
          </div>

          <div className="card flex items-start gap-3.5 bg-[#FFFFFF] p-4 sm:flex-col sm:justify-between sm:gap-0 sm:p-5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:mb-3"
              style={{
                backgroundColor: "var(--mint)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2
                className="mb-1 text-[0.9375rem] font-bold sm:mb-1.5"
                style={{
                  fontFamily: "var(--font-sans-body)",
                  color: "var(--text-primary)",
                }}
              >
                Data Milikmu
              </h2>
              <p
                className="text-[0.8125rem] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {isLocalAi
                  ? `Riwayat disimpan di memori browser tab ini; audio tidak diunggah ke server.`
                  : `Riwayat disimpan di memori browsermu dan dapat dihapus seketika.`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Kolom Kanan: Kartu Persetujuan & Pemicu Cerita (5 Kolom) */}
      <section
        aria-labelledby="persetujuan-heading"
        className="min-w-0 lg:col-span-5"
      >
        <div
          className="space-y-6 rounded-3xl p-5 sm:p-8"
          style={{
            backgroundColor: "var(--bg-light)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "5px 5px 0px #2d2a26",
          }}
        >
          <div
            className="pb-4"
            style={{ borderBottom: "1px solid var(--line-soft)" }}
          >
            <h2
              id="persetujuan-heading"
              className="t-h2 font-bold tracking-tight"
            >
              Mulai Percakapan Tenang
            </h2>
            <p className="t-meta mt-1">
              Hanya 5 pertanyaan reflektif tanpa batas waktu terburu-buru.
            </p>
          </div>

          {/* Persetujuan Interaktif (F1) */}
          <div
            className="space-y-2.5 rounded-xl p-4"
            style={{
              backgroundColor: "var(--surface)",
              border: "1.5px solid var(--border-dark)",
            }}
          >
            <label
              className="flex min-h-[44px] cursor-pointer select-none items-start gap-3 py-1"
              htmlFor="cek-usia"
            >
              <input
                id="cek-usia"
                type="checkbox"
                className="check-box"
                checked={ageConfirmed}
                onChange={(e) => setAgeConfirmed(e.target.checked)}
              />
              <span className="text-[0.9375rem] font-medium leading-snug">
                Saya berusia 18 tahun atau lebih.
              </span>
            </label>

            <label
              className="flex min-h-[44px] cursor-pointer select-none items-start gap-3 pt-3"
              style={{ borderTop: "1px solid var(--line-soft)" }}
              htmlFor="cek-data"
            >
              <input
                id="cek-data"
                type="checkbox"
                className="check-box"
                checked={dataConfirmed}
                onChange={(e) => setDataConfirmed(e.target.checked)}
              />
              <span className="text-[0.9375rem] font-medium leading-snug">
                Saya paham sistem ini adalah AI pendengar dan perangkum via{" "}
                {providerLabel}, bukan pengganti konseling psikologis
                profesional.
              </span>
            </label>
          </div>

          {/* Aksi Utama Mustard + Tautan Sekunder */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleStart}
              aria-disabled={!canStart}
              aria-describedby={!canStart ? "persetujuan-syarat" : undefined}
              className="btn btn-primary min-h-[48px] w-full rounded-xl text-base font-bold"
            >
              <span>Mulai Cerita Sekarang</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>

            {!canStart && (
              <p id="persetujuan-syarat" className="t-meta text-center">
                Centang kedua pernyataan di atas untuk mulai bercerita.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-1">
              <Link
                href="/tentang"
                className="btn-text whitespace-nowrap text-[0.8125rem]"
              >
                Etika &amp; Privasi
              </Link>
              <Link
                href="/layanan"
                className="btn-text whitespace-nowrap text-[0.8125rem]"
              >
                Lihat Direktori Layanan
              </Link>
            </div>
          </div>

          <div
            className="pt-2"
            style={{ borderTop: "1px solid var(--line-soft)" }}
          >
            <button
              type="button"
              onClick={handleToggleUnder18}
              aria-expanded={showUnder18}
              className="btn-text text-[0.875rem]"
              style={{ color: "var(--text-secondary)" }}
            >
              Saya belum 18 tahun
            </button>

            {showUnder18 && (
              <div role="status" className="status-note status-note--crisis mt-2">
                <p className="t-body">
                  Percakapan dengan AI ini untuk usia 18 tahun ke atas. Kamu
                  tetap bisa langsung menghubungi bantuan manusia.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    className="btn btn-help w-full sm:w-auto"
                  >
                    Bantuan sekarang
                  </button>
                  <Link
                    href="/layanan"
                    className="btn btn-secondary btn-sm w-full sm:w-auto"
                  >
                    Lihat layanan
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
