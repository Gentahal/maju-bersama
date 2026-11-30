/**
 * Penjaga balasan: sebagian penyedia/agen (mis. runtime agen) mengembalikan pesan galat sebagai
 * isi chat dengan status 200. Tanpa penjaga ini, teks seperti "API key not valid" atau
 * "run `hermes doctor`" tampil sebagai ucapan Lira kepada pengguna (dan ikut dibacakan).
 * Pola sengaja spesifik ke bahasa infrastruktur agar balasan normal tidak salah terblokir.
 */
const PROVIDER_ERROR_PATTERNS: ReadonlyArray<RegExp> = [
  /provider said/i,
  /hermes doctor/i,
  /\/new\b[^.\n]*\/model\b/i,
  /rejected this request/i,
  /model didn'?t answer/i,
  /api key (is )?(not valid|invalid|missing|expired)/i,
  /(invalid_argument|api_key_invalid|resource_exhausted|permission_denied|unauthenticated)\b/i,
  /"error"\s*:\s*\{/,
  /\bHTTP\s*[45]\d\d\b/,
  /\[(400|401|403|404|429|500|502|503)\]\s*:/,
  /^\s*(error|exception|traceback)\b[\s:]/i,
  /rate limit(ed)? (exceeded|reached)|quota (exceeded|exhausted)/i,
  /googleapis\.com|api\.groq\.com|openrouter\.ai\/api/i,
];

export function looksLikeProviderError(text: string): boolean {
  const sample = text.trim().slice(0, 1200);
  if (!sample) return false;
  return PROVIDER_ERROR_PATTERNS.some((pattern) => pattern.test(sample));
}

/** Pesan ramah pengganti bila balasan ternyata galat penyedia. */
export const FRIENDLY_AI_UNAVAILABLE =
  "Maaf, Lira lagi kesulitan membalas sekarang. Ceritamu tidak hilang. Coba kirim lagi sebentar lagi ya.";
