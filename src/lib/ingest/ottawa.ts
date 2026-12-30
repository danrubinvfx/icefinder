import { fromZonedTime } from "date-fns-tz";
import { OTTAWA_FACILITIES, OTTAWA_TIMEZONE, type Category, type FacilitySeed } from "../domain";
import { sessionKey } from "../normalize";
import { addDaysYmd, dowOfYmd, localYmd } from "../time";
import type { IngestLogger, NormalizedSession } from "./types";

export const POLITE_FACILITY_COOLDOWN_MS = 1500;
const FETCH_TIMEOUT_MS = 8000;
const OTTAWA_CLOSED_DATES = new Set(["2027-01-01"]);

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0",
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const WEEKDAY_TO_DOW: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;|&#8211;/gi, "–")
    .replace(/&mdash;|&#8212;/gi, "—")
    .replace(/\u202f|\u00a0/g, " ");
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

export function normalizeOttawaCategory(rawTitle: string, cellText = ""): Category | null {
  const combined = `${rawTitle} ${cellText}`.toLowerCase();
  if (/pick-?up\s*hockey|\bhockey\b/i.test(rawTitle)) {
    return "hockey_dropin";
  }
  if (/stick\s*(?:and|&)\s*puck/i.test(rawTitle)) {
    return "stick_and_puck";
  }
  if (/figure\s*skating/i.test(rawTitle)) {
    return "figure_buyon";
  }
  if (/public\s*skating|\bfamily\b|skating\s*[–—-]\s*adult|play\s*free/i.test(combined)) {
    return "public_skate";
  }
  return null;
}

interface ParsedTimeRange {
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
}

function to24Hour(hour: number, meridiem: "am" | "pm"): number {
  if (meridiem === "am") return hour === 12 ? 0 : hour;
  return hour === 12 ? 12 : hour + 12;
}

export function parseOttawaTimeRanges(cellText: string): ParsedTimeRange[] {
  const results: ParsedTimeRange[] = [];
  const normalized = cellText.replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();
  if (!normalized || /^n\/a$/i.test(normalized) || normalized === "-") {
    return results;
  }

  // Matches e.g.:
  // "Noon - 12:50 PM"
  // "11 - 11:50 am"
  // "3:15 - 4:05 pm"
  // "11:30 am - 12:20 pm"
  const rangeRegex =
    /(noon|\d{1,2}(?::\d{2})?)\s*(am|pm)?\s*-\s*(noon|\d{1,2}(?::\d{2})?)\s*(am|pm)?/gi;

  for (const match of normalized.matchAll(rangeRegex)) {
    const startRaw = match[1].toLowerCase();
    const startMerRaw = match[2]?.toLowerCase() as "am" | "pm" | undefined;
    const endRaw = match[3].toLowerCase();
    const endMerRaw = match[4]?.toLowerCase() as "am" | "pm" | undefined;

    let endHour: number;
    let endMin: number;
    let resolvedEndMer: "am" | "pm" | undefined = endMerRaw;

    if (endRaw === "noon") {
      endHour = 12;
      endMin = 0;
      resolvedEndMer = "pm";
    } else {
      const [ehStr, emStr] = endRaw.split(":");
      const eh = Number(ehStr);
      endMin = emStr ? Number(emStr) : 0;
      if (!resolvedEndMer) {
        resolvedEndMer = eh >= 7 && eh <= 11 ? "am" : "pm";
      }
      endHour = to24Hour(eh, resolvedEndMer);
    }

    let startHour: number;
    let startMin: number;
    if (startRaw === "noon") {
      startHour = 12;
      startMin = 0;
    } else {
      const [shStr, smStr] = startRaw.split(":");
      const sh = Number(shStr);
      startMin = smStr ? Number(smStr) : 0;
      let resolvedStartMer: "am" | "pm" | undefined = startMerRaw;
      if (!resolvedStartMer) {
        if (sh === 12) {
          resolvedStartMer = "pm";
        } else if (resolvedEndMer === "pm" && sh > endHour - 12 && sh <= 11) {
          // e.g. "11:30 - 12:20 pm" -> 11:30 am
          resolvedStartMer = "am";
        } else {
          resolvedStartMer = resolvedEndMer;
        }
      }
      startHour = to24Hour(sh, resolvedStartMer);
    }

    if (
      Number.isFinite(startHour) &&
      Number.isFinite(startMin) &&
      Number.isFinite(endHour) &&
      Number.isFinite(endMin) &&
      (endHour > startHour || (endHour === startHour && endMin > startMin))
    ) {
      results.push({ startHour, startMin, endHour, endMin });
    }
  }

  return results;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

interface DateWindow {
  startYmd: string;
  endYmd: string;
}

function parseCaptionDateWindow(caption: string, referenceYmd: string): DateWindow | null {
  const match = caption.match(
    /([A-Za-z]+)\s+(\d{1,2})(?:,\s*(\d{4}))?\s*(?:to|-|–|—)\s*([A-Za-z]+)\s+(\d{1,2})(?:,\s*(\d{4}))?/i,
  );
  if (!match) return null;

  const startMonth = MONTHS[match[1].toLowerCase()];
  const startDay = Number(match[2]);
  const explicitStartYear = match[3] ? Number(match[3]) : null;
  const endMonth = MONTHS[match[4].toLowerCase()];
  const endDay = Number(match[5]);
  const explicitEndYear = match[6] ? Number(match[6]) : null;
  if (!startMonth || !endMonth || !startDay || !endDay) return null;

  if (explicitStartYear || explicitEndYear) {
    const startYear = explicitStartYear ?? (endMonth < startMonth ? (explicitEndYear as number) - 1 : (explicitEndYear as number));
    const endYear = explicitEndYear ?? (endMonth < startMonth ? startYear + 1 : startYear);
    return {
      startYmd: `${startYear}-${pad2(startMonth)}-${pad2(startDay)}`,
      endYmd: `${endYear}-${pad2(endMonth)}-${pad2(endDay)}`,
    };
  }

  const refYear = Number(referenceYmd.slice(0, 4));
  const candidates: DateWindow[] = [];

  for (const year of [refYear - 1, refYear, refYear + 1]) {
    const endYear = endMonth < startMonth ? year + 1 : year;
    const startYmd = `${year}-${pad2(startMonth)}-${pad2(startDay)}`;
    const endYmd = `${endYear}-${pad2(endMonth)}-${pad2(endDay)}`;
    candidates.push({ startYmd, endYmd });
  }

  // Pick the candidate window that contains referenceYmd, or starts soonest after referenceYmd
  const active = candidates.find((c) => referenceYmd >= c.startYmd && referenceYmd <= c.endYmd);
  if (active) return active;

  const upcoming = candidates.find((c) => c.startYmd >= referenceYmd);
  if (upcoming) return upcoming;

  return candidates[candidates.length - 1];
}

function extractDropInSections(html: string): Array<{ title: string; body: string }> {
  const sections: Array<{ title: string; body: string }> = [];
  const headingRegex =
    /<button[^>]*>\s*(Drop-in schedule\s*-\s*(?:Skating|Ice\s*Sports?))\s*<\/button>/gi;

  const matches = [...html.matchAll(headingRegex)];
  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const startIdx = (current.index ?? 0) + current[0].length;
    // Slice until the next Drop-in schedule button or next major collapse-region button
    const after = html.slice(startIdx);
    const nextCollapseIdx = after.search(/<div class="col collapse-region/i);
    const body = nextCollapseIdx !== -1 ? after.slice(0, nextCollapseIdx) : after.slice(0, 30000);
    sections.push({ title: current[1].trim(), body });
  }

  return sections;
}

export function parseOttawaFacilityHtml(
  facility: FacilitySeed,
  html: string,
  options?: { days?: number; now?: Date },
): NormalizedSession[] {
  const days = options?.days ?? 10;
  const now = options?.now ?? new Date();
  const todayYmd = localYmd(now, OTTAWA_TIMEZONE);
  const windowEndYmd = addDaysYmd(todayYmd, days - 1);

  const targetDays: Array<{ ymd: string; dow: number }> = [];
  for (let i = 0; i < days; i++) {
    const ymd = addDaysYmd(todayYmd, i);
    if (OTTAWA_CLOSED_DATES.has(ymd)) continue;
    targetDays.push({ ymd, dow: dowOfYmd(ymd, OTTAWA_TIMEZONE) });
  }

  const sections = extractDropInSections(html);
  const deduped = new Map<string, NormalizedSession>();
  const facilityUrl = facility.scheduleUrl ?? `https://ottawa.ca/en`;

  for (const section of sections) {
    const isIceSports = /ice\s*sports?/i.test(section.title);
    const frontdeskMatch = section.body.match(
      /href="(https:\/\/reservation\.frontdesksuite\.ca\/rcfs\/[^"]+)"/i,
    );
    const reservationsNotRequired = /reservations?\s+not\s+required/i.test(section.body);
    const bookingUrl =
      frontdeskMatch && !reservationsNotRequired ? frontdeskMatch[1] : facilityUrl;

    const requiresReservation = Boolean(frontdeskMatch && !reservationsNotRequired) || isIceSports;
    const notes = requiresReservation
      ? "Reserve via City of Ottawa (opens 6:00 PM, 2 days ahead)."
      : "Walk-in — reservations not required.";

    const tables = [...section.body.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/gi)];
    for (const tableMatch of tables) {
      const tableHtml = tableMatch[1];
      const captionMatch = tableHtml.match(/<caption[^>]*>([\s\S]*?)<\/caption>/i);
      const captionText = captionMatch ? stripTags(captionMatch[1]) : "";
      const dateWindow = captionText ? parseCaptionDateWindow(captionText, todayYmd) : null;

      // Ignore expired previous-season tables
      if (dateWindow && (dateWindow.endYmd < todayYmd || dateWindow.startYmd > windowEndYmd)) {
        continue;
      }

      // Parse header columns to map column index -> weekday dow
      const theadMatch = tableHtml.match(/<thead[^>]*>([\s\S]*?)<\/thead>/i);
      const headerHtml = theadMatch ? theadMatch[1] : tableHtml;
      const thCells = [...headerHtml.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)].map((m) =>
        stripTags(m[1]).toLowerCase(),
      );
      const colToDow = new Map<number, number>();
      thCells.forEach((label, idx) => {
        const dow = WEEKDAY_TO_DOW[label];
        if (dow !== undefined) colToDow.set(idx, dow);
      });
      if (colToDow.size === 0) continue;

      const tbodyMatch = tableHtml.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
      if (!tbodyMatch) continue;

      const rows = [...tbodyMatch[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
      for (const rowMatch of rows) {
        const cells = [...rowMatch[1].matchAll(/<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) =>
          stripTags(m[2]),
        );
        if (cells.length < 2) continue;

        const rawTitle = cells[0].replace(/\s+/g, " ").trim();
        if (!rawTitle) continue;

        for (let colIdx = 1; colIdx < cells.length; colIdx++) {
          const dow = colToDow.get(colIdx);
          if (dow === undefined) continue;

          const cellText = cells[colIdx];
          const category = normalizeOttawaCategory(rawTitle, cellText);
          if (!category) continue;

          const timeRanges = parseOttawaTimeRanges(cellText);
          if (timeRanges.length === 0) continue;

          const isPlayFree = /play\s*free/i.test(cellText) || /play\s*free/i.test(rawTitle);
          const sessionTitle = isPlayFree && !/play\s*free/i.test(rawTitle)
            ? `${rawTitle} (Play Free)`
            : rawTitle;

          for (const { ymd, dow: targetDow } of targetDays) {
            if (targetDow !== dow) continue;
            if (dateWindow && (ymd < dateWindow.startYmd || ymd > dateWindow.endYmd)) {
              continue;
            }

            for (const range of timeRanges) {
              const startStr = `${ymd}T${pad2(range.startHour)}:${pad2(range.startMin)}:00`;
              const endStr = `${ymd}T${pad2(range.endHour)}:${pad2(range.endMin)}:00`;
              const startTime = fromZonedTime(startStr, OTTAWA_TIMEZONE);
              const endTime = fromZonedTime(endStr, OTTAWA_TIMEZONE);

              if (endTime.getTime() <= now.getTime()) continue;

              const key = sessionKey(facility.slug, startTime, category);
              if (deduped.has(key)) continue;

              deduped.set(key, {
                facilitySlug: facility.slug,
                rawTitle: sessionTitle,
                category,
                rink: null,
                startTime,
                endTime,
                totalSpots: 0,
                openSpots: 0,
                waitlistCount: 0,
                isGoalieFree: false,
                goalieSpots: null,
                goaliesRegistered: null,
                cost: isPlayFree ? 0 : null,
                bookingUrl,
                source: "schedule",
                is_walkin: !requiresReservation,
                activityId: null,
                externalId: `ottawa:${facility.slug}:${ymd}:${pad2(range.startHour)}${pad2(range.startMin)}:${category}`,
                requirements: isPlayFree ? ["Play Free"] : [],
                notes,
              });
            }
          }
        }
      }
    }
  }

  return Array.from(deduped.values()).sort(
    (a, b) => a.startTime.getTime() - b.startTime.getTime(),
  );
}

export async function collectOttawaSessions(options?: {
  days?: number;
  now?: Date;
  logger?: IngestLogger;
}): Promise<NormalizedSession[]> {
  const logger = options?.logger ?? console;
  const allSessions: NormalizedSession[] = [];

  for (let i = 0; i < OTTAWA_FACILITIES.length; i++) {
    const facility = OTTAWA_FACILITIES[i];
    if (i > 0) {
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
    }

    const url = facility.scheduleUrl;
    if (!url) continue;

    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          "User-Agent": USER_AGENTS[i % USER_AGENTS.length],
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-CA,en;q=0.9",
          "Cache-Control": "no-cache",
        },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${url}`);
      }

      const html = await res.text();
      if (/Pardon Our Interruption/i.test(html)) {
        throw new Error(`Bot protection challenge ("Pardon Our Interruption") returned by ${url}`);
      }
      const parsed = parseOttawaFacilityHtml(facility, html, options);
      logger.info(`[Ottawa] ${facility.slug}: parsed ${parsed.length} sessions`);
      allSessions.push(...parsed);
    } catch (err) {
      logger.error(`[Ottawa] Failed facility ${facility.slug}: ${(err as Error).message}`);
    }
  }

  return allSessions;
}
