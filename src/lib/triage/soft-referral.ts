import type { TriageResult } from "@/lib/schemas/triage";

export interface SoftReferralCopy {
  /** Meminta izin dulu (Motivational Interviewing: elicit). */
  heading: string;
  /** Informasi yang menormalkan, tanpa melabeli (provide). */
  body: string;
  /** Mengembalikan keputusan ke pengguna (elicit). */
  question: string;
  acceptLabel: string;
  deferLabel: string;
  /** Ditampilkan setelah pengguna memilih "nanti dulu". */
  deferredNote: string;
}

/**
 * Rujukan halus di akhir ringkasan (PRD v1.6). Disusun mengikuti pola
 * elicit–provide–elicit Motivational Interviewing agar tidak terasa menghakimi:
 * minta izin → normalisasi tanpa label → pengguna yang memutuskan.
 * Tidak memakai kata "butuh penanganan", "harus", "parah", atau istilah klinis.
 */
export function buildSoftReferral(result: TriageResult): SoftReferralCopy {
  const longDuration =
    result.sinyal_terdeteksi.durasi_kategori === "dua_minggu_atau_lebih";
  const asksForPro = result.sinyal_terdeteksi.meminta_profesional;

  let body: string;
  if (asksForPro) {
    body =
      "Tadi kamu sempat bilang ingin ngobrol dengan psikolog. Itu langkah yang berani. Lira bisa bantu menyiapkan ceritamu supaya kamu nggak perlu mengulang dari awal.";
  } else if (result.jenis_stres === "eustress") {
    body = longDuration
      ? "Kamu lagi menghadapi tantangan yang cukup panjang, dan kedengarannya mulai menguras tenagamu. Ngobrol dengan psikolog bisa bantu kamu menjaga ritme supaya semangatnya nggak habis di tengah jalan."
      : "Kamu lagi menghadapi tantangan yang cukup besar. Ngobrol dengan psikolog bisa bantu kamu menjaga ritme supaya semangatnya nggak habis di tengah jalan.";
  } else {
    body = longDuration
      ? "Dari ceritamu, beban ini sudah kamu bawa cukup lama, dan sering sendirian. Ngobrol dengan psikolog bukan berarti kamu lemah atau masalahmu \"parah\". Banyak orang melakukannya untuk hal seperti ini, supaya ada yang ikut memikul."
      : "Dari ceritamu, yang kamu rasakan sekarang cukup berat. Ngobrol dengan psikolog bukan berarti kamu lemah. Banyak orang melakukannya untuk hal seperti ini, supaya ada yang ikut memikul.";
  }

  return {
    heading: "Boleh aku kasih satu saran lagi?",
    body,
    question: "Kalau kamu mau, Lira bisa siapkan ceritamu dan bantu pilih psikolog yang cocok. Gimana menurutmu?",
    acceptLabel: "Boleh, siapkan ceritaku",
    deferLabel: "Nanti dulu",
    deferredNote:
      "Oke, nggak apa-apa. Kalau suatu saat kamu berubah pikiran, tombolnya ada di sini.",
  };
}
