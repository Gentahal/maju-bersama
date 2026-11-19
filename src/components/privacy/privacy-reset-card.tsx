"use client";

import { useState } from "react";
import { useSessionStore } from "@/store/session-store";
import { DeleteDataDialog } from "./delete-data-dialog";

export function PrivacyResetCard() {
  const messageCount = useSessionStore((s) => s.messages.length);
  const hasConsented = useSessionStore((s) => s.hasConsented);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <section aria-labelledby="privasi-kontrol-title" className="card-elevated">
      <h2 id="privasi-kontrol-title" className="t-h3">
        Data dan kendalimu
      </h2>
      <p
        className="t-body prose-measure mt-2"
        style={{ color: "var(--text-secondary)" }}
      >
        Percakapan dan draf lembar cerita hanya ada di memori tab ini. Tidak ada
        database dan tidak ada penyimpanan permanen di browser, jadi semuanya
        hilang saat tab ditutup.
      </p>
      <p className="t-meta mt-2">
        Status sesi: {hasConsented ? "persetujuan aktif" : "belum mulai"} ·{" "}
        <span className="tnum">{Math.max(0, messageCount - 1)}</span> pesan di
        memori tab
      </p>

      <div className="mt-4">
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="btn btn-danger w-full sm:w-auto"
        >
          Hapus semua data
        </button>
      </div>

      <DeleteDataDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  );
}
