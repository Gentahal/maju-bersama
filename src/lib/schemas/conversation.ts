import { z } from "zod";

/** Satu pesan yang disimpan di riwayat (tanpa lampiran suara: itu hanya hidup di memori tab). */
const StoredMessageSchema = z.object({
  id: z.string().max(64),
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(3000),
});

const StoredChoiceBubbleSchema = z.object({
  id: z.string().max(64),
  content: z.string().min(1).max(300),
  beforeIndex: z.number().int().min(0).max(400),
});

export const ConversationPayloadSchema = z.object({
  messages: z.array(StoredMessageSchema).min(1).max(200),
  choiceBubbles: z.array(StoredChoiceBubbleSchema).max(20).default([]),
  selectedTopics: z.array(z.string().max(40)).max(3).default([]),
  supportNeed: z
    .enum(["didengar", "seimbang", "solusi", "belum_jelas"])
    .default("belum_jelas"),
  /** Waktu sesi diakhiri ("Selesai & lihat ringkasan"). Dihapus lagi bila pengguna melanjutkan ngobrol. */
  endedAt: z.string().max(40).nullable().default(null),
  /** Id tiket bila ceritanya diteruskan ke psikolog/konselor; percakapan itu tidak dilanjutkan lagi. */
  forwardedTicketId: z.string().max(64).nullable().default(null),
});

export type ConversationPayload = z.infer<typeof ConversationPayloadSchema>;

/** Isi permintaan simpan: `id` kosong = percakapan baru. */
export const SaveConversationSchema = ConversationPayloadSchema.extend({
  id: z.string().min(1).max(64).optional(),
});

export const RenameConversationSchema = z.object({
  title: z.string().trim().min(1, "Judul tidak boleh kosong.").max(80),
});

/**
 * Status percakapan di riwayat:
 * - active: masih berlangsung, bisa dilanjutkan
 * - ended: sudah diakhiri tetapi tidak diteruskan ke psikolog, tetap bisa dilanjutkan dengan konteks sama
 * - forwarded: ceritanya sudah dikirim ke psikolog/konselor, hanya bisa dilihat (tidak dilanjutkan)
 */
export type ConversationStatus = "active" | "ended" | "forwarded";

export function deriveConversationStatus(payload: {
  endedAt?: string | null;
  forwardedTicketId?: string | null;
}): ConversationStatus {
  if (payload.forwardedTicketId) return "forwarded";
  if (payload.endedAt) return "ended";
  return "active";
}

export interface ConversationSummary {
  id: string;
  title: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
  status: ConversationStatus;
  /** Tiket psikolog yang terkait (hanya bila status "forwarded"). */
  ticketId: string | null;
}

export interface ConversationDetail extends ConversationSummary {
  payload: ConversationPayload;
}

export const MAX_TITLE_LENGTH = 80;

/** Judul otomatis dari pesan pertama pengguna, seperti Claude dan Gemini. */
export function deriveConversationTitle(
  messages: ReadonlyArray<{ role: string; content: string }>,
): string {
  const first = messages.find((m) => m.role === "user")?.content ?? "";
  const clean = first.replace(/\s+/g, " ").trim();
  if (!clean) return "Cerita baru";
  if (clean.length <= 48) return clean;
  const cut = clean.slice(0, 48);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}
