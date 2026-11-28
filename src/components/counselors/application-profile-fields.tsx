"use client";

import type { Dispatch, SetStateAction } from "react";
import { DOMAIN_LABELS } from "@/lib/ai/domain-knowledge";
import {
  PROFESI_OPTIONS,
  type ApplicationProfile,
  type Profesi,
} from "@/lib/schemas/counselor-application";

/** Nilai formulir profil profesional (profesi boleh kosong sampai dipilih). */
export interface ProfileFormState {
  fullName: string;
  gelar: string;
  profesi: Profesi | "";
  strNumber: string;
  sippNumber: string;
  sippExpiresAt: string;
  kota: string;
  mode: Array<"daring" | "luring">;
  keahlian: string[];
  pendekatan: string;
  whatsappPraktik: string;
}

export const EMPTY_PROFILE: ProfileFormState = {
  fullName: "",
  gelar: "",
  profesi: "",
  strNumber: "",
  sippNumber: "",
  sippExpiresAt: "",
  kota: "",
  mode: [],
  keahlian: [],
  pendekatan: "",
  whatsappPraktik: "",
};

export function profileToForm(profile: ApplicationProfile): ProfileFormState {
  return {
    ...profile,
    pendekatan: profile.pendekatan ?? "",
    whatsappPraktik: profile.whatsappPraktik ?? "",
  };
}

/** Bagian wajib terisi sebelum tombol kirim aktif (validasi lengkap tetap di server). */
export function isProfileComplete(p: ProfileFormState): boolean {
  return Boolean(
    p.fullName.trim() &&
      p.gelar.trim() &&
      p.profesi &&
      p.strNumber.trim() &&
      p.sippNumber.trim() &&
      p.sippExpiresAt &&
      p.kota.trim() &&
      p.mode.length > 0 &&
      p.keahlian.length > 0,
  );
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function ApplicationProfileFields({
  value,
  onChange,
  idPrefix = "app",
}: {
  value: ProfileFormState;
  /** Setter state (fungsional) agar perubahan beruntun tidak saling menimpa. */
  onChange: Dispatch<SetStateAction<ProfileFormState>>;
  idPrefix?: string;
}) {
  const set = <K extends keyof ProfileFormState>(key: K, v: ProfileFormState[K]) =>
    onChange((prev) => ({ ...prev, [key]: v }));
  const profesi = PROFESI_OPTIONS.find((o) => o.value === value.profesi);
  const strLabel = profesi?.str ?? "STR";
  const sippLabel = profesi?.sipp ?? "SIPP";
  const id = (name: string) => `${idPrefix}-${name}`;

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="field-label text-sm">Profesi</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {PROFESI_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={value.profesi === o.value}
              onClick={() => set("profesi", o.value)}
              className="chip-filter justify-center text-sm"
            >
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor={id("fullName")} className="field-label text-sm">
            Nama lengkap (sesuai STR)
          </label>
          <input
            id={id("fullName")}
            autoComplete="name"
            maxLength={120}
            value={value.fullName}
            onChange={(e) => set("fullName", e.target.value)}
            className="field bg-[#FFFFFF] text-base"
          />
        </div>
        <div>
          <label htmlFor={id("gelar")} className="field-label text-sm">
            Gelar
          </label>
          <input
            id={id("gelar")}
            maxLength={60}
            value={value.gelar}
            onChange={(e) => set("gelar", e.target.value)}
            placeholder="M.Psi., Psikolog"
            className="field bg-[#FFFFFF] text-base"
          />
        </div>
        <div>
          <label htmlFor={id("str")} className="field-label text-sm">
            Nomor {strLabel}
          </label>
          <input
            id={id("str")}
            maxLength={40}
            value={value.strNumber}
            onChange={(e) => set("strNumber", e.target.value)}
            className="field bg-[#FFFFFF] text-base"
          />
        </div>
        <div>
          <label htmlFor={id("sipp")} className="field-label text-sm">
            Nomor {sippLabel}
          </label>
          <input
            id={id("sipp")}
            maxLength={40}
            value={value.sippNumber}
            onChange={(e) => set("sippNumber", e.target.value)}
            className="field bg-[#FFFFFF] text-base"
          />
        </div>
        <div>
          <label htmlFor={id("sippExp")} className="field-label text-sm">
            Masa berlaku {sippLabel}
          </label>
          <input
            id={id("sippExp")}
            type="date"
            value={value.sippExpiresAt}
            onChange={(e) => set("sippExpiresAt", e.target.value)}
            className="field bg-[#FFFFFF] text-base"
          />
        </div>
        <div>
          <label htmlFor={id("kota")} className="field-label text-sm">
            Kota praktik
          </label>
          <input
            id={id("kota")}
            maxLength={80}
            value={value.kota}
            onChange={(e) => set("kota", e.target.value)}
            className="field bg-[#FFFFFF] text-base"
          />
        </div>
      </div>

      <fieldset>
        <legend className="field-label text-sm">Mode layanan</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["daring", "Daring"],
              ["luring", "Tatap muka"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={value.mode.includes(m)}
              onClick={() => onChange((prev) => ({ ...prev, mode: toggle(prev.mode, m) }))}
              className="chip-filter text-sm"
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="field-label text-sm">Bidang yang kamu tangani (pilih beberapa)</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(DOMAIN_LABELS).map(([domain, label]) => (
            <button
              key={domain}
              type="button"
              aria-pressed={value.keahlian.includes(domain)}
              onClick={() => onChange((prev) => ({ ...prev, keahlian: toggle(prev.keahlian, domain) }))}
              className="chip-filter text-[0.8125rem]"
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={id("pendekatan")} className="field-label text-sm">
          Pendekatan (opsional)
        </label>
        <textarea
          id={id("pendekatan")}
          rows={3}
          maxLength={300}
          value={value.pendekatan}
          onChange={(e) => set("pendekatan", e.target.value)}
          placeholder="Singkat saja, mis. CBT, berfokus pada kecemasan dan transisi hidup."
          className="field bg-[#FFFFFF] text-base"
        />
      </div>

      <div>
        <label htmlFor={id("wa")} className="field-label text-sm">
          WhatsApp praktik (opsional)
        </label>
        <input
          id={id("wa")}
          inputMode="tel"
          autoComplete="tel"
          value={value.whatsappPraktik}
          onChange={(e) => set("whatsappPraktik", e.target.value)}
          placeholder="+62…"
          className="field bg-[#FFFFFF] text-base"
        />
        <p className="t-meta mt-1">
          Dipakai untuk melanjutkan sesi daring. Tidak ditampilkan sebelum lamaranmu disetujui.
        </p>
      </div>
    </div>
  );
}
