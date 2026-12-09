"use client";

import type { SupportNeed } from "@/lib/schemas/triage";

const MODES: Array<{ value: SupportNeed; label: string; hint: string }> = [
  { value: "didengar", label: "Dengerin", hint: "Lira hanya mendengarkan" },
  { value: "seimbang", label: "Seimbang", hint: "Didengar sambil dibantu" },
  { value: "solusi", label: "Solusi", hint: "Fokus mencari jalan keluar" },
];

/**
 * Indikator fleksibilitas Lira: Dengerin · Seimbang · Solusi.
 * Pilihan awal hanyalah titik mulai; Lira bisa beralih otomatis bila pengguna meminta saran,
 * dan pengguna selalu bisa menggesernya sendiri atau mengembalikannya.
 */
export function SupportModeSwitch({
  value,
  autoSwitchedFrom,
  onChange,
  onUndo,
  disabled = false,
}: {
  value: SupportNeed;
  autoSwitchedFrom: SupportNeed | null;
  onChange: (next: SupportNeed) => void;
  onUndo: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="mt-1.5 space-y-1.5">
      <div
        role="radiogroup"
        aria-label="Mode Lira"
        className="inline-flex items-center gap-1 rounded-full p-0.5"
        style={{
          backgroundColor: "var(--surface)",
          border: "1.5px solid var(--border-dark)",
        }}
      >
        {MODES.map((mode) => {
          const selected = value === mode.value;
          return (
            <button
              key={mode.value}
              type="button"
              role="radio"
              aria-checked={selected}
              title={mode.hint}
              disabled={disabled}
              onClick={() => onChange(mode.value)}
              className="min-h-[30px] rounded-full px-2.5 text-[0.72rem] font-bold text-[#2D2A26] transition"
              style={{
                backgroundColor: selected ? "var(--mustard)" : "transparent",
              }}
            >
              {mode.label}
            </button>
          );
        })}
      </div>

      {autoSwitchedFrom && (
        <p
          role="status"
          className="text-xs"
          style={{ color: "var(--text-secondary)" }}
        >
          {value === "didengar"
            ? "Oke, Lira kembali mendengarkan."
            : "Lira sekarang juga membantu mencari jalan keluar."}{" "}
          <button type="button" onClick={onUndo} className="link-quiet text-xs">
            {value === "didengar" ? "Bantu cari solusi lagi" : "Kembali dengerin aja"}
          </button>
        </p>
      )}
    </div>
  );
}
