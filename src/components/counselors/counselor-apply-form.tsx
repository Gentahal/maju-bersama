"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GoogleButton } from "@/components/auth/google-button";
import { GOOGLE_ROLE_MESSAGES } from "@/lib/auth/google-role";
import { AuthRoleSwitch } from "@/components/auth/auth-role-switch";
import { LiraMascot } from "@/components/mascot/lira-mascot";
import { LoadingSpinner } from "@/components/ui/loading-indicator";
import { useSessionStore, type ClientConnectedUser } from "@/store/session-store";
import {
  ApplicationProfileFields,
  EMPTY_PROFILE,
  isProfileComplete,
  type ProfileFormState,
} from "./application-profile-fields";

const MIN_PASSWORD = 8;

/** Formulir lamaran mitra: akun + profil profesional + persetujuan. Akun aktif setelah diverifikasi admin. */
export function CounselorApplyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const setConnectedUser = useSessionStore((s) => s.setConnectedUser);
  const acceptOnboarding = useSessionStore((s) => s.acceptOnboarding);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [profile, setProfile] = useState<ProfileFormState>(EMPTY_PROFILE);
  const [ethicsConsent, setEthicsConsent] = useState(false);
  const [listingConsent, setListingConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError
      ? ((GOOGLE_ROLE_MESSAGES as Record<string, string>)[urlError] ??
          (urlError === "google_unverified"
            ? "Email Google-mu belum terverifikasi."
            : "Login Google belum berhasil. Coba lagi atau pakai email."))
      : null,
  );
  // Identitas Google terverifikasi yang menunggu dilengkapi lamaran (email dan kata sandi tidak diisi).
  const [googleIdentity, setGoogleIdentity] = useState<{ email: string; name: string } | null>(null);

  useEffect(() => {
    if (searchParams.get("google") !== "1") return;
    let cancelled = false;
    fetch("/api/auth/google/pending", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<{ pending: { email: string; name: string } }>) : null))
      .then((data) => {
        if (cancelled || !data?.pending) return;
        setGoogleIdentity(data.pending);
        setName((prev) => prev || data.pending.name);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const viaGoogle = googleIdentity !== null;
  const canSubmit =
    Boolean(name.trim()) &&
    (viaGoogle || Boolean(email.trim() && password.length >= MIN_PASSWORD)) &&
    isProfileComplete(profile) &&
    ethicsConsent;

  const cancelGoogle = async () => {
    await fetch("/api/auth/google/pending", { method: "DELETE" }).catch(() => undefined);
    setGoogleIdentity(null);
    router.replace("/untuk-psikolog/daftar");
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register-counselor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          viaGoogle
            ? { name, viaGoogle: true, ...profile, ethicsConsent, listingConsent }
            : { name, email, password, ...profile, ethicsConsent, listingConsent },
        ),
      });
      const data = (await res.json().catch(() => null)) as {
        user?: ClientConnectedUser;
        message?: string;
      } | null;
      if (!res.ok || !data?.user) {
        setError(data?.message || "Lamaran belum bisa dikirim. Coba lagi.");
        return;
      }
      setConnectedUser(data.user);
      acceptOnboarding();
      router.push("/counselor");
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ukuran kartu disamakan dengan pendaftaran pengguna (640px x 780px di >=640px)
  // dengan isi formulir yang bisa digulir di dalam kartu agar ukuran kartu konsisten saat pindah tab.
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div
        className="flex flex-col space-y-5 rounded-3xl p-5 sm:h-[780px] sm:p-7"
        style={{
          backgroundColor: "var(--bg-light)",
          border: "1.5px solid var(--border-dark)",
          boxShadow: "6px 6px 0px #2d2a26",
        }}
      >
        <div className="shrink-0">
          <AuthRoleSwitch active="counselor" />
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <LiraMascot state="supported" size={56} decorative />
          <div>
            <h1 id="konten-utama" tabIndex={-1} className="t-h2 font-bold">
              Ajukan diri sebagai mitra
            </h1>
            <p className="t-meta">
              Izin praktikmu kami verifikasi sebelum akun aktif. Statusnya bisa kamu pantau di dasbor.
            </p>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
          {error && (
            <p role="alert" className="status-note status-note--danger text-sm">
              {error}
            </p>
          )}

          <form onSubmit={onSubmit} className="space-y-6" noValidate>
          <section aria-labelledby="bagian-akun" className="space-y-3.5">
            <h2 id="bagian-akun" className="text-base font-bold">
              1. Akun
            </h2>
            {!viaGoogle && (
              <>
                <GoogleButton intent="register" as="counselor" label="Lanjutkan dengan Google" />
                <p className="t-meta text-center">
                  Akun Google yang sudah dipakai sebagai pengguna tidak bisa dipakai di sini. Pakai
                  akun lain, atau daftar dengan email di bawah.
                </p>
              </>
            )}
            <div>
              <label htmlFor="cap-name" className="field-label text-sm">
                Nama tampilan
              </label>
              <input
                id="cap-name"
                autoComplete="nickname"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mis. Sinta M."
                className="field bg-[#FFFFFF] text-base"
              />
            </div>
            {viaGoogle ? (
              <div
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-3.5 text-sm"
                style={{ backgroundColor: "var(--mint)", border: "1.5px solid var(--border-dark)" }}
              >
                <span>
                  Terhubung dengan Google: <strong>{googleIdentity?.email}</strong>
                </span>
                <button type="button" className="btn-text text-sm" onClick={() => void cancelGoogle()}>
                  Pakai email lain
                </button>
              </div>
            ) : (
              <>
            <div>
                  <label htmlFor="cap-email" className="field-label text-sm">
                    Email
                  </label>
                  <input
                    id="cap-email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="field bg-[#FFFFFF] text-base"
                  />
                </div>
                <div>
                  <label htmlFor="cap-password" className="field-label text-sm">
                    Kata sandi
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="cap-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="field min-w-0 flex-1 bg-[#FFFFFF] text-base"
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
                  <p className="t-meta mt-1">Minimal {MIN_PASSWORD} karakter.</p>
                </div>
    
              </>
            )}
          </section>

          <section aria-labelledby="bagian-profil" className="space-y-3.5">
            <h2 id="bagian-profil" className="text-base font-bold">
              2. Profil profesional
            </h2>
            <ApplicationProfileFields value={profile} onChange={setProfile} idPrefix="cap" />
          </section>

          <section
            aria-labelledby="bagian-setuju"
            className="space-y-3 rounded-xl p-3.5"
            style={{ backgroundColor: "var(--surface)", border: "1.5px solid var(--border-dark)" }}
          >
            <h2 id="bagian-setuju" className="text-base font-bold">
              3. Persetujuan
            </h2>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="check-box mt-0.5"
                checked={ethicsConsent}
                onChange={(e) => setEthicsConsent(e.target.checked)}
              />
              <span>
                Data yang saya isi benar, saya memegang izin praktik yang berlaku, dan saya akan
                menjaga kerahasiaan cerita pengguna sesuai kode etik profesi.
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="check-box mt-0.5"
                checked={listingConsent}
                onChange={(e) => setListingConsent(e.target.checked)}
              />
              <span>
                (Opsional) Saya bersedia profil saya ditampilkan kepada pengguna setelah lamaran
                disetujui.
              </span>
            </label>
          </section>

          <button
            type="submit"
            disabled={!canSubmit || isSubmitting}
            aria-disabled={!canSubmit || isSubmitting}
            className="btn btn-primary min-h-[48px] w-full rounded-xl text-base font-bold"
          >
            {isSubmitting && <LoadingSpinner size={18} />}
            <span>Kirim lamaran</span>
          </button>
        </form>

          <p className="text-center text-sm">
            Sudah punya akun?{" "}
            <Link href="/masuk?next=%2Fcounselor" className="btn-text">
              Masuk
            </Link>
            {" · "}
            <Link href="/untuk-psikolog" className="btn-text">
              Pelajari syaratnya
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
