"use client";

import { getStoryTopic } from "@/lib/ai/story-topics";

/**
 * Saran ringan saat isi cerita jelas berbeda dari topik yang dipilih di awal.
 * Tidak menghalangi percakapan: Lira tetap mengikuti cerita pengguna apa pun pilihannya.
 */
export function TopicShiftHint({
  suggestedTopic,
  currentTopics,
  onSwitch,
  onDismiss,
}: {
  suggestedTopic: string;
  currentTopics: ReadonlyArray<string>;
  onSwitch: () => void;
  onDismiss: () => void;
}) {
  const suggested = getStoryTopic(suggestedTopic)?.label ?? suggestedTopic;
  const current = currentTopics
    .map((id) => getStoryTopic(id)?.label ?? id)
    .join(", ");

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-3 py-2 text-xs"
      style={{
        backgroundColor: "var(--bg-light)",
        border: "1px solid rgba(45, 42, 38, 0.25)",
      }}
    >
      <span className="text-[#2D2A26]">
        Kayaknya kamu lagi cerita soal <strong>{suggested}</strong>, bukan{" "}
        {current}.
      </span>
      <span className="flex gap-2">
        <button
          type="button"
          onClick={onSwitch}
          className="btn btn-secondary btn-sm rounded-full px-3 py-1 text-xs"
        >
          Ganti ke {suggested}
        </button>
        <button type="button" onClick={onDismiss} className="btn-text text-xs">
          Biarkan
        </button>
      </span>
    </div>
  );
}
