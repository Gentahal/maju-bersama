import { z } from "zod";
import selfCareSteps from "@/data/self-care-steps.json";
import domainKnowledge from "@/data/domain-knowledge.json";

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

/**
 * Kebutuhan pengguna (dipilih pengguna / ditebak AI): didengar saja, butuh saran,
 * atau "seimbang" = didengar sambil dibantu mencari jalan keluar.
 */
export const SupportNeedSchema = z.enum([
  "didengar",
  "seimbang",
  "solusi",
  "belum_jelas",
]);

/**
 * Jenis stres (internal, TIDAK pernah ditampilkan sebagai label ke pengguna):
 * - eustress: tekanan yang terasa sebagai tantangan/peluang (challenge appraisal)
 * - distress: tekanan yang terasa mengancam/membebani (threat appraisal)
 */
export const StressTypeSchema = z.enum(["eustress", "distress", "belum_jelas"]);

export const DOMAIN_IDS = domainKnowledge.domains.map((d) => d.id) as [
  string,
  ...string[],
];
export const LifeDomainSchema = z.enum(DOMAIN_IDS);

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
  kebutuhan: SupportNeedSchema.default("belum_jelas"),
  jenis_stres: StressTypeSchema.default("belum_jelas"),
  domain: z.array(LifeDomainSchema).max(3).default([]),
  poin_pembahasan: z.array(z.string().trim().min(1).max(220)).max(5).default([]),
  validasi: z.string().trim().max(600).default(""),
  sinyal_kekerasan: z.boolean().default(false),
  kesimpulan: z.string().trim().max(400).default(""),
  kalimat_coping: z.string().trim().max(300).default(""),
});

/**
 * Gateway LLM memotong respons panjang (~700 karakter), jadi evaluasi dipecah menjadi
 * dua panggilan paralel yang ringkas. Domain dihitung deterministik dari kata kunci.
 */
export const LlmTriageCoreSchema = z.object({
  level: TriageLevelSchema,
  ringkasan_satu_kalimat: z.string().trim().min(1).max(320),
  alasan: z.string().trim().min(1).max(500),
  sinyal_terdeteksi: StructuredSignalsSchema,
  langkah_mandiri_ids: z.array(SelfCareStepIdSchema).max(3).default([]),
  kebutuhan: SupportNeedSchema.default("belum_jelas"),
  jenis_stres: StressTypeSchema.default("belum_jelas"),
  sinyal_kekerasan: z.boolean().default(false),
});

/** Penutup percakapan: kesimpulan + jembatan ke langkah coping (panggilan terpisah agar ringkas). */
export const LlmClosingSchema = z.object({
  kesimpulan: z.string().trim().max(400).default(""),
  kalimat_coping: z.string().trim().max(300).default(""),
});

export const LlmSummarySchema = z.object({
  poin_pembahasan: z.array(z.string().trim().min(1).max(220)).max(5).default([]),
  validasi: z.string().trim().max(600).default(""),
});

export const TriageResultSchema = z.object({
  level: TriageLevelSchema,
  ruleBaselineLevel: TriageLevelSchema,
  escalatedByAi: z.boolean(),
  ringkasan_satu_kalimat: z.string().trim().min(1),
  alasan: z.string().trim().min(1),
  sinyal_terdeteksi: StructuredSignalsSchema,
  langkah_mandiri_ids: z.array(SelfCareStepIdSchema).max(3),
  kebutuhan: SupportNeedSchema.default("belum_jelas"),
  jenis_stres: StressTypeSchema.default("belum_jelas"),
  domain: z.array(LifeDomainSchema).max(3).default([]),
  poin_pembahasan: z.array(z.string().trim().min(1).max(220)).max(5).default([]),
  validasi: z.string().trim().max(600).default(""),
  sinyal_kekerasan: z.boolean().default(false),
  kesimpulan: z.string().trim().max(400).default(""),
  kalimat_coping: z.string().trim().max(300).default(""),
});

export type TriageLevel = z.infer<typeof TriageLevelSchema>;
export type DurationBucket = z.infer<typeof DurationBucketSchema>;
export type StructuredSignals = z.infer<typeof StructuredSignalsSchema>;
export type LlmTriageOutput = z.infer<typeof LlmTriageOutputSchema>;
export type TriageResult = z.infer<typeof TriageResultSchema>;
export type TriageResultInput = z.input<typeof TriageResultSchema>;
export type SupportNeed = z.infer<typeof SupportNeedSchema>;
export type StressType = z.infer<typeof StressTypeSchema>;
export type LifeDomain = z.infer<typeof LifeDomainSchema>;
