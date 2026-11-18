"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSessionStore } from "@/store/session-store";
import { Logo } from "./logo";

const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/cerita", label: "Cerita" },
  { href: "/layanan", label: "Layanan" },
  { href: "/tentang", label: "Tentang" },
];

/**
 * DESIGN 8 — header sticky 56px: logo di kiri, label "Ini AI, bukan konselor"
 * di tengah-kiri (hanya di chat), tombol bantuan di kanan (satu ketukan, F6).
 * Tombol bantuan berada di dalam header, bukan melayang di atas isi.
 */
export function AppHeader() {
  const pathname = usePathname();
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);
  const inChat = pathname === "/cerita";

  return (
    <header className="site-header">
      <div className="header-row">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] pr-1 text-[0.9375rem] font-bold tracking-tight"
          style={{ color: "var(--text-primary)", textDecoration: "none" }}
        >
          <span style={{ color: "var(--teal)" }}>
            <Logo />
          </span>
          <span className="hidden sm:inline">Jembatan Curhat</span>
        </Link>

        {inChat ? (
          <span className="chip chip-ai hidden md:inline-flex">
            Ini AI, bukan konselor
          </span>
        ) : (
          <span
            className="hidden text-[0.875rem] md:inline"
            style={{ color: "var(--text-muted)" }}
          >
            Mode tamu · tanpa akun
          </span>
        )}

        <nav
          aria-label="Navigasi utama"
          className="ml-auto hidden items-center gap-0.5 sm:flex"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className="nav-link"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          aria-haspopup="dialog"
          aria-label="Butuh bantuan sekarang?"
          className="btn btn-help ml-auto shrink-0 sm:ml-3"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 8v5" />
            <path d="M12 16.5v.01" />
            <circle cx="12" cy="12" r="9" />
          </svg>
          <span className="hidden min-[480px]:inline">Butuh bantuan sekarang?</span>
          <span className="min-[480px]:hidden">Bantuan</span>
        </button>
      </div>

      {/* Navigasi ringkas untuk layar sempit */}
      <nav
        aria-label="Navigasi utama (layar kecil)"
        className="flex items-center gap-0.5 overflow-x-auto px-3 pb-1 sm:hidden"
        style={{ borderTop: "1px solid var(--line)" }}
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={pathname === item.href ? "page" : undefined}
            className="nav-link whitespace-nowrap"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
