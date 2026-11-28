import type { SessionRole } from "@/lib/auth/paths";

/**
 * Onboarding pengingat WhatsApp hanya untuk pasien (STUDENT) yang belum memutuskan.
 * Psikolog/konselor dan admin tidak pernah diarahkan ke sana; satu fungsi ini dipakai oleh
 * setiap jalur masuk agar aturannya tidak tercecer.
 */
export function shouldOfferReminderOnboarding(params: {
  role: SessionRole;
  decided: boolean | undefined;
}): boolean {
  return params.role === "STUDENT" && params.decided === false;
}
