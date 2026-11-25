import type { SupportNeed } from "@/lib/schemas/triage";

/**
 * Menjadwalkan tindak lanjut WhatsApp esok hari. Dipanggil saat sesi cerita selesai.
 * Catatan konteks hanya dikirim ke server bila pengguna sudah mengaktifkan pengingat;
 * kegagalan di sini tidak boleh mengganggu alur utama.
 */
export async function scheduleFollowUpIfEnabled(params: {
  topics: string[];
  supportNeed: SupportNeed;
  contextNote: string;
}): Promise<void> {
  try {
    const prefRes = await fetch("/api/reminders/preference", { cache: "no-store" });
    if (!prefRes.ok) return;
    const pref = (await prefRes.json()) as { enabled?: boolean; verified?: boolean };
    if (!pref.enabled || !pref.verified) return;
    await fetch("/api/reminders/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
  } catch {
    // abaikan: pengingat bersifat tambahan
  }
}

export interface ResumedFollowUp {
  topics: string[];
  supportNeed: SupportNeed;
  contextNote: string;
}

/** Membuka konteks tindak lanjut dari tautan WhatsApp (?lanjut=...). Null bila tidak berlaku. */
export async function resumeFollowUpFromLink(
  token: string,
): Promise<ResumedFollowUp | null> {
  try {
    const res = await fetch("/api/reminders/resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    if (!res.ok) return null;
    return (await res.json()) as ResumedFollowUp;
  } catch {
    return null;
  }
}
