"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSessionStore } from "@/store/session-store";
import type { StorySectionKey } from "@/lib/schemas/story";
import { downloadStorySheetPdf } from "@/lib/pdf/story-sheet";

const FIELD_META: Array<{
  key: StorySectionKey;
  label: string;
  placeholder: string;
  multiline?: boolean;
}> = [
  {
    key: "kalimat_pembuka",
    label: "Kalimat pembuka siap pakai",
    placeholder: "Contoh: Aku bingung mulai dari mana, tapi belakangan ini...",
  },
  {
    key: "perasaan",
    label: "Apa yang sedang dirasakan (dengan katamu sendiri)",
    placeholder: "Tuliskan perasaanmu dengan bahasa yang paling nyaman...",
    multiline: true,
  },
  {
    key: "durasi",
    label: "Sejak kapan dirasakan",
    placeholder: "Misalnya: sekitar 3 minggu terakhir",
  },
  {
    key: "pemicu",
    label: "Pemicu atau situasi yang disebut",
    placeholder: "Misalnya: tugas menumpuk, sulit tidur, tekanan di rumah",
    multiline: true,
  },
  {
    key: "yang_sudah_dicoba",
    label: "Hal yang sudah sempat dicoba",
    placeholder: "Misalnya: mencoba istirahat, bercerita ke teman",
    multiline: true,
  },
  {
    key: "pertanyaan",
    label: "Pertanyaan yang ingin diajukan ke konselor",
    placeholder: "Misalnya: apakah ceritaku ini bisa dibantu dengan BPJS?",
    multiline: true,
  },
];

export function StoryReview() {
  const router = useRouter();
  const storySheet = useSessionStore((s) => s.storySheet);
  const storySelection = useSessionStore((s) => s.storySelection);
  const triageResult = useSessionStore((s) => s.triageResult);
  const updateStoryField = useSessionStore((s) => s.updateStoryField);
  const toggleStorySection = useSessionStore((s) => s.toggleStorySection);
  const confidenceBefore = useSessionStore((s) => s.confidenceBefore);
  const confidenceAfter = useSessionStore((s) => s.confidenceAfter);
  const followUpIntent7Days = useSessionStore((s) => s.followUpIntent7Days);
  const setConfidenceBefore = useSessionStore((s) => s.setConfidenceBefore);
  const setConfidenceAfter = useSessionStore((s) => s.setConfidenceAfter);
  const setFollowUpIntent7Days = useSessionStore(
    (s) => s.setFollowUpIntent7Days,
  );
  const clearAllData = useSessionStore((s) => s.clearAllData);

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    setPdfError(null);
    try {
      await downloadStorySheetPdf(storySheet, storySelection);
      setDownloadDone(true);
    } catch {
      setPdfError("Gagal membuat PDF di browser. Silakan coba lagi.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <section
      aria-labelledby="review-cerita-title"
      className="space-y-6 rounded-3xl border border-sky-200/20 bg-[#0d1e30]/92 p-6 sm:p-8"
    >
      <div className="space-y-2">
        <span className="inline-block rounded-full border border-amber-300/40 bg-amber-950/50 px-3 py-1 text-xs font-semibold text-amber-200">
          Siapkan Ceritamu · Review &amp; Pratinjau PDF
        </span>
        <h2
          id="review-cerita-title"
          className="text-2xl font-bold text-slate-50"
        >
          Naik ke permukaan: rapikan lembar untuk dibawa ke konselor
        </h2>
        <p className="max-w-[65ch] text-base text-slate-200">
          Semua bagian di bawah ini milikmu sepenuhnya. Edit seperlunya atau
          matikan bagian yang belum ingin kamu bagikan, lalu unduh PDF langsung
          di perangkatmu tanpa mengunggah ke server.
        </p>
        {triageResult && (
          <p className="rounded-xl border border-sky-200/15 bg-slate-900/60 px-4 py-2.5 text-sm text-sky-100">
            Ringkasan: {triageResult.ringkasan_satu_kalimat}
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Editable form with per-section toggles */}
        <div className="space-y-4">
          {FIELD_META.map((field) => {
            const included = storySelection[field.key];
            const inputId = `story-field-${field.key}`;
            const toggleId = `story-toggle-${field.key}`;
            const value = storySheet[field.key] as string;

            return (
              <div
                key={field.key}
                className="rounded-2xl border border-sky-200/15 bg-slate-900/65 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={inputId}
                    className="text-sm font-semibold text-slate-100"
                  >
                    {field.label}
                  </label>
                  <label
                    htmlFor={toggleId}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-sky-200"
                  >
                    <input
                      id={toggleId}
                      type="checkbox"
                      checked={included}
                      onChange={() => toggleStorySection(field.key)}
                      className="jc-checkbox h-4 w-4"
                    />
                    <span>Sertakan di PDF</span>
                  </label>
                </div>

                {field.multiline ? (
                  <textarea
                    id={inputId}
                    rows={3}
                    value={value}
                    disabled={!included}
                    placeholder={field.placeholder}
                    onChange={(e) =>
                      updateStoryField(field.key, e.target.value)
                    }
                    className="mt-2 w-full rounded-xl border border-slate-600 bg-[#07131f] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 disabled:opacity-50"
                  />
                ) : (
                  <input
                    id={inputId}
                    type="text"
                    value={value}
                    disabled={!included}
                    placeholder={field.placeholder}
                    onChange={(e) =>
                      updateStoryField(field.key, e.target.value)
                    }
                    className="mt-2 min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#07131f] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 disabled:opacity-50"
                  />
                )}
              </div>
            );
          })}

          {/* Self-rated disturbance scale 1-5 */}
          <div className="rounded-2xl border border-sky-200/15 bg-slate-900/65 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-100">
                Seberapa mengganggu aktivitas (skala 1–5, dinilai sendiri)
              </span>
              <label
                htmlFor="story-toggle-gangguan"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-sky-200"
              >
                <input
                  id="story-toggle-gangguan"
                  type="checkbox"
                  checked={storySelection.tingkat_gangguan}
                  onChange={() => toggleStorySection("tingkat_gangguan")}
                  className="jc-checkbox h-4 w-4"
                />
                <span>Sertakan di PDF</span>
              </label>
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  disabled={!storySelection.tingkat_gangguan}
                  onClick={() => updateStoryField("tingkat_gangguan", num)}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-3 text-sm font-bold transition-colors ${
                    storySheet.tingkat_gangguan === num
                      ? "border-amber-400 bg-[#f59e0b] text-[#07131f]"
                      : "border-slate-600 bg-[#07131f] text-slate-200 hover:border-slate-400"
                  }`}
                >
                  {num}
                </button>
              ))}
              {storySheet.tingkat_gangguan !== null && (
                <button
                  type="button"
                  onClick={() => updateStoryField("tingkat_gangguan", null)}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-600 px-3 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Kosongkan
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live A4 Preview Card */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-300/30 bg-slate-50 p-6 text-slate-900 shadow-lg">
            <p className="text-xs font-semibold tracking-wider text-sky-800 uppercase">
              Pratinjau Lembar Cerita (A4)
            </p>
            <h3 className="mt-1 text-xl font-bold text-slate-900">
              Lembar Persiapan Cerita Konseling
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Untuk membantu memulai percakapan dengan konselor atau psikolog
            </p>
            <hr className="my-3 border-slate-200" />

            <dl className="space-y-3 text-sm">
              {storySelection.kalimat_pembuka &&
                storySheet.kalimat_pembuka.trim() && (
                  <div>
                    <dt className="font-bold text-sky-900">Kalimat pembuka</dt>
                    <dd className="mt-0.5 text-slate-800">
                      &ldquo;{storySheet.kalimat_pembuka}&rdquo;
                    </dd>
                  </div>
                )}

              {storySelection.perasaan && storySheet.perasaan.trim() && (
                <div>
                  <dt className="font-bold text-sky-900">Yang dirasakan</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap text-slate-800">
                    {storySheet.perasaan}
                  </dd>
                </div>
              )}

              {storySelection.durasi && storySheet.durasi.trim() && (
                <div>
                  <dt className="font-bold text-sky-900">Sejak kapan</dt>
                  <dd className="mt-0.5 text-slate-800">{storySheet.durasi}</dd>
                </div>
              )}

              {storySelection.pemicu && storySheet.pemicu.trim() && (
                <div>
                  <dt className="font-bold text-sky-900">Pemicu</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap text-slate-800">
                    {storySheet.pemicu}
                  </dd>
                </div>
              )}

              {storySelection.tingkat_gangguan &&
                storySheet.tingkat_gangguan !== null && (
                  <div>
                    <dt className="font-bold text-sky-900">
                      Dampak ke aktivitas
                    </dt>
                    <dd className="mt-0.5 text-slate-800">
                      {storySheet.tingkat_gangguan} / 5 (penilaian sendiri)
                    </dd>
                  </div>
                )}

              {storySelection.yang_sudah_dicoba &&
                storySheet.yang_sudah_dicoba.trim() && (
                  <div>
                    <dt className="font-bold text-sky-900">
                      Hal yang sudah dicoba
                    </dt>
                    <dd className="mt-0.5 whitespace-pre-wrap text-slate-800">
                      {storySheet.yang_sudah_dicoba}
                    </dd>
                  </div>
                )}

              {storySelection.pertanyaan && storySheet.pertanyaan.trim() && (
                <div>
                  <dt className="font-bold text-sky-900">
                    Pertanyaan untuk konselor
                  </dt>
                  <dd className="mt-0.5 whitespace-pre-wrap text-slate-800">
                    {storySheet.pertanyaan}
                  </dd>
                </div>
              )}
            </dl>

            <p className="mt-5 border-t border-slate-200 pt-3 text-xs italic text-slate-600">
              Dibuat oleh pengguna dengan bantuan alat bantu Jembatan Curhat,
              bukan hasil diagnosis.
            </p>
          </div>

          {pdfError && (
            <p role="alert" className="text-sm font-medium text-rose-300">
              {pdfError}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownloadPdf}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#f59e0b] px-5 py-3 text-sm font-bold text-[#07131f] hover:bg-[#fbbf24] disabled:opacity-60"
            >
              {isDownloading ? "Menyiapkan PDF..." : "Unduh PDF (Di Perangkat)"}
            </button>

            <button
              type="button"
              onClick={() =>
                router.push("/layanan?kebutuhan=ingin_konsultasi")
              }
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-sky-300/40 bg-sky-950/60 px-5 py-3 text-sm font-semibold text-sky-100 hover:bg-sky-900/70"
            >
              Buka Peta Layanan Sesuai Kebutuhan
            </button>
          </div>

          {downloadDone && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 p-3.5 text-sm text-emerald-100"
            >
              PDF berhasil dibuat dan diunduh langsung di perangkatmu. Langkah
              berikutnya: pilih layanan yang cocok di{" "}
              <button
                type="button"
                onClick={() =>
                  router.push("/layanan?kebutuhan=ingin_konsultasi")
                }
                className="font-bold text-amber-300 underline underline-offset-4"
              >
                Peta Layanan
              </button>
              .
            </div>
          )}

          {/* Optional closing reflection metrics per PRD 8 & 14 */}
          <div className="rounded-2xl border border-sky-200/15 bg-slate-900/60 p-4 text-sm">
            <p className="font-semibold text-slate-100">
              Refleksi penutup singkat (opsional, tidak dikirim ke server)
            </p>
            <div className="mt-3 space-y-3">
              <div>
                <p className="text-xs text-slate-300">
                  Keyakinan untuk mulai bicara ke konselor sebelum &amp; sesudah
                  menyusun lembar (1–5):
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                  <span>Sebelum:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={`before-${n}`}
                      type="button"
                      onClick={() => setConfidenceBefore(n)}
                      className={`min-h-[44px] min-w-[44px] rounded-lg border px-2 font-bold ${
                        confidenceBefore === n
                          ? "border-amber-400 bg-amber-400/20 text-amber-200"
                          : "border-slate-700 text-slate-300"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                  <span>Sesudah:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={`after-${n}`}
                      type="button"
                      onClick={() => setConfidenceAfter(n)}
                      className={`min-h-[44px] min-w-[44px] rounded-lg border px-2 font-bold ${
                        confidenceAfter === n
                          ? "border-emerald-400 bg-emerald-400/20 text-emerald-200"
                          : "border-slate-700 text-slate-300"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-300">
                  Apakah kamu berencana menghubungi salah satu layanan dalam 7
                  hari ke depan?
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {(
                    [
                      ["ya", "Ya, dalam 7 hari"],
                      ["mungkin", "Masih mempertimbangkan"],
                      ["belum", "Belum dulu"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFollowUpIntent7Days(val)}
                      className={`min-h-[44px] rounded-lg border px-3 text-xs font-medium ${
                        followUpIntent7Days === val
                          ? "border-sky-400 bg-sky-400/20 text-sky-100"
                          : "border-slate-700 text-slate-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={clearAllData}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-rose-400/40 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-950/50"
                >
                  Hapus semua data sesi ini
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
