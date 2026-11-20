"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LiraMascot } from "@/components/mascot/lira-mascot";

const SPLASH_DURATION_MS = 2800;
const EXIT_DURATION_MS = 550;

/**
 * Splash screen layar penuh: Lira muncul perlahan, nama aplikasi terbuka
 * kata demi kata, lalu seluruh layar memudar ke beranda.
 * Ketuk di mana saja atau tekan Escape untuk melewati.
 */
export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);
  const timersRef = useRef<number[]>([]);

  const close = useCallback(() => {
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
      aria-label="Memuat Jembatan Curhat"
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
            <span style={{ animationDelay: "0.55s" }}>Jembatan</span>
          </span>{" "}
          <span className="lira-splash-word">
            <span style={{ animationDelay: "0.7s" }}>Curhat</span>
          </span>
        </h1>

        <p className="lira-splash-tagline">
          bersama Lira — <em>a little light along the way</em>
        </p>

        <span aria-hidden="true" className="lira-splash-line">
          <span />
        </span>
      </div>

      <p className="lira-splash-hint">Ketuk untuk lanjut</p>
    </div>
  );
}
