"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSessionStore } from "@/store/session-store";

/**
 * DESIGN 8 (sketsa beranda) & 9.5 — satu judul display, satu kartu kaca
 * berisi tiga penjelasan, dua kotak centang yang tidak tercentang bawaan,
 * dan tepat satu tombol amber.
 */
export function ConsentGate({
  providerLabel,
  isLocalAi,
}: {
  providerLabel: string;
  isLocalAi: boolean;
}) {
  const router = useRouter();
  const hasConsented = useSessionStore((s) => s.hasConsented);
  const ageStatus = useSessionStore((s) => s.ageStatus);
  const acceptOnboarding = useSessionStore((s) => s.acceptOnboarding);
  const markUnder18 = useSessionStore((s) => s.markUnder18);
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);

  const [ageConfirmed, setAgeConfirmed] = useState(hasConsented);
  const [dataConfirmed, setDataConfirmed] = useState(hasConsented);
  const [showUnder18, setShowUnder18] = useState(ageStatus === "under_18");

  const canStart = ageConfirmed && dataConfirmed;

  const handleStart = () => {
    if (!canStart) return;
    acceptOnboarding();
    router.push("/cerita");
  };

  const handleToggleUnder18 = () => {
    setShowUnder18((prev) => {
      const next = !prev;
      if (next) {
        markUnder18();
        setAgeConfirmed(false);
      }
      return next;
    });
  };

  return (
    <div className="stack-8 mx-auto max-w-[720px]">
      <section>
        <h1 id="konten-utama" tabIndex={-1} className="t-display prose-measure">
          Tidak apa-apa kalau belum tahu mulai dari mana.
        </h1>
        <p
          className="t-body-lg prose-measure mt-4"
          style={{ color: "var(--text-secondary)" }}
        >
          Ceritakan pelan-pelan. Jembatan Curhat membantu merapikan ceritamu dan
          menunjukkan bantuan yang cocok.
        </p>
      </section>

      <section aria-label="Sebelum mulai" className="glass panel">
        <dl className="space-y-5">
          <div>
            <dt className="t-label">Yang dilakukan</dt>
            <dd
              className="t-body prose-measure mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Mendengarkan lewat beberapa pertanyaan terpandu, menyarankan
              langkah kecil bila sesuai, dan merapikan ceritamu menjadi satu
              lembar PDF yang bisa kamu bawa ke konselor.
            </dd>
          </div>

          <div style={{ borderTop: "1px solid var(--line)", paddingTop: "1.25rem" }}>
            <dt className="t-label">Yang tidak dilakukan</dt>
            <dd
              className="t-body prose-measure mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Tidak mendiagnosis, tidak menilai keparahan dengan skor, dan tidak
              menyarankan obat. Ini bukan terapis dan bukan pengganti teman.
            </dd>
          </div>

          <div style={{ borderTop: "1px solid var(--line)", paddingTop: "1.25rem" }}>
            <dt className="t-label">Ke mana datamu pergi</dt>
            <dd
              className="t-body prose-measure mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Tanpa akun dan tanpa database. Percakapan dan rekaman suara hanya
              hidup di memori tab ini dan hilang saat tab ditutup.{" "}
              {isLocalAi
                ? `Hanya teks (termasuk transkrip pesan suara) yang diproses melalui ${providerLabel} di perangkat atau server aplikasi ini; audio rekaman tidak diunggah ke server.`
                : `Hanya teks (termasuk transkrip pesan suara) yang diproses melalui ${providerLabel} pada endpoint server yang dikonfigurasi; audio rekaman tidak diunggah ke server.`}{" "}
              Jangan tulis atau sebutkan nama asli, NIM, atau alamat.
            </dd>
          </div>
        </dl>

        <Link href="/tentang" className="btn-text mt-4 inline-flex">
          Baca batasan dan privasi
        </Link>
      </section>

      <section aria-labelledby="persetujuan-heading">
        <h2 id="persetujuan-heading" className="t-h3 mb-3">
          Sebelum mulai
        </h2>

        <label className="check-row" htmlFor="cek-usia">
          <input
            id="cek-usia"
            type="checkbox"
            className="check-box"
            checked={ageConfirmed}
            onChange={(e) => setAgeConfirmed(e.target.checked)}
          />
          <span className="t-body">Saya berusia 18 tahun atau lebih.</span>
        </label>

        <label className="check-row" htmlFor="cek-data">
          <input
            id="cek-data"
            type="checkbox"
            className="check-box"
            checked={dataConfirmed}
            onChange={(e) => setDataConfirmed(e.target.checked)}
          />
          <span className="t-body">
            Saya paham ini AI, bukan konselor, dan teks saya diproses melalui{" "}
            {providerLabel} sesuai keterangan di atas.
          </span>
        </label>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={handleStart}
            aria-disabled={!canStart}
            aria-describedby={!canStart ? "persetujuan-syarat" : undefined}
            className="btn btn-primary"
          >
            Mulai cerita
          </button>
          <Link href="/layanan" className="btn btn-secondary">
            Lihat layanan dulu
          </Link>
        </div>

        {!canStart && (
          <p id="persetujuan-syarat" className="t-meta mt-2">
            Centang kedua pernyataan di atas untuk mulai bercerita.
          </p>
        )}

        <button
          type="button"
          onClick={handleToggleUnder18}
          aria-expanded={showUnder18}
          className="btn-text mt-4 inline-flex text-[0.9375rem]"
          style={{ color: "var(--text-muted)", textDecoration: "none" }}
        >
          Saya belum 18 tahun
        </button>

        {showUnder18 && (
          <div
            role="status"
            className="status-note mt-3"
            style={{ borderColor: "rgba(255,154,139,0.45)" }}
          >
            <p className="t-body">
              Percakapan dengan AI ini untuk usia 18 tahun ke atas. Kamu tetap
              bisa langsung menghubungi bantuan manusia.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                className="btn btn-help"
              >
                Bantuan sekarang
              </button>
              <Link href="/layanan" className="btn btn-secondary btn-sm">
                Lihat layanan
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
