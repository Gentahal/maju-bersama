"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useSessionStore } from "@/store/session-store";

/**
 * DESIGN 9.2 (F6) — panel bantuan krisis statis di klien.
 * Isi panel ditulis di kode, tidak dari API, sehingga tetap bekerja
 * saat jaringan atau backend mati. Satu ketukan dari header.
 */
export function HelpSheet() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = useSessionStore((s) => s.emergencyDialogOpen);
  const setOpen = useSessionStore((s) => s.setEmergencyDialogOpen);
  const crisisSignal = useSessionStore((s) => s.crisisSignal);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => setOpen(false);
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [setOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="panel-bantuan-title"
      className="jc-sheet modal-crisis"
    >
      <div className="sheet-body">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: "var(--warm-peach)",
                border: "1.5px solid var(--border-dark)",
                boxShadow: "var(--shadow-xs)",
                color: "var(--text-primary)",
              }}
              aria-hidden="true"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
              </svg>
            </div>

            <div>
              <span
                className="chip chip-success mb-1.5 px-2.5 py-0.5 text-[0.75rem]"
                style={{ boxShadow: "1.5px 1.5px 0px #2d2a26" }}
              >
                Bebas Pulsa &amp; Resmi Nasional · 24 Jam
              </span>
              <h2 id="panel-bantuan-title" className="t-h2 font-bold">
                {crisisSignal === "explicit"
                  ? "Kamu tidak harus melewati ini sendirian."
                  : "Layanan Darurat Krisis (24 Jam)"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="btn btn-secondary btn-sm shrink-0 rounded-xl"
          >
            Tutup
          </button>
        </div>

        <p
          className="t-body prose-measure"
          style={{ color: "var(--text-secondary)" }}
        >
          Jika kamu merasa dalam situasi yang sangat berat atau butuh teman
          bicara terlatih sekarang juga, saluran darurat resmi di bawah ini siap
          mendengarkanmu 24 jam.
        </p>

        {/* Kartu Kontak Krisis Utama Healing119 */}
        <div
          className="space-y-4 rounded-2xl p-4 sm:p-5"
          style={{
            backgroundColor: "var(--surface)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <a
            href="tel:119"
            className="btn min-h-[64px] w-full justify-between rounded-2xl p-3.5 text-left sm:p-4"
            style={{
              backgroundColor: "var(--warm-peach)",
              border: "1.5px solid var(--border-dark)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <span className="flex items-center gap-3 sm:gap-3.5">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11"
                style={{
                  backgroundColor: "var(--surface)",
                  border: "1.5px solid var(--border-dark)",
                }}
                aria-hidden="true"
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </span>
              <span>
                <span className="block text-[0.9375rem] font-bold leading-tight text-[#2D2A26]">
                  Telepon Hotline Healing119 (Bebas Pulsa)
                </span>
                <span className="mt-0.5 block text-[0.75rem] font-semibold text-[#2D2A26]">
                  Tekan 119 kemudian pilih ekstensi 8 untuk konseling
                </span>
              </span>
            </span>

            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="hidden shrink-0 min-[400px]:block"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </a>

          <div
            className="grid grid-cols-1 gap-2.5 pt-3 sm:grid-cols-2"
            style={{ borderTop: "1px solid var(--line-soft)" }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 text-[0.8125rem]"
              style={{
                backgroundColor: "var(--bg-light)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <span style={{ color: "var(--text-secondary)" }}>
                Kanal Web Chat Resmi:
              </span>
              <a
                href="https://healing119.id"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold underline underline-offset-4"
                style={{ color: "var(--text-primary)" }}
              >
                <span>healing119.id</span>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 text-[0.8125rem]"
              style={{
                backgroundColor: "var(--bg-light)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <span style={{ color: "var(--text-secondary)" }}>
                Layanan Darurat Umum:
              </span>
              <a
                href="tel:112"
                className="font-bold underline underline-offset-4"
                style={{ color: "var(--text-primary)" }}
              >
                112 (Polisi / Ambulans)
              </a>
            </div>
          </div>
        </div>

        {/* Tip Penenang & Orang Terdekat */}
        <div
          className="rounded-2xl p-4 text-[0.8125rem] leading-relaxed"
          style={{
            backgroundColor: "var(--surface)",
            border: "1.5px solid var(--border-dark)",
            color: "var(--text-secondary)",
          }}
        >
          <strong className="font-bold text-[#2D2A26]">
            Langkah awal menenangkan diri &amp; orang terdekat:
          </strong>{" "}
          Atur napas perlahan, basuh wajah dengan air dingin, dan jangan sungkan
          menghubungi teman sekamar, keluarga, atau dosen wali di kampus untuk
          menemanimu secara langsung.
        </div>

        <Link
          href="/layanan?kebutuhan=butuh_segera"
          className="btn btn-secondary rounded-xl"
          onClick={() => dialogRef.current?.close()}
        >
          Lihat layanan darurat &amp; konseling terdekat
        </Link>
      </div>
    </dialog>
  );
}
