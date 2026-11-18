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
  messages: z.array(ChatMessageSchema).min(1).max(40),
  sessionToken: z.string().max(64).optional(),
});

export type ChatRole = z.infer<typeof ChatRoleSchema>;
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type ChatHistoryRequest = z.infer<typeof ChatHistoryRequestSchema>;
