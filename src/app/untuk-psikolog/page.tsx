import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Untuk psikolog",
  description:
    "Bergabung sebagai mitra psikolog atau konselor di LIRA. Gratis, tanpa komisi, dengan verifikasi izin praktik.",
};

const BENEFITS = [
  {
    title: "Cerita sudah terangkum",
    body: "Pengguna datang dengan Lembar Cerita yang rapi dan sudah disetujui mereka, jadi sesi pertama langsung ke inti.",
  },
  {
    title: "Pengguna yang sudah siap",
    body: "Pengguna yang meneruskan cerita sudah memilih sendiri untuk berkonsultasi, dengan mode daring atau tatap muka sesuai pilihanmu.",
  },
  {
    title: "Gratis dan tidak eksklusif",
    body: "Tidak ada biaya bergabung dan tidak ada komisi. Kamu tetap memegang tarif dan jadwalmu sendiri.",
  },
];

const REQUIREMENTS = [
  "Psikolog klinis, psikolog, atau konselor profesional yang praktik di Indonesia.",
  "Surat Tanda Registrasi (STR) aktif. Psikolog klinis: STRPK.",
  "Izin praktik yang masih berlaku (SIPP/SIPPK) beserta masa berlakunya.",
  "Bersedia menjaga kerahasiaan cerita pengguna dan mengikuti kode etik profesi.",
];

const STEPS = [
  { title: "Buat akun mitra", body: "Isi data akun dan profil profesionalmu: nomor STR, SIPP, kota, mode layanan, dan bidang keahlian." },
  { title: "Kami verifikasi", body: "Tim LIRA mencocokkan nomor STR dan izin praktikmu dengan sumber resmi serta identitasmu." },
  { title: "Kabar dari kami", body: "Kamu melihat statusnya langsung di dasbor: disetujui, perlu revisi, atau belum bisa disetujui beserta alasannya." },
  { title: "Mulai menerima cerita", body: "Setelah disetujui, dasbor psikolog terbuka dan kamu bisa menangani antrean tiket." },
];

const FAQ = [
  {
    q: "Berapa lama verifikasinya?",
    a: "Admin meninjau lamaran satu per satu. Statusnya bisa kamu pantau di dasbor kapan saja. Bila ada data yang kurang jelas, kamu diminta memperbaiki, bukan langsung ditolak.",
  },
  {
    q: "Apakah ada biaya atau komisi?",
    a: "Tidak. Bergabung gratis dan LIRA tidak mengambil bagian dari tarif konsultasimu.",
  },
  {
    q: "Apakah profilku langsung tampil ke pengguna?",
    a: "Tidak. Profil hanya tampil setelah lamaranmu disetujui dan kamu menyetujui profilmu ditampilkan.",
  },
  {
    q: "Bagaimana data izin praktikku diperlakukan?",
    a: "Nomor STR dan SIPP hanya dipakai untuk verifikasi dan dilihat admin LIRA. Kami juga meminta kamu memperbarui data bila izin praktikmu berakhir, dan akun akan dikunci sampai diperbarui.",
  },
  {
    q: "Sudah punya akun mitra?",
    a: "Masuk lewat halaman Masuk yang sama dengan pengguna. Kamu diarahkan otomatis ke dasbor psikolog.",
  },
];

export default function UntukPsikologPage() {
  return (
    <div className="mx-auto flex w-full max-w-[920px] flex-col gap-10">
      <section className="space-y-4">
        <span className="chip chip-success px-3 py-1 text-[0.75rem] font-bold">Mitra psikolog &amp; konselor</span>
        <h1 id="konten-utama" tabIndex={-1} className="t-h1 font-bold">
          Dampingi orang yang baru berani bercerita
        </h1>
        <p className="t-body max-w-[60ch]" style={{ color: "var(--text-secondary)" }}>
          LIRA membantu orang merapikan ceritanya sebelum bertemu psikolog. Gabung sebagai mitra
          untuk menerima cerita yang sudah terangkum dan disetujui penggunanya.
        </p>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link href="/untuk-psikolog/daftar" className="btn btn-primary w-full sm:w-auto">
            Ajukan diri sebagai mitra
          </Link>
          <Link href="/masuk?next=%2Fcounselor" className="btn btn-secondary w-full sm:w-auto">
            Sudah mitra? Masuk
          </Link>
        </div>
      </section>

      <section aria-labelledby="manfaat-heading" className="space-y-4">
        <h2 id="manfaat-heading" className="t-h2 font-bold">
          Kenapa bergabung
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3" style={{ listStyle: "none", padding: 0 }}>
          {BENEFITS.map((b) => (
            <li key={b.title} className="card space-y-1.5 bg-[#FFFFFF]">
              <h3 className="text-base font-bold">{b.title}</h3>
              <p className="t-meta" style={{ color: "var(--text-secondary)" }}>
                {b.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section id="syarat" aria-labelledby="syarat-heading" className="card-elevated scroll-mt-24 space-y-3">
        <h2 id="syarat-heading" className="t-h2 font-bold">
          Syarat bergabung
        </h2>
        <ul className="space-y-2 text-[0.9375rem]">
          {REQUIREMENTS.map((r) => (
            <li key={r} className="flex gap-2.5">
              <span aria-hidden="true">✓</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
        <p className="t-meta">
          Istilah izin praktik bisa berbeda antar profesi (SIPP, SIPPK). Isi nomor sesuai dokumen
          yang kamu miliki.
        </p>
      </section>

      <section id="alur" aria-labelledby="alur-heading" className="scroll-mt-24 space-y-4">
        <h2 id="alur-heading" className="t-h2 font-bold">
          Alurnya
        </h2>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2" style={{ listStyle: "none", padding: 0 }}>
          {STEPS.map((s, i) => (
            <li key={s.title} className="card flex gap-3 bg-[#FFFFFF]">
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                style={{ backgroundColor: "var(--mustard)", border: "1.5px solid var(--border-dark)" }}
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-base font-bold">{s.title}</h3>
                <p className="t-meta" style={{ color: "var(--text-secondary)" }}>
                  {s.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq-heading" className="space-y-3">
        <h2 id="faq-heading" className="t-h2 font-bold">
          Pertanyaan umum
        </h2>
        <div className="space-y-2.5">
          {FAQ.map((f) => (
            <details key={f.q} className="card group bg-[#FFFFFF]">
              <summary className="cursor-pointer text-[0.9375rem] font-bold">{f.q}</summary>
              <p className="t-meta mt-2" style={{ color: "var(--text-secondary)" }}>
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className="card-elevated flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Siap bergabung?</h2>
          <p className="t-meta">Mengisi lamaran sekitar 5 menit. Siapkan nomor STR dan SIPP-mu.</p>
        </div>
        <Link href="/untuk-psikolog/daftar" className="btn btn-primary w-full sm:w-auto">
          Ajukan diri sebagai mitra
        </Link>
      </section>
    </div>
  );
}
