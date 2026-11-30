/**
 * Frasa sapaan tetap yang boleh diputar siapa pun (termasuk pengunjung yang belum masuk),
 * agar suara Lira di beranda dan onboarding memakai suara neural yang sama dengan di dalam aplikasi.
 * Teks bebas tetap wajib login supaya kuota gratis Azure tidak bisa dikuras orang asing.
 * Dipakai bersama oleh komponen klien dan /api/tts agar teksnya tidak pernah berbeda.
 */
export const LANDING_GREETING =
  "Halo, aku Lira! Kamu tidak harus memahami semuanya sekaligus. Yuk cerita pelan-pelan bareng aku.";
export const ONBOARDING_CAPTION_GUEST = "Halo, aku Lira. Daftar dulu, lalu kita ngobrol.";
export const ONBOARDING_CAPTION_SIGNED_IN = "Siap lanjut kapan saja.";

/** Emosi yang dipakai frasa publik; selain ini dipaksa ke "welcome" agar cache tidak membengkak. */
export const PUBLIC_VOICE_EMOTIONS: ReadonlySet<string> = new Set(["welcome", "safe"]);

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

const PUBLIC_PHRASES: ReadonlySet<string> = new Set(
  [LANDING_GREETING, ONBOARDING_CAPTION_GUEST, ONBOARDING_CAPTION_SIGNED_IN].map(normalize),
);

export function isPublicVoicePhrase(text: string): boolean {
  return PUBLIC_PHRASES.has(normalize(text));
}

export function clampPublicEmotion(emotion: string | undefined): string {
  return emotion && PUBLIC_VOICE_EMOTIONS.has(emotion) ? emotion : "welcome";
}
