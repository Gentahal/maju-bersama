// Membuat tautan masuk untuk juri (kedaluwarsa otomatis). Pakai:
//   pnpm judge:link [jam=72] [alamat=https://lira-hazel.vercel.app]
// Membutuhkan SESSION_SECRET yang sama dengan server (dari .env).
import { createHmac, randomBytes } from "node:crypto";

const secret = process.env.SESSION_SECRET?.trim();
if (!secret || secret.length < 32) {
  console.error("SESSION_SECRET belum terbaca. Jalankan lewat `pnpm judge:link` (memuat .env).");
  process.exit(1);
}
const hours = Number(process.argv[2]) || 72;
const origin = (process.argv[3] || "https://lira-hazel.vercel.app").replace(/\/$/, "");
const id = randomBytes(5).toString("hex");
const body = Buffer.from(JSON.stringify({ kind: "judge", id })).toString("base64url");
const expiresAt = Math.floor(Date.now() / 1000) + hours * 3600;
const payload = `t.${body}.${expiresAt}`;
const sig = createHmac("sha256", secret).update(payload).digest("base64url");
console.log(`${origin}/api/auth/judge?t=${encodeURIComponent(`${payload}.${sig}`)}`);
console.log(`(berlaku ${hours} jam; akun juri-${id} dibuat saat tautan pertama dibuka)`);
