import type { SupportNeedValue } from "./store";

/**
 * Isi pesan WhatsApp dari Lira. Sengaja tidak memuat detail cerita pengguna
 * (pesan bisa terbaca orang lain di layar kunci) dan selalu memberi jalan ke bantuan krisis.
 */
export function buildOtpMessage(code: string): string {
  return [
    `Kode verifikasi LIRA kamu: *${code}*`,
    "Berlaku 10 menit. Jangan bagikan kode ini ke siapa pun.",
  ].join("\n");
}

export function buildFollowUpMessage(params: {
  name: string;
  supportNeed: SupportNeedValue;
  link: string;
}): string {
  const firstName = params.name.trim().split(/\s+/)[0] || "kamu";
  const opening =
    params.supportNeed === "solusi" || params.supportNeed === "seimbang"
      ? "Kemarin kita sempat cari jalan keluar bareng. Gimana kabarmu hari ini, apakah langkah-langkahnya terbantu?"
      : "Kemarin kamu sempat cerita ke aku. Gimana kabarmu hari ini?";

  return [
    `Hai ${firstName}, ini Lira 🌱`,
    opening,
    "Kalau sudah membaik, aku ikut senang. Kalau masih bingung atau masih sama aja, cerita lagi sama aku ya, pelan-pelan:",
    params.link,
    "",
    "Kalau kamu sedang merasa tidak aman, hubungi 119 ext. 8 sekarang.",
    "Pengingat ini bisa kamu matikan kapan saja di dasbor LIRA.",
  ].join("\n");
}
