import type { Metadata } from "next";
import { PrivacyResetCard } from "@/components/privacy/privacy-reset-card";
import crisisKeywords from "@/data/crisis-keywords.json";

export const metadata: Metadata = {
  title: "Tentang, Batasan & Privasi",
  description:
    "Penjelasan transparan cara kerja, batasan nonklinis, aliran data AI, dan kontrol privasi di Jembatan Curhat.",
};

export default function TentangPage() {
  return (
    <div className="space-y-6">
      <section className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/90 p-6 sm:p-8">
        <span className="inline-block rounded-full border border-sky-300/35 bg-sky-950/70 px-3 py-1 text-xs font-semibold text-sky-200">
          Transparansi &amp; Tata Kelola Keselamatan
        </span>
        <h1
          id="konten-utama"
          tabIndex={-1}
          className="mt-3 text-3xl font-bold text-slate-50"
        >
          Tentang Jembatan Curhat &amp; Batasan Penggunaan
        </h1>
        <p className="mt-3 max-w-[65ch] text-base text-slate-200">
          Jembatan Curhat adalah aplikasi web nonklinis untuk membantu mahasiswa
          usia 18+ menamai perasaan, merapikan cerita sebelum bertemu konselor,
          dan menelusuri direktori layanan yang netral.
        </p>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/85 p-6">
          <h2 className="text-xl font-bold text-slate-50">
            Apa yang Dilakukan &amp; Tidak Dilakukan
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-200">
            <li>
              <strong>Dilakukan:</strong> mendengarkan dengan 3–5 pertanyaan
              terstruktur, menyarankan maksimal 3 langkah mandiri ringan dari
              pustaka terkurasi, merapikan Lembar Cerita menjadi PDF di sisi
              klien, dan menampilkan direktori layanan netral.
            </li>
            <li>
              <strong>Tidak dilakukan:</strong> memberikan diagnosis klinis,
              menyebut label gangguan sebagai penilaian terhadap pengguna,
              menyarankan obat/dosis, atau menggantikan psikolog dan layanan
              krisis.
            </li>
          </ul>
        </section>

        <section className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/85 p-6">
          <h2 className="text-xl font-bold text-slate-50">
            Bagian yang Dibantu AI vs Aturan Deterministik
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-200">
            <li>
              <strong>Deteksi krisis (deterministik):</strong> dijalankan di
              klien dan server menggunakan daftar kata kunci berversi (
              <code>{crisisKeywords.version}</code>) sebelum maupun sesudah
              respons AI.
            </li>
            <li>
              <strong>Klasifikasi dukungan (aturan + AI):</strong> level dasar
              ditentukan aturan eksplisit (skala gangguan &amp; durasi). AI hanya
              merangkum dan boleh menaikkan level, tidak pernah menurunkan.
            </li>
            <li>
              <strong>Percakapan &amp; ekstraksi cerita (AI):</strong> memakai
              Google Gemini seri Flash via API Route server dengan validasi
              ketat skema Zod.
            </li>
          </ul>
        </section>

        <section className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/85 p-6">
          <h2 className="text-xl font-bold text-slate-50">
            Ke Mana Data Pergi
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-200">
            <li>
              <strong>Tanpa akun &amp; tanpa database:</strong> tidak ada data
              login, email, nama, atau pelacak iklan.
            </li>
            <li>
              <strong>Log server:</strong> API route tidak menulis log isi
              percakapan pengguna.
            </li>
            <li>
              <strong>Pemrosesan pihak ketiga:</strong> teks percakapan dikirim
              ke Google Gemini API semata untuk memproses balasan dan ringkasan.
              Pembuatan PDF berlangsung 100% di browser pengguna tanpa unggah ke
              server.
            </li>
          </ul>
        </section>

        <section className="glass-card rounded-3xl border border-sky-200/20 bg-[#0d1e30]/85 p-6">
          <h2 className="text-xl font-bold text-slate-50">
            Tinjauan Psikolog &amp; Batasan Usia
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-200">
            <li>
              <strong>Usia 18+:</strong> selaras dengan perlindungan data
              kesehatan menurut UU PDP, fitur chat dibatasi untuk mahasiswa/usia
              18 tahun ke atas.
            </li>
            <li>
              <strong>Status tinjauan daftar krisis:</strong>{" "}
              {crisisKeywords.reviewedBy
                ? `Ditinjau oleh ${crisisKeywords.reviewedBy} (${crisisKeywords.reviewedAt})`
                : "Draf awal — wajib ditinjau psikolog/konselor kampus sebelum rilis publik."}
            </li>
          </ul>
        </section>
      </div>

      <PrivacyResetCard />
    </div>
  );
}
