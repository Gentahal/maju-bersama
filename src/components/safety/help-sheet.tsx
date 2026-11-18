"use client";

import { useEffect, useRef } from "react";
import { useSessionStore } from "@/store/session-store";

/**
 * DESIGN 9.2 (F6) — panel bantuan statis di klien.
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
      className="jc-sheet"
    >
      <div className="sheet-body">
        <div className="flex items-start justify-between gap-4">
          <h2 id="panel-bantuan-title" className="t-h2">
            {crisisSignal === "explicit"
              ? "Kamu tidak harus melewati ini sendirian."
              : "Bantuan sekarang"}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="btn btn-secondary btn-sm shrink-0"
          >
            Tutup
          </button>
        </div>

        <p className="t-body prose-measure" style={{ color: "var(--text-secondary)" }}>
          Ada orang terlatih yang bisa diajak bicara sekarang. Hubungi
          Healing119 atau orang terdekat. Jika kamu dalam bahaya langsung,
          hubungi layanan gawat darurat setempat.
        </p>

        <div
          className="card"
          style={{ border: "1px solid rgba(255,154,139,0.45)" }}
        >
          <h3 className="t-h3">Healing119 (Kementerian Kesehatan RI)</h3>
          <p
            className="t-meta mt-1"
            style={{ color: "var(--text-secondary)" }}
          >
            Layanan dukungan psikologis awal resmi lewat telepon dan daring.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href="tel:119" className="btn btn-help">
              Telepon Healing119 (119 ekstensi 8)
            </a>
            <a
              href="https://healing119.id"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              Buka healing119.id
            </a>
          </div>
        </div>

        <div className="card" style={{ border: "1px solid var(--line)" }}>
          <h3 className="t-h3">Orang terdekat dan layanan gawat darurat</h3>
          <ul
            className="t-body mt-2 space-y-2 pl-5"
            style={{ color: "var(--text-secondary)", listStyle: "disc" }}
          >
            <li>
              Hubungi 112 atau IGD rumah sakit terdekat bila ada risiko bahaya
              fisik mendesak.
            </li>
            <li>
              Hubungi teman sekamar, keluarga, atau dosen wali yang kamu percaya
              supaya ada yang menemani secara langsung.
            </li>
          </ul>
        </div>

        <a
          href="/layanan?kebutuhan=butuh_segera"
          className="btn btn-secondary"
          onClick={() => dialogRef.current?.close()}
        >
          Lihat layanan yang bisa dihubungi sekarang
        </a>
      </div>
    </dialog>
  );
}
