"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LoadingSpinner } from "@/components/ui/loading-indicator";

const MIN_PASSWORD = 8;

/** Menetapkan kata sandi baru memakai token dari tautan email. */
export function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || password.length < MIN_PASSWORD) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) {
        setError(data?.message || "Kata sandi belum bisa diganti. Coba lagi.");
        return;
      }
      setDone(true);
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
            Buat kata sandi baru
          </h1>
          <p className="t-meta">Pilih kata sandi yang mudah kamu ingat, minimal {MIN_PASSWORD} karakter.</p>
        </div>

        {!token ? (
          <div className="space-y-3">
            <p role="alert" className="status-note status-note--danger text-sm">
              Tautannya tidak lengkap. Minta tautan baru.
            </p>
            <Link href="/lupa-sandi" className="btn btn-secondary w-full justify-center">
              Minta tautan baru
            </Link>
          </div>
        ) : done ? (
          <div className="space-y-3">
            <p role="status" className="status-note text-sm">
              Kata sandi sudah diganti. Silakan masuk dengan kata sandi barumu.
            </p>
            <Link href="/masuk" className="btn btn-primary w-full justify-center">
              Masuk
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3.5" noValidate>
            {error && (
              <p role="alert" className="status-note status-note--danger text-sm">
                {error}{" "}
                <Link href="/lupa-sandi" className="btn-text">
                  Minta tautan baru
                </Link>
              </p>
            )}
            <div>
              <label htmlFor="reset-password" className="field-label text-sm">
                Kata sandi baru
              </label>
              <div className="flex gap-2">
                <input
                  id="reset-password"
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
            </div>
            <button type="submit" disabled={password.length < MIN_PASSWORD || busy} className="btn btn-primary min-h-[48px] w-full rounded-xl text-base font-bold">
              {busy && <LoadingSpinner size={18} />}
              <span>Simpan kata sandi</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
