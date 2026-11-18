"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useSessionStore } from "@/store/session-store";
import { TOTAL_QUESTIONS } from "@/components/chat/depth-indicator";

/**
 * DESIGN 4.1 & 5.4 — satu-satunya kontrol kedalaman adalah atribut
 * `data-depth` pada <html>. Rumus: depth = min(4, 1 + floor(3 * terjawab / total)).
 * Saat hasil tampil dan di semua layar sesudahnya, latar naik ke depth-0.
 */
export function DepthSync() {
  const pathname = usePathname();
  const stage = useSessionStore((s) => s.stage);
  const messages = useSessionStore((s) => s.messages);

  const answered = messages.filter((m) => m.role === "user").length;
  const inChat = pathname === "/cerita" && stage === "chat";
  const depth = inChat
    ? Math.min(4, 1 + Math.floor((3 * answered) / TOTAL_QUESTIONS))
    : 0;

  useEffect(() => {
    document.documentElement.dataset.depth = String(depth);
  }, [depth]);

  return null;
}
