import type { DbTriageLevel } from "@/lib/db/connected-store";
import type { StorySheet } from "@/lib/schemas/story";
import {
  detectCrisisSignals,
  type CrisisSignalType,
} from "@/lib/safety/crisis-detector";

const RANK: Record<DbTriageLevel, number> = {
  RINGAN: 1,
  PROFESIONAL: 2,
  KRISIS: 3,
};

export function maxDbTriageLevel(
  ...levels: DbTriageLevel[]
): DbTriageLevel {
  return levels.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), "RINGAN");
}

/**
 * Menentukan level tiket di SERVER (PRD §7: level hanya boleh naik, tidak boleh turun).
 * - aiLevel  = maks(level dari klien, sinyal krisis sesi, pindaian Lapis 0 atas Lembar Cerita & transkrip)
 * - finalLevel = maks(aiLevel, PROFESIONAL): pengguna memilih dikirim ke profesional,
 *   jadi tiket minimal PROFESIONAL dan tiket KRISIS tetap KRISIS.
 */
export function resolveTicketTriageLevels(params: {
  clientAiLevel: DbTriageLevel;
  sessionCrisisSignal?: CrisisSignalType;
  storySheet: StorySheet;
  rawTranscript?: ReadonlyArray<{ role: "user" | "assistant"; content: string }>;
}): { aiLevel: DbTriageLevel; finalLevel: DbTriageLevel } {
  const textsToScan = [
    params.storySheet.perasaan,
    params.storySheet.durasi,
    params.storySheet.pemicu,
    params.storySheet.yang_sudah_dicoba,
    params.storySheet.pertanyaan,
    params.storySheet.kalimat_pembuka,
    ...(params.rawTranscript ?? [])
      .filter((m) => m.role === "user")
      .map((m) => m.content),
  ];
  const explicitInContent = textsToScan.some(
    (text) => detectCrisisSignals(text).signal === "explicit",
  );

  const aiLevel = maxDbTriageLevel(
    params.clientAiLevel,
    params.sessionCrisisSignal === "explicit" || explicitInContent
      ? "KRISIS"
      : "RINGAN",
  );
  return { aiLevel, finalLevel: maxDbTriageLevel(aiLevel, "PROFESIONAL") };
}
