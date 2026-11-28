"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LiraMascot } from "@/components/mascot/lira-mascot";

const SPLASH_DURATION_MS = 2200;
const SEEN_KEY = "lira-splash-seen";
const EXIT_DURATION_MS = 550;

/**
 * Splash screen layar penuh: Lira muncul perlahan, nama aplikasi terbuka
 * kata demi kata, lalu seluruh layar memudar ke beranda.
 * Ketuk di mana saja atau tekan Escape untuk melewati.
 *
 * Hanya tampil di beranda dan sekali per sesi tab: skrip kecil di layout menandai
 * `html[data-no-splash]` sebelum cat pertama, sehingga halaman lain tidak tertutup splash.
 */
export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);
  const timersRef = useRef<number[]>([]);

  const close = useCallback(() => {
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* penyimpanan sesi tidak tersedia */
    }
    setClosing(true);
    timersRef.current.push(
      window.setTimeout(() => setVisible(false), EXIT_DURATION_MS),
    );
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    timers.push(window.setTimeout(close, SPLASH_DURATION_MS));

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") close();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [close]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Memuat LIRA (A Little Light Along the Way)"
      onClick={close}
      className={`lira-splash ${closing ? "lira-splash--closing" : ""}`}
    >
      <div aria-hidden="true" className="lira-splash-glow" />

      <div className="lira-splash-stage">
        <div className="lira-splash-mascot">
          <span aria-hidden="true" className="lira-splash-halo" />
          <LiraMascot state="welcome" size={148} decorative />
        </div>

        <h1 className="lira-splash-title">
          <span className="lira-splash-word">
            <span style={{ animationDelay: "0.55s" }}>LIRA</span>
          </span>
        </h1>

        <p className="lira-splash-tagline">
          <em>(A Little Light Along the Way)</em>
        </p>

        <span aria-hidden="true" className="lira-splash-line">
          <span />
        </span>
      </div>

      <p className="lira-splash-hint">Ketuk untuk lanjut</p>
    </div>
  );
}
