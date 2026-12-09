import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { decryptText, encryptText } from "@/lib/db/conversation-crypto";
import { getPrismaClient } from "@/lib/db/prisma";
import {
  ConversationPayloadSchema,
  deriveConversationTitle,
  MAX_TITLE_LENGTH,
  type ConversationDetail,
  type ConversationPayload,
  deriveConversationStatus,
  type ConversationSummary,
} from "@/lib/schemas/conversation";

/**
 * Riwayat cerita per akun. Judul dan isi dienkripsi (AES-256-GCM) sebelum disimpan.
 * Memakai PostgreSQL (Prisma) bila DATABASE_URL tersedia; selain itu berkas JSON lokal untuk pengembangan.
 */

export const MAX_CONVERSATIONS_PER_USER = 200;
export const CONVERSATION_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

interface StoredConversation {
  id: string;
  userId: string;
  titleEnc: string;
  payloadEnc: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Penyimpanan lokal (tanpa DATABASE_URL)                              */
/* ------------------------------------------------------------------ */
function localFile(): string {
  const base = process.env.VERCEL
    ? path.join(os.tmpdir(), "lira")
    : path.join(process.cwd(), ".data");
  return path.join(base, "conversations.json");
}

function loadLocal(): StoredConversation[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(localFile(), "utf8")) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredConversation[]) : [];
  } catch {
    return [];
  }
}

function saveLocal(rows: StoredConversation[]): void {
  try {
    fs.mkdirSync(path.dirname(localFile()), { recursive: true });
    fs.writeFileSync(localFile(), JSON.stringify(rows));
  } catch {
    /* filesystem baca-saja di serverless */
  }
}

/* ------------------------------------------------------------------ */
/* Pemetaan                                                            */
/* ------------------------------------------------------------------ */
/** Membaca status & tiket dari isi terenkripsi tanpa memvalidasi seluruh pesan (cukup cepat untuk daftar). */
function readStatusFields(payloadEnc: string): {
  endedAt: string | null;
  forwardedTicketId: string | null;
} {
  const raw = decryptText(payloadEnc);
  if (!raw) return { endedAt: null, forwardedTicketId: null };
  try {
    const parsed = JSON.parse(raw) as { endedAt?: unknown; forwardedTicketId?: unknown };
    return {
      endedAt: typeof parsed.endedAt === "string" ? parsed.endedAt : null,
      forwardedTicketId:
        typeof parsed.forwardedTicketId === "string" ? parsed.forwardedTicketId : null,
    };
  } catch {
    return { endedAt: null, forwardedTicketId: null };
  }
}

function toSummary(row: StoredConversation): ConversationSummary {
  const fields = readStatusFields(row.payloadEnc);
  return {
    id: row.id,
    title: decryptText(row.titleEnc) ?? "Percakapan tidak bisa dibuka",
    messageCount: row.messageCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    status: deriveConversationStatus(fields),
    ticketId: fields.forwardedTicketId,
  };
}

function toDetail(row: StoredConversation): ConversationDetail | null {
  const raw = decryptText(row.payloadEnc);
  if (!raw) return null;
  try {
    const payload = ConversationPayloadSchema.safeParse(JSON.parse(raw));
    if (!payload.success) return null;
    return { ...toSummary(row), payload: payload.data };
  } catch {
    return null;
  }
}

type PrismaRow = {
  id: string;
  userId: string;
  titleEnc: string;
  payloadEnc: string;
  messageCount: number;
  createdAt: Date;
  updatedAt: Date;
};

function fromPrisma(row: PrismaRow): StoredConversation {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */
export async function listConversations(userId: string): Promise<ConversationSummary[]> {
  const prisma = getPrismaClient();
  if (prisma) {
    const rows = await prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: MAX_CONVERSATIONS_PER_USER,
      select: {
        id: true,
        userId: true,
        titleEnc: true,
        payloadEnc: true,
        messageCount: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return rows.map((r) => toSummary(fromPrisma(r)));
  }
  return loadLocal()
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_CONVERSATIONS_PER_USER)
    .map(toSummary);
}

export async function getConversation(
  userId: string,
  id: string,
): Promise<ConversationDetail | null> {
  const prisma = getPrismaClient();
  if (prisma) {
    const row = await prisma.conversation.findFirst({ where: { id, userId } });
    return row ? toDetail(fromPrisma(row)) : null;
  }
  const row = loadLocal().find((r) => r.id === id && r.userId === userId);
  return row ? toDetail(row) : null;
}

export class ConversationIdConflictError extends Error {}

/**
 * Menyimpan (membuat atau memperbarui) percakapan milik `userId`.
 * Id dibuat klien agar penyimpanan beruntun tidak menghasilkan duplikat; id milik akun lain ditolak.
 * Judul otomatis hanya dibuat saat percakapan pertama kali disimpan; pembaruan tidak menimpa judul.
 */
export async function saveConversation(params: {
  userId: string;
  id: string;
  payload: ConversationPayload;
}): Promise<ConversationSummary> {
  const { userId, id, payload } = params;
  const now = new Date();
  const payloadEnc = encryptText(JSON.stringify(payload));
  const messageCount = payload.messages.filter((m) => m.role === "user").length;

  const prisma = getPrismaClient();
  if (prisma) {
    const existing = await prisma.conversation.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (existing && existing.userId !== userId) throw new ConversationIdConflictError();

    if (existing) {
      const updated = await prisma.conversation.update({
        where: { id },
        data: { payloadEnc, messageCount, updatedAt: now },
      });
      return toSummary(fromPrisma(updated));
    }

    const created = await prisma.conversation.create({
      data: {
        id,
        userId,
        titleEnc: encryptText(deriveConversationTitle(payload.messages)),
        payloadEnc,
        messageCount,
        createdAt: now,
        updatedAt: now,
      },
    });
    // Batasi jumlah riwayat per akun: buang yang paling lama.
    const overflow = await prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      skip: MAX_CONVERSATIONS_PER_USER,
      select: { id: true },
    });
    if (overflow.length > 0) {
      await prisma.conversation.deleteMany({
        where: { userId, id: { in: overflow.map((o) => o.id) } },
      });
    }
    return toSummary(fromPrisma(created));
  }

  const rows = loadLocal();
  const index = rows.findIndex((r) => r.id === id);
  if (index >= 0 && rows[index].userId !== userId) throw new ConversationIdConflictError();

  let row: StoredConversation;
  if (index >= 0) {
    row = { ...rows[index], payloadEnc, messageCount, updatedAt: now.toISOString() };
    rows[index] = row;
  } else {
    row = {
      id,
      userId,
      titleEnc: encryptText(deriveConversationTitle(payload.messages)),
      payloadEnc,
      messageCount,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    rows.push(row);
  }
  const mine = rows
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const drop = new Set(mine.slice(MAX_CONVERSATIONS_PER_USER).map((r) => r.id));
  saveLocal(drop.size ? rows.filter((r) => !drop.has(r.id)) : rows);
  return toSummary(row);
}

export async function renameConversation(params: {
  userId: string;
  id: string;
  title: string;
}): Promise<ConversationSummary | null> {
  const title = params.title.trim().slice(0, MAX_TITLE_LENGTH);
  if (!title) return null;
  const titleEnc = encryptText(title);

  const prisma = getPrismaClient();
  if (prisma) {
    const res = await prisma.conversation.updateMany({
      where: { id: params.id, userId: params.userId },
      data: { titleEnc },
    });
    if (res.count === 0) return null;
    const row = await prisma.conversation.findFirst({
      where: { id: params.id, userId: params.userId },
    });
    return row ? toSummary(fromPrisma(row)) : null;
  }

  const rows = loadLocal();
  const index = rows.findIndex((r) => r.id === params.id && r.userId === params.userId);
  if (index < 0) return null;
  rows[index] = { ...rows[index], titleEnc };
  saveLocal(rows);
  return toSummary(rows[index]);
}

export async function deleteConversation(userId: string, id: string): Promise<boolean> {
  const prisma = getPrismaClient();
  if (prisma) {
    const res = await prisma.conversation.deleteMany({ where: { id, userId } });
    return res.count > 0;
  }
  const rows = loadLocal();
  const next = rows.filter((r) => !(r.id === id && r.userId === userId));
  if (next.length === rows.length) return false;
  saveLocal(next);
  return true;
}

/** Menghapus seluruh riwayat satu akun (hapus akun / hapus semua riwayat). */
export async function deleteAllConversations(userId: string): Promise<number> {
  const prisma = getPrismaClient();
  if (prisma) {
    try {
      const res = await prisma.conversation.deleteMany({ where: { userId } });
      return res.count;
    } catch (error) {
      // Tabel belum dibuat = tidak ada data yang perlu dihapus.
      if ((error as { code?: string }).code === "P2021") return 0;
      throw error;
    }
  }
  const rows = loadLocal();
  const next = rows.filter((r) => r.userId !== userId);
  saveLocal(next);
  return rows.length - next.length;
}
