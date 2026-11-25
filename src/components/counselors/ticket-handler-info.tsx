"use client";

import type { CaseTicketRecord } from "@/lib/db/connected-store";
import {
  buildCounselorWhatsAppUrl,
  getCounselorProfile,
} from "@/lib/counselors/directory";
import { CounselorBadge } from "./counselor-picker";
import { CounselorAvatar } from "./counselor-avatar";

/**
 * PRD v1.6 — Di Dasbor Pengguna: siapa psikolog/konselor yang menangani, mode sesi, jadwal,
 * dan (untuk sesi daring yang sudah dijadwalkan) tombol WhatsApp langsung ke nomor praktiknya.
 */
export function TicketHandlerInfo({ ticket }: { ticket: CaseTicketRecord }) {
  const profile = getCounselorProfile(ticket.counselorProfileId);
  const waUrl =
    profile && ticket.consultMode === "daring" && ticket.status === "DIJADWALKAN"
      ? buildCounselorWhatsAppUrl(profile, ticket.id)
      : null;
  const schedule = ticket.scheduledAt
    ? new Intl.DateTimeFormat("id-ID", {
        dateStyle: "full",
        timeStyle: "short",
      }).format(new Date(ticket.scheduledAt))
    : null;

  return (
    <div
      className="space-y-1.5 rounded-xl p-3 text-[0.8125rem]"
      style={{
        backgroundColor: "var(--bg-light)",
        border: "1px solid rgba(45, 42, 38, 0.25)",
      }}
    >
      <p className="flex flex-wrap items-center gap-1.5 text-[#2D2A26]">
        {profile && <CounselorAvatar profile={profile} size={36} />}
        <strong>Ditangani:</strong>
        {profile ? (
          <>
            {profile.nama}, {profile.gelar}
            <CounselorBadge profile={profile} />
          </>
        ) : (
          "Antrean umum (belum ada psikolog)"
        )}
      </p>
      {ticket.consultMode && (
        <p style={{ color: "var(--text-secondary)" }}>
          Mode: {ticket.consultMode === "daring" ? "Online via WhatsApp" : "Tatap muka"}
        </p>
      )}
      {schedule && (
        <p className="font-semibold text-[#2D2A26]">Jadwal: {schedule}</p>
      )}
      {ticket.meetingDetail && (
        <p style={{ color: "var(--text-secondary)" }}>
          {ticket.consultMode === "luring" ? "Lokasi" : "Catatan"}: {ticket.meetingDetail}
        </p>
      )}
      {waUrl && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary btn-sm mt-1 inline-flex"
          style={{ backgroundColor: "var(--mint)" }}
        >
          Chat psikolog di WhatsApp
        </a>
      )}
      {profile?.isSimulasi && ticket.consultMode === "daring" && ticket.status === "DIJADWALKAN" && (
        <p className="text-[0.75rem]" style={{ color: "var(--text-secondary)" }}>
          Profil simulasi tidak punya nomor WhatsApp.
        </p>
      )}
    </div>
  );
}
