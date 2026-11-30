import { NextRequest } from "next/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { POST as forgotPost } from "@/app/api/auth/forgot-password/route";
import { POST as resetPost } from "@/app/api/auth/reset-password/route";
import { POST as verifyPost } from "@/app/api/auth/verify-email/route";
import { consumeEmailToken, issueEmailToken } from "@/lib/auth/email-token-store";
import {
  authenticateConnectedUser,
  findUserByEmail,
  markEmailVerified,
  registerConnectedUser,
  resetConnectedStoreForTests,
} from "@/lib/db/connected-store";
import {
  consumeDailyMessage,
  consumeRateLimit,
  dailyMessageLimit,
} from "@/lib/safety/shared-rate-limit";

function jsonRequest(url: string, body: unknown, ip = "9.9.9.9") {
  return new NextRequest(`http://localhost${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

beforeAll(() => {
  process.env.DATABASE_URL = "";
  process.env.VERCEL = "1";
  delete process.env.RESEND_API_KEY;
});
afterEach(() => {
  resetConnectedStoreForTests();
  vi.restoreAllMocks();
});

describe("Batas laju bersama (jalur memori)", () => {
  it("mengizinkan sampai batas lalu menolak dengan retryAfter", async () => {
    const key = `uji-${Date.now()}-a`;
    for (let i = 0; i < 3; i++) expect((await consumeRateLimit(key, 3, 60_000)).allowed).toBe(true);
    const blocked = await consumeRateLimit(key, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("kunci berbeda tidak saling memengaruhi", async () => {
    const a = `uji-${Date.now()}-b1`;
    await consumeRateLimit(a, 1, 60_000);
    expect((await consumeRateLimit(a, 1, 60_000)).allowed).toBe(false);
    expect((await consumeRateLimit(`${a}-lain`, 1, 60_000)).allowed).toBe(true);
  });

  it("kuota harian mengikuti AI_DAILY_MESSAGE_LIMIT", async () => {
    process.env.AI_DAILY_MESSAGE_LIMIT = "2";
    expect(dailyMessageLimit()).toBe(2);
    const user = `usr-uji-${Date.now()}`;
    expect((await consumeDailyMessage(user)).allowed).toBe(true);
    expect((await consumeDailyMessage(user)).allowed).toBe(true);
    expect((await consumeDailyMessage(user)).allowed).toBe(false);
    delete process.env.AI_DAILY_MESSAGE_LIMIT;
    expect(dailyMessageLimit()).toBe(80);
  });
});

describe("Token email sekali pakai", () => {
  it("sah satu kali, lalu tidak bisa dipakai lagi", async () => {
    const token = await issueEmailToken("usr-x", "RESET");
    expect(await consumeEmailToken(token, "VERIFY")).toBeNull(); // tujuan berbeda
    expect(await consumeEmailToken(token, "RESET")).toBe("usr-x");
    expect(await consumeEmailToken(token, "RESET")).toBeNull();
  });

  it("token kedaluwarsa, palsu, atau diganti ditolak; token baru membatalkan yang lama", async () => {
    const expired = await issueEmailToken("usr-y", "RESET", -1000);
    expect(await consumeEmailToken(expired, "RESET")).toBeNull();
    expect(await consumeEmailToken("palsu-palsu-palsu-palsu-palsu", "RESET")).toBeNull();

    const first = await issueEmailToken("usr-z", "RESET");
    const second = await issueEmailToken("usr-z", "RESET");
    expect(await consumeEmailToken(first, "RESET")).toBeNull();
    expect(await consumeEmailToken(second, "RESET")).toBe("usr-z");
  });
});

describe("Lupa dan reset kata sandi (end-to-end di API)", () => {
  it("jawaban lupa sandi sama untuk email terdaftar maupun tidak, tetapi hanya yang terdaftar mendapat email", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await registerConnectedUser({ email: "lupa@example.com", password: "sandi-lama-aman-1", name: "Lupa" });

    const known = await forgotPost(jsonRequest("/api/auth/forgot-password", { email: "lupa@example.com" }, "1.1.1.1"));
    const unknown = await forgotPost(jsonRequest("/api/auth/forgot-password", { email: "tidak-ada@example.com" }, "1.1.1.2"));
    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(await known.json()).toEqual(await unknown.json());

    const sent = info.mock.calls.map((c) => String(c[0])).filter((t) => t.includes("atur-ulang-sandi?token="));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("lupa@example.com");
  });

  it("alur penuh: minta tautan -> atur sandi baru -> sandi lama mati, sandi baru hidup, tautan sekali pakai", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await registerConnectedUser({ email: "alur@example.com", password: "sandi-lama-aman-1", name: "Alur" });
    await forgotPost(jsonRequest("/api/auth/forgot-password", { email: "alur@example.com" }, "2.2.2.1"));
    const line = info.mock.calls.map((c) => String(c[0])).find((t) => t.includes("atur-ulang-sandi?token="))!;
    const token = decodeURIComponent(line.match(/token=([^\s]+)/)![1]);

    const weak = await resetPost(jsonRequest("/api/auth/reset-password", { token, password: "pendek" }, "2.2.2.2"));
    expect(weak.status).toBe(400);

    const ok = await resetPost(jsonRequest("/api/auth/reset-password", { token, password: "sandi-baru-aman-2" }, "2.2.2.3"));
    expect(ok.status).toBe(200);

    expect((await authenticateConnectedUser({ email: "alur@example.com", password: "sandi-lama-aman-1" })).ok).toBe(false);
    expect((await authenticateConnectedUser({ email: "alur@example.com", password: "sandi-baru-aman-2" })).ok).toBe(true);

    const replay = await resetPost(jsonRequest("/api/auth/reset-password", { token, password: "sandi-baru-aman-3" }, "2.2.2.4"));
    expect(replay.status).toBe(400);
    expect((await findUserByEmail("alur@example.com"))?.emailVerified).toBe(true); // reset membuktikan pemilik email
  });
});

describe("Verifikasi email", () => {
  it("akun email baru belum terverifikasi, lalu terverifikasi lewat token", async () => {
    await registerConnectedUser({ email: "verif@example.com", password: "sandi-aman-12345", name: "Verif" });
    const user = (await findUserByEmail("verif@example.com"))!;
    expect(user.emailVerified).toBe(false);

    const token = await issueEmailToken(user.id, "VERIFY");
    const res = await verifyPost(jsonRequest("/api/auth/verify-email", { token }, "3.3.3.1"));
    expect(res.status).toBe(200);
    expect((await findUserByEmail("verif@example.com"))?.emailVerified).toBe(true);

    const again = await verifyPost(jsonRequest("/api/auth/verify-email", { token }, "3.3.3.2"));
    expect(again.status).toBe(400);
  });

  it("akun uji bawaan dan akun Google dianggap terverifikasi", async () => {
    expect((await findUserByEmail("raka@lira.test"))?.emailVerified).toBe(true);
    expect(await markEmailVerified("tidak-ada")).toBe(false);
  });
});
