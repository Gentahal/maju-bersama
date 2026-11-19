import type { Metadata } from "next";
import { PrivacyResetCard } from "@/components/privacy/privacy-reset-card";
import crisisKeywords from "@/data/crisis-keywords.json";

export const metadata: Metadata = {
  title: "Tentang dan batasan",
  description:
    "Arsitektur Hybrid Dual-Mode, orkestrasi 4 agen AI, batasan nonklinis, inspirasi ekosistem, dan kendali privasi UU PDP di Jembatan Curhat.",
};

const SECTIONS = [
  {
    title: "Yang dilakukan",
    color: "var(--mint)",
    body: "Mendengarkan lewat percakapan terpandu, menyarankan maksimal tiga langkah mandiri dari pustaka terkurasi, merapikan ceritamu menjadi Lembar Cerita (PDF / WhatsApp / Antrean Konselor Kampus), serta menampilkan direktori layanan Bandung dan nasional yang netral.",
  },
  {
    title: "Yang tidak dilakukan",
    color: "var(--warm-peach)",
    body: "Tidak mendiagnosis gangguan klinis, tidak meresepkan obat atau dosis, tidak membuka forum publik antar-mahasiswa, dan tidak menggantikan psikolog maupun layanan krisis.",
  },
];

const FOUR_AGENTS = [
  {
    name: "Lapis 0 · Deterministic Safety Guard",
    role: "Pra-AI & Pasca-AI",
    desc: `Memeriksa setiap pesan dengan daftar kata kunci krisis berversi (${crisisKeywords.version}). Sinyal eksplisit langsung mengaktifkan layar darurat F6 tanpa menunggu LLM.`,
  },
  {
    name: "1. Check-in & Outreach Agent",
    role: "POST /api/agents/chat",
    desc: "Memandu 3–5 pertanyaan reflektif secara tenang dan mengelola jadwal check-in harian 60 detik serta pengingat kalender (.ics).",
  },
  {
    name: "2. Safety & Triage Agent",
    role: "POST /api/agents/evaluate",
    desc: "Mengevaluasi durasi dan skala gangguan (1–5) bersama aturan dasar. AI hanya diizinkan menaikkan tingkat dukungan, dilarang menurunkannya.",
  },
  {
    name: "3. Handover & Care Agent",
    role: "POST /api/agents/evaluate",
    desc: "Memilih maksimal 3 langkah mandiri terkurasi untuk kondisi Ringan, atau mengekstrak JSON Lembar Cerita tervalidasi Zod untuk rujukan profesional.",
  },
  {
    name: "4. Pattern & Insights Agent",
    role: "GET /api/admin/insights",
    desc: "Menyusun tren suasana hati mingguan bagi mahasiswa terhubung dan analitik agregat anonim bagi Admin Institusi tanpa membuka isi curhat individu.",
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
          <span>Hybrid Ecosystem v1.4 • Transparansi AI &amp; Privasi</span>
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
          Platform kesehatan mental mahasiswa berbasis{" "}
          <strong>Hybrid Dual-Mode</strong> (Mode Tamu Anonim &amp; Mode
          Terhubung Ekosistem Kampus) dengan orkestrasi 4 agen AI di bawah
          pengawasan manusia (<em>Human-in-the-Loop</em>).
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
          Orkestrasi 4 Agen AI &amp; Lapis Keselamatan (PRD Bagian 7)
        </h2>
        <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {FOUR_AGENTS.map((agent) => (
            <div key={agent.name} className="card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="t-label">{agent.name}</dt>
                <span className="font-mono text-xs text-[#5C564E]">
                  {agent.role}
                </span>
              </div>
              <dd
                className="t-body prose-measure mt-1.5 text-[0.9375rem]"
                style={{ color: "var(--text-secondary)" }}
              >
                {agent.desc}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="data-heading" className="stack-4">
        <h2 id="data-heading" className="t-h2">
          Privasi Berlapis &amp; Kepatuhan UU PDP (Dual-Mode)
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
              Mode Tamu (100% Stateless)
            </strong>
            Tanpa akun dan tanpa database. Percakapan, rekaman audio pesan
            suara, serta pembuatan PDF hidup hanya di memori tab browser dan
            hilang saat tab ditutup.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Mode Terhubung &amp; Pemisahan Peran (RBAC)
            </strong>
            Mahasiswa dapat menyamarkan nama saat mengirim Lembar Cerita ke
            Konselor. Admin Institusi hanya menerima statistik agregat anonim dan
            dilarang mengakses isi curhat individu.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Hak untuk Dihapus (Right to Erasure)
            </strong>
            Tombol &ldquo;Hapus semua data&rdquo; di bawah menghapus memori tab
            lokal sekaligus menghapus akun beserta seluruh riwayat Check-in dan
            Tiket Konseling secara berantai (<code>onDelete: Cascade</code>).
          </li>
        </ul>
      </section>

      <section
        aria-labelledby="inspirasi-heading"
        className="card-editorial space-y-2"
      >
        <h2 id="inspirasi-heading" className="t-h3">
          Lanskap, Inspirasi, &amp; Tinjauan Rubrik (PRD Bagian 2 &amp; 16)
        </h2>
        <p
          className="t-body prose-measure"
          style={{ color: "var(--text-secondary)" }}
        >
          Ekosistem kampus terhubung dan orkestrasi multi-agen pada Jembatan
          Curhat terinspirasi dari riset sistem kampus{" "}
          <strong>Aika (UGM-AICare)</strong>, yang kami padukan dengan tiga
          inovasi pembeda utama: <strong>Mode Tamu Tanpa Akun</strong> bagi
          mahasiswa yang belum siap teridentifikasi,{" "}
          <strong>Lembar Cerita PDF Portabel</strong> lintas fasilitas
          kesehatan, serta <strong>Peta Layanan Netral Bandung + Panduan Rujukan BPJS</strong>.
        </p>
        <p
          className="t-meta prose-measure pt-1"
          style={{ color: "var(--text-secondary)" }}
        >
          Percakapan dibatasi untuk usia 18 tahun ke atas. Status daftar kata
          kunci krisis (<code>{crisisKeywords.version}</code>):{" "}
          {crisisKeywords.reviewedBy
            ? `ditinjau oleh ${crisisKeywords.reviewedBy} (${crisisKeywords.reviewedAt}).`
            : "draf awal yang dapat diperbarui melalui Editor Berkas Kebijakan di Dasbor Admin bersama psikolog/konselor mitra."}
        </p>
      </section>

      <PrivacyResetCard />
    </div>
  );
}
