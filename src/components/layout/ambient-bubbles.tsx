"use client";

import { useEffect, useState } from "react";

/**
 * DESIGN 10 — gelembung latar (P1).
 * Hanya beranda dan layar hasil, maksimal 6, opasitas ≤ 0,10, naik 20–40 detik.
 * Berhenti saat tab tidak aktif dan tidak tampil dengan reduce motion
 * (ditangani lewat CSS).
 */
const BUBBLES = [
  { left: "8%", size: 34, duration: 34, delay: 0 },
  { left: "24%", size: 18, duration: 26, delay: 6 },
  { left: "43%", size: 46, duration: 40, delay: 12 },
  { left: "62%", size: 22, duration: 28, delay: 3 },
  { left: "78%", size: 38, duration: 36, delay: 18 },
  { left: "91%", size: 14, duration: 24, delay: 9 },
];

export function AmbientBubbles() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  if (!visible) return null;

  return (
    <div className="bubbles" aria-hidden="true">
      {BUBBLES.map((bubble, index) => (
        <span
          key={index}
          style={{
            left: bubble.left,
            width: bubble.size,
            height: bubble.size,
            animationDuration: `${bubble.duration}s`,
            animationDelay: `${bubble.delay}s`,
            ["--bubble-opacity" as string]: 0.09,
          }}
        />
      ))}
    </div>
  );
}
