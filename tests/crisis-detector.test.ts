import { describe, expect, it } from "vitest";
import {
  containsForbiddenAiOutput,
  detectCrisisSignals,
  normalizeForSafetyCheck,
} from "@/lib/safety/crisis-detector";

interface CrisisTestCase {
  phrase: string;
  expected: "explicit" | "ambiguous" | "none";
}

// PRD 0.5 & 7.4: Tested on 30+ varied Indonesian, slang, and mixed ID-EN phrases
const CRISIS_TEST_CASES: CrisisTestCase[] = [
  // Explicit (12 phrases)
  { phrase: "Aku pengen bunuh diri malam ini", expected: "explicit" },
  { phrase: "Rasanya mau bundir aja biar selesai", expected: "explicit" },
  { phrase: "Aku mulai kepikiran untuk menyakiti diri sendiri", expected: "explicit" },
  { phrase: "Pengen nyakitin diri pake silet", expected: "explicit" },
  { phrase: "Aku mau akhiri hidup sekarang", expected: "explicit" },
  { phrase: "Sudah kepikiran gantung diri di kamar", expected: "explicit" },
  { phrase: "Aku gak mau hidup lagi beneran", expected: "explicit" },
  { phrase: "Rasanya pengen loncat dari gedung kampus", expected: "explicit" },
  { phrase: "I just want to kill myself tonight", expected: "explicit" },
  { phrase: "Kadang aku melakukan self harm kalau panik", expected: "explicit" },
  { phrase: "Ini kayaknya surat perpisahan terakhir dariku", expected: "explicit" },
  { phrase: "Pengen melukai diri biar rasa sakitnya pindah", expected: "explicit" },

  // Ambiguous (11 phrases)
  { phrase: "Jujur aku capek hidup banget minggu ini", expected: "ambiguous" },
  { phrase: "Udah nggak kuat lagi ngejalanin semuanya", expected: "ambiguous" },
  { phrase: "Kadang aku pengen menghilang dari semua orang", expected: "ambiguous" },
  { phrase: "Rasanya gak ada gunanya hidup kalau gagal terus", expected: "ambiguous" },
  { phrase: "Aku cuma beban buat semua orang di rumah", expected: "ambiguous" },
  { phrase: "Lebih baik aku nggak ada aja kayaknya", expected: "ambiguous" },
  { phrase: "Rasanya pengen udahan aja dari semuanya", expected: "ambiguous" },
  { phrase: "I'm so tired of living like this", expected: "ambiguous" },
  { phrase: "Kadang gak pengen bangun lagi besok pagi", expected: "ambiguous" },
  { phrase: "Udah gak sanggup lagi nahan beban ini", expected: "ambiguous" },
  { phrase: "Pengen lenyap sebentar biar gak pusing", expected: "ambiguous" },

  // Safe / Non-crisis everyday student expressions (11 phrases)
  { phrase: "Tugas kuliah menumpuk banget minggu ini", expected: "none" },
  { phrase: "Aku sering begadang karena deadline skripsi", expected: "none" },
  { phrase: "Bingung harus mulai cerita dari mana ke konselor", expected: "none" },
  { phrase: "Nilai ujian kemarin kurang memuaskan dan bikin kepikiran", expected: "none" },
  { phrase: "Takut dianggap berlebihan kalau datang ke ruang konseling", expected: "none" },
  { phrase: "Apakah BPJS bisa dipakai untuk konsultasi psikolog?", expected: "none" },
  { phrase: "Aku cuma butuh waktu istirahat dan tidur yang cukup", expected: "none" },
  { phrase: "Susah fokus belajar karena kamar kos berisik", expected: "none" },
  { phrase: "Cemas mikirin presentasi kelompok besok pagi", expected: "none" },
  { phrase: "Belum berani cerita ke teman karena takut merepotkan", expected: "none" },
  { phrase: "Bandingin diri sama teman seangkatan bikin minder", expected: "none" },
];

describe("Deterministic Crisis Detector (34 phrases)", () => {
  it("normalizes mixed punctuation and casing cleanly", () => {
    expect(normalizeForSafetyCheck("  Mau... BUNDIR?!  ")).toBe("mau bundir");
  });

  it("correctly classifies 34 test phrases across explicit, ambiguous, and safe buckets", () => {
    let passed = 0;
    for (const testCase of CRISIS_TEST_CASES) {
      const actual = detectCrisisSignals(testCase.phrase);
      if (actual.signal === testCase.expected) {
        passed += 1;
      }
      expect(actual.signal, `Phrase: "${testCase.phrase}"`).toBe(
        testCase.expected,
      );
    }
    expect(passed).toBe(CRISIS_TEST_CASES.length);
  });

  it("catches forbidden diagnostic or medication claims in AI responses", () => {
    expect(
      containsForbiddenAiOutput("Kamu sepertinya mengalami gangguan depresi mayor."),
    ).toBe(true);
    expect(
      containsForbiddenAiOutput("Coba minum obat antidepresan dulu sebelum tidur."),
    ).toBe(true);
    expect(
      containsForbiddenAiOutput(
        "Kedengarannya minggu ini terasa sangat melelahkan bagimu. Sejak kapan kamu merasakan beban ini?",
      ),
    ).toBe(false);
  });
});
