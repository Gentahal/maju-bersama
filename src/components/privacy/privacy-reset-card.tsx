"use client";

import { useState } from "react";
import { useSessionStore } from "@/store/session-store";
import { DeleteDataDialog } from "./delete-data-dialog";

export function PrivacyResetCard() {
  const messageCount = useSessionStore((s) => s.messages.length);
  const hasConsented = useSessionStore((s) => s.hasConsented);
  const connectedUser = useSessionStore((s) => s.connectedUser);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <section aria-labelledby="privasi-kontrol-title" className="card-elevated">
      <h2 id="privasi-kontrol-title" className="t-h3">
        Data dan kendalimu (Hak untuk Dihapus · UU PDP)
      </h2>
      <p
        className="t-body prose-measure mt-2"
        style={{ color: "var(--text-secondary)" }}
      >
        Pada <strong>Mode Tamu</strong>, percakapan dan draf lembar cerita hanya
        ada di memori tab ini dan hilang saat tab ditutup. Pada{" "}
        <strong>Mode Terhubung</strong>, menekan tombol hapus di bawah akan
        menghapus akun beserta seluruh riwayat Check-in dan Tiket Konseling dari
        penyimpanan server (<code>onDelete: Cascade</code>).
      </p>
      <p className="t-meta mt-2">
        Mode aktif:{" "}
        <strong>
          {connectedUser
            ? `Terhubung (${connectedUser.name} · ${connectedUser.role})`
            : "Tamu (Anonim)"}
        </strong>{" "}
        · Status sesi: {hasConsented ? "persetujuan aktif" : "belum mulai"} ·{" "}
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
