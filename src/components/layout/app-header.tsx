"use client";

import { useEffect, useRef, useState } from "react";
import { homePathForRole } from "@/lib/auth/paths";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useSessionStore,
  type ClientConnectedUser,
} from "@/store/session-store";
import { LiraMascot } from "@/components/mascot/lira-mascot";

const SECTION_NAV_ITEMS = [
  { href: "/#cara-kerja", id: "cara-kerja", label: "Cara kerja" },
  { href: "/#mengenal", id: "mengenal", label: "Mengenal LIRA" },
  { href: "/#ekspresi", id: "ekspresi", label: "Ekspresi" },
  { href: "/#keamanan", id: "keamanan", label: "Keamanan" },
];

const ROLE_DASHBOARD_LINK: Record<
  ClientConnectedUser["role"],
  { href: string; label: string; badge: string }
> = {
  STUDENT: {
    href: "/dasbor",
    label: "Dasbor",
    badge: "Pengguna",
  },
  COUNSELOR: {
    href: "/counselor",
    label: "Psikolog / Konselor",
    badge: "Psikolog / Konselor",
  },
  ADMIN: {
    href: "/admin",
    label: "Admin",
    badge: "Admin",
  },
};

/**
 * Header navigasi editorial LIRA:
 * - Kiri: Maskot Lira + wordmark serif "LIRA".
 * - Tengah: Tautan langsung ke section landing page (Cara kerja, Mengenal LIRA, Ekspresi, Keamanan).
 * - Kanan: Tombol peach "Butuh bantuan segera?" (F6) + tombol mustard "Mulai bercerita".
 */
export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const setHelpOpen = useSessionStore((s) => s.setEmergencyDialogOpen);
  const connectedUser = useSessionStore((s) => s.connectedUser);
  const clearAllData = useSessionStore((s) => s.clearAllData);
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
    // Bersihkan juga isi percakapan di memori tab saat keluar.
    clearAllData();
    router.push("/");
  };

  const handleSectionNavigate = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    closeMobileMenu();
    if (pathname === "/") {
      const target = document.getElementById(sectionId);
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.replaceState(null, "", `/#${sectionId}`);
      }
    }
  };

  const handleStartStory = () => {
    closeMobileMenu();
    // Tanpa mode tamu: /cerita dilindungi proxy (belum masuk → /masuk, psikolog/admin → dasbornya).
    router.push(connectedUser ? homePathForRole(connectedUser.role) : "/daftar");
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

  return (
    <header ref={headerRef} className="site-header">
      <div className="header-row">
        {/* Kiri: Maskot Lira + Wordmark LIRA */}
        <div className="flex min-w-0 shrink-0 items-center gap-3">
          <Link
            href="/"
            onClick={(e) => {
              closeMobileMenu();
              if (pathname === "/") {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            aria-label="LIRA — beranda"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-[8px] pr-1 whitespace-nowrap"
            style={{ color: "var(--text-primary)", textDecoration: "none" }}
          >
            <LiraMascot state="welcome" size={44} animated={false} decorative />
            <span
              className="text-[1.625rem] leading-none font-semibold tracking-[2px] sm:text-[1.875rem]"
              style={{ fontFamily: "var(--font-serif-editorial)" }}
            >
              LIRA
            </span>
          </Link>

          {connectedUser && roleNav && (
            <Link
              href={roleNav.href}
              className="chip chip-success hidden shrink-0 px-2.5 py-1 text-[0.75rem] xl:inline-flex"
              title={`Buka dasbor ${roleNav.badge} (${connectedUser.name})`}
            >
              {roleNav.badge}
            </Link>
          )}
        </div>

        {/* Tengah: Navigasi Section Desktop (>= 1024px) */}
        <nav
          aria-label="Navigasi utama"
          className="hidden shrink-0 items-center gap-5 lg:flex xl:gap-7"
        >
          {SECTION_NAV_ITEMS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onClick={(e) => handleSectionNavigate(e, item.id)}
              className="nav-section-link shrink-0 whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
          {!connectedUser && (
            <Link href="/masuk" className="nav-section-link shrink-0 whitespace-nowrap">
              Masuk
            </Link>
          )}
          {connectedUser && roleNav && (
            <>
              <Link
                href={roleNav.href}
                aria-current={pathname === roleNav.href ? "page" : undefined}
                className="nav-section-link shrink-0 whitespace-nowrap xl:hidden"
              >
                {roleNav.label}
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="nav-section-link shrink-0 whitespace-nowrap text-[0.875rem]"
                title={`Keluar dari akun ${connectedUser.name}`}
              >
                Keluar
              </button>
            </>
          )}
        </nav>

        {/* Kanan: Butuh bantuan segera? (Peach Pill) + Mulai bercerita (Mustard CTA) + Hamburger Mobile */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
          <button
            type="button"
            onClick={() => {
              closeMobileMenu();
              setHelpOpen(true);
            }}
            aria-haspopup="dialog"
            className="btn btn-help min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[0.8125rem] sm:px-[18px] sm:text-[0.875rem]"
          >
            <span className="hidden min-[440px]:inline">
              Butuh bantuan segera?
            </span>
            <span className="min-[440px]:hidden">Bantuan segera</span>
          </button>

          <button
            type="button"
            onClick={handleStartStory}
            className="btn btn-primary hidden min-h-[48px] shrink-0 whitespace-nowrap rounded-2xl px-5 py-2.5 text-[0.9375rem] font-semibold sm:inline-flex sm:px-6 sm:text-base"
          >
            Mulai bercerita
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
          <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-1.5 px-4 py-3 sm:px-6">
            {SECTION_NAV_ITEMS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={(e) => handleSectionNavigate(e, item.id)}
                className="nav-link w-full justify-between px-3.5 py-2.5 text-[0.9375rem]"
              >
                <span>{item.label}</span>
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
              </Link>
            ))}

            <button
              type="button"
              onClick={handleStartStory}
              className="btn btn-primary mt-1.5 min-h-[46px] w-full rounded-xl text-[0.9375rem] font-semibold sm:hidden"
            >
              Mulai bercerita
            </button>

            <div
              className="mt-2 flex flex-wrap gap-2 pt-2.5"
              style={{ borderTop: "1px solid var(--line-soft)" }}
            >
              <Link
                href="/layanan"
                onClick={closeMobileMenu}
                className="btn btn-secondary btn-sm flex-1 justify-center text-xs"
              >
                Layanan
              </Link>
              <Link
                href="/tentang"
                onClick={closeMobileMenu}
                className="btn btn-secondary btn-sm flex-1 justify-center text-xs"
              >
                Tentang &amp; privasi
              </Link>
            </div>

            {/* Pintasan Akun Terhubung */}
            <div
              className="mt-2 space-y-2 pt-2.5"
              style={{ borderTop: "1px solid var(--line-soft)" }}
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold tracking-wider uppercase text-[#5C564E]">
                  Dasbor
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
                  href="/dasbor"
                  onClick={closeMobileMenu}
                  className="btn btn-secondary btn-sm justify-center px-2 py-1.5 text-xs"
                >
                  Pengguna
                </Link>
                <Link
                  href="/counselor"
                  onClick={closeMobileMenu}
                  title="Dasbor psikolog"
                  className="btn btn-secondary btn-sm justify-center px-2 py-1.5 text-xs"
                >
                  Psikolog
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
