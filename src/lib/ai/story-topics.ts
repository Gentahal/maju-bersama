import { DOMAIN_CARDS, detectLifeDomains } from "@/lib/ai/domain-knowledge";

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

/**
 * Tambahan system prompt soal topik. Topik pilihan hanya titik mulai; bila isi cerita
 * membahas hal lain, Lira mengikuti cerita pengguna dan tidak menyeretnya kembali ke topik awal.
 */
export function buildTopicAddendum(
  topicIds: ReadonlyArray<string>,
  resolution?: ConversationTopicResolution,
): string {
  const labels = topicIds
    .map(getStoryTopic)
    .filter((t): t is StoryTopic => Boolean(t))
    .map((t) => t.label);
  if (labels.length === 0) return "";

  if (resolution?.topicMismatch && resolution.suggestedTopic) {
    const actual = getStoryTopic(resolution.suggestedTopic)?.label ?? resolution.suggestedTopic;
    return `

TOPIK: Pengguna awalnya memilih "${labels.join(", ")}", tetapi ceritanya sekarang tentang "${actual}".
- Ikuti cerita pengguna tentang "${actual}". JANGAN mengaitkan atau menanyakan "${labels.join(", ")}" kecuali pengguna sendiri yang mengaitkannya.`;
  }

  return `

TOPIK YANG DIPILIH PENGGUNA DI AWAL: ${labels.join(", ")} (hanya titik mulai, bukan batasan).
- Tanggapi isi pesan terakhir pengguna apa adanya. Jangan berasumsi orang atau situasi yang disebut pengguna terkait topik ini bila pengguna tidak mengatakannya (mis. "dia" belum tentu anggota keluarga).
- Kalau cerita bergeser ke hal lain, ikuti pengguna.`;
}

export interface ConversationTopicResolution {
  /** Domain untuk kartu pengetahuan, ringkasan, & pencocokan psikolog (maks. 3), urut prioritas. */
  domains: string[];
  /** Cerita pengguna jelas membahas hal lain di luar topik yang dipilih. */
  topicMismatch: boolean;
  /** Topik yang terdeteksi dari isi cerita (untuk saran "ganti topik"). */
  suggestedTopic: string | null;
}

/**
 * Isi cerita pengguna selalu menang atas topik yang dipilih di awal.
 * Urutan prioritas: domain di pesan terakhir → domain di seluruh cerita → topik pilihan
 * (topik pilihan hanya dipakai bila ceritanya belum menyebut domain apa pun atau memang sama).
 */
export function resolveConversationTopics(
  userTexts: ReadonlyArray<string>,
  chosenTopicIds: ReadonlyArray<string>,
): ConversationTopicResolution {
  const chosen = topicsToDomains(chosenTopicIds);
  const lastText = userTexts.length > 0 ? [userTexts[userTexts.length - 1]] : [];
  const latest = detectLifeDomains(lastText, 2);
  const overall = detectLifeDomains(userTexts, 3);
  const detected = Array.from(new Set([...latest, ...overall]));

  const topicMismatch =
    chosen.length > 0 &&
    detected.length > 0 &&
    !detected.some((d) => chosen.includes(d));

  const domains = (
    detected.length === 0
      ? chosen
      : [...detected, ...chosen.filter((c) => detected.includes(c))]
  );

  return {
    domains: Array.from(new Set(domains)).slice(0, 3),
    topicMismatch,
    suggestedTopic: topicMismatch ? detected[0] : null,
  };
}
