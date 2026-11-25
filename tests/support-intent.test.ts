import { describe, expect, it } from "vitest";
import {
  detectSolutionIntent,
  resolveEffectiveNeed,
} from "@/lib/ai/support-intent";
import {
  SUPPORT_NEED_ADDENDUM,
  NEED_SWITCHED_TO_SOLUTION_ADDENDUM,
} from "@/lib/ai/prompts";

describe("Deteksi niat didengar vs saran", () => {
  it("mengenali permintaan saran yang jelas", () => {
    for (const text of [
      "Aku harus gimana ya sama pacarku?",
      "Kasih aku saran dong",
      "Ada solusinya nggak?",
      "Gimana cara ngatasi overthinking ini",
      "Bantu aku cari jalan keluar",
      "Aku butuh langkah apa selanjutnya",
    ]) {
      expect(detectSolutionIntent(text), text).toBe("explicit");
    }
  });

  it("mengenali sinyal samar tanpa memaksa beralih", () => {
    expect(detectSolutionIntent("Aku bingung harus mulai dari mana")).toBe("soft");
    expect(detectSolutionIntent("Enaknya aku diam aja atau ngomong ya")).toBe("soft");
  });

  it("permintaan didengar saja menang atas kata 'saran'", () => {
    expect(detectSolutionIntent("Aku cuma pengen cerita, nggak usah kasih saran")).toBe(
      "listen_only",
    );
    expect(detectSolutionIntent("dengerin aja dulu ya")).toBe("listen_only");
  });

  it("cerita biasa tidak dianggap meminta saran", () => {
    expect(detectSolutionIntent("Hari ini capek banget, tugas numpuk")).toBe("none");
    expect(detectSolutionIntent("")).toBe("none");
  });
});

describe("Kebutuhan efektif per giliran", () => {
  it("didengar + minta saran jelas → seimbang", () => {
    expect(resolveEffectiveNeed("didengar", "Aku harus gimana sekarang?")).toEqual({
      need: "seimbang",
      intent: "explicit",
      switched: true,
    });
  });

  it("belum jelas + minta saran → seimbang; sudah solusi tetap solusi", () => {
    expect(resolveEffectiveNeed("belum_jelas", "kasih saran dong").need).toBe("seimbang");
    expect(resolveEffectiveNeed("solusi", "kasih saran dong")).toMatchObject({
      need: "solusi",
      switched: false,
    });
  });

  it("seimbang/solusi kembali ke didengar bila diminta", () => {
    expect(resolveEffectiveNeed("seimbang", "dengerin aja dulu")).toMatchObject({
      need: "didengar",
      switched: true,
    });
  });

  it("sinyal samar tidak mengubah mode", () => {
    expect(resolveEffectiveNeed("didengar", "bingung harus gimana nih")).toMatchObject({
      need: "didengar",
      intent: "soft",
      switched: false,
    });
  });

  it("tanpa pilihan awal dianggap belum jelas", () => {
    expect(resolveEffectiveNeed(undefined, "capek banget").need).toBe("belum_jelas");
  });
});

describe("Prompt mode fleksibel", () => {
  it("mode 'didengar' tidak mengunci Lira bila pengguna minta saran", () => {
    expect(SUPPORT_NEED_ADDENDUM.didengar).toContain("jangan menolak");
  });

  it("mode seimbang membatasi satu ide per giliran dan ada catatan beralih", () => {
    expect(SUPPORT_NEED_ADDENDUM.seimbang).toContain("SATU ide");
    expect(NEED_SWITCHED_TO_SOLUTION_ADDENDUM).toContain("baru saja meminta");
  });
});
