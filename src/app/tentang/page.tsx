import type { Metadata } from "next";
import { PrivacyResetCard } from "@/components/privacy/privacy-reset-card";
import {
  LIRA_EMOTION_META,
  LiraMascot,
  type LiraEmotionState,
} from "@/components/mascot/lira-mascot";

const LIRA_SHOWCASE_STATES: LiraEmotionState[] = [
  "welcome",
  "listening",
  "grounded",
  "reflect",
  "hopeful",
  "serious",
];

export const metadata: Metadata = {
  title: "Tentang & Privasi",
  description:
    "Cara kerja LIRA (A Little Light Along the Way), batasan nonklinis, dan kendali privasi datamu.",
};

const SECTIONS = [
  {
    title: "Yang dilakukan",
    color: "var(--mint)",
    body: "Menemani bercerita, memberikan langkah relaksasi singkat, merapikan cerita menjadi Lembar Cerita (PDF / WhatsApp / Psikolog & Konselor Profesional), dan menampilkan direktori layanan bantuan.",
  },
  {
    title: "Yang tidak dilakukan",
    color: "var(--warm-peach)",
    body: "Tidak mendiagnosis gangguan klinis, tidak meresepkan obat, dan tidak menggantikan psikolog, konselor, atau layanan darurat.",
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
          <span>Tentang &amp; Privasi</span>
        </div>

        <h1
          id="konten-utama"
          tabIndex={-1}
          className="t-h1 prose-measure font-bold tracking-tight"
        >
          Tentang LIRA (A Little Light Along the Way)
        </h1>
        <p
          className="t-body-lg prose-measure mt-2"
          style={{ color: "var(--text-secondary)" }}
        >
          Ruang tenang bagi siapa saja (18+) untuk merapikan perasaan sebelum
          berbicara dengan konselor atau psikolog profesional.
        </p>
      </section>

      {/* Filosofi & Galeri Maskot Lira */}
      <section
        aria-labelledby="lira-philosophy-heading"
        className="card-elevated space-y-4"
      >
        <div>
          <h2 id="lira-philosophy-heading" className="t-h2 font-bold">
            Kenalan dengan Lira
          </h2>
          <p
            className="t-body prose-measure mt-1"
            style={{ color: "var(--text-secondary)" }}
          >
            Lira adalah cahaya kecil yang menemanimu melihat langkah berikutnya.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {LIRA_SHOWCASE_STATES.map((st) => {
            const meta = LIRA_EMOTION_META[st];
            return (
              <div
                key={st}
                className="flex flex-col items-center rounded-2xl border border-[#2D2A26] bg-[#FAF8F3] p-3 text-center"
                style={{ boxShadow: "var(--shadow-xs)" }}
              >
                <LiraMascot state={st} size={68} />
                <span className="mt-2 text-xs font-bold text-[#2D2A26]">
                  {meta.labelId}
                </span>
                <span className="mt-0.5 text-[0.7rem] leading-tight text-[#5C564E]">
                  {meta.description}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="batas-heading" className="stack-4">
        <h2 id="batas-heading" className="t-h2">
          Peran &amp; Batasan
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

      <section aria-labelledby="data-heading" className="stack-4">
        <h2 id="data-heading" className="t-h2">
          Privasi Datamu
        </h2>
        <ul
          role="list"
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
          style={{ listStyle: "none", padding: 0 }}
        >
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">Mode Tamu</strong>
            Tanpa akun. Riwayat percakapan hanya disimpan di memori tab
            browsermu dan hilang saat tab ditutup. PDF Lembar Cerita dibuat
            langsung di browsermu. Jika kamu memilih mengirim cerita ke psikolog
            atau konselor, LIRA membuatkan akun anonim pribadi untukmu.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Diproses Layanan Pihak Ketiga
            </strong>
            Agar Lira bisa membalas, teks pesanmu dikirim ke layanan AI pihak
            ketiga. Transkrip pesan suara memakai fitur pengenalan suara
            browser, yang pada sebagian browser (misalnya Chrome) diproses di
            server penyedia browser. Suara Lira dibuat oleh layanan
            text-to-speech dari teks balasan Lira. LIRA tidak menyimpan isi
            percakapan Mode Tamu di servernya.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Akun Terhubung
            </strong>
            Bisa memakai nama samaran saat mengirim cerita ke psikolog atau
            konselor profesional. Admin layanan tidak dapat membaca isi cerita
            pribadimu.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Hapus Kapan Saja
            </strong>
            Kamu memegang kendali penuh untuk menghapus seluruh riwayat sesi dan
            data akunmu kapan pun.
          </li>
        </ul>
      </section>

      <PrivacyResetCard />
    </div>
  );
}
