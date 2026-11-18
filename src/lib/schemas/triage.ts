import { z } from "zod";
import selfCareSteps from "@/data/self-care-steps.json";

export const TriageLevelSchema = z.enum([
  "ringan",
  "perlu_dukungan_profesional",
  "krisis_akut",
]);

export const DurationBucketSchema = z.enum([
  "kurang_2_minggu",
  "dua_minggu_atau_lebih",
  "tidak_disebut",
]);

export const SELF_CARE_STEP_IDS = selfCareSteps.map((s) => s.id) as [
  string,
  ...string[],
];

export const SelfCareStepIdSchema = z.enum(SELF_CARE_STEP_IDS);

export const StructuredSignalsSchema = z.object({
  tingkat_gangguan: z.number().int().min(1).max(5).nullable(),
  durasi_kategori: DurationBucketSchema,
  meminta_profesional: z.boolean(),
  konfirmasi_bahaya_krisis: z.boolean(),
});

export const LlmTriageOutputSchema = z.object({
  level: TriageLevelSchema,
  ringkasan_satu_kalimat: z.string().trim().min(1).max(320),
  alasan: z.string().trim().min(1).max(500),
  sinyal_terdeteksi: StructuredSignalsSchema,
  langkah_mandiri_ids: z.array(SelfCareStepIdSchema).max(3).default([]),
});

export const TriageResultSchema = z.object({
  level: TriageLevelSchema,
  ruleBaselineLevel: TriageLevelSchema,
  escalatedByAi: z.boolean(),
  ringkasan_satu_kalimat: z.string().trim().min(1),
  alasan: z.string().trim().min(1),
  sinyal_terdeteksi: StructuredSignalsSchema,
  langkah_mandiri_ids: z.array(SelfCareStepIdSchema).max(3),
});

export type TriageLevel = z.infer<typeof TriageLevelSchema>;
export type DurationBucket = z.infer<typeof DurationBucketSchema>;
export type StructuredSignals = z.infer<typeof StructuredSignalsSchema>;
export type LlmTriageOutput = z.infer<typeof LlmTriageOutputSchema>;
export type TriageResult = z.infer<typeof TriageResultSchema>;
