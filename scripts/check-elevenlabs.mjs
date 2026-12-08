// Cek cepat kondisi ElevenLabs: apakah kunci valid, apakah kredit masih ada, dan kapan reset.
// Jalankan: pnpm voice:check  (membaca .env; kunci tidak pernah dicetak)
try {
  process.loadEnvFile(".env");
} catch {
  /* tanpa .env: pakai env proses */
}

const key = process.env.ELEVENLABS_API_KEY?.trim();
const voice = process.env.ELEVENLABS_VOICE_ID?.trim();
const model = process.env.ELEVENLABS_MODEL?.trim() || "eleven_turbo_v2_5";

if (!key || !voice) {
  console.log("ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID belum terisi. ElevenLabs dilewati, suara memakai Azure.");
  process.exit(0);
}

const res = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`,
  {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text: "Halo", model_id: model, language_code: "id" }),
    signal: AbortSignal.timeout(15_000),
  },
);

if (res.ok) {
  console.log("OK: ElevenLabs bisa dipakai (kunci valid dan kredit masih ada). Suara Lira akan memakai ElevenLabs.");
} else {
  const body = await res.text();
  let message = body.slice(0, 300);
  try {
    message = JSON.parse(body).detail?.message ?? message;
  } catch {
    /* bukan JSON */
  }
  console.log(`GAGAL (${res.status}): ${message}`);
  if (/quota/i.test(body)) {
    console.log("=> Kredit habis. Suara otomatis memakai Azure sampai kredit reset (lihat tanggalnya di elevenlabs.io > Settings > Subscription).");
  } else if (res.status === 401 || res.status === 403) {
    console.log("=> Kunci ditolak. Buat kunci baru dengan izin Text to Speech.");
  }
}

const sub = await fetch("https://api.elevenlabs.io/v1/user/subscription", {
  headers: { "xi-api-key": key },
  signal: AbortSignal.timeout(10_000),
});
if (sub.ok) {
  const d = await sub.json();
  const reset = d.next_character_count_reset_unix
    ? new Date(d.next_character_count_reset_unix * 1000).toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" })
    : "tidak diketahui";
  console.log(`Kredit terpakai: ${d.character_count} / ${d.character_limit}. Reset berikutnya: ${reset}.`);
} else {
  console.log(`Tanggal reset tidak terbaca (HTTP ${sub.status}): beri kunci izin "User: Read" agar sistem bisa membaca tanggal reset otomatis.`);
}
