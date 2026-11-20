"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useSessionStore,
  type ClientConnectedUser,
} from "@/store/session-store";
import { Logo } from "./logo";

const BASE_NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/cerita", label: "Cerita" },
  { href: "/layanan", label: "Layanan" },
  { href: "/tentang", label: "Tentang" },
];

const ROLE_DASHBOARD_LINK: Record<
  ClientConnectedUser["role"],
  { href: string; label: string; badge: string }
> = {
  STUDENT: {
    href: "/mahasiswa",
    label: "Dasbor",
    badge: "Mahasiswa",
  },
  COUNSELOR: {
    href: "/counselor",
    label: "Konselor",
    badge: "Konselor",
  },
  ADMIN: {
    href: "/admin",
    label: "Admin",
    badge: "Admin",
  },
};

/**
 * Header navigasi terpadu untuk semua halaman (Hybrid Dual-Mode PRD v1.4):
 * - Baris utama tunggal bebas bungkus (nowrap) di desktop >= 1024px (lg).
 * - Tombol menu Hamburger di bawah 1024px (< lg) yang membuka panel navigasi & pintasan peran.
 * - Tombol Bantuan Krisis F6 selalu terlihat di bar atas (1 ketukan dari halaman mana pun).
 */
export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);
  const connectedUser = useSessionStore((s) => s.connectedUser);
  const setConnectedUser = useSessionStore((s) => s.setConnectedUser);

  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const mobileMenuOpen = openForPath === pathname;

  const headerRef = useRef<HTMLElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: ClientConnectedUser | null } | null) => {
        if (active && data) {
          setConnectedUser(data.user ?? null);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [pathname, setConnectedUser]);

  const toggleMobileMenu = () => {
    setOpenForPath((prev) => (prev === pathname ? null : pathname));
  };

  const closeMobileMenu = () => {
    setOpenForPath(null);
  };

  const handleLogout = async () => {
    closeMobileMenu();
    await fetch("/api/auth/session?action=logout", { method: "DELETE" }).catch(
      () => undefined,
    );
    setConnectedUser(null);
    router.push("/");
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

  const roleNav = connectedUser
    ? ROLE_DASHBOARD_LINK[connectedUser.role]
    : null;
  const desktopNavItems = roleNav
    ? [...BASE_NAV_ITEMS, { href: roleNav.href, label: roleNav.label }]
    : BASE_NAV_ITEMS;

  return (
    <header ref={headerRef} className="site-header">
      <div className="header-row">
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          <Link
            href="/"
            onClick={closeMobileMenu}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[8px] pr-1 font-bold tracking-tight whitespace-nowrap sm:gap-2.5"
            style={{ color: "var(--text-primary)", textDecoration: "none" }}
          >
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]"
              style={{
                backgroundColor: "var(--mustard)",
                color: "var(--text-primary)",
                border: "1.5px solid var(--border-dark)",
                boxShadow: "var(--shadow-xs)",
              }}
            >
              <Logo size={34} />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span
                className="text-[1rem] font-bold tracking-tight whitespace-nowrap sm:text-[1.125rem]"
                style={{ fontFamily: "var(--font-serif-editorial)" }}
              >
                LIRA
              </span>
              <span
                className="truncate text-[0.625rem] font-medium whitespace-nowrap sm:text-[0.6875rem]"
                style={{ color: "var(--text-secondary)" }}
              >
                (A Little Light Along the Way)
              </span>
            </span>
          </Link>

          {connectedUser && roleNav && (
            <span
              className="chip chip-success hidden shrink-0 px-2.5 py-0.5 text-[0.75rem] xl:inline-flex"
              title={connectedUser.name}
            >
              {roleNav.badge}
            </span>
          )}
        </div>

        {/* Navigasi Desktop (>= 1024px) */}
        <nav
          aria-label="Navigasi utama"
          className="ml-auto hidden shrink-0 items-center gap-1 lg:flex"
        >
          {desktopNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className="nav-link shrink-0 whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
          {connectedUser && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="nav-link shrink-0 whitespace-nowrap text-[0.8125rem]"
              title={`Keluar dari akun ${connectedUser.name}`}
            >
              Keluar Akun
            </button>
          )}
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
            <span className="hidden min-[540px]:inline">Bantuan Darurat</span>
            <span className="min-[540px]:hidden">Darurat</span>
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
            {desktopNavItems.map((item) => {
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

            {/* Pintasan Akun Kampus */}
            <div
              className="mt-2 space-y-2 pt-2.5"
              style={{ borderTop: "1px solid var(--line-soft)" }}
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold tracking-wider uppercase text-[#5C564E]">
                  Akun Kampus
                </span>
                {connectedUser && (
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="btn-text !min-h-[32px] !p-0 text-xs"
                  >
                    Keluar
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <Link
                  href="/mahasiswa"
                  onClick={closeMobileMenu}
                  className="btn btn-secondary btn-sm justify-center px-2 py-1.5 text-xs"
                >
                  Mahasiswa
                </Link>
                <Link
                  href="/counselor"
                  onClick={closeMobileMenu}
                  className="btn btn-secondary btn-sm justify-center px-2 py-1.5 text-xs"
                >
                  Konselor
                </Link>
                <Link
                  href="/admin"
                  onClick={closeMobileMenu}
                  className="btn btn-secondary btn-sm justify-center px-2 py-1.5 text-xs"
                >
                  Admin
                </Link>
              </div>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
