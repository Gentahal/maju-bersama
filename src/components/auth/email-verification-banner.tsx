"use client";

import { useState } from "react";
import { useSessionStore } from "@/store/session-store";

/** Ajakan memverifikasi email bagi akun yang belum terverifikasi (tidak memblokir pemakaian). */
export function EmailVerificationBanner() {
  const user = useSessionStore((s) => s.connectedUser);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [message, setMessage] = useState("");

  if (!user || user.emailVerified !== false) return null;

  const resend = async () => {
    setState("sending");
    try {
      const res = await fetch("/api/auth/resend-verification", { method: "POST" });
      const data = (await res.json().catch(() => null)) as { message?: string } | null;
      setMessage(data?.message ?? "");
      setState(res.ok ? "sent" : "failed");
    } catch {
      setMessage("Koneksi terputus. Coba lagi.");
      setState("failed");
    }
  };

  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-2xl p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
      style={{ backgroundColor: "var(--warning-bg)", border: "1.5px solid var(--border-dark)" }}
    >
      <p className="min-w-0">
        <strong>Verifikasi emailmu.</strong>{" "}
        {state === "sent" || state === "failed"
          ? message
          : `Kami mengirim tautan ke ${user.email}. Dengan email terverifikasi, kamu bisa mengatur ulang kata sandi kapan saja.`}
      </p>
      {state !== "sent" && (
        <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={() => void resend()} disabled={state === "sending"}>
          {state === "sending" ? "Mengirim…" : "Kirim ulang"}
        </button>
      )}
    </div>
  );
}
