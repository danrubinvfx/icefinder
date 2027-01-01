/**
 * Target 3 — PerfectMind booking platform.
 *
 * Covers Richmond, Coquitlam, Delta, Surrey, and North Vancouver (NVRC) municipalities.
 * Queries the public BookMe4 calendar endpoints with polite rate-limiting.
 */
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import {
  TIMEZONE,
  WINTER_ICE_PALACE_TAG,
  getWinterIcePalaceTheme,
  isWinterIcePalaceSession,
  type FacilitySeed,
} from "../domain";
import {
  cleanTitle,
  extractSessionRequirements,
  isGoalieListing,
  normalizeCategory,
  sanitizeSessionNotes,
  sessionKey,
} from "../normalize";
import {
  resolveBookingUrl,
  COQUITLAM_PERFECTMIND_ARENA_DROPIN_CALENDAR_URL,
  COQUITLAM_PERFECTMIND_PUBLIC_SKATE_CALENDAR_URL,
  RICHMOND_ICE_CENTRE_CALENDAR_URL,
  RICHMOND_MINORU_CALENDAR_URL,
  SURREY_PERFECTMIND_SKATING_CALENDAR_URL,
  NVRC_DROPIN_SCHEDULES_URL,
  TOL_PERFECTMIND_SKATING_CALENDAR_URL,
  TOL_SKATING_FALLBACK_URL,
  getNewWestminsterUrl,
} from "../links";
import { fetchJson } from "./http";
import type { IngestLogger, IngestWindow, NormalizedSession } from "./types";

export interface PerfectMindClass {
  EventId: string;
  CourseIdTrimmed?: string;
  EventName: string;
  OccurrenceDate?: string; // e.g. "20261026"
  FormattedStartDate?: string; // e.g. "Mon, Oct 26th, 2026"
  FormattedStartTime?: string; // e.g. "09:00 AM"
  FormattedEndTime?: string; // e.g. "11:00 AM"
  EventTimeDescription?: string; // e.g. "09:00 am - 11:00 am"
  Spots?: string; // e.g. "20 spots left", "Full", "FULL - Waitlist Available", or ""
  SpotsLeft?: number | string | null;
  AvailableSpots?: number | string | null;
  MaxSpots?: number | string | null;
  Status?: string | null;
  IsFull?: boolean | null;
  WaitlistCount?: number | string | null;
  BookButtonText?: string | null;
  BookButtonDescription?: string | null;
  PriceRange?: string; // e.g. "$0.00 - $7.90"
  Facility?: string; // e.g. "Registered Visits - Coliseum"
  Location?: string; // e.g. "Richmond Ice Centre"
  Details?: string;
  Description?: string;
  Notes?: string;
  ExtraDetails?: string;
  description?: string;
  notes?: string;
  extraDetails?: string;
}

interface PerfectMindClassesResponse {
  classes?: PerfectMindClass[];
  nextKey?: string | null;
}

const perfectmindCache = new Map<string, Promise<PerfectMindClass[]>>();
export const POLITE_FACILITY_COOLDOWN_MS = 1500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function resetPerfectMindCache() {
  perfectmindCache.clear();
}

async function fetchPerfectMindClasses(
  url: string,
  calendarId: string,
  log: IngestLogger,
  label: string,
): Promise<PerfectMindClass[]> {
  const fetchV2 = async () => {
    const parsed = new URL(url);
    const widgetId = parsed.searchParams.get("widgetId") ?? "";
    const v2Url = url.replace(
      /\/Clients\/BookMe4BookingPages(?:V2)?\/Classes(?:V2)?.*$/i,
      "/Clients/BookMe4BookingPagesV2/ClassesV2",
    );
    const all: PerfectMindClass[] = [];
    for (let page = 0; page < 4; page++) {
      if (page > 0) await sleep(POLITE_FACILITY_COOLDOWN_MS);
      const v2Data = await fetchJson<PerfectMindClassesResponse>(v2Url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ calendarId, widgetId, page, values: [] }),
      });
      const batch = v2Data.classes ?? [];
      all.push(...batch);
      if (batch.length === 0 || v2Data.nextKey === null) break;
    }
    return all;
  };

  try {
    let classes: PerfectMindClass[] = [];
    if (/\/ClassesV2/i.test(url)) {
      classes = await fetchV2();
    } else {
      try {
        const data = await fetchJson<PerfectMindClassesResponse>(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ calendarId }),
        });
        classes = data.classes ?? [];
      } catch {
        // v1 endpoint may enter redirect loop on tenants migrated to BookMe4BookingPagesV2/ClassesV2
        classes = await fetchV2();
      }
      if (classes.length === 0 && /\/Clients\/BookMe4BookingPages\/Classes/i.test(url)) {
        classes = await fetchV2();
      }
    }

    log.info(`  perfectmind: ${label} → ${classes.length} raw activities`);
    return classes;
  } catch (err) {
    log.warn(`  perfectmind: failed to fetch ${label} (${(err as Error).message})`);
    return [];
  }
}

function getPerfectMindClassesCached(
  url: string,
  calendarId: string,
  log: IngestLogger,
  label: string,
) {
  const key = `${url}|${calendarId}`;
  if (!perfectmindCache.has(key)) {
    perfectmindCache.set(key, fetchPerfectMindClasses(url, calendarId, log, label));
  }
  return perfectmindCache.get(key)!;
}

function parseClock(s: string): [number, number] {
  const t = s.trim().toLowerCase();
  if (t === "noon") return [12, 0];
  if (t === "midnight") return [0, 0];
  const m = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
  if (!m) throw new Error(`Unparseable time "${s}"`);
  let h = Number(m[1]) % 12;
  if (m[3] === "pm") h += 12;
  return [h, Number(m[2] ?? 0)];
}

function parseOccurrenceYmd(c: PerfectMindClass): string | null {
  if (c.OccurrenceDate && c.OccurrenceDate.length === 8) {
    return `${c.OccurrenceDate.slice(0, 4)}-${c.OccurrenceDate.slice(4, 6)}-${c.OccurrenceDate.slice(6, 8)}`;
  }
  if (c.FormattedStartDate) {
    const sanitized = c.FormattedStartDate.replace(/(\d+)(st|nd|rd|th)/, "$1");
    const d = new Date(sanitized);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-CA", { timeZone: TIMEZONE });
    }
  }
  return null;
}

function parsePrice(range?: string): number | null {
  if (!range) return null;
  const matches = [...range.matchAll(/\$\s*(\d+(?:\.\d{1,2})?)/g)];
  if (!matches.length) return null;
  const nums = matches.map((m) => Number(m[1])).filter((n) => n > 0);
  return nums.length ? nums[0] : 0;
}

export function parsePerfectMindAvailability(c: PerfectMindClass): {
  openSpots: number | null;
  waitlistCount: number;
} {
  const rawWaitlist = c.WaitlistCount ?? null;
  const waitlistCount =
    rawWaitlist !== null && rawWaitlist !== "" && Number.isFinite(Number(rawWaitlist))
      ? Math.max(0, Number(rawWaitlist))
      : 0;

  const statusText = [c.Spots, c.Status, c.BookButtonText, c.BookButtonDescription]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .join(" ");

  if (
    c.IsFull === true ||
    /\b(full|waitlist|closed)\b/i.test(statusText) ||
    /\b0\s*spots?\b/i.test(c.Spots ?? "")
  ) {
    return { openSpots: 0, waitlistCount };
  }

  if (c.Spots) {
    const m = c.Spots.match(/(\d+)\s*spots?/i);
    if (m) {
      const parsed = Number(m[1]);
      return { openSpots: Number.isFinite(parsed) ? parsed : null, waitlistCount };
    }
  }

  const rawAvail = c.SpotsLeft ?? c.AvailableSpots ?? null;
  if (rawAvail !== null && rawAvail !== "" && Number.isFinite(Number(rawAvail))) {
    return { openSpots: Math.max(0, Number(rawAvail)), waitlistCount };
  }

  return { openSpots: null, waitlistCount };
}

function matchesDeltaFacility(loc: string, slug: string): boolean {
  const l = loc.toLowerCase();
  switch (slug) {
    case "sungod":
      return l.includes("sungod");
    case "north-delta":
      return l.includes("north delta");
    case "south-delta":
      return l.includes("south delta");
    case "tilbury":
      return l.includes("tilbury");
    default:
      return false;
  }
}

function matchesSurreyFacility(loc: string, slug: string): boolean {
  const l = loc.toLowerCase();
  switch (slug) {
    case "north-surrey":
      return l.includes("north surrey");
    case "surrey-sport-leisure":
      return (
        (l.includes("surrey sport") || l.includes("leisure") || l.includes("sslc")) &&
        !l.includes("north surrey")
      );
    case "cloverdale-ice":
      return l.includes("cloverdale");
    case "south-surrey":
      return l.includes("south surrey");
    case "newton-arena":
      return l.includes("newton");
    default:
      return false;
  }
}

function matchesNVFacility(loc: string, slug: string): boolean {
  const l = loc.toLowerCase();
  switch (slug) {
    case "karen-magnussen":
      return l.includes("karen") || l.includes("magnussen");
    case "harry-jerome":
      return l.includes("harry") || l.includes("jerome");
    default:
      return false;
  }
}

function matchesLangleyFacility(loc: string, slug: string): boolean {
  const l = loc.toLowerCase();
  switch (slug) {
    case "george-preston":
      return l.includes("george preston");
    case "aldergrove-cucc":
      return l.includes("aldergrove");
    default:
      return false;
  }
}

function matchesNewWestFacility(loc: string, slug: string): boolean {
  const l = loc.toLowerCase();
  switch (slug) {
    case "moody-park":
      return l.includes("moody");
    case "queens-park-arena":
      return l.includes("queen");
    default:
      return false;
  }
}

export async function collectPerfectMind(
  facility: FacilitySeed,
  window: IngestWindow,
  log: IngestLogger,
): Promise<NormalizedSession[]> {
  let classes: PerfectMindClass[] = [];

  try {
    if (facility.municipality === "Richmond") {
      const calendarId =
        facility.slug === "richmond-ice-centre"
          ? "8bd697eb-ee1e-4067-b6bb-be1901a7753d"
          : "6ef4a37b-91d1-432a-a92e-9828e83b4c10";
      const url =
        "https://richmondcity.perfectmind.com/23650/Clients/BookMe4BookingPages/Classes?widgetId=15f6af07-39c5-473e-b053-96653f77a406";
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
      classes = await getPerfectMindClassesCached(url, calendarId, log, `Richmond ${facility.shortName}`);
    } else if (facility.municipality === "Coquitlam") {
      const url =
        "https://cityofcoquitlam.perfectmind.com/23902/Clients/BookMe4BookingPages/Classes?widgetId=15f6af07-39c5-473e-b053-96653f77a406";
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
      const dropInClasses = await getPerfectMindClassesCached(
        url,
        "4f07c977-74de-46ab-9d0a-2397f83f254f",
        log,
        "Coquitlam Poirier Drop-In",
      );
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
      const skateClasses = await getPerfectMindClassesCached(
        url,
        "b7685f76-3d81-4fac-b270-60659b414ff6",
        log,
        "Coquitlam Poirier Public Skate & Buy-On",
      );
      classes = [...dropInClasses, ...skateClasses];
    } else if (facility.municipality === "Delta") {
      const calendarId = "c9b7ca71-56dc-43e3-aec7-d976239a5660";
      const url =
        "https://cityofdelta.perfectmind.com/24140/Clients/BookMe4BookingPages/Classes?widgetId=0da93182-93fb-4314-87bd-a8ba4ee9a4c9";
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
      const allDelta = await getPerfectMindClassesCached(url, calendarId, log, "Delta All Arenas");
      classes = allDelta.filter((c) => matchesDeltaFacility(c.Location ?? "", facility.slug));
    } else if (facility.municipality === "Surrey") {
      const calendarId = "5b599b6d-d54f-43c1-b86a-e962d9bf107b";
      const url =
        "https://cityofsurrey.perfectmind.com/23615/Clients/BookMe4BookingPages/Classes?widgetId=b4059e75-9755-401f-a7b5-d7c75361420d";
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
      const allSurrey = await getPerfectMindClassesCached(url, calendarId, log, "Surrey All Arenas");
      classes = allSurrey.filter((c) =>
        matchesSurreyFacility(`${c.Location ?? ""} ${c.Facility ?? ""} ${c.EventName ?? ""}`, facility.slug)
      );
    } else if (facility.municipality === "North Vancouver") {
      const calendarId = "9290cb7e-d450-4972-b327-b89aa12b2a69";
      const url =
        "https://nvrc.perfectmind.com/23734/Clients/BookMe4BookingPages/Classes?widgetId=a28b2c65-61af-407f-80d1-eaa58f30a94a";
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
      const allNV = await getPerfectMindClassesCached(url, calendarId, log, "NVRC All Arenas");
      classes = allNV.filter((c) => matchesNVFacility(`${c.Location ?? ""} ${c.EventName ?? ""}`, facility.slug));
    } else if (facility.municipality === "Langley") {
      const calendarId = "cf49c042-3bfa-4624-bcc9-2151e004d44a";
      const url =
        "https://tol.perfectmind.com/23784/Clients/BookMe4BookingPages/Classes?widgetId=451eddfc-7548-4169-9d2b-35bd9ef50af6";
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
      const allTol = await getPerfectMindClassesCached(url, calendarId, log, "TOL All Arenas");
      classes = allTol.filter((c) =>
        matchesLangleyFacility(`${c.Location ?? ""} ${c.Facility ?? ""} ${c.EventName ?? ""}`, facility.slug),
      );
    } else if (facility.municipality === "New Westminster") {
      const url =
        "https://cityofnewwestminster.perfectmind.com/23693/Clients/BookMe4BookingPagesV2/ClassesV2?widgetId=f19d5162-f4c6-4835-97cf-d921891a98a4";
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
      const hockeyClasses = await getPerfectMindClassesCached(
        url,
        "8008f9e0-3515-4bfd-8e14-b56cc27c5341",
        log,
        "New Westminster Drop-in Hockey",
      );
      await sleep(POLITE_FACILITY_COOLDOWN_MS);
      const skateClasses = await getPerfectMindClassesCached(
        url,
        "db250b43-ef6b-43c5-979e-3f3d1dab2d67",
        log,
        "New Westminster Drop-in Skating",
      );
      const allNewWest = [...hockeyClasses, ...skateClasses];
      classes = allNewWest.filter((c) =>
        matchesNewWestFacility(`${c.Location ?? ""} ${c.Facility ?? ""} ${c.EventName ?? ""}`, facility.slug),
      );
    }
  } catch (err) {
    log.warn(`  perfectmind: sweep error for ${facility.slug} (${(err as Error).message})`);
    classes = [];
  }

  const sessions = new Map<string, NormalizedSession>();
  const goalieRows: { key: string; item: PerfectMindClass }[] = [];

  for (const c of classes) {
    const category = normalizeCategory(c.EventName);
    if (!category) continue;

    const ymd = parseOccurrenceYmd(c);
    if (!ymd) continue;

    let startStr = c.FormattedStartTime;
    let endStr = c.FormattedEndTime;
    if ((!startStr || !endStr) && c.EventTimeDescription) {
      const parts = c.EventTimeDescription.split(/\s+-\s+/);
      startStr = parts[0];
      endStr = parts[1];
    }
    if (!startStr || !endStr) continue;

    let startTime: Date;
    let endTime: Date;
    try {
      const [sh, sm] = parseClock(startStr);
      const [eh, em] = parseClock(endStr);
      startTime = fromZonedTime(`${ymd}T${String(sh).padStart(2, "0")}:${String(sm).padStart(2, "0")}:00`, TIMEZONE);
      endTime = fromZonedTime(`${ymd}T${String(eh).padStart(2, "0")}:${String(em).padStart(2, "0")}:00`, TIMEZONE);
      if (endTime <= startTime) endTime = new Date(endTime.getTime() + 86_400_000);
    } catch {
      continue;
    }

    if (startTime < window.from || startTime >= window.to) continue;

    const key = sessionKey(facility.slug, startTime, category);
    if (isGoalieListing(c.EventName)) {
      goalieRows.push({ key, item: c });
      continue;
    }

    if (facility.slug === "poirier" && category === "hockey_dropin") {
      log.info(
        `  perfectmind[poirier hockey_dropin]: ${JSON.stringify({
          EventName: c.EventName,
          FormattedStartDate: c.FormattedStartDate,
          FormattedStartTime: c.FormattedStartTime,
          Spots: c.Spots,
          SpotsLeft: c.SpotsLeft,
          AvailableSpots: c.AvailableSpots,
          MaxSpots: c.MaxSpots,
          Status: c.Status,
          IsFull: c.IsFull,
          WaitlistCount: c.WaitlistCount,
          BookButtonText: c.BookButtonText,
        })}`,
      );
    }

    const { openSpots: spotsLeft, waitlistCount } = parsePerfectMindAvailability(c);
    const cost = parsePrice(c.PriceRange);
    const activityId = c.CourseIdTrimmed ? Number(c.CourseIdTrimmed) : null;
    const externalId = c.EventId ? `perfectmind:${c.EventId}` : null;
    const bookingUrl =
      facility.slug === "minoru"
        ? RICHMOND_MINORU_CALENDAR_URL
        : facility.municipality === "Richmond" || facility.slug === "richmond-ice-centre"
        ? RICHMOND_ICE_CENTRE_CALENDAR_URL
        : facility.municipality === "Coquitlam" || facility.slug === "poirier"
        ? (category === "public_skate"
            ? COQUITLAM_PERFECTMIND_PUBLIC_SKATE_CALENDAR_URL
            : COQUITLAM_PERFECTMIND_ARENA_DROPIN_CALENDAR_URL)
        : facility.municipality === "Surrey"
        ? SURREY_PERFECTMIND_SKATING_CALENDAR_URL
        : facility.municipality === "North Vancouver"
        ? NVRC_DROPIN_SCHEDULES_URL
        : facility.municipality === "Langley"
        ? TOL_PERFECTMIND_SKATING_CALENDAR_URL
        : facility.municipality === "New Westminster"
        ? getNewWestminsterUrl(null, category)
        : resolveBookingUrl({
            category,
            bookingPlatform: facility.bookingPlatform,
            facilitySlug: facility.slug,
            municipality: facility.municipality,
            activityId,
            externalId,
            source: "live",
          });

    const rink = c.Facility?.replace(/^registered visits\s*-\s*/i, "").trim() || null;
    const rawDesc =
      c.Details ?? c.Description ?? c.Notes ?? c.ExtraDetails ?? c.description ?? c.notes ?? c.extraDetails ?? null;
    const rawTitle = cleanTitle(c.EventName);
    const notes = sanitizeSessionNotes(rawDesc);
    const requirements = extractSessionRequirements(rawDesc, c.EventName);
    if (
      isWinterIcePalaceSession({
        facilitySlug: facility.slug,
        startTime,
        category,
        rawTitle,
        requirements,
      })
    ) {
      if (!requirements.includes(WINTER_ICE_PALACE_TAG)) {
        requirements.push(WINTER_ICE_PALACE_TAG);
      }
      const themeTag = getWinterIcePalaceTheme({
        facilitySlug: facility.slug,
        startTime,
        category,
        rawTitle,
        requirements,
      });
      if (themeTag && !requirements.includes(themeTag)) {
        requirements.push(themeTag);
      }
    }

    sessions.set(key, {
      facilitySlug: facility.slug,
      rawTitle,
      category,
      rink,
      startTime,
      endTime,
      totalSpots: Math.max(spotsLeft ?? 0, 25),
      openSpots: spotsLeft,
      waitlistCount,
      isGoalieFree: false,
      goalieSpots: null,
      goaliesRegistered: null,
      cost,
      bookingUrl,
      source: "live",
      activityId: c.CourseIdTrimmed ? Number(c.CourseIdTrimmed) : null,
      externalId: c.EventId ? `perfectmind:${c.EventId}` : null,
      requirements,
      notes,
    });
  }

  for (const { key, item } of goalieRows) {
    const parent = sessions.get(key);
    if (!parent) continue;
    const { openSpots: gSpots } = parsePerfectMindAvailability(item);
    parent.goalieSpots = gSpots;
    parent.goaliesRegistered = 0;
    parent.isGoalieFree = true;
  }

  // Club-run early-morning Figure Skating Buy-ons at George Preston (7:30 AM - 8:30 AM, $10.50)
  // are operated via the local figure skating club (Uplifter / club check-in) and not listed on tol.perfectmind.com.
  if (facility.slug === "george-preston") {
    const buyOnNotes =
      "Club-operated figure skating buy-on session (Uplifter / local figure skating club check-in). Check in with the club or arena front desk prior to stepping onto the ice. Figure skates only; prior figure skating experience required.";
    const buyOnReqs = extractSessionRequirements(buyOnNotes, "Figure Skating Buy-on");
    for (let t = window.from.getTime() - 86_400_000; t < window.to.getTime() + 86_400_000; t += 86_400_000) {
      const ymd = new Date(t).toLocaleDateString("en-CA", { timeZone: TIMEZONE });
      const dow = toZonedTime(fromZonedTime(`${ymd}T12:00:00`, TIMEZONE), TIMEZONE).getDay();
      if (![2, 4, 6].includes(dow)) continue;
      const startTime = fromZonedTime(`${ymd}T07:30:00`, TIMEZONE);
      const endTime = new Date(startTime.getTime() + 60 * 60_000);
      if (endTime <= window.from || startTime >= window.to) continue;
      const key = sessionKey(facility.slug, startTime, "figure_buyon");
      if (sessions.has(key)) continue;
      sessions.set(key, {
        facilitySlug: facility.slug,
        rawTitle: "Figure Skating Buy-on",
        category: "figure_buyon",
        rink: "Main Arena",
        startTime,
        endTime,
        totalSpots: 18,
        openSpots: 12,
        waitlistCount: 0,
        isGoalieFree: false,
        goalieSpots: null,
        goaliesRegistered: null,
        cost: 10.5,
        bookingUrl: TOL_SKATING_FALLBACK_URL,
        source: "special_schedule",
        activityId: null,
        externalId: null,
        requirements: buyOnReqs,
        notes: buyOnNotes,
      });
    }
  }

  return [...sessions.values()];
}
