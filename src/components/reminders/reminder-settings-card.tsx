"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface PreferenceView {
  phoneMasked: string | null;
  verified: boolean;
  enabled: boolean;
  decided: boolean;
  realDelivery: boolean;
}

/**
 * Kartu di Dasbor Pengguna untuk mengatur pengingat WhatsApp dari Lira:
 * toggle aktif/nonaktif, ganti nomor, atau hapus nomor.
 */
export function ReminderSettingsCard() {
  const [pref, setPref] = useState<PreferenceView | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/reminders/preference", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 503) {
          setUnavailable(true);
          return;
        }
        if (res.ok) setPref((await res.json()) as PreferenceView);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const update = async (method: "PATCH" | "DELETE", body?: unknown) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/reminders/preference", {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = (await res.json().catch(() => null)) as
        | (PreferenceView & { message?: string })
        | null;
      if (!res.ok || !data) {
        setError(data?.message ?? "Belum berhasil. Coba lagi.");
        return;
      }
      setPref(data);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="wa-heading" className="card space-y-3 bg-[#FAF8F3]">
      <div>
        <h2 id="wa-heading" className="t-h3 font-bold">
          Pengingat dari Lira
        </h2>
        <p className="t-meta mt-0.5">
          Lira menanyakan kabarmu lewat WhatsApp keesokan hari setelah kamu bercerita.
        </p>
      </div>

      {unavailable && (
        <p className="status-note text-[0.875rem]">
          Fitur pengingat belum aktif di server ini.
        </p>
      )}

      {!unavailable && pref && !pref.verified && (
        <Link href="/notifikasi?next=%2Fdasbor" className="btn btn-secondary w-full bg-[#FFFFFF]">
          Aktifkan pengingat WhatsApp
        </Link>
      )}

      {!unavailable && pref?.verified && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[0.9375rem] font-semibold">
                {pref.enabled ? "Pengingat aktif" : "Pengingat nonaktif"}
              </p>
              <p className="t-meta truncate">Ke {pref.phoneMasked}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pref.enabled}
              aria-label="Pengingat WhatsApp dari Lira"
              disabled={busy}
              onClick={() => void update("PATCH", { enabled: !pref.enabled })}
              className="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition"
              style={{
                backgroundColor: pref.enabled ? "var(--mint)" : "var(--surface)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <span
                aria-hidden="true"
                className="inline-block h-6 w-6 rounded-full transition-transform"
                style={{
                  backgroundColor: "var(--border-dark)",
                  transform: pref.enabled ? "translateX(26px)" : "translateX(3px)",
                }}
              />
            </button>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link href="/notifikasi?next=%2Fdasbor" className="btn-text">
              Ganti nomor
            </Link>
            <button
              type="button"
              disabled={busy}
              onClick={() => void update("DELETE")}
              className="btn-text"
            >
              Hapus nomor
            </button>
          </div>
          {!pref.realDelivery && (
            <p className="t-meta">
              Mode uji: pesan belum benar-benar terkirim ke WhatsApp.
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-semibold text-[#7D2114]">
          {error}
        </p>
      )}
    </section>
  );
}
