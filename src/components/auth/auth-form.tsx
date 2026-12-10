"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSessionStore, type ClientConnectedUser } from "@/store/session-store";
import { LoadingSpinner } from "@/components/ui/loading-indicator";
import { LiraMascot } from "@/components/mascot/lira-mascot";
import { GoogleButton } from "./google-button";
import { AuthRoleSwitch } from "./auth-role-switch";
import { homePathForRole, safeNextPath } from "@/lib/auth/paths";
import { GOOGLE_ROLE_MESSAGES } from "@/lib/auth/google-role";

const MIN_PASSWORD = 8;

const GOOGLE_ERRORS: Record<string, string> = {
  google_unavailable: "Login Google belum diaktifkan. Pakai email dan kata sandi dulu, ya.",
  google_cancelled: "Login Google dibatalkan.",
  google_state: "Sesi login Google kedaluwarsa. Coba lagi.",
  google_failed: "Login Google belum berhasil. Coba lagi.",
  google_unverified: "Email Google-mu belum terverifikasi.",
  google_needs_consent:
    "Akun Google ini belum terdaftar. Centang persetujuan di bawah, lalu lanjut dengan Google.",
  ...GOOGLE_ROLE_MESSAGES,
};

/**
 * Formulir Masuk / Daftar (PRD v1.6 — tanpa mode tamu).
 * Masuk: satu pintu untuk semua peran, pengguna diarahkan otomatis sesuai perannya.
 * Daftar: khusus pengguna, hanya data minimum. Psikolog/konselor melamar lewat
 * /untuk-psikolog (ada verifikasi), dengan pemilih jalur di atas formulir.
 */
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const urlError = searchParams.get("error");
  const setConnectedUser = useSessionStore((s) => s.setConnectedUser);
  const acceptOnboarding = useSessionStore((s) => s.acceptOnboarding);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError ? (GOOGLE_ERRORS[urlError] ?? "Ada yang belum berhasil. Coba lagi.") : null,
  );

  const isRegister = mode === "register";
  const consentOk = consentGiven;
  const canSubmit = isRegister
    ? Boolean(name.trim() && email.trim() && password.length >= MIN_PASSWORD && consentOk)
    : Boolean(email.trim() && password);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch(isRegister ? "/api/auth/register" : "/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isRegister
            ? { name, email, password, consentGiven }
            : { email, password },
        ),
      });
      const data = (await res.json().catch(() => null)) as {
        user?: ClientConnectedUser;
        message?: string;
      } | null;
      if (!res.ok || !data?.user) {
        setError(
          data?.message ||
            (isRegister ? "Akun belum bisa dibuat. Coba lagi." : "Email atau kata sandi tidak sesuai."),
        );
        return;
      }
      setConnectedUser(data.user);
      acceptOnboarding();
      const target =
        data.user.role === "STUDENT" && next ? next : homePathForRole(data.user.role);
      // Pengingat WhatsApp ditawarkan setelah pengguna merasakan manfaat (selesai bercerita), bukan di sini.
      router.push(target);
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ukuran kartu pendaftaran pengguna & psikolog/konselor disamakan (640px x 780px di >=640px)
  // agar ukuran kartu tetap konsisten saat berpindah tab.
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div
        className={`flex flex-col space-y-5 rounded-3xl p-5 sm:p-7 ${
          isRegister ? "sm:h-[780px]" : ""
        }`}
        style={{
          backgroundColor: "var(--bg-light)",
          border: "1.5px solid var(--border-dark)",
          boxShadow: "6px 6px 0px #2d2a26",
        }}
      >
        {isRegister && (
          <div className="shrink-0">
            <AuthRoleSwitch active="user" />
          </div>
        )}

        <div className="flex shrink-0 items-center gap-3">
          <LiraMascot state={isRegister ? "welcome" : "safe"} size={56} decorative />
          <div>
            <h1 id="konten-utama" tabIndex={-1} className="t-h2 font-bold">
              {isRegister ? "Daftar sebagai pengguna" : "Masuk ke LIRA"}
            </h1>
            <p className="t-meta">
              {isRegister
                ? "Gratis. Cukup nama panggilan, email, dan kata sandi."
                : "Untuk pengguna, psikolog, dan admin. Kamu diarahkan otomatis."}
            </p>
          </div>
        </div>

        <div
          className={
            isRegister
              ? "min-h-0 flex-1 space-y-4 overflow-y-auto pr-1"
              : "space-y-5"
          }
        >
          {error && (
            <p role="alert" className="status-note status-note--danger text-sm">
              {error}
            </p>
          )}

          <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
            {isRegister && (
              <div>
                <label htmlFor="auth-name" className="field-label text-sm">
                  Nama panggilan
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="nickname"
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Boleh nama samaran"
                  className="field bg-[#FFFFFF] text-base"
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className="field-label text-sm">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field bg-[#FFFFFF] text-base"
              />
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="auth-password" className="field-label text-sm">
                  Kata sandi
                </label>
                {!isRegister && (
                  <Link href="/lupa-sandi" className="btn-text text-xs">
                    Lupa kata sandi?
                  </Link>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field min-w-0 flex-1 bg-[#FFFFFF] text-base"
                  aria-describedby={isRegister ? "auth-password-hint" : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="btn btn-secondary btn-sm shrink-0 rounded-xl px-3 text-xs"
                  aria-pressed={showPassword}
                >
                  {showPassword ? "Sembunyikan" : "Lihat"}
                </button>
              </div>
              {isRegister && (
                <p id="auth-password-hint" className="t-meta mt-1">
                  Minimal {MIN_PASSWORD} karakter. Kalimat pendek yang mudah kamu ingat lebih aman.
                </p>
              )}
            </div>

            {isRegister && (
              <div
                className="space-y-2 rounded-xl p-3.5"
                style={{ backgroundColor: "var(--surface)", border: "1.5px solid var(--border-dark)" }}
              >
                <label className="flex cursor-pointer items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="check-box mt-0.5"
                    checked={consentGiven}
                    onChange={(e) => setConsentGiven(e.target.checked)}
                  />
                  <span>
                    Saya paham Lira adalah AI, bukan psikolog atau dokter, dan cerita saya diproses
                    oleh layanan AI pihak ketiga.{" "}
                    <Link href="/tentang" className="btn-text">
                      Baca privasi
                    </Link>
                  </span>
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              aria-disabled={!canSubmit || isSubmitting}
              className="btn btn-primary min-h-[48px] w-full rounded-xl text-base font-bold"
            >
              {isSubmitting && <LoadingSpinner size={18} />}
              <span>{isRegister ? "Buat akun" : "Masuk"}</span>
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs" style={{ color: "var(--text-secondary)" }}>
            <span className="h-px flex-1" style={{ backgroundColor: "var(--line-soft)" }} />
            atau
            <span className="h-px flex-1" style={{ backgroundColor: "var(--line-soft)" }} />
          </div>

          <GoogleButton
            intent={mode}
            consent={isRegister && consentOk}
            next={next}
            disabled={isRegister && !consentOk}
            label={isRegister ? "Daftar dengan Google" : "Masuk dengan Google"}
          />
          {isRegister && !consentOk && (
            <p className="t-meta text-center">Centang persetujuan di atas untuk daftar dengan Google.</p>
          )}

          <p className="text-center text-sm">
            {isRegister ? (
              <>
                Sudah punya akun?{" "}
                <Link href={next ? `/masuk?next=${encodeURIComponent(next)}` : "/masuk"} className="btn-text">
                  Masuk
                </Link>
              </>
            ) : (
              <>
                Belum punya akun?{" "}
                <Link href={next ? `/daftar?next=${encodeURIComponent(next)}` : "/daftar"} className="btn-text">
                  Daftar gratis
                </Link>
              </>
            )}
          </p>

          {isRegister ? (
            <p className="t-meta text-center">
              Psikolog atau konselor?{" "}
              <Link href="/untuk-psikolog/daftar" className="btn-text">
                Ajukan diri sebagai mitra
              </Link>
            </p>
          ) : (
            <div
              className="space-y-1 rounded-2xl p-3.5 text-center"
              style={{ backgroundColor: "var(--surface)", border: "1.5px solid var(--border-dark)" }}
            >
              <p className="text-sm font-bold">Psikolog atau konselor?</p>
              <p className="t-meta">
                Belum jadi mitra? Lamar dulu, kami verifikasi izin praktikmu.
              </p>
              <Link
                href="/untuk-psikolog"
                className="btn btn-secondary btn-sm mt-1.5 w-full justify-center"
              >
                Bergabung sebagai mitra
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
