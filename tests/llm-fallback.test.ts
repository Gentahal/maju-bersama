import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cooldownMsFor,
  getLlmTargets,
  markTargetFailure,
  markTargetSuccess,
  orderTargetsByHealth,
  resetLlmCooldownForTests,
} from "@/lib/ai/llm-routing";

const ENV = {
  HERMES_BASE_URL: "http://127.0.0.1:8642/v1",
  HERMES_API_KEY: "hermes-key",
  HERMES_MODEL: "jembatan-curhat",
  LLM_FALLBACK_BASE_URL: "http://127.0.0.1:20128/v1/chat/completions",
  LLM_FALLBACK_API_KEY: "router-key",
  LLM_FALLBACK_MODELS: "hermes-combo, cf/@cf/meta/llama-3.1-8b-instruct-fp8-fast ,hermes-combo",
} as unknown as NodeJS.ProcessEnv;

describe("Fallback antar model (Hermes → 9Router)", () => {
  beforeEach(() => {
    resetLlmCooldownForTests();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it("menyusun urutan: model utama Hermes lalu cadangan 9Router (tanpa duplikat)", () => {
    const targets = getLlmTargets(ENV);
    expect(targets.map((t) => t.model)).toEqual([
      "jembatan-curhat",
      "hermes-combo",
      "cf/@cf/meta/llama-3.1-8b-instruct-fp8-fast",
    ]);
    expect(targets[1].baseUrl).toBe("http://127.0.0.1:20128/v1");
    expect(targets[1].apiKey).toBe("router-key");
    expect(targets[0].apiKey).toBe("hermes-key");
  });

  it("menambahkan penyedia cloud bernomor setelah cadangan 9Router", () => {
    const targets = getLlmTargets({
      ...ENV,
      LLM_PROVIDER_1_BASE_URL: "https://api.groq.com/openai/v1/",
      LLM_PROVIDER_1_API_KEY: "groq-key",
      LLM_PROVIDER_1_MODELS: "openai/gpt-oss-120b",
      LLM_PROVIDER_2_BASE_URL: "https://openrouter.ai/api/v1",
      LLM_PROVIDER_2_MODELS: "meta-llama/llama-3.3-70b-instruct:free",
    } as unknown as NodeJS.ProcessEnv);
    const cloud = targets.filter((t) => !t.isLocal);
    expect(cloud.map((t) => t.model)).toEqual([
      "openai/gpt-oss-120b",
      "meta-llama/llama-3.3-70b-instruct:free",
    ]);
    expect(cloud[0].baseUrl).toBe("https://api.groq.com/openai/v1");
    expect(cloud[0].apiKey).toBe("groq-key");
  });

  it("di Vercel endpoint lokal dilewati selama ada endpoint cloud", () => {
    const withCloud = getLlmTargets({
      ...ENV,
      VERCEL: "1",
      LLM_PROVIDER_1_BASE_URL: "https://api.groq.com/openai/v1",
      LLM_PROVIDER_1_API_KEY: "k",
      LLM_PROVIDER_1_MODELS: "openai/gpt-oss-120b",
    } as unknown as NodeJS.ProcessEnv);
    expect(withCloud.every((t) => !t.isLocal)).toBe(true);
    expect(withCloud).toHaveLength(1);

    // Tanpa endpoint cloud sama sekali, konfigurasi lokal tetap dikembalikan (galatnya jelas di log).
    const onlyLocal = getLlmTargets({ ...ENV, VERCEL: "1" } as unknown as NodeJS.ProcessEnv);
    expect(onlyLocal.length).toBeGreaterThan(0);
  });

  it("tanpa LLM_FALLBACK_MODELS hanya memakai model utama", () => {
    const targets = getLlmTargets({ HERMES_MODEL: "x" } as unknown as NodeJS.ProcessEnv);
    expect(targets).toHaveLength(1);
  });

  it("lama istirahat sesuai jenis kegagalan", () => {
    expect(cooldownMsFor(429)).toBe(5 * 60_000);
    expect(cooldownMsFor(410)).toBe(10 * 60_000);
    expect(cooldownMsFor(undefined)).toBe(2 * 60_000);
  });

  it("model yang kehabisan kuota dilewati sampai masa istirahat selesai", () => {
    const targets = getLlmTargets(ENV);
    const now = 1_000_000;
    markTargetFailure(targets[0], 429, "kuota", now);
    expect(orderTargetsByHealth(targets, now + 1000)[0].model).toBe("hermes-combo");
    expect(orderTargetsByHealth(targets, now + 5 * 60_000 + 1)[0].model).toBe(
      "jembatan-curhat",
    );
  });

  it("bila semua sedang istirahat, tetap mencoba yang paling cepat pulih", () => {
    const targets = getLlmTargets(ENV);
    const now = 2_000_000;
    markTargetFailure(targets[0], 410, "hilang", now);
    markTargetFailure(targets[1], 429, "kuota", now);
    markTargetFailure(targets[2], undefined, "macet", now);
    const order = orderTargetsByHealth(targets, now + 1);
    expect(order).toHaveLength(1);
    expect(order[0].model).toBe("cf/@cf/meta/llama-3.1-8b-instruct-fp8-fast");
  });

  it("keberhasilan menghapus masa istirahat", () => {
    const targets = getLlmTargets(ENV);
    markTargetFailure(targets[0], 429, "kuota", 3_000_000);
    markTargetSuccess(targets[0]);
    expect(orderTargetsByHealth(targets, 3_000_001)[0].model).toBe("jembatan-curhat");
  });
});
