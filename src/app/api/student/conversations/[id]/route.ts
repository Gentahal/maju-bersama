import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/session";
import {
  CONVERSATION_ID_PATTERN,
  deleteConversation,
  getConversation,
  renameConversation,
} from "@/lib/db/conversation-store";
import { RenameConversationSchema } from "@/lib/schemas/conversation";

const NO_STORE = { "Cache-Control": "no-store" };

type RouteContext = { params: Promise<{ id: string }> };

function notFound() {
  return NextResponse.json(
    { errorCode: "NOT_FOUND", message: "Percakapan tidak ditemukan." },
    { status: 404, headers: NO_STORE },
  );
}

/** GET: isi lengkap satu percakapan milik akun. */
export async function GET(req: NextRequest, context: RouteContext) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!CONVERSATION_ID_PATTERN.test(id)) return notFound();

  const conversation = await getConversation(auth.user.id, id);
  if (!conversation) return notFound();
  return NextResponse.json({ conversation }, { headers: NO_STORE });
}

/** PATCH: ganti judul percakapan. */
export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!CONVERSATION_ID_PATTERN.test(id)) return notFound();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { errorCode: "BAD_REQUEST", message: "Format judul tidak valid." },
      { status: 400 },
    );
  }
  const parsed = RenameConversationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errorCode: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Judul tidak valid.",
      },
      { status: 400 },
    );
  }

  const conversation = await renameConversation({
    userId: auth.user.id,
    id,
    title: parsed.data.title,
  });
  if (!conversation) return notFound();
  return NextResponse.json({ conversation }, { headers: NO_STORE });
}

/** DELETE: hapus satu percakapan. */
export async function DELETE(req: NextRequest, context: RouteContext) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!CONVERSATION_ID_PATTERN.test(id)) return notFound();

  const deleted = await deleteConversation(auth.user.id, id);
  if (!deleted) return notFound();
  return NextResponse.json({ deleted: true }, { headers: NO_STORE });
}
