"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  useSessionStore,
  type ClientConnectedUser,
} from "@/store/session-store";
import { LoadingSpinner } from "@/components/ui/loading-indicator";
import {
  LiraMascot,
  type LiraEmotionState,
} from "@/components/mascot/lira-mascot";
import { useLiraVoice } from "@/lib/audio/lira-voice";

/**
 * Hero Onboarding Beranda — Tata letak dua kolom Warm Editorial & Soft Neo-Brutalism:
 * Kolom kiri: badge status, headline editorial, pengantar, dan 3 pilar transparansi F1.
 * Kolom kanan: kartu persetujuan 18+, satu CTA utama mustard, tautan sekunder, & jalur <18.
 */
export function ConsentGate({
  providerLabel: _providerLabel,
  isLocalAi: _isLocalAi,
}: {
  providerLabel: string;
  isLocalAi: boolean;
}) {
  void _providerLabel;
  void _isLocalAi;
  const router = useRouter();
  const hasConsented = useSessionStore((s) => s.hasConsented);
  const ageStatus = useSessionStore((s) => s.ageStatus);
  const acceptOnboarding = useSessionStore((s) => s.acceptOnboarding);
  const setConnectedUser = useSessionStore((s) => s.setConnectedUser);
  const markUnder18 = useSessionStore((s) => s.markUnder18);
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);

  const [ageConfirmed, setAgeConfirmed] = useState(hasConsented);
  const [dataConfirmed, setDataConfirmed] = useState(hasConsented);
  const [showUnder18, setShowUnder18] = useState(ageStatus === "under_18");
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [customEmail, setCustomEmail] = useState("");
  const [customPassword, setCustomPassword] = useState("");
  const [customName, setCustomName] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const liraVoice = useLiraVoice();

  const canStart = ageConfirmed && dataConfirmed;

  const handleStart = () => {
    if (!canStart) return;
    acceptOnboarding();
    router.push("/cerita");
  };

  const handleConnectedLogin = async (
    role: "STUDENT" | "COUNSELOR" | "ADMIN",
    targetRoute: string,
    emailOverride?: string,
    nameOverride?: string,
    passwordOverride?: string,
  ) => {
    if (role === "STUDENT" && !canStart) return;
    setLoadingRole(role);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          email: emailOverride,
          name: nameOverride,
          password: passwordOverride,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { user: ClientConnectedUser };
        setConnectedUser(data.user);
        acceptOnboarding();
        router.push(targetRoute);
      } else {
        const err = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setAuthError(
          err?.message || "Gagal masuk. Periksa kembali email dan kata sandi.",
        );
      }
    } finally {
      setLoadingRole(null);
    }
  };

  const handleToggleUnder18 = () => {
    const next = !showUnder18;
    setShowUnder18(next);
    if (next) {
      markUnder18();
      setAgeConfirmed(false);
    }
  };

  const onboardingLiraState: LiraEmotionState = loadingRole
    ? "thinking"
    : authError
      ? "sorry"
      : showUnder18
        ? "serious"
        : canStart
          ? "safe"
          : "welcome";

  const onboardingLiraCaption = loadingRole
    ? "Menyiapkan ruangmu..."
    : authError
      ? "Email atau kata sandi belum sesuai."
      : showUnder18
        ? "Layanan AI ini khusus 18+ tahun."
        : canStart
          ? "Siap mulai kapan saja."
          : "Halo, aku Lira. Siap mendengarkan ceritamu.";

  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
      {/* Kolom Kiri: Headline, Nilai Utama, dan 3 Pilar Transparansi (7 Kolom) */}
      <section className="min-w-0 space-y-6 lg:col-span-7">
        <div
          className="chip chip-ai max-w-full px-3.5 py-1.5 text-[0.8125rem] font-bold"
          style={{ boxShadow: "var(--shadow-xs)" }}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: "var(--border-dark)" }}
            aria-hidden="true"
          />
          <span>Tanpa Akun • Privasi Aman</span>
        </div>

        <h1
          id="konten-utama"
          tabIndex={-1}
          className="text-balance font-bold tracking-tight"
          style={{
            fontFamily: "var(--font-serif-editorial)",
            fontSize: "clamp(2rem, 1.35rem + 2.1vw, 2.75rem)",
            lineHeight: 1.15,
            color: "var(--text-primary)",
          }}
        >
          Tidak apa-apa kalau belum tahu mulai dari mana.
        </h1>

        <p
          className="t-body-lg max-w-xl"
          style={{ color: "var(--text-secondary)" }}
        >
          Ceritakan yang sedang kamu rasakan. Lira membantumu merapikan cerita
          sebelum bertemu konselor atau psikolog.
        </p>

        {/* 3 Pilar Transparansi — Ringkas & Jelas */}
        <div className="grid grid-cols-1 gap-3.5 pt-2 sm:grid-cols-3 sm:gap-4">
          <div className="card flex items-start gap-3.5 bg-[#FFFFFF] p-4 sm:flex-col sm:justify-between sm:gap-0 sm:p-5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:mb-3"
              style={{
                backgroundColor: "var(--soft-blue)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0" />
                <path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2
                className="mb-1 text-[0.9375rem] font-bold sm:mb-1.5"
                style={{
                  fontFamily: "var(--font-sans-body)",
                  color: "var(--text-primary)",
                }}
              >
                Mendengar Tenang
              </h2>
              <p
                className="text-[0.8125rem] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                Menemani bercerita tanpa menghakimi.
              </p>
            </div>
          </div>

          <div className="card flex items-start gap-3.5 bg-[#FFFFFF] p-4 sm:flex-col sm:justify-between sm:gap-0 sm:p-5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:mb-3"
              style={{
                backgroundColor: "var(--warm-peach)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="4" y="7" width="16" height="12" rx="3" />
                <path d="M12 3v4" />
                <circle cx="9.5" cy="12.5" r="1" fill="currentColor" />
                <circle cx="14.5" cy="12.5" r="1" fill="currentColor" />
                <path d="M9 16h6" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2
                className="mb-1 text-[0.9375rem] font-bold sm:mb-1.5"
                style={{
                  fontFamily: "var(--font-sans-body)",
                  color: "var(--text-primary)",
                }}
              >
                Bukan Konselor
              </h2>
              <p
                className="text-[0.8125rem] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                AI pendengar, bukan pengganti profesional.
              </p>
            </div>
          </div>

          <div className="card flex items-start gap-3.5 bg-[#FFFFFF] p-4 sm:flex-col sm:justify-between sm:gap-0 sm:p-5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:mb-3"
              style={{
                backgroundColor: "var(--mint)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2
                className="mb-1 text-[0.9375rem] font-bold sm:mb-1.5"
                style={{
                  fontFamily: "var(--font-sans-body)",
                  color: "var(--text-primary)",
                }}
              >
                Data Milikmu
              </h2>
              <p
                className="text-[0.8125rem] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                Bisa tanpa akun dan dihapus kapan saja.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Kolom Kanan: Kartu Persetujuan & Pemicu Cerita (5 Kolom) */}
      <section
        aria-labelledby="persetujuan-heading"
        className="min-w-0 lg:col-span-5"
      >
        <div
          className="space-y-5 rounded-3xl p-5 sm:p-7"
          style={{
            backgroundColor: "var(--bg-light)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "5px 5px 0px #2d2a26",
          }}
        >
          <div
            className="flex items-center gap-4 pb-4"
            style={{ borderBottom: "1px solid var(--line-soft)" }}
          >
            <div
              className="flex shrink-0 items-center justify-center rounded-2xl p-1.5"
              style={{
                backgroundColor: "var(--surface)",
                border: "1.5px solid var(--border-dark)",
                boxShadow: "var(--shadow-xs)",
              }}
            >
              <LiraMascot
                state={onboardingLiraState}
                size={64}
                isSpeaking={liraVoice.isSpeaking}
                speakingLevel={liraVoice.speakingLevel}
                onClick={() => {
                  if (liraVoice.isSpeaking) {
                    liraVoice.stop();
                  } else {
                    liraVoice.speak(onboardingLiraCaption, onboardingLiraState);
                  }
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="persetujuan-heading"
                  className="t-h2 font-bold tracking-tight"
                >
                  Mulai Cerita
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    if (liraVoice.isSpeaking) {
                      liraVoice.stop();
                    } else {
                      liraVoice.speak(
                        onboardingLiraCaption,
                        onboardingLiraState,
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#2D2A26] bg-[#FFFFFF] px-2.5 py-0.5 text-[0.72rem] font-bold text-[#2D2A26] transition hover:bg-[#F9D05F]"
                  style={{ boxShadow: "1.5px 1.5px 0px #2D2A26" }}
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  </svg>
                  <span>
                    {liraVoice.isSpeaking ? "Berhenti" : "Suara Lira"}
                  </span>
                </button>
              </div>
              <p className="t-meta mt-0.5">{onboardingLiraCaption}</p>
            </div>
          </div>

          {/* Persetujuan Interaktif */}
          <div
            className="space-y-2.5 rounded-xl p-4"
            style={{
              backgroundColor: "var(--surface)",
              border: "1.5px solid var(--border-dark)",
            }}
          >
            <label
              className="flex min-h-[44px] cursor-pointer select-none items-start gap-3 py-1"
              htmlFor="cek-usia"
            >
              <input
                id="cek-usia"
                type="checkbox"
                className="check-box"
                checked={ageConfirmed}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setAgeConfirmed(checked);
                  if (checked) {
                    setShowUnder18(false);
                  }
                }}
              />
              <span className="text-[0.9375rem] font-medium leading-snug">
                Saya berusia 18 tahun ke atas.
              </span>
            </label>

            <label
              className="flex min-h-[44px] cursor-pointer select-none items-start gap-3 pt-3"
              style={{ borderTop: "1px solid var(--line-soft)" }}
              htmlFor="cek-data"
            >
              <input
                id="cek-data"
                type="checkbox"
                className="check-box"
                checked={dataConfirmed}
                onChange={(e) => setDataConfirmed(e.target.checked)}
              />
              <span className="text-[0.9375rem] font-medium leading-snug">
                Saya paham ini AI pendengar, bukan konselor atau dokter.
              </span>
            </label>
          </div>

          {/* Aksi Utama Mustard (Mode Tamu) + Mode Akun Kampus */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleStart}
              aria-disabled={!canStart}
              aria-describedby={!canStart ? "persetujuan-syarat" : undefined}
              className="btn btn-primary min-h-[48px] w-full rounded-xl text-base font-bold"
            >
              <span>Mulai sebagai Tamu</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>

            {!canStart && (
              <p id="persetujuan-syarat" className="t-meta text-center">
                Centang kedua kotak di atas untuk mulai.
              </p>
            )}

            {/* Masuk Akun Kampus */}
            <div
              className="space-y-2.5 rounded-2xl p-3.5"
              style={{
                backgroundColor: "var(--surface)",
                border: "1.5px solid var(--border-dark)",
              }}
            >
              <span className="block text-xs font-bold tracking-wider uppercase text-[#2D2A26]">
                Masuk Akun Kampus
              </span>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  aria-disabled={!canStart || loadingRole !== null}
                  onClick={() =>
                    void handleConnectedLogin("STUDENT", "/mahasiswa")
                  }
                  className="btn btn-secondary btn-sm w-full justify-center px-2.5 py-2 text-xs"
                  style={{ backgroundColor: "var(--mint)" }}
                >
                  {loadingRole === "STUDENT" && <LoadingSpinner size={14} />}
                  <span>Mahasiswa</span>
                </button>

                <button
                  type="button"
                  disabled={loadingRole !== null}
                  onClick={() =>
                    void handleConnectedLogin("COUNSELOR", "/counselor")
                  }
                  className="btn btn-secondary btn-sm w-full justify-center px-2.5 py-2 text-xs"
                  style={{ backgroundColor: "var(--soft-blue)" }}
                >
                  {loadingRole === "COUNSELOR" && <LoadingSpinner size={14} />}
                  <span>Konselor</span>
                </button>

                <button
                  type="button"
                  disabled={loadingRole !== null}
                  onClick={() => void handleConnectedLogin("ADMIN", "/admin")}
                  className="btn btn-secondary btn-sm w-full justify-center px-2.5 py-2 text-xs"
                  style={{ backgroundColor: "var(--bg-light)" }}
                >
                  {loadingRole === "ADMIN" && <LoadingSpinner size={14} />}
                  <span>Admin</span>
                </button>
              </div>

              <details className="pt-1">
                <summary className="cursor-pointer text-xs font-semibold underline underline-offset-4 text-[#1D5564]">
                  Masuk dengan email kampus
                </summary>
                <div className="mt-2.5 space-y-2">
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    aria-label="Nama panggilan"
                    placeholder="Nama panggilan"
                    className="field min-h-[40px] bg-[#FAF8F3] px-3 py-2 text-base sm:text-xs"
                  />
                  <input
                    type="email"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    aria-label="Email kampus"
                    autoComplete="username"
                    placeholder="Email kampus"
                    className="field min-h-[40px] bg-[#FAF8F3] px-3 py-2 text-base sm:text-xs"
                  />
                  <input
                    type="password"
                    value={customPassword}
                    onChange={(e) => setCustomPassword(e.target.value)}
                    aria-label="Kata sandi"
                    autoComplete="current-password"
                    placeholder="Kata sandi"
                    className="field min-h-[40px] bg-[#FAF8F3] px-3 py-2 text-base sm:text-xs"
                  />
                  {authError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#2D2A26] bg-[#F4BCA9] px-2.5 py-1.5 text-xs font-semibold text-[#2D2A26]"
                    >
                      {authError}
                    </p>
                  )}
                  <button
                    type="button"
                    aria-disabled={!canStart || loadingRole !== null}
                    onClick={() =>
                      void handleConnectedLogin(
                        "STUDENT",
                        "/mahasiswa",
                        customEmail || undefined,
                        customName || undefined,
                        customPassword || undefined,
                      )
                    }
                    className="btn btn-secondary btn-sm w-full text-xs"
                  >
                    Masuk
                  </button>
                </div>
              </details>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-1">
              <Link
                href="/tentang"
                className="btn-text whitespace-nowrap text-[0.8125rem]"
              >
                Tentang &amp; Privasi
              </Link>
              <Link
                href="/layanan"
                className="btn-text whitespace-nowrap text-[0.8125rem]"
              >
                Layanan Bantuan
              </Link>
            </div>
          </div>

          <div
            className="pt-2"
            style={{ borderTop: "1px solid var(--line-soft)" }}
          >
            <button
              type="button"
              onClick={handleToggleUnder18}
              aria-expanded={showUnder18}
              className="btn-text text-[0.875rem]"
              style={{ color: "var(--text-secondary)" }}
            >
              Saya belum 18 tahun
            </button>

            {showUnder18 && (
              <div role="status" className="status-note status-note--crisis mt-2">
                <p className="t-body">
                  Chat AI ini untuk usia 18 tahun ke atas. Kamu tetap bisa
                  langsung menghubungi bantuan di bawah ini.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    className="btn btn-help w-full sm:w-auto"
                  >
                    Bantuan Darurat
                  </button>
                  <Link
                    href="/layanan"
                    className="btn btn-secondary btn-sm w-full sm:w-auto"
                  >
                    Lihat Layanan
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
