"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSessionStore } from "@/store/session-store";
import type { StorySectionKey } from "@/lib/schemas/story";
import { downloadStorySheetPdf } from "@/lib/pdf/story-sheet";
import { useIsHydrated } from "@/lib/hooks/client-only";
import { DeleteDataDialog } from "@/components/privacy/delete-data-dialog";

const FIELD_META: Array<{
  key: StorySectionKey;
  label: string;
  placeholder: string;
  multiline?: boolean;
}> = [
  {
    key: "perasaan",
    label: "Yang saya rasakan",
    placeholder: "Tulis dengan katamu sendiri.",
    multiline: true,
  },
  {
    key: "durasi",
    label: "Sejak kapan",
    placeholder: "Misalnya: sekitar tiga minggu terakhir.",
  },
  {
    key: "pemicu",
    label: "Pemicu yang saya sadari",
    placeholder: "Misalnya: tugas menumpuk, sulit tidur.",
    multiline: true,
  },
  {
    key: "yang_sudah_dicoba",
    label: "Yang sudah saya coba",
    placeholder: "Misalnya: istirahat, bercerita ke teman.",
    multiline: true,
  },
  {
    key: "pertanyaan",
    label: "Pertanyaan yang ingin saya ajukan",
    placeholder: "Misalnya: apakah ini bisa lewat BPJS?",
    multiline: true,
  },
  {
    key: "kalimat_pembuka",
    label: "Kalimat pembuka",
    placeholder: "Aku bingung mulai dari mana, tapi...",
    multiline: true,
  },
];

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="switch shrink-0"
    >
      <span className="switch-track" aria-hidden="true">
        <span className="switch-knob" />
      </span>
      <span>{checked ? "Disertakan" : "Tidak disertakan"}</span>
    </button>
  );
}

export function StoryReview() {
  const router = useRouter();
  const hydrated = useIsHydrated();
  const storySheet = useSessionStore((s) => s.storySheet);
  const storySelection = useSessionStore((s) => s.storySelection);
  const manualFallbackNotice = useSessionStore((s) => s.manualFallbackNotice);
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

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleDownloadPdf = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setPdfError(null);
    try {
      await downloadStorySheetPdf(storySheet, storySelection);
      setDownloadDone(true);
    } catch {
      setPdfError(
        "PDF belum bisa dibuat di perangkat ini. Coba lagi, atau salin bagian yang kamu butuhkan.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="stack-8">
      <section>
        <h1 id="konten-utama" tabIndex={-1} className="t-h1 prose-measure">
          Periksa ceritamu
        </h1>
        <p
          className="t-body prose-measure mt-3"
          style={{ color: "var(--text-secondary)" }}
        >
          Semua bagian ini milikmu. Edit seperlunya, atau matikan bagian yang
          belum ingin kamu bagikan. PDF dibuat di perangkatmu.
        </p>
      </section>

      {manualFallbackNotice && (
        <div
          role="status"
          aria-live="polite"
          className="status-note"
          style={{ borderColor: "rgba(255,210,122,0.55)" }}
        >
          <p className="t-body" style={{ color: "var(--warning)" }}>
            Ringkasan belum bisa dibuat otomatis. Isi lembar ini sendiri,
            beberapa bagian sudah kami isi.
          </p>
        </div>
      )}

      <section aria-labelledby="bagian-cerita" className="stack-4">
        <h2 id="bagian-cerita" className="visually-hidden">
          Bagian cerita
        </h2>

        {FIELD_META.map((field) => {
          const included = storySelection[field.key];
          const inputId = `story-field-${field.key}`;
          const value = storySheet[field.key] as string;

          return (
            <div key={field.key} className="glass card">
              <label htmlFor={inputId} className="field-label">
                {field.label}
              </label>

              {field.multiline ? (
                <textarea
                  id={inputId}
                  rows={3}
                  value={value}
                  disabled={!included}
                  placeholder={field.placeholder}
                  onChange={(e) => updateStoryField(field.key, e.target.value)}
                  className="field mt-1"
                />
              ) : (
                <input
                  id={inputId}
                  type="text"
                  value={value}
                  disabled={!included}
                  placeholder={field.placeholder}
                  onChange={(e) => updateStoryField(field.key, e.target.value)}
                  className="field mt-1"
                />
              )}

              <div className="mt-3">
                <Switch
                  checked={included}
                  onChange={() => toggleStorySection(field.key)}
                  label={`Sertakan ${field.label} di lembar`}
                />
              </div>
            </div>
          );
        })}

        {/* Skala 1–5, dinilai sendiri (DESIGN 14) */}
        <div className="glass card">
          <p className="field-label">
            Seberapa mengganggu aktivitas saya
            <span
              className="t-meta block"
              style={{ fontWeight: 400, marginTop: 2 }}
            >
              Skala 1 sampai 5, dinilai sendiri.
            </span>
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                disabled={!storySelection.tingkat_gangguan}
                aria-pressed={storySheet.tingkat_gangguan === num}
                onClick={() => updateStoryField("tingkat_gangguan", num)}
                className="chip-filter tnum justify-center"
                style={{ minWidth: 44 }}
              >
                {num}
              </button>
            ))}
            {storySheet.tingkat_gangguan !== null && (
              <button
                type="button"
                onClick={() => updateStoryField("tingkat_gangguan", null)}
                className="btn-text"
              >
                Kosongkan
              </button>
            )}
          </div>

          <div className="mt-3">
            <Switch
              checked={storySelection.tingkat_gangguan}
              onChange={() => toggleStorySection("tingkat_gangguan")}
              label="Sertakan skala gangguan di lembar"
            />
          </div>
        </div>
      </section>

      {/* Pratinjau tema kertas (DESIGN 5.3 & 14) */}
      <section aria-labelledby="pratinjau-heading" className="stack-4">
        <h2 id="pratinjau-heading" className="t-h3">
          Pratinjau lembar
        </h2>

        <div className="paper">
          <h3 className="t-h3" style={{ color: "var(--paper-accent)" }}>
            Lembar Cerita
          </h3>
          <p className="paper-muted t-meta" style={{ color: "var(--paper-muted)" }}>
            {hydrated
              ? new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(
                  new Date(),
                )
              : ""}
          </p>

          <div className="mt-4 space-y-4">
            {storySelection.perasaan && storySheet.perasaan.trim() && (
              <div>
                <h4 className="t-label" style={{ color: "var(--paper-accent)" }}>
                  Yang saya rasakan
                </h4>
                <p className="paper-quote mt-1 whitespace-pre-wrap">
                  {storySheet.perasaan}
                </p>
              </div>
            )}

            {storySelection.durasi && storySheet.durasi.trim() && (
              <div>
                <h4 className="t-label" style={{ color: "var(--paper-accent)" }}>
                  Sejak kapan
                </h4>
                <p className="mt-1">{storySheet.durasi}</p>
              </div>
            )}

            {storySelection.pemicu && storySheet.pemicu.trim() && (
              <div>
                <h4 className="t-label" style={{ color: "var(--paper-accent)" }}>
                  Pemicu yang saya sadari
                </h4>
                <p className="mt-1 whitespace-pre-wrap">{storySheet.pemicu}</p>
              </div>
            )}

            {storySelection.tingkat_gangguan &&
              storySheet.tingkat_gangguan !== null && (
                <div>
                  <h4
                    className="t-label"
                    style={{ color: "var(--paper-accent)" }}
                  >
                    Seberapa mengganggu aktivitas saya
                  </h4>
                  <p className="mt-1 tnum flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        aria-hidden="true"
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          border: "1px solid var(--paper-accent)",
                          background:
                            n <= (storySheet.tingkat_gangguan ?? 0)
                              ? "var(--paper-accent)"
                              : "transparent",
                        }}
                      />
                    ))}
                    <span className="ml-1">
                      {storySheet.tingkat_gangguan} dari 5
                    </span>
                  </p>
                </div>
              )}

            {storySelection.yang_sudah_dicoba &&
              storySheet.yang_sudah_dicoba.trim() && (
                <div>
                  <h4 className="t-label" style={{ color: "var(--paper-accent)" }}>
                    Yang sudah saya coba
                  </h4>
                  <p className="mt-1 whitespace-pre-wrap">
                    {storySheet.yang_sudah_dicoba}
                  </p>
                </div>
              )}

            {storySelection.pertanyaan && storySheet.pertanyaan.trim() && (
              <div>
                <h4 className="t-label" style={{ color: "var(--paper-accent)" }}>
                  Pertanyaan yang ingin saya ajukan
                </h4>
                <p className="mt-1 whitespace-pre-wrap">
                  {storySheet.pertanyaan}
                </p>
              </div>
            )}

            {storySelection.kalimat_pembuka &&
              storySheet.kalimat_pembuka.trim() && (
                <div
                  style={{
                    border: "1px solid var(--paper-muted)",
                    borderRadius: 10,
                    padding: "0.75rem",
                  }}
                >
                  <h4
                    className="t-label"
                    style={{ color: "var(--paper-accent)" }}
                  >
                    Kalimat pembuka
                  </h4>
                  <p className="mt-1">&ldquo;{storySheet.kalimat_pembuka}&rdquo;</p>
                </div>
              )}
          </div>

          <p
            className="t-meta mt-5"
            style={{
              color: "var(--paper-muted)",
              borderTop: "1px solid rgba(11,34,54,0.15)",
              paddingTop: "0.75rem",
            }}
          >
            Dibuat oleh pengguna dengan bantuan alat bantu. Bukan hasil
            diagnosis.
          </p>
        </div>

        {pdfError && (
          <p role="alert" className="t-body" style={{ color: "var(--danger)" }}>
            {pdfError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            aria-disabled={isDownloading}
            onClick={handleDownloadPdf}
            className="btn btn-primary"
          >
            {isDownloading ? "Menyiapkan PDF..." : "Unduh Lembar Cerita"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/layanan?kebutuhan=ingin_konsultasi")}
            className="btn btn-secondary"
          >
            Lihat layanan yang cocok
          </button>
        </div>

        {downloadDone && (
          <div
            role="status"
            aria-live="polite"
            className="status-note"
            style={{ borderColor: "rgba(142,230,168,0.5)" }}
          >
            <p className="t-body" style={{ color: "var(--success)" }}>
              PDF sudah diunduh di perangkatmu.
            </p>
            <p
              className="t-body mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Langkah berikutnya: pilih layanan yang cocok untuk mulai
              menghubungi konselor atau psikolog.
            </p>
            <div className="mt-3">
              <Link
                href="/layanan?kebutuhan=ingin_konsultasi"
                className="btn btn-secondary btn-sm"
              >
                Buka Peta Layanan sekarang
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Refleksi penutup opsional, tidak dikirim ke server */}
      <section aria-labelledby="refleksi-heading" className="stack-4">
        <h2 id="refleksi-heading" className="t-h3">
          Setelah ini
        </h2>
        <p className="t-meta">
          Opsional. Tidak dikirim ke mana pun, hanya untuk kamu sendiri.
        </p>

        <div>
          <p className="t-meta">
            Keyakinan untuk mulai bicara dengan konselor, sebelum dan sesudah
            menyusun lembar.
          </p>
          <div className="mt-2 space-y-2">
            {(
              [
                ["Sebelum", confidenceBefore, setConfidenceBefore],
                ["Sesudah", confidenceAfter, setConfidenceAfter],
              ] as const
            ).map(([label, value, setter]) => (
              <div key={label} className="flex flex-wrap items-center gap-2">
                <span className="t-meta" style={{ minWidth: 64 }}>
                  {label}
                </span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={`${label}-${n}`}
                    type="button"
                    aria-pressed={value === n}
                    aria-label={`${label}: ${n} dari 5`}
                    onClick={() => setter(n)}
                    className="chip-filter tnum justify-center"
                    style={{ minWidth: 44 }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="t-meta">
            Apakah kamu berencana menghubungi salah satu layanan dalam 7 hari ke
            depan?
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(
              [
                ["ya", "Ya"],
                ["mungkin", "Masih mempertimbangkan"],
                ["belum", "Belum dulu"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                aria-pressed={followUpIntent7Days === val}
                onClick={() => setFollowUpIntent7Days(val)}
                className="chip-filter"
              >
                {followUpIntent7Days === val && (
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
                )}
                {label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--line)", paddingTop: "1rem" }}>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="btn btn-danger"
          >
            Hapus semua data
          </button>
          <DeleteDataDialog
            open={deleteOpen}
            onClose={() => setDeleteOpen(false)}
          />
        </div>
      </section>
    </div>
  );
}
