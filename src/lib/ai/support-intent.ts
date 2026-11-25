import type { SupportNeed } from "@/lib/schemas/triage";

/**
 * Deteksi niat pengguna soal "didengar" vs "butuh saran" per pesan (aturan tetap, tanpa AI).
 * Pilihan awal pengguna hanya titik mulai: bila di tengah cerita ia meminta jalan keluar,
 * Lira boleh beralih membantu, dan bila ia minta didengarkan saja, Lira kembali mendengar.
 */
export type SolutionIntent = "explicit" | "soft" | "listen_only" | "none";

const LISTEN_ONLY = [
  /\b(di)?dengerin\s+(aja|saja|dulu)\b/i,
  /\b(di)?dengarkan\s+(saja|dulu)\b/i,
  /\bcukup\s+(di)?(dengerin|dengar|denger)/i,
  /\bcuma\s+(pengen|ingin|mau)\s+(cerita|curhat|didengar|didengerin)/i,
  /\b(nggak|ga|gak|tidak|jangan)\s+(usah|perlu|butuh)?\s*(kasih\s+|beri\s+|ngasih\s+)?(saran|solusi|nasihat|nasehat)/i,
  /\bbelum\s+(butuh|perlu|mau)\s+(saran|solusi)/i,
];

const EXPLICIT_SOLUTION = [
  /\bsolusi(nya)?\b/i,
  /\bsaran(nya)?\b/i,
  /\bjalan\s+keluar\b/i,
  /\b(gimana|bagaimana)\s+cara(nya)?\b/i,
  /\bcara\s+(ngatasi|mengatasi|menghadapi|ngadepin|menyelesaikan|nyelesaiin)/i,
  /\b(ngatasi|mengatasi|menghadapi|ngadepin)nya\s+(gimana|bagaimana)/i,
  /\bbantu(in)?\s+(aku\s+)?(cari|pikir|mikir|nentuin|menentukan)/i,
  /\b(kasih|beri|ngasih)\s+(tau|tahu)?\s*(aku\s+)?(langkah|cara|saran|solusi)/i,
  /\blangkah(nya)?\s+(apa|selanjutnya|yang)/i,
];

/** "harus gimana" dengan nada bingung ("bingung harus gimana") baru sinyal samar, bukan permintaan jelas. */
const HARUS_GIMANA = /\bharus\s+(gimana|bagaimana|ngapain|apa|aku\s+apain|ngelakuin)/i;
const CONFUSION = /\b(bingung|nggak\s+tau|gak\s+tau|ga\s+tau|gatau|tidak\s+tahu)\b/i;

const SOFT_SOLUTION = [
  /\b(gimana|bagaimana)\s+(ya|dong|sih)\b/i,
  /\bbingung\s+(harus|mau|banget\s+harus)/i,
  /\benaknya\b/i,
  /\bapa\s+yang\s+(bisa|harus|sebaiknya)\s+(aku\s+)?(lakuin|lakukan|dilakuin|dilakukan)/i,
  /\bsebaiknya\s+(aku\s+)?(gimana|bagaimana|apa)/i,
];

export function detectSolutionIntent(text: string): SolutionIntent {
  const t = text.trim();
  if (!t) return "none";
  if (LISTEN_ONLY.some((re) => re.test(t))) return "listen_only";
  if (EXPLICIT_SOLUTION.some((re) => re.test(t))) return "explicit";
  if (HARUS_GIMANA.test(t)) return CONFUSION.test(t) ? "soft" : "explicit";
  if (SOFT_SOLUTION.some((re) => re.test(t))) return "soft";
  return "none";
}

export interface EffectiveNeed {
  need: SupportNeed;
  intent: SolutionIntent;
  /** true bila kebutuhan berubah dari pilihan awal pada giliran ini. */
  switched: boolean;
}

/**
 * Kebutuhan efektif untuk satu giliran:
 * - minta didengar saja  → "didengar"
 * - minta saran jelas    → "seimbang" (dengar sambil membantu), kecuali sudah "solusi"
 * - sinyal samar         → tidak berubah (Lira menawarkan, tidak langsung memberi saran)
 */
export function resolveEffectiveNeed(
  selected: SupportNeed | undefined,
  latestUserMessage: string,
): EffectiveNeed {
  const current: SupportNeed = selected ?? "belum_jelas";
  const intent = detectSolutionIntent(latestUserMessage);

  if (intent === "listen_only" && current !== "didengar") {
    return { need: "didengar", intent, switched: true };
  }
  if (intent === "explicit" && (current === "didengar" || current === "belum_jelas")) {
    return { need: "seimbang", intent, switched: true };
  }
  return { need: current, intent, switched: false };
}
