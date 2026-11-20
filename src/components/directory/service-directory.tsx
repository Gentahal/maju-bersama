"use client";

import { useEffect, useMemo, useState } from "react";
import guidesData from "@/data/guides.json";
import { useIsHydrated, useQueryParam } from "@/lib/hooks/client-only";
import { LiraMascot } from "@/components/mascot/lira-mascot";
import {
  filterServices,
  formatWhatsAppUrl,
  getAllServices,
  getDirectoryMeta,
  isVerificationStale,
  type ServiceCost,
  type ServiceEntry,
  type ServiceMode,
  type ServiceNeed,
} from "@/lib/services/directory";

const JENIS_LABEL: Record<string, string> = {
  konselor_kampus: "Konselor kampus",
  puskesmas: "Puskesmas (FKTP)",
  psikolog: "Psikolog klinis",
  layanan_krisis: "Layanan krisis",
};

const BIAYA_LABEL: Record<string, string> = {
  gratis: "Gratis",
  bpjs: "BPJS Kesehatan",
  berbayar: "Berbayar",
};

const MODE_LABEL: Record<string, string> = {
  daring: "Daring",
  luring: "Tatap muka",
  keduanya: "Daring & tatap muka",
};

const KEBUTUHAN_OPTIONS: Array<{ value: ServiceNeed | "semua"; label: string }> = [
  { value: "semua", label: "Semua" },
  { value: "ingin_didengar", label: "Didengar" },
  { value: "ingin_konsultasi", label: "Konsultasi" },
  { value: "butuh_segera", label: "Segera" },
];

const BIAYA_OPTIONS: Array<{ value: ServiceCost | "semua"; label: string }> = [
  { value: "semua", label: "Semua" },
  { value: "gratis", label: "Gratis" },
  { value: "bpjs", label: "BPJS" },
  { value: "berbayar", label: "Berbayar" },
];

const MODE_OPTIONS: Array<{
  value: Exclude<ServiceMode, "keduanya"> | "semua";
  label: string;
}> = [
  { value: "semua", label: "Semua" },
  { value: "daring", label: "Daring" },
  { value: "luring", label: "Tatap muka" },
];

function CheckIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      aria-hidden="true"
    >
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

function getCostChipBackground(biaya: string, jenis: string): string {
  if (jenis === "layanan_krisis") return "var(--warm-peach)";
  if (biaya === "gratis") return "var(--mint)";
  if (biaya === "bpjs") return "var(--soft-blue)";
  return "var(--bg-light)";
}

export function ServiceDirectory() {
  // Filter awal bisa datang dari tautan (?kebutuhan=...). Dibaca lewat
  // useSyncExternalStore supaya halaman tetap statis (DESIGN 13).
  const needParam = useQueryParam("kebutuhan");
  const initialNeed: ServiceNeed | "semua" =
    needParam === "ingin_didengar" ||
    needParam === "ingin_konsultasi" ||
    needParam === "butuh_segera"
      ? needParam
      : "semua";

  const [overrideNeed, setOverrideNeed] = useState<
    ServiceNeed | "semua" | null
  >(null);
  const kebutuhan = overrideNeed ?? initialNeed;
  const setKebutuhan = (value: ServiceNeed | "semua") => setOverrideNeed(value);

  const [biaya, setBiaya] = useState<ServiceCost | "semua">("semua");
  const [mode, setMode] = useState<Exclude<ServiceMode, "keduanya"> | "semua">(
    "semua",
  );
  const [reportedId, setReportedId] = useState<string | null>(null);
  const [copiedReportId, setCopiedReportId] = useState<string | null>(null);
  // Jam dibaca hanya di klien supaya prerender tidak memakai waktu build.
  const hydrated = useIsHydrated();
  const today = useMemo(() => (hydrated ? new Date() : null), [hydrated]);

  const handleCopyReport = async (
    itemId: string,
    nama: string,
    tanggal: string,
  ) => {
    const summary = `[Laporan Data Layanan] ID: ${itemId} | Nama: ${nama} | Terakhir dicek: ${tanggal}`;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
        setCopiedReportId(itemId);
      }
    } catch {
      // Clipboard API tidak tersedia
    }
  };

  const meta = getDirectoryMeta();
  const [allServices, setAllServices] = useState<ServiceEntry[]>(() =>
    getAllServices(),
  );

  useEffect(() => {
    let active = true;
    const syncServices = async () => {
      try {
        const res = await fetch("/api/services", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { services?: ServiceEntry[] };
        if (active && Array.isArray(data.services) && data.services.length > 0) {
          setAllServices(data.services);
        }
      } catch {
        // Tetap gunakan data statis lokal jika mode offline (PRD Bagian 15)
      }
    };
    void syncServices();
    return () => {
      active = false;
    };
  }, []);

  const filteredServices = useMemo(
    () => filterServices(allServices, { kebutuhan, biaya, mode }),
    [allServices, kebutuhan, biaya, mode],
  );

  return (
    <div className="mx-auto flex w-full max-w-[1140px] flex-col gap-8">
      {/* Header Judul & Bilah Filter Soft Neo-Brutalism */}
      <section className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
          <div
            className="flex shrink-0 items-center justify-center self-start rounded-2xl p-2 sm:self-center"
            style={{
              backgroundColor: "var(--bg-light)",
              border: "1.5px solid var(--border-dark)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <LiraMascot state="curious" size={72} showBadge />
          </div>

          <div className="min-w-0">
            <div
              className="chip chip-ai mb-3 px-3.5 py-1.5 text-[0.8125rem] font-bold"
              style={{ boxShadow: "var(--shadow-xs)" }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>Bantuan Terkurasi Tanpa Iklan</span>
            </div>

            <h1
              id="konten-utama"
              tabIndex={-1}
              className="t-h1 prose-measure mb-2 font-bold tracking-tight"
            >
              Layanan yang Bisa Dihubungi
            </h1>
            <p
              className="t-body prose-measure"
              style={{ color: "var(--text-secondary)" }}
            >
              Direktori layanan konseling kampus, Puskesmas (BPJS), psikolog,
              dan saluran krisis 24 jam di {meta.wilayah_awal}.
            </p>
          </div>
        </div>

        {/* Bilah Filter Terpadu (Kebutuhan, Biaya, Mode) */}
        <div
          aria-labelledby="filter-heading"
          className="w-full shrink-0 rounded-2xl p-4 lg:w-auto lg:max-w-[540px]"
          style={{
            backgroundColor: "var(--surface)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <h2 id="filter-heading" className="visually-hidden">
            Filter layanan
          </h2>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
              <span
                id="label-biaya"
                className="min-w-[66px] text-[0.8125rem] font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Biaya:
              </span>
              <div
                role="group"
                aria-labelledby="label-biaya"
                className="flex flex-wrap gap-1.5"
              >
                {BIAYA_OPTIONS.map((opt) => {
                  const active = biaya === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setBiaya(opt.value)}
                      className="chip-filter min-h-[44px] px-3.5 py-1.5 text-[0.8125rem]"
                      style={
                        active
                          ? {
                              backgroundColor: "var(--mustard)",
                              boxShadow: "var(--shadow-xs)",
                            }
                          : { backgroundColor: "var(--bg-light)" }
                      }
                    >
                      {active && <CheckIcon />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="flex flex-col items-start gap-1.5 pt-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2"
              style={{ borderTop: "1px solid var(--line-soft)" }}
            >
              <span
                id="label-kebutuhan"
                className="min-w-[66px] text-[0.8125rem] font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Tujuan:
              </span>
              <div
                role="group"
                aria-labelledby="label-kebutuhan"
                className="flex flex-wrap gap-1.5"
              >
                {KEBUTUHAN_OPTIONS.map((opt) => {
                  const active = kebutuhan === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setKebutuhan(opt.value)}
                      className="chip-filter min-h-[44px] px-3.5 py-1.5 text-[0.8125rem]"
                      style={
                        active
                          ? {
                              backgroundColor: "var(--mustard)",
                              boxShadow: "var(--shadow-xs)",
                            }
                          : { backgroundColor: "var(--bg-light)" }
                      }
                    >
                      {active && <CheckIcon />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="flex flex-col items-start gap-1.5 pt-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2"
              style={{ borderTop: "1px solid var(--line-soft)" }}
            >
              <span
                id="label-mode"
                className="min-w-[66px] text-[0.8125rem] font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Mode:
              </span>
              <div
                role="group"
                aria-labelledby="label-mode"
                className="flex flex-wrap gap-1.5"
              >
                {MODE_OPTIONS.map((opt) => {
                  const active = mode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMode(opt.value)}
                      className="chip-filter min-h-[44px] px-3.5 py-1.5 text-[0.8125rem]"
                      style={
                        active
                          ? {
                              backgroundColor: "var(--mustard)",
                              boxShadow: "var(--shadow-xs)",
                            }
                          : { backgroundColor: "var(--bg-light)" }
                      }
                    >
                      {active && <CheckIcon />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Edukasi Alur Layanan & BPJS (Dua Kolom) */}
      <section
        aria-labelledby="panduan-heading"
        className="grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        <h2 id="panduan-heading" className="visually-hidden">
          Panduan sesi pertama dan alur BPJS Kesehatan
        </h2>

        <article
          className="flex flex-col justify-between gap-3 rounded-3xl p-6"
          style={{
            backgroundColor: "var(--bg-light)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "3.5px 3.5px 0px #2d2a26",
          }}
        >
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: "var(--soft-blue)",
                  border: "1.5px solid var(--border-dark)",
                }}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                  <path d="M12 17h.01" />
                </svg>
              </div>
              <h3 className="text-base font-bold leading-snug">
                {guidesData.sesiPertama.judul}
              </h3>
            </div>
            <p
              className="text-[0.875rem] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {guidesData.sesiPertama.ringkasan}
            </p>
          </div>

          <details className="group pt-1">
            <summary
              className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-[0.875rem] font-semibold underline underline-offset-4 [&::-webkit-details-marker]:hidden"
              style={{ color: "var(--link-ink)" }}
            >
              <span>Lihat langkah sesi pertama &amp; tips persiapan</span>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0 transition-transform group-open:rotate-180"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <div
              className="mt-3 space-y-3 pt-3"
              style={{ borderTop: "1px solid var(--line-soft)" }}
            >
              <ol className="space-y-2.5 text-[0.875rem]">
                {guidesData.sesiPertama.langkah.map((step) => (
                  <li key={step.tahap}>
                    <p className="font-semibold">{step.tahap}</p>
                    <p style={{ color: "var(--text-secondary)" }}>
                      {step.penjelasan}
                    </p>
                  </li>
                ))}
              </ol>
              <div>
                <p className="font-semibold text-[0.875rem]">
                  Yang bisa dibawa atau diucapkan:
                </p>
                <ul
                  className="mt-1 list-disc space-y-1 pl-5 text-[0.875rem]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {guidesData.sesiPertama.tipsBawa.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
        </article>

        <article
          className="flex flex-col justify-between gap-3 rounded-3xl p-6"
          style={{
            backgroundColor: "var(--bg-light)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "3.5px 3.5px 0px #2d2a26",
          }}
        >
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: "var(--mint)",
                  border: "1.5px solid var(--border-dark)",
                }}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 6v12" />
                  <path d="M6 12h12" />
                  <rect x="3" y="3" width="18" height="18" rx="4" />
                </svg>
              </div>
              <h3 className="text-base font-bold leading-snug">
                {guidesData.bpjsFktp.judul}
              </h3>
            </div>
            <p
              className="text-[0.875rem] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {guidesData.bpjsFktp.ringkasan}
            </p>
            <p className="text-[0.8125rem]" style={{ color: "var(--text-secondary)" }}>
              {guidesData.bpjsFktp.statusVerifikasi}
            </p>
          </div>

          <details className="group pt-1">
            <summary
              className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-[0.875rem] font-semibold underline underline-offset-4 [&::-webkit-details-marker]:hidden"
              style={{ color: "var(--link-ink)" }}
            >
              <span>Lihat syarat dokumen &amp; langkah rujukan FKTP</span>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0 transition-transform group-open:rotate-180"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <div
              className="mt-3 space-y-3 pt-3"
              style={{ borderTop: "1px solid var(--line-soft)" }}
            >
              <div>
                <p className="font-semibold text-[0.875rem]">
                  Dokumen yang perlu disiapkan:
                </p>
                <ul
                  className="mt-1 list-disc space-y-1 pl-5 text-[0.875rem]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {guidesData.bpjsFktp.syaratDokumen.map((doc) => (
                    <li key={doc}>{doc}</li>
                  ))}
                </ul>
              </div>
              <ol className="space-y-2.5 text-[0.875rem]">
                {guidesData.bpjsFktp.alur.map((step) => (
                  <li key={step.langkah}>
                    <p className="font-semibold">{step.langkah}</p>
                    <p style={{ color: "var(--text-secondary)" }}>
                      {step.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </details>
        </article>
      </section>

      {/* Direktori Layanan Terstruktur Grid (1 -> 2 -> 3 Kolom) */}
      <section aria-label="Daftar layanan" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p
            className="text-xs font-bold tracking-wider uppercase"
            style={{ color: "var(--text-secondary)" }}
          >
            Pilihan Layanan Terverifikasi
          </p>
          <p className="t-meta tnum">
            Menampilkan {filteredServices.length} dari {allServices.length}{" "}
            entri
          </p>
        </div>

        {filteredServices.length === 0 ? (
          <div className="status-note">
            <p className="t-body">
              Belum ada layanan yang cocok dengan filter ini. Coba lepas filter
              biaya atau tujuan.
            </p>
            <button
              type="button"
              onClick={() => {
                setKebutuhan("semua");
                setBiaya("semua");
                setMode("semua");
              }}
              className="btn btn-secondary btn-sm mt-3"
            >
              Lepas semua filter
            </button>
          </div>
        ) : (
          <ul
            role="list"
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            style={{ listStyle: "none", padding: 0, margin: 0 }}
          >
            {filteredServices.map((item) => {
              const stale = today
                ? isVerificationStale(item.tanggal_verifikasi, today)
                : false;
              const waUrl = formatWhatsAppUrl(item.whatsapp);
              const isCrisis = item.jenis === "layanan_krisis";

              return (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-5 rounded-3xl p-6"
                  style={{
                    backgroundColor: "var(--surface)",
                    border: "1.5px solid var(--border-dark)",
                    boxShadow: "var(--shadow-lg)",
                    overflowWrap: "anywhere",
                  }}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="chip px-2.5 py-0.5 text-[0.75rem] font-bold"
                        style={{
                          backgroundColor: getCostChipBackground(
                            item.biaya,
                            item.jenis,
                          ),
                        }}
                      >
                        {isCrisis
                          ? "Layanan Krisis"
                          : (BIAYA_LABEL[item.biaya] ?? item.biaya)}
                      </span>
                      <span
                        className="chip px-2.5 py-0.5 text-[0.75rem] font-medium"
                        style={{ backgroundColor: "var(--bg-light)" }}
                      >
                        {MODE_LABEL[item.mode] ?? item.mode}
                      </span>
                      {stale && (
                        <span className="chip chip-warning px-2.5 py-0.5 text-[0.75rem]">
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.2}
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <path d="M12 8v5" />
                            <path d="M12 16.5v.01" />
                            <circle cx="12" cy="12" r="9" />
                          </svg>
                          Perlu dicek ulang
                        </span>
                      )}
                      {item.status_verifikasi === "perlu_verifikasi_manual" && (
                        <span className="chip px-2.5 py-0.5 text-[0.75rem]">
                          Menunggu verifikasi tim
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-bold leading-snug text-[#2D2A26]">
                        {item.nama}
                      </h3>
                      <p
                        className="mt-0.5 text-[0.8125rem] font-medium"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {JENIS_LABEL[item.jenis] ?? item.jenis}
                      </p>
                    </div>

                    <p
                      className="text-[0.875rem] leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {item.catatan}
                    </p>

                    {(item.alamat || item.jam) && (
                      <dl
                        className="space-y-1.5 pt-2.5 text-[0.8125rem]"
                        style={{
                          borderTop: "1px solid var(--line-soft)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {item.alamat && (
                          <div className="flex items-start gap-2">
                            <dt className="visually-hidden">Lokasi</dt>
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="mt-0.5 shrink-0"
                              aria-hidden="true"
                            >
                              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                              <circle cx="12" cy="10" r="3" />
                            </svg>
                            <dd>{item.alamat}</dd>
                          </div>
                        )}
                        {item.jam && (
                          <div className="flex items-start gap-2">
                            <dt className="visually-hidden">Jam layanan</dt>
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="mt-0.5 shrink-0"
                              aria-hidden="true"
                            >
                              <circle cx="12" cy="12" r="10" />
                              <polyline points="12 6 12 12 16 14" />
                            </svg>
                            <dd>{item.jam}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary min-h-[44px] flex-1 rounded-xl px-4 py-2 text-[0.875rem]"
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="shrink-0"
                            aria-hidden="true"
                          >
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                          </svg>
                          <span>Chat WhatsApp</span>
                        </a>
                      )}

                      {item.kontak && (
                        <a
                          href={`tel:${item.kontak.replace(/[^0-9+]/g, "")}`}
                          aria-label={
                            waUrl
                              ? `Telepon ${item.nama}`
                              : `Telepon Sekarang ${item.nama}`
                          }
                          title={waUrl ? `Telepon ${item.nama}` : undefined}
                          className={`btn min-h-[44px] rounded-xl text-[0.875rem] ${
                            !waUrl && isCrisis
                              ? "btn-help flex-1 rounded-xl px-4 py-2"
                              : waUrl
                                ? "btn-secondary px-3.5 py-2"
                                : "btn-secondary flex-1 px-4 py-2"
                          }`}
                          style={
                            !waUrl && isCrisis
                              ? { borderRadius: "12px" }
                              : undefined
                          }
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="shrink-0"
                            aria-hidden="true"
                          >
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                          </svg>
                          {!waUrl && (
                            <span>
                              {isCrisis ? "Telepon Sekarang" : "Telepon"}
                            </span>
                          )}
                        </a>
                      )}

                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary min-h-[44px] flex-1 rounded-xl px-4 py-2 text-[0.875rem]"
                          style={{ backgroundColor: "var(--bg-light)" }}
                        >
                          <span>Situs Resmi</span>
                          <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="shrink-0"
                            aria-hidden="true"
                          >
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                            <polyline points="15 3 21 3 21 9" />
                            <line x1="10" y1="14" x2="21" y2="3" />
                          </svg>
                        </a>
                      )}
                    </div>

                    <div
                      className="flex flex-wrap items-center justify-between gap-2 pt-3"
                      style={{ borderTop: "1px solid var(--line-soft)" }}
                    >
                      <p className="text-[0.8125rem]" style={{ color: "var(--text-secondary)" }}>
                        Dicek {item.tanggal_verifikasi}
                        <span className="block">Sumber: {item.sumber}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setReportedId(item.id)}
                        className="btn-text text-[0.8125rem]"
                      >
                        Laporkan data keliru
                      </button>
                    </div>

                    {reportedId === item.id && (
                      <div
                        role="status"
                        className="status-note"
                        style={{ borderColor: "var(--line-soft)" }}
                      >
                        <p className="t-meta">
                          Catatan diterima di perangkat ini. Kamu bisa menyalin
                          ringkasan entri ini untuk dikirim ke tim pengelola
                          data di repositori proyek.
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyReport(
                              item.id,
                              item.nama,
                              item.tanggal_verifikasi,
                            )
                          }
                          className="btn btn-secondary btn-sm mt-2"
                        >
                          {copiedReportId === item.id
                            ? "Detail entri tersalin"
                            : "Salin detail entri"}
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
