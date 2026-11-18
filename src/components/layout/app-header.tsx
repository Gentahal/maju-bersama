"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSessionStore } from "@/store/session-store";

const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/cerita", label: "Percakapan" },
  { href: "/layanan", label: "Peta Layanan" },
  { href: "/tentang", label: "Tentang & Privasi" },
];

export function AppHeader() {
  const pathname = usePathname();
  const clearAllData = useSessionStore((s) => s.clearAllData);
  const messageCount = useSessionStore((s) => s.messages.length);
  const hasConsented = useSessionStore((s) => s.hasConsented);

  const hasActiveSessionData = hasConsented || messageCount > 1;

  return (
    <header className="sticky top-0 z-30 border-b border-sky-200/15 bg-[#07131f]/88 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-2 py-1 text-base font-semibold tracking-tight text-slate-100 hover:text-amber-300"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-300/30 bg-sky-950/80 text-sky-300"
            >
              ~
            </span>
            <span>Jembatan Curhat</span>
          </Link>
          <span className="hidden rounded-full border border-sky-300/25 bg-sky-950/60 px-2.5 py-0.5 text-xs font-medium text-sky-200 sm:inline-block">
            Mode Tamu · Tanpa Akun
          </span>
        </div>

        <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-[44px] items-center rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border border-amber-400/40 bg-amber-400/15 text-amber-200"
                    : "text-slate-200 hover:bg-slate-800/70 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {hasActiveSessionData && (
            <button
              type="button"
              onClick={clearAllData}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-600/80 bg-slate-900/80 px-3 py-2 text-sm font-medium text-slate-200 hover:border-rose-400/60 hover:text-rose-200"
            >
              Hapus semua data
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
