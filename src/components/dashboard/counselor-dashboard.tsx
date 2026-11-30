"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSessionStore } from "@/store/session-store";
import { EmailVerificationBanner } from "@/components/auth/email-verification-banner";
import { ApplicationStatusPanel } from "@/components/counselors/application-status-panel";
import type { ApplicationRecord } from "@/lib/schemas/counselor-application";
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
    label: "Krisis",
    bg: "var(--warm-peach)",
    priorityText: "Darurat Keselamatan",
  },
  PROFESIONAL: {
    label: "Perlu psikolog",
    bg: "var(--mustard)",
    priorityText: "Konseling Terjadwal",
  },
  RINGAN: {
    label: "Ringan",
    bg: "var(--mint)",
    priorityText: "Pendampingan Ringan",
  },
};

const STATUS_OPTIONS: Array<{ value: DbTicketStatus; label: string }> = [
  { value: "BARU", label: "Baru" },
  { value: "DITINJAU", label: "Dibaca" },
  { value: "DIJADWALKAN", label: "Sesi dijadwalkan" },
  { value: "SELESAI", label: "Selesai" },
];

export function CounselorDashboard() {
  const setConnectedUser = useSessionStore((s) => s.setConnectedUser);

  const [isLoading, setIsLoading] = useState(true);
  const [deniedRole, setDeniedRole] = useState<string | null>(null);
  const [counselor, setCounselor] = useState<ConnectedUser | null>(null);
  // Akun mitra baru: dasbor terkunci sampai lamaran disetujui admin dan izin praktik masih berlaku.
  const [application, setApplication] = useState<ApplicationRecord | null>(null);
  const [locked, setLocked] = useState(false);
  // Waktu saat data dimuat (bukan saat render), untuk memeriksa izin praktik kedaluwarsa.
  const [loadedAtMs, setLoadedAtMs] = useState(0);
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

      const appRes = await fetch("/api/counselor/application", { cache: "no-store" });
      if (appRes.ok) {
        const appData = (await appRes.json()) as { application: ApplicationRecord | null };
        setApplication(appData.application);
        setLoadedAtMs(Date.now());
        if (appData.application && appData.application.status !== "DISETUJUI") {
          setLocked(true);
          return;
        }
      }

      const ticketRes = await fetch("/api/tickets", { cache: "no-store" });
      if (ticketRes.status === 403) {
        // Disetujui, tetapi izin praktik kedaluwarsa (server menolak).
        setLocked(true);
        return;
      }
      setLocked(false);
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
        setSaveFeedback("Tiket dikembalikan ke antrean umum.");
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
          "Perubahan tersimpan.",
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
          description="Sebentar ya."
        />
      </div>
    );
  }

  if (counselor && !deniedRole && locked && application) {
    const expired =
      application.status === "DISETUJUI" &&
      Boolean(application.sippExpiresAt) &&
      Date.parse(`${application.sippExpiresAt}T23:59:59`) < loadedAtMs;
    return (
      <ApplicationStatusPanel
        key={`${application.status}-${application.updatedAt}`}
        application={application}
        expired={expired}
        onResubmitted={() => {
          setIsLoading(true);
          void loadCounselorDesk();
        }}
      />
    );
  }

  if (!counselor || deniedRole) {
    return (
      <div className="mx-auto max-w-xl space-y-5 py-6">
        <section className="card-elevated space-y-4">
          <span className="chip chip-warning px-3 py-1 text-[0.75rem] font-bold">
            Khusus psikolog
          </span>
          <h1 id="konten-utama" tabIndex={-1} className="t-h1 font-bold">
            Dasbor psikolog
          </h1>
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Halaman ini hanya untuk akun psikolog atau konselor.
          </p>
          <Link href="/masuk?next=%2Fcounselor" className="btn btn-primary w-full sm:w-auto">
            Masuk dengan akun psikolog
          </Link>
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
      <EmailVerificationBanner />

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
              Dasbor psikolog
            </h1>
            <p
              className="t-body prose-measure mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Halo, <strong>{counselor.name}</strong>. Tiket paling mendesak ada
              di atas.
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
            Antrean tiket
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
            Tiket krisis selalu tampil untuk semua psikolog.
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
                      {STATUS_OPTIONS.find((s) => s.value === tck.status)?.label ?? tck.status}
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
                      ` • ${tck.consultMode === "daring" ? "Online (WA)" : "Tatap muka"}`}
                  </p>

                  <p className="mt-2 line-clamp-2 text-[0.875rem] text-[#2D2A26]">
                    &ldquo;{tck.storySheetJson.perasaan}&rdquo;
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[0.75rem] text-[#5C564E]">
                    <span>
                      Gangguan: {tck.storySheetJson.tingkat_gangguan ?? "-"}/5
                    </span>
                    <span>•</span>
                    <span>Saran Lira: {tck.aiTriageLevel.toLowerCase()}</span>
                    {tck.isOverridden && (
                      <span
                        className="chip px-2 py-0 text-[0.7rem] font-bold"
                        style={{ backgroundColor: "var(--soft-blue)" }}
                      >
                        Diubah psikolog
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
                    Tiket #{activeTicket.id}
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
                      ` • ${activeTicket.consultMode === "daring" ? "Online via WhatsApp" : "Tatap muka"}`}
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
                    1. Yang dirasakan
                  </h3>
                  <p className="paper-quote mt-1 rounded-xl bg-[#FAF8F3] p-3">
                    &ldquo;{activeTicket.storySheetJson.perasaan}&rdquo;
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#2D2A26]/20 bg-[#FAF8F3] p-3">
                    <h3 className="text-[0.8125rem] font-bold text-[#2D2A26]">
                      2. Sejak kapan
                    </h3>
                    <p className="mt-0.5 text-[0.875rem] text-[#5C564E]">
                      {activeTicket.storySheetJson.durasi || "-"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#2D2A26]/20 bg-[#FAF8F3] p-3">
                    <h3 className="text-[0.8125rem] font-bold text-[#2D2A26]">
                      3. Seberapa mengganggu
                    </h3>
                    <p className="tnum mt-0.5 text-[0.875rem] font-bold text-[#2D2A26]">
                      {activeTicket.storySheetJson.tingkat_gangguan ?? "-"} dari
                      5 (menurut pengguna)
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-[#2D2A26]">
                    4. Pemicu
                  </h3>
                  <p className="mt-0.5 text-[#5C564E]">
                    {activeTicket.storySheetJson.pemicu || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-[#2D2A26]">
                    5. Yang sudah dicoba
                  </h3>
                  <p className="mt-0.5 text-[#5C564E]">
                    {activeTicket.storySheetJson.yang_sudah_dicoba || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-[#2D2A26]">
                    6. Pertanyaan untukmu
                  </h3>
                  <p className="mt-0.5 text-[#5C564E]">
                    {activeTicket.storySheetJson.pertanyaan || "-"}
                  </p>
                </div>

                {activeTicket.storySheetJson.kalimat_pembuka && (
                  <div className="rounded-xl border border-[#2D2A26] bg-[#FAF8F3] p-3">
                    <h3 className="text-[0.8125rem] font-bold text-[#2D2A26]">
                      7. Kalimat pembuka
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
                    Pengguna tidak menyertakan isi percakapan.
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
                  Tindak lanjut
                </h3>
                <p className="t-meta mt-0.5">
                  Saran awal Lira:{" "}
                  <strong>{activeTicket.aiTriageLevel}</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="override-level"
                    className="field-label text-[0.875rem]"
                  >
                    Tingkat urgensi
                  </label>
                  <select
                    id="override-level"
                    value={overrideLevel}
                    onChange={(e) =>
                      setOverrideLevel(e.target.value as DbTriageLevel)
                    }
                    className="field bg-[#FFFFFF] text-base sm:text-[0.9375rem]"
                  >
                    <option value="KRISIS">Krisis — darurat keselamatan</option>
                    <option value="PROFESIONAL">
                      Perlu sesi dengan psikolog
                    </option>
                    <option value="RINGAN">Ringan</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="override-status"
                    className="field-label text-[0.875rem]"
                  >
                    Status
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
                      ? "Lokasi"
                      : "Catatan sesi online"}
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
                        : "Mis. hubungi WhatsApp praktik 10 menit sebelum sesi"
                    }
                    className="field bg-[#FFFFFF] text-base sm:text-[0.9375rem]"
                  />
                </div>
              </div>
              <p className="text-[0.75rem] text-[#5C564E]">
                Status otomatis jadi &ldquo;Sesi dijadwalkan&rdquo; setelah jadwal diisi.
              </p>

              <div>
                <label
                  htmlFor="counselor-notes"
                  className="field-label text-[0.875rem]"
                >
                  Catatan untuk pengguna
                </label>
                <textarea
                  id="counselor-notes"
                  rows={3}
                  value={counselorNotes}
                  onChange={(e) => setCounselorNotes(e.target.value)}
                  placeholder="Catatan ini terlihat oleh pengguna."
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
                      ? "Menyimpan..."
                      : "Simpan"}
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
                  Hapus tiket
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
