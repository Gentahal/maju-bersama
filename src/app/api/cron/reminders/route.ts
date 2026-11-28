import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getConnectedUserById } from "@/lib/db/connected-store";
import { buildFollowUpMessage } from "@/lib/reminders/messages";
import { reminderErrorResponse } from "@/lib/reminders/http";
import {
  getReminderPreference,
  listDueFollowUps,
  markFollowUpSent,
} from "@/lib/reminders/store";
import { sendWhatsAppMessage } from "@/lib/whatsapp/provider";

export const maxDuration = 60;

/** Tindak lanjut yang terlambat lebih dari ini dianggap basi dan tidak dikirim. */
const STALE_AFTER_MS = 48 * 3600 * 1000;

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return process.env.NODE_ENV !== "production";
  const provided = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Dipanggil terjadwal (Vercel Cron, lihat vercel.json): mengirim pengingat WhatsApp untuk
 * tindak lanjut yang sudah jatuh tempo. Dilindungi CRON_SECRET (wajib di produksi).
 */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ errorCode: "UNAUTHORIZED" }, { status: 401 });
  }

  const baseUrl = (process.env.APP_URL?.trim() || req.nextUrl.origin).replace(/\/+$/, "");
  const summary = { due: 0, sent: 0, skipped: 0, failed: 0 };

  try {
    const due = await listDueFollowUps();
    summary.due = due.length;

    for (const followUp of due) {
      const pref = await getReminderPreference(followUp.userId);
      const stale = Date.now() - new Date(followUp.dueAt).getTime() > STALE_AFTER_MS;
      if (stale || !pref.enabled || !pref.phone || !pref.phoneVerifiedAt) {
        await markFollowUpSent(followUp.id);
        summary.skipped += 1;
        continue;
      }

      const user = await getConnectedUserById(followUp.userId);
      // Pengingat hanya untuk pasien. Tindak lanjut milik akun lain (psikolog/admin) tidak pernah dikirim.
      if (user && user.role !== "STUDENT") {
        await markFollowUpSent(followUp.id);
        summary.skipped += 1;
        continue;
      }
      // ID tindak lanjut = token tautan; hanya pemilik akun yang bisa membuka konteksnya.
      const link = `${baseUrl}/cerita?lanjut=${encodeURIComponent(followUp.id)}`;
      const sent = await sendWhatsAppMessage({
        to: pref.phone,
        text: buildFollowUpMessage({
          name: user?.name ?? "",
          supportNeed: followUp.supportNeed,
          link,
        }),
      });
      if (sent.ok) {
        await markFollowUpSent(followUp.id);
        summary.sent += 1;
      } else {
        summary.failed += 1;
      }
    }
    return NextResponse.json(summary);
  } catch (error) {
    return reminderErrorResponse(error);
  }
}
