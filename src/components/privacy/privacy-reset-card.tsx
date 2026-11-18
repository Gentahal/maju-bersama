"use client";

import { useState } from "react";
import { useSessionStore } from "@/store/session-store";

export function PrivacyResetCard() {
  const clearAllData = useSessionStore((s) => s.clearAllData);
  const messageCount = useSessionStore((s) => s.messages.length);
  const hasConsented = useSessionStore((s) => s.hasConsented);
  const [cleared, setCleared] = useState(false);

  const handleClear = () => {
    clearAllData();
    setCleared(true);
  };

  return (
    <section
      aria-labelledby="privasi-kontrol-title"
      className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/90 p-6"
    >
      <h2
        id="privasi-kontrol-title"
        className="text-xl font-bold text-slate-50"
      >
        Kontrol Privasi &amp; Penghapusan Data (Mode Tamu)
      </h2>
      <p className="mt-2 max-w-[65ch] text-sm text-slate-200">
        Secara bawaan, seluruh percakapan dan draf Lembar Cerita hanya disimpan
        di memori tab aktif (Zustand in-memory store, tanpa database dan tanpa
        penyimpanan permanen browser) dan otomatis hilang saat tab ditutup.
      </p>
      <p className="mt-2 text-xs text-slate-300">
        Status sesi saat ini: {hasConsented ? "Persetujuan aktif" : "Belum mulai"}{" "}
        · {Math.max(0, messageCount - 1)} pesan tersimpan di memori tab.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex min-h-[44px] items-center rounded-xl bg-[#fb7185] px-5 py-2.5 text-sm font-bold text-[#07131f] hover:bg-[#fda4af]"
        >
          Hapus semua data
        </button>
        {cleared && (
          <span role="status" className="text-sm font-medium text-emerald-300">
            Seluruh riwayat percakapan, hasil triage, dan draf cerita di memori
            tab telah dihapus.
          </span>
        )}
      </div>
    </section>
  );
}
