/**
 * PRD v1.4 F7 & P1 — Pembuat berkas jadwal pengingat kalender (.ics) standar RFC 5545.
 * Berjalan 100% di browser / murni fungsi string tanpa dependensi eksternal berat.
 */

export type WeekdayCode = "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU";

const WEEKDAY_OFFSET: Record<WeekdayCode, number> = {
  SU: 0,
  MO: 1,
  TU: 2,
  WE: 3,
  TH: 4,
  FR: 5,
  SA: 6,
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatIcsLocalDateTime(date: Date): string {
  return (
    `${date.getFullYear()}` +
    `${pad2(date.getMonth() + 1)}` +
    `${pad2(date.getDate())}T` +
    `${pad2(date.getHours())}` +
    `${pad2(date.getMinutes())}00`
  );
}

function formatIcsUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}` +
    `${pad2(date.getUTCMonth() + 1)}` +
    `${pad2(date.getUTCDate())}T` +
    `${pad2(date.getUTCHours())}` +
    `${pad2(date.getUTCMinutes())}` +
    `${pad2(date.getUTCSeconds())}Z`
  );
}

export function buildWeeklyCheckInIcs({
  day,
  hour = 19,
  minute = 0,
  studentName = "Mahasiswa",
  referenceDate = new Date(),
}: {
  day: WeekdayCode;
  hour?: number;
  minute?: number;
  studentName?: string;
  referenceDate?: Date;
}): string {
  const targetDayIdx = WEEKDAY_OFFSET[day];
  const start = new Date(referenceDate.getTime());
  start.setHours(hour, minute, 0, 0);

  let daysAhead = (targetDayIdx - start.getDay() + 7) % 7;
  if (daysAhead === 0 && start.getTime() <= referenceDate.getTime()) {
    daysAhead = 7;
  }
  start.setDate(start.getDate() + daysAhead);

  const end = new Date(start.getTime() + 15 * 60 * 1000);
  const uid = `checkin-${day.toLowerCase()}-${hour}${pad2(minute)}@jembatancurhat.id`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LIRA (A Little Light Along the Way)//Proactive Check-in Reminder v1.4//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${formatIcsUtcStamp(referenceDate)}`,
    `DTSTART:${formatIcsLocalDateTime(start)}`,
    `DTEND:${formatIcsLocalDateTime(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${day}`,
    `SUMMARY:Check-in 60 Detik — LIRA (A Little Light Along the Way) (${studentName})`,
    "DESCRIPTION:Luangkan 60 detik untuk mengenali suasana hati\\, energi\\, dan pemicu pekan ini di LIRA (A Little Light Along the Way). Kamu selalu memegang kendali.",
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Pengingat Check-in LIRA (A Little Light Along the Way)",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export function downloadCheckInIcsFile(params: {
  day: WeekdayCode;
  hour?: number;
  minute?: number;
  studentName?: string;
}): void {
  if (typeof window === "undefined") return;
  const content = buildWeeklyCheckInIcs(params);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `pengingat-checkin-lira-${params.day.toLowerCase()}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

