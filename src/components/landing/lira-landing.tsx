"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LiraMascot,
  type LiraEmotionState,
} from "@/components/mascot/lira-mascot";
import { ConsentGate } from "@/components/onboarding/consent-gate";
import { useLiraVoice } from "@/lib/audio/lira-voice";
import { useSessionStore } from "@/store/session-store";

interface SummarySectionPreview {
  id: string;
  title: string;
  body: string;
  enabled: boolean;
}

const INITIAL_SUMMARY_SECTIONS: SummarySectionPreview[] = [
  {
    id: "rasa",
    title: "Yang kamu rasakan",
    body: "Capek berkepanjangan dan sulit fokus, tanpa tahu penyebabnya.",
    enabled: true,
  },
  {
    id: "terjadi",
    title: "Yang sedang terjadi",
    body: "Beberapa minggu terakhir tidur kurang teratur dan tugas menumpuk.",
    enabled: true,
  },
  {
    id: "privasi",
    title: "Hal yang tidak ingin dibagikan",
    body: "Bagian ini dinonaktifkan dan tidak ikut tersimpan.",
    enabled: false,
  },
];

const EXPRESSION_WALL_ITEMS: ReadonlyArray<{
  state: LiraEmotionState;
  title: string;
  subtitle: string;
  serious?: boolean;
}> = [
  { state: "welcome", title: "Menyambut", subtitle: "Onboarding" },
  { state: "listening", title: "Mendengarkan", subtitle: "Saat kamu bercerita" },
  { state: "thinking", title: "Merapikan", subtitle: "Saat menyusun ringkasan" },
  { state: "hopeful", title: "Menunjukkan arah", subtitle: "Langkah berikutnya" },
  { state: "supported", title: "Menemani", subtitle: "Saat kamu butuh ditemani" },
  {
    state: "serious",
    title: "Serius dan tenang",
    subtitle: "Konteks serius & bantuan segera",
    serious: true,
  },
];

function SparkIcon({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 34 34"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M17 0C19.4 12 19.4 12 34 17 19.4 22 19.4 22 17 34 14.6 22 14.6 22 0 17 14.6 12 14.6 12 17 0Z"
        fill="#F9D05F"
        stroke="#2D2A26"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LiraLanding({
  providerLabel,
  isLocalAi,
}: {
  providerLabel: string;
  isLocalAi: boolean;
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const idPrefix = useId();
  const hasConsented = useSessionStore((s) => s.hasConsented);
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);
  const liraVoice = useLiraVoice();

  const [summarySections, setSummarySections] = useState<
    SummarySectionPreview[]
  >(INITIAL_SUMMARY_SECTIONS);
  const [summaryNotice, setSummaryNotice] = useState<string | null>(null);
  const [breathPaused, setBreathPaused] = useState(false);

  // Parallax 3D mengikuti kursor pada layar lebar (hanya saat prefers-reduced-motion tidak aktif)
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(min-width: 961px)").matches) return;

    const cleanups: Array<() => void> = [];
    const tiltContainers = root.querySelectorAll<HTMLElement>("[data-tilt]");

    tiltContainers.forEach((el) => {
      const max = Number.parseFloat(el.dataset.tilt ?? "6") || 6;
      const target =
        el.querySelector<HTMLElement>(".lira-lp-scene") ??
        el.querySelector<HTMLElement>(".lira-lp-know-grid") ??
        el;
      const base =
        Number.parseFloat(getComputedStyle(target).getPropertyValue("--ry")) ||
        0;

      const onMove = (event: MouseEvent) => {
        const rect = el.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        target.style.setProperty("--ry", `${base + x * max * 2}deg`);
        target.style.setProperty("--rx", `${-y * max * 1.6}deg`);
      };

      const onLeave = () => {
        target.style.removeProperty("--ry");
        target.style.removeProperty("--rx");
      };

      el.addEventListener("mousemove", onMove);
      el.addEventListener("mouseleave", onLeave);
      cleanups.push(() => {
        el.removeEventListener("mousemove", onMove);
        el.removeEventListener("mouseleave", onLeave);
      });
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  const scrollToStart = () => {
    if (hasConsented) {
      router.push("/cerita");
      return;
    }
    const target = document.getElementById("mulai-sesi");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleSummarySection = (id: string) => {
    setSummarySections((prev) =>
      prev.map((sec) =>
        sec.id === id ? { ...sec, enabled: !sec.enabled } : sec,
      ),
    );
    setSummaryNotice(null);
  };

  return (
    <div ref={rootRef} className="lira-lp">
      {/* ===================== HERO ===================== */}
      <section className="lira-lp-hero" id="top">
        <div className="lira-lp-hero-grid">
          <div className="min-w-0">
            <span className="lira-lp-chip lira-lp-chip--mustard">
              A Little Light Along the Way.
            </span>

            <h1 id="konten-utama" tabIndex={-1} className="lira-lp-h1">
              Kamu tidak harus <em>memahami</em> semuanya sekaligus.
            </h1>

            <p className="lira-lp-lead">
              LIRA menemanimu memahami perasaan, merapikan cerita, dan menemukan
              langkah berikutnya — dengan tempo yang kamu pilih sendiri.
            </p>

            <div className="lira-lp-ctas">
              <button
                type="button"
                onClick={scrollToStart}
                className="btn btn-primary min-h-[54px] rounded-2xl px-7 text-[1.0625rem]"
              >
                {hasConsented
                  ? "Lanjutkan bercerita"
                  : "Mulai dari yang paling mudah"}
              </button>
              <a
                href="#cara-kerja"
                className="btn btn-secondary min-h-[54px] rounded-2xl px-7 text-[1.0625rem]"
              >
                Lihat cara kerja
              </a>
            </div>

            <p className="lira-lp-disclose">
              <span className="lira-lp-disclose-dot" aria-hidden="true" />
              <span>
                Ini AI pendengar, bukan konselor profesional. Kalau kamu butuh
                bantuan segera,{" "}
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="font-bold underline underline-offset-4"
                  style={{ color: "var(--text-primary)" }}
                >
                  tombol bantuan darurat
                </button>{" "}
                selalu ada di atas.
              </span>
            </p>
          </div>

          {/* 3D Interactive Hero Stage */}
          <div className="lira-lp-stage-wrap">
            <div className="lira-lp-stage" data-tilt="8">
              <div className="lira-lp-scene">
                <div className="lira-lp-disc" aria-hidden="true" />

                <div
                  className="lira-lp-chat lira-lp-card"
                  aria-label="Contoh percakapan bersama Lira"
                >
                  <div className="lira-lp-chat-head">
                    <span className="lira-lp-dot" aria-hidden="true" />
                    <span>Ruang ceritamu</span>
                  </div>
                  <div className="lira-lp-bub">
                    Hai, kamu bisa mulai dari hal yang paling mudah diceritakan.
                  </div>
                  <div className="lira-lp-bub lira-lp-bub--me">
                    Akhir-akhir ini aku capek, tapi nggak tahu kenapa.
                  </div>
                  <div className="lira-lp-bub">
                    Tidak apa-apa kalau belum tahu harus mulai dari mana.
                  </div>
                  <div className="lira-lp-fake-input" aria-hidden="true">
                    Tulis pelan-pelan di sini…
                  </div>
                </div>

                <div className="lira-lp-sum lira-lp-card">
                  <small>RINGKASAN CERITAMU</small>
                  <h2>Capek berkepanjangan, belum tahu penyebabnya.</h2>
                  <div className="lira-lp-tags">
                    <span className="lira-lp-chip lira-lp-chip--mint lira-lp-chip--sm">
                      Bisa diubah
                    </span>
                    <span className="lira-lp-chip lira-lp-chip--mustard lira-lp-chip--sm">
                      Milikmu
                    </span>
                  </div>
                </div>

                <div className="lira-lp-hero-mascot">
                  <div className="lira-lp-bob">
                    <LiraMascot
                      state="welcome"
                      size={240}
                      isSpeaking={liraVoice.isSpeaking}
                      speakingLevel={liraVoice.speakingLevel}
                      onClick={() => {
                        if (liraVoice.isSpeaking) {
                          liraVoice.stop();
                        } else {
                          liraVoice.speak(
                            "Halo, aku Lira! Kamu tidak harus memahami semuanya sekaligus. Yuk cerita pelan-pelan bareng aku.",
                            "welcome",
                          );
                        }
                      }}
                      alt="Lira menyambut hangat — klik untuk mendengar suara Lira"
                    />
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="lira-lp-chip lira-lp-chip--mint lira-lp-fl lira-lp-fl1"
                >
                  1 · Memahami perasaan
                </span>
                <span
                  aria-hidden="true"
                  className="lira-lp-chip lira-lp-chip--mustard lira-lp-fl lira-lp-fl2"
                >
                  2 · Menyusun cerita
                </span>
                <span
                  aria-hidden="true"
                  className="lira-lp-chip lira-lp-fl lira-lp-fl3"
                >
                  3 · Menemukan arah
                </span>

                <SparkIcon className="lira-lp-spark lira-lp-spark-a" />
                <SparkIcon className="lira-lp-spark lira-lp-spark-b" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== PRINSIP ===================== */}
      <section className="lira-lp-principles">
        <div className="lira-lp-pr-grid">
          <div className="lira-lp-pr">
            <span
              className="lira-lp-pr-dot"
              style={{ backgroundColor: "var(--warm-peach)" }}
              aria-hidden="true"
            />
            <div>
              <strong>Aman sebelum indah</strong>
              <span>Bantuan segera selalu 1 ketuk dari layar mana pun.</span>
            </div>
          </div>
          <div className="lira-lp-pr">
            <span
              className="lira-lp-pr-dot"
              style={{ backgroundColor: "var(--mustard)" }}
              aria-hidden="true"
            />
            <div>
              <strong>Satu langkah berikutnya</strong>
              <span>Tiap layar punya satu aksi utama yang jelas.</span>
            </div>
          </div>
          <div className="lira-lp-pr">
            <span
              className="lira-lp-pr-dot"
              style={{ backgroundColor: "var(--soft-blue)" }}
              aria-hidden="true"
            />
            <div>
              <strong>Jujur tentang batas</strong>
              <span>Ini AI, bukan konselor, terapis, atau diagnosis.</span>
            </div>
          </div>
          <div className="lira-lp-pr">
            <span
              className="lira-lp-pr-dot"
              style={{ backgroundColor: "var(--mint)" }}
              aria-hidden="true"
            />
            <div>
              <strong>Kamu yang memegang kendali</strong>
              <span>Sunting, nonaktifkan, atau hapus ceritamu kapan saja.</span>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== CARA KERJA (3 LANGKAH 3D) ===================== */}
      <section className="lira-lp-sec" id="cara-kerja">
        <div className="lira-lp-sec-head">
          <span className="lira-lp-chip lira-lp-eyebrow">Cara kerja</span>
          <h2>Tiga langkah kecil, satu per satu.</h2>
          <p>
            LIRA tidak menjanjikan semua masalah langsung selesai. LIRA percaya
            satu langkah kecil yang jelas bisa membantumu memulai.
          </p>
        </div>

        <div className="lira-lp-steps-stage">
          <div className="lira-lp-steps">
            <article className="lira-lp-step lira-lp-card lira-lp-s-blue">
              <span className="lira-lp-chip lira-lp-chip--white lira-lp-step-num">
                01
              </span>
              <h3>Memahami perasaan</h3>
              <p>
                Ceritakan apa yang sedang kamu alami, sepelan dan sesingkat yang
                kamu mau. LIRA membantu mengenali apa yang terasa.
              </p>
              <div className="lira-lp-step-mascot">
                <LiraMascot state="listening" size={186} decorative />
              </div>
            </article>

            <article className="lira-lp-step lira-lp-card lira-lp-s-mustard">
              <span className="lira-lp-chip lira-lp-chip--white lira-lp-step-num">
                02
              </span>
              <h3>Menyusun cerita</h3>
              <p>
                LIRA merangkum dengan tetap memakai maksud dan kata-katamu,
                supaya mudah kamu tinjau atau bawa saat berkonsultasi.
              </p>
              <div className="lira-lp-step-mascot">
                <LiraMascot state="thinking" size={186} decorative />
              </div>
            </article>

            <article className="lira-lp-step lira-lp-card lira-lp-s-mint">
              <span className="lira-lp-chip lira-lp-chip--white lira-lp-step-num">
                03
              </span>
              <h3>Menemukan arah</h3>
              <p>
                Lihat langkah berikutnya yang relevan: perawatan mandiri yang
                sesuai, atau dukungan profesional yang bisa kamu tuju.
              </p>
              <div className="lira-lp-step-mascot">
                <LiraMascot state="hopeful" size={186} decorative />
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ===================== FITUR 1: BERCERITA ===================== */}
      <section className="lira-lp-sec lira-lp-sec--compact" id="mulai">
        <div className="lira-lp-feat">
          <div className="min-w-0">
            <span className="lira-lp-chip lira-lp-chip--mint lira-lp-eyebrow">
              Mulai bercerita
            </span>
            <h2>Ceritakan dengan tempo yang nyaman buatmu.</h2>
            <p className="lira-lp-lead">
              Tidak ada formulir panjang dan tidak ada kewajiban menjawab. LIRA
              mengundang, kamu yang menentukan seberapa jauh.
            </p>
            <ul className="lira-lp-ticks" role="list">
              <li>
                <span>
                  <strong>Mulai dari yang paling mudah.</strong> Sepatah kata
                  pun cukup.
                </span>
              </li>
              <li>
                <span>
                  <strong>Tanpa label diagnosis.</strong> LIRA mendengar, bukan
                  menilai.
                </span>
              </li>
              <li>
                <span>
                  <strong>Selalu jelas ini AI.</strong> Label batas LIRA
                  terlihat di setiap percakapan.
                </span>
              </li>
            </ul>
          </div>

          <div className="lira-lp-tilt-wrap">
            <div className="lira-lp-tilt" data-tilt="6">
              <div className="lira-lp-mock lira-lp-card">
                <div className="lira-lp-mock-head">
                  <span className="lira-lp-mock-av" aria-hidden="true">
                    <LiraMascot state="listening" size={40} decorative />
                  </span>
                  <div>
                    <strong>LIRA</strong>
                    <span>AI pendengar · bukan konselor</span>
                  </div>
                </div>
                <div className="lira-lp-bub">
                  Hai, kamu bisa mulai dari hal yang paling mudah diceritakan.
                </div>
                <div className="lira-lp-bub lira-lp-bub--me">
                  Akhir-akhir ini aku capek banget, tapi nggak tahu kenapa.
                </div>
                <div className="lira-lp-bub">
                  Tidak apa-apa kalau belum tahu harus mulai dari mana. Apa
                  bagian yang paling terasa berat buat kamu saat ini?
                </div>
                <div className="lira-lp-typing" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="lira-lp-mock-row" aria-hidden="true">
                  <div className="lira-lp-mock-field">
                    Tulis pelan-pelan di sini…
                  </div>
                  <div className="lira-lp-mock-send">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 12h15M13 6l6 6-6 6"
                        fill="none"
                        stroke="#2D2A26"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </div>
                <p className="lira-lp-tiny">
                  Kalau butuh bantuan segera, tombol peach selalu ada di atas.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== FITUR 2: RINGKASAN INTERAKTIF ===================== */}
      <section className="lira-lp-sec lira-lp-sec--compact">
        <div className="lira-lp-feat lira-lp-feat--rev">
          <div className="lira-lp-tilt-wrap">
            <div className="lira-lp-tilt lira-lp-tilt--left" data-tilt="6">
              <div className="lira-lp-mock lira-lp-card">
                <div className="lira-lp-mock-head">
                  <span
                    className="lira-lp-mock-av"
                    style={{ backgroundColor: "var(--mustard)" }}
                    aria-hidden="true"
                  >
                    <LiraMascot state="thinking" size={40} decorative />
                  </span>
                  <div>
                    <strong>Ringkasan ceritamu</strong>
                    <span>Baca kembali, ubah bagian mana pun</span>
                  </div>
                </div>

                {summarySections.map((sec) => {
                  const switchId = `${idPrefix}-sw-${sec.id}`;
                  return (
                    <div
                      key={sec.id}
                      className={`lira-lp-edit-sec ${
                        sec.enabled ? "" : "lira-lp-edit-sec--off"
                      }`}
                    >
                      <label className="lira-lp-sw" htmlFor={switchId}>
                        <input
                          id={switchId}
                          type="checkbox"
                          role="switch"
                          checked={sec.enabled}
                          onChange={() => toggleSummarySection(sec.id)}
                          aria-label={`Sertakan bagian ${sec.title}`}
                        />
                        <span aria-hidden="true" />
                      </label>
                      <div>
                        <strong>{sec.title}</strong>
                        <p>{sec.body}</p>
                      </div>
                    </div>
                  );
                })}

                <p className="lira-lp-tiny">
                  {summaryNotice ??
                    "Baca kembali ceritamu. Kamu bisa mengubah bagian mana pun sebelum menyimpannya."}
                </p>

                <div className="lira-lp-mock-btns">
                  <button
                    type="button"
                    onClick={() => {
                      const activeCount = summarySections.filter(
                        (s) => s.enabled,
                      ).length;
                      setSummaryNotice(
                        `${activeCount} bagian aktif — siap kamu coba di Lembar Cerita setelah mulai sesi.`,
                      );
                    }}
                    className="btn btn-primary btn-sm rounded-xl px-4"
                  >
                    Simpan ringkasan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSummarySections(INITIAL_SUMMARY_SECTIONS);
                      setSummaryNotice(
                        "Pratinjau dibersihkan. Di sesi nyata, datamu bisa dihapus instan kapan saja.",
                      );
                    }}
                    className="btn btn-secondary btn-sm rounded-xl px-4"
                  >
                    Hapus sekarang
                  </button>
                </div>
              </div>

              <div className="lira-lp-float-m" aria-hidden="true">
                <div className="lira-lp-bob">
                  <LiraMascot state="supported" size={146} decorative />
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <span className="lira-lp-chip lira-lp-chip--mustard lira-lp-eyebrow">
              Ringkasan
            </span>
            <h2>Ceritamu tetap ceritamu.</h2>
            <p className="lira-lp-lead">
              LIRA hanya membantu merapikan. Kata-kata dan maksudmu
              dipertahankan, dan kamu boleh mengubah atau menonaktifkan bagian
              mana pun.
            </p>
            <ul className="lira-lp-ticks" role="list">
              <li>
                <span>
                  <strong>Sunting sebelum menyimpan.</strong> Tidak ada yang
                  final tanpa persetujuanmu.
                </span>
              </li>
              <li>
                <span>
                  <strong>Nonaktifkan bagian tertentu.</strong> Geser saklar di
                  kartu untuk mencobanya.
                </span>
              </li>
              <li>
                <span>
                  <strong>Pembersihan privasi instan.</strong> Hapus ceritamu
                  kapan pun kamu mau.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ===================== LANGKAH BERIKUTNYA ===================== */}
      <section className="lira-lp-sec lira-lp-sec--compact">
        <div className="lira-lp-sec-head">
          <span className="lira-lp-chip lira-lp-eyebrow">
            Langkah berikutnya
          </span>
          <h2>Setelah bercerita, kamu punya pilihan.</h2>
          <p>LIRA menunjukkan opsi, bukan memutuskan untukmu.</p>
        </div>

        <div className="lira-lp-next">
          <article className="lira-lp-nx lira-lp-card lira-lp-nx--mint">
            <span className="lira-lp-chip lira-lp-chip--white self-start">
              Perawatan mandiri
            </span>
            <h3>Latihan napas yang tenang</h3>
            <p>
              Pengantar singkat untuk latihan yang sudah dikurasi. Ritme
              4-4-4-4: tarik, tahan, hembus, tahan.
            </p>
            <div className="mt-2 flex items-center gap-4">
              <div
                className={`lira-lp-breath ${
                  breathPaused ? "lira-lp-breath--paused" : ""
                }`}
                role="img"
                aria-label="Lingkaran yang mengembang dan mengempis dalam ritme napas 4-4-4-4"
              >
                <div className="lira-lp-breath-ring" aria-hidden="true" />
                <div className="lira-lp-breath-core" aria-hidden="true" />
                <span>4·4·4·4</span>
              </div>
              <button
                type="button"
                onClick={() => setBreathPaused((prev) => !prev)}
                className="btn btn-secondary btn-sm min-h-[40px] rounded-full px-3.5 text-xs"
              >
                {breathPaused ? "Lanjutkan napas" : "Jeda animasi"}
              </button>
            </div>
          </article>

          <article className="lira-lp-nx lira-lp-card lira-lp-nx--blue">
            <span className="lira-lp-chip lira-lp-chip--white self-start">
              Peta layanan
            </span>
            <h3>Kenali dukungan yang tersedia</h3>
            <p>
              Pahami pilihan bantuan di sekitarmu, dari layanan konseling,
              Puskesmas (BPJS), sampai psikolog profesional, supaya kamu tahu ke
              mana melangkah.
            </p>
            <div className="lira-lp-map-dots">
              <span className="lira-lp-chip lira-lp-chip--white lira-lp-chip--sm">
                Teman cerita
              </span>
              <span className="lira-lp-chip lira-lp-chip--white lira-lp-chip--sm">
                Konseling / BPJS
              </span>
              <span className="lira-lp-chip lira-lp-chip--white lira-lp-chip--sm">
                Profesional
              </span>
            </div>
            <Link
              href="/layanan"
              className="btn btn-secondary mt-auto self-start rounded-2xl"
            >
              Buka peta layanan
            </Link>
          </article>

          <article
            className="lira-lp-nx lira-lp-card lira-lp-nx--peach"
            id="bantuan"
          >
            <span className="lira-lp-chip lira-lp-chip--white self-start">
              Bantuan segera
            </span>
            <h3>Jelas, langsung, mudah ditemukan</h3>
            <p>
              Dalam keadaan darurat, akses bantuan tidak pernah disembunyikan di
              balik ilustrasi atau percakapan. LIRA tidak mengalihkan
              perhatianmu darinya.
            </p>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="btn btn-secondary mt-auto self-start rounded-2xl"
              style={{ backgroundColor: "var(--surface)" }}
            >
              Lihat bantuan segera
            </button>
          </article>
        </div>
      </section>

      {/* ===================== MENGENAL LIRA (3D ANOTASI) ===================== */}
      <section className="lira-lp-sec" id="mengenal">
        <div className="lira-lp-sec-head lira-lp-sec-head--center">
          <span className="lira-lp-chip lira-lp-chip--mint lira-lp-eyebrow">
            Mengenal LIRA
          </span>
          <h2>Cahaya kecil yang menemani, bukan yang punya semua jawaban.</h2>
          <p>
            Setiap detail maskot LIRA punya makna. Arahkan kursor ke area ini
            untuk melihat kedalamannya.
          </p>
        </div>

        <div className="lira-lp-know" data-tilt="5">
          <div className="lira-lp-know-grid">
            <div className="lira-lp-know-col lira-lp-know-col--l">
              <div className="lira-lp-note">
                <span className="lira-lp-chip lira-lp-chip--mustard lira-lp-chip--sm">
                  Bintang-bunga
                </span>
                <h3>Harapan dan kejernihan</h3>
                <p>
                  Membantu kamu melihat satu langkah yang mungkin dilakukan
                  berikutnya.
                </p>
              </div>
              <div className="lira-lp-note">
                <span className="lira-lp-chip lira-lp-chip--peach lira-lp-chip--sm">
                  Kelopak lembut
                </span>
                <h3>Empati dan penerimaan</h3>
                <p>
                  Mengingatkan bahwa berbagai perasaan layak didengarkan tanpa
                  dihakimi.
                </p>
              </div>
              <div className="lira-lp-note">
                <span className="lira-lp-chip lira-lp-chip--mint lira-lp-chip--sm">
                  Tunas daun
                </span>
                <h3>Pertumbuhan dan proses</h3>
                <p>Setiap orang punya waktu dan prosesnya sendiri.</p>
              </div>
            </div>

            <div className="lira-lp-know-m">
              <span className="lira-lp-know-halo" aria-hidden="true" />
              <div className="lira-lp-bob relative z-[1] flex justify-center">
                <LiraMascot
                  state="supported"
                  size={240}
                  onClick={() => liraVoice.chime("supported")}
                  alt="Ilustrasi penuh maskot Lira dengan bintang, kelopak lembut, tunas daun, dan pita biru"
                />
              </div>
            </div>

            <div className="lira-lp-know-col lira-lp-know-col--r">
              <div className="lira-lp-note">
                <span className="lira-lp-chip lira-lp-chip--sm">
                  Pita mengalir
                </span>
                <h3>Perjalanan yang tidak selalu lurus</h3>
                <p>
                  Memahami diri bisa bertahap dan berbeda bagi setiap orang.
                </p>
              </div>
              <div className="lira-lp-note">
                <span className="lira-lp-chip lira-lp-chip--white lira-lp-chip--sm">
                  Tubuh krem
                </span>
                <h3>Hangat dan aman</h3>
                <p>
                  Kesan membumi dan tidak klinis, supaya kamu merasa dekat.
                </p>
              </div>
              <div className="lira-lp-note">
                <span className="lira-lp-chip lira-lp-chip--mustard lira-lp-chip--sm">
                  Ekspresi ramah
                </span>
                <h3>Hadir tanpa terburu-buru</h3>
                <p>Kamu tidak perlu buru-buru untuk bercerita.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== FILOSOFI NAMA (BAND MUSTARD) ===================== */}
      <section className="lira-lp-band" id="filosofi">
        <div className="lira-lp-band-inner">
          <div className="min-w-0">
            <span className="lira-lp-chip lira-lp-chip--white lira-lp-eyebrow">
              Filosofi nama
            </span>

            <div
              className="lira-lp-eq"
              aria-label="lirih ditambah arah menjadi LIRA"
            >
              <span className="lira-lp-eq-w">
                lirih
                <small>suara yang lembut dan sulit diucapkan</small>
              </span>
              <span className="lira-lp-eq-op" aria-hidden="true">
                +
              </span>
              <span className="lira-lp-eq-w">
                arah
                <small>langkah yang bisa dituju</small>
              </span>
              <span className="lira-lp-eq-op" aria-hidden="true">
                =
              </span>
              <span className="lira-lp-eq-w lira-lp-eq-w--res">
                LIRA
                <small>mendengar, lalu menemani menemukan arah</small>
              </span>
            </div>

            <p className="lira-lp-band-p">
              LIRA mendengarkan hal-hal yang sulit diungkapkan, membantu
              seseorang memahami perasaannya, dan menemani menemukan arah
              berikutnya.
            </p>
            <blockquote className="lira-lp-quote">
              Kamu tidak harus memahami semuanya sekaligus. Mulailah dengan
              memahami apa yang kamu rasakan.
            </blockquote>
            <p className="lira-lp-fine">
              Nama LIRA adalah interpretasi kreatif untuk identitas brand, bukan
              klaim bahwa kata ini berasal dari gabungan baku kata{" "}
              <em>lirih</em> dan <em>arah</em>.
            </p>
          </div>

          <div className="flex justify-center">
            <div className="lira-lp-bob">
              <LiraMascot
                state="hopeful"
                size={250}
                onClick={() => liraVoice.chime("hopeful")}
                alt="Lira memegang bintang harapan"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ===================== EKSPRESI (DINDING MELENGKUNG 3D) ===================== */}
      <section className="lira-lp-sec" id="ekspresi">
        <div className="lira-lp-sec-head">
          <span className="lira-lp-chip lira-lp-chip--peach lira-lp-eyebrow">
            Ekspresi
          </span>
          <h2>Wajahnya menyesuaikan suasana.</h2>
          <p>
            LIRA punya 23 ekspresi. Menyambut saat onboarding, tenang saat kamu
            bercerita, dan suportif ketika menunjukkan pilihan bantuan. Ketuk
            ekspresi mana pun untuk mendengar nadanya.
          </p>
        </div>

        <div className="lira-lp-wall-stage">
          <div className="lira-lp-wall">
            {EXPRESSION_WALL_ITEMS.map((item) => (
              <button
                key={item.state}
                type="button"
                onClick={() => liraVoice.chime(item.state)}
                className={`lira-lp-ex ${
                  item.serious ? "lira-lp-ex--serious" : ""
                }`}
              >
                <span className="mb-2 flex justify-center">
                  <LiraMascot state={item.state} size={116} decorative />
                </span>
                <strong>{item.title}</strong>
                <span>{item.subtitle}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="lira-lp-note-line">
          Pada konteks serius atau darurat, LIRA tidak memakai ekspresi ceria.
          Ilustrasi tidak pernah menutupi tombol bantuan, informasi layanan
          krisis, atau penjelasan batas AI.
        </p>
      </section>

      {/* ===================== KEAMANAN & BATAS ===================== */}
      <section className="lira-lp-sec lira-lp-sec--compact" id="keamanan">
        <div className="lira-lp-sec-head">
          <span className="lira-lp-chip lira-lp-eyebrow">
            Keamanan dan batas
          </span>
          <h2>Jujur tentang apa yang bisa dan tidak bisa dilakukan LIRA.</h2>
        </div>

        <div className="lira-lp-safe">
          <div className="lira-lp-safe-list">
            <div className="lira-lp-sf">
              <span
                className="lira-lp-sf-swatch"
                style={{ backgroundColor: "var(--soft-blue)" }}
                aria-hidden="true"
              />
              <h3>Pendamping awal</h3>
              <p>
                LIRA bukan terapis, konselor profesional, atau pengganti
                hubungan antarmanusia.
              </p>
            </div>
            <div className="lira-lp-sf">
              <span
                className="lira-lp-sf-swatch"
                style={{ backgroundColor: "var(--mint)" }}
                aria-hidden="true"
              />
              <h3>Kamu yang mengendalikan</h3>
              <p>
                Sunting, nonaktifkan bagian, dan hapus ceritamu secara instan.
              </p>
            </div>
            <div className="lira-lp-sf">
              <span
                className="lira-lp-sf-swatch"
                style={{ backgroundColor: "var(--mustard)" }}
                aria-hidden="true"
              />
              <h3>Tanpa diagnosis</h3>
              <p>
                LIRA tidak melabeli kondisimu dan tidak menjanjikan kesembuhan.
              </p>
            </div>
            <div className="lira-lp-sf">
              <span
                className="lira-lp-sf-swatch"
                style={{ backgroundColor: "var(--warm-peach)" }}
                aria-hidden="true"
              />
              <h3>Anjuran profesional</h3>
              <p>
                Saat dibutuhkan, LIRA mengajakmu menghubungi tenaga profesional.
              </p>
            </div>
          </div>

          <aside className="lira-lp-crisis" aria-labelledby="crisis-h">
            <span className="lira-lp-chip lira-lp-chip--white self-start">
              Bantuan segera
            </span>
            <h2 id="crisis-h">Kalau terasa mendesak, jangan menunggu.</h2>
            <p>
              Akses bantuan darurat selalu terlihat dan langsung bisa dijangkau
              dari layar mana pun, tanpa harus bercerita dulu.
            </p>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="btn btn-secondary min-h-[52px] self-start rounded-2xl px-6 text-base"
              style={{ backgroundColor: "var(--surface)" }}
            >
              Lihat bantuan segera
            </button>
          </aside>
        </div>
      </section>

      {/* ===================== CTA + ONBOARDING PERSETUJUAN NYATA ===================== */}
      <section className="lira-lp-cta" id="mulai-sesi">
        <div className="lira-lp-cta-card">
          <div className="min-w-0 space-y-5">
            <span className="lira-lp-chip lira-lp-chip--white">
              Mulai sekarang · 18+
            </span>
            <h2>Mulai dari satu langkah kecil.</h2>
            <p className="lira-lp-cta-desc">
              Hai, kamu bisa mulai dari hal yang paling mudah diceritakan. LIRA
              menemanimu, pelan-pelan — bisa anonim sebagai Tamu atau terhubung
              dengan Akun Terhubung.
            </p>
            <div className="hidden pt-2 lg:flex lg:justify-start">
              <div className="lira-lp-bob">
                <LiraMascot state="welcome" size={184} decorative />
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <ConsentGate
              providerLabel={providerLabel}
              isLocalAi={isLocalAi}
              embedded
            />
          </div>
        </div>
      </section>
    </div>
  );
}

