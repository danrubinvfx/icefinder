import { FACILITIES } from "./domain";
import { FACILITY_CONTACTS } from "./facilities";
import { sanitizeSessionNotes } from "./normalize";
import type { SessionDTO } from "./queries";

const FACILITY_BY_SLUG = new Map(FACILITIES.map((f) => [f.slug, f]));

/**
 * Format a Date or ISO timestamp into UTC compact ISO 8601 format (`YYYYMMDDTHHMMSSZ`)
 * required by Google Calendar deep links and RFC 5545 `.ics` files.
 */
export function formatUtcIsoCompact(dateInput: Date | string): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function resolveFacilityAddress(session: SessionDTO): string {
  return (
    FACILITY_CONTACTS[session.facilitySlug]?.address ??
    FACILITY_BY_SLUG.get(session.facilitySlug)?.address ??
    `${session.facilityName}, ${session.municipality}, BC`
  );
}

function getRinkUrl(session: SessionDTO): string {
  return `https://www.icefinder.ca/rinks/${session.facilitySlug}`;
}

function buildCalendarDetails(session: SessionDTO): string {
  const isWalkIn =
    session.category === "public_skate" ||
    Boolean(session.is_walkin) ||
    session.source === "schedule";

  const admissionLine = isWalkIn
    ? "Admission: Walk-in / pay at door (first-come, first-served)."
    : "Admission: Online registration / drop-in (check availability before heading out).";

  const costLine =
    session.cost === 0
      ? "Cost: Free admission"
      : session.cost !== null
      ? `Cost: $${session.cost.toFixed(2)}`
      : null;

  const cleanNotes = sanitizeSessionNotes(session.notes);
  const parts = [
    admissionLine,
    costLine,
    cleanNotes ? `Notes: ${cleanNotes}` : null,
    `Rink details: ${getRinkUrl(session)}`,
    "Reminder: Please confirm schedule, holiday hours, and capacity with the host facility.",
  ].filter((part): part is string => Boolean(part));

  return parts.join("\n\n");
}

/**
 * Build a Google Calendar event creation deep link for a skating/hockey session.
 */
export function getGoogleCalendarUrl(session: SessionDTO): string {
  const facilityAddress = resolveFacilityAddress(session);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${session.rawTitle} — ${session.facilityName}`,
    dates: `${formatUtcIsoCompact(session.startTime)}/${formatUtcIsoCompact(session.endTime)}`,
    location: `${session.facilityName}, ${facilityAddress}`,
    details: buildCalendarDetails(session),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldIcsLine(line: string): string {
  const maxLen = 75;
  if (line.length <= maxLen) return line;
  const chunks: string[] = [];
  chunks.push(line.slice(0, maxLen));
  let offset = maxLen;
  while (offset < line.length) {
    chunks.push(` ${line.slice(offset, offset + maxLen - 1)}`);
    offset += maxLen - 1;
  }
  return chunks.join("\r\n");
}

/**
 * Build an RFC 5545 VCALENDAR / VEVENT string for a session.
 */
export function buildSessionIcs(session: SessionDTO): string {
  const facilityAddress = resolveFacilityAddress(session);
  const rinkUrl = getRinkUrl(session);
  const details = buildCalendarDetails(session);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//IceFinder//IceFinder Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(session.id)}@icefinder.ca`,
    `DTSTAMP:${formatUtcIsoCompact(new Date())}`,
    `DTSTART:${formatUtcIsoCompact(session.startTime)}`,
    `DTEND:${formatUtcIsoCompact(session.endTime)}`,
    `SUMMARY:${escapeIcsText(`${session.rawTitle} — ${session.facilityName}`)}`,
    `LOCATION:${escapeIcsText(`${session.facilityName}, ${facilityAddress}`)}`,
    `DESCRIPTION:${escapeIcsText(details)}`,
    `URL:${rinkUrl}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

/**
 * Generate and trigger a client-side `.ics` file download for Apple Calendar / Outlook.
 */
export function downloadSessionIcs(session: SessionDTO): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const icsContent = buildSessionIcs(session);
  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${session.facilitySlug}-${session.category}.ics`;
  link.style.display = "none";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
