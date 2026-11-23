import domainKnowledge from "@/data/domain-knowledge.json";
import {
  matchesPhrase,
  normalizeForSafetyCheck,
} from "@/lib/safety/crisis-detector";
import type { LifeDomain } from "@/lib/schemas/triage";

export interface DomainCard {
  id: string;
  label: string;
  topikLabel?: string;
  topikDeskripsi?: string;
  pembuka?: string;
  kataKunci: string[];
  konteks: string;
  gali: string[];
  hindari: string[];
  catatanKultural: string;
}

export const DOMAIN_CARDS = domainKnowledge.domains as DomainCard[];

export const DOMAIN_LABELS: Record<string, string> = Object.fromEntries(
  DOMAIN_CARDS.map((d) => [d.id, d.label]),
);

export const DOMAIN_KNOWLEDGE_VERSION = domainKnowledge.version;

/**
 * Deteksi domain kehidupan secara deterministik dari pesan pengguna (kata kunci utuh),
 * diurutkan dari yang paling sering disebut. Dipakai untuk menyisipkan kartu pengetahuan
 * ke prompt Lira tanpa memanggil model tambahan.
 */
export function detectLifeDomains(
  userTexts: ReadonlyArray<string>,
  limit = 2,
): LifeDomain[] {
  const normalized = userTexts.map(normalizeForSafetyCheck).filter(Boolean);
  if (normalized.length === 0) return [];

  const scored = DOMAIN_CARDS.map((card) => {
    let score = 0;
    for (const text of normalized) {
      for (const kw of card.kataKunci) {
        if (matchesPhrase(text, kw)) score += 1;
      }
    }
    return { id: card.id, score };
  })
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((d) => d.id as LifeDomain);
}

/** Sinyal kekerasan / bahaya dari orang lain (KDRT, kekerasan seksual, ancaman). */
export function detectViolenceSignal(text: string): boolean {
  const normalized = normalizeForSafetyCheck(text);
  if (!normalized) return false;
  return domainKnowledge.sinyalKekerasan.frasa.some((phrase) =>
    matchesPhrase(normalized, phrase),
  );
}

export function scanConversationForViolence(
  messages: ReadonlyArray<{ role: "user" | "assistant"; content: string }>,
): boolean {
  return messages.some(
    (m) => m.role === "user" && detectViolenceSignal(m.content),
  );
}

/** Menyusun tambahan system prompt berisi kartu pengetahuan domain yang terdeteksi. */
export function buildDomainKnowledgeAddendum(
  domainIds: ReadonlyArray<string>,
): string {
  const cards = DOMAIN_CARDS.filter((c) => domainIds.includes(c.id));
  if (cards.length === 0) return "";

  const blocks = cards.map(
    (c) => `### ${c.label}
- Konteks: ${c.konteks}
- Contoh hal yang bisa digali (pilih satu yang relevan, jangan diborong): ${c.gali.join(" | ")}
- Hindari: ${c.hindari.join(" | ")}
- Catatan kultural: ${c.catatanKultural}`,
  );

  return `

PENGETAHUAN DOMAIN (panduan cara mendengar, bukan materi diagnosis):
${blocks.join("\n\n")}`;
}
