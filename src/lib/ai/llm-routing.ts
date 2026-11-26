import { isLocalEndpointUrl } from "./openai-compat";

/**
 * Fallback antar model di sisi LIRA.
 *
 * Model utama (HERMES_*) dicoba lebih dulu, lalu model cadangan dari LLM_FALLBACK_MODELS
 * (bisa diarahkan langsung ke 9Router lewat LLM_FALLBACK_BASE_URL). Model yang gagal
 * diistirahatkan sementara (cooldown) sehingga permintaan berikutnya langsung melewatinya,
 * tanpa menunggu retry panjang dari gateway.
 */
export interface LlmTarget {
  baseUrl: string;
  apiKey: string;
  model: string;
  isLocal: boolean;
}

const DEFAULT_BASE_URL = "http://127.0.0.1:8642/v1";
const DEFAULT_MODEL = "hermes-agent";
const MAX_EXTRA_PROVIDERS = 5;

export function normalizeBaseUrl(raw: string): string {
  return raw
    .trim()
    .replace(/\/chat\/completions\/?$/, "")
    .replace(/\/+$/, "");
}

function parseModelList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
}

export function getLlmTargets(env: NodeJS.ProcessEnv = process.env): LlmTarget[] {
  const primaryBase = normalizeBaseUrl(env.HERMES_BASE_URL || DEFAULT_BASE_URL);
  const primaryKey = env.HERMES_API_KEY?.trim() || "";
  const targets: LlmTarget[] = [
    {
      baseUrl: primaryBase,
      apiKey: primaryKey,
      model: env.HERMES_MODEL?.trim() || DEFAULT_MODEL,
      isLocal: isLocalEndpointUrl(primaryBase),
    },
  ];

  const fallbackBase = normalizeBaseUrl(env.LLM_FALLBACK_BASE_URL || primaryBase);
  const fallbackKey = env.LLM_FALLBACK_API_KEY?.trim() ?? primaryKey;
  for (const model of parseModelList(env.LLM_FALLBACK_MODELS)) {
    targets.push({
      baseUrl: fallbackBase,
      apiKey: fallbackKey || primaryKey,
      model,
      isLocal: isLocalEndpointUrl(fallbackBase),
    });
  }

  // Penyedia cloud tambahan (mis. Groq, Gemini, OpenRouter) agar bisa jalan tanpa Hermes/9Router lokal.
  for (let n = 1; n <= MAX_EXTRA_PROVIDERS; n += 1) {
    const base = env[`LLM_PROVIDER_${n}_BASE_URL`]?.trim();
    const models = parseModelList(env[`LLM_PROVIDER_${n}_MODELS`]);
    if (!base || models.length === 0) continue;
    const baseUrl = normalizeBaseUrl(base);
    const apiKey = env[`LLM_PROVIDER_${n}_API_KEY`]?.trim() ?? "";
    for (const model of models) {
      targets.push({ baseUrl, apiKey, model, isLocal: isLocalEndpointUrl(baseUrl) });
    }
  }

  const seen = new Set<string>();
  const unique = targets.filter((t) => {
    const key = targetKey(t);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Di Vercel, 127.0.0.1 menunjuk ke server Vercel sendiri, bukan laptop kamu: lewati endpoint lokal
  // (selama masih ada endpoint cloud) agar tidak ada percobaan sia-sia.
  if (env.VERCEL) {
    const remote = unique.filter((t) => !t.isLocal);
    if (remote.length > 0) return remote;
  }
  return unique;
}

export function targetKey(t: Pick<LlmTarget, "baseUrl" | "model">): string {
  return `${t.baseUrl}|${t.model}`;
}

declare global {
  var __liraLlmCooldownV2: Map<string, number> | undefined;
}

function cooldownMap(): Map<string, number> {
  if (!globalThis.__liraLlmCooldownV2) globalThis.__liraLlmCooldownV2 = new Map();
  return globalThis.__liraLlmCooldownV2;
}

/** Lama istirahat per jenis kegagalan. */
export function cooldownMsFor(status: number | undefined): number {
  if (status === 429) return 5 * 60_000; // kuota/rate limit habis
  // Model hilang/tidak ada. Tidak dibuat terlalu lama karena isi combo 9Router bisa diperbaiki sewaktu-waktu.
  if (status === 404 || status === 410) return 10 * 60_000;
  if (status === 401 || status === 403) return 10 * 60_000; // kunci salah
  return 2 * 60_000; // macet/timeout, 5xx, gangguan lain
}

export function markTargetFailure(
  t: LlmTarget,
  status: number | undefined,
  reason: string,
  now: number = Date.now(),
): void {
  const ms = cooldownMsFor(status);
  cooldownMap().set(targetKey(t), now + ms);
  console.warn(
    `[llm] ${t.model} gagal (${status ? `HTTP ${status}` : reason}); diistirahatkan ${Math.round(ms / 1000)} dtk, mencoba model berikutnya.`,
  );
}

export function markTargetSuccess(t: LlmTarget): void {
  cooldownMap().delete(targetKey(t));
}

/**
 * Urutan percobaan: model yang sehat sesuai urutan konfigurasi. Bila semua sedang
 * istirahat, tetap coba satu yang paling cepat selesai istirahatnya.
 */
export function orderTargetsByHealth(
  targets: ReadonlyArray<LlmTarget>,
  now: number = Date.now(),
): LlmTarget[] {
  const map = cooldownMap();
  const healthy = targets.filter((t) => (map.get(targetKey(t)) ?? 0) <= now);
  if (healthy.length > 0) return healthy;
  return [...targets]
    .sort((a, b) => (map.get(targetKey(a)) ?? 0) - (map.get(targetKey(b)) ?? 0))
    .slice(0, 1);
}

export function resetLlmCooldownForTests(): void {
  cooldownMap().clear();
}
