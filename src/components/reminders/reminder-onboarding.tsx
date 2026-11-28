"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LiraMascot } from "@/components/mascot/lira-mascot";
import { LoadingSpinner } from "@/components/ui/loading-indicator";
import { homePathForRole, safeNextPath } from "@/lib/auth/paths";
import { useSessionStore } from "@/store/session-store";

type Step = "phone" | "code" | "done";

interface ApiError {
  message?: string;
  retryAfterSec?: number;
}

/**
 * Onboarding pengingat WhatsApp: verifikasi nomor (OTP) agar Lira bisa menanyakan kabar
 * keesokan hari setelah sesi cerita. Opsional, bisa dilewati, dan bisa diatur lagi di dasbor.
 */
export function ReminderOnboarding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next")) ?? "/cerita";
  const connectedUser = useSessionStore((s) => s.connectedUser);
  // Pengaman tambahan di samping proxy dan API: onboarding ini khusus pasien.
  const notForThisRole = Boolean(connectedUser && connectedUser.role !== "STUDENT");
  const homeForRole = connectedUser ? homePathForRole(connectedUser.role) : null;

  useEffect(() => {
    if (notForThisRole && homeForRole) router.replace(homeForRole);
  }, [notForThisRole, homeForRole, router]);

  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [maskedPhone, setMaskedPhone] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const call = async (url: string, body?: unknown) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as
      | (ApiError & Record<string, unknown>)
      | null;
    return { ok: res.ok, data: data ?? {} };
  };

  const sendCode = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { ok, data } = await call("/api/reminders/phone", { phone });
      if (!ok) {
        setError(data.message ?? "Kode belum bisa dikirim. Coba lagi.");
        return;
      }
      setMaskedPhone((data.phoneMasked as string) ?? null);
      setDevCode((data.devCode as string) ?? null);
      setCode("");
      setStep("code");
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { ok, data } = await call("/api/reminders/verify", { code });
      if (!ok) {
        setError(data.message ?? "Kode belum cocok.");
        return;
      }
      setStep("done");
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const skip = async () => {
    setBusy(true);
    await call("/api/reminders/skip").catch(() => undefined);
    router.push(next);
  };

  if (notForThisRole) return null;

  return (
    <div className="mx-auto w-full max-w-[480px]">
      <div
        className="space-y-5 rounded-3xl p-5 sm:p-7"
        style={{
          backgroundColor: "var(--bg-light)",
          border: "1.5px solid var(--border-dark)",
          boxShadow: "var(--shadow-sm)",
        }}
      >
        <div className="flex items-center gap-3">
          <LiraMascot state={step === "done" ? "proud" : "welcome"} size={56} decorative />
          <div>
            <h1 id="konten-utama" tabIndex={-1} className="t-h2 font-bold">
              {step === "done" ? "Siap, Lira akan menyapamu" : "Mau Lira menanyakan kabarmu?"}
            </h1>
            <p className="t-meta">
              {step === "done"
                ? "Pengingat WhatsApp sudah aktif."
                : "Opsional. Bisa kamu matikan kapan saja."}
            </p>
          </div>
        </div>

        {error && (
          <p role="alert" className="status-note status-note--danger text-sm">
            {error}
          </p>
        )}

        {step === "phone" && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (consent && phone.trim()) void sendCode();
            }}
          >
            <p className="t-body" style={{ color: "var(--text-secondary)" }}>
              Setelah kamu selesai bercerita, keesokan harinya Lira kirim satu pesan
              WhatsApp untuk menanyakan kabarmu, plus tautan kalau kamu mau lanjut
              ngobrol. Isi ceritamu tidak pernah dikirim lewat WhatsApp.
            </p>

            <div>
              <label htmlFor="wa-phone" className="field-label">
                Nomor WhatsApp
              </label>
              <input
                id="wa-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812 3456 7890"
                className="field bg-[#FFFFFF] text-base"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-[0.875rem]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 shrink-0"
              />
              <span>
                Aku setuju LIRA menyimpan nomor ini dan mengirim pengingat lewat
                WhatsApp. Nomor hanya untuk pengingat dan bisa kuhapus kapan saja di
                dasbor.
              </span>
            </label>

            <button
              type="submit"
              disabled={busy || !consent || !phone.trim()}
              className="btn btn-primary w-full"
            >
              {busy && <LoadingSpinner size={18} />}
              <span>Kirim kode verifikasi</span>
            </button>
            <button
              type="button"
              onClick={() => void skip()}
              disabled={busy}
              className="btn-text mx-auto block text-sm"
            >
              Lewati dulu
            </button>
          </form>
        )}

        {step === "code" && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (/^\d{6}$/.test(code)) void verify();
            }}
          >
            <p className="t-body" style={{ color: "var(--text-secondary)" }}>
              Kami kirim kode 6 angka ke WhatsApp {maskedPhone ?? "kamu"}. Masukkan di
              bawah.
            </p>
            {devCode && (
              <p className="status-note text-[0.8125rem]">
                Mode uji (WhatsApp belum terhubung): kodenya <strong>{devCode}</strong>.
              </p>
            )}
            <div>
              <label htmlFor="wa-code" className="field-label">
                Kode verifikasi
              </label>
              <input
                id="wa-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="field tnum bg-[#FFFFFF] text-center text-xl tracking-[0.4em]"
              />
            </div>
            <button
              type="submit"
              disabled={busy || code.length !== 6}
              className="btn btn-primary w-full"
            >
              {busy && <LoadingSpinner size={18} />}
              <span>Verifikasi</span>
            </button>
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setError(null);
                }}
                className="btn-text"
              >
                Ganti nomor
              </button>
              <button type="button" onClick={() => void sendCode()} disabled={busy} className="btn-text">
                Kirim ulang kode
              </button>
            </div>
          </form>
        )}

        {step === "done" && (
          <div className="space-y-4">
            <p className="t-body" style={{ color: "var(--text-secondary)" }}>
              Nomor {maskedPhone} terverifikasi. Kamu bisa menonaktifkan atau
              menghapus nomor kapan saja dari dasbor.
            </p>
            <button
              type="button"
              onClick={() => router.push(next)}
              className="btn btn-primary w-full"
            >
              Lanjut
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
