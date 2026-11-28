import { describe, expect, it } from "vitest";
import { shouldOfferReminderOnboarding } from "@/lib/reminders/onboarding";

describe("Onboarding pengingat WhatsApp hanya untuk pasien", () => {
  it("ditawarkan ke pasien yang belum memutuskan", () => {
    expect(shouldOfferReminderOnboarding({ role: "STUDENT", decided: false })).toBe(true);
  });

  it("tidak ditawarkan ke pasien yang sudah memutuskan atau status tidak diketahui", () => {
    expect(shouldOfferReminderOnboarding({ role: "STUDENT", decided: true })).toBe(false);
    expect(shouldOfferReminderOnboarding({ role: "STUDENT", decided: undefined })).toBe(false);
  });

  it("tidak pernah ditawarkan ke psikolog atau admin, apa pun statusnya", () => {
    for (const role of ["COUNSELOR", "ADMIN"] as const) {
      for (const decided of [false, true, undefined]) {
        expect(shouldOfferReminderOnboarding({ role, decided })).toBe(false);
      }
    }
  });
});
