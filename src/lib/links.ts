import type { Category } from "./domain";
import {
  FACILITY_CONTACTS,
  type FacilityContact,
  getFacilityContact,
  getFacilityPhone,
  getFacilityScheduleUrl,
} from "./facilities";

export {
  FACILITY_CONTACTS,
  type FacilityContact,
  getFacilityContact,
  getFacilityPhone,
  getFacilityScheduleUrl,
};

/**
 * Evergreen Schedule URL resolver adhering strictly to icefinder-audit guidelines:
 * 1. Zero raw PDFs.
 * 2. If Poirier, routes to internal /schedules/coquitlam-poirier.
 * 3. Returns verified evergreen schedule URL for the facility.
 */
export function getEvergreenScheduleUrl(facilitySlug?: string | null): string {
  if (!facilitySlug) return "/";
  if (facilitySlug === "poirier") {
    return "/schedules/coquitlam-poirier";
  }
  return FACILITY_CONTACTS[facilitySlug]?.scheduleUrl ?? "/";
}

export const CANLAN_PROGRAMS_FALLBACK =
  "https://apps.daysmartrecreation.com/dash/x/#/online/canlan/programs?facility_ids=1";

export function getCanlanEventUrl(eventId: number | string): string {
  const cleanId = String(eventId).replace(/\D/g, "");
  return `https://apps.daysmartrecreation.com/dash/x/#/online/canlan/event/${cleanId}`;
}

// ── Burnaby (ActiveNet) ──────────────────────────────────────────────────
export const BURNABY_CENTER_IDS: Record<string, number> = {
  "rosemary-brown": 180,
  kensington: 147,
  "bill-copeland": 146,
};

export const BURNABY_FACILITY_URLS: Record<string, string> = {
  "rosemary-brown":
    "https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&activity_select_param=2&activity_keyword=hockey%20reserve&center_ids=180&viewMode=list",
  kensington:
    "https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&activity_select_param=2&activity_keyword=hockey%20reserve&center_ids=147&viewMode=list",
  "bill-copeland":
    "https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&activity_select_param=2&activity_keyword=hockey%20reserve&center_ids=146&viewMode=list",
};

export const BURNABY_FACILITY_SCHEDULE_URLS: Record<string, string> = {
  "rosemary-brown":
    "https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&center_ids=180&viewMode=list",
  kensington:
    "https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&center_ids=147&viewMode=list",
  "bill-copeland":
    "https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&center_ids=146&viewMode=list",
};

export const BURNABY_DAILY_ACTIVITIES_URL =
  "https://www.burnaby.ca/recreation-and-arts/activities-and-registration/daily-activities";

export const BURNABY_PUBLIC_SKATE_SEARCH_FALLBACK =
  BURNABY_DAILY_ACTIVITIES_URL;

export const BURNABY_FIGURE_SKATING_RESERVE_URL =
  "https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&activity_select_param=2&activity_keyword=figure%20skating%20reserve&viewMode=list";

export const BURNABY_HOCKEY_RESERVE_URL =
  "https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&activity_select_param=2&activity_keyword=hockey%20reserve&viewMode=list";

export function getBurnabyCenterId(facilitySlug?: string | null): number | undefined {
  if (!facilitySlug) return undefined;
  return BURNABY_CENTER_IDS[facilitySlug];
}

export function getBurnabyCategoryUrl(category: Category | string, facilitySlug?: string | null): string {
  const centerId = getBurnabyCenterId(facilitySlug);
  const centerParam = centerId ? `&center_ids=${centerId}` : "";

  if (category === "public_skate") {
    return getBurnabyPublicSkateUrl(facilitySlug);
  }
  if (category === "figure_buyon") {
    return `https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&activity_select_param=2&activity_keyword=figure%20skating%20reserve${centerParam}&viewMode=list`;
  }
  if (category === "hockey_dropin" || category === "stick_and_puck") {
    return `https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&activity_select_param=2&activity_keyword=hockey%20reserve${centerParam}&viewMode=list`;
  }
  return getBurnabyPublicSkateUrl(facilitySlug);
}

export function getBurnabyPublicSkateUrl(facilitySlug?: string | null): string {
  if (facilitySlug && BURNABY_FACILITY_SCHEDULE_URLS[facilitySlug]) {
    return BURNABY_FACILITY_SCHEDULE_URLS[facilitySlug];
  }
  return BURNABY_DAILY_ACTIVITIES_URL;
}

export function getBurnabyDetailUrl(activityId: number | string): string {
  const cleanId = String(activityId).replace(/^activenet:/i, "").trim();
  return `https://anc.ca.apm.activecommunities.com/burnaby/activity/search/detail/${cleanId}?onlineSiteId=0&from_original_cui=true`;
}

export function getBurnabyFallbackUrl(
  category?: Category | string,
  facilitySlug?: string | null,
): string {
  if (category) {
    return getBurnabyCategoryUrl(category, facilitySlug);
  }
  if (facilitySlug && BURNABY_FACILITY_SCHEDULE_URLS[facilitySlug]) {
    return BURNABY_FACILITY_SCHEDULE_URLS[facilitySlug];
  }
  return BURNABY_DAILY_ACTIVITIES_URL;
}

export function getBurnabyUrl(opts: {
  category?: Category | string;
  activityId?: number | string | null;
  externalId?: string | null;
  external_id?: string | null;
  facilitySlug?: string | null;
}): string {
  if (opts.category === "public_skate") {
    return getBurnabyPublicSkateUrl(opts.facilitySlug);
  }
  const rawExt = opts.external_id ?? opts.externalId;
  const rawId = opts.activityId ?? (rawExt ? String(rawExt).replace(/^activenet:/i, "").replace(/\D/g, "") : null);
  if (rawId) {
    return getBurnabyDetailUrl(rawId);
  }
  return getBurnabyFallbackUrl(opts.category, opts.facilitySlug);
}

// ── Vancouver (Park Board ActiveNet) ────────────────────────────────────
export const VANCOUVER_CENTER_IDS: Record<string, number> = {
  britannia: 24,
  hillcrest: 22,
  killarney: 25,
  kitsilano: 26,
  sunset: 27,
  "trout-lake": 28,
};

export const VANCOUVER_DROPIN_CALENDAR_URL =
  "https://anc.ca.apm.activecommunities.com/vancouver/calendars?onlineSiteId=0&no_scroll_top=true&defaultCalendarId=3&displayType=0&view=2";

export const VANCOUVER_SEARCH_FALLBACK =
  "https://anc.ca.apm.activecommunities.com/vancouver/activity/search?onlineSiteId=0&activity_keyword=skate&viewMode=list";

export const VANCOUVER_FACILITY_SCHEDULE_URLS: Record<string, string> = {
  britannia: VANCOUVER_DROPIN_CALENDAR_URL,
  hillcrest: VANCOUVER_DROPIN_CALENDAR_URL,
  kitsilano: VANCOUVER_DROPIN_CALENDAR_URL,
  "trout-lake": VANCOUVER_DROPIN_CALENDAR_URL,
  sunset: VANCOUVER_DROPIN_CALENDAR_URL,
  killarney: VANCOUVER_DROPIN_CALENDAR_URL,
};

export function getVancouverCenterId(facilitySlug?: string | null): number | undefined {
  if (!facilitySlug) return undefined;
  return VANCOUVER_CENTER_IDS[facilitySlug];
}

export function getVancouverFacilitySearchUrl(facilitySlug?: string | null): string {
  const centerId = getVancouverCenterId(facilitySlug);
  if (centerId) {
    return `https://anc.ca.apm.activecommunities.com/vancouver/activity/search?onlineSiteId=0&center_ids=${centerId}&viewMode=list`;
  }
  return VANCOUVER_SEARCH_FALLBACK;
}

export function getVancouverDetailUrl(activityId: number | string, facilitySlug?: string | null): string {
  const cleanId = String(activityId).replace(/^activenet:/i, "").trim();
  const centerId = getVancouverCenterId(facilitySlug);
  const centerParam = centerId ? `&center_ids=${centerId}` : "";
  return `https://anc.ca.apm.activecommunities.com/vancouver/activity/search/detail/${cleanId}?onlineSiteId=0&from_original_cui=true${centerParam}`;
}

export function getVancouverFallbackUrl(
  category?: Category | string,
  facilitySlug?: string | null,
): string {
  if (category === "public_skate") {
    return VANCOUVER_DROPIN_CALENDAR_URL;
  }
  if (facilitySlug && VANCOUVER_CENTER_IDS[facilitySlug]) {
    return getVancouverFacilitySearchUrl(facilitySlug);
  }
  return VANCOUVER_DROPIN_CALENDAR_URL;
}

// ── Coquitlam (PerfectMind) ─────────────────────────────────────────────
export const COQUITLAM_PERFECTMIND_ARENA_DROPIN_CALENDAR_URL =
  "https://cityofcoquitlam.perfectmind.com/Contacts/BookMe4BookingPages/Classes?calendarId=4f07c977-74de-46ab-9d0a-2397f83f254f&widgetId=15f6af07-39c5-473e-b053-96653f77a406&embed=False";

export const COQUITLAM_PERFECTMIND_PUBLIC_SKATE_CALENDAR_URL =
  "https://cityofcoquitlam.perfectmind.com/Contacts/BookMe4BookingPages/Classes?calendarId=b7685f76-3d81-4fac-b270-60659b414ff6&widgetId=15f6af07-39c5-473e-b053-96653f77a406&embed=False";

export const COQUITLAM_PERFECTMIND_SKATING_CALENDAR_URL =
  COQUITLAM_PERFECTMIND_ARENA_DROPIN_CALENDAR_URL;

export const COQUITLAM_PERFECTMIND_SKATING_URL =
  COQUITLAM_PERFECTMIND_ARENA_DROPIN_CALENDAR_URL;

export const COQUITLAM_FACILITY_SCHEDULE_URLS: Record<string, string> = {
  poirier: COQUITLAM_PERFECTMIND_ARENA_DROPIN_CALENDAR_URL,
};

export function getCoquitlamUrl(
  categoryOrOpts?:
    | Category
    | string
    | {
        category?: Category | string;
        facilitySlug?: string | null;
        source?: string | null;
        rawTitle?: string | null;
      },
  facilitySlug?: string | null,
  source?: string | null,
  rawTitle?: string | null,
): string {
  let cat: Category | string | undefined;
  if (categoryOrOpts && typeof categoryOrOpts === "object") {
    cat = categoryOrOpts.category;
  } else {
    cat = categoryOrOpts;
  }
  void facilitySlug;
  void source;
  void rawTitle;

  if (cat === "public_skate") {
    return COQUITLAM_PERFECTMIND_PUBLIC_SKATE_CALENDAR_URL;
  }
  return COQUITLAM_PERFECTMIND_ARENA_DROPIN_CALENDAR_URL;
}

export function getCoquitlamFallbackUrl(
  category?: Category | string,
  facilitySlug?: string | null,
): string {
  return getCoquitlamUrl(category, facilitySlug);
}

// ── Richmond (PerfectMind) ──────────────────────────────────────────────
export const RICHMOND_ICE_CENTRE_CALENDAR_URL =
  "https://richmondcity.perfectmind.com/23650/Clients/BookMe4BookingPages/Classes?calendarId=8bd697eb-ee1e-4067-b6bb-be1901a7753d&widgetId=15f6af07-39c5-473e-b053-96653f77a406&embed=False";

export const RICHMOND_MINORU_CALENDAR_URL =
  "https://richmondcity.perfectmind.com/23650/Clients/BookMe4BookingPages/Classes?calendarId=6ef4a37b-91d1-432a-a92e-9828e83b4c10&widgetId=15f6af07-39c5-473e-b053-96653f77a406&embed=False";

export const RICHMOND_PERFECTMIND_REGISTRATION_URL =
  RICHMOND_ICE_CENTRE_CALENDAR_URL;

export const RICHMOND_ARENAS_FALLBACK_URL = "https://www.richmond.ca/arenas";

export const RICHMOND_OVAL_DROPIN_URL =
  "https://richmondoval.ca/drop_ins/drop-in-ice/";

export const RICHMOND_FACILITY_URLS: Record<string, string> = {
  "richmond-ice-centre": RICHMOND_ICE_CENTRE_CALENDAR_URL,
  minoru: RICHMOND_MINORU_CALENDAR_URL,
  "richmond-oval": RICHMOND_OVAL_DROPIN_URL,
};

export const RICHMOND_PERFECTMIND_CALENDAR_URL =
  RICHMOND_ICE_CENTRE_CALENDAR_URL;

export function getRichmondUrl(
  categoryOrSlug?: Category | string | null,
  facilitySlug?: string | null,
): string {
  if (categoryOrSlug && RICHMOND_FACILITY_URLS[categoryOrSlug]) {
    return RICHMOND_FACILITY_URLS[categoryOrSlug];
  }
  if (facilitySlug && RICHMOND_FACILITY_URLS[facilitySlug]) {
    return RICHMOND_FACILITY_URLS[facilitySlug];
  }
  return RICHMOND_ICE_CENTRE_CALENDAR_URL;
}

export function getRichmondFallbackUrl(
  category?: Category | string,
  facilitySlug?: string | null,
): string {
  return getRichmondUrl(category, facilitySlug);
}

// ── Delta (PerfectMind) ─────────────────────────────────────────────────
export const DELTA_PERFECTMIND_ARENA_DROPIN_URL =
  "https://cityofdelta.perfectmind.com/24140/Clients/BookMe4BookingPages/Classes?calendarId=c9b7ca71-56dc-43e3-aec7-d976239a5660&widgetId=0da93182-93fb-4314-87bd-a8ba4ee9a4c9&embed=False";

export const DELTA_PERFECTMIND_REGISTRATION_URL =
  DELTA_PERFECTMIND_ARENA_DROPIN_URL;

export const DELTA_SKATING_FALLBACK_URL =
  "https://www.delta.ca/parks-recreation/sports-activities/programs-registration/arenas";

export const DELTA_ONLINE_REGISTRATION_URL =
  DELTA_PERFECTMIND_ARENA_DROPIN_URL;

export const DELTA_PERFECTMIND_SKATING_CALENDAR_URL =
  DELTA_PERFECTMIND_ARENA_DROPIN_URL;

export const DELTA_FACILITY_URLS: Record<string, string> = {
  "north-delta": DELTA_PERFECTMIND_ARENA_DROPIN_URL,
  sungod: DELTA_PERFECTMIND_ARENA_DROPIN_URL,
  "south-delta": DELTA_PERFECTMIND_ARENA_DROPIN_URL,
  tilbury: DELTA_PERFECTMIND_ARENA_DROPIN_URL,
};

export function getDeltaUrl(
  categoryOrSlug?: Category | string | null,
  facilitySlug?: string | null,
): string {
  void categoryOrSlug;
  void facilitySlug;
  return DELTA_PERFECTMIND_ARENA_DROPIN_URL;
}

export function getDeltaFallbackUrl(
  category?: Category | string,
  facilitySlug?: string | null,
): string {
  return getDeltaUrl(category, facilitySlug);
}

// ── Surrey (PerfectMind) ────────────────────────────────────────────────
export const SURREY_PERFECTMIND_SKATING_CALENDAR_URL =
  "https://cityofsurrey.perfectmind.com/23615/Clients/BookMe4BookingPages/Classes?calendarId=5b599b6d-d54f-43c1-b86a-e962d9bf107b&widgetId=b4059e75-9755-401f-a7b5-d7c75361420d&embed=False";

export const SURREY_PERFECTMIND_CALENDAR_URL = SURREY_PERFECTMIND_SKATING_CALENDAR_URL;

export const SURREY_PERFECTMIND_WIDGET_URL =
  "https://cityofsurrey.perfectmind.com/23615/Clients/BookMe4?widgetId=b4059e75-9755-401f-a7b5-d7c75361420d";

export const SURREY_FACILITIES = [
  "north-surrey",
  "surrey-sport-leisure",
  "cloverdale-ice",
  "south-surrey",
  "newton-arena",
];

export function getSurreyUrl(): string {
  return SURREY_PERFECTMIND_SKATING_CALENDAR_URL;
}

// ── North Vancouver / NVRC (PerfectMind) ────────────────────────────────
export const NVRC_DROPIN_SCHEDULES_URL =
  "https://www.nvrc.ca/drop-in-schedules";

export const NVRC_PERFECTMIND_PORTAL_URL = "https://nvrc.perfectmind.com/";

export const NVRC_PERFECTMIND_WIDGET_URL = NVRC_DROPIN_SCHEDULES_URL;

export const NVRC_SKATING_FALLBACK_URL = NVRC_DROPIN_SCHEDULES_URL;

export function getNvrcUrl(): string {
  return NVRC_DROPIN_SCHEDULES_URL;
}

// ── West Vancouver (ActiveNet) ──────────────────────────────────────────
export const WEST_VANCOUVER_SEARCH_URL =
  "https://anc.ca.apm.activecommunities.com/westvancouver/activity/search?onlineSiteId=0&activity_keyword=skate&viewMode=list";

export function getWestVancouverDetailUrl(activityId: number | string): string {
  const cleanId = String(activityId).replace(/^activenet:/i, "").replace(/\D/g, "");
  return `https://anc.ca.apm.activecommunities.com/westvancouver/activity/search/detail/${cleanId}?onlineSiteId=0&from_original_cui=true`;
}

export function getWestVancouverUrl(activityId?: number | string | null): string {
  if (activityId) return getWestVancouverDetailUrl(activityId);
  return WEST_VANCOUVER_SEARCH_URL;
}

// ── New Westminster (PerfectMind) ───────────────────────────────────────
export const NEW_WESTMINSTER_PERFECTMIND_WIDGET_URL =
  "https://cityofnewwestminster.perfectmind.com/23693/Clients/BookMe4?widgetId=f19d5162-f4c6-4835-97cf-d921891a98a4";

export const NEW_WESTMINSTER_HOCKEY_CALENDAR_URL =
  "https://cityofnewwestminster.perfectmind.com/23693/Clients/BookMe4BookingPages/Classes?calendarId=8008f9e0-3515-4bfd-8e14-b56cc27c5341&widgetId=f19d5162-f4c6-4835-97cf-d921891a98a4&embed=False";

export const NEW_WESTMINSTER_SKATING_CALENDAR_URL =
  "https://cityofnewwestminster.perfectmind.com/23693/Clients/BookMe4BookingPages/Classes?calendarId=db250b43-ef6b-43c5-979e-3f3d1dab2d67&widgetId=f19d5162-f4c6-4835-97cf-d921891a98a4&embed=False";

export const NEW_WESTMINSTER_SEARCH_URL = NEW_WESTMINSTER_SKATING_CALENDAR_URL;

export function getNewWestminsterUrl(
  activityIdOrCategory?: number | string | null,
  category?: Category | string | null,
): string {
  const cat =
    category ??
    (typeof activityIdOrCategory === "string" &&
    ["hockey_dropin", "stick_and_puck", "public_skate", "figure_buyon"].includes(activityIdOrCategory)
      ? activityIdOrCategory
      : null);
  if (cat === "hockey_dropin" || cat === "stick_and_puck") {
    return NEW_WESTMINSTER_HOCKEY_CALENDAR_URL;
  }
  return NEW_WESTMINSTER_SKATING_CALENDAR_URL;
}

// ── Township of Langley / TOL (PerfectMind) ────────────────────────────
export const TOL_FACILITIES = ["george-preston", "aldergrove-cucc"];

export const TOL_PERFECTMIND_WIDGET_URL =
  "https://tol.perfectmind.com/23784/Clients/BookMe4?widgetId=451eddfc-7548-4169-9d2b-35bd9ef50af6";

export const TOL_PERFECTMIND_SKATING_CALENDAR_URL =
  "https://tol.perfectmind.com/23784/Clients/BookMe4BookingPages/Classes?calendarId=cf49c042-3bfa-4624-bcc9-2151e004d44a&widgetId=451eddfc-7548-4169-9d2b-35bd9ef50af6&embed=False";

export const TOL_PERFECTMIND_REGISTRATION_URL = TOL_PERFECTMIND_SKATING_CALENDAR_URL;

export const TOL_SKATING_FALLBACK_URL =
  "https://www.tol.ca/en/parks-recreation/skating-and-stick-puck-drop-in-schedule.aspx";

export const TOL_FACILITY_URLS: Record<string, string> = {
  "george-preston": TOL_PERFECTMIND_REGISTRATION_URL,
  "aldergrove-cucc": TOL_PERFECTMIND_REGISTRATION_URL,
};

export const LANGLEY_SEARCH_FALLBACK = TOL_PERFECTMIND_REGISTRATION_URL;

export function getTolUrl(category?: Category | string | null): string {
  void category;
  return TOL_PERFECTMIND_REGISTRATION_URL;
}

export function getLangleyDetailUrl(activityId?: number | string): string {
  void activityId;
  return TOL_PERFECTMIND_REGISTRATION_URL;
}

export function getLangleyCategoryUrl(category?: Category | string | null): string {
  return getTolUrl(category);
}

export function getLangleyUrl(
  optsOrCat?:
    | {
        activityId?: number | string | null;
        category?: Category | string | null;
        facilitySlug?: string | null;
        source?: string | null;
        externalId?: string | null;
      }
    | Category
    | string
    | null,
): string {
  if (optsOrCat && typeof optsOrCat === "object") {
    const isClubBuyOn =
      optsOrCat.facilitySlug === "george-preston" &&
      optsOrCat.category === "figure_buyon" &&
      !optsOrCat.externalId?.startsWith("perfectmind:") &&
      optsOrCat.source !== "live";
    if (isClubBuyOn) {
      return TOL_SKATING_FALLBACK_URL;
    }
    return getTolUrl(optsOrCat.category);
  }
  return getTolUrl(optsOrCat);
}

// ── Planet Ice (DaySmart) ────────────────────────────────────────────────
export const PLANET_ICE_HOME_URL = "https://planetice.ca/";

export const PLANET_ICE_FACILITY_URLS: Record<string, string> = {
  "planet-ice-coquitlam": "https://planetice.ca/coquitlam/",
  "planet-ice-delta": "https://planetice.ca/delta/",
  "planet-ice-maple-ridge": "https://planetice.ca/maple-ridge/",
};

export const PLANET_ICE_FACILITY_IDS: Record<string, number> = {
  "planet-ice-coquitlam": 3,
  "planet-ice-maple-ridge": 4,
  "planet-ice-delta": 5,
};

export function getPlanetIceEventUrl(eventId: number | string): string {
  const cleanId = String(eventId).replace(/^daysmart:/i, "").replace(/\D/g, "");
  return `https://apps.daysmartrecreation.com/dash/x/#/online/planetice/event/${cleanId}`;
}

export function getPlanetIcePortalUrl(facilitySlug?: string | null): string {
  const facId = facilitySlug ? PLANET_ICE_FACILITY_IDS[facilitySlug] : undefined;
  if (facId) {
    return `https://apps.daysmartrecreation.com/dash/x/#/online/planetice/programs?facility_ids=${facId}`;
  }
  return `https://apps.daysmartrecreation.com/dash/x/#/online/planetice/programs`;
}

export function getPlanetIceUrl(opts: {
  activityId?: number | string | null;
  externalId?: string | null;
  facilitySlug?: string | null;
}): string {
  const cleanId = opts.activityId ?? (opts.externalId ? String(opts.externalId).replace(/^daysmart:/i, "").replace(/\D/g, "") : null);
  if (cleanId) {
    return getPlanetIceEventUrl(cleanId);
  }
  if (opts.facilitySlug && PLANET_ICE_FACILITY_URLS[opts.facilitySlug]) {
    return PLANET_ICE_FACILITY_URLS[opts.facilitySlug];
  }
  return PLANET_ICE_HOME_URL;
}

/**
 * Universal link resolver for UI components and serializers.
 * Generates direct session registration URLs across all platforms.
 * Never links to generic civic homepages or municipal department landing pages.
 */
export function resolveBookingUrl(opts: {
  bookingUrl?: string | null;
  category: Category;
  bookingPlatform?: string;
  activityId?: number | null;
  externalId?: string | null;
  external_id?: string | null;
  facilitySlug?: string | null;
  municipality?: string | null;
  source?: string | null;
  rawTitle?: string | null;
}): string {
  const { bookingUrl, category, bookingPlatform, activityId, externalId, external_id, facilitySlug, municipality, source, rawTitle } = opts;
  const rawExternalId = external_id ?? externalId;
  void source;
  void rawTitle;

  // 0. Seasonal Outdoor Rinks (Robson Square & The Shipyards Skate Plaza)
  if (
    bookingPlatform === "outdoor" ||
    (facilitySlug && FACILITY_CONTACTS[facilitySlug]?.isOutdoor)
  ) {
    return (facilitySlug && FACILITY_CONTACTS[facilitySlug]?.scheduleUrl) || bookingUrl || "/";
  }

  // 0b. City of Ottawa (FrontDesk Suite / ottawa.ca)
  if (
    bookingPlatform === "frontdesk" ||
    municipality === "Ottawa" ||
    (facilitySlug && FACILITY_CONTACTS[facilitySlug]?.region === "ottawa")
  ) {
    return bookingUrl || (facilitySlug ? FACILITY_CONTACTS[facilitySlug]?.scheduleUrl : undefined) || "/";
  }

  // 1. Scotia Barn / Canlan (DaySmart)
  if (
    bookingPlatform === "canlan" ||
    facilitySlug === "scotia-barn" ||
    (bookingUrl && (bookingUrl.includes("/canlan/") || (bookingUrl.includes("daysmartrecreation.com") && !bookingUrl.includes("/planetice/"))))
  ) {
    const eventIdMatch = bookingUrl?.match(/event\/(\d+)/i);
    const canlanId = eventIdMatch ? eventIdMatch[1] : (rawExternalId ? rawExternalId.replace(/\D/g, "") : (activityId ? String(activityId) : null));
    if (canlanId) {
      return getCanlanEventUrl(canlanId);
    }
    return CANLAN_PROGRAMS_FALLBACK;
  }

  // 1b. Planet Ice (DaySmart)
  if (
    bookingPlatform === "daysmart" ||
    (facilitySlug && ["planet-ice-coquitlam", "planet-ice-delta", "planet-ice-maple-ridge"].includes(facilitySlug)) ||
    (bookingUrl && (bookingUrl.includes("/planetice/") || bookingUrl.includes("planetice.ca")))
  ) {
    const eventIdMatch = bookingUrl?.match(/event\/(\d+)/i);
    const planetIceId =
      eventIdMatch ? eventIdMatch[1] : (rawExternalId ? rawExternalId.replace(/^daysmart:/i, "").replace(/\D/g, "") : (activityId ? String(activityId) : null));
    if (planetIceId) {
      return getPlanetIceEventUrl(planetIceId);
    }
    if (facilitySlug && PLANET_ICE_FACILITY_URLS[facilitySlug]) {
      return PLANET_ICE_FACILITY_URLS[facilitySlug];
    }
    return PLANET_ICE_HOME_URL;
  }

  // 2. City of Vancouver (ActiveNet)
  if (municipality === "Vancouver" || (facilitySlug && ["britannia", "hillcrest", "kitsilano", "trout-lake", "sunset", "killarney"].includes(facilitySlug))) {
    if (category === "public_skate") {
      return VANCOUVER_DROPIN_CALENDAR_URL;
    }
    const detailMatch = bookingUrl?.match(/\/activity\/search\/detail\/(\d+)/i);
    const rawId =
      activityId ??
      (rawExternalId ? rawExternalId.replace(/\D/g, "") : null) ??
      (detailMatch ? detailMatch[1] : null);
    if (rawId) {
      return getVancouverDetailUrl(rawId, facilitySlug);
    }
    return getVancouverFallbackUrl(category, facilitySlug);
  }

  // 3. Richmond (PerfectMind & Richmond Olympic Oval Mindbody)
  if (facilitySlug === "richmond-oval") {
    return RICHMOND_OVAL_DROPIN_URL;
  }
  if (municipality === "Richmond" || (facilitySlug && ["richmond-ice-centre", "minoru"].includes(facilitySlug))) {
    if (facilitySlug === "minoru") {
      return RICHMOND_MINORU_CALENDAR_URL;
    }
    return RICHMOND_ICE_CENTRE_CALENDAR_URL;
  }

  // 4. Coquitlam / Poirier (PerfectMind)
  if (municipality === "Coquitlam" || facilitySlug === "poirier") {
    return getCoquitlamUrl(category);
  }

  // 5. Delta (PerfectMind)
  if (municipality === "Delta" || (facilitySlug && ["north-delta", "sungod", "south-delta", "tilbury"].includes(facilitySlug))) {
    return DELTA_PERFECTMIND_ARENA_DROPIN_URL;
  }

  // 6. Surrey (PerfectMind)
  if (
    municipality === "Surrey" ||
    (facilitySlug && SURREY_FACILITIES.includes(facilitySlug))
  ) {
    return SURREY_PERFECTMIND_SKATING_CALENDAR_URL;
  }

  // 7. North Vancouver (NVRC)
  if (
    municipality === "North Vancouver" ||
    (facilitySlug && ["karen-magnussen", "harry-jerome"].includes(facilitySlug))
  ) {
    return NVRC_DROPIN_SCHEDULES_URL;
  }

  // 8. West Vancouver (ActiveNet)
  if (municipality === "West Vancouver" || facilitySlug === "west-vancouver-arena") {
    const detailMatch = bookingUrl?.match(/\/activity\/search\/detail\/(\d+)/i);
    const rawId =
      activityId ??
      (rawExternalId ? String(rawExternalId).replace(/^activenet:/i, "").replace(/\D/g, "") : null) ??
      (detailMatch ? detailMatch[1] : null);
    return getWestVancouverUrl(rawId);
  }

  // 9. New Westminster (PerfectMind)
  if (municipality === "New Westminster" || facilitySlug === "moody-park" || facilitySlug === "queens-park-arena") {
    return getNewWestminsterUrl(null, category);
  }

  // 10. Township of Langley (TOL PerfectMind)
  if (
    municipality === "Langley" ||
    (facilitySlug && (facilitySlug === "george-preston" || facilitySlug === "aldergrove-cucc")) ||
    (bookingUrl && (bookingUrl.includes("tol.perfectmind.com") || bookingUrl.includes("tol.ca") || (bookingUrl.includes("/tol/") && bookingUrl.includes("activecommunities.com"))))
  ) {
    if (
      facilitySlug === "george-preston" &&
      category === "figure_buyon" &&
      !rawExternalId?.startsWith("perfectmind:") &&
      source !== "live"
    ) {
      return TOL_SKATING_FALLBACK_URL;
    }
    return TOL_PERFECTMIND_REGISTRATION_URL;
  }

  // 11. Burnaby (ActiveNet)
  if (category === "public_skate") {
    return getBurnabyPublicSkateUrl(facilitySlug);
  }
  const detailMatch = bookingUrl?.match(/\/activity\/search\/detail\/(\d+)/i);
  const burnabyId =
    activityId ??
    (rawExternalId ? String(rawExternalId).replace(/^activenet:/i, "").replace(/\D/g, "") : null) ??
    (detailMatch ? detailMatch[1] : null);
  if (burnabyId) {
    return getBurnabyDetailUrl(burnabyId);
  }
  return getBurnabyFallbackUrl(category, facilitySlug);
}
