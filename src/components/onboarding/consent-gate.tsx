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
import { GoogleButton } from "@/components/auth/google-button";
import { homePathForRole } from "@/lib/auth/paths";

/**
 * Hero Onboarding Beranda — Tata letak dua kolom Warm Editorial & Soft Neo-Brutalism:
 * Kolom kiri: badge status, headline editorial, pengantar, dan 3 pilar transparansi F1.
 * Kolom kanan: kartu masuk/daftar, satu CTA utama mustard, & tautan sekunder.
 */
export function ConsentGate({
  providerLabel: _providerLabel,
  isLocalAi: _isLocalAi,
  embedded = false,
}: {
  providerLabel: string;
  isLocalAi: boolean;
  embedded?: boolean;
}) {
  void _providerLabel;
  void _isLocalAi;
  const router = useRouter();
  const acceptOnboarding = useSessionStore((s) => s.acceptOnboarding);
  const connectedUser = useSessionStore((s) => s.connectedUser);
  const setConnectedUser = useSessionStore((s) => s.setConnectedUser);

  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const liraVoice = useLiraVoice();

  /** Login demo 1-klik untuk juri (akun demo dibuat lewat seed). */
  const handleConnectedLogin = async (
    role: "STUDENT" | "COUNSELOR" | "ADMIN",
    targetRoute: string,
  ) => {
    setLoadingRole(role);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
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
        setAuthError(err?.message || "Akun demo belum bisa dibuka. Coba lagi.");
      }
    } finally {
      setLoadingRole(null);
    }
  };

  const onboardingLiraState: LiraEmotionState = loadingRole
    ? "thinking"
    : authError
      ? "sorry"
      : connectedUser
        ? "safe"
        : "welcome";

  const onboardingLiraCaption = loadingRole
    ? "Menyiapkan ruangmu..."
    : authError
      ? "Ada yang belum berhasil. Coba lagi ya."
      : connectedUser
        ? "Siap lanjut kapan saja."
        : "Halo, aku Lira. Daftar dulu, lalu kita ngobrol.";

  const consentCard = (
    <div
      className="space-y-5 rounded-3xl p-5 sm:p-7"
      style={{
        backgroundColor: "var(--bg-light)",
        border: "1.5px solid var(--border-dark)",
        boxShadow: "6px 6px 0px #2d2a26",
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
              if (liraVoice.isSpeaking || liraVoice.isPreparingVoice) {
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
              Mulai cerita
            </h2>
            <button
              type="button"
              onClick={() => {
                if (liraVoice.isSpeaking || liraVoice.isPreparingVoice) {
                  liraVoice.stop();
                } else {
                  liraVoice.speak(onboardingLiraCaption, onboardingLiraState);
                }
              }}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#2D2A26] bg-[#FFFFFF] px-2.5 py-0.5 text-[0.72rem] font-bold text-[#2D2A26] transition hover:bg-[#F9D05F]"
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
              <span>{liraVoice.isPreparingVoice ? "Menyiapkan..." : liraVoice.isSpeaking ? "Berhenti" : "Suara Lira"}</span>
            </button>
          </div>
          <p className="t-meta mt-0.5">{onboardingLiraCaption}</p>
        </div>
      </div>

      {connectedUser ? (
        <div className="space-y-3">
          <p className="t-body">
            Halo, <strong>{connectedUser.name}</strong>. Kamu sudah masuk.
          </p>
          <Link
            href={homePathForRole(connectedUser.role)}
            className="btn btn-primary min-h-[48px] w-full rounded-xl text-base font-bold"
          >
            {connectedUser.role === "STUDENT" ? "Lanjut bercerita" : "Buka dasbor"}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <Link
            href="/daftar"
            className="btn btn-primary min-h-[48px] w-full rounded-xl text-base font-bold"
          >
            Daftar gratis
          </Link>
          <Link
            href="/masuk"
            className="btn btn-secondary min-h-[44px] w-full rounded-xl bg-[#FFFFFF]"
          >
            Sudah punya akun? Masuk
          </Link>
          <GoogleButton intent="login" />
          <p className="t-meta text-center">
            Cuma butuh nama panggilan, email, dan kata sandi. Boleh pakai nama samaran.
          </p>
        </div>
      )}

      {!connectedUser && (
        <div
          className="space-y-2.5 rounded-xl p-3.5"
          style={{
            backgroundColor: "var(--surface)",
            border: "1px solid rgba(45, 42, 38, 0.25)",
          }}
        >
          <p className="text-xs font-bold text-[#2D2A26]">
            Coba akun demo (untuk juri)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["STUDENT", "/cerita", "Pengguna"],
                ["COUNSELOR", "/counselor", "Psikolog"],
                ["ADMIN", "/admin", "Admin"],
              ] as const
            ).map(([role, target, label]) => (
              <button
                key={role}
                type="button"
                disabled={loadingRole !== null}
                onClick={() => void handleConnectedLogin(role, target)}
                className="btn btn-secondary btn-sm rounded-lg px-2 text-xs"
              >
                {loadingRole === role ? <LoadingSpinner size={14} /> : label}
              </button>
            ))}
          </div>
          {authError && (
            <p role="alert" className="text-xs font-semibold text-[#7D2114]">
              {authError}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-1">
        <Link href="/tentang" className="btn-text whitespace-nowrap text-[0.8125rem]">
          Tentang &amp; privasi
        </Link>
        <Link href="/layanan" className="btn-text whitespace-nowrap text-[0.8125rem]">
          Layanan bantuan
        </Link>
      </div>
    </div>
  );

  if (embedded) {
    return consentCard;
  }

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
          Ceritakan yang sedang kamu rasakan. Lira membantu merapikan ceritamu.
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
                Mendengar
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
                Bukan psikolog
              </h2>
              <p
                className="text-[0.8125rem] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                AI pendengar, bukan pengganti psikolog.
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
                Datamu milikmu
              </h2>
              <p
                className="text-[0.8125rem] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                Riwayat tersimpan terenkripsi dan bisa dihapus kapan saja.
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
        {consentCard}
      </section>
    </div>
  );
}
