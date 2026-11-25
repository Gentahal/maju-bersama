import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { normalizeIndonesianPhone, maskPhone } from "@/lib/whatsapp/phone";
import { isWhatsAppDeliveryReal, sendWhatsAppMessage } from "@/lib/whatsapp/provider";
import { buildOtpMessage } from "@/lib/reminders/messages";
import { reminderErrorResponse, readJson } from "@/lib/reminders/http";
import { createPhoneVerification } from "@/lib/reminders/store";

const BodySchema = z.object({ phone: z.string().trim().min(8).max(24) });

/** Mengirim kode OTP ke nomor WhatsApp pengguna. */
export async function POST(req: NextRequest) {
  const auth = await requireRole(req, ["STUDENT"]);
  if (!auth.ok) return auth.response;

  const parsed = BodySchema.safeParse(await readJson(req));
  const phone = parsed.success ? normalizeIndonesianPhone(parsed.data.phone) : null;
  if (!phone) {
    return NextResponse.json(
      {
        errorCode: "INVALID_PHONE",
        message: "Nomor belum sesuai. Contoh: 0812 3456 7890.",
      },
      { status: 400 },
    );
  }

  try {
    const created = await createPhoneVerification(auth.user.id, phone);
    if (!created.ok) {
      return NextResponse.json(
        {
          errorCode: "COOLDOWN",
          message: `Tunggu ${created.retryAfterSec} detik sebelum minta kode lagi.`,
          retryAfterSec: created.retryAfterSec,
        },
        { status: 429 },
      );
    }

    const sent = await sendWhatsAppMessage({ to: phone, text: buildOtpMessage(created.code) });
    if (!sent.ok) {
      console.warn(`[reminders] OTP gagal terkirim via ${sent.provider}: ${sent.error}`);
      return NextResponse.json(
        {
          errorCode: "SEND_FAILED",
          message: "Kode belum bisa dikirim ke WhatsApp. Periksa nomornya atau coba lagi nanti.",
        },
        { status: 502 },
      );
    }

    const testMode = !isWhatsAppDeliveryReal() && process.env.NODE_ENV !== "production";
    return NextResponse.json({
      sent: true,
      phoneMasked: maskPhone(phone),
      // Hanya mode uji lokal: kode dikembalikan agar alur bisa dicoba tanpa penyedia WhatsApp.
      ...(testMode ? { devCode: created.code } : {}),
    });
  } catch (error) {
    return reminderErrorResponse(error);
  }
}
