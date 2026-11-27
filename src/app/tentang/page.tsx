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
  title: "Tentang & privasi",
  description:
    "Apa yang dilakukan Lira dan bagaimana datamu dijaga.",
};

const SECTIONS = [
  {
    title: "Yang dilakukan",
    color: "var(--mint)",
    body: "Mendengarkan ceritamu, merangkumnya, memberi langkah kecil yang bisa dicoba, dan membantumu terhubung ke psikolog atau layanan bantuan.",
  },
  {
    title: "Yang tidak dilakukan",
    color: "var(--warm-peach)",
    body: "Tidak memberi diagnosis atau obat, dan tidak menggantikan psikolog maupun layanan darurat.",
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
          <span>Tentang</span>
        </div>

        <h1
          id="konten-utama"
          tabIndex={-1}
          className="t-h1 prose-measure font-bold tracking-tight"
        >
          Tentang LIRA
        </h1>
        <p
          className="t-body-lg prose-measure mt-2"
          style={{ color: "var(--text-secondary)" }}
        >
          Tempat bercerita sebelum bicara dengan psikolog.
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
          Yang dilakukan Lira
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
          Privasi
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
            <strong className="mb-1 block text-[#2D2A26]">Akun</strong>
            Cukup nama panggilan (boleh samaran), email, dan kata sandi, atau
            masuk dengan Google. Riwayat ceritamu disimpan di akun dalam bentuk
            terenkripsi agar bisa kamu buka lagi. Selain itu tersimpan check-in
            dan cerita yang kamu kirim ke psikolog.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Layanan pihak ketiga
            </strong>
            Pesanmu dikirim ke layanan AI agar Lira bisa membalas. Pesan suara
            diubah jadi teks oleh browser (di Chrome, lewat server Google).
            Riwayat di akunmu hanya bisa dibaca olehmu dan bisa kamu hapus
            kapan saja.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Dengan akun
            </strong>
            Kamu bisa memakai nama samaran. Admin tidak bisa membaca ceritamu.
          </li>
          <li
            className="card bg-[#FFFFFF] t-body text-[0.9375rem]"
            style={{ color: "var(--text-secondary)" }}
          >
            <strong className="mb-1 block text-[#2D2A26]">
              Hapus kapan saja
            </strong>
            Hapus satu percakapan lewat Riwayat, atau hapus seluruh akunmu kapan saja.
          </li>
        </ul>
      </section>

      <PrivacyResetCard />
    </div>
  );
}
