import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { decryptText, encryptText } from "@/lib/db/conversation-crypto";
import {
  ConversationIdConflictError,
  deleteAllConversations,
  deleteConversation,
  getConversation,
  listConversations,
  renameConversation,
  saveConversation,
} from "@/lib/db/conversation-store";
import { groupConversations } from "@/lib/conversations/group";
import { useSessionStore } from "@/store/session-store";
import {
  ConversationPayloadSchema,
  deriveConversationStatus,
  deriveConversationTitle,
  SaveConversationSchema,
  type ConversationPayload,
  type ConversationSummary,
} from "@/lib/schemas/conversation";

const USER_A = "test-user-riwayat-a";
const USER_B = "test-user-riwayat-b";

function payload(text: string): ConversationPayload {
  return {
    messages: [
      { id: "greeting-1", role: "assistant", content: "Hai, aku Lira." },
      { id: "u1", role: "user", content: text },
    ],
    choiceBubbles: [],
    selectedTopics: ["kuliah"],
    supportNeed: "didengar",
    endedAt: null,
    forwardedTicketId: null,
  };
}

beforeAll(() => {
  // Paksa penyimpanan lokal di folder sementara, bukan database maupun .data pengembang.
  process.env.DATABASE_URL = "";
  process.env.VERCEL = "1";
  process.env.CONVERSATION_ENC_KEY = "kunci-uji-riwayat-minimal-32-karakter-ya";
});

afterEach(async () => {
  await deleteAllConversations(USER_A);
  await deleteAllConversations(USER_B);
});

describe("Enkripsi riwayat", () => {
  it("bisa dibuka kembali dan tidak menyimpan teks asli", () => {
    const enc = encryptText("aku capek banget sama skripsi");
    expect(enc).not.toContain("skripsi");
    expect(decryptText(enc)).toBe("aku capek banget sama skripsi");
  });

  it("menghasilkan teks berbeda tiap kali (IV acak)", () => {
    expect(encryptText("sama")).not.toBe(encryptText("sama"));
  });

  it("menolak data yang diubah atau kunci yang berbeda", () => {
    const enc = encryptText("rahasia");
    const parts = enc.split(":");
    parts[3] = Buffer.from("rusak").toString("base64");
    expect(decryptText(parts.join(":"))).toBeNull();

    process.env.CONVERSATION_ENC_KEY = "kunci-lain-yang-juga-panjang-sekali-ya";
    expect(decryptText(enc)).toBeNull();
    process.env.CONVERSATION_ENC_KEY = "kunci-uji-riwayat-minimal-32-karakter-ya";
  });
});

describe("Penyimpanan riwayat", () => {
  it("menyimpan, mendaftar, dan membuka percakapan milik akun", async () => {
    const saved = await saveConversation({
      userId: USER_A,
      id: "conv-aaaa-0001",
      payload: payload("Aku stres karena tugas kuliah menumpuk"),
    });
    expect(saved.title).toBe("Aku stres karena tugas kuliah menumpuk");
    expect(saved.messageCount).toBe(1);

    const list = await listConversations(USER_A);
    expect(list.map((c) => c.id)).toEqual(["conv-aaaa-0001"]);

    const detail = await getConversation(USER_A, "conv-aaaa-0001");
    expect(detail?.payload.messages).toHaveLength(2);
    expect(detail?.payload.supportNeed).toBe("didengar");
  });

  it("memperbarui percakapan yang sama tanpa menimpa judul atau menggandakan", async () => {
    await saveConversation({ userId: USER_A, id: "conv-aaaa-0002", payload: payload("Pesan pertama") });
    await renameConversation({ userId: USER_A, id: "conv-aaaa-0002", title: "Judul pilihanku" });

    const more = payload("Pesan pertama");
    more.messages.push({ id: "u2", role: "user", content: "Lanjutan cerita" });
    const updated = await saveConversation({ userId: USER_A, id: "conv-aaaa-0002", payload: more });

    expect(updated.title).toBe("Judul pilihanku");
    expect(updated.messageCount).toBe(2);
    expect(await listConversations(USER_A)).toHaveLength(1);
  });

  it("memisahkan riwayat antar akun (tidak bisa baca, ubah, atau hapus milik orang lain)", async () => {
    await saveConversation({ userId: USER_A, id: "conv-aaaa-0003", payload: payload("Cerita pribadi A") });

    expect(await listConversations(USER_B)).toEqual([]);
    expect(await getConversation(USER_B, "conv-aaaa-0003")).toBeNull();
    expect(await renameConversation({ userId: USER_B, id: "conv-aaaa-0003", title: "dibajak" })).toBeNull();
    expect(await deleteConversation(USER_B, "conv-aaaa-0003")).toBe(false);
    await expect(
      saveConversation({ userId: USER_B, id: "conv-aaaa-0003", payload: payload("timpa") }),
    ).rejects.toBeInstanceOf(ConversationIdConflictError);

    const still = await getConversation(USER_A, "conv-aaaa-0003");
    expect(still?.title).toBe("Cerita pribadi A");
  });

  it("menghapus satu percakapan dan seluruh riwayat akun", async () => {
    await saveConversation({ userId: USER_A, id: "conv-aaaa-0004", payload: payload("Satu") });
    await saveConversation({ userId: USER_A, id: "conv-aaaa-0005", payload: payload("Dua") });

    expect(await deleteConversation(USER_A, "conv-aaaa-0004")).toBe(true);
    expect(await listConversations(USER_A)).toHaveLength(1);

    expect(await deleteAllConversations(USER_A)).toBe(1);
    expect(await listConversations(USER_A)).toEqual([]);
  });
});

describe("Status riwayat: berlangsung, selesai, diteruskan", () => {
  it("memberi status sesuai isi percakapan dan membawa tiket yang terkait", async () => {
    const base = payload("Aku capek");
    await saveConversation({ userId: USER_A, id: "conv-stat-0001", payload: base });
    await saveConversation({
      userId: USER_A,
      id: "conv-stat-0002",
      payload: { ...base, endedAt: "2026-12-09T10:00:00.000Z" },
    });
    await saveConversation({
      userId: USER_A,
      id: "conv-stat-0003",
      payload: { ...base, endedAt: "2026-12-09T10:00:00.000Z", forwardedTicketId: "TCK-42" },
    });
    const byId = new Map((await listConversations(USER_A)).map((c) => [c.id, c]));
    expect(byId.get("conv-stat-0001")).toMatchObject({ status: "active", ticketId: null });
    expect(byId.get("conv-stat-0002")).toMatchObject({ status: "ended", ticketId: null });
    expect(byId.get("conv-stat-0003")).toMatchObject({ status: "forwarded", ticketId: "TCK-42" });
    await deleteAllConversations(USER_A);
  });

  it("payload lama tanpa status tetap valid dan dianggap berlangsung", () => {
    const parsed = ConversationPayloadSchema.parse({
      messages: [{ id: "u1", role: "user", content: "halo" }],
    });
    expect(deriveConversationStatus(parsed)).toBe("active");
  });

  it("melanjutkan ngobrol menghapus tanda selesai, tetapi tanda diteruskan tetap", () => {
    const store = useSessionStore.getState();
    store.clearAllData();
    useSessionStore.getState().markConversationEnded();
    expect(useSessionStore.getState().conversationEndedAt).not.toBeNull();
    useSessionStore.getState().addMessage({ id: "u-x", role: "user", content: "aku mau lanjut" });
    expect(useSessionStore.getState().conversationEndedAt).toBeNull();

    useSessionStore.getState().markConversationForwarded("TCK-7");
    useSessionStore.getState().addMessage({ id: "u-y", role: "user", content: "tambahan" });
    expect(useSessionStore.getState().forwardedTicketId).toBe("TCK-7");
  });

  it("memulihkan status dari percakapan yang dibuka dari riwayat", () => {
    useSessionStore.getState().restoreConversation("conv-stat-0009", {
      ...payload("halo"),
      endedAt: "2026-12-09T10:00:00.000Z",
      forwardedTicketId: "TCK-9",
    });
    const s = useSessionStore.getState();
    expect(s.conversationEndedAt).toBe("2026-12-09T10:00:00.000Z");
    expect(s.forwardedTicketId).toBe("TCK-9");
    // Cerita baru tidak mewarisi status percakapan sebelumnya.
    s.resetSession();
    expect(useSessionStore.getState().forwardedTicketId).toBeNull();
    expect(useSessionStore.getState().conversationEndedAt).toBeNull();
  });
});

describe("Validasi, judul, dan pengelompokan", () => {
  it("judul otomatis dari pesan pertama pengguna dan dipotong rapi", () => {
    expect(deriveConversationTitle([{ role: "assistant", content: "Hai" }])).toBe("Cerita baru");
    const long = "Aku merasa sangat kewalahan dengan semua tugas dan organisasi yang harus kuselesaikan";
    const title = deriveConversationTitle([{ role: "user", content: long }]);
    expect(title.length).toBeLessThanOrEqual(49);
    expect(title.endsWith("…")).toBe(true);
  });

  it("menolak payload tanpa pesan atau melebihi batas", () => {
    expect(SaveConversationSchema.safeParse({ id: "conv-x-00001", messages: [] }).success).toBe(false);
    expect(
      SaveConversationSchema.safeParse({
        id: "conv-x-00001",
        messages: [{ id: "a", role: "user", content: "x".repeat(3001) }],
      }).success,
    ).toBe(false);
  });

  it("mengelompokkan: hari ini, kemarin, 7 hari, 30 hari, lebih lama", () => {
    const now = new Date(2026, 10, 27, 12, 0, 0);
    const at = (daysAgo: number): ConversationSummary => {
      const d = new Date(now);
      d.setDate(d.getDate() - daysAgo);
      return {
        id: `c${daysAgo}`,
        title: `t${daysAgo}`,
        messageCount: 1,
        createdAt: d.toISOString(),
        updatedAt: d.toISOString(),
        status: "active",
        ticketId: null,
      };
    };
    const groups = groupConversations([at(0), at(1), at(4), at(20), at(90)], now);
    expect(groups.map((g) => g.label)).toEqual([
      "Hari ini",
      "Kemarin",
      "7 hari terakhir",
      "30 hari terakhir",
      "Lebih lama",
    ]);
  });
});
