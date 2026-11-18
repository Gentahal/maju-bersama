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
    body: "Mendengarkan lewat beberapa pertanyaan terpandu, menyarankan paling banyak tiga langkah mandiri dari pustaka terkurasi, merapikan ceritamu menjadi satu lembar PDF di perangkatmu, dan menampilkan daftar layanan yang netral.",
  },
  {
    title: "Yang tidak dilakukan",
    body: "Tidak mendiagnosis, tidak memakai label klinis sebagai penilaian tentangmu, tidak menyarankan obat atau dosis, dan tidak menggantikan psikolog maupun layanan krisis.",
  },
];

export default function TentangPage() {
  return (
    <div className="stack-8 mx-auto w-full max-w-[720px]">
      <section>
        <h1 id="konten-utama" tabIndex={-1} className="t-h1 prose-measure">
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
        <dl className="stack-4">
          {SECTIONS.map((section) => (
            <div key={section.title} className="glass card">
              <dt className="t-label">{section.title}</dt>
              <dd
                className="t-body prose-measure mt-1"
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
        <dl className="stack-4">
          <div className="glass card">
            <dt className="t-label">Deteksi sinyal bahaya</dt>
            <dd
              className="t-body mt-1 prose-measure"
              style={{ color: "var(--text-secondary)" }}
            >
              Dijalankan dengan daftar kata kunci berversi (
              <code>{crisisKeywords.version}</code>) di perangkat dan di server,
              sebelum maupun sesudah balasan AI.
            </dd>
          </div>
          <div className="glass card">
            <dt className="t-label">Penentuan level dukungan</dt>
            <dd
              className="t-body mt-1 prose-measure"
              style={{ color: "var(--text-secondary)" }}
            >
              Level dasar ditentukan aturan eksplisit. AI hanya merangkum dan
              boleh menaikkan level, tidak pernah menurunkannya.
            </dd>
          </div>
          <div className="glass card">
            <dt className="t-label">Percakapan dan ringkasan cerita</dt>
            <dd
              className="t-body mt-1 prose-measure"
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
          className="stack-4"
          style={{ listStyle: "none", padding: 0 }}
        >
          <li className="glass card t-body" style={{ color: "var(--text-secondary)" }}>
            Tanpa akun dan tanpa database. Tidak ada email, nama, atau pelacak
            iklan.
          </li>
          <li className="glass card t-body" style={{ color: "var(--text-secondary)" }}>
            Server tidak menulis isi percakapan ke log.
          </li>
          <li className="glass card t-body" style={{ color: "var(--text-secondary)" }}>
            Teks percakapan (termasuk transkrip pesan suara yang kamu tinjau)
            dikirim ke endpoint Hermes Agent yang dikonfigurasi di server hanya
            untuk membuat balasan dan ringkasan. Rekaman audio pesan suara tetap
            berada di memori tab browser dan tidak diunggah ke server, serta PDF
            dibuat sepenuhnya di browser.
          </li>
        </ul>
      </section>

      <section aria-labelledby="usia-heading" className="stack-4">
        <h2 id="usia-heading" className="t-h2">
          Usia dan tinjauan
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
