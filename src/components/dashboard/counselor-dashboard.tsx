"use client";

import { useCallback, useEffect, useState } from "react";
import { useSessionStore } from "@/store/session-store";
import type {
  CaseTicketRecord,
  ConnectedUser,
  DbTicketStatus,
  DbTriageLevel,
} from "@/lib/db/connected-store";
import {
  LoadingSpinner,
  LoadingStatusCard,
} from "@/components/ui/loading-indicator";

const TRIAGE_BADGE: Record<
  DbTriageLevel,
  { label: string; bg: string; priorityText: string }
> = {
  KRISIS: {
    label: "Prioritas 1 · Krisis Akut",
    bg: "var(--warm-peach)",
    priorityText: "Darurat Keselamatan",
  },
  PROFESIONAL: {
    label: "Prioritas 2 · Perlu Dukungan Profesional",
    bg: "var(--mustard)",
    priorityText: "Konseling Terjadwal",
  },
  RINGAN: {
    label: "Prioritas 3 · Ringan",
    bg: "var(--mint)",
    priorityText: "Pendampingan Ringan",
  },
};

const STATUS_OPTIONS: Array<{ value: DbTicketStatus; label: string }> = [
  { value: "BARU", label: "Baru Masuk" },
  { value: "DITINJAU", label: "Sedang Ditinjau" },
  { value: "DIJADWALKAN", label: "Sesi Dijadwalkan" },
  { value: "SELESAI", label: "Selesai Ditangani" },
];

export function CounselorDashboard() {
  const setConnectedUser = useSessionStore((s) => s.setConnectedUser);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [deniedRole, setDeniedRole] = useState<string | null>(null);
  const [counselor, setCounselor] = useState<ConnectedUser | null>(null);
  const [tickets, setTickets] = useState<CaseTicketRecord[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  // Form Human-in-the-Loop Override
  const [overrideLevel, setOverrideLevel] =
    useState<DbTriageLevel>("PROFESIONAL");
  const [overrideStatus, setOverrideStatus] =
    useState<DbTicketStatus>("DITINJAU");
  const [counselorNotes, setCounselorNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const selectTicket = (ticket: CaseTicketRecord) => {
    setSelectedTicketId(ticket.id);
    setOverrideLevel(ticket.finalTriageLevel);
    setOverrideStatus(ticket.status);
    setCounselorNotes(ticket.counselorNotes ?? "");
    setSaveFeedback(null);
  };

  const loadCounselorDesk = useCallback(async () => {
    try {
      const sessionRes = await fetch("/api/auth/session", {
        cache: "no-store",
      });
      const sessionData = (await sessionRes.json()) as {
        user: ConnectedUser | null;
      };

      if (!sessionData.user || sessionData.user.role !== "COUNSELOR") {
        setCounselor(null);
        setDeniedRole(sessionData.user?.role ?? "GUEST");
        return;
      }

      setDeniedRole(null);
      setCounselor(sessionData.user);
      setConnectedUser(sessionData.user);

      const ticketRes = await fetch("/api/tickets", { cache: "no-store" });
      if (ticketRes.ok) {
        const ticketData = (await ticketRes.json()) as {
          tickets: CaseTicketRecord[];
        };
        setTickets(ticketData.tickets);
        if (ticketData.tickets.length > 0) {
          const first = ticketData.tickets[0];
          setSelectedTicketId(first.id);
          setOverrideLevel(first.finalTriageLevel);
          setOverrideStatus(first.status);
          setCounselorNotes(first.counselorNotes ?? "");
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [setConnectedUser]);

  useEffect(() => {
    void loadCounselorDesk();
  }, [loadCounselorDesk]);

  const handleDemoCounselorLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "COUNSELOR" }),
      });
      if (res.ok) {
        await loadCounselorDesk();
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketId || isSaving) return;
    setIsSaving(true);
    setSaveFeedback(null);
    try {
      const res = await fetch(`/api/tickets/${selectedTicketId}/override`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          finalTriageLevel: overrideLevel,
          status: overrideStatus,
          counselorNotes,
        }),
      });
      if (res.ok) {
        const ticketRes = await fetch("/api/tickets", { cache: "no-store" });
        if (ticketRes.ok) {
          const ticketData = (await ticketRes.json()) as {
            tickets: CaseTicketRecord[];
          };
          setTickets(ticketData.tickets);
        }
        setSaveFeedback(
          "Keputusan Human-in-the-Loop, status tiket, dan catatan tindak lanjut berhasil disimpan.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCurrentTicket = async () => {
    if (!selectedTicketId || isSaving) return;
    setIsSaving(true);
    setSaveFeedback(null);
    try {
      const res = await fetch(`/api/tickets/${selectedTicketId}/override`, {
        method: "DELETE",
      });
      if (res.ok) {
        const ticketRes = await fetch("/api/tickets", { cache: "no-store" });
        if (ticketRes.ok) {
          const ticketData = (await ticketRes.json()) as {
            tickets: CaseTicketRecord[];
          };
          setTickets(ticketData.tickets);
          if (ticketData.tickets.length > 0) {
            selectTicket(ticketData.tickets[0]);
          } else {
            setSelectedTicketId(null);
          }
        }
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <LoadingStatusCard
          title="Memuat Service Desk Konselor..."
          description="Mengurutkan antrean tiket berdasarkan urgensi keselamatan triase."
        />
      </div>
    );
  }

  if (!counselor || deniedRole) {
    return (
      <div className="mx-auto max-w-xl space-y-5 py-6">
        <section className="card-elevated space-y-4">
          <span className="chip chip-warning px-3 py-1 text-[0.75rem] font-bold">
            Pembatasan Akses Berbasis Peran (RBAC · PRD Bagian 15)
          </span>
          <h1 id="konten-utama" tabIndex={-1} className="t-h1 font-bold">
            Halaman Ini Khusus Konselor / Psikolog Kampus
          </h1>
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            {deniedRole && deniedRole !== "GUEST"
              ? `Akses ditolak untuk peran ${deniedRole}. Sesuai PRD v1.4 Bagian 15, mahasiswa dan admin tidak dapat membuka isi Lembar Cerita di Service Desk Konselor.`
              : "Service Desk Konselor hanya dapat diakses oleh akun berhak akses COUNSELOR."}
          </p>
          <button
            type="button"
            disabled={isLoggingIn}
            onClick={() => void handleDemoCounselorLogin()}
            className="btn btn-primary w-full sm:w-auto"
          >
            {isLoggingIn && <LoadingSpinner size={18} />}
            <span>1-Click Login Demo Konselor (Psikolog Nadia)</span>
          </button>
        </section>
      </div>
    );
  }

  const activeTicket =
    tickets.find((t) => t.id === selectedTicketId) ?? tickets[0] ?? null;

  return (
    <div className="mx-auto flex w-full max-w-[1140px] flex-col gap-8">
      {/* Header Service Desk */}
      <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div
            className="chip chip-ai mb-3 px-3.5 py-1.5 text-[0.8125rem] font-bold"
            style={{ boxShadow: "var(--shadow-xs)" }}
          >
            <span>Service Desk &amp; Human-in-the-Loop (F8)</span>
          </div>
          <h1
            id="konten-utama"
            tabIndex={-1}
            className="t-h1 font-bold tracking-tight"
          >
            Dasbor Konselor Kampus
          </h1>
          <p
            className="t-body prose-measure mt-1"
            style={{ color: "var(--text-secondary)" }}
          >
            Masuk sebagai <strong>{counselor.name}</strong> ({counselor.faculty}
            ). Tiket diurutkan otomatis mulai dari urgensi{" "}
            <strong>Krisis Akut</strong>, <strong>Profesional</strong>, hingga{" "}
            <strong>Ringan</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="chip px-3 py-1.5 text-[0.8125rem] tnum">
            Total Antrean: {tickets.length} Tiket
          </span>
          <span
            className="chip px-3 py-1.5 text-[0.8125rem] font-bold tnum"
            style={{ backgroundColor: "var(--warm-peach)" }}
          >
            Krisis:{" "}
            {tickets.filter((t) => t.finalTriageLevel === "KRISIS").length}
          </span>
        </div>
      </section>

      {/* Grid 12 Kolom: Antrean Tiket Terurut (5 Kolom) + Detail Lembar Cerita & Override (7 Kolom) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Daftar Antrean Triase Terurut */}
        <section
          aria-labelledby="antrean-heading"
          className="space-y-3 lg:col-span-5"
        >
          <h2
            id="antrean-heading"
            className="text-xs font-bold tracking-wider uppercase text-[#5C564E]"
          >
            Antrean Triase Terurut Prioritas
          </h2>

          <div className="space-y-3">
            {tickets.map((tck) => {
              const badge = TRIAGE_BADGE[tck.finalTriageLevel];
              const isSelected = activeTicket?.id === tck.id;
              return (
                <button
                  key={tck.id}
                  type="button"
                  onClick={() => selectTicket(tck)}
                  className="w-full rounded-2xl p-4 text-left transition"
                  style={{
                    backgroundColor: isSelected
                      ? "var(--surface)"
                      : "var(--bg-light)",
                    border: isSelected
                      ? "2px solid var(--border-dark)"
                      : "1.5px solid var(--border-dark)",
                    boxShadow: isSelected
                      ? "var(--shadow-lg)"
                      : "var(--shadow-xs)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="chip px-2.5 py-0.5 text-[0.75rem] font-bold"
                      style={{ backgroundColor: badge.bg }}
                    >
                      {badge.label}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#5C564E]">
                      {tck.status}
                    </span>
                  </div>

                  <p className="mt-2 text-base font-bold text-[#2D2A26]">
                    {tck.studentAlias}
                  </p>
                  <p className="text-[0.8125rem] text-[#5C564E]">
                    #{tck.id} • {tck.studentFaculty || "Mahasiswa"}
                  </p>

                  <p className="mt-2 line-clamp-2 text-[0.875rem] text-[#2D2A26]">
                    &ldquo;{tck.storySheetJson.perasaan}&rdquo;
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[0.75rem] text-[#5C564E]">
                    <span>
                      Gangguan: {tck.storySheetJson.tingkat_gangguan ?? "-"}/5
                    </span>
                    <span>•</span>
                    <span>AI Awal: {tck.aiTriageLevel}</span>
                    {tck.isOverridden && (
                      <span
                        className="chip px-2 py-0 text-[0.7rem] font-bold"
                        style={{ backgroundColor: "var(--soft-blue)" }}
                      >
                        Dikoreksi Manusia
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Panel Kanan: Pembaca Lembar Cerita & Kontrol Human-in-the-Loop Override */}
        {activeTicket && (
          <section
            aria-labelledby="detail-tiket-heading"
            className="space-y-6 lg:col-span-7"
          >
            {/* Kartu Lembar Cerita Siap Baca */}
            <div className="card-elevated space-y-4">
              <div
                className="flex flex-wrap items-start justify-between gap-3 pb-4"
                style={{ borderBottom: "1px solid var(--line-soft)" }}
              >
                <div>
                  <span className="font-mono text-xs font-bold text-[#5C564E]">
                    TIKET #{activeTicket.id} • RINGKASAN SIAP BACA (TANPA LOG
                    OBROLAN MENTAH)
                  </span>
                  <h2
                    id="detail-tiket-heading"
                    className="t-h2 mt-1 font-bold"
                  >
                    Lembar Cerita: {activeTicket.studentAlias}
                  </h2>
                  <p className="t-meta">
                    {activeTicket.studentFaculty || "Mahasiswa"} • Dikirim{" "}
                    {new Intl.DateTimeFormat("id-ID", {
                      dateStyle: "medium",
                    }).format(new Date(activeTicket.createdAt))}
                  </p>
                </div>

                <span
                  className="chip px-3 py-1 text-[0.75rem] font-bold"
                  style={{
                    backgroundColor:
                      TRIAGE_BADGE[activeTicket.finalTriageLevel].bg,
                  }}
                >
                  {TRIAGE_BADGE[activeTicket.finalTriageLevel].label}
                </span>
              </div>

              <div className="space-y-3.5 text-[0.9375rem]">
                <div>
                  <h3 className="font-bold text-[#2D2A26]">
                    1. Perasaan yang Dialami
                  </h3>
                  <p className="paper-quote mt-1 rounded-xl bg-[#FAF8F3] p-3">
                    &ldquo;{activeTicket.storySheetJson.perasaan}&rdquo;
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#2D2A26]/20 bg-[#FAF8F3] p-3">
                    <h3 className="text-[0.8125rem] font-bold text-[#2D2A26]">
                      2. Sejak Kapan (Durasi)
                    </h3>
                    <p className="mt-0.5 text-[0.875rem] text-[#5C564E]">
                      {activeTicket.storySheetJson.durasi || "-"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#2D2A26]/20 bg-[#FAF8F3] p-3">
                    <h3 className="text-[0.8125rem] font-bold text-[#2D2A26]">
                      3. Skala Gangguan Aktivitas
                    </h3>
                    <p className="tnum mt-0.5 text-[0.875rem] font-bold text-[#2D2A26]">
                      {activeTicket.storySheetJson.tingkat_gangguan ?? "-"} dari
                      5 (dinilai mandiri)
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-[#2D2A26]">
                    4. Pemicu yang Disadari
                  </h3>
                  <p className="mt-0.5 text-[#5C564E]">
                    {activeTicket.storySheetJson.pemicu || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-[#2D2A26]">
                    5. Yang Sudah Dicoba Mahasiswa
                  </h3>
                  <p className="mt-0.5 text-[#5C564E]">
                    {activeTicket.storySheetJson.yang_sudah_dicoba || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-[#2D2A26]">
                    6. Pertanyaan / Harapan untuk Konselor
                  </h3>
                  <p className="mt-0.5 text-[#5C564E]">
                    {activeTicket.storySheetJson.pertanyaan || "-"}
                  </p>
                </div>

                {activeTicket.storySheetJson.kalimat_pembuka && (
                  <div className="rounded-xl border border-[#2D2A26] bg-[#FAF8F3] p-3">
                    <h3 className="text-[0.8125rem] font-bold text-[#2D2A26]">
                      7. Kalimat Pembuka Sesi
                    </h3>
                    <p className="mt-0.5 italic text-[#2D2A26]">
                      &ldquo;{activeTicket.storySheetJson.kalimat_pembuka}
                      &rdquo;
                    </p>
                  </div>
                )}

                {/* Lampiran Log Obrolan Mentah — Hanya tampil jika mahasiswa mengizinkan (PRD v1.4 Bagian 6 F8) */}
                {activeTicket.allowRawTranscript &&
                activeTicket.rawTranscript &&
                activeTicket.rawTranscript.length > 0 ? (
                  <details className="rounded-xl border border-[#2D2A26] bg-[#FAF8F3] p-3.5">
                    <summary className="cursor-pointer text-[0.8125rem] font-bold text-[#2D2A26]">
                      8. Lampiran Log Obrolan Mentah ({activeTicket.rawTranscript.length} pesan — Diizinkan secara eksplisit oleh mahasiswa)
                    </summary>
                    <div className="mt-3 space-y-2 border-t border-[#2D2A26]/15 pt-3">
                      {activeTicket.rawTranscript.map((turn, idx) => (
                        <div
                          key={`${idx}-${turn.role}`}
                          className="rounded-lg border border-[#2D2A26]/20 bg-[#FFFFFF] px-3 py-2 text-xs"
                        >
                          <span className="font-bold uppercase text-[#2D2A26]">
                            {turn.role === "user"
                              ? "Mahasiswa:"
                              : "Check-in Agent:"}
                          </span>{" "}
                          <span className="text-[#5C564E]">{turn.content}</span>
                        </div>
                      ))}
                    </div>
                  </details>
                ) : (
                  <div className="rounded-xl border border-[#2D2A26]/20 bg-[#FAF8F3] px-3 py-2 text-xs text-[#5C564E]">
                    <strong>Privasi Obrolan (PRD F8):</strong> Mahasiswa memilih
                    hanya membagikan <em>Lembar Cerita</em> terstruktur tanpa
                    melampirkan log obrolan mentah.
                  </div>
                )}
              </div>
            </div>

            {/* Form Human-in-the-Loop Override & Manajemen Status */}
            <form
              onSubmit={handleSaveOverride}
              className="card space-y-4 bg-[#FAF8F3]"
            >
              <div>
                <h3 className="t-h3 font-bold">
                  Keputusan Profesional (Human-in-the-Loop Override)
                </h3>
                <p className="t-meta mt-0.5">
                  Rekomendasi AI awal:{" "}
                  <strong>{activeTicket.aiTriageLevel}</strong>. Sebagai
                  konselor, Anda memegang keputusan akhir untuk mengubah level
                  triase dan status penanganan.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="override-level"
                    className="field-label text-[0.875rem]"
                  >
                    Level Triase Akhir (Override)
                  </label>
                  <select
                    id="override-level"
                    value={overrideLevel}
                    onChange={(e) =>
                      setOverrideLevel(e.target.value as DbTriageLevel)
                    }
                    className="field bg-[#FFFFFF] text-base sm:text-[0.9375rem]"
                  >
                    <option value="KRISIS">KRISIS (Darurat Keselamatan)</option>
                    <option value="PROFESIONAL">
                      PROFESIONAL (Konseling Terjadwal)
                    </option>
                    <option value="RINGAN">RINGAN (Pendampingan Ringan)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="override-status"
                    className="field-label text-[0.875rem]"
                  >
                    Status Penanganan Tiket
                  </label>
                  <select
                    id="override-status"
                    value={overrideStatus}
                    onChange={(e) =>
                      setOverrideStatus(e.target.value as DbTicketStatus)
                    }
                    className="field bg-[#FFFFFF] text-base sm:text-[0.9375rem]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="counselor-notes"
                  className="field-label text-[0.875rem]"
                >
                  Catatan Tindak Lanjut &amp; Jadwal Sesi
                </label>
                <textarea
                  id="counselor-notes"
                  rows={3}
                  value={counselorNotes}
                  onChange={(e) => setCounselorNotes(e.target.value)}
                  placeholder="Tuliskan jadwal sesi, ruangan konseling, atau catatan tindak lanjut..."
                  className="field bg-[#FFFFFF] text-base sm:text-[0.9375rem]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn btn-primary w-full sm:w-auto"
                >
                  {isSaving && <LoadingSpinner size={18} />}
                  <span>
                    {isSaving
                      ? "Menyimpan Pembaruan..."
                      : "Simpan Override & Catatan Tindak Lanjut"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleDeleteCurrentTicket()}
                  className="btn btn-secondary btn-sm w-full bg-[#F4BCA9] text-xs sm:w-auto"
                >
                  Hapus Tiket dari Antrean
                </button>
              </div>

              {saveFeedback && (
                <div
                  role="status"
                  className="status-note status-note--success text-[0.875rem]"
                >
                  {saveFeedback}
                </div>
              )}
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
