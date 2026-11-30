"use client";

import { useState } from "react";
import Link from "next/link";
import { LoadingSpinner } from "@/components/ui/loading-indicator";

/** Meminta tautan reset kata sandi. Jawaban sama untuk email terdaftar maupun tidak. */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) {
        setError(data?.message || "Permintaan belum bisa dikirim. Coba lagi.");
        return;
      }
      setDone(data?.message || "Kalau emailnya terdaftar, tautan sudah kami kirim.");
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[460px]">
      <div
        className="space-y-5 rounded-3xl p-5 sm:p-7"
        style={{ backgroundColor: "var(--bg-light)", border: "1.5px solid var(--border-dark)", boxShadow: "6px 6px 0px #2d2a26" }}
      >
        <div>
          <h1 id="konten-utama" tabIndex={-1} className="t-h2 font-bold">
            Lupa kata sandi?
          </h1>
          <p className="t-meta">Masukkan emailmu. Kami kirim tautan untuk membuat kata sandi baru.</p>
        </div>

        {done ? (
          <div className="space-y-3">
            <p role="status" className="status-note text-sm">
              {done}
            </p>
            <Link href="/masuk" className="btn btn-secondary w-full justify-center">
              Kembali ke Masuk
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3.5" noValidate>
            {error && (
              <p role="alert" className="status-note status-note--danger text-sm">
                {error}
              </p>
            )}
            <div>
              <label htmlFor="forgot-email" className="field-label text-sm">
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field bg-[#FFFFFF] text-base"
              />
            </div>
            <button type="submit" disabled={!email.trim() || busy} className="btn btn-primary min-h-[48px] w-full rounded-xl text-base font-bold">
              {busy && <LoadingSpinner size={18} />}
              <span>Kirim tautan</span>
            </button>
            <p className="text-center text-sm">
              <Link href="/masuk" className="btn-text">
                Kembali ke Masuk
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
