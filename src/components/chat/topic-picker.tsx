"use client";

import { useState } from "react";
import {
  MAX_SELECTED_TOPICS,
  OTHER_TOPIC_ID,
  STORY_TOPICS,
} from "@/lib/ai/story-topics";

/**
 * Langkah pertama ruang cerita: pengguna memilih mau cerita soal apa (maks. 2 topik).
 * Topik membantu Lira memakai kartu pengetahuan yang tepat dan mencocokkan psikolog nanti.
 */
export function TopicPicker({
  initialSelected = [],
  onConfirm,
  onCancel,
  confirmLabel = "Mulai cerita",
}: {
  initialSelected?: string[];
  onConfirm: (topics: string[]) => void;
  onCancel?: () => void;
  confirmLabel?: string;
}) {
  const [selected, setSelected] = useState<string[]>(initialSelected);

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((t) => t !== id);
      // "Lainnya" berdiri sendiri; memilih topik lain menghapus "Lainnya".
      if (id === OTHER_TOPIC_ID) return [OTHER_TOPIC_ID];
      const withoutOther = prev.filter((t) => t !== OTHER_TOPIC_ID);
      if (withoutOther.length >= MAX_SELECTED_TOPICS) {
        return [...withoutOther.slice(1), id];
      }
      return [...withoutOther, id];
    });
  };

  return (
    <div
      role="group"
      aria-labelledby="pilih-topik-heading"
      className="flex flex-col gap-3 rounded-2xl p-4"
      style={{
        backgroundColor: "var(--bg-light)",
        border: "1.5px solid var(--border-dark)",
        // Mengisi sisa tinggi panel chat; daftar topik yang di-scroll, bukan seluruh kartu
        flex: "1 1 auto",
        minBlockSize: 0,
      }}
    >
      <div className="shrink-0">
        <p id="pilih-topik-heading" className="text-sm font-bold text-[#2D2A26]">
          Mau cerita soal apa hari ini?
        </p>
        <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
          Pilih 1 atau 2 yang paling dekat. Nanti tetap bebas cerita apa aja.
        </p>
      </div>

      <ul
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        aria-label="Daftar topik cerita"
        style={{
          listStyle: "none",
          padding: "0 4px 0 0",
          margin: 0,
          // Daftar topik di-scroll sendiri agar judul & tombol "Mulai cerita" selalu terlihat
          flex: "1 1 auto",
          minBlockSize: "7rem",
          overflowY: "auto",
          overscrollBehavior: "contain",
        }}
      >
        {STORY_TOPICS.map((topic) => {
          const isOn = selected.includes(topic.id);
          return (
            <li key={topic.id}>
              <button
                type="button"
                aria-pressed={isOn}
                onClick={() => toggle(topic.id)}
                className="w-full rounded-xl px-3 py-2 text-left transition"
                style={{
                  backgroundColor: isOn ? "var(--mint)" : "var(--surface)",
                  border: isOn
                    ? "2px solid var(--border-dark)"
                    : "1px solid rgba(45, 42, 38, 0.25)",
                }}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[0.875rem] font-bold text-[#2D2A26]">
                    {topic.label}
                  </span>
                  {isOn && (
                    <span aria-hidden="true" className="text-xs font-bold">
                      ✓
                    </span>
                  )}
                </span>
                {topic.deskripsi && (
                  <span
                    className="block text-[0.75rem] leading-snug"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {topic.deskripsi}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={selected.length === 0}
          aria-disabled={selected.length === 0}
          onClick={() => onConfirm(selected)}
          className="btn btn-primary btn-sm rounded-full px-4"
        >
          {confirmLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-text text-sm">
            Batal
          </button>
        )}
        {selected.length === 0 && (
          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Pilih minimal satu topik dulu, ya.
          </span>
        )}
      </div>
    </div>
  );
}
