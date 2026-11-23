import { beforeEach, describe, expect, it } from "vitest";
import {
  buildTopicAddendum,
  buildTopicOpening,
  OTHER_TOPIC_ID,
  resolveConversationTopics,
  STORY_TOPICS,
  topicsToDomains,
} from "@/lib/ai/story-topics";
import { detectLifeDomains } from "@/lib/ai/domain-knowledge";
import { prepareTextForSpeech } from "@/lib/audio/speech-text";
import { detectCrisisSignals } from "@/lib/safety/crisis-detector";
import { GUIDED_CHAT_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { useSessionStore } from "@/store/session-store";

describe("Pilihan topik cerita", () => {
  beforeEach(() => useSessionStore.getState().clearAllData());

  it("menampilkan topik populer lebih dulu dan diakhiri 'Lainnya'", () => {
    expect(STORY_TOPICS[0].id).toBe("relasi_romantis");
    expect(STORY_TOPICS.map((t) => t.label)).toContain("Keluarga");
    expect(STORY_TOPICS.at(-1)?.id).toBe(OTHER_TOPIC_ID);
    for (const t of STORY_TOPICS) expect(t.pembuka.length).toBeGreaterThan(10);
  });

  it("memetakan topik ke domain pengetahuan tanpa 'lainnya'", () => {
    expect(topicsToDomains(["relasi_romantis", OTHER_TOPIC_ID])).toEqual([
      "relasi_romantis",
    ]);
    expect(buildTopicAddendum(["keluarga"])).toContain("Keluarga");
    expect(buildTopicOpening(["keluarga", "keuangan"])).toContain("keluarga");
  });

  it("memilih topik pertama kali menambah pesan pembuka Lira sekali saja", () => {
    const store = useSessionStore.getState();
    store.setSelectedTopics(["relasi_romantis"]);
    const afterFirst = useSessionStore.getState().messages;
    expect(afterFirst.at(-1)?.content).toContain("soal hati");

    useSessionStore.getState().setSelectedTopics(["relasi_romantis", "keluarga"]);
    expect(useSessionStore.getState().messages).toHaveLength(afterFirst.length);
    expect(useSessionStore.getState().selectedTopics).toEqual([
      "relasi_romantis",
      "keluarga",
    ]);
  });

  it("domain baru terdeteksi, dan 'sakit hati' tidak dianggap topik kesehatan", () => {
    expect(detectLifeDomains(["aku insecure dan overthinking terus"])).toContain(
      "diri_sendiri",
    );
    expect(detectLifeDomains(["lagi quarter life crisis nih"])).toContain(
      "masa_depan",
    );
    expect(detectLifeDomains(["sakit hati banget diputusin"])).not.toContain(
      "kesehatan",
    );
  });
});

describe("Gaya bahasa Lira & frasa gaul", () => {
  it("prompt memahami bahasa gaul dan melarang tanda khas AI", () => {
    expect(GUIDED_CHAT_SYSTEM_PROMPT).toContain("gamon");
    expect(GUIDED_CHAT_SYSTEM_PROMPT).toContain("jangan pakai daftar");
    expect(GUIDED_CHAT_SYSTEM_PROMPT).not.toContain("teman dekat");
  });

  it("mendeteksi ungkapan krisis versi gaul", () => {
    expect(detectCrisisSignals("jujur aku pengen unalive aja").signal).toBe("explicit");
    expect(detectCrisisSignals("capek idup sumpah").signal).toBe("ambiguous");
    expect(detectCrisisSignals("pengen ilang aja dari bumi").signal).toBe("ambiguous");
    expect(detectCrisisSignals("gabut banget hari ini").signal).toBe("none");
  });
});

describe("Teks untuk suara Lira", () => {
  it("menulis utuh singkatan, membuang tawa ketik & emoji, dan merapikan jeda", () => {
    const out = prepareTextForSpeech("Gpp kok, itu wajar bgt... wkwkwk 😅 yg penting kamu udh cerita — makasih ya!!");
    expect(out).toContain("gapapa");
    expect(out).toContain("banget");
    expect(out).toContain("yang penting");
    expect(out).not.toMatch(/wkwk|😅|\.\.\.|!!/);
  });
});

describe("Lira hangat, reaktif & full bahasa Indonesia", () => {
  it("prompt meminta reaksi spontan, detail spesifik, dan bahasa Indonesia penuh", () => {
    expect(GUIDED_CHAT_SYSTEM_PROMPT).toContain("KEHANGATAN & REAKSI");
    expect(GUIDED_CHAT_SYSTEM_PROMPT).toContain("Sebut ulang SATU detail spesifik");
    expect(GUIDED_CHAT_SYSTEM_PROMPT).toContain("bahasa Indonesia sepenuhnya");
  });

  it("singkatan diucapkan dalam bahasa Indonesia, bukan Inggris", () => {
    expect(prepareTextForSpeech("btw, gws ya")).toBe("omong-omong, semoga cepat sembuh ya");
  });
});

describe("Topik pilihan vs isi cerita (isi cerita yang menang)", () => {
  it("cerita cinta saat memilih Keluarga → terdeteksi beda topik & disarankan Percintaan", () => {
    const res = resolveConversationTopics(
      ["aku lagi galau soal cinta, crush aku nggak bales perasaanku"],
      ["keluarga"],
    );
    expect(res.topicMismatch).toBe(true);
    expect(res.suggestedTopic).toBe("relasi_romantis");
    expect(res.domains[0]).toBe("relasi_romantis");
    expect(res.domains).not.toContain("keluarga");
  });

  it("topik pilihan dipakai bila cerita belum menyebut domain apa pun", () => {
    const res = resolveConversationTopics(["dia nggak bales chat aku"], ["keluarga"]);
    expect(res.topicMismatch).toBe(false);
    expect(res.domains).toEqual(["keluarga"]);
  });

  it("cerita yang sesuai topik tidak memunculkan saran ganti", () => {
    const res = resolveConversationTopics(["mamaku sering marah"], ["keluarga"]);
    expect(res.topicMismatch).toBe(false);
    expect(res.domains[0]).toBe("keluarga");
  });

  it("prompt menyuruh Lira mengikuti cerita dan tidak berasumsi dari topik", () => {
    const mismatch = resolveConversationTopics(["patah hati sama crush"], ["keluarga"]);
    const addendum = buildTopicAddendum(["keluarga"], mismatch);
    expect(addendum).toContain("Percintaan");
    expect(addendum).toContain("JANGAN mengaitkan");
    expect(buildTopicAddendum(["keluarga"])).toContain("belum tentu anggota keluarga");
  });

  it("'susah tidur' tidak lagi dianggap topik kesehatan", () => {
    expect(detectLifeDomains(["udah seminggu susah tidur"])).not.toContain("kesehatan");
  });
});
