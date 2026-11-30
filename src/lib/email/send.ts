/**
 * Pengiriman email transaksional (reset sandi, verifikasi).
 * - Resend (https://resend.com) bila RESEND_API_KEY dan EMAIL_FROM terisi.
 * - Selain itu: tulis ke konsol server (pengembangan lokal). Di produksi tanpa penyedia, mengembalikan gagal.
 */
export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
}

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

export async function sendEmail(mail: OutgoingEmail): Promise<{ ok: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (apiKey && from) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        console.warn(`[email] Resend menolak pengiriman (${res.status}).`);
        return { ok: false };
      }
      return { ok: true };
    } catch (error) {
      console.warn("[email] Gagal menghubungi Resend:", (error as Error).message);
      return { ok: false };
    }
  }

  // EMAIL_PROVIDER=console: pilihan eksplisit untuk uji (tautan dicetak ke log server), aman di mode apa pun.
  if (process.env.NODE_ENV === "production" && process.env.EMAIL_PROVIDER !== "console") {
    console.warn("[email] Penyedia email belum dikonfigurasi (RESEND_API_KEY dan EMAIL_FROM).");
    return { ok: false };
  }
  // Mode pengembangan: cetak ke konsol agar tautan bisa dibuka manual.
  console.info(`[email:dev] Kepada: ${mail.to}\n${mail.subject}\n${mail.text}`);
  return { ok: true };
}

const BRAND = "LIRA";

export function buildResetEmail(name: string, link: string): { subject: string; text: string } {
  return {
    subject: `${BRAND}: atur ulang kata sandimu`,
    text: `Halo ${name || "kamu"},\n\nKami menerima permintaan untuk mengatur ulang kata sandi akun ${BRAND}-mu. Buka tautan ini (berlaku 30 menit, hanya bisa dipakai sekali):\n\n${link}\n\nKalau bukan kamu yang meminta, abaikan saja email ini. Kata sandimu tidak berubah.\n\n- Tim ${BRAND}`,
  };
}

export function buildVerifyEmail(name: string, link: string): { subject: string; text: string } {
  return {
    subject: `${BRAND}: verifikasi emailmu`,
    text: `Halo ${name || "kamu"},\n\nSelamat datang di ${BRAND}. Verifikasi emailmu lewat tautan ini (berlaku 3 hari):\n\n${link}\n\nKalau kamu tidak mendaftar di ${BRAND}, abaikan email ini.\n\n- Tim ${BRAND}`,
  };
}

/** Alamat dasar untuk tautan di email: APP_URL bila ada, selain itu origin permintaan. */
export function appBaseUrl(origin: string): string {
  return (process.env.APP_URL?.trim() || origin).replace(/\/+$/, "");
}
