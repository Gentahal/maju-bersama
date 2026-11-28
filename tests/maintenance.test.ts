import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pruneStaleFiles, TTS_CACHE_MAX_AGE_MS } from "@/lib/maintenance";
import { groupConversations } from "@/lib/conversations/group";

describe("Pembersihan cache suara", () => {
  let dir: string;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "lira-prune-"));
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("menghapus audio usang, menjaga audio baru dan catatan kuota", () => {
    const now = Date.now();
    const old = path.join(dir, "lama.azure.mp3");
    const fresh = path.join(dir, "baru.azure.mp3");
    const usage = path.join(dir, "usage.json");
    for (const f of [old, fresh, usage]) fs.writeFileSync(f, "x");
    const longAgo = new Date(now - TTS_CACHE_MAX_AGE_MS - 60_000);
    fs.utimesSync(old, longAgo, longAgo);
    fs.utimesSync(usage, longAgo, longAgo);

    expect(pruneStaleFiles(dir, TTS_CACHE_MAX_AGE_MS, now)).toBe(1);
    expect(fs.existsSync(old)).toBe(false);
    expect(fs.existsSync(fresh)).toBe(true);
    expect(fs.existsSync(usage)).toBe(true);
  });

  it("aman bila folder tidak ada", () => {
    expect(pruneStaleFiles(path.join(dir, "tidak-ada"), 1, Date.now())).toBe(0);
  });
});

describe("Pengelompokan kosong", () => {
  it("tidak menghasilkan kelompok bila tidak ada riwayat", () => {
    expect(groupConversations([], new Date())).toEqual([]);
  });
});
