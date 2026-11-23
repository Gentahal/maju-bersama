"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSessionStore } from "@/store/session-store";
import { TicketHandlerInfo } from "@/components/counselors/ticket-handler-info";
import {
  downloadCheckInIcsFile,
  type WeekdayCode,
} from "@/lib/calendar/ics";
import type {
  CaseTicketRecord,
  CheckInRecord,
  ConnectedUser,
} from "@/lib/db/connected-store";
import {
  LoadingSpinner,
  LoadingStatusCard,
} from "@/components/ui/loading-indicator";
import {
  inferLiraEmotionFromCheckIn,
  LiraMascot,
} from "@/components/mascot/lira-mascot";
import { useLiraVoice } from "@/lib/audio/lira-voice";

const TRIGGER_TAGS = [
  "Pekerjaan / Studi",
  "Tidur",
  "Keuangan",
  "Relasi",
  "Keluarga",
] as const;

const WEEKDAYS: Array<{ code: WeekdayCode; label: string }> = [
  { code: "MO", label: "Senin" },
  { code: "TU", label: "Selasa" },
  { code: "WE", label: "Rabu" },
  { code: "TH", label: "Kamis" },
  { code: "FR", label: "Jumat" },
  { code: "SA", label: "Sabtu" },
  { code: "SU", label: "Minggu" },
];

const STATUS_BADGE: Record<
  CaseTicketRecord["status"],
  { label: string; bg: string }
> = {
  BARU: { label: "Menunggu Tinjauan", bg: "var(--mustard)" },
  DITINJAU: { label: "Sedang Ditinjau", bg: "var(--soft-blue)" },
  DIJADWALKAN: { label: "Sesi Dijadwalkan", bg: "var(--mint)" },
  SELESAI: { label: "Selesai", bg: "var(--bg-light)" },
};

interface PatternSummary {
  averageMood: number;
  averageEnergy: number;
  topTriggers: Array<{ trigger: string; count: number }>;
  lowestDayLabel: string | null;
  narrativeSummary: string;
}

export function StudentDashboard() {
  const setConnectedUser = useSessionStore((s) => s.setConnectedUser);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [accessDeniedRole, setAccessDeniedRole] = useState<string | null>(null);
  const [user, setUser] = useState<ConnectedUser | null>(null);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [pattern, setPattern] = useState<PatternSummary | null>(null);
  const [tickets, setTickets] = useState<CaseTicketRecord[]>([]);

  // Form Check-in 60 Detik
  const [moodScore, setMoodScore] = useState<number>(3);
  const [energyScore, setEnergyScore] = useState<number>(3);
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>([
    "Pekerjaan / Studi",
  ]);
  const [shortNote, setShortNote] = useState("");
  const [isSubmittingCheckIn, setIsSubmittingCheckIn] = useState(false);
  const [checkInSavedMessage, setCheckInSavedMessage] = useState<string | null>(
    null,
  );

  // Pengingat Proaktif (.ics)
  const [reminderDay, setReminderDay] = useState<WeekdayCode>("WE");
  const [reminderTime, setReminderTime] = useState("19:30");
  const [icsDownloaded, setIcsDownloaded] = useState(false);
  const liraVoice = useLiraVoice();

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/student/checkins", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        const sessionRes = await fetch("/api/auth/session", {
          cache: "no-store",
        });
        const sessionData = (await sessionRes.json()) as {
          user: ConnectedUser | null;
        };
        setUser(null);
        setAccessDeniedRole(sessionData.user?.role ?? "GUEST");
        return;
      }

      if (res.ok) {
        const data = (await res.json()) as {
          user: ConnectedUser;
          checkIns: CheckInRecord[];
          patternSummary: PatternSummary;
          tickets: CaseTicketRecord[];
        };
        setAccessDeniedRole(null);
        setUser(data.user);
        setConnectedUser(data.user);
        setCheckIns(data.checkIns);
        setPattern(data.patternSummary);
        setTickets(data.tickets);
      }
    } finally {
      setIsLoading(false);
    }
  }, [setConnectedUser]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleDemoStudentLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "STUDENT" }),
      });
      if (res.ok) {
        await loadDashboard();
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const toggleTrigger = (tag: string) => {
    setSelectedTriggers((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleSubmitCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingCheckIn) return;
    setIsSubmittingCheckIn(true);
    setCheckInSavedMessage(null);
    try {
      const res = await fetch("/api/student/checkins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moodScore,
          energyScore,
          triggers: selectedTriggers,
          shortNote,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          checkIns: CheckInRecord[];
          patternSummary: PatternSummary;
        };
        setCheckIns(data.checkIns);
        setPattern(data.patternSummary);
        setShortNote("");
        setCheckInSavedMessage(
          "Check-in 60 detik berhasil disimpan. Ringkasan pola mingguanmu telah diperbarui.",
        );
      }
    } finally {
      setIsSubmittingCheckIn(false);
    }
  };

  const handleDownloadIcs = () => {
    const [hStr, mStr] = reminderTime.split(":");
    const hour = Number.isNaN(Number(hStr)) ? 19 : Number(hStr);
    const minute = Number.isNaN(Number(mStr)) ? 30 : Number(mStr);
    downloadCheckInIcsFile({
      day: reminderDay,
      hour,
      minute,
      studentName: user?.name ?? "Pengguna",
    });
    setIcsDownloaded(true);
  };

  const handleDeleteCheckIn = async (checkInId: string) => {
    const res = await fetch(
      `/api/student/checkins?id=${encodeURIComponent(checkInId)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        checkIns: CheckInRecord[];
        patternSummary: PatternSummary;
      };
      setCheckIns(data.checkIns);
      setPattern(data.patternSummary);
    }
  };

  const handleDeleteTicket = async (ticketId: string) => {
    const res = await fetch(
      `/api/tickets?id=${encodeURIComponent(ticketId)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      const data = (await res.json()) as { tickets: CaseTicketRecord[] };
      setTickets(data.tickets);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <LoadingStatusCard
          title="Memuat Dasbor Pengguna..."
          description="Menyiapkan riwayat check-in dan pola mingguanmu."
        />
      </div>
    );
  }

  if (!user || accessDeniedRole) {
    return (
      <div className="mx-auto max-w-xl space-y-5 py-6">
        <section className="card-elevated space-y-4">
          <span className="chip chip-warning px-3 py-1 text-[0.75rem] font-bold">
            Akun Terhubung
          </span>
          <h1 id="konten-utama" tabIndex={-1} className="t-h1 font-bold">
            Masuk sebagai Pengguna
          </h1>
          <p className="t-body" style={{ color: "var(--text-secondary)" }}>
            Pantau check-in harian, pola suasana hati mingguan, dan status
            konselingmu di satu tempat.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              disabled={isLoggingIn}
              onClick={() => void handleDemoStudentLogin()}
              className="btn btn-primary w-full sm:w-auto"
            >
              {isLoggingIn && <LoadingSpinner size={18} />}
              <span>Masuk Akun Demo Pengguna</span>
            </button>
            <Link
              href="/cerita"
              className="btn btn-secondary w-full sm:w-auto"
            >
              Mulai sebagai Tamu
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const recentSeven = checkIns.slice(-7);

  return (
    <div className="mx-auto flex w-full max-w-[1140px] flex-col gap-8">
      {/* Header Dasbor Pengguna */}
      <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div
            className="chip chip-success mb-3 px-3.5 py-1.5 text-[0.8125rem] font-bold"
            style={{ boxShadow: "var(--shadow-xs)" }}
          >
            <span>Pengguna • {user.faculty || "Umum"}</span>
          </div>
          <h1
            id="konten-utama"
            tabIndex={-1}
            className="t-h1 font-bold tracking-tight"
          >
            Halo, {user.name}
          </h1>
          <p
            className="t-body prose-measure mt-1"
            style={{ color: "var(--text-secondary)" }}
          >
            Catat check-in singkat hari ini atau mulai ruang cerita bersama
            Lira.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/cerita" className="btn btn-primary w-full sm:w-auto">
            Mulai Cerita
          </Link>
          <Link href="/layanan" className="btn btn-secondary w-full sm:w-auto">
            Lihat Layanan
          </Link>
        </div>
      </section>

      {/* Grid Utama: Check-in 60 Detik (Kiri) + Pola Mingguan (Kanan) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Kolom Kiri (6 Kolom): Check-in Harian 60 Detik Bersama Lira Reaktif */}
        <section
          aria-labelledby="checkin-heading"
          className="card-elevated space-y-5 lg:col-span-6"
        >
          {(() => {
            const reactiveCheckInLira = inferLiraEmotionFromCheckIn(
              moodScore,
              energyScore,
              selectedTriggers,
            );
            return (
              <div
                className="flex flex-wrap items-center gap-4 pb-3"
                style={{ borderBottom: "1px solid var(--line-soft)" }}
              >
                <div
                  className="flex shrink-0 items-center justify-center rounded-2xl p-1.5"
                  style={{
                    backgroundColor: "var(--bg-light)",
                    border: "1.5px solid var(--border-dark)",
                    boxShadow: "var(--shadow-xs)",
                  }}
                >
                  <LiraMascot
                    state={
                      isSubmittingCheckIn
                        ? "thinking"
                        : checkInSavedMessage
                          ? "proud"
                          : reactiveCheckInLira.state
                    }
                    size={64}
                    showBadge
                    isSpeaking={liraVoice.isSpeaking}
                    speakingLevel={liraVoice.speakingLevel}
                    onClick={() => {
                      if (liraVoice.isSpeaking) {
                        liraVoice.stop();
                      } else {
                        liraVoice.speak(
                          reactiveCheckInLira.caption,
                          reactiveCheckInLira.state,
                        );
                      }
                    }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="checkin-heading" className="t-h2 font-bold">
                      Check-in 60 Detik
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        if (liraVoice.isSpeaking) {
                          liraVoice.stop();
                        } else {
                          liraVoice.speak(
                            reactiveCheckInLira.caption,
                            reactiveCheckInLira.state,
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#2D2A26] bg-[#FFFFFF] px-2.5 py-0.5 text-[0.72rem] font-bold text-[#2D2A26] transition hover:bg-[#F9D05F]"
                    >
                      <span>
                        {liraVoice.isSpeaking ? "Berhenti" : "Dengar Lira"}
                      </span>
                    </button>
                  </div>
                  <p className="t-meta mt-0.5">{reactiveCheckInLira.caption}</p>
                </div>
              </div>
            );
          })()}

          <form onSubmit={handleSubmitCheckIn} className="space-y-4">
            <div>
              <p className="field-label mb-2">
                1. Suasana hati hari ini (1 = sangat berat, 5 = cukup tenang)
              </p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={`mood-${score}`}
                    type="button"
                    aria-pressed={moodScore === score}
                    onClick={() => setMoodScore(score)}
                    className="chip-filter tnum min-w-[48px] justify-center"
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="field-label mb-2">
                2. Tingkat energi fisik &amp; fokus (1 = sangat lelah, 5 = bugar)
              </p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={`energy-${score}`}
                    type="button"
                    aria-pressed={energyScore === score}
                    onClick={() => setEnergyScore(score)}
                    className="chip-filter tnum min-w-[48px] justify-center"
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="field-label mb-2">
                3. Tag pemicu yang paling terasa
              </p>
              <div className="flex flex-wrap gap-2">
                {TRIGGER_TAGS.map((tag) => {
                  const active = selectedTriggers.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleTrigger(tag)}
                      className="chip-filter text-[0.875rem]"
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="checkin-note" className="field-label">
                4. Catatan singkat (opsional)
              </label>
              <input
                id="checkin-note"
                type="text"
                value={shortNote}
                onChange={(e) => setShortNote(e.target.value)}
                placeholder="Misalnya: mulai mencicil pekerjaan yang tertunda atau tidur larut."
                className="field bg-[#FAF8F3] text-base sm:text-[0.9375rem]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingCheckIn}
              className="btn btn-primary w-full"
            >
              {isSubmittingCheckIn && <LoadingSpinner size={18} />}
              <span>
                {isSubmittingCheckIn
                  ? "Menyimpan Check-in..."
                  : "Simpan Check-in 60 Detik"}
              </span>
            </button>

            {checkInSavedMessage && (
              <div
                role="status"
                className="status-note status-note--success text-[0.875rem]"
              >
                {checkInSavedMessage}
              </div>
            )}
          </form>
        </section>

        {/* Kolom Kanan (6 Kolom): Ringkasan Pola Mingguan & Pengingat Kalender (.ics) */}
        <div className="space-y-6 lg:col-span-6">
          <section
            aria-labelledby="pola-heading"
            className="card-elevated space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="pola-heading" className="t-h2 font-bold">
                Pola Mingguanmu
              </h2>
              {pattern && (
                <div className="flex gap-2">
                  <span className="chip text-[0.75rem] tnum">
                    Mood: {pattern.averageMood}/5
                  </span>
                  <span className="chip text-[0.75rem] tnum">
                    Energi: {pattern.averageEnergy}/5
                  </span>
                </div>
              )}
            </div>

            {pattern && (
              <div
                className="rounded-2xl p-4 text-[0.9375rem] leading-relaxed"
                style={{
                  backgroundColor: "var(--bg-light)",
                  border: "1.5px solid var(--border-dark)",
                }}
              >
                <p className="font-medium text-[#2D2A26]">
                  {pattern.narrativeSummary}
                </p>
              </div>
            )}

            {/* Grafik Visual Batang Suasana Hati & Energi 7 Check-in Terakhir */}
            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-bold tracking-wider uppercase text-[#5C564E]">
                Tren 7 Check-in Terakhir (Mood vs Energi)
              </p>

              <div className="grid grid-cols-7 items-end gap-2 rounded-2xl border border-[#2D2A26] bg-[#FAF8F3] p-4">
                {recentSeven.map((item, idx) => {
                  const dayShort = new Intl.DateTimeFormat("id-ID", {
                    weekday: "short",
                  }).format(new Date(item.createdAt));
                  return (
                    <div
                      key={item.id ?? idx}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <div className="flex h-24 w-full items-end justify-center gap-1">
                        <div
                          title={`Mood: ${item.moodScore}/5`}
                          style={{
                            height: `${(item.moodScore / 5) * 100}%`,
                            backgroundColor: "var(--soft-blue)",
                            border: "1.5px solid var(--border-dark)",
                          }}
                          className="w-3 rounded-t-md"
                        />
                        <div
                          title={`Energi: ${item.energyScore}/5`}
                          style={{
                            height: `${(item.energyScore / 5) * 100}%`,
                            backgroundColor: "var(--mustard)",
                            border: "1.5px solid var(--border-dark)",
                          }}
                          className="w-3 rounded-t-md"
                        />
                      </div>
                      <span className="text-[0.75rem] font-bold text-[#2D2A26]">
                        {dayShort}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[0.75rem] text-[#5C564E]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-3 w-3 rounded-sm"
                    style={{
                      backgroundColor: "var(--soft-blue)",
                      border: "1px solid var(--border-dark)",
                    }}
                  />
                  Suasana Hati (Mood)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-3 w-3 rounded-sm"
                    style={{
                      backgroundColor: "var(--mustard)",
                      border: "1px solid var(--border-dark)",
                    }}
                  />
                  Tingkat Energi
                </span>
              </div>

              {/* Riwayat Check-in */}
              {checkIns.length > 0 && (
                <details className="rounded-xl border border-[#2D2A26]/20 bg-[#FAF8F3] p-3">
                  <summary className="cursor-pointer text-xs font-bold text-[#2D2A26]">
                    Riwayat Check-in ({checkIns.length} catatan)
                  </summary>
                  <div className="mt-2.5 max-h-48 space-y-2 overflow-y-auto">
                    {[...checkIns].reverse().map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2D2A26]/20 bg-[#FFFFFF] px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-[#2D2A26]">
                            Mood {item.moodScore}/5 • Energi {item.energyScore}/5{" "}
                            ({item.triggers.join(", ") || "Umum"})
                          </p>
                          {item.shortNote && (
                            <p className="truncate text-[#5C564E]">
                              &ldquo;{item.shortNote}&rdquo;
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCheckIn(item.id)}
                          className="btn btn-secondary btn-sm bg-[#F4BCA9] px-2.5 py-1 text-[0.7rem]"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </section>

          {/* Pengaturan Pengingat Proaktif (.ics) */}
          <section
            aria-labelledby="ics-heading"
            className="card space-y-4 bg-[#FAF8F3]"
          >
            <div>
              <h2 id="ics-heading" className="t-h3 font-bold">
                Pengingat Check-in Proaktif (.ics)
              </h2>
              <p className="t-meta mt-0.5">
                Unduh jadwal pengingat mingguan ke Google Calendar, Apple
                Calendar, atau Outlook tanpa notifikasi yang memaksa.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ics-day" className="field-label text-[0.875rem]">
                  Hari Pengingat
                </label>
                <select
                  id="ics-day"
                  value={reminderDay}
                  onChange={(e) =>
                    setReminderDay(e.target.value as WeekdayCode)
                  }
                  className="field bg-[#FFFFFF] text-base sm:text-[0.9375rem]"
                >
                  {WEEKDAYS.map((d) => (
                    <option key={d.code} value={d.code}>
                      Setiap {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ics-time"
                  className="field-label text-[0.875rem]"
                >
                  Jam Pengingat (WIB)
                </label>
                <input
                  id="ics-time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="field bg-[#FFFFFF] text-base sm:text-[0.9375rem]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadIcs}
              className="btn btn-secondary w-full bg-[#FFFFFF]"
            >
              Unduh Jadwal Kalender (.ics)
            </button>

            {icsDownloaded && (
              <p className="t-meta font-semibold text-[#2D2A26]">
                Berkas .ics berhasil diunduh. Buka berkas tersebut untuk
                menambahkannya ke aplikasi kalendermu.
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Status Tiket Konseling Pengguna */}
      <section aria-labelledby="tiket-pengguna-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="tiket-pengguna-heading" className="t-h2 font-bold">
              Status Pengajuan ke Psikolog / Konselor
            </h2>
            <p className="t-meta">
              Lembar Cerita yang kamu kirim ke psikolog atau konselor
              profesional akan muncul di sini beserta jadwal tindak lanjutnya.
            </p>
          </div>
          <Link href="/cerita" className="btn btn-secondary btn-sm">
            Buat / Kirim Lembar Cerita Baru
          </Link>
        </div>

        {tickets.length === 0 ? (
          <div className="card">
            <p className="t-body" style={{ color: "var(--text-secondary)" }}>
              Belum ada Lembar Cerita yang dikirim ke antrean psikolog /
              konselor.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tickets.map((tck) => {
              const badge = STATUS_BADGE[tck.status];
              return (
                <article
                  key={tck.id}
                  className="card space-y-3 bg-[#FFFFFF]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#5C564E]">
                      #{tck.id} • Nama Tampil: {tck.studentAlias}
                    </span>
                    <span
                      className="chip px-2.5 py-0.5 text-[0.75rem] font-bold"
                      style={{ backgroundColor: badge.bg }}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <p className="text-[0.9375rem] font-semibold text-[#2D2A26]">
                    &ldquo;{tck.storySheetJson.perasaan}&rdquo;
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="t-meta">
                      Durasi: {tck.storySheetJson.durasi || "-"} • Skala Gangguan:{" "}
                      {tck.storySheetJson.tingkat_gangguan ?? "-"}/5
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTicket(tck.id)}
                      className="btn btn-secondary btn-sm bg-[#FAF8F3] px-2.5 py-1 text-xs"
                    >
                      Tarik / Hapus Tiket
                    </button>
                  </div>

                  <TicketHandlerInfo ticket={tck} />

                  {tck.counselorNotes && (
                    <div
                      className="rounded-xl p-3 text-[0.8125rem]"
                      style={{
                        backgroundColor: "var(--bg-light)",
                        border: "1px solid var(--border-dark)",
                      }}
                    >
                      <strong className="block text-[#2D2A26]">
                        Catatan Tindak Lanjut Psikolog / Konselor:
                      </strong>
                      <span style={{ color: "var(--text-secondary)" }}>
                        {tck.counselorNotes}
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
