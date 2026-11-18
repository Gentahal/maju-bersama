"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useSessionStore } from "@/store/session-store";

/**
 * F6: Bantuan Sekarang (Safety Layer)
 * - 100% static client-side: remains functional even when API/network fails (PRD F6).
 * - Uses native <dialog> via showModal() per modern-web-guidance `dialog` rules.
 */
export function EmergencyDock() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const emergencyDialogOpen = useSessionStore((s) => s.emergencyDialogOpen);
  const setEmergencyDialogOpen = useSessionStore(
    (s) => s.setEmergencyDialogOpen,
  );
  const crisisSignal = useSessionStore((s) => s.crisisSignal);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (emergencyDialogOpen && !dialog.open) {
      dialog.showModal();
    } else if (!emergencyDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [emergencyDialogOpen]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    setEmergencyDialogOpen(false);
  };

  return (
    <>
      <div className="fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
        <button
          type="button"
          onClick={() => setEmergencyDialogOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-rose-200/80 bg-[#fb7185] px-5 py-3 text-sm font-bold text-[#07131f] shadow-lg shadow-rose-950/50 transition-colors hover:bg-[#fda4af]"
        >
          <span aria-hidden="true">!</span>
          <span>Butuh bantuan sekarang?</span>
        </button>
      </div>

      <dialog
        ref={dialogRef}
        onClose={handleClose}
        aria-labelledby="f6-dialog-title"
        className="jc-dialog w-[calc(100vw-2rem)] max-w-xl rounded-2xl border border-rose-300/40 bg-[#0b1d30] p-0 text-slate-100 shadow-2xl"
      >
        <div className="flex flex-col gap-4 overflow-y-auto p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-rose-300 uppercase">
                Lapisan Keselamatan · Akses Satu Ketukan
              </p>
              <h2
                id="f6-dialog-title"
                className="mt-1 text-xl font-bold text-slate-50"
              >
                {crisisSignal === "explicit"
                  ? "Kamu tidak harus melewati momen berat ini sendirian"
                  : "Bantuan darurat dan dukungan langsung"}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Tutup panel bantuan sekarang"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-500/70 bg-slate-800/80 px-3 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            >
              Tutup
            </button>
          </div>

          <p className="text-base text-slate-200">
            Jika kamu merasa tidak aman, ada dorongan menyakiti diri, atau butuh
            berbicara dengan manusia terlatih saat ini juga, silakan hubungi
            saluran di bawah ini tanpa perlu mendaftar.
          </p>

          <div className="grid gap-3">
            <div className="rounded-xl border border-rose-300/35 bg-rose-950/35 p-4">
              <h3 className="text-base font-bold text-rose-100">
                Healing119.id (Kementerian Kesehatan RI)
              </h3>
              <p className="mt-1 text-sm text-slate-200">
                Layanan dukungan psikologis awal resmi via telepon dan layanan
                daring.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href="tel:119"
                  autoFocus
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-[#fb7185] px-4 py-2 text-sm font-bold text-[#07131f] hover:bg-[#fda4af]"
                >
                  Telepon 119 (pilih ekstensi 8)
                </a>
                <a
                  href="https://healing119.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-rose-300/50 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-rose-100 hover:bg-slate-800"
                >
                  Buka healing119.id
                </a>
              </div>
              <p className="mt-2 text-xs text-slate-300">
                Catatan tim: verifikasi ulang nomor &amp; ketersediaan WhatsApp
                pada situs resmi Kemenkes sebelum rilis publik.
              </p>
            </div>

            <div className="rounded-xl border border-sky-200/20 bg-slate-900/65 p-4">
              <h3 className="text-base font-semibold text-slate-100">
                Layanan Gawat Darurat atau Orang Terdekat
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-200">
                <li>
                  Hubungi <strong>112</strong> / IGD rumah sakit terdekat bila
                  ada risiko bahaya fisik mendesak.
                </li>
                <li>
                  Hubungi teman sekamar, keluarga, atau dosen wali/konselor yang
                  kamu percaya agar ada yang menemani secara langsung.
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/80 pt-3">
            <Link
              href="/layanan?kebutuhan=butuh_segera"
              onClick={() => dialogRef.current?.close()}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-sky-300/40 bg-sky-950/70 px-4 py-2 text-sm font-semibold text-sky-200 hover:bg-sky-900/70"
            >
              Lihat Peta Layanan Darurat &amp; Kampus
            </Link>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              Saya mengerti
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
