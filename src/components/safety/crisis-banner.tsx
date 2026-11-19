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
      className="status-note status-note--crisis"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "var(--warm-peach)",
              border: "1.5px solid var(--border-dark)",
              boxShadow: "1.5px 1.5px 0px #2d2a26",
              color: "var(--text-primary)",
            }}
            aria-hidden="true"
          >
            <svg
              width="18"
              height="18"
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
            <p className="t-label">Cek kondisi sebentar, ya</p>
            <p
              className="t-body mt-0.5"
              style={{ color: "var(--text-secondary)" }}
            >
              Yang kamu tulis terdengar berat. Kalau sekarang kamu merasa tidak
              aman, ada orang terlatih yang bisa diajak bicara.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="btn btn-help w-full shrink-0 sm:w-auto"
        >
          Bantuan sekarang
        </button>
      </div>
    </aside>
  );
}
