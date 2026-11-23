"use client";

import type { SupportNeed } from "@/lib/schemas/triage";

/**
 * PRD v1.6 — Pengguna memilih apakah ingin didengar saja atau butuh saran.
 * Muncul setelah pengguna bercerita sekali dan bisa diubah kapan saja dari header chat.
 */
export function SupportNeedPicker({
  onSelect,
  onDismiss,
  disabled = false,
}: {
  onSelect: (need: SupportNeed) => void;
  onDismiss: () => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-labelledby="pilih-kebutuhan-label"
      className="rounded-2xl p-3.5"
      style={{
        backgroundColor: "var(--bg-light)",
        border: "1.5px solid var(--border-dark)",
      }}
    >
      <p id="pilih-kebutuhan-label" className="text-sm font-semibold text-[#2D2A26]">
        Saat ini kamu lebih butuh yang mana?
      </p>
      <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
        Bisa diubah kapan saja. Lira akan menyesuaikan cara menanggapi.
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onSelect("didengar")}
          className="btn btn-secondary btn-sm rounded-full"
        >
          Didengar saja
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onSelect("solusi")}
          className="btn btn-secondary btn-sm rounded-full"
        >
          Butuh saran
        </button>
        <button type="button" onClick={onDismiss} className="btn-text text-sm">
          Belum tahu
        </button>
      </div>
    </div>
  );
}
