"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ClientConnectedUser } from "@/store/session-store";
import { ROLE_NAV } from "./role-nav";

interface ProfileMenuProps {
  user: ClientConnectedUser;
  onLogout: () => void | Promise<void>;
}

/**
 * Ikon profil di topbar untuk pengguna yang sudah masuk.
 * Klik membuka pilihan: ke dasbor sesuai peran, atau keluar.
 */
export function ProfileMenu({ user, onLogout }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const nav = ROLE_NAV[user.role];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu profil ${user.name}`}
        title={user.name}
        className="btn btn-secondary inline-flex h-11 w-11 items-center justify-center rounded-full p-0"
        style={open ? { backgroundColor: "var(--mustard)" } : undefined}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Menu profil"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-xl"
          style={{
            backgroundColor: "var(--bg-light)",
            border: "1.5px solid var(--border-dark)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <div
            className="px-4 py-3"
            style={{ borderBottom: "1px solid var(--line-soft)" }}
          >
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p
              className="truncate text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              {nav.badge}
            </p>
          </div>
          <div className="flex flex-col p-1.5">
            <Link
              href={nav.dashboard.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="nav-link w-full justify-start px-3 py-2.5 text-[0.9375rem]"
            >
              {nav.dashboard.label}
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void onLogout();
              }}
              className="nav-link w-full justify-start px-3 py-2.5 text-left text-[0.9375rem]"
            >
              Keluar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
