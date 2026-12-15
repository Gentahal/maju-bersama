// Cek kunci ElevenLabs tanpa menampilkan kunci. Pakai: pnpm voice:check
const key = process.env.ELEVENLABS_API_KEY?.trim();
const voice = process.env.ELEVENLABS_VOICE_ID?.trim();
if (!key || !voice) {
  console.error("ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID belum terisi di .env");
  process.exit(1);
}
const res = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_22050_32`,
  {
    method: "POST",
    headers: { "Content-Type": "application/json", "xi-api-key": key },
    body: JSON.stringify({ text: "Halo, ini uji suara Lira.", model_id: process.env.ELEVENLABS_MODEL?.trim() || "eleven_turbo_v2_5", language_code: "id" }),
    signal: AbortSignal.timeout(15000),
  },
);
if (res.ok) {
  const n = (await res.arrayBuffer()).byteLength;
  console.log(`OK: ElevenLabs menghasilkan audio (${n} byte). Suara Lira akan memakai ElevenLabs.`);
} else {
  const body = await res.text().catch(() => "");
  console.error(`GAGAL: HTTP ${res.status}`);
  try { const j = JSON.parse(body); console.error(JSON.stringify(j.detail ?? j).slice(0, 300)); } catch { console.error(body.slice(0, 300)); }
  process.exit(1);
}
