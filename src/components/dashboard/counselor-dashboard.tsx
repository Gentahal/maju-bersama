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
import { LiraMascot } from "@/components/mascot/lira-mascot";
import { getCounselorProfile } from "@/lib/counselors/directory";
import { CounselorBadge } from "@/components/counselors/counselor-picker";

function toLocalInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type QueueFilter = "semua" | "untukku" | "umum";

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
  const [scheduledAtLocal, setScheduledAtLocal] = useState("");
  const [meetingDetail, setMeetingDetail] = useState("");
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("semua");
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const selectTicket = (ticket: CaseTicketRecord) => {
    setSelectedTicketId(ticket.id);
    setOverrideLevel(ticket.finalTriageLevel);
    setOverrideStatus(ticket.status);
    setCounselorNotes(ticket.counselorNotes ?? "");
    setScheduledAtLocal(toLocalInputValue(ticket.scheduledAt));
    setMeetingDetail(ticket.meetingDetail ?? "");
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
          setScheduledAtLocal(toLocalInputValue(first.scheduledAt));
          setMeetingDetail(first.meetingDetail ?? "");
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

  const patchTicket = async (payload: Record<string, unknown>) =>
    fetch(`/api/tickets/${selectedTicketId}/override`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

  const reloadTickets = async () => {
    const ticketRes = await fetch("/api/tickets", { cache: "no-store" });
    if (ticketRes.ok) {
      const ticketData = (await ticketRes.json()) as {
        tickets: CaseTicketRecord[];
      };
      setTickets(ticketData.tickets);
    }
  };

  const handleReleaseToPool = async () => {
    if (!selectedTicketId || isSaving) return;
    setIsSaving(true);
    setSaveFeedback(null);
    try {
      const res = await patchTicket({ releaseToPool: true, status: "BARU" });
      if (res.ok) {
        await reloadTickets();
        setSaveFeedback("Tiket dilepas ke antrean umum agar bisa ditangani psikolog/konselor lain.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketId || isSaving) return;
    setIsSaving(true);
    setSaveFeedback(null);
    try {
      const scheduledIso = scheduledAtLocal
        ? new Date(scheduledAtLocal).toISOString()
        : null;
      const nextStatus =
        scheduledIso && (overrideStatus === "BARU" || overrideStatus === "DITINJAU")
          ? "DIJADWALKAN"
          : overrideStatus;
      const res = await patchTicket({
        finalTriageLevel: overrideLevel,
        status: nextStatus,
        counselorNotes,
        scheduledAt: scheduledIso,
        meetingDetail: meetingDetail.trim() || null,
      });
      if (nextStatus !== overrideStatus) setOverrideStatus(nextStatus);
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
          title="Memuat Dasbor Psikolog & Konselor..."
          description="Menyiapkan antrean tiket berdasarkan prioritas."
        />
      </div>
    );
  }

  if (!counselor || deniedRole) {
    return (
      <div className="mx-auto max-w-xl space-y-5 py-6">
        <section className="card-elevated space-y-4">
          <span className="chip chip-warning px-3 py-1 text-[0.75rem] font-bold">
            Khusus Psikolog &amp; Konselor
          </span>
          <h1 id="konten-utama" tabIndex={-1} className="t-h1 font-bold">
            Halaman Psikolog &amp; Konselor Profesional
          </h1>
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Halaman ini hanya dapat dibuka oleh akun Psikolog Klinis atau
            Konselor Profesional berlisensi.
          </p>
          <button
            type="button"
            disabled={isLoggingIn}
            onClick={() => void handleDemoCounselorLogin()}
            className="btn btn-primary w-full sm:w-auto"
          >
            {isLoggingIn && <LoadingSpinner size={18} />}
            <span>Masuk Akun Demo Psikolog / Konselor</span>
          </button>
        </section>
      </div>
    );
  }

  const isMine = (t: CaseTicketRecord) =>
    Boolean(counselor && getCounselorProfile(t.counselorProfileId)?.userId === counselor.id);
  const visibleTickets = tickets.filter((t) =>
    queueFilter === "untukku"
      ? isMine(t)
      : queueFilter === "umum"
        ? !t.counselorProfileId
        : true,
  );
  const activeTicket =
    tickets.find((t) => t.id === selectedTicketId) ?? visibleTickets[0] ?? null;
  const activeProfile = getCounselorProfile(activeTicket?.counselorProfileId);

  return (
    <div className="mx-auto flex w-full max-w-[1140px] flex-col gap-8">
      {/* Header Service Desk */}
      <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="flex items-center gap-4">
          <div
            className="hidden shrink-0 items-center justify-center rounded-2xl p-1.5 sm:flex"
            style={{
              backgroundColor: "var(--bg-light)",
              border: "1.5px solid var(--border-dark)",
              boxShadow: "var(--shadow-xs)",
            }}
          >
            <LiraMascot state="supported" size={64} showBadge />
          </div>
          <div>
            <div
              className="chip chip-ai mb-3 px-3.5 py-1.5 text-[0.8125rem] font-bold"
              style={{ boxShadow: "var(--shadow-xs)" }}
            >
              <span>
                Psikolog / Konselor •{" "}
                {counselor.faculty || "Praktik Profesional"}
              </span>
            </div>
            <h1
              id="konten-utama"
              tabIndex={-1}
              className="t-h1 font-bold tracking-tight"
            >
              Dasbor Psikolog &amp; Konselor
            </h1>
            <p
              className="t-body prose-measure mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Halo, <strong>{counselor.name}</strong>. Antrean diurutkan mulai
              dari prioritas tertinggi.
            </p>
          </div>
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

          <div className="flex flex-wrap gap-2" role="group" aria-label="Saring antrean">
            {(
              [
                ["semua", "Semua"],
                ["untukku", "Ditujukan untukku"],
                ["umum", "Antrean umum"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={queueFilter === value}
                onClick={() => setQueueFilter(value)}
                className="chip-filter btn-sm rounded-full px-3 py-1 text-xs"
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-[0.75rem] text-[#5C564E]">
            Tiket krisis selalu tampil untuk semua psikolog/konselor yang bertugas.
          </p>

          <div className="space-y-3">
            {visibleTickets.length === 0 && (
              <p className="text-[0.875rem] text-[#5C564E]">Belum ada tiket di saringan ini.</p>
            )}
            {visibleTickets.map((tck) => {
              const badge = TRIAGE_BADGE[tck.finalTriageLevel];
              const assigned = getCounselorProfile(tck.counselorProfileId);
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
                    #{tck.id} •{" "}
                    {assigned
                      ? `Untuk: ${assigned.nama}${isMine(tck) ? " (kamu)" : ""}`
                      : "Antrean umum"}
                    {tck.consultMode &&
                      ` • ${tck.consultMode === "daring" ? "Daring (WA)" : "Tatap muka"}`}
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
                  <p className="t-meta flex flex-wrap items-center gap-1.5">
                    {activeProfile ? (
                      <>
                        Dipilih pengguna: {activeProfile.nama}
                        <CounselorBadge profile={activeProfile} />
                      </>
                    ) : (
                      "Antrean umum"
                    )}
                    {activeTicket.consultMode &&
                      ` • ${activeTicket.consultMode === "daring" ? "Daring via WhatsApp" : "Tatap muka"}`}
                  </p>
                  <p className="t-meta">
                    {activeTicket.studentFaculty || "Pengguna"} • Dikirim{" "}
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
                    5. Yang Sudah Dicoba Pengguna
                  </h3>
                  <p className="mt-0.5 text-[#5C564E]">
                    {activeTicket.storySheetJson.yang_sudah_dicoba || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-[#2D2A26]">
                    6. Pertanyaan / Harapan untuk Psikolog / Konselor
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

                {/* Lampiran Log Obrolan Mentah — Hanya tampil jika pengguna mengizinkan (PRD v1.4 Bagian 6 F8) */}
                {activeTicket.allowRawTranscript &&
                activeTicket.rawTranscript &&
                activeTicket.rawTranscript.length > 0 ? (
                  <details className="rounded-xl border border-[#2D2A26] bg-[#FAF8F3] p-3.5">
                    <summary className="cursor-pointer text-[0.8125rem] font-bold text-[#2D2A26]">
                      8. Lampiran Log Obrolan Mentah ({activeTicket.rawTranscript.length} pesan — Diizinkan secara eksplisit oleh pengguna)
                    </summary>
                    <div className="mt-3 space-y-2 border-t border-[#2D2A26]/15 pt-3">
                      {activeTicket.rawTranscript.map((turn, idx) => (
                        <div
                          key={`${idx}-${turn.role}`}
                          className="rounded-lg border border-[#2D2A26]/20 bg-[#FFFFFF] px-3 py-2 text-xs"
                        >
                          <span className="font-bold uppercase text-[#2D2A26]">
                            {turn.role === "user"
                              ? "Pengguna:"
                              : "Lira:"}
                          </span>{" "}
                          <span className="text-[#5C564E]">{turn.content}</span>
                        </div>
                      ))}
                    </div>
                  </details>
                ) : (
                  <div className="rounded-xl border border-[#2D2A26]/20 bg-[#FAF8F3] px-3 py-2 text-xs text-[#5C564E]">
                    Log obrolan mentah tidak disertakan oleh pengguna.
                  </div>
                )}
              </div>
            </div>

            {/* Form Tindak Lanjut Psikolog / Konselor */}
            <form
              onSubmit={handleSaveOverride}
              className="card space-y-4 bg-[#FAF8F3]"
            >
              <div>
                <h3 className="t-h3 font-bold">
                  Tindak Lanjut Psikolog / Konselor
                </h3>
                <p className="t-meta mt-0.5">
                  Rekomendasi awal sistem:{" "}
                  <strong>{activeTicket.aiTriageLevel}</strong>.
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="jadwal-sesi" className="field-label text-[0.875rem]">
                    Jadwal sesi
                  </label>
                  <input
                    id="jadwal-sesi"
                    type="datetime-local"
                    value={scheduledAtLocal}
                    onChange={(e) => setScheduledAtLocal(e.target.value)}
                    className="field bg-[#FFFFFF] text-base sm:text-[0.9375rem]"
                  />
                </div>
                <div>
                  <label htmlFor="detail-sesi" className="field-label text-[0.875rem]">
                    {activeTicket.consultMode === "luring"
                      ? "Lokasi tatap muka"
                      : "Catatan sesi daring"}
                  </label>
                  <input
                    id="detail-sesi"
                    type="text"
                    maxLength={300}
                    value={meetingDetail}
                    onChange={(e) => setMeetingDetail(e.target.value)}
                    placeholder={
                      activeTicket.consultMode === "luring"
                        ? "Mis. Klinik X, Jl. Y No. Z, ruang 2"
                        : "Mis. Pengguna menghubungi via WhatsApp praktik 10 menit sebelum sesi"
                    }
                    className="field bg-[#FFFFFF] text-base sm:text-[0.9375rem]"
                  />
                </div>
              </div>
              <p className="text-[0.75rem] text-[#5C564E]">
                Mengisi jadwal otomatis mengubah status menjadi &ldquo;Sesi Dijadwalkan&rdquo;.
                Untuk sesi daring, pengguna akan melihat tombol WhatsApp ke nomor praktikmu.
              </p>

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
                  placeholder="Tuliskan jadwal sesi (daring/tatap muka), tautan pertemuan, atau catatan tindak lanjut profesional..."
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

                {activeTicket.counselorProfileId && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleReleaseToPool()}
                    className="btn btn-secondary btn-sm w-full text-xs sm:w-auto"
                  >
                    Lepaskan ke antrean umum
                  </button>
                )}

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
