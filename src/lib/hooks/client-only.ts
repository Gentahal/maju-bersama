"use client";

import { useSyncExternalStore } from "react";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Bernilai false saat prerender/server dan true setelah hidrasi.
 * Dipakai untuk membaca hal yang hanya ada di klien (jam sekarang,
 * query string) tanpa memicu ketidakcocokan hidrasi atau memblokir
 * prerender (DESIGN 13).
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
}

const subscribeToHistory = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};

/** Membaca satu parameter query tanpa memaksa halaman menjadi dinamis. */
export function useQueryParam(name: string): string | null {
  return useSyncExternalStore(
    subscribeToHistory,
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  );
}
