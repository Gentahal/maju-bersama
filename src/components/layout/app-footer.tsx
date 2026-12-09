"use client";

import Link from "next/link";
import { Logo } from "./logo";
import { useSessionStore } from "@/store/session-store";
import { ROLE_NAV } from "./role-nav";

/**
 * Kaki halaman Warm Editorial LIRA — ringkas, jujur tentang batas AI,
 * dan menyediakan pintasan bantuan segera.
 */
export function AppFooter() {
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);
  const connectedUser = useSessionStore((s) => s.connectedUser);

  // Setelah masuk, footer diganti versi ringkas sesuai peran (bukan footer landing).
  if (connectedUser) {
    const nav = ROLE_NAV[connectedUser.role];
    return (
      <footer
        className="mt-auto"
        style={{
          borderTop: "1.5px solid var(--border-dark)",
          backgroundColor: "var(--bg-light)",
        }}
      >
        <div className="mx-auto flex w-full max-w-[1140px] flex-col gap-5 px-4 py-7 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <Link
              href={nav.dashboard.href}
              className="inline-flex items-center gap-2.5"
              style={{ color: "var(--text-primary)", textDecoration: "none" }}
            >
              <Logo size={28} />
              <span
                className="text-xl font-semibold tracking-[2px]"
                style={{ fontFamily: "var(--font-serif-editorial)" }}
              >
                LIRA
              </span>
              <span className="chip chip-success px-2 py-0.5 text-[0.6875rem]">
                {nav.badge}
              </span>
            </Link>
            <ul
              className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium"
              role="list"
            >
              {nav.footerLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="link-quiet">
                    {link.label}
                  </Link>
                </li>
              ))}
              {connectedUser.role === "STUDENT" && (
                <li>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    className="link-quiet"
                  >
                    Bantuan segera (119)
                  </button>
                </li>
              )}
            </ul>
          </div>
          <p
            className="text-[0.8125rem] leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            {nav.footerNote} · © 2026 LIRA
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer
      className="mt-auto"
      style={{
        borderTop: "1.5px solid var(--border-dark)",
        backgroundColor: "var(--bg-light)",
      }}
    >
      <div className="mx-auto w-full max-w-[1140px] px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid grid-cols-2 gap-x-6 gap-y-7 lg:grid-cols-5 lg:gap-8">
          <div className="col-span-2 space-y-3 lg:col-span-1">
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
              A Little Light Along the Way
            </p>
          </div>

          <div>
            <h2
              className="mb-3 text-xs font-bold tracking-[1.2px] uppercase"
              style={{ color: "var(--text-secondary)" }}
            >
              Jelajahi
            </h2>
            <ul className="space-y-2 text-sm font-medium sm:space-y-2.5" role="list">
              <li>
                <Link href="/#cara-kerja" className="link-quiet">
                  Cara kerja
                </Link>
              </li>
              <li>
                <Link href="/#mengenal" className="link-quiet">
                  Mengenal LIRA
                </Link>
              </li>
              <li>
                <Link href="/#ekspresi" className="link-quiet">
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
              Tentang
            </h2>
            <ul className="space-y-2 text-sm font-medium sm:space-y-2.5" role="list">
              <li>
                <Link href="/#filosofi" className="link-quiet">
                  Filosofi nama
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="link-quiet">
                  Tentang &amp; privasi
                </Link>
              </li>
              <li>
                <Link href="/cerita" className="link-quiet">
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
            <ul className="space-y-2 text-sm font-medium sm:space-y-2.5" role="list">
              <li>
                <Link href="/layanan" className="link-quiet">
                  Layanan bantuan
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="link-quiet justify-start text-left"
                >
                  Bantuan segera (119)
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h2
              className="mb-3 text-xs font-bold tracking-[1.2px] uppercase"
              style={{ color: "var(--text-secondary)" }}
            >
              Untuk profesional
            </h2>
            <ul className="space-y-2 text-sm font-medium sm:space-y-2.5" role="list">
              <li>
                <Link href="/untuk-psikolog" className="link-quiet">
                  Bergabung sebagai mitra
                </Link>
              </li>
              <li>
                <Link href="/untuk-psikolog#syarat" className="link-quiet">
                  Syarat &amp; alur
                </Link>
              </li>
              <li>
                <Link href="/masuk?next=%2Fcounselor" className="link-quiet">
                  Masuk mitra
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div
          className="mt-7 space-y-1.5 pt-5 text-[0.8125rem] leading-relaxed sm:mt-10 sm:space-y-2 sm:pt-6"
          style={{
            borderTop: "1.5px solid var(--line-soft)",
            color: "var(--text-secondary)",
          }}
        >
          <p>
            Lira adalah AI pendengar, bukan psikolog atau dokter. Lira tidak
            memberi diagnosis.
          </p>
          <p>
            © 2026 LIRA · A Little Light Along the Way
          </p>
        </div>
      </div>
    </footer>
  );
}
