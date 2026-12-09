"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSessionStore } from "@/store/session-store";
import type { StorySectionKey, StorySheet } from "@/lib/schemas/story";
import {
  buildStoryWhatsAppUrl,
  downloadStorySheetPdf,
} from "@/lib/pdf/story-sheet";
import { useIsHydrated } from "@/lib/hooks/client-only";
import {
  LoadingSpinner,
  LoadingStatusCard,
} from "@/components/ui/loading-indicator";
import { LiraMascot } from "@/components/mascot/lira-mascot";
import { DeleteDataDialog } from "@/components/privacy/delete-data-dialog";
import { CounselorPicker } from "@/components/counselors/counselor-picker";
import {
  getCounselorProfile,
  matchCounselors,
  type ConsultMode,
} from "@/lib/counselors/directory";
import { resolveConversationTopics } from "@/lib/ai/story-topics";

const TEXT_SECTIONS: Array<{
  key: StorySectionKey;
  number: string;
  label: string;
  previewLabel: string;
  dotColor: string;
  placeholder: string;
  multiline?: boolean;
}> = [
  {
    key: "perasaan",
    number: "1",
    label: "Yang aku rasakan",
    previewLabel: "Yang saya rasakan",
    dotColor: "var(--soft-blue)",
    placeholder: "Tulis dengan katamu sendiri.",
    multiline: true,
  },
  {
    key: "durasi",
    number: "2",
    label: "Sejak kapan",
    previewLabel: "Sejak kapan",
    dotColor: "var(--mustard)",
    placeholder: "Misalnya: sekitar tiga minggu terakhir.",
  },
  {
    key: "pemicu",
    number: "3",
    label: "Pemicunya",
    previewLabel: "Pemicu yang saya sadari",
    dotColor: "var(--warm-peach)",
    placeholder: "Misalnya: tugas menumpuk, sulit tidur.",
    multiline: true,
  },
  {
    key: "yang_sudah_dicoba",
    number: "5",
    label: "Yang sudah aku coba",
    previewLabel: "Yang sudah saya coba",
    dotColor: "var(--soft-blue)",
    placeholder: "Misalnya: istirahat, bercerita ke teman.",
    multiline: true,
  },
  {
    key: "pertanyaan",
    number: "6",
    label: "Pertanyaan untuk psikolog",
    previewLabel: "Pertanyaan yang ingin saya ajukan",
    dotColor: "var(--mustard)",
    placeholder: "Misalnya: apakah ini bisa lewat BPJS?",
    multiline: true,
  },
  {
    key: "kalimat_pembuka",
    number: "7",
    label: "Kalimat pembuka (opsional)",
    previewLabel: "Kalimat pembuka",
    dotColor: "var(--warm-peach)",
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
      <span>{checked ? "Sertakan" : "Disembunyikan"}</span>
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
  const markConversationForwarded = useSessionStore((s) => s.markConversationForwarded);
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

  // Handover ke Konselor (PRD v1.4 F4 Opsi 3 & F8)
  const connectedUser = useSessionStore((s) => s.connectedUser);
  const triageResult = useSessionStore((s) => s.triageResult);
  const crisisSignal = useSessionStore((s) => s.crisisSignal);
  const messages = useSessionStore((s) => s.messages);
  const [studentAlias, setStudentAlias] = useState(
    connectedUser?.name
      ? `${connectedUser.name} (Samaran)`
      : "Pengguna (Nama Panggilan)",
  );
  const [allowRawTranscript, setAllowRawTranscript] = useState(false);
  const [isSendingTicket, setIsSendingTicket] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(
    null,
  );
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [consultMode, setConsultMode] = useState<ConsultMode>("daring");
  const selectedTopics = useSessionStore((s) => s.selectedTopics);
  // Isi cerita menang atas topik yang dipilih di awal (lihat resolveConversationTopics).
  const storyDomains =
    triageResult?.domain && triageResult.domain.length > 0
      ? triageResult.domain
      : resolveConversationTopics(
          messages.filter((m) => m.role === "user").map((m) => m.content),
          selectedTopics,
        ).domains;
  // Rekomendasi teratas dipilih otomatis; pengguna bisa mengganti atau memilih antrean umum.
  // Pengguna sungguhan tidak diarahkan otomatis ke profil contoh (simulasi): bawaannya Antrean umum.
  const pickDefaultCounselor = (mode: ConsultMode): string | null => {
    const judge = Boolean(connectedUser?.email.startsWith("juri-"));
    const top = matchCounselors({ domains: storyDomains, mode })
      .map((m) => m.profile)
      .find((p) => judge || !p.isSimulasi);
    return top?.id ?? null;
  };
  const [selectedCounselorId, setSelectedCounselorId] = useState<string | null>(() =>
    pickDefaultCounselor("daring"),
  );
  const handleModeChange = (mode: ConsultMode) => {
    setConsultMode(mode);
    const current = getCounselorProfile(selectedCounselorId);
    if (current && !current.mode.includes(mode)) {
      setSelectedCounselorId(pickDefaultCounselor(mode));
    }
  };
  const selectedCounselor = getCounselorProfile(selectedCounselorId);
  // Profil simulasi hanya contoh demo: pengguna harus sadar ceritanya tidak dibaca psikolog sungguhan.
  const isJudgeAccount = Boolean(connectedUser?.email.startsWith("juri-"));
  const needsDemoAck = Boolean(selectedCounselor?.isSimulasi) && !isJudgeAccount;
  const [demoAck, setDemoAck] = useState(false);

  const handleSendToCounselor = async () => {
    if (isSendingTicket) return;
    if (needsDemoAck && !demoAck) {
      setTicketError("Centang dulu bahwa kamu paham ini profil contoh untuk demo, atau pilih Antrean umum.");
      return;
    }
    setIsSendingTicket(true);
    setTicketError(null);
    try {
      // Tanpa mode tamu: pengirim selalu pengguna yang sudah masuk.
      if (!connectedUser) {
        setTicketError("Sesi berakhir. Masuk lagi untuk mengirim cerita.");
        return;
      }
      if (connectedUser.role !== "STUDENT") {
        setTicketError(
          "Kamu sedang masuk sebagai psikolog atau admin. Keluar dulu untuk mengirim cerita.",
        );
        return;
      }

      const aiLevel =
        triageResult?.level === "krisis_akut" || crisisSignal === "explicit"
          ? "KRISIS"
          : triageResult?.level === "ringan"
            ? "RINGAN"
            : "PROFESIONAL";

      // Hanya bagian yang dipilih pengguna (toggle "Sertakan") yang dikirim ke konselor.
      const selectedSheet: StorySheet = {
        ...storySheet,
        ...Object.fromEntries(
          (Object.keys(storySheet) as StorySectionKey[])
            .filter((key) => !storySelection[key])
            .map((key) => [key, key === "tingkat_gangguan" ? null : ""]),
        ),
      };

      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storySheet: selectedSheet,
          studentAlias: studentAlias.trim() || "Pengguna (Samaran)",
          aiTriageLevel: aiLevel,
          // Server menentukan level akhir (tidak pernah di bawah level AI/sinyal krisis).
          sessionCrisisSignal: crisisSignal,
          counselorProfileId: selectedCounselorId,
          consultMode,
          allowRawTranscript,
          rawTranscript: allowRawTranscript
            ? messages.map((m) => ({ role: m.role, content: m.content }))
            : undefined,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { ticket: { id: string } };
        setSubmittedTicketId(data.ticket.id);
        // Percakapan ini sudah diteruskan ke psikolog: di riwayat hanya bisa dilihat, tidak dilanjutkan.
        markConversationForwarded(data.ticket.id);
      } else {
        setTicketError(
          "Cerita belum terkirim. Coba lagi.",
        );
      }
    } catch {
      setTicketError("Koneksi terputus. Coba lagi.");
    } finally {
      setIsSendingTicket(false);
    }
  };

  const whatsappHandoverUrl = buildStoryWhatsAppUrl(
    storySheet,
    storySelection,
    null,
    "Layanan Psikolog & Konseling Profesional",
  );

  const handleDownloadPdf = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setPdfError(null);
    try {
      await downloadStorySheetPdf(storySheet, storySelection);
      setDownloadDone(true);
    } catch {
      setPdfError(
        "PDF belum bisa dibuat. Coba lagi.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const renderFieldCard = (field: (typeof TEXT_SECTIONS)[number]) => {
    const included = storySelection[field.key];
    const inputId = `story-field-${field.key}`;
    const value = storySheet[field.key] as string;

    return (
      <section
        key={field.key}
        className={`rounded-2xl p-5 transition-opacity ${included ? "" : "opacity-75"}`}
        style={{
          backgroundColor: "var(--surface)",
          border: "1.5px solid var(--border-dark)",
          boxShadow: "3.5px 3.5px 0px #2d2a26",
          overflowWrap: "anywhere",
        }}
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={inputId}
            className="flex items-center gap-2 text-[0.9375rem] font-bold text-[#2D2A26]"
          >
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{
                backgroundColor: field.dotColor,
                border: "1.5px solid var(--border-dark)",
              }}
              aria-hidden="true"
            />
            <span>
              {field.number}. {field.label}
            </span>
          </label>

          <Switch
            checked={included}
            onChange={() => toggleStorySection(field.key)}
            label={`Sertakan bagian ${field.label} di lembar`}
          />
        </div>

        {field.multiline ? (
          <textarea
            id={inputId}
            rows={2}
            value={value}
            disabled={!included}
            placeholder={field.placeholder}
            onChange={(e) => updateStoryField(field.key, e.target.value)}
            className="field min-h-[72px] bg-[#FAF8F3] text-base sm:text-[0.9375rem] focus:bg-[#FFFFFF]"
          />
        ) : (
          <input
            id={inputId}
            type="text"
            value={value}
            disabled={!included}
            placeholder={field.placeholder}
            onChange={(e) => updateStoryField(field.key, e.target.value)}
            className="field bg-[#FAF8F3] text-base sm:text-[0.9375rem] focus:bg-[#FFFFFF]"
          />
        )}
      </section>
    );
  };

  const hasVisiblePreviewSection =
    (storySelection.perasaan && storySheet.perasaan.trim().length > 0) ||
    (storySelection.durasi && storySheet.durasi.trim().length > 0) ||
    (storySelection.pemicu && storySheet.pemicu.trim().length > 0) ||
    (storySelection.tingkat_gangguan && storySheet.tingkat_gangguan !== null) ||
    (storySelection.yang_sudah_dicoba &&
      storySheet.yang_sudah_dicoba.trim().length > 0) ||
    (storySelection.pertanyaan && storySheet.pertanyaan.trim().length > 0) ||
    (storySelection.kalimat_pembuka &&
      storySheet.kalimat_pembuka.trim().length > 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Header Judul dengan Maskot Lira Reaktif (Reflect -> Proud) */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div
            className="chip chip-warning mb-3 px-3.5 py-1.5 text-[0.8125rem] font-bold"
            style={{ boxShadow: "var(--shadow-xs)" }}
          >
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
              <line x1="4" y1="21" x2="4" y2="14" />
              <line x1="4" y1="10" x2="4" y2="3" />
              <line x1="12" y1="21" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12" y2="3" />
              <line x1="20" y1="21" x2="20" y2="16" />
              <line x1="20" y1="12" x2="20" y2="3" />
              <line x1="2" y1="14" x2="6" y2="14" />
              <line x1="10" y1="8" x2="14" y2="8" />
              <line x1="18" y1="16" x2="22" y2="16" />
            </svg>
            <span>Fleksibel &amp; Dapat Disesuaikan</span>
          </div>

          <h1
            id="konten-utama"
            tabIndex={-1}
            className="t-h1 prose-measure mb-2 font-bold tracking-tight"
          >
            Periksa lembar ceritamu
          </h1>
          <p
            className="t-body max-w-2xl leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            Ubah atau sembunyikan bagian yang tidak ingin kamu bagikan.
          </p>

          <div className="mt-3 lg:hidden">
            <a
              href="#pratinjau-heading"
              className="btn btn-secondary btn-sm w-full sm:w-auto"
            >
              <span>Lihat Pratinjau Lembar A4</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 5v14" />
                <path d="m19 12-7 7-7-7" />
              </svg>
            </a>
          </div>
        </div>

        <div
          className="flex shrink-0 items-center justify-center self-start rounded-2xl p-2 sm:self-center"
          style={{
            backgroundColor: "var(--bg-light)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <LiraMascot
            state={
              isDownloading || isSendingTicket
                ? "thinking"
                : downloadDone || submittedTicketId
                  ? "proud"
                  : "reflect"
            }
            size={76}
            showBadge
          />
        </div>
      </section>

      {manualFallbackNotice && (
        <div
          role="status"
          aria-live="polite"
          className="status-note status-note--warning"
        >
          <p className="t-body font-medium">
            Ringkasan otomatis belum berhasil. Lengkapi bagian di bawah;
            sebagian sudah terisi.
          </p>
        </div>
      )}

      {/* Grid Side-by-Side 12 Kolom: Kiri Editor (7), Kanan Live Paper Preview (5) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Kolom Kiri: Form Editor Interaktif + Aksi + Refleksi Opsional */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          {TEXT_SECTIONS.slice(0, 3).map(renderFieldCard)}

          {/* Bagian 4: Skala Gangguan 1-5 */}
          <section
            className={`rounded-2xl p-5 transition-opacity ${
              storySelection.tingkat_gangguan ? "" : "opacity-75"
            }`}
            style={{
              backgroundColor: "var(--surface)",
              border: "1.5px solid var(--border-dark)",
              boxShadow: "3.5px 3.5px 0px #2d2a26",
            }}
          >
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-[0.9375rem] font-bold text-[#2D2A26]">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{
                    backgroundColor: "var(--mint)",
                    border: "1.5px solid var(--border-dark)",
                  }}
                  aria-hidden="true"
                />
                <span>4. Seberapa mengganggu (1–5)</span>
              </p>

              <Switch
                checked={storySelection.tingkat_gangguan}
                onChange={() => toggleStorySection("tingkat_gangguan")}
                label="Sertakan skala gangguan di lembar"
              />
            </div>

            <p className="t-meta mb-3">
              1 = hampir tidak mengganggu, 5 = sangat mengganggu.
            </p>

            <div className="flex flex-wrap items-center gap-2">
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
                  className="btn-text ml-1 text-[0.875rem]"
                >
                  Kosongkan
                </button>
              )}
            </div>
          </section>

          {TEXT_SECTIONS.slice(3).map(renderFieldCard)}

          {pdfError && (
            <div role="alert" className="status-note status-note--danger">
              <p className="t-body font-semibold">{pdfError}</p>
            </div>
          )}

          {/* Tiga Opsi Handover PRD v1.5 F4: Unduh PDF, Kirim WhatsApp, & Kirim ke Psikolog / Konselor */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                aria-disabled={isDownloading}
                onClick={handleDownloadPdf}
                className="btn btn-primary min-h-[48px] flex-1 rounded-xl"
              >
                {isDownloading ? (
                  <LoadingSpinner size={18} />
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                )}
                <span>
                  {isDownloading ? "Menyiapkan PDF..." : "Unduh PDF"}
                </span>
              </button>

              <a
                href={whatsappHandoverUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary min-h-[48px] flex-1 rounded-xl"
                style={{ backgroundColor: "var(--mint)" }}
              >
                <span>Kirim via WhatsApp</span>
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
              </a>
            </div>

            {/* Opsi 3: Kirim ke Psikolog / Konselor */}
            <div
              className="space-y-3 rounded-2xl p-4"
              style={{
                backgroundColor: "var(--bg-light)",
                border: "1.5px solid var(--border-dark)",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <span className="block text-[0.875rem] font-bold text-[#2D2A26]">
                Kirim ke psikolog
              </span>

              <CounselorPicker
                domains={storyDomains}
                mode={consultMode}
                onModeChange={handleModeChange}
                selectedId={selectedCounselorId}
                onSelect={setSelectedCounselorId}
              />

              {needsDemoAck && (
                <label
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2.5 text-xs text-[#2D2A26]"
                  style={{ backgroundColor: "var(--warning-bg)", border: "1.5px solid var(--border-dark)" }}
                >
                  <input
                    type="checkbox"
                    checked={demoAck}
                    onChange={(e) => setDemoAck(e.target.checked)}
                    className="check-input mt-0.5 shrink-0"
                  />
                  <span>
                    <strong>Ini profil contoh untuk demo.</strong> Ceritamu tidak akan dibaca psikolog
                    sungguhan. Centang untuk melanjutkan sebagai demo, atau pilih <em>Antrean umum</em>.
                  </span>
                </label>
              )}

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  value={studentAlias}
                  onChange={(e) => setStudentAlias(e.target.value)}
                  aria-label="Nama panggilan atau samaran untuk psikolog atau konselor"
                  placeholder="Nama panggilan / samaran"
                  className="field min-h-[44px] flex-1 bg-[#FFFFFF] text-base sm:text-[0.875rem]"
                />
                <button
                  type="button"
                  disabled={isSendingTicket || (needsDemoAck && !demoAck)}
                  onClick={() => void handleSendToCounselor()}
                  className="btn btn-secondary min-h-[44px] shrink-0 rounded-xl bg-[#A2D2DF]"
                >
                  {isSendingTicket && <LoadingSpinner size={16} />}
                  <span>
                    {isSendingTicket
                      ? "Mengirim..."
                      : "Kirim"}
                  </span>
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#2D2A26]/20 bg-[#FFFFFF] px-3 py-2 text-xs text-[#2D2A26]">
                <input
                  type="checkbox"
                  checked={allowRawTranscript}
                  onChange={(e) => setAllowRawTranscript(e.target.checked)}
                  className="check-input shrink-0"
                />
                <span>
                  Sertakan juga isi percakapan lengkap (opsional)
                </span>
              </label>

              {ticketError && (
                <p role="alert" className="text-xs font-semibold text-[#7D2114]">
                  {ticketError}
                </p>
              )}

              {submittedTicketId && (
                <div
                  role="status"
                  className="status-note status-note--success space-y-2 text-[0.875rem]"
                >
                  <p className="font-bold">
                    Terkirim ke{" "}
                    {selectedCounselor
                      ? `${selectedCounselor.nama}, ${selectedCounselor.gelar}`
                      : "antrean umum"}{" "}
                    (Tiket #{submittedTicketId}).
                  </p>
                  <p className="text-xs">
                    {consultMode === "daring"
                      ? "Setelah sesi dijadwalkan, tombol WhatsApp ke psikolog muncul di dasbor."
                      : "Setelah dijadwalkan, waktu dan lokasi muncul di dasbor."}
                  </p>
                  <p className="text-xs">
                    Mau Lira menanyakan kabarmu besok?{" "}
                    <Link href="/notifikasi?next=/dasbor" className="font-bold underline">
                      Atur pengingat WhatsApp
                    </Link>{" "}
                    (opsional).
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/dasbor"
                      className="btn btn-secondary btn-sm bg-[#FFFFFF] text-xs"
                    >
                      Lihat status di dasbor
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => router.push("/layanan?kebutuhan=ingin_konsultasi")}
              className="btn btn-secondary min-h-[48px] w-full rounded-xl"
              style={{ backgroundColor: "var(--surface)" }}
            >
              <span>Layanan & panduan BPJS</span>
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
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>
          </div>

          {isDownloading && (
            <LoadingStatusCard
              compact
              title="Membuat PDF..."
              description="PDF dibuat langsung di perangkatmu."
            />
          )}

          {downloadDone && (
            <div
              role="status"
              aria-live="polite"
              className="status-note status-note--success"
            >
              <p className="t-body font-semibold">
                PDF tersimpan di perangkatmu.
              </p>
              <p
                className="t-body mt-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Bawa ke psikolog atau layanan pilihanmu.
              </p>
              <div className="mt-3">
                <Link
                  href="/layanan?kebutuhan=ingin_konsultasi"
                  className="btn btn-secondary btn-sm"
                >
                  Lihat layanan
                </Link>
              </div>
            </div>
          )}

          {/* Refleksi Penutup Opsional & Kontrol Hapus Data */}
          <section
            aria-labelledby="refleksi-heading"
            className="mt-6 space-y-4 rounded-2xl p-5 sm:p-6"
            style={{
              backgroundColor: "var(--bg-light)",
              border: "1.5px solid var(--border-dark)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div>
              <h2 id="refleksi-heading" className="t-h3">
                Dua pertanyaan singkat (opsional)
              </h2>
              <p className="t-meta mt-0.5">
                Jawabanmu hanya tersimpan di tab ini.
              </p>
            </div>

            <div>
              <p className="t-meta mb-2">
                Seberapa yakin kamu untuk bicara dengan psikolog?
              </p>
              <div className="space-y-2">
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
              <p className="t-meta mb-2">
                Kamu berencana menghubungi layanan dalam 7 hari ke depan?
              </p>
              <div className="flex flex-wrap gap-2">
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
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div
              className="pt-3"
              style={{ borderTop: "1px solid var(--line-soft)" }}
            >
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="btn btn-danger w-full sm:w-auto"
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

        {/* Kolom Kanan: Sticky Live Preview A4 Kertas Editorial (5 Kolom) */}
        <aside
          aria-labelledby="pratinjau-heading"
          className="min-w-0 space-y-5 rounded-3xl p-6 sm:p-7 lg:sticky lg:top-24 lg:col-span-5"
          style={{
            backgroundColor: "var(--bg-light)",
            border: "2px solid var(--border-dark)",
            boxShadow: "var(--shadow-modal)",
          }}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-2 pb-4"
            style={{ borderBottom: "1px solid rgba(45, 42, 38, 0.2)" }}
          >
            <div>
              <span
                className="text-[0.75rem] font-bold tracking-wider uppercase"
                style={{ color: "var(--text-secondary)" }}
              >
                Pratinjau
              </span>
              <h2 id="pratinjau-heading" className="t-h2 font-bold">
                Lembar Cerita
              </h2>
            </div>
            <span className="chip chip-success shrink-0 px-2.5 py-1 text-[0.75rem]">
              A4 Ringkas
            </span>
          </div>

          {/* Kertas Putih Pratinjau PDF */}
          <div
            className="space-y-4 rounded-2xl p-5 sm:p-6 text-[0.875rem] leading-relaxed"
            style={{
              backgroundColor: "var(--surface)",
              border: "1.5px solid var(--border-dark)",
              boxShadow: "var(--shadow-xs)",
              overflowWrap: "anywhere",
            }}
          >
            <div
              className="pb-3"
              style={{ borderBottom: "1px solid var(--line-soft)" }}
            >
              <span className="block text-[0.9375rem] font-bold text-[#2D2A26]">
                Disiapkan dengan LIRA
              </span>
              <p
                className="text-[0.75rem]"
                style={{ color: "var(--text-secondary)" }}
              >
                Bukan diagnosis
                {hydrated
                  ? ` • ${new Intl.DateTimeFormat("id-ID", {
                      dateStyle: "long",
                    }).format(new Date())}`
                  : ""}
              </p>
            </div>

            {!hasVisiblePreviewSection ? (
              <p
                className="text-[0.8125rem] italic"
                style={{ color: "var(--text-secondary)" }}
              >
                Semua bagian masih kosong atau disembunyikan.
              </p>
            ) : (
              <div className="space-y-3.5">
                {storySelection.perasaan && storySheet.perasaan.trim() && (
                  <div>
                    <h3 className="mb-1 text-[0.875rem] font-bold text-[#2D2A26]">
                      1. Yang aku rasakan
                    </h3>
                    <p
                      className="paper-quote rounded-lg p-3 text-[0.8125rem] whitespace-pre-wrap"
                      style={{
                        backgroundColor: "var(--bg-light)",
                        border: "1px solid rgba(45, 42, 38, 0.2)",
                        borderLeft: "3px solid var(--mustard)",
                        color: "var(--text-primary)",
                      }}
                    >
                      &ldquo;{storySheet.perasaan}&rdquo;
                    </p>
                  </div>
                )}

                {storySelection.durasi && storySheet.durasi.trim() && (
                  <div>
                    <h3 className="mb-0.5 text-[0.875rem] font-bold text-[#2D2A26]">
                      2. Sejak kapan
                    </h3>
                    <p
                      className="text-[0.8125rem]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {storySheet.durasi}
                    </p>
                  </div>
                )}

                {storySelection.pemicu && storySheet.pemicu.trim() && (
                  <div>
                    <h3 className="mb-0.5 text-[0.875rem] font-bold text-[#2D2A26]">
                      3. Pemicunya
                    </h3>
                    <p
                      className="text-[0.8125rem] whitespace-pre-wrap"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {storySheet.pemicu}
                    </p>
                  </div>
                )}

                {storySelection.tingkat_gangguan &&
                  storySheet.tingkat_gangguan !== null && (
                    <div>
                      <h3 className="mb-1 text-[0.875rem] font-bold text-[#2D2A26]">
                        4. Seberapa Mengganggu Aktivitas
                      </h3>
                      <p
                        className="tnum flex items-center gap-1.5 text-[0.8125rem]"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span
                            key={n}
                            aria-hidden="true"
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: "50%",
                              border: "1.5px solid var(--border-dark)",
                              backgroundColor:
                                n <= (storySheet.tingkat_gangguan ?? 0)
                                  ? "var(--border-dark)"
                                  : "transparent",
                            }}
                          />
                        ))}
                        <span className="ml-1 font-medium text-[#2D2A26]">
                          {storySheet.tingkat_gangguan} dari 5
                        </span>
                      </p>
                    </div>
                  )}

                {storySelection.yang_sudah_dicoba &&
                  storySheet.yang_sudah_dicoba.trim() && (
                    <div>
                      <h3 className="mb-0.5 text-[0.875rem] font-bold text-[#2D2A26]">
                        5. Yang sudah dicoba
                      </h3>
                      <p
                        className="text-[0.8125rem] whitespace-pre-wrap"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {storySheet.yang_sudah_dicoba}
                      </p>
                    </div>
                  )}

                {storySelection.pertanyaan && storySheet.pertanyaan.trim() && (
                  <div>
                    <h3 className="mb-0.5 text-[0.875rem] font-bold text-[#2D2A26]">
                      6. Pertanyaan untuk psikolog
                    </h3>
                    <p
                      className="text-[0.8125rem] whitespace-pre-wrap"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {storySheet.pertanyaan}
                    </p>
                  </div>
                )}

                {storySelection.kalimat_pembuka &&
                  storySheet.kalimat_pembuka.trim() && (
                    <div
                      className="rounded-lg p-3"
                      style={{
                        backgroundColor: "var(--bg-light)",
                        border: "1px solid var(--border-dark)",
                      }}
                    >
                      <h3 className="mb-0.5 text-[0.8125rem] font-bold text-[#2D2A26]">
                        7. Kalimat pembuka
                      </h3>
                      <p
                        className="text-[0.8125rem] italic"
                        style={{ color: "var(--text-primary)" }}
                      >
                        &ldquo;{storySheet.kalimat_pembuka}&rdquo;
                      </p>
                    </div>
                  )}
              </div>
            )}

            <p
              className="pt-3 text-[0.75rem]"
              style={{
                color: "var(--text-secondary)",
                borderTop: "1px solid var(--line-soft)",
              }}
            >
              Dibuat oleh pengguna dengan bantuan alat bantu. Bukan hasil
              diagnosis.
            </p>
          </div>

          <p
            className="text-center text-[0.8125rem] italic"
            style={{ color: "var(--text-secondary)" }}
          >
            Bawa PDF ini ke psikolog atau Puskesmas supaya tidak perlu mulai
            dari nol.
          </p>
        </aside>
      </div>
    </div>
  );
}
