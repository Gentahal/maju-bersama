import { NextResponse } from "next/server";
import { ReminderStorageUnavailableError } from "./store";

/** Memetakan galat penyimpanan pengingat menjadi respons yang ramah. */
export function reminderErrorResponse(error: unknown): NextResponse {
  if (error instanceof ReminderStorageUnavailableError) {
    return NextResponse.json(
      {
        errorCode: "REMINDER_UNAVAILABLE",
        message: "Fitur pengingat belum aktif di server ini. Coba lagi nanti.",
      },
      { status: 503 },
    );
  }
  console.error("[reminders]", error);
  return NextResponse.json(
    {
      errorCode: "SERVER_ERROR",
      message: "Terjadi kendala. Coba lagi sebentar.",
      // Hanya di luar produksi: bantu menemukan penyebab saat pengembangan.
      ...(process.env.NODE_ENV !== "production"
        ? { detail: error instanceof Error ? `${error.name}: ${error.message}`.slice(0, 300) : String(error) }
        : {}),
    },
    { status: 500 },
  );
}

export async function readJson(req: Request): Promise<unknown | null> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
