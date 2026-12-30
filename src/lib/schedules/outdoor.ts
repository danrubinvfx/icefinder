import { fromZonedTime } from "date-fns-tz";
import { TIMEZONE } from "../domain";
import { FACILITY_CONTACTS } from "../facilities";
import type { NormalizedSession } from "../ingest/types";
import { addDaysYmd, dowOfYmd } from "../time";

export const OUTDOOR_FACILITY_SLUGS = ["robson-square", "shipyards-skate-plaza"] as const;
export type OutdoorFacilitySlug = (typeof OUTDOOR_FACILITY_SLUGS)[number];

const SEASON_END_YMD = "2027-02-28";

const ROBSON_START_YMD = "2026-11-30";
const SHIPYARDS_START_YMD = "2026-11-27";

interface HoursWindow {
  start: string; // HH:mm in America/Vancouver
  end: string; // HH:mm in America/Vancouver
}

const ROBSON_HOLIDAY_OVERRIDES: Record<string, HoursWindow> = {
  "2026-11-30": { start: "12:00", end: "21:00" }, // Opening Day
  "2026-12-24": { start: "09:00", end: "17:00" }, // Christmas Eve
  "2026-12-25": { start: "12:00", end: "17:00" }, // Christmas Day
  "2026-12-26": { start: "09:00", end: "21:00" }, // Boxing Day
  "2026-12-31": { start: "09:00", end: "21:00" }, // New Year's Eve
  "2027-01-01": { start: "09:00", end: "21:00" }, // New Year's Day
};

function getRobsonHours(ymd: string): HoursWindow | null {
  if (ymd < ROBSON_START_YMD || ymd > SEASON_END_YMD) return null;
  return ROBSON_HOLIDAY_OVERRIDES[ymd] ?? { start: "09:00", end: "21:00" };
}

function getShipyardsHours(ymd: string): HoursWindow | null {
  if (ymd < SHIPYARDS_START_YMD || ymd > SEASON_END_YMD) return null;
  const dow = dowOfYmd(ymd); // 0 = Sun, 6 = Sat
  const isWeekend = dow === 0 || dow === 6;
  const isDecWeekday = ymd >= "2026-12-01" && ymd <= "2026-12-31" && !isWeekend;

  if (isDecWeekday) {
    return { start: "10:00", end: "20:00" };
  }
  return { start: "12:00", end: "20:00" };
}

function toZonedDate(ymd: string, hhmm: string): Date {
  return fromZonedTime(`${ymd}T${hhmm}:00`, TIMEZONE);
}

export interface GenerateOutdoorOptions {
  only?: string[];
  fromYmd?: string;
  toYmd?: string;
}

/**
 * Deterministic seasonal schedule generator for Metro Vancouver's outdoor public rinks
 * (Robson Square Ice Rink & The Shipyards Skate Plaza) through Feb 28, 2027.
 */
export function generateOutdoorSessions(options: GenerateOutdoorOptions = {}): NormalizedSession[] {
  const { only, fromYmd = SHIPYARDS_START_YMD, toYmd = SEASON_END_YMD } = options;
  const includeRobson = !only?.length || only.includes("robson-square");
  const includeShipyards = !only?.length || only.includes("shipyards-skate-plaza");

  const sessions: NormalizedSession[] = [];
  const start = fromYmd < SHIPYARDS_START_YMD ? SHIPYARDS_START_YMD : fromYmd;
  const end = toYmd > SEASON_END_YMD ? SEASON_END_YMD : toYmd;

  for (let ymd = start; ymd <= end; ymd = addDaysYmd(ymd, 1)) {
    if (includeRobson) {
      const hours = getRobsonHours(ymd);
      if (hours) {
        sessions.push({
          facilitySlug: "robson-square",
          rawTitle: "Public Skate",
          category: "public_skate",
          rink: "Outdoor Ice Plaza",
          startTime: toZonedDate(ymd, hours.start),
          endTime: toZonedDate(ymd, hours.end),
          totalSpots: 0,
          openSpots: 0,
          waitlistCount: 0,
          isGoalieFree: false,
          goalieSpots: null,
          goaliesRegistered: null,
          cost: 0,
          bookingUrl: FACILITY_CONTACTS["robson-square"].scheduleUrl,
          source: "schedule",
          is_walkin: true,
          externalId: `outdoor:robson-square:${ymd}`,
          requirements: [],
          notes: "Free walk-in admission. On-site skate & helmet rentals available. Weather-dependent outdoor rink.",
        });
      }
    }

    if (includeShipyards) {
      const hours = getShipyardsHours(ymd);
      if (hours) {
        const notes =
          ymd >= "2027-01-01"
            ? "Free admission (helmets mandatory for ages 12 & under). Rentals $8 adults / $5.50 kids until 7:30 PM. 30-min ice cleaning at 1:30 PM, 3:30 PM, and 5:30 PM."
            : "Free admission (helmets mandatory for ages 12 & under). 30-min ice cleaning closures at 1:30 PM, 3:30 PM, and 5:30 PM (plus 11:30 AM on Dec weekdays).";
        sessions.push({
          facilitySlug: "shipyards-skate-plaza",
          rawTitle: "Public Skate",
          category: "public_skate",
          rink: "Outdoor Skate Plaza",
          startTime: toZonedDate(ymd, hours.start),
          endTime: toZonedDate(ymd, hours.end),
          totalSpots: 0,
          openSpots: 0,
          waitlistCount: 0,
          isGoalieFree: false,
          goalieSpots: null,
          goaliesRegistered: null,
          cost: 0,
          bookingUrl: FACILITY_CONTACTS["shipyards-skate-plaza"].scheduleUrl,
          source: "schedule",
          is_walkin: true,
          externalId: `outdoor:shipyards-skate-plaza:${ymd}`,
          requirements: [],
          notes,
        });
      }
    }
  }

  return sessions;
}
