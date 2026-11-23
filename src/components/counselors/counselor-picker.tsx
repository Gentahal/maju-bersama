"use client";

import {
  matchCounselors,
  type ConsultMode,
  type CounselorProfile,
} from "@/lib/counselors/directory";

export function CounselorBadge({ profile }: { profile: CounselorProfile }) {
  return profile.isSimulasi ? (
    <span
      className="chip px-2 py-0.5 text-[0.6875rem] font-bold"
      style={{ backgroundColor: "var(--mustard)" }}
      title="Profil contoh untuk demonstrasi, bukan psikolog sungguhan"
    >
      Profil simulasi
    </span>
  ) : (
    <span
      className="chip px-2 py-0.5 text-[0.6875rem] font-bold"
      style={{ backgroundColor: "var(--mint)" }}
    >
      SIPP {profile.sipp}
    </span>
  );
}

/**
 * PRD v1.6 — Pengguna memilih psikolog/konselor yang direkomendasikan berdasarkan topik ceritanya.
 * Rekomendasi memakai aturan transparan (keahlian, mode, biaya) dan selalu menampilkan alasannya.
 */
export function CounselorPicker({
  domains,
  mode,
  onModeChange,
  selectedId,
  onSelect,
}: {
  domains: ReadonlyArray<string>;
  mode: ConsultMode;
  onModeChange: (mode: ConsultMode) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const matches = matchCounselors({ domains, mode, limit: 3 });

  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="mb-1.5 text-xs font-bold text-[#2D2A26]">
          Mau konsultasi lewat apa?
        </legend>
        <div className="flex flex-wrap gap-2">
          {(["daring", "luring"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => onModeChange(m)}
              className="chip-filter btn-sm rounded-full px-3 py-1.5 text-xs"
            >
              {m === "daring" ? "Daring (lanjut via WhatsApp)" : "Tatap muka"}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-xs font-bold text-[#2D2A26]">
          Pilih psikolog / konselor
        </legend>

        {matches.map(({ profile, reasons }) => {
          const checked = selectedId === profile.id;
          return (
            <label
              key={profile.id}
              className="flex cursor-pointer items-start gap-3 rounded-xl bg-[#FFFFFF] p-3"
              style={{
                border: checked
                  ? "2px solid var(--border-dark)"
                  : "1px solid rgba(45, 42, 38, 0.25)",
              }}
            >
              <input
                type="radio"
                name="pilih-konselor"
                checked={checked}
                onChange={() => onSelect(profile.id)}
                className="mt-1 shrink-0"
              />
              <span className="min-w-0 flex-1 space-y-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[0.875rem] font-bold text-[#2D2A26]">
                    {profile.nama}, {profile.gelar}
                  </span>
                  <CounselorBadge profile={profile} />
                </span>
                <span
                  className="block text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {profile.pendekatan}
                </span>
                {reasons.length > 0 && (
                  <span className="block text-xs font-semibold text-[#1D5564]">
                    Cocok karena: {reasons.join(" · ")}
                  </span>
                )}
                <span
                  className="block text-[0.6875rem]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {profile.kota} · {profile.jadwal}
                </span>
              </span>
            </label>
          );
        })}

        {matches.length === 0 && (
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Belum ada profil yang melayani mode ini. Kamu tetap bisa mengirim ke
            antrean umum.
          </p>
        )}

        <label
          className="flex cursor-pointer items-start gap-3 rounded-xl bg-[#FFFFFF] p-3"
          style={{
            border:
              selectedId === null
                ? "2px solid var(--border-dark)"
                : "1px solid rgba(45, 42, 38, 0.25)",
          }}
        >
          <input
            type="radio"
            name="pilih-konselor"
            checked={selectedId === null}
            onChange={() => onSelect(null)}
            className="mt-1 shrink-0"
          />
          <span className="text-xs text-[#2D2A26]">
            <strong>Antrean umum</strong> — psikolog / konselor mana pun yang
            tersedia lebih dulu.
          </span>
        </label>
      </fieldset>

      <p className="text-[0.6875rem]" style={{ color: "var(--text-secondary)" }}>
        Urutan berdasarkan kecocokan topik dan mode, bukan iklan atau bayaran.
        Ceritamu hanya dibaca psikolog/konselor, bukan admin. Bila ada tanda
        bahaya, semua psikolog/konselor yang bertugas ikut diberi tahu.
      </p>
    </div>
  );
}
