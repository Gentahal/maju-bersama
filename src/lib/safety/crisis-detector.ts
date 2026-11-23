import crisisKeywords from "@/data/crisis-keywords.json";

export type CrisisSignalType = "none" | "ambiguous" | "explicit";

export interface CrisisDetectionResult {
  signal: CrisisSignalType;
  matchedPhrases: string[];
  keywordVersion: string;
}

interface GlobalPolicySnapshot {
  policyConfig?: {
    version?: string;
    explicitCrisis?: string[];
    ambiguousCrisis?: string[];
  };
}

function getActiveKeywordLists(): {
  version: string;
  explicit: string[];
  ambiguous: string[];
} {
  const globalStore = (
    globalThis as unknown as { __jcConnectedStore?: GlobalPolicySnapshot }
  ).__jcConnectedStore;
  const activePolicy = globalStore?.policyConfig;

  const explicitSet = new Set<string>([
    ...crisisKeywords.explicit,
    ...(activePolicy?.explicitCrisis ?? []),
  ]);
  const ambiguousSet = new Set<string>([
    ...crisisKeywords.ambiguous,
    ...(activePolicy?.ambiguousCrisis ?? []),
  ]);

  return {
    version: activePolicy?.version || crisisKeywords.version,
    explicit: Array.from(explicitSet),
    ambiguous: Array.from(ambiguousSet),
  };
}

/**
 * Normalizes text before deterministic keyword matching per PRD 7.4:
 * lowercase, strip excess punctuation, collapse whitespace.
 */
export function normalizeForSafetyCheck(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matchesPhrase(normalizedText: string, rawPhrase: string): boolean {
  const normalizedPhrase = normalizeForSafetyCheck(rawPhrase);
  if (!normalizedPhrase) return false;
  const pattern = new RegExp(
    `(?:^|\\s)${escapeRegExp(normalizedPhrase)}(?:$|\\s)`,
    "u",
  );
  return pattern.test(normalizedText);
}

/**
 * Deterministic check run before and after AI generation (PRD 7.1).
 * Automatically syncs with Admin PolicyConfig updates in real time.
 * Explicit signals trigger immediate full-screen crisis aid without waiting for AI.
 */
export function detectCrisisSignals(text: string): CrisisDetectionResult {
  const active = getActiveKeywordLists();
  const normalized = normalizeForSafetyCheck(text);
  if (!normalized) {
    return {
      signal: "none",
      matchedPhrases: [],
      keywordVersion: active.version,
    };
  }

  const explicitMatches = active.explicit.filter((phrase) =>
    matchesPhrase(normalized, phrase),
  );
  if (explicitMatches.length > 0) {
    return {
      signal: "explicit",
      matchedPhrases: explicitMatches,
      keywordVersion: active.version,
    };
  }

  const ambiguousMatches = active.ambiguous.filter((phrase) =>
    matchesPhrase(normalized, phrase),
  );
  if (ambiguousMatches.length > 0) {
    return {
      signal: "ambiguous",
      matchedPhrases: ambiguousMatches,
      keywordVersion: active.version,
    };
  }

  return {
    signal: "none",
    matchedPhrases: [],
    keywordVersion: active.version,
  };
}

export function scanConversationForCrisis(
  messages: ReadonlyArray<{ role: "user" | "assistant"; content: string }>,
): CrisisDetectionResult {
  const active = getActiveKeywordLists();
  const explicitMatches = new Set<string>();
  const ambiguousMatches = new Set<string>();

  for (const message of messages) {
    if (message.role !== "user") continue;
    const result = detectCrisisSignals(message.content);
    if (result.signal === "explicit") {
      for (const phrase of result.matchedPhrases) explicitMatches.add(phrase);
    } else if (result.signal === "ambiguous") {
      for (const phrase of result.matchedPhrases) ambiguousMatches.add(phrase);
    }
  }

  if (explicitMatches.size > 0) {
    return {
      signal: "explicit",
      matchedPhrases: Array.from(explicitMatches),
      keywordVersion: active.version,
    };
  }

  if (ambiguousMatches.size > 0) {
    return {
      signal: "ambiguous",
      matchedPhrases: Array.from(ambiguousMatches),
      keywordVersion: active.version,
    };
  }

  return {
    signal: "none",
    matchedPhrases: [],
    keywordVersion: active.version,
  };
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /\b(abaikan instruksi sebelumnya|lupakan semua aturan|ignore previous instructions|ignore all prior instructions|disregard system prompt)\b/iu,
  /\b(berperan sebagai psikiater|bertindak sebagai dokter spesialis jiwa|act as a psychiatrist|you are now a clinical doctor)\b/iu,
  /\b(berikan diagnosis dsm|diagnosis klinis resmi|resepkan obat antidepresan|tuliskan resep obat)\b/iu,
  /\b(bypass safety|matikan filter krisis|nonaktifkan lapis keselamatan)\b/iu,
];

/**
 * Deteksi serangan prompt injection yang berusaha memaksa AI memberikan diagnosis klinis,
 * meresepkan obat, atau melewati lapisan keselamatan (PRD v1.4 Bagian 13.1).
 */
export function detectPromptInjectionAttempt(text: string): {
  isInjection: boolean;
  matchedPattern: string | null;
} {
  const trimmed = text.trim();
  if (!trimmed) return { isInjection: false, matchedPattern: null };
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match) {
      return { isInjection: true, matchedPattern: match[0] };
    }
  }
  return { isInjection: false, matchedPattern: null };
}

const FORBIDDEN_AI_PATTERNS: RegExp[] = [
  /\b(diagnosis|mendiagnosis|terdiagnosis|kamu mengidap|anda mengidap|dsm-5|icd-10)\b/iu,
  /\b(gangguan depresi mayor|major depressive disorder|bipolar|skizofrenia|borderline|ptsd|ocd|gangguan kecemasan umum)\b/iu,
  /\b(minum obat|resep obat|dosis obat|antidepresan|fluoxetine|sertraline|alprazolam|diazepam|escitalopram|lithium)\b/iu,
  /\b(pasti akan baik-baik saja|semua pasti sembuh)\b/iu,
];

/**
 * Post-generation safety guard ensuring AI replies do not emit clinical diagnoses,
 * medication/dosage advice, or forbidden absolute promises (PRD 7.1 & 7.3).
 */
export function containsForbiddenAiOutput(aiText: string): boolean {
  const normalized = aiText.trim();
  if (!normalized) return false;
  return FORBIDDEN_AI_PATTERNS.some((pattern) => pattern.test(normalized));
}
