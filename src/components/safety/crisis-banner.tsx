"use client";

import { useSessionStore } from "@/store/session-store";

/**
 * PRD 0.4 & 7.1 #3:
 * Sinyal ambigu memicu tampilan cek-kondisi yang lembut dan tombol bantuan
 * yang lebih menonjol tanpa langsung memutus layar dengan popup penuh.
 */
export function CrisisBanner() {
  const crisisSignal = useSessionStore((s) => s.crisisSignal);
  const setEmergencyDialogOpen = useSessionStore(
    (s) => s.setEmergencyDialogOpen,
  );

  if (crisisSignal !== "ambiguous") return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-rose-300/45 bg-rose-950/40 p-4 text-slate-100"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-rose-200">
            Cek kondisi sebentar, ya
          </p>
          <p className="text-sm text-slate-200">
            Apa yang kamu tulis terdengar cukup berat. Kalau saat ini kamu
            merasa tidak aman atau ingin berbicara langsung dengan manusia
            terlatih, akses bantuan tersedia kapan saja.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEmergencyDialogOpen(true)}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#fb7185] px-4 py-2 text-sm font-bold text-[#07131f] hover:bg-[#fda4af]"
        >
          Buka Bantuan Sekarang
        </button>
      </div>
    </aside>
  );
}
