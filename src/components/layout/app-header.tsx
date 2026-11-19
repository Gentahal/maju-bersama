"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSessionStore } from "@/store/session-store";
import { Logo } from "./logo";

const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/cerita", label: "Cerita" },
  { href: "/layanan", label: "Direktori Layanan" },
  { href: "/tentang", label: "Etika & Privasi" },
];

/**
 * Header navigasi terpadu untuk semua halaman:
 * - Baris utama tunggal bebas bungkus (nowrap) di desktop >= 1024px (lg).
 * - Tombol menu Hamburger di bawah 1024px (< lg) yang membuka panel navigasi.
 * - Tombol Bantuan Krisis F6 selalu terlihat di bar atas (1 ketukan dari halaman mana pun).
 */
export function AppHeader() {
  const pathname = usePathname();
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const mobileMenuOpen = openForPath === pathname;

  const headerRef = useRef<HTMLElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  const toggleMobileMenu = () => {
    setOpenForPath((prev) => (prev === pathname ? null : pathname));
  };

  const closeMobileMenu = () => {
    setOpenForPath(null);
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenForPath(null);
        toggleBtnRef.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        headerRef.current &&
        target &&
        !headerRef.current.contains(target)
      ) {
        setOpenForPath(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [mobileMenuOpen]);

  return (
    <header ref={headerRef} className="site-header">
      <div className="header-row">
        <div className="flex min-w-0 shrink-0 items-center gap-3">
          <Link
            href="/"
            onClick={closeMobileMenu}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[8px] pr-1 font-bold tracking-tight whitespace-nowrap sm:gap-2.5"
            style={{ color: "var(--text-primary)", textDecoration: "none" }}
          >
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px]"
              style={{
                backgroundColor: "var(--mustard)",
                color: "var(--text-primary)",
                border: "1.5px solid var(--border-dark)",
                boxShadow: "var(--shadow-xs)",
              }}
            >
              <Logo />
            </span>
            <span
              className="text-[0.9375rem] whitespace-nowrap min-[360px]:text-[1rem] sm:text-[1.125rem]"
              style={{ fontFamily: "var(--font-serif-editorial)" }}
            >
              Jembatan Curhat
            </span>
          </Link>
        </div>

        {/* Navigasi Desktop (>= 1024px) */}
        <nav
          aria-label="Navigasi utama"
          className="ml-auto hidden shrink-0 items-center gap-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className="nav-link shrink-0 whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Aksi Kanan: Tombol Bantuan Krisis F6 (1-ketukan) + Tombol Hamburger Mobile */}
        <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-3">
          <button
            type="button"
            onClick={() => {
              closeMobileMenu();
              setHelpOpen(true);
            }}
            aria-haspopup="dialog"
            aria-label="Butuh bantuan sekarang?"
            className="btn btn-help shrink-0 whitespace-nowrap px-3 text-[0.8125rem] sm:px-4 sm:text-[0.875rem]"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className="shrink-0"
              aria-hidden="true"
            >
              <path d="M12 8v5" />
              <path d="M12 16.5v.01" />
              <circle cx="12" cy="12" r="9" />
            </svg>
            <span className="hidden min-[540px]:inline">
              Butuh bantuan sekarang?
            </span>
            <span className="min-[540px]:hidden">Bantuan</span>
          </button>

          <button
            ref={toggleBtnRef}
            type="button"
            onClick={toggleMobileMenu}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={
              mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
            }
            title={
              mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
            }
            className="btn btn-secondary inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] p-0 lg:hidden"
            style={
              mobileMenuOpen
                ? {
                    backgroundColor: "var(--mustard)",
                    boxShadow: "var(--shadow-xs)",
                  }
                : undefined
            }
          >
            {mobileMenuOpen ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Panel Menu Hamburger untuk Mobile & Tablet (< 1024px) */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Navigasi utama (menu layar kecil)"
          className="lg:hidden"
          style={{
            backgroundColor: "var(--bg-light)",
            borderTop: "1.5px solid var(--border-dark)",
            boxShadow: "0 4px 0px #2d2a26",
          }}
        >
          <div className="mx-auto flex w-full max-w-[1140px] flex-col gap-1.5 px-4 py-3 sm:px-6">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMobileMenu}
                  aria-current={active ? "page" : undefined}
                  className="nav-link w-full justify-between px-3.5 py-2.5 text-[0.9375rem]"
                >
                  <span>{item.label}</span>
                  {active ? (
                    <span
                      className="chip px-2 py-0.5 text-[0.75rem]"
                      style={{ backgroundColor: "var(--surface)" }}
                    >
                      Aktif
                    </span>
                  ) : (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
