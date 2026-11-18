import type { ChatMessage } from "@/lib/schemas/chat";

export const MAX_VOICE_NOTE_SECONDS = 120;

const PREFERRED_AUDIO_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
] as const;

export function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function selectSupportedAudioMimeType(
  isTypeSupported?: (mime: string) => boolean,
): string | undefined {
  if (!isTypeSupported) {
    return undefined;
  }
  return PREFERRED_AUDIO_MIME_TYPES.find((mime) => isTypeSupported(mime));
}

export function getMicrophoneErrorMessage(error: unknown): string {
  const name =
    error instanceof Error || (typeof error === "object" && error !== null)
      ? (error as { name?: string }).name
      : undefined;

  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Izin mikrofon ditolak browser. Aktifkan izin mikrofon di bilah alamat jika ingin merekam suara, atau lanjutkan dengan menulis.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "Mikrofon tidak ditemukan di perangkat ini. Kamu tetap bisa bercerita dengan menulis.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Mikrofon sedang dipakai aplikasi lain. Tutup aplikasi tersebut dulu, atau ceritakan lewat tulisan.";
  }
  return "Perekam suara belum bisa dijalankan di browser ini. Kamu tetap bisa menulis ceritamu di sini.";
}

export function mergeTranscriptText(
  baseText: string,
  finalTranscript: string,
  interimTranscript = "",
): string {
  const spoken = [finalTranscript.trim(), interimTranscript.trim()]
    .filter(Boolean)
    .join(" ")
    .trim();
  const base = baseText.trim();

  if (!spoken) return baseText;
  if (!base) return spoken;
  return `${base} ${spoken}`;
}

/**
 * Menghapus lampiran audio lokal sebelum riwayat percakapan dikirim ke API route
 * sehingga blob audio tidak pernah keluar dari memori browser (PRD 9.3 & F7).
 */
export function toApiChatMessages(
  messages: ReadonlyArray<ChatMessage>,
): ChatMessage[] {
  return messages.map((msg) => ({
    ...(msg.id ? { id: msg.id } : {}),
    role: msg.role,
    content: msg.content,
  }));
}

