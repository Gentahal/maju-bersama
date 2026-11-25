import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { maskPhone } from "@/lib/whatsapp/phone";
import { isWhatsAppDeliveryReal } from "@/lib/whatsapp/provider";
import { reminderErrorResponse, readJson } from "@/lib/reminders/http";
import {
  getReminderPreference,
  removeReminderPhone,
  setReminderEnabled,
  type ReminderPreferenceRecord,
} from "@/lib/reminders/store";

function toClient(pref: ReminderPreferenceRecord) {
  return {
    phoneMasked: pref.phone ? maskPhone(pref.phone) : null,
    verified: Boolean(pref.phone && pref.phoneVerifiedAt),
    enabled: pref.enabled,
    decided: Boolean(pref.decidedAt),
    // false = mode uji (pesan tidak benar-benar terkirim ke WhatsApp)
    realDelivery: isWhatsAppDeliveryReal(),
  };
}

const PatchSchema = z.object({ enabled: z.boolean() });

export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json(toClient(await getReminderPreference(auth.user.id)), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return reminderErrorResponse(error);
  }
}

/** Toggle aktif/nonaktif. Mengaktifkan butuh nomor yang sudah terverifikasi. */
export async function PATCH(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;
  const parsed = PatchSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Permintaan tidak valid." },
      { status: 400 },
    );
  }
  try {
    const result = await setReminderEnabled(auth.user.id, parsed.data.enabled);
    if (!result.ok) {
      return NextResponse.json(
        {
          errorCode: "PHONE_NOT_VERIFIED",
          message: "Verifikasi nomor WhatsApp dulu sebelum mengaktifkan pengingat.",
        },
        { status: 409 },
      );
    }
    return NextResponse.json(toClient(result.pref));
  } catch (error) {
    return reminderErrorResponse(error);
  }
}

/** Menghapus nomor WhatsApp beserta pengingat yang belum terkirim. */
export async function DELETE(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json(toClient(await removeReminderPhone(auth.user.id)));
  } catch (error) {
    return reminderErrorResponse(error);
  }
}
