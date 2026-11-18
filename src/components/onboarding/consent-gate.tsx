"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSessionStore } from "@/store/session-store";

export function ConsentGate({ apiTier }: { apiTier: "free" | "paid" }) {
  const router = useRouter();
  const hasConsented = useSessionStore((s) => s.hasConsented);
  const ageStatus = useSessionStore((s) => s.ageStatus);
  const acceptOnboarding = useSessionStore((s) => s.acceptOnboarding);
  const markUnder18 = useSessionStore((s) => s.markUnder18);
  const setEmergencyDialogOpen = useSessionStore(
    (s) => s.setEmergencyDialogOpen,
  );

  // Consent checkbox strictly unchecked by default per PRD F1
  const [consentChecked, setConsentChecked] = useState(hasConsented);
  const [ageChoice, setAgeChoice] = useState<
    "unset" | "adult_18_plus" | "under_18"
  >(ageStatus);

  const canStart = consentChecked && ageChoice === "adult_18_plus";

  const handleAgeSelect = (choice: "adult_18_plus" | "under_18") => {
    setAgeChoice(choice);
    if (choice === "under_18") {
      markUnder18();
    }
  };

  const handleStart = () => {
    if (!canStart) return;
    acceptOnboarding();
    router.push("/cerita");
  };

  return (
    <div className="space-y-8">
      {/* Hero section */}
      <section className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/85 p-6 shadow-xl sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-sky-950/70 px-3 py-1 text-xs font-semibold text-sky-200">
          <span>Pendengar &amp; Penunjuk Jalan · Nonklinis</span>
        </div>

        <h1
          id="konten-utama"
          tabIndex={-1}
          className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl"
        >
          Tidak apa-apa kalau belum tahu mulai dari mana.
        </h1>

        <p className="mt-3 max-w-[65ch] text-base text-slate-200 sm:text-lg">
          Jembatan Curhat membantu mahasiswa menamai apa yang sedang dirasakan,
          merapikan cerita menjadi lembar ringkas siap bawa, lalu menunjukkan
          layanan dukungan profesional yang relevan — tanpa membuat akun.
        </p>

        {/* Three concise explanations per PRD F1 */}
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-sky-200/15 bg-slate-900/60 p-4">
            <h2 className="text-base font-bold text-sky-200">
              1. Apa yang kami lakukan
            </h2>
            <p className="mt-1.5 text-sm text-slate-200">
              Mengajakmu bercerita lewat 3–5 pertanyaan terpandu, menyarankan
              langkah mandiri ringan bila sesuai, atau merapikan ceritamu jadi
              PDF siap bawa ke konselor.
            </p>
          </div>

          <div className="rounded-2xl border border-sky-200/15 bg-slate-900/60 p-4">
            <h2 className="text-base font-bold text-amber-200">
              2. Apa yang tidak dilakukan
            </h2>
            <p className="mt-1.5 text-sm text-slate-200">
              Bukan terapis, bukan dokter, dan bukan pengganti teman. Aplikasi
              ini <strong>tidak mendiagnosis</strong> dan tidak menyarankan
              obat atau dosis apa pun.
            </p>
          </div>

          <div className="rounded-2xl border border-sky-200/15 bg-slate-900/60 p-4">
            <h2 className="text-base font-bold text-emerald-200">
              3. Bagaimana data diproses
            </h2>
            <p className="mt-1.5 text-sm text-slate-200">
              Berjalan dalam <strong>mode tamu</strong> di memori tab saja
              (hilang saat tab ditutup). Tidak ada nama, email, atau pelacak
              iklan yang dikumpulkan.
            </p>
          </div>
        </div>
      </section>

      {/* Consent & 18+ Verification Card */}
      <section
        aria-labelledby="persetujuan-heading"
        className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/90 p-6 sm:p-8"
      >
        <h2
          id="persetujuan-heading"
          className="text-xl font-bold text-slate-50"
        >
          Persetujuan &amp; Konfirmasi Usia
        </h2>

        <div className="mt-3 rounded-2xl border border-amber-300/25 bg-amber-950/25 p-4 text-sm text-slate-200">
          <p className="font-semibold text-amber-200">
            Keterbukaan Pemrosesan AI Pihak Ketiga:
          </p>
          <p className="mt-1 max-w-[65ch]">
            {apiTier === "paid"
              ? "Teks percakapan dikirim ke layanan AI pihak ketiga (Google Gemini API tingkat berbayar) semata untuk menghasilkan respons pendengar dan ringkasan. Sesuai ketentuan layanan berbayar Google, input tidak dipakai untuk melatih model AI, namun tetap ada pencatatan keamanan sementara dari penyedia. Jangan menuliskan nama lengkap, NIM, alamat, atau data pribadi sensitif."
              : "Teks percakapan dikirim ke layanan AI pihak ketiga (Google Gemini API) untuk menghasilkan respons pendengar dan ringkasan. Pada kuota gratis API, penyedia pihak ketiga dapat memproses data untuk peningkatan kualitas layanan sesuai syarat mereka. Oleh karena itu, jangan tuliskan nama asli, NIM, email, atau identitas pribadi di dalam chat."}
          </p>
          <p className="mt-2">
            Baca selengkapnya di{" "}
            <Link
              href="/tentang"
              className="text-sky-300 underline underline-offset-4 hover:text-sky-200"
            >
              Kebijakan Privasi &amp; Batasan
            </Link>
            . Kamu dapat mencabut persetujuan kapan saja melalui tombol{" "}
            <strong>&ldquo;Hapus semua data&rdquo;</strong>.
          </p>
        </div>

        {/* Age declaration (18+) */}
        <fieldset className="mt-5">
          <legend className="text-base font-semibold text-slate-100">
            Apakah kamu berusia 18 tahun ke atas?
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-3">
            <label
              htmlFor="age-adult"
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                ageChoice === "adult_18_plus"
                  ? "border-amber-400 bg-amber-400/15 text-amber-100"
                  : "border-slate-600 bg-slate-900/70 text-slate-200 hover:border-slate-400"
              }`}
            >
              <input
                id="age-adult"
                type="radio"
                name="age-verification"
                value="adult_18_plus"
                checked={ageChoice === "adult_18_plus"}
                onChange={() => handleAgeSelect("adult_18_plus")}
                className="h-4 w-4"
              />
              <span>Ya, saya berusia 18 tahun ke atas</span>
            </label>

            <label
              htmlFor="age-under18"
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                ageChoice === "under_18"
                  ? "border-rose-400 bg-rose-950/50 text-rose-100"
                  : "border-slate-600 bg-slate-900/70 text-slate-200 hover:border-slate-400"
              }`}
            >
              <input
                id="age-under18"
                type="radio"
                name="age-verification"
                value="under_18"
                checked={ageChoice === "under_18"}
                onChange={() => handleAgeSelect("under_18")}
                className="h-4 w-4"
              />
              <span>Belum, saya di bawah 18 tahun</span>
            </label>
          </div>
        </fieldset>

        {ageChoice === "under_18" && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 rounded-2xl border border-rose-300/40 bg-rose-950/35 p-4 text-sm text-slate-100"
          >
            <p className="font-semibold text-rose-200">
              Layanan chat AI saat ini khusus untuk usia 18 tahun ke atas.
            </p>
            <p className="mt-1">
              Kamu tetap dapat langsung mengakses bantuan manusia dan informasi
              layanan dukungan tanpa perlu memulai chat:
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setEmergencyDialogOpen(true)}
                className="inline-flex min-h-[44px] items-center rounded-xl bg-[#fb7185] px-4 py-2 font-bold text-[#07131f] hover:bg-[#fda4af]"
              >
                Info Layanan Bantuan
              </button>
              <Link
                href="/layanan"
                className="inline-flex min-h-[44px] items-center rounded-xl border border-sky-300/40 bg-slate-900/70 px-4 py-2 font-semibold text-sky-200 hover:bg-slate-800"
              >
                Lihat Peta Layanan
              </Link>
            </div>
          </div>
        )}

        {/* Explicit unchecked consent checkbox */}
        <div className="mt-5">
          <label
            htmlFor="consent-checkbox"
            className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-slate-700/80 bg-slate-900/60 p-3.5 hover:border-slate-500"
          >
            <input
              id="consent-checkbox"
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="jc-checkbox mt-1 h-5 w-5 shrink-0 rounded"
            />
            <span className="text-sm text-slate-200">
              Saya memahami bahwa percakapan ini dibantu oleh AI (bukan konselor
              atau dokter), tidak menghasilkan diagnosis, dan teks yang saya
              kirim diproses oleh layanan AI pihak ketiga dalam mode tamu.
            </span>
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={!canStart}
            onClick={handleStart}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#f59e0b] px-6 py-3 text-base font-bold text-[#07131f] shadow-md transition-colors hover:bg-[#fbbf24] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            Mulai Cerita
          </button>

          <Link
            href="/layanan"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-sky-300/35 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-sky-200 hover:bg-slate-800"
          >
            Langsung Lihat Peta Layanan
          </Link>
        </div>
      </section>
    </div>
  );
}
