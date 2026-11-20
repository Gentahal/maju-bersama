"use client";

import { useState } from "react";
import { useSessionStore } from "@/store/session-store";
import { DeleteDataDialog } from "./delete-data-dialog";

export function PrivacyResetCard() {
  const connectedUser = useSessionStore((s) => s.connectedUser);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <section aria-labelledby="privasi-kontrol-title" className="card-elevated">
      <h2 id="privasi-kontrol-title" className="t-h3">
        Hapus Data
      </h2>
      <p
        className="t-body prose-measure mt-1.5"
        style={{ color: "var(--text-secondary)" }}
      >
        {connectedUser
          ? `Kamu masuk sebagai ${connectedUser.name}. Menghapus data akan membersihkan sesi ini beserta seluruh riwayat akunmu.`
          : "Menghapus data akan langsung membersihkan seluruh percakapan dan lembar cerita di sesi ini."}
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
