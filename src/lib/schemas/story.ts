import { z } from "zod";

export const StorySheetSchema = z.object({
  perasaan: z.string().max(1200).default(""),
  durasi: z.string().max(400).default(""),
  pemicu: z.string().max(800).default(""),
  tingkat_gangguan: z.number().int().min(1).max(5).nullable().default(null),
  yang_sudah_dicoba: z.string().max(800).default(""),
  pertanyaan: z.string().max(800).default(""),
  kalimat_pembuka: z.string().max(500).default(""),
});

export type StorySheet = z.infer<typeof StorySheetSchema>;

export type StorySectionKey = keyof StorySheet;

export type StorySectionSelection = Record<StorySectionKey, boolean>;

export const DEFAULT_STORY_SHEET: StorySheet = {
  perasaan: "",
  durasi: "",
  pemicu: "",
  tingkat_gangguan: null,
  yang_sudah_dicoba: "",
  pertanyaan: "",
  kalimat_pembuka: "Aku bingung mulai dari mana, tapi belakangan ini aku merasa...",
};

export const DEFAULT_STORY_SELECTION: StorySectionSelection = {
  perasaan: true,
  durasi: true,
  pemicu: true,
  tingkat_gangguan: true,
  yang_sudah_dicoba: true,
  pertanyaan: true,
  kalimat_pembuka: true,
};
