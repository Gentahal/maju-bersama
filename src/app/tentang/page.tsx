import type { Metadata } from "next";
import { PrivacyResetCard } from "@/components/privacy/privacy-reset-card";
import crisisKeywords from "@/data/crisis-keywords.json";

export const metadata: Metadata = {
  title: "Tentang dan batasan",
  description:
    "Cara kerja, batasan nonklinis, aliran data, dan kendali privasi di Jembatan Curhat.",
};

const SECTIONS = [
  {
    title: "Yang dilakukan",
    color: "var(--mint)",
    body: "Mendengarkan lewat beberapa pertanyaan terpandu, menyarankan paling banyak tiga langkah mandiri dari pustaka terkurasi, merapikan ceritamu menjadi satu lembar PDF di perangkatmu, dan menampilkan daftar layanan yang netral.",
  },
  {
    title: "Yang tidak dilakukan",
    color: "var(--warm-peach)",
    body: "Tidak mendiagnosis, tidak memakai label klinis sebagai penilaian tentangmu, tidak menyarankan obat atau dosis, dan tidak menggantikan psikolog maupun layanan krisis.",
  },
];

export default function TentangPage() {
  return (
    <div className="stack-8 mx-auto w-full max-w-[960px]">
      <section>
        <div
          className="chip chip-ai mb-3 px-3.5 py-1.5 text-[0.8125rem] font-bold"
          style={{ boxShadow: "var(--shadow-xs)" }}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          <span>Transparansi AI &amp; Privasi Data</span>
        </div>

        <h1
          id="konten-utama"
          tabIndex={-1}
          className="t-h1 prose-measure font-bold tracking-tight"
        >
          Tentang Jembatan Curhat
        </h1>
        <p
          className="t-body-lg prose-measure mt-3"
          style={{ color: "var(--text-secondary)" }}
        >
          Alat bantu nonklinis untuk menamai perasaan, merapikan cerita sebelum
          bertemu konselor, dan menelusuri layanan yang netral.
        </p>
      </section>

      <section aria-labelledby="batas-heading" className="stack-4">
        <h2 id="batas-heading" className="t-h2">
          Batas yang perlu kamu tahu
        </h2>
        <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SECTIONS.map((section) => (
            <div key={section.title} className="card bg-[#FFFFFF]">
              <div className="mb-2 flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{
                    backgroundColor: section.color,
                    border: "1.5px solid var(--border-dark)",
                  }}
                  aria-hidden="true"
                />
                <dt className="t-label">{section.title}</dt>
              </div>
              <dd
                className="t-body prose-measure"
                style={{ color: "var(--text-secondary)" }}
              >
                {section.body}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="ai-heading" className="stack-4">
        <h2 id="ai-heading" className="t-h2">
          Bagian mana yang dibantu AI
        </h2>
        <dl className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="card">
            <dt className="t-label">1. Deteksi sinyal bahaya</dt>
            <dd
              className="t-body prose-measure mt-1.5 text-[0.9375rem]"
              style={{ color: "var(--text-secondary)" }}
            >
              Dijalankan dengan daftar kata kunci berversi (
              <code>{crisisKeywords.version}</code>) di perangkat dan di server,
              sebelum maupun sesudah balasan AI.
            </dd>
          </div>
          <div className="card">
            <dt className="t-label">2. Penentuan level dukungan</dt>
            <dd
              className="t-body prose-measure mt-1.5 text-[0.9375rem]"
              style={{ color: "var(--text-secondary)" }}
            >
              Level dasar ditentukan aturan eksplisit. AI hanya merangkum dan
              boleh menaikkan level, tidak pernah menurunkannya.
            </dd>
          </div>
          <div className="card">
            <dt className="t-label">3. Percakapan dan ringkasan cerita</dt>
            <dd
              className="t-body prose-measure mt-1.5 text-[0.9375rem]"
              style={{ color: "var(--text-secondary)" }}
            >
              Memakai runtime AI open-source (Hermes Agent) melalui endpoint
              server yang dikonfigurasi, dengan validasi skema ketat pada
              keluarannya.
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="data-heading" className="stack-4">
        <h2 id="data-heading" className="t-h2">
          Ke mana datamu pergi
        </h2>
        <ul
          role="list"
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
          style={{ listStyle: "none", padding: 0 }}
        >
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Tanpa Akun &amp; Database
            </strong>
            Tidak ada pendaftaran email, nama, atau pelacak iklan komersial.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Tanpa Log Percakapan
            </strong>
            Server tidak menyimpan atau menulis isi percakapanmu ke log.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Audio &amp; PDF Lokal di Browser
            </strong>
            Hanya teks yang diproses Hermes Agent untuk balasan/ringkasan.
            Rekaman audio pesan suara tetap di memori tab browser dan PDF dibuat
            100% di perangkatmu.
          </li>
        </ul>
      </section>

      <section aria-labelledby="usia-heading" className="card-editorial space-y-2">
        <h2 id="usia-heading" className="t-h3">
          Usia dan tinjauan klinis
        </h2>
        <p
          className="t-body prose-measure"
          style={{ color: "var(--text-secondary)" }}
        >
          Percakapan dibatasi untuk usia 18 tahun ke atas. Daftar kata kunci
          krisis:{" "}
          {crisisKeywords.reviewedBy
            ? `ditinjau oleh ${crisisKeywords.reviewedBy} (${crisisKeywords.reviewedAt}).`
            : "masih draf awal dan wajib ditinjau psikolog atau konselor kampus sebelum rilis."}
        </p>
      </section>

      <PrivacyResetCard />
    </div>
  );
}
