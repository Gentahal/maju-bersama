import { describe, expect, it, vi } from "vitest";
import { buildPrintableSections } from "@/lib/pdf/story-sheet";
import {
  DEFAULT_STORY_SELECTION,
  DEFAULT_STORY_SHEET,
} from "@/lib/schemas/story";
import { useSessionStore } from "@/store/session-store";

describe("Story Sheet PDF Sections & Session Store Stages", () => {
  it("excludes toggled-off and empty sections when building printable PDF sections", () => {
    const sections = buildPrintableSections(
      {
        ...DEFAULT_STORY_SHEET,
        perasaan: "Merasa tertekan dengan tugas akhir.",
        durasi: "3 minggu",
        pemicu: "",
        tingkat_gangguan: 4,
        kalimat_pembuka: "Aku bingung mulai dari mana, tapi...",
      },
      {
        ...DEFAULT_STORY_SELECTION,
        durasi: false,
      },
    );

    const keys = sections.map((s) => s.key);
    expect(keys).toEqual(["perasaan", "tingkat_gangguan", "kalimat_pembuka"]);
    expect(sections[0].quote).toBe(true);
    expect(sections[1].ratingScore).toBe(4);
    expect(sections[2].boxed).toBe(true);
  });

  it("routes triage levels to matching surface/crisis stages and resets cleanly", () => {
    const store = useSessionStore.getState();
    store.clearAllData();

    store.acceptOnboarding();
    expect(useSessionStore.getState().hasConsented).toBe(true);
    expect(useSessionStore.getState().ageStatus).toBe("adult_18_plus");

    store.setTriageResult({
      level: "perlu_dukungan_profesional",
      ruleBaselineLevel: "perlu_dukungan_profesional",
      escalatedByAi: false,
      ringkasan_satu_kalimat: "Kesulitan tidur dan fokus sudah 3 minggu.",
      alasan: "Durasi lebih dari 2 minggu dengan gangguan sedang.",
      sinyal_terdeteksi: {
        tingkat_gangguan: 3,
        durasi_kategori: "dua_minggu_atau_lebih",
        meminta_profesional: false,
        konfirmasi_bahaya_krisis: false,
      },
      langkah_mandiri_ids: [],
    });

    expect(useSessionStore.getState().stage).toBe("result_profesional");
    expect(useSessionStore.getState().depthStep).toBe(0);

    store.setManualFallbackNotice(true);
    store.clearAllData();
    expect(useSessionStore.getState().manualFallbackNotice).toBe(false);
    expect(useSessionStore.getState().stage).toBe("chat");
    expect(useSessionStore.getState().hasConsented).toBe(false);
  });

  it("records under-18 status and revokes consent flag", () => {
    const store = useSessionStore.getState();
    store.acceptOnboarding();
    store.markUnder18();

    expect(useSessionStore.getState().ageStatus).toBe("under_18");
    expect(useSessionStore.getState().hasConsented).toBe(false);
  });

  it("revokes ephemeral voiceNote object URLs when clearing all session data", () => {
    const store = useSessionStore.getState();
    store.clearAllData();

    const revokeSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => undefined);

    store.addMessage({
      id: "user-vn-1",
      role: "user",
      content: "Sulit tidur beberapa hari terakhir.",
      voiceNote: {
        objectUrl: "blob:http://localhost:3000/voice-1",
        mimeType: "audio/webm",
        durationSec: 9,
      },
    });

    store.clearAllData();

    expect(revokeSpy).toHaveBeenCalledWith(
      "blob:http://localhost:3000/voice-1",
    );
    expect(useSessionStore.getState().messages).toHaveLength(1);
    revokeSpy.mockRestore();
  });
});

