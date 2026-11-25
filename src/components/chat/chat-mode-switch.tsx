"use client";

export type ChatMode = "vn" | "text";

/**
 * Pilihan cara ngobrol di layar kecil (mobile): voice note atau ketik.
 * Mode voice note menyembunyikan isi pesan; mode ketik menampilkannya.
 * Tidak dipakai di layar lebar (kolom chat selalu terlihat).
 */
export function ChatModeSwitch({
  mode,
  onChange,
}: {
  mode: ChatMode | null;
  onChange: (mode: ChatMode) => void;
}) {
  const options: Array<{ id: ChatMode; label: string; hint: string }> = [
    { id: "vn", label: "Voice note", hint: "Bicara, pesan tidak ditampilkan" },
    { id: "text", label: "Ketik", hint: "Tulis dan baca pesan" },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Pilih cara ngobrol dengan Lira"
      className="flex flex-col gap-2 pt-3 md:hidden"
      style={{ borderTop: "1px solid var(--line-soft)" }}
    >
      <p className="text-center text-xs font-bold text-[#2D2A26]">
        {mode === null
          ? "Mau ngobrol dengan Lira pakai apa?"
          : "Cara ngobrol"}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {options.map((opt) => {
          const selected = mode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.id)}
              className="flex min-h-[52px] flex-col items-center justify-center rounded-xl px-2 py-1.5 text-center transition"
              style={{
                backgroundColor: selected ? "var(--mustard)" : "var(--surface)",
                border: "1.5px solid var(--border-dark)",
                boxShadow: selected ? "2px 2px 0px #2D2A26" : "none",
              }}
            >
              <span className="text-[0.875rem] font-bold text-[#2D2A26]">
                {opt.label}
              </span>
              <span
                className="text-[0.6875rem] leading-tight"
                style={{ color: "var(--text-secondary)" }}
              >
                {opt.hint}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
