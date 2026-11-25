"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { stopLiraSpeech } from "@/lib/audio/lira-voice";

/**
 * Menghentikan suara Lira setiap kali pengguna pindah halaman, agar maskot
 * di satu halaman tidak terus berbicara setelah pengguna berada di halaman lain
 * (mis. landing → cerita, atau cerita → dasbor).
 *
 * Wajib dirender SEBELUM isi halaman di layout: efek saudara berjalan berurutan,
 * sehingga suara dihentikan dulu baru halaman baru boleh mulai berbicara.
 */
export function VoiceRouteGuard() {
  const pathname = usePathname();

  useEffect(() => {
    stopLiraSpeech();
  }, [pathname]);

  useEffect(() => {
    const stop = () => stopLiraSpeech();
    window.addEventListener("pagehide", stop);
    return () => window.removeEventListener("pagehide", stop);
  }, []);

  return null;
}
