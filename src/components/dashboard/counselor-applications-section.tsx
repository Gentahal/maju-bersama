"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PROFESI_OPTIONS,
  STATUS_LABEL,
  type ApplicationStatus,
  type ApplicationWithAccount,
} from "@/lib/schemas/counselor-application";
import { DOMAIN_LABELS } from "@/lib/ai/domain-knowledge";

type Decision = "tinjau" | "setujui" | "revisi" | "tolak" | "tangguhkan" | "aktifkan";

const FILTERS: Array<{ label: string; statuses: ApplicationStatus[] | null }> = [
  { label: "Perlu ditinjau", statuses: ["DIAJUKAN", "DITINJAU", "PERLU_REVISI"] },
  { label: "Disetujui", statuses: ["DISETUJUI"] },
  { label: "Ditangguhkan / ditolak", statuses: ["DITANGGUHKAN", "DITOLAK"] },
  { label: "Semua", statuses: null },
];

const STATUS_COLOR: Record<ApplicationStatus, string> = {
  DIAJUKAN: "var(--soft-blue)",
  DITINJAU: "var(--soft-blue)",
  PERLU_REVISI: "var(--mustard)",
  DISETUJUI: "var(--mint)",
  DITOLAK: "var(--warm-peach)",
  DITANGGUHKAN: "var(--warm-peach)",
};

function ApplicationCard({
  item,
  onDecided,
}: {
  item: ApplicationWithAccount;
  onDecided: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [check, setCheck] = useState({ strChecked: false, sippChecked: false, identityChecked: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const profesi = PROFESI_OPTIONS.find((o) => o.value === item.profesi);
  const allChecked = check.strChecked && check.sippChecked && check.identityChecked;

  const decide = async (decision: Decision) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/counselor-applications/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          note,
          ...(decision === "setujui" || decision === "aktifkan" ? { checklist: check } : {}),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(data?.message || "Keputusan belum bisa disimpan.");
        return;
      }
      setNote("");
      onDecided();
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const reviewable = item.status === "DIAJUKAN" || item.status === "DITINJAU";

  return (
    <li className="card space-y-3 bg-[#FFFFFF]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[0.9375rem] font-bold">
            {item.fullName}, {item.gelar}
          </p>
          <p className="t-meta truncate">
            {profesi?.label} · {item.kota} · {item.accountEmail}{" "}
            <span
              className="chip px-1.5 py-0 text-[0.6875rem] font-bold"
              style={{ backgroundColor: item.accountEmailVerified ? "var(--mint)" : "var(--mustard)" }}
            >
              {item.accountEmailVerified ? "Email terverifikasi" : "Email belum diverifikasi"}
            </span>
          </p>
        </div>
        <span
          className="chip shrink-0 px-2.5 py-0.5 text-[0.75rem] font-bold"
          style={{ backgroundColor: STATUS_COLOR[item.status] }}
        >
          {STATUS_LABEL[item.status]}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
        <div>
          <dt className="t-meta">{profesi?.str ?? "STR"}</dt>
          <dd className="font-mono font-semibold">{item.strNumber}</dd>
        </div>
        <div>
          <dt className="t-meta">{profesi?.sipp ?? "SIPP"}</dt>
          <dd className="font-mono font-semibold">{item.sippNumber}</dd>
        </div>
        <div>
          <dt className="t-meta">Berlaku s.d.</dt>
          <dd className="font-semibold">{item.sippExpiresAt || "-"}</dd>
        </div>
      </dl>

      <button
        type="button"
        className="btn-text text-sm"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Sembunyikan rincian" : "Lihat rincian dan putuskan"}
      </button>

      {open && (
        <div className="space-y-3.5 border-t pt-3.5" style={{ borderColor: "var(--line-soft)" }}>
          <p className="t-meta">
            Mode: {item.mode.join(", ")} · Bidang:{" "}
            {item.keahlian.map((k) => DOMAIN_LABELS[k] ?? k).join(", ") || "-"}
            {item.listingConsentAt ? " · Bersedia profil ditampilkan" : ""}
          </p>
          {item.pendekatan && <p className="text-sm">&ldquo;{item.pendekatan}&rdquo;</p>}
          {item.reviewerNote && (
            <p className="t-meta">
              Catatan sebelumnya: <em>{item.reviewerNote}</em>
            </p>
          )}

          {(reviewable || item.status === "DITANGGUHKAN") && (
            <fieldset className="space-y-1.5">
              <legend className="text-xs font-bold">Pemeriksaan sebelum menyetujui</legend>
              {(
                [
                  ["strChecked", "Nomor STR cocok di sumber resmi (SATUSEHAT SDMK / HIMPSI) dan atas nama yang sama"],
                  ["sippChecked", "Nomor izin praktik valid dan masa berlakunya belum lewat"],
                  ["identityChecked", "Identitas dan profesi sesuai dengan data lamaran"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-start gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    className="check-box mt-0.5"
                    checked={check[key]}
                    onChange={(e) => setCheck((c) => ({ ...c, [key]: e.target.checked }))}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
          )}

          <div>
            <label htmlFor={`catatan-${item.id}`} className="field-label text-sm">
              Catatan untuk psikolog (wajib bila meminta revisi, menolak, atau menangguhkan)
            </label>
            <textarea
              id={`catatan-${item.id}`}
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="field bg-[#FFFFFF] text-base"
            />
          </div>

          {error && (
            <p role="alert" className="status-note status-note--danger text-sm">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {item.status === "DIAJUKAN" && (
              <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => void decide("tinjau")}>
                Mulai tinjau
              </button>
            )}
            {reviewable && (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy || !allChecked}
                  onClick={() => void decide("setujui")}
                >
                  Setujui
                </button>
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => void decide("revisi")}>
                  Minta revisi
                </button>
              </>
            )}
            {(reviewable || item.status === "PERLU_REVISI") && (
              <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => void decide("tolak")}>
                Tolak
              </button>
            )}
            {item.status === "DISETUJUI" && (
              <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => void decide("tangguhkan")}>
                Tangguhkan
              </button>
            )}
            {item.status === "DITANGGUHKAN" && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busy || !allChecked}
                onClick={() => void decide("aktifkan")}
              >
                Aktifkan kembali
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/** Antrean verifikasi lamaran psikolog/konselor di dasbor admin. */
export function CounselorApplicationsSection() {
  const [filterIndex, setFilterIndex] = useState(0);
  const [items, setItems] = useState<ApplicationWithAccount[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  const statusesKey = FILTERS[filterIndex].statuses?.join(",") ?? "";

  const load = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/admin/counselor-applications${statusesKey ? `?status=${statusesKey}` : ""}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { applications: ApplicationWithAccount[] };
      setItems(data.applications);
      setState("ready");
    } catch {
      setState("error");
    }
  }, [statusesKey]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/counselor-applications${statusesKey ? `?status=${statusesKey}` : ""}`, {
      cache: "no-store",
    })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<{ applications: ApplicationWithAccount[] }>;
      })
      .then((data) => {
        if (cancelled) return;
        setItems(data.applications);
        setState("ready");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [statusesKey]);

  return (
    <section aria-labelledby="verifikasi-psikolog-heading" className="space-y-4">
      <div>
        <h2 id="verifikasi-psikolog-heading" className="t-h2 font-bold">
          Verifikasi psikolog &amp; konselor
        </h2>
        <p className="t-meta">
          Cocokkan nomor STR dan izin praktik dengan sumber resmi sebelum menyetujui. Akun mitra baru
          tidak bisa membuka dasbor sebelum disetujui.
        </p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter status lamaran">
        {FILTERS.map((f, i) => (
          <button
            key={f.label}
            type="button"
            aria-pressed={filterIndex === i}
            onClick={() => {
              setState("loading");
              setFilterIndex(i);
            }}
            className="chip-filter shrink-0 text-[0.8125rem]"
          >
            {f.label}
          </button>
        ))}
      </div>

      {state === "loading" && (
        <div className="card">
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Memuat lamaran…
          </p>
        </div>
      )}
      {state === "error" && (
        <div className="card">
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Lamaran belum bisa dimuat.
          </p>
          <button
            type="button"
            className="btn-text mt-1 text-sm"
            onClick={() => {
              setState("loading");
              void load();
            }}
          >
            Coba lagi
          </button>
        </div>
      )}
      {state === "ready" && items.length === 0 && (
        <div className="card">
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Tidak ada lamaran pada filter ini.
          </p>
        </div>
      )}
      {state === "ready" && items.length > 0 && (
        <ul className="space-y-3" style={{ listStyle: "none", padding: 0 }}>
          {items.map((item) => (
            <ApplicationCard key={`${item.id}-${item.status}`} item={item} onDecided={() => void load()} />
          ))}
        </ul>
      )}
    </section>
  );
}
