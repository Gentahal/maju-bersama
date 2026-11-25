/**
 * Check-in harian hanya boleh sekali per hari kalender (zona waktu WIB).
 * Dipakai bersama oleh API (penegakan) dan dasbor (tampilan "sudah check-in").
 */
const WIB_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Kunci tanggal "YYYY-MM-DD" menurut WIB. */
export function wibDateKey(value: Date | string | number): string {
  return WIB_DATE.format(new Date(value));
}

/** Check-in terbaru yang dibuat hari ini (WIB), atau undefined. */
export function findTodayCheckIn<T extends { createdAt: string }>(
  checkIns: ReadonlyArray<T>,
  now: Date = new Date(),
): T | undefined {
  const today = wibDateKey(now);
  return checkIns.find((c) => wibDateKey(c.createdAt) === today);
}
