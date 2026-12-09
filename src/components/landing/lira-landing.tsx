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
import { LANDING_GREETING } from "@/lib/audio/public-phrases";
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
              A Little Light Along the Way
            </span>

            <h1 id="konten-utama" tabIndex={-1} className="lira-lp-h1">
              Kamu tidak harus <em>memahami</em> semuanya sekaligus.
            </h1>

            <p className="lira-lp-lead">
              Ceritakan apa yang kamu rasakan. Lira mendengarkan, merangkum
              ceritamu, lalu membantumu memilih langkah berikutnya.
            </p>

            <div className="lira-lp-ctas">
              <button
                type="button"
                onClick={scrollToStart}
                className="btn btn-primary min-h-[54px] rounded-2xl px-7 text-[1.0625rem]"
              >
                {hasConsented
                  ? "Lanjutkan bercerita"
                  : "Mulai bercerita"}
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
                Lira adalah AI, bukan psikolog. Butuh bantuan sekarang?{" "}
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="font-bold underline underline-offset-4"
                  style={{ color: "var(--text-primary)" }}
                >
                  Buka bantuan darurat
                </button>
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
                        if (liraVoice.isSpeaking || liraVoice.isPreparingVoice) {
                          liraVoice.stop();
                        } else {
                          liraVoice.speak(LANDING_GREETING, "welcome");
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
                  1 · Pilih topik
                </span>
                <span
                  aria-hidden="true"
                  className="lira-lp-chip lira-lp-chip--mustard lira-lp-fl lira-lp-fl2"
                >
                  2 · Bercerita
                </span>
                <span
                  aria-hidden="true"
                  className="lira-lp-chip lira-lp-fl lira-lp-fl3"
                >
                  3 · Lihat langkahmu
                </span>

                <SparkIcon className="lira-lp-spark lira-lp-spark-a" />
                <SparkIcon className="lira-lp-spark lira-lp-spark-b" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== CARA KERJA (3 LANGKAH 3D) ===================== */}
      <section className="lira-lp-sec" id="cara-kerja">
        <div className="lira-lp-sec-head">
          <span className="lira-lp-chip lira-lp-eyebrow">Cara kerja</span>
          <h2>Tiga langkah, tanpa formulir panjang.</h2>
        </div>

        <div className="lira-lp-steps-stage">
          <div className="lira-lp-steps">
            <article className="lira-lp-step lira-lp-card lira-lp-s-blue">
              <span className="lira-lp-chip lira-lp-chip--white lira-lp-step-num">
                01
              </span>
              <h3>Pilih topik, lalu bercerita</h3>
              <p>
                Ceritakan apa yang sedang kamu alami. Singkat juga nggak apa-apa.
              </p>
              <div className="lira-lp-step-mascot">
                <LiraMascot state="listening" size={186} decorative />
              </div>
            </article>

            <article className="lira-lp-step lira-lp-card lira-lp-s-mustard">
              <span className="lira-lp-chip lira-lp-chip--white lira-lp-step-num">
                02
              </span>
              <h3>Dapat ringkasan</h3>
              <p>
                Lira merangkum ceritamu dengan kata-katamu sendiri. Kamu bisa
                mengubahnya.
              </p>
              <div className="lira-lp-step-mascot">
                <LiraMascot state="thinking" size={186} decorative />
              </div>
            </article>

            <article className="lira-lp-step lira-lp-card lira-lp-s-mint">
              <span className="lira-lp-chip lira-lp-chip--white lira-lp-step-num">
                03
              </span>
              <h3>Pilih langkah berikutnya</h3>
              <p>
                Coba langkah kecil yang bisa dilakukan sendiri, atau kirim
                ceritamu ke psikolog.
              </p>
              <div className="lira-lp-step-mascot">
                <LiraMascot state="hopeful" size={186} decorative />
              </div>
            </article>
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
                    <span>Bisa diubah sebelum disimpan</span>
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
                    "Matikan bagian yang tidak ingin kamu bagikan."}
                </p>

                <div className="lira-lp-mock-btns">
                  <button
                    type="button"
                    onClick={() => {
                      const activeCount = summarySections.filter(
                        (s) => s.enabled,
                      ).length;
                      setSummaryNotice(
                        `${activeCount} bagian akan disertakan.`,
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
                        "Contoh dikembalikan seperti semula.",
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
              Lira hanya merapikan. Kamu bisa mengubah atau menyembunyikan
              bagian mana pun, dan menghapusnya kapan saja.
            </p>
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
          <p>Kamu yang memilih.</p>
        </div>

        <div className="lira-lp-next">
          <article className="lira-lp-nx lira-lp-card lira-lp-nx--mint">
            <span className="lira-lp-chip lira-lp-chip--white self-start">
              Perawatan mandiri
            </span>
            <h3>Latihan napas</h3>
            <p>Tarik, tahan, hembus, tahan, masing-masing 4 hitungan.</p>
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
                aria-pressed={breathPaused}
                className="btn btn-primary btn-sm min-h-[40px] rounded-full px-4 text-xs font-semibold"
              >
                {breathPaused ? "Lanjutkan" : "Jeda"}
              </button>
            </div>
          </article>

          <article className="lira-lp-nx lira-lp-card lira-lp-nx--blue">
            <span className="lira-lp-chip lira-lp-chip--white self-start">
              Peta layanan
            </span>
            <h3>Layanan di sekitarmu</h3>
            <p>
              Puskesmas (BPJS), psikolog, dan layanan gratis yang datanya sudah
              dicek.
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
              className="btn btn-primary mt-auto min-h-[48px] self-start rounded-2xl px-5 font-semibold"
            >
              <span>Lihat layanan</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </Link>
          </article>

          <article
            className="lira-lp-nx lira-lp-card lira-lp-nx--peach"
            id="bantuan"
          >
            <span className="lira-lp-chip lira-lp-chip--white self-start">
              Bantuan segera
            </span>
            <h3>Butuh bantuan sekarang?</h3>
            <p>Kontak darurat bisa dibuka dari halaman mana pun.</p>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="btn btn-primary mt-auto min-h-[48px] self-start rounded-2xl px-5 font-semibold"
            >
              <span>Lihat bantuan segera</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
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
            Setiap bagian Lira punya arti.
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

            <blockquote className="lira-lp-quote">
              Kamu tidak harus memahami semuanya sekaligus. Mulailah dengan
              memahami apa yang kamu rasakan.
            </blockquote>
            <p className="lira-lp-fine">
              LIRA adalah nama kreasi, bukan gabungan kata baku.
            </p>
          </div>

          <div className="flex justify-center">
            <div className="lira-lp-band-mascot">
              <div className="lira-lp-bob">
                <LiraMascot
                  state="hopeful"
                  size={340}
                  onClick={() => liraVoice.chime("hopeful")}
                  alt="Lira memegang bintang harapan"
                />
              </div>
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
            Ekspresi Lira menyesuaikan suasana ceritamu. Ketuk salah satu untuk
            mendengar suaranya.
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
          Saat situasi serius, Lira tidak memakai ekspresi ceria.
        </p>
      </section>

      {/* ===================== KEAMANAN & BATAS ===================== */}
      <section className="lira-lp-sec lira-lp-sec--compact" id="keamanan">
        <div className="lira-lp-sec-head">
          <span className="lira-lp-chip lira-lp-eyebrow">
            Keamanan dan batas
          </span>
          <h2>Apa yang bisa dan tidak bisa dilakukan Lira.</h2>
        </div>

        <div className="lira-lp-safe">
          <div className="lira-lp-safe-list">
            <div className="lira-lp-sf">
              <span
                className="lira-lp-sf-swatch"
                style={{ backgroundColor: "var(--soft-blue)" }}
                aria-hidden="true"
              />
              <h3>Bukan psikolog</h3>
              <p>Lira teman cerita awal, bukan pengganti psikolog atau orang terdekat.</p>
            </div>
            <div className="lira-lp-sf">
              <span
                className="lira-lp-sf-swatch"
                style={{ backgroundColor: "var(--mint)" }}
                aria-hidden="true"
              />
              <h3>Kamu yang mengendalikan</h3>
              <p>Ubah, sembunyikan, atau hapus ceritamu kapan saja.</p>
            </div>
            <div className="lira-lp-sf">
              <span
                className="lira-lp-sf-swatch"
                style={{ backgroundColor: "var(--mustard)" }}
                aria-hidden="true"
              />
              <h3>Tanpa diagnosis</h3>
              <p>Lira tidak memberi label kondisi atau janji sembuh.</p>
            </div>
            <div className="lira-lp-sf">
              <span
                className="lira-lp-sf-swatch"
                style={{ backgroundColor: "var(--warm-peach)" }}
                aria-hidden="true"
              />
              <h3>Terhubung ke psikolog</h3>
              <p>Bila perlu, Lira membantumu menghubungi psikolog atau konselor.</p>
            </div>
          </div>

          <aside className="lira-lp-crisis" aria-labelledby="crisis-h">
            <span className="lira-lp-chip lira-lp-chip--white self-start">
              Bantuan segera
            </span>
            <h2 id="crisis-h">Kalau terasa mendesak, jangan menunggu.</h2>
            <p>Kontak darurat bisa dibuka kapan saja, tanpa harus bercerita dulu.</p>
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
              Mulai sekarang · Gratis
            </span>
            <h2>Mulai dari satu langkah kecil.</h2>
            <p className="lira-lp-cta-desc">
              Daftar gratis dengan email atau Google, boleh pakai nama samaran.
              Ceritamu bisa langsung kamu kirim ke psikolog pilihanmu.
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

      {/* Pita kemitraan: tenang dan di luar alur pengguna, seperti jalur rekrutmen platform lain */}
      <aside
        aria-label="Untuk psikolog dan konselor"
        className="mx-auto flex w-full max-w-[1140px] flex-col gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6"
      >
        <div className="min-w-0">
          <p className="text-[0.9375rem] font-bold">Kamu psikolog atau konselor?</p>
          <p className="t-meta">
            Gabung sebagai mitra LIRA tanpa biaya dan tanpa komisi. Izin praktikmu kami verifikasi.
          </p>
        </div>
        <Link href="/untuk-psikolog" className="btn btn-secondary btn-sm w-full shrink-0 sm:w-auto">
          Pelajari kemitraan
        </Link>
      </aside>
    </div>
  );
}

