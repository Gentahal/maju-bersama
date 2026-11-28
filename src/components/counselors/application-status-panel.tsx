"use client";

import { useState } from "react";
import { LoadingSpinner } from "@/components/ui/loading-indicator";
import {
  PROFESI_OPTIONS,
  STATUS_LABEL,
  type ApplicationRecord,
} from "@/lib/schemas/counselor-application";
import {
  ApplicationProfileFields,
  isProfileComplete,
  profileToForm,
  type ProfileFormState,
} from "./application-profile-fields";

const STATUS_STYLE: Record<ApplicationRecord["status"], string> = {
  DIAJUKAN: "var(--soft-blue)",
  DITINJAU: "var(--soft-blue)",
  PERLU_REVISI: "var(--mustard)",
  DISETUJUI: "var(--mint)",
  DITOLAK: "var(--warm-peach)",
  DITANGGUHKAN: "var(--warm-peach)",
};

function describe(application: ApplicationRecord, expired: boolean): string {
  if (expired) {
    return "Izin praktikmu sudah melewati masa berlaku, jadi dasbor dikunci sementara. Perbarui nomor dan masa berlakunya, lalu kirim ulang untuk diverifikasi.";
  }
  switch (application.status) {
    case "DIAJUKAN":
      return "Lamaranmu sudah kami terima dan menunggu giliran ditinjau admin. Kamu tidak perlu berbuat apa-apa; cek lagi nanti.";
    case "DITINJAU":
      return "Admin sedang mencocokkan nomor STR dan izin praktikmu dengan sumber resmi.";
    case "PERLU_REVISI":
      return "Ada data yang perlu diperbaiki sebelum lamaranmu bisa disetujui. Lihat catatan di bawah, perbaiki, lalu kirim ulang.";
    case "DITOLAK":
      return "Maaf, lamaranmu belum bisa disetujui. Alasannya ada di catatan di bawah. Kamu bisa menghubungi admin LIRA bila ada kekeliruan.";
    case "DITANGGUHKAN":
      return "Akunmu ditangguhkan sementara. Lihat catatan di bawah, atau hubungi admin LIRA untuk mengaktifkan kembali.";
    default:
      return "";
  }
}

/** Layar status untuk akun mitra yang belum (atau tidak lagi) boleh membuka dasbor psikolog. */
export function ApplicationStatusPanel({
  application,
  expired,
  onResubmitted,
}: {
  application: ApplicationRecord;
  expired: boolean;
  onResubmitted: () => void;
}) {
  const canEdit =
    application.status === "PERLU_REVISI" ||
    application.status === "DIAJUKAN" ||
    (application.status === "DISETUJUI" && expired);
  const [editing, setEditing] = useState(
    application.status === "PERLU_REVISI" || (application.status === "DISETUJUI" && expired),
  );
  const [form, setForm] = useState<ProfileFormState>(() => profileToForm(application));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const profesi = PROFESI_OPTIONS.find((o) => o.value === application.profesi);
  const label = expired ? "Izin praktik kedaluwarsa" : STATUS_LABEL[application.status];

  const submit = async () => {
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/counselor/application", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(data?.message || "Perubahan belum bisa dikirim. Coba lagi.");
        return;
      }
      onResubmitted();
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 py-4">
      <section className="card-elevated space-y-4">
        <span
          className="chip px-3 py-1 text-[0.75rem] font-bold"
          style={{ backgroundColor: expired ? "var(--warm-peach)" : STATUS_STYLE[application.status] }}
        >
          {label}
        </span>
        <h1 id="konten-utama" tabIndex={-1} className="t-h1 font-bold">
          Status lamaran mitra
        </h1>
        <p className="t-body" style={{ color: "var(--text-secondary)" }}>
          {describe(application, expired)}
        </p>

        {application.reviewerNote && application.status !== "DISETUJUI" && (
          <div
            className="rounded-xl p-3.5 text-[0.9375rem]"
            style={{ backgroundColor: "var(--bg-light)", border: "1.5px solid var(--border-dark)" }}
          >
            <strong className="block">Catatan dari admin:</strong>
            <span style={{ color: "var(--text-secondary)" }}>{application.reviewerNote}</span>
          </div>
        )}

        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="t-meta">Nama</dt>
            <dd className="font-semibold">
              {application.fullName}, {application.gelar}
            </dd>
          </div>
          <div>
            <dt className="t-meta">Profesi</dt>
            <dd className="font-semibold">{profesi?.label ?? application.profesi}</dd>
          </div>
          <div>
            <dt className="t-meta">Nomor {profesi?.str ?? "STR"}</dt>
            <dd className="font-semibold">{application.strNumber}</dd>
          </div>
          <div>
            <dt className="t-meta">
              Nomor {profesi?.sipp ?? "SIPP"} (berlaku s.d. {application.sippExpiresAt || "-"})
            </dt>
            <dd className="font-semibold">{application.sippNumber}</dd>
          </div>
        </dl>

        {canEdit && !editing && (
          <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={() => setEditing(true)}>
            Ubah data lamaran
          </button>
        )}
      </section>

      {canEdit && editing && (
        <section className="card-elevated space-y-4" aria-labelledby="ubah-lamaran-heading">
          <h2 id="ubah-lamaran-heading" className="t-h2 font-bold">
            Perbaiki data lamaran
          </h2>
          <ApplicationProfileFields value={form} onChange={setForm} idPrefix="rev" />
          {error && (
            <p role="alert" className="status-note status-note--danger text-sm">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              className="btn btn-primary w-full sm:w-auto"
              disabled={!isProfileComplete(form) || isSaving}
              onClick={() => void submit()}
            >
              {isSaving && <LoadingSpinner size={18} />}
              <span>Kirim ulang untuk diverifikasi</span>
            </button>
            {application.status !== "PERLU_REVISI" && !expired && (
              <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={() => setEditing(false)}>
                Batal
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
