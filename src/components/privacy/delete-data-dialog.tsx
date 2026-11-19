"use client";

import { useEffect, useRef } from "react";
import { useSessionStore } from "@/store/session-store";

/**
 * DESIGN 9.7 — dialog konfirmasi hapus.
 * Judul menyebut persis apa yang dihapus. "Batal" adalah fokus awal,
 * dan fokus dikembalikan ke pemicu saat dialog ditutup (native <dialog>).
 */
export function DeleteDataDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const clearAllData = useSessionStore((s) => s.clearAllData);
  const connectedUser = useSessionStore((s) => s.connectedUser);

  const handleConfirmErase = async () => {
    if (connectedUser) {
      await fetch("/api/auth/session?action=erase", { method: "DELETE" }).catch(
        () => undefined,
      );
    }
    clearAllData();
    dialogRef.current?.close();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="hapus-data-title"
      aria-describedby="hapus-data-desc"
      className="jc-sheet modal-delete"
    >
      <div className="sheet-body">
        <h2 id="hapus-data-title" className="t-h2">
          Hapus semua data?
        </h2>
        <p
          id="hapus-data-desc"
          className="t-body"
          style={{ color: "var(--text-secondary)" }}
        >
          Yang dihapus: riwayat percakapan (termasuk pesan suara di sesi ini),
          hasil ringkasan, isi lembar cerita, dan pilihan yang kamu isi di sesi
          ini. Setelah dihapus, data tidak bisa dikembalikan.
        </p>
        <div className="mt-2 flex flex-col-reverse gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            className="btn btn-secondary w-full sm:w-auto"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmErase()}
            className="btn btn-danger w-full sm:w-auto"
          >
            Hapus semua data
          </button>
        </div>
      </div>
    </dialog>
  );
}
