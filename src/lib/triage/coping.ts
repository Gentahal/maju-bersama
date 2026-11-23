import selfCareSteps from "@/data/self-care-steps.json";
import type { StressType, TriageLevel } from "@/lib/schemas/triage";

type StressFit = "eustress" | "distress" | "semua";

const STEP_FIT = new Map<string, StressFit>(
  selfCareSteps.map((s) => [s.id, (s.cocokUntukStres ?? "semua") as StressFit]),
);

/**
 * Langkah bawaan bila pilihan AI kurang/tidak cocok:
 * - eustress → reappraisal tegang jadi tenaga, pecah prioritas, jeda pemulihan (Crum 2013; Jamieson)
 * - distress → menenangkan tubuh, welas diri (Neff), terhubung dengan orang tepercaya
 */
const DEFAULT_STEPS: Record<StressType, string[]> = {
  eustress: ["ubah-tegang-jadi-tenaga", "tiga-prioritas-hari-ini", "jeda-pemulihan-15-menit"],
  distress: ["cyclic-sighing", "jeda-welas-diri", "kirim-pesan-orang-tepercaya"],
  belum_jelas: ["pernapasan-kotak-4-4-4", "tiga-prioritas-hari-ini", "kirim-pesan-orang-tepercaya"],
};

function fitsStress(stepId: string, stress: StressType): boolean {
  const fit = STEP_FIT.get(stepId);
  if (!fit) return false;
  if (stress === "belum_jelas" || fit === "semua") return true;
  return fit === stress;
}

/**
 * Memastikan langkah coping cocok dengan jenis tekanan:
 * langkah "semangati tantangan" tidak diberikan pada distress, dan sebaliknya.
 * Menghasilkan 2–3 langkah dari pustaka terkurasi; kosong untuk krisis.
 */
export function selectCopingSteps(
  aiPickedIds: ReadonlyArray<string>,
  stress: StressType,
  level: TriageLevel,
): string[] {
  if (level === "krisis_akut") return [];
  const picked = aiPickedIds.filter((id) => fitsStress(id, stress));
  const result = Array.from(new Set(picked)).slice(0, 3);
  for (const id of DEFAULT_STEPS[stress]) {
    if (result.length >= 2) break;
    if (!result.includes(id) && STEP_FIT.has(id)) result.push(id);
  }
  return result.slice(0, 3);
}
