"use client";

import { useMemo, useState } from "react";
import guidesData from "@/data/guides.json";
import { useIsHydrated, useQueryParam } from "@/lib/hooks/client-only";
import {
  filterServices,
  formatWhatsAppUrl,
  getAllServices,
  getDirectoryMeta,
  isVerificationStale,
  type ServiceCost,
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
  bpjs: "BPJS",
  berbayar: "Berbayar",
};

const MODE_LABEL: Record<string, string> = {
  daring: "Daring",
  luring: "Tatap muka",
  keduanya: "Daring dan tatap muka",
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
  { value: "luring", label: "Luring" },
];

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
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

  const handleCopyReport = async (itemId: string, nama: string, tanggal: string) => {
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
  const allServices = useMemo(() => getAllServices(), []);
  const filteredServices = useMemo(
    () => filterServices(allServices, { kebutuhan, biaya, mode }),
    [allServices, kebutuhan, biaya, mode],
  );

  return (
    <div className="stack-8 mx-auto w-full max-w-[1040px]">
      <section>
        <h1 id="konten-utama" tabIndex={-1} className="t-h1 prose-measure">
          Layanan yang bisa dihubungi
        </h1>
        <p
          className="t-body prose-measure mt-3"
          style={{ color: "var(--text-secondary)" }}
        >
          Urutan tidak bisa dibeli dan tidak memakai iklan. Wilayah awal:{" "}
          {meta.wilayah_awal}.
        </p>
        <p className="t-meta mt-2 prose-measure">{meta.catatan_penting}</p>
      </section>

      <section aria-labelledby="filter-heading" className="stack-4">
        <h2 id="filter-heading" className="visually-hidden">
          Filter layanan
        </h2>

        <div>
          <p className="field-label" id="label-kebutuhan">
            Kebutuhan
          </p>
          <div
            role="group"
            aria-labelledby="label-kebutuhan"
            className="flex flex-wrap gap-2"
          >
            {KEBUTUHAN_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={kebutuhan === opt.value}
                onClick={() => setKebutuhan(opt.value)}
                className="chip-filter"
              >
                {kebutuhan === opt.value && <CheckIcon />}
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="field-label" id="label-biaya">
            Biaya
          </p>
          <div
            role="group"
            aria-labelledby="label-biaya"
            className="flex flex-wrap gap-2"
          >
            {BIAYA_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={biaya === opt.value}
                onClick={() => setBiaya(opt.value)}
                className="chip-filter"
              >
                {biaya === opt.value && <CheckIcon />}
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="field-label" id="label-mode">
            Cara bertemu
          </p>
          <div
            role="group"
            aria-labelledby="label-mode"
            className="flex flex-wrap gap-2"
          >
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={mode === opt.value}
                onClick={() => setMode(opt.value)}
                className="chip-filter"
              >
                {mode === opt.value && <CheckIcon />}
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Daftar layanan" className="stack-4">
        <p className="t-meta tnum">
          Menampilkan {filteredServices.length} dari {allServices.length} entri
        </p>

        {filteredServices.length === 0 ? (
          <div className="status-note">
            <p className="t-body">
              Belum ada layanan yang cocok dengan filter ini. Coba lepas filter
              biaya.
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
            className="grid gap-4 lg:grid-cols-2"
            style={{ listStyle: "none", padding: 0, margin: 0 }}
          >
            {filteredServices.map((item) => {
              const stale = today
                ? isVerificationStale(item.tanggal_verifikasi, today)
                : false;
              const waUrl = formatWhatsAppUrl(item.whatsapp);

              return (
                <li key={item.id} className="glass card">
                  <h3 className="t-h3">{item.nama}</h3>
                  <p className="t-meta mt-0.5">
                    {JENIS_LABEL[item.jenis] ?? item.jenis}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="chip">
                      {BIAYA_LABEL[item.biaya] ?? item.biaya}
                    </span>
                    <span className="chip">
                      {MODE_LABEL[item.mode] ?? item.mode}
                    </span>
                    {stale && (
                      <span
                        className="chip"
                        style={{
                          borderColor: "var(--warning)",
                          color: "var(--warning)",
                        }}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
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
                      <span className="chip">Menunggu verifikasi tim</span>
                    )}
                  </div>

                  <dl className="mt-3 space-y-1">
                    <div>
                      <dt className="visually-hidden">Lokasi</dt>
                      <dd className="t-body" style={{ color: "var(--text-secondary)" }}>
                        {item.alamat}
                      </dd>
                    </div>
                    <div>
                      <dt className="visually-hidden">Jam layanan</dt>
                      <dd className="t-body" style={{ color: "var(--text-secondary)" }}>
                        {item.jam}
                      </dd>
                    </div>
                  </dl>

                  <p
                    className="t-body mt-2"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {item.catatan}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        WhatsApp
                      </a>
                    )}
                    {item.kontak && (
                      <a
                        href={`tel:${item.kontak.replace(/[^0-9+]/g, "")}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Telepon
                      </a>
                    )}
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        Situs resmi
                      </a>
                    )}
                  </div>

                  <div
                    className="mt-3 flex flex-wrap items-center justify-between gap-2"
                    style={{ borderTop: "1px solid var(--line)", paddingTop: "0.75rem" }}
                  >
                    <p className="t-meta">
                      Terakhir dicek {item.tanggal_verifikasi}
                      <span className="block">Sumber: {item.sumber}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setReportedId(item.id)}
                      className="btn-text text-[0.875rem]"
                    >
                      Laporkan data keliru
                    </button>
                  </div>

                  {reportedId === item.id && (
                    <div
                      role="status"
                      className="status-note mt-3"
                      style={{ borderColor: "var(--line)" }}
                    >
                      <p className="t-meta">
                        Catatan diterima di perangkat ini. Kamu bisa menyalin
                        ringkasan entri ini untuk dikirim ke tim pengelola data
                        di repositori proyek.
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
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="panduan-heading" className="stack-6">
        <h2 id="panduan-heading" className="t-h2">
          Panduan singkat
        </h2>

        <article className="glass panel">
          <h3 className="t-h3">{guidesData.sesiPertama.judul}</h3>
          <p
            className="t-body mt-2 prose-measure"
            style={{ color: "var(--text-secondary)" }}
          >
            {guidesData.sesiPertama.ringkasan}
          </p>
          <ol className="mt-4 space-y-3">
            {guidesData.sesiPertama.langkah.map((step) => (
              <li key={step.tahap}>
                <p className="t-label">{step.tahap}</p>
                <p
                  className="t-body mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {step.penjelasan}
                </p>
              </li>
            ))}
          </ol>

          <h4 className="t-label mt-5">Yang bisa dibawa atau diucapkan</h4>
          <ul
            className="t-body mt-1.5 space-y-1 pl-5"
            style={{ color: "var(--text-secondary)", listStyle: "disc" }}
          >
            {guidesData.sesiPertama.tipsBawa.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </article>

        <article className="glass panel">
          <h3 className="t-h3">{guidesData.bpjsFktp.judul}</h3>
          <p className="t-meta mt-1">{guidesData.bpjsFktp.statusVerifikasi}</p>
          <p
            className="t-body mt-2 prose-measure"
            style={{ color: "var(--text-secondary)" }}
          >
            {guidesData.bpjsFktp.ringkasan}
          </p>

          <h4 className="t-label mt-4">Dokumen yang perlu disiapkan</h4>
          <ul
            className="t-body mt-1.5 list-disc space-y-1 pl-5"
            style={{ color: "var(--text-secondary)" }}
          >
            {guidesData.bpjsFktp.syaratDokumen.map((doc) => (
              <li key={doc}>{doc}</li>
            ))}
          </ul>

          <ol className="mt-4 space-y-3">
            {guidesData.bpjsFktp.alur.map((step) => (
              <li key={step.langkah}>
                <p className="t-label">{step.langkah}</p>
                <p
                  className="t-body mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {step.detail}
                </p>
              </li>
            ))}
          </ol>
        </article>
      </section>
    </div>
  );
}
