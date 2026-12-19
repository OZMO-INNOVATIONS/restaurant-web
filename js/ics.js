import { CONFIG } from "./config.js";
import { addDays, parseISODate } from "./calendar.js";

function pad(n) {
  return String(n).padStart(2, "0");
}

function escapeICS(text) {
  return String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/**
 * Converts an IST (UTC+05:30) wall-clock date/time into a UTC ICS timestamp.
 * Handles late-night slots (e.g. 00:00, 00:30) belonging to the service date (+1 day).
 */
function toICSUtcTimestamp(serviceDateISO, time24, dayOffset = 0) {
  const base = parseISODate(serviceDateISO);
  const actualDate = dayOffset ? addDays(base, dayOffset) : base;
  const [hours, minutes] = time24.split(":").map(Number);

  // IST is UTC+05:30 (330 minutes ahead of UTC)
  const utcMs =
    Date.UTC(
      actualDate.getFullYear(),
      actualDate.getMonth(),
      actualDate.getDate(),
      hours,
      minutes,
      0
    ) -
    330 * 60 * 1000;

  const dt = new Date(utcMs);
  return (
    dt.getUTCFullYear() +
    pad(dt.getUTCMonth() + 1) +
    pad(dt.getUTCDate()) +
    "T" +
    pad(dt.getUTCHours()) +
    pad(dt.getUTCMinutes()) +
    pad(dt.getUTCSeconds()) +
    "Z"
  );
}

/**
 * Builds an RFC 5545 .ics calendar payload for a table request.
 */
export function buildBookingICS(booking) {
  const {
    date,
    timeValue,
    timeLabel,
    dayOffset = 0,
    guests,
    seating,
    fullName,
    notes,
  } = booking;

  const startUTC = toICSUtcTimestamp(date, timeValue, dayOffset);
  // Default 90-minute dining block
  const startMs = (() => {
    const base = parseISODate(date);
    const actual = dayOffset ? addDays(base, dayOffset) : base;
    const [h, m] = timeValue.split(":").map(Number);
    return (
      Date.UTC(
        actual.getFullYear(),
        actual.getMonth(),
        actual.getDate(),
        h,
        m,
        0
      ) -
      330 * 60 * 1000
    );
  })();
  const endDt = new Date(startMs + 90 * 60 * 1000);
  const endUTC =
    endDt.getUTCFullYear() +
    pad(endDt.getUTCMonth() + 1) +
    pad(endDt.getUTCDate()) +
    "T" +
    pad(endDt.getUTCHours()) +
    pad(endDt.getUTCMinutes()) +
    pad(endDt.getUTCSeconds()) +
    "Z";

  const now = new Date();
  const stampUTC =
    now.getUTCFullYear() +
    pad(now.getUTCMonth() + 1) +
    pad(now.getUTCDate()) +
    "T" +
    pad(now.getUTCHours()) +
    pad(now.getUTCMinutes()) +
    pad(now.getUTCSeconds()) +
    "Z";

  const uid = `irani-req-${Date.now()}@iranishangumugham`;
  const summary = `Table request: ${CONFIG.restaurant.name}`;
  const descriptionLines = [
    `Status: REQUESTED (not yet confirmed — awaiting call or WhatsApp confirmation).`,
    `Guest: ${fullName}`,
    `Party size: ${guests} ${guests === 1 ? "guest" : "guests"}`,
    `Preferred time: ${timeLabel}`,
    `Seating preference: ${seating} (subject to availability)`,
    notes ? `Notes: ${notes}` : "",
    `Restaurant phone: ${CONFIG.restaurant.phoneDisplay}`,
  ].filter(Boolean);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Irani Restaurant Shangumugham//Table Request//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stampUTC}`,
    `DTSTART:${startUTC}`,
    `DTEND:${endUTC}`,
    `SUMMARY:${escapeICS(summary)}`,
    `DESCRIPTION:${escapeICS(descriptionLines.join("\n"))}`,
    `LOCATION:${escapeICS(CONFIG.restaurant.address)}`,
    "STATUS:TENTATIVE",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.join("\r\n");
}

export function downloadBookingICS(booking) {
  const content = buildBookingICS(booking);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `irani-table-request-${booking.date}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
