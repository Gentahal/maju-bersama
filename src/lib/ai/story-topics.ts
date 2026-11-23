import { DOMAIN_CARDS } from "@/lib/ai/domain-knowledge";

export interface StoryTopic {
  id: string;
  label: string;
  deskripsi: string;
  pembuka: string;
}

/**
 * Urutan topik mengikuti topik curhat yang paling sering muncul pada Gen Z & dewasa muda Indonesia
 * (riset DiRI 2025: pendidikan, percintaan, masa depan, kesehatan, keluarga; I-NAMHS: relasi teman
 * sebaya & keluarga) serta alasan umum orang mencari konseling (relasi, keluarga, pekerjaan).
 */
const TOPIC_ORDER = [
  "relasi_romantis",
  "keluarga",
  "studi",
  "pekerjaan",
  "masa_depan",
  "diri_sendiri",
  "sosial",
  "keuangan",
  "kesehatan",
  "pernikahan",
  "pengasuhan",
  "duka",
];

export const OTHER_TOPIC_ID = "lainnya";

type CardWithTopic = (typeof DOMAIN_CARDS)[number] & {
  topikLabel?: string;
  topikDeskripsi?: string;
  pembuka?: string;
};

export const STORY_TOPICS: StoryTopic[] = [
  ...TOPIC_ORDER.map((id) => DOMAIN_CARDS.find((c) => c.id === id) as CardWithTopic | undefined)
    .filter((c): c is CardWithTopic => Boolean(c))
    .map((c) => ({
      id: c.id,
      label: c.topikLabel ?? c.label,
      deskripsi: c.topikDeskripsi ?? "",
      pembuka: c.pembuka ?? "Oke, ceritain aja pelan-pelan. Aku dengerin.",
    })),
  {
    id: OTHER_TOPIC_ID,
    label: "Lainnya / campur aduk",
    deskripsi: "Belum tahu, atau banyak hal sekaligus",
    pembuka:
      "Nggak apa-apa kalau belum jelas atau banyak yang campur aduk. Mulai dari yang paling kepikiran sekarang aja, ya.",
  },
];

export const MAX_SELECTED_TOPICS = 2;

export function getStoryTopic(id: string): StoryTopic | undefined {
  return STORY_TOPICS.find((t) => t.id === id);
}

/** Pesan pembuka Lira (statis, tanpa menunggu AI) setelah pengguna memilih topik. */
export function buildTopicOpening(topicIds: ReadonlyArray<string>): string {
  const topics = topicIds.map(getStoryTopic).filter(Boolean) as StoryTopic[];
  if (topics.length === 0) return getStoryTopic(OTHER_TOPIC_ID)!.pembuka;
  if (topics.length === 1) return topics[0].pembuka;
  const labels = topics.map((t) => t.label.toLowerCase()).join(" dan ");
  return `Oke, soal ${labels} ya. Kadang dua hal itu saling nyambung. Mulai dari yang paling kepikiran sekarang aja, aku dengerin.`;
}

/** Topik yang merupakan domain pengetahuan (tanpa "lainnya"). */
export function topicsToDomains(topicIds: ReadonlyArray<string>): string[] {
  return topicIds.filter((id) => id !== OTHER_TOPIC_ID && getStoryTopic(id));
}

/** Tambahan system prompt: topik yang dipilih pengguna di awal sesi. */
export function buildTopicAddendum(topicIds: ReadonlyArray<string>): string {
  const labels = topicIds
    .map(getStoryTopic)
    .filter((t): t is StoryTopic => Boolean(t))
    .map((t) => t.label);
  if (labels.length === 0) return "";
  return `

TOPIK YANG DIPILIH PENGGUNA DI AWAL: ${labels.join(", ")}.
- Mulai dari topik ini, tetapi ikuti ke mana pun cerita pengguna mengalir. Jangan memaksa kembali ke topik bila ia ingin membahas hal lain.`;
}
