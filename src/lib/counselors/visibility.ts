import type { CaseTicketRecord } from "@/lib/db/connected-store";
import { getCounselorProfile } from "@/lib/counselors/directory";

/**
 * Tiket yang terlihat oleh seorang psikolog/konselor (PRD v1.6, jawaban kasus "yang membalas admin"):
 * - tiket yang ditujukan ke profilnya sendiri,
 * - tiket antrean umum (tanpa pilihan profil),
 * - tiket untuk profil yang belum punya akun (mis. profil simulasi) agar tetap tertangani,
 * - SEMUA tiket KRISIS, karena krisis tidak boleh menunggu psikolog pilihan.
 */
export function canCounselorSeeTicket(
  ticket: CaseTicketRecord,
  counselorUserId: string,
): boolean {
  if (ticket.finalTriageLevel === "KRISIS") return true;
  if (!ticket.counselorProfileId) return true;
  const profile = getCounselorProfile(ticket.counselorProfileId);
  if (!profile || !profile.userId) return true;
  return profile.userId === counselorUserId;
}

export function filterTicketsForCounselor(
  tickets: ReadonlyArray<CaseTicketRecord>,
  counselorUserId: string,
): CaseTicketRecord[] {
  return tickets.filter((t) => canCounselorSeeTicket(t, counselorUserId));
}
