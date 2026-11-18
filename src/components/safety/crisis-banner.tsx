"use client";

import { useSessionStore } from "@/store/session-store";

/**
 * PRD 7.1 #3 — sinyal ambigu memicu cek-kondisi yang lembut, tanpa
 * memutus layar dengan popup penuh. Coral hanya untuk bantuan (DESIGN 5.1).
 */
export function CrisisBanner() {
  const crisisSignal = useSessionStore((s) => s.crisisSignal);
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);

  if (crisisSignal !== "ambiguous") return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      className="status-note"
      style={{ borderColor: "rgba(255,154,139,0.45)" }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="t-label">Cek kondisi sebentar, ya</p>
          <p
            className="t-body mt-1"
            style={{ color: "var(--text-secondary)" }}
          >
            Yang kamu tulis terdengar berat. Kalau sekarang kamu merasa tidak
            aman, ada orang terlatih yang bisa diajak bicara.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="btn btn-help shrink-0"
        >
          Bantuan sekarang
        </button>
      </div>
    </aside>
  );
}
