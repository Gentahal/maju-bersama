import { describe, expect, it, vi } from "vitest";
import { signTransient, verifyTransient } from "@/lib/auth/token";

vi.stubEnv("SESSION_SECRET", "uji-tautan-juri-minimal-32-karakter-ok");

describe("tautan juri", () => {
  it("token valid dibaca dan kedaluwarsa ditolak", () => {
    const t = signTransient({ kind: "judge", id: "abc123def0" }, 60);
    expect(verifyTransient<{ kind: string; id: string }>(t)?.kind).toBe("judge");
    expect(verifyTransient(t, Date.now() + 120_000)).toBeNull();
  });
  it("token yang diubah ditolak", () => {
    const t = signTransient({ kind: "judge", id: "abc123def0" }, 60);
    expect(verifyTransient(t.slice(0, -2) + "xx")).toBeNull();
  });
});
