"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LoadingSpinner } from "@/components/ui/loading-indicator";

/** Memverifikasi email otomatis dari tautan dan menampilkan hasilnya. */
export function VerifyEmailStatus() {
  const token = useSearchParams().get("token") ?? "";
  const [state, setState] = useState<"working" | "ok" | "failed">(token ? "working" : "failed");
  const [message, setMessage] = useState<string>(token ? "" : "Tautannya tidak lengkap.");

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        if (cancelled) return;
        setState(res.ok ? "ok" : "failed");
        setMessage(data?.message ?? "");
      })
      .catch(() => {
        if (cancelled) return;
        setState("failed");
        setMessage("Koneksi terputus. Coba buka tautannya lagi.");
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="mx-auto w-full max-w-[460px]">
      <div
        className="space-y-4 rounded-3xl p-5 text-center sm:p-7"
        style={{ backgroundColor: "var(--bg-light)", border: "1.5px solid var(--border-dark)", boxShadow: "6px 6px 0px #2d2a26" }}
      >
        <h1 id="konten-utama" tabIndex={-1} className="t-h2 font-bold">
          Verifikasi email
        </h1>
        {state === "working" && (
          <p className="t-body inline-flex items-center justify-center gap-2" role="status">
            <LoadingSpinner size={18} /> Memeriksa tautan…
          </p>
        )}
        {state === "ok" && (
          <>
            <p role="status" className="status-note text-sm">
              Emailmu sudah terverifikasi. Terima kasih!
            </p>
            <Link href="/masuk" className="btn btn-primary w-full justify-center">
              Lanjut
            </Link>
          </>
        )}
        {state === "failed" && (
          <>
            <p role="alert" className="status-note status-note--danger text-sm">
              {message || "Tautan tidak valid atau sudah kedaluwarsa."} Kamu bisa kirim ulang dari dasbor setelah masuk.
            </p>
            <Link href="/masuk" className="btn btn-secondary w-full justify-center">
              Masuk
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
