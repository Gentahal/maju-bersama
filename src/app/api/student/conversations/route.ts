import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import {
  CONVERSATION_ID_PATTERN,
  ConversationIdConflictError,
  deleteAllConversations,
  listConversations,
  saveConversation,
} from "@/lib/db/conversation-store";
import { SaveConversationSchema } from "@/lib/schemas/conversation";

const NO_STORE = { "Cache-Control": "no-store" };

/** GET: daftar riwayat cerita milik akun (terbaru dulu). */
export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const conversations = await listConversations(auth.user.id);
  return NextResponse.json({ conversations }, { headers: NO_STORE });
}

/**
 * POST: simpan percakapan (buat baru atau perbarui bila `id` sudah ada).
 * Klien membuat `id` sendiri agar penyimpanan beruntun tidak menghasilkan duplikat.
 */
export async function POST(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format percakapan tidak valid." },
      { status: 400 },
    );
  }

  const parsed = SaveConversationSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id || !CONVERSATION_ID_PATTERN.test(parsed.data.id)) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Data percakapan tidak valid." },
      { status: 400 },
    );
  }
  // Percakapan baru disimpan setelah pengguna benar-benar bercerita.
  if (!parsed.data.messages.some((m) => m.role === "user")) {
    return NextResponse.json(
      { errorCode: "EMPTY_CONVERSATION", message: "Percakapan belum berisi ceritamu." },
      { status: 422 },
    );
  }

  const { id, ...payload } = parsed.data;
  try {
    const conversation = await saveConversation({ userId: auth.user.id, id, payload });
    return NextResponse.json({ conversation }, { status: 200, headers: NO_STORE });
  } catch (error) {
    if (error instanceof ConversationIdConflictError) {
      return NextResponse.json(
        { errorCode: "CONFLICT", message: "Percakapan tidak bisa disimpan." },
        { status: 409 },
      );
    }
    throw error;
  }
}

/** DELETE: hapus seluruh riwayat cerita milik akun. */
export async function DELETE(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const deleted = await deleteAllConversations(auth.user.id);
  return NextResponse.json({ deleted }, { headers: NO_STORE });
}
