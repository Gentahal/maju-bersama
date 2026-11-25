import { z } from "zod";

export const ChatRoleSchema = z.enum(["user", "assistant"]);

export const ChatMessageSchema = z.object({
  id: z.string().max(64).optional(),
  role: ChatRoleSchema,
  content: z
    .string()
    .trim()
    .min(1, "Pesan tidak boleh kosong.")
    .max(3000, "Pesan maksimal 3000 karakter."),
});

export const ChatHistoryRequestSchema = z.object({
  messages: z.array(ChatMessageSchema).min(1).max(200),
  sessionToken: z.string().max(64).optional(),
  /** Kebutuhan yang dipilih pengguna lewat tombol: didengar saja / butuh saran. */
  kebutuhan: z.enum(["didengar", "seimbang", "solusi", "belum_jelas"]).optional(),
  /** Topik cerita yang dipilih pengguna (id domain atau "lainnya"). */
  topik: z.array(z.string().max(40)).max(3).optional(),
});

export type ChatRole = z.infer<typeof ChatRoleSchema>;
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type ChatHistoryRequest = z.infer<typeof ChatHistoryRequestSchema>;

/**
 * Lampiran pesan suara ephemeral yang hanya hidup di memori tab browser (PRD F7).
 * Tidak pernah dikirim ke API route atau disimpan ke basis data.
 */
export interface VoiceNoteAttachment {
  objectUrl: string;
  mimeType: string;
  durationSec: number;
}

export interface SessionChatMessage extends ChatMessage {
  voiceNote?: VoiceNoteAttachment;
}
