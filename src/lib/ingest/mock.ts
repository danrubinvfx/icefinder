/**
 * Provides published *public skate* timetables across Metro Vancouver facilities.
 * Mock session fallback generation is permanently disabled per icefinder-audit guidelines.
 */
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { TIMEZONE, type Category, type FacilitySeed } from "../domain";
import {
  cleanTitle,
  extractSessionRequirements,
  isGoalieListing,
  normalizeCategory,
  sanitizeSessionNotes,
} from "../normalize";
import { resolveBookingUrl } from "../links";
import type { IngestWindow, NormalizedSession } from "./types";

interface Template {
  title: string;
  days: number[]; // 0 = Sun
  start: string; // "21:45"
  minutes: number;
  capacity: number;
  rink?: string;
  cost?: number;
  goalie?: { capacity: number };
  notes?: string;
}

const PUBLIC_SKATE_SCHEDULE: Record<string, Template[]> = {
  // ── Burnaby ──
  "rosemary-brown": [
    { title: "Leisure Skate", days: [1, 3, 5], start: "13:00", minutes: 90, capacity: 200, rink: "Rink 2", cost: 6.4 },
    { title: "Family Skate", days: [6, 0], start: "13:30", minutes: 120, capacity: 250, rink: "Rink 1", cost: 6.4 },
    { title: "Toonie Skate", days: [5], start: "19:00", minutes: 90, capacity: 250, rink: "Rink 1", cost: 2 },
  ],
  kensington: [
    { title: "Public Skate", days: [2], start: "15:30", minutes: 90, capacity: 200, rink: "Rink 1", cost: 6.4 },
    { title: "Public Skate", days: [4], start: "09:00", minutes: 150, capacity: 200, rink: "Rink 1", cost: 6.4 },
    { title: "Family Skate", days: [6, 0], start: "14:00", minutes: 120, capacity: 250, rink: "Rink 1", cost: 6.4 },
  ],
  "bill-copeland": [
    { title: "Lap Skate", days: [1], start: "09:30", minutes: 120, capacity: 220, cost: 6.4, notes: "8 yrs+, Walk-in" },
    { title: "Toonie Skate", days: [1], start: "11:45", minutes: 90, capacity: 250, cost: 2, notes: "All ages, Walk-in" },
    { title: "Leisure Skate", days: [1, 3], start: "12:00", minutes: 90, capacity: 220, cost: 6.4 },
    { title: "Lap Skate", days: [4], start: "09:00", minutes: 60, capacity: 220, cost: 6.4, notes: "8 yrs+, Walk-in" },
    { title: "Everyone Welcome Skate", days: [6], start: "19:30", minutes: 120, capacity: 250, cost: 6.4 },
  ],

  // ── Vancouver ──
  britannia: [
    { title: "Public Skate", days: [0], start: "14:15", minutes: 75, capacity: 180, cost: 7.2 },
    { title: "Public Skate", days: [6], start: "13:30", minutes: 90, capacity: 180, cost: 7.2 },
    { title: "Public Skate", days: [4], start: "18:00", minutes: 90, capacity: 180, cost: 7.2 },
    { title: "Adult Skate", days: [2], start: "20:15", minutes: 75, capacity: 150, cost: 7.2 },
  ],
  hillcrest: [
    { title: "Public Skate", days: [1, 3, 5], start: "13:15", minutes: 90, capacity: 220, cost: 7.2 },
    { title: "Everyone Welcome Skate", days: [6, 0], start: "14:00", minutes: 105, capacity: 250, cost: 7.2 },
  ],
  kitsilano: [
    { title: "Public Skate", days: [2, 4], start: "15:00", minutes: 90, capacity: 180, cost: 7.2 },
    { title: "Family Skate", days: [6, 0], start: "13:30", minutes: 90, capacity: 200, cost: 7.2 },
  ],
  "trout-lake": [
    { title: "Public Skate", days: [0, 6], start: "14:30", minutes: 90, capacity: 200, cost: 7.2 },
    { title: "Adult Leisure Skate", days: [1, 4], start: "11:30", minutes: 75, capacity: 150, cost: 7.2 },
  ],
  sunset: [
    { title: "Public Skate", days: [6, 0], start: "14:30", minutes: 90, capacity: 200, cost: 7.2 },
    { title: "Youth Skate", days: [5], start: "17:30", minutes: 90, capacity: 200, cost: 4.5 },
  ],
  killarney: [
    { title: "Public Skate", days: [0], start: "14:15", minutes: 90, capacity: 200, cost: 7.2 },
    { title: "Public Skate", days: [6], start: "13:00", minutes: 90, capacity: 200, cost: 7.2 },
    { title: "Toonie Skate", days: [4], start: "18:00", minutes: 90, capacity: 200, cost: 2 },
  ],

  // ── Coquitlam ──
  poirier: [
    { title: "Public Skate", days: [6, 0], start: "13:15", minutes: 90, capacity: 220, rink: "Main Arena", cost: 6.8 },
    { title: "Adult Skate 19+", days: [1, 3], start: "12:00", minutes: 75, capacity: 180, rink: "Rink 2", cost: 6.8 },
    { title: "Toonie Skate", days: [5], start: "19:00", minutes: 90, capacity: 250, rink: "Main Arena", cost: 2 },
  ],

  // ── Richmond ──
  "richmond-ice-centre": [
    { title: "Public Skate", days: [6, 0], start: "14:00", minutes: 90, capacity: 200, rink: "Coliseum", cost: 6.5 },
  ],
  minoru: [
    { title: "Public Skate", days: [0, 6], start: "13:30", minutes: 90, capacity: 200, rink: "Stadium Rink", cost: 6.5 },
    { title: "Senior Leisure Skate", days: [2, 4], start: "10:30", minutes: 75, capacity: 150, rink: "Silver Rink", cost: 5 },
  ],

  // ── Delta ──
  "north-delta": [
    { title: "Everyone Welcome Skate", days: [6, 0], start: "13:00", minutes: 90, capacity: 200, cost: 6.5 },
  ],
  sungod: [
    { title: "Everyone Welcome Skate", days: [6, 0], start: "13:00", minutes: 75, capacity: 250, cost: 6.5 },
    { title: "Adult Skate", days: [1, 3], start: "11:45", minutes: 75, capacity: 150, cost: 6.5 },
  ],
  "south-delta": [
    { title: "Everyone Welcome Skate", days: [6, 0], start: "14:00", minutes: 90, capacity: 200, cost: 6.5 },
  ],
  tilbury: [
    { title: "Public Skate", days: [0], start: "13:30", minutes: 75, capacity: 150, cost: 6.5 },
  ],

  // ── Surrey ──
  "north-surrey": [
    { title: "Public Skate", days: [6, 0], start: "13:30", minutes: 90, capacity: 220, rink: "Rink 1", cost: 6.5 },
    { title: "Family Skate", days: [5], start: "18:00", minutes: 90, capacity: 200, rink: "Rink 2", cost: 6.5 },
  ],
  "surrey-sport-leisure": [
    { title: "Public Skate", days: [6, 0], start: "14:00", minutes: 90, capacity: 250, rink: "Rink 1", cost: 6.5 },
    { title: "Everyone Welcome Skate", days: [3], start: "18:30", minutes: 90, capacity: 200, rink: "Rink 1", cost: 6.5 },
  ],
  "cloverdale-ice": [
    { title: "Public Skate", days: [6, 0], start: "13:00", minutes: 90, capacity: 220, rink: "Rink 1", cost: 6.5 },
    { title: "Youth Skate", days: [5], start: "18:00", minutes: 90, capacity: 200, rink: "Rink 2", cost: 4.5 },
  ],
  "south-surrey": [
    { title: "Public Skate", days: [0], start: "14:30", minutes: 90, capacity: 200, cost: 6.5 },
  ],
  "newton-arena": [
    { title: "Public Skate", days: [6], start: "13:30", minutes: 90, capacity: 180, cost: 6.5 },
  ],

  // ── North Vancouver ──
  "karen-magnussen": [
    { title: "Public Skate", days: [0], start: "15:15", minutes: 120, capacity: 200, cost: 6.75 },
    { title: "Family Skate", days: [0], start: "13:15", minutes: 90, capacity: 200, cost: 6.75 },
    { title: "Public Skate", days: [3], start: "10:30", minutes: 90, capacity: 180, cost: 6.75 },
  ],
  "harry-jerome": [
    { title: "Public Skate", days: [2, 4], start: "11:00", minutes: 90, capacity: 200, cost: 6.75 },
    { title: "Family Skate", days: [6], start: "13:00", minutes: 90, capacity: 200, cost: 6.75 },
    { title: "Public Skate", days: [5], start: "18:15", minutes: 90, capacity: 200, cost: 6.75 },
  ],

  // ── West Vancouver ──
  "west-vancouver-arena": [
    { title: "Public Skate", days: [6, 0], start: "13:30", minutes: 90, capacity: 200, rink: "Ice Arena", cost: 6.75 },
    { title: "Family Skate", days: [5], start: "18:30", minutes: 90, capacity: 200, rink: "Ice Arena", cost: 6.75 },
  ],

  // ── New Westminster ──
  "moody-park": [
    { title: "Public Skate", days: [6, 0], start: "14:00", minutes: 90, capacity: 200, cost: 6.5 },
    { title: "Family Skate", days: [4], start: "18:30", minutes: 90, capacity: 200, cost: 6.5 },
  ],

  // ── Langley ──
  "george-preston": [
    { title: "Public Skate", days: [6, 0], start: "13:30", minutes: 90, capacity: 200, rink: "Main Arena", cost: 6.5 },
    { title: "Family Skate", days: [5], start: "18:45", minutes: 90, capacity: 200, rink: "Main Arena", cost: 6.5 },
  ],
  "aldergrove-cucc": [
    { title: "Public Skate", days: [6, 0], start: "14:00", minutes: 90, capacity: 200, rink: "Arena", cost: 6.5 },
    { title: "Everyone Welcome Skate", days: [3], start: "18:30", minutes: 90, capacity: 200, rink: "Arena", cost: 6.5 },
  ],

  // ── Planet Ice ──
  "planet-ice-coquitlam": [
    { title: "Public Skate", days: [6, 0], start: "13:30", minutes: 90, capacity: 150, rink: "Rink 1", cost: 8.5 },
  ],
  "planet-ice-delta": [
    { title: "Public Skate", days: [6, 0], start: "14:00", minutes: 90, capacity: 150, rink: "Rink 1", cost: 8.5 },
  ],
  "planet-ice-maple-ridge": [
    { title: "Public Skate", days: [5], start: "20:30", minutes: 90, capacity: 150, rink: "Rink 1", cost: 8.5 },
    { title: "Public Skate", days: [6, 0], start: "13:30", minutes: 90, capacity: 150, rink: "Rink 1", cost: 8.5 },
  ],
};

function eachLocalDay(window: IngestWindow): string[] {
  const days: string[] = [];
  for (let t = window.from.getTime() - 86_400_000; t < window.to.getTime() + 86_400_000; t += 86_400_000) {
    const ymd = new Date(t).toLocaleDateString("en-CA", { timeZone: TIMEZONE });
    if (!days.includes(ymd)) days.push(ymd);
  }
  return days;
}

function bookingUrlFor(
  facility: FacilitySeed,
  category: Category,
  source?: NormalizedSession["source"],
) {
  return resolveBookingUrl({
    category,
    bookingPlatform: facility.bookingPlatform,
    facilitySlug: facility.slug,
    municipality: facility.municipality,
    source,
  });
}

function expand(
  facility: FacilitySeed,
  templates: Template[],
  window: IngestWindow,
  source: NormalizedSession["source"],
): NormalizedSession[] {
  const out: NormalizedSession[] = [];
  for (const ymd of eachLocalDay(window)) {
    const dow = toZonedTime(fromZonedTime(`${ymd}T12:00:00`, TIMEZONE), TIMEZONE).getDay();
    for (const tpl of templates) {
      if (!tpl.days.includes(dow)) continue;
      const category = normalizeCategory(tpl.title);
      if (!category || isGoalieListing(tpl.title)) continue;
      const startTime = fromZonedTime(`${ymd}T${tpl.start}:00`, TIMEZONE);
      const endTime = new Date(startTime.getTime() + tpl.minutes * 60_000);
      if (endTime <= window.from || startTime >= window.to) continue;

      const openSpots = tpl.capacity;
      const waitlist = 0;
      const goaliesRegistered: number | null = null;

      const notes = sanitizeSessionNotes(tpl.notes ?? null);
      const requirements = extractSessionRequirements(tpl.notes ?? null, tpl.title);

      out.push({
        facilitySlug: facility.slug,
        rawTitle: cleanTitle(tpl.title),
        category,
        rink: tpl.rink ?? null,
        startTime,
        endTime,
        totalSpots: tpl.capacity,
        openSpots,
        waitlistCount: waitlist,
        isGoalieFree: Boolean(tpl.goalie),
        goalieSpots: tpl.goalie?.capacity ?? null,
        goaliesRegistered,
        cost: tpl.cost ?? null,
        bookingUrl: bookingUrlFor(facility, category, source),
        source,
        externalId: null,
        requirements,
        notes,
      });
    }
  }
  return out;
}

export function mockSessionsFor(_facility: FacilitySeed, _window: IngestWindow): NormalizedSession[] {
  return [];
}

export function publicSkateScheduleFor(facility: FacilitySeed, window: IngestWindow): NormalizedSession[] {
  if (facility.slug === "poirier" || facility.municipality === "Langley" || facility.slug === "george-preston" || facility.slug === "aldergrove-cucc") {
    return [];
  }
  const tpls = PUBLIC_SKATE_SCHEDULE[facility.slug] ?? [];
  return expand(facility, tpls, window, "schedule");
}
