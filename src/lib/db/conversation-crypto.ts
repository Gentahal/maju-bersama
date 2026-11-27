import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/**
 * Enkripsi isi riwayat cerita (AES-256-GCM) sebelum masuk basis data.
 * Kunci diturunkan lewat HKDF dari CONVERSATION_ENC_KEY, atau SESSION_SECRET bila tidak diisi.
 * Penting: mengganti kunci membuat riwayat lama tidak bisa dibuka lagi, jadi isi
 * CONVERSATION_ENC_KEY tersendiri agar rotasi SESSION_SECRET tidak merusak riwayat.
 */

const VERSION = "v1";

function keyMaterial(): string {
  const dedicated = process.env.CONVERSATION_ENC_KEY?.trim();
  if (dedicated) return dedicated;
  const session = process.env.SESSION_SECRET?.trim();
  if (session) return session;
  if (process.env.NODE_ENV === "production") {
    throw new Error("CONVERSATION_ENC_KEY atau SESSION_SECRET wajib diisi di produksi.");
  }
  return "lira-dev-only-conversation-key-not-for-production";
}

function deriveKey(): Buffer {
  return Buffer.from(
    hkdfSync("sha256", keyMaterial(), "lira-conversation-salt", "lira-conversation-v1", 32),
  );
}

export function encryptText(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveKey(), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64"), tag.toString("base64"), body.toString("base64")].join(":");
}

/** Mengembalikan null bila format salah, kunci berbeda, atau data rusak. */
export function decryptText(encoded: string): string | null {
  try {
    const [version, iv, tag, body] = encoded.split(":");
    if (version !== VERSION || !iv || !tag || !body) return null;
    const decipher = createDecipheriv("aes-256-gcm", deriveKey(), Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(body, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}
