import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { maskPhone } from "@/lib/whatsapp/phone";
import { reminderErrorResponse, readJson } from "@/lib/reminders/http";
import { confirmPhoneVerification } from "@/lib/reminders/store";

const BodySchema = z.object({ code: z.string().regex(/^\d{6}$/) });

const MESSAGES = {
  NO_CODE: "Belum ada kode. Minta kode baru dulu.",
  EXPIRED: "Kodenya sudah kedaluwarsa. Minta kode baru.",
  TOO_MANY_ATTEMPTS: "Terlalu banyak percobaan. Minta kode baru.",
  WRONG_CODE: "Kodenya belum cocok. Cek lagi pesan WhatsApp-mu.",
} as const;

/** Memeriksa kode OTP. Jika benar, nomor terverifikasi dan pengingat aktif. */
export async function POST(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const parsed = BodySchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: "VALIDATION_ERROR", message: "Kode terdiri dari 6 angka." },
      { status: 400 },
    );
  }

  try {
    const result = await confirmPhoneVerification(auth.user.id, parsed.data.code);
    if (!result.ok) {
      return NextResponse.json(
        { errorCode: result.reason, message: MESSAGES[result.reason] },
        { status: 400 },
      );
    }
    return NextResponse.json({
      verified: true,
      enabled: result.pref.enabled,
      phoneMasked: result.pref.phone ? maskPhone(result.pref.phone) : null,
    });
  } catch (error) {
    return reminderErrorResponse(error);
  }
}
