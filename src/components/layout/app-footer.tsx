"use client";

import Link from "next/link";
import { Logo } from "./logo";
import { useSessionStore } from "@/store/session-store";

/**
 * Kaki halaman Warm Editorial LIRA — ringkas, jujur tentang batas AI,
 * dan menyediakan pintasan bantuan segera.
 */
export function AppFooter() {
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);

  return (
    <footer
      className="mt-auto"
      style={{
        borderTop: "1.5px solid var(--border-dark)",
        backgroundColor: "var(--bg-light)",
      }}
    >
      <div className="mx-auto w-full max-w-[1140px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-bold tracking-tight"
              style={{ color: "var(--text-primary)", textDecoration: "none" }}
            >
              <span
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]"
                style={{
                  backgroundColor: "var(--mustard)",
                  border: "1.5px solid var(--border-dark)",
                  boxShadow: "var(--shadow-xs)",
                }}
              >
                <Logo size={34} />
              </span>
              <span
                className="text-2xl font-semibold tracking-[2px]"
                style={{ fontFamily: "var(--font-serif-editorial)" }}
              >
                LIRA
              </span>
            </Link>
            <p
              className="max-w-[26ch] text-lg italic leading-snug"
              style={{
                fontFamily: "var(--font-serif-editorial)",
                color: "var(--text-primary)",
              }}
            >
              A Little Light Along the Way.
            </p>
          </div>

          <div>
            <h2
              className="mb-3 text-xs font-bold tracking-[1.2px] uppercase"
              style={{ color: "var(--text-secondary)" }}
            >
              Jelajahi
            </h2>
            <ul className="space-y-2.5 text-sm font-medium" role="list">
              <li>
                <Link href="/#cara-kerja" className="btn-text">
                  Cara kerja
                </Link>
              </li>
              <li>
                <Link href="/#mengenal" className="btn-text">
                  Mengenal LIRA
                </Link>
              </li>
              <li>
                <Link href="/#ekspresi" className="btn-text">
                  Ekspresi
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2
              className="mb-3 text-xs font-bold tracking-[1.2px] uppercase"
              style={{ color: "var(--text-secondary)" }}
            >
              Prinsip
            </h2>
            <ul className="space-y-2.5 text-sm font-medium" role="list">
              <li>
                <Link href="/#filosofi" className="btn-text">
                  Filosofi nama
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="btn-text">
                  Tentang &amp; privasi
                </Link>
              </li>
              <li>
                <Link href="/cerita" className="btn-text">
                  Ruang cerita
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2
              className="mb-3 text-xs font-bold tracking-[1.2px] uppercase"
              style={{ color: "var(--text-secondary)" }}
            >
              Bantuan
            </h2>
            <ul className="space-y-2.5 text-sm font-medium" role="list">
              <li>
                <Link href="/layanan" className="btn-text">
                  Peta layanan bantuan
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="btn-text"
                >
                  Bantuan segera (119)
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div
          className="mt-10 space-y-2 pt-6 text-[0.8125rem] leading-relaxed"
          style={{
            borderTop: "1.5px solid var(--line-soft)",
            color: "var(--text-secondary)",
          }}
        >
          <p>
            LIRA adalah AI pendengar dan pendamping awal, bukan terapis,
            konselor profesional, atau pengganti hubungan antarmanusia. LIRA
            tidak memberikan diagnosis maupun janji kesembuhan.
          </p>
          <p>
            © 2026 LIRA (A Little Light Along the Way) · Smart Lifestyle &amp;
            Digital Wellbeing.
          </p>
        </div>
      </div>
    </footer>
  );
}
