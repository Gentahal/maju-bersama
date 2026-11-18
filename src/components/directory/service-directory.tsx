"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import guidesData from "@/data/guides.json";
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
  konselor_kampus: "Konselor Kampus",
  puskesmas: "Puskesmas (FKTP)",
  psikolog: "Psikolog Klinis",
  layanan_krisis: "Layanan Krisis",
};

const BIAYA_LABEL: Record<string, string> = {
  gratis: "Gratis",
  bpjs: "BPJS Kesehatan",
  berbayar: "Berbayar",
};

const MODE_LABEL: Record<string, string> = {
  daring: "Daring",
  luring: "Tatap Muka (Luring)",
  keduanya: "Daring & Tatap Muka",
};

export function ServiceDirectory() {
  const searchParams = useSearchParams();
  const initialNeedParam = searchParams.get("kebutuhan");
  const initialNeed: ServiceNeed | "semua" =
    initialNeedParam === "ingin_didengar" ||
    initialNeedParam === "ingin_konsultasi" ||
    initialNeedParam === "butuh_segera"
      ? initialNeedParam
      : "semua";

  const [kebutuhan, setKebutuhan] = useState<ServiceNeed | "semua">(
    initialNeed,
  );
  const [biaya, setBiaya] = useState<ServiceCost | "semua">("semua");
  const [mode, setMode] = useState<Exclude<ServiceMode, "keduanya"> | "semua">(
    "semua",
  );
  const [reportedId, setReportedId] = useState<string | null>(null);

  const meta = getDirectoryMeta();
  const allServices = useMemo(() => getAllServices(), []);
  const filteredServices = useMemo(
    () => filterServices(allServices, { kebutuhan, biaya, mode }),
    [allServices, kebutuhan, biaya, mode],
  );

  return (
    <div className="space-y-8">
      <section className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/85 p-6 sm:p-8">
        <span className="inline-block rounded-full border border-sky-300/35 bg-sky-950/70 px-3 py-1 text-xs font-semibold text-sky-200">
          Direktori Netral · Tanpa Iklan &amp; Tanpa Urutan Berbayar
        </span>
        <h1
          id="konten-utama"
          tabIndex={-1}
          className="mt-3 text-3xl font-bold text-slate-50"
        >
          Peta Layanan &amp; Panduan Langkah Pertama
        </h1>
        <p className="mt-2 max-w-[65ch] text-base text-slate-200">
          Pilih layanan dukungan sesuai kebutuhan, keterjangkauan biaya, dan
          mode pertemuan. Wilayah awal: <strong>{meta.wilayah_awal}</strong>.
        </p>
        <p className="mt-2 rounded-xl border border-amber-300/30 bg-amber-950/30 p-3 text-xs text-amber-100">
          {meta.catatan_penting}
        </p>

        {/* Filter Controls */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="filter-kebutuhan"
              className="block text-sm font-semibold text-slate-100"
            >
              Kebutuhan saat ini
            </label>
            <select
              id="filter-kebutuhan"
              value={kebutuhan}
              onChange={(e) =>
                setKebutuhan(e.target.value as ServiceNeed | "semua")
              }
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#07131f] px-3 py-2 text-sm text-slate-100"
            >
              <option value="semua">Semua kebutuhan</option>
              <option value="ingin_didengar">Ingin didengar</option>
              <option value="ingin_konsultasi">Ingin konsultasi</option>
              <option value="butuh_segera">Butuh segera / krisis</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-biaya"
              className="block text-sm font-semibold text-slate-100"
            >
              Biaya
            </label>
            <select
              id="filter-biaya"
              value={biaya}
              onChange={(e) =>
                setBiaya(e.target.value as ServiceCost | "semua")
              }
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#07131f] px-3 py-2 text-sm text-slate-100"
            >
              <option value="semua">Semua biaya</option>
              <option value="gratis">Gratis</option>
              <option value="bpjs">BPJS Kesehatan</option>
              <option value="berbayar">Berbayar</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-mode"
              className="block text-sm font-semibold text-slate-100"
            >
              Mode layanan
            </label>
            <select
              id="filter-mode"
              value={mode}
              onChange={(e) =>
                setMode(
                  e.target.value as Exclude<ServiceMode, "keduanya"> | "semua",
                )
              }
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#07131f] px-3 py-2 text-sm text-slate-100"
            >
              <option value="semua">Daring &amp; Tatap muka</option>
              <option value="daring">Daring saja</option>
              <option value="luring">Tatap muka (Luring)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Service Cards */}
      <section aria-label="Daftar layanan" className="space-y-4">
        <div className="flex items-center justify-between text-sm text-slate-300">
          <p>
            Menampilkan <strong>{filteredServices.length}</strong> dari{" "}
            {allServices.length} entri direktori
          </p>
        </div>

        {filteredServices.length === 0 ? (
          <div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-6 text-center text-slate-200">
            Tidak ada layanan yang cocok dengan kombinasi filter tersebut. Coba
            ubah salah satu filter di atas.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredServices.map((item) => {
              const stale = isVerificationStale(item.tanggal_verifikasi);
              const waUrl = formatWhatsAppUrl(item.whatsapp);

              return (
                <article
                  key={item.id}
                  className="glass-card flex flex-col justify-between rounded-2xl border border-sky-200/20 bg-[#0d1e30]/85 p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full border border-sky-300/35 bg-sky-950/70 px-2.5 py-0.5 font-semibold text-sky-200">
                        {JENIS_LABEL[item.jenis] ?? item.jenis}
                      </span>
                      <span className="rounded-full border border-emerald-300/35 bg-emerald-950/50 px-2.5 py-0.5 font-semibold text-emerald-200">
                        {BIAYA_LABEL[item.biaya] ?? item.biaya}
                      </span>
                      <span className="rounded-full border border-slate-600 bg-slate-800/80 px-2.5 py-0.5 text-slate-200">
                        {MODE_LABEL[item.mode] ?? item.mode}
                      </span>
                      {stale && (
                        <span className="rounded-full border border-amber-400/50 bg-amber-950/60 px-2.5 py-0.5 font-semibold text-amber-200">
                          Perlu dicek ulang (&gt;90 hari)
                        </span>
                      )}
                      {item.status_verifikasi === "perlu_verifikasi_manual" && (
                        <span className="rounded-full border border-rose-400/45 bg-rose-950/50 px-2.5 py-0.5 font-semibold text-rose-200">
                          Slot perlu verifikasi manual tim
                        </span>
                      )}
                    </div>

                    <h2 className="mt-3 text-lg font-bold text-slate-50">
                      {item.nama}
                    </h2>
                    <p className="mt-1 text-sm text-slate-300">{item.alamat}</p>
                    <p className="mt-2 text-sm text-slate-200">{item.catatan}</p>

                    <dl className="mt-3 space-y-1 text-xs text-slate-300">
                      <div>
                        <dt className="inline font-semibold text-slate-200">
                          Jam layanan:{" "}
                        </dt>
                        <dd className="inline">{item.jam}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-slate-200">
                          Sumber:{" "}
                        </dt>
                        <dd className="inline">{item.sumber}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-slate-200">
                          Tanggal verifikasi:{" "}
                        </dt>
                        <dd className="inline">{item.tanggal_verifikasi}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/70 pt-3">
                    <div className="flex flex-wrap gap-2">
                      {item.kontak && (
                        <a
                          href={`tel:${item.kontak.replace(/[^0-9+]/g, "")}`}
                          className="inline-flex min-h-[44px] items-center rounded-xl bg-[#f59e0b] px-3.5 py-2 text-xs font-bold text-[#07131f] hover:bg-[#fbbf24]"
                        >
                          Kontak: {item.kontak}
                        </a>
                      )}
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center rounded-xl border border-emerald-400/40 bg-emerald-950/50 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/60"
                        >
                          WhatsApp
                        </a>
                      )}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center rounded-xl border border-sky-300/40 px-3.5 py-2 text-xs font-semibold text-sky-200 hover:bg-slate-800"
                        >
                          Situs Resmi
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setReportedId(item.id)}
                      className="inline-flex min-h-[44px] items-center rounded-xl px-2.5 text-xs font-medium text-slate-300 underline decoration-slate-500 underline-offset-4 hover:text-amber-200"
                    >
                      Laporkan data yang keliru
                    </button>
                  </div>

                  {reportedId === item.id && (
                    <p
                      role="status"
                      className="mt-2 rounded-lg border border-sky-300/30 bg-sky-950/60 px-3 py-2 text-xs text-sky-100"
                    >
                      Laporan dicatat lokal untuk tinjauan tim pengelola data
                      direktori (ID entri: <code>{item.id}</code>).
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Guides: First Session & BPJS FKTP */}
      <section
        aria-labelledby="panduan-heading"
        className="grid gap-6 md:grid-cols-2"
      >
        <article className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/85 p-6">
          <h2 id="panduan-heading" className="text-xl font-bold text-slate-50">
            {guidesData.sesiPertama.judul}
          </h2>
          <p className="mt-2 text-sm text-slate-200">
            {guidesData.sesiPertama.ringkasan}
          </p>
          <ol className="mt-4 space-y-3 text-sm text-slate-200">
            {guidesData.sesiPertama.langkah.map((step) => (
              <li
                key={step.tahap}
                className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3"
              >
                <p className="font-semibold text-sky-200">{step.tahap}</p>
                <p className="mt-1 text-slate-300">{step.penjelasan}</p>
              </li>
            ))}
          </ol>
        </article>

        <article className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/85 p-6">
          <h2 className="text-xl font-bold text-slate-50">
            {guidesData.bpjsFktp.judul}
          </h2>
          <p className="mt-1 text-xs text-amber-200">
            {guidesData.bpjsFktp.statusVerifikasi}
          </p>
          <p className="mt-2 text-sm text-slate-200">
            {guidesData.bpjsFktp.ringkasan}
          </p>

          <h3 className="mt-4 text-sm font-bold text-slate-100">
            Dokumen yang perlu disiapkan:
          </h3>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-200">
            {guidesData.bpjsFktp.syaratDokumen.map((doc) => (
              <li key={doc}>{doc}</li>
            ))}
          </ul>

          <ol className="mt-4 space-y-2.5 text-sm text-slate-200">
            {guidesData.bpjsFktp.alur.map((step) => (
              <li
                key={step.langkah}
                className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3"
              >
                <p className="font-semibold text-emerald-200">{step.langkah}</p>
                <p className="mt-1 text-slate-300">{step.detail}</p>
              </li>
            ))}
          </ol>
        </article>
      </section>
    </div>
  );
}
