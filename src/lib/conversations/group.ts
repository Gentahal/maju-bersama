import type { ConversationSummary } from "@/lib/schemas/conversation";

export interface ConversationGroup {
  label: string;
  items: ConversationSummary[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Awal hari (waktu setempat) dari sebuah tanggal. */
function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Mengelompokkan riwayat seperti Claude dan Gemini: Hari ini, Kemarin, 7 hari terakhir,
 * 30 hari terakhir, lalu lebih lama. Urutan di dalam kelompok tetap terbaru dulu.
 */
export function groupConversations(
  items: ReadonlyArray<ConversationSummary>,
  now: Date,
): ConversationGroup[] {
  const today = startOfDay(now);
  const buckets: ConversationGroup[] = [
    { label: "Hari ini", items: [] },
    { label: "Kemarin", items: [] },
    { label: "7 hari terakhir", items: [] },
    { label: "30 hari terakhir", items: [] },
    { label: "Lebih lama", items: [] },
  ];

  for (const item of items) {
    const day = startOfDay(new Date(item.updatedAt));
    const diff = Math.round((today - day) / DAY_MS);
    const index = diff <= 0 ? 0 : diff === 1 ? 1 : diff <= 7 ? 2 : diff <= 30 ? 3 : 4;
    buckets[index].items.push(item);
  }
  return buckets.filter((b) => b.items.length > 0);
}
