/**
 * Shared domain constants used by the web app, seed script and ingestion engine.
 * Keep this file free of Node/Prisma imports so it can be bundled client-side.
 */

export const CATEGORIES = [
  "figure_buyon",
  "hockey_dropin",
  "stick_and_puck",
  "public_skate",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  figure_buyon: "Figure Skating Buy-ons",
  hockey_dropin: "Hockey Drop-in",
  stick_and_puck: "Stick & Puck",
  public_skate: "Public Skate",
};

export const CATEGORY_SHORT: Record<Category, string> = {
  figure_buyon: "Figure Buy-on",
  hockey_dropin: "Drop-in Hockey",
  stick_and_puck: "Stick & Puck",
  public_skate: "Public Skate",
};

export const MUNICIPALITIES = [
  "All Metro Van",
  "Burnaby",
  "Vancouver",
  "North Shore",
  "Richmond",
  "Tri-Cities",
  "Surrey",
  "Delta",
  "Langley",
  "New West",
] as const;

export type Municipality = (typeof MUNICIPALITIES)[number];

export function matchesMunicipalityFilter(
  itemMunicipality: string | null | undefined,
  filter: Municipality,
): boolean {
  if (filter === "All Metro Van") return true;
  if (!itemMunicipality) return false;
  if (filter === "North Shore") {
    return itemMunicipality === "North Vancouver" || itemMunicipality === "West Vancouver";
  }
  if (filter === "New West") {
    return itemMunicipality === "New Westminster" || itemMunicipality === "New West";
  }
  if (filter === "Tri-Cities" || (filter as string) === "Coquitlam") {
    return (
      itemMunicipality === "Coquitlam" ||
      itemMunicipality === "Port Coquitlam" ||
      itemMunicipality === "Port Moody" ||
      itemMunicipality === "Maple Ridge"
    );
  }
  if (filter === "Langley") {
    return (
      itemMunicipality === "Langley" ||
      itemMunicipality === "Township of Langley" ||
      itemMunicipality === "Langley Township" ||
      itemMunicipality === "City of Langley"
    );
  }
  return itemMunicipality === filter;
}

export function municipalityToTab(municipality: string): Municipality {
  if (municipality === "North Vancouver" || municipality === "West Vancouver") return "North Shore";
  if (municipality === "New Westminster") return "New West";
  if (
    municipality === "Coquitlam" ||
    municipality === "Port Coquitlam" ||
    municipality === "Port Moody" ||
    municipality === "Maple Ridge"
  ) {
    return "Tri-Cities";
  }
  if (
    municipality === "Langley" ||
    municipality === "Township of Langley" ||
    municipality === "Langley Township" ||
    municipality === "City of Langley"
  ) {
    return "Langley";
  }
  return municipality as Municipality;
}

export type Region = "metro-vancouver" | "ottawa";

export type BookingPlatform = "activenet" | "canlan" | "perfectmind" | "daysmart" | "mindbody" | "outdoor" | "frontdesk";

export interface FacilitySeed {
  slug: string;
  name: string;
  shortName: string;
  municipality: string;
  region?: Region;
  timezone?: string;
  address: string;
  lat: number;
  lng: number;
  bookingPlatform: BookingPlatform;
  sheets?: number;
  isOutdoor?: boolean;
  /** Exact `site` or location string returned by ActiveNet (activenet only). */
  activenetSite?: string;
  /** DaySmart facility id (canlan only). */
  daysmartFacilityId?: number;
  /** Official municipal schedule page URL (e.g. ottawa.ca). */
  scheduleUrl?: string;
}

export const FACILITIES: FacilitySeed[] = [
  // ── Burnaby ─────────────────────────────────────────────────────────────
  {
    slug: "rosemary-brown",
    name: "Rosemary Brown Recreation Centre",
    shortName: "Rosemary Brown",
    municipality: "Burnaby",
    address: "7789 18th St, Burnaby, BC V3N 5E5",
    lat: 49.2186,
    lng: -122.9452,
    bookingPlatform: "activenet",
    activenetSite: "Rosemary Brown Recreation Centre (RBR)",
  },
  {
    slug: "kensington",
    name: "Kensington Complex",
    shortName: "Kensington",
    municipality: "Burnaby",
    address: "6159 Curtis St, Burnaby, BC V5B 4X7",
    lat: 49.279,
    lng: -122.971,
    bookingPlatform: "activenet",
    activenetSite: "Kensington Complex (KEN)",
  },
  {
    slug: "bill-copeland",
    name: "Bill Copeland Sports Centre",
    shortName: "Bill Copeland",
    municipality: "Burnaby",
    address: "3676 Kensington Ave, Burnaby, BC V5B 4Z6",
    lat: 49.2487,
    lng: -122.9757,
    bookingPlatform: "activenet",
    activenetSite: "Bill Copeland Sports Centre (BCS)",
  },
  {
    slug: "scotia-barn",
    name: "Scotia Barn (Canlan Sports Burnaby)",
    shortName: "Scotia Barn",
    municipality: "Burnaby",
    address: "6501 Sprott St, Burnaby, BC V5B 3B8",
    lat: 49.2575,
    lng: -122.969,
    bookingPlatform: "canlan",
    daysmartFacilityId: 1,
  },

  // ── Vancouver (ActiveNet) ────────────────────────────────────────────────
  {
    slug: "britannia",
    name: "Britannia Community Centre Rink",
    shortName: "Britannia",
    municipality: "Vancouver",
    address: "1661 Napier St, Vancouver, BC V5L 4X4",
    lat: 49.2755,
    lng: -123.0714,
    bookingPlatform: "activenet",
    activenetSite: "*Britannia Rink",
  },
  {
    slug: "hillcrest",
    name: "Hillcrest Rink",
    shortName: "Hillcrest",
    municipality: "Vancouver",
    address: "4575 Clancy Loranger Way, Vancouver, BC V5Y 2M4",
    lat: 49.2443,
    lng: -123.1095,
    bookingPlatform: "activenet",
    activenetSite: "*Hillcrest Rink",
  },
  {
    slug: "kitsilano",
    name: "Kitsilano Community Centre Rink",
    shortName: "Kitsilano",
    municipality: "Vancouver",
    address: "2690 Larch St, Vancouver, BC V6K 4K9",
    lat: 49.2618,
    lng: -123.1611,
    bookingPlatform: "activenet",
    activenetSite: "*Kitsilano Rink",
  },
  {
    slug: "trout-lake",
    name: "Trout Lake Rink",
    shortName: "Trout Lake",
    municipality: "Vancouver",
    address: "3360 Victoria Dr, Vancouver, BC V5N 4M4",
    lat: 49.2547,
    lng: -123.0645,
    bookingPlatform: "activenet",
    activenetSite: "*Trout Lake Rink",
  },
  {
    slug: "sunset",
    name: "Sunset Community Centre Rink",
    shortName: "Sunset",
    municipality: "Vancouver",
    address: "390 E 51st Ave, Vancouver, BC V5X 1C9",
    lat: 49.2246,
    lng: -123.0975,
    bookingPlatform: "activenet",
    activenetSite: "*Sunset Rink",
  },
  {
    slug: "killarney",
    name: "Killarney Rink",
    shortName: "Killarney",
    municipality: "Vancouver",
    address: "6260 Killarney St, Vancouver, BC V5S 2W9",
    lat: 49.2253,
    lng: -123.0401,
    bookingPlatform: "activenet",
    activenetSite: "*Killarney Rink",
  },

  // ── Coquitlam (PerfectMind) ─────────────────────────────────────────────
  {
    slug: "poirier",
    name: "Poirier Sport & Leisure Complex",
    shortName: "Poirier",
    municipality: "Coquitlam",
    address: "633 Poirier St, Coquitlam, BC V3J 6A9",
    lat: 49.2608,
    lng: -122.829,
    bookingPlatform: "perfectmind",
  },

  // ── Richmond (PerfectMind) ──────────────────────────────────────────────
  {
    slug: "richmond-ice-centre",
    name: "Richmond Ice Centre",
    shortName: "Richmond Ice",
    municipality: "Richmond",
    address: "14140 Triangle Rd, Richmond, BC V6W 1B1",
    lat: 49.1362,
    lng: -123.0786,
    bookingPlatform: "perfectmind",
  },
  {
    slug: "minoru",
    name: "Minoru Arenas",
    shortName: "Minoru",
    municipality: "Richmond",
    address: "7551 Minoru Gate, Richmond, BC V6Y 1R8",
    lat: 49.1633,
    lng: -123.1417,
    bookingPlatform: "perfectmind",
  },
  {
    slug: "richmond-oval",
    name: "Richmond Olympic Oval",
    shortName: "Richmond Oval",
    municipality: "Richmond",
    address: "6111 River Rd, Richmond, BC V7C 0A2",
    lat: 49.1748,
    lng: -123.1516,
    bookingPlatform: "mindbody",
    sheets: 2,
  },

  // ── Delta (PerfectMind) ─────────────────────────────────────────────────
  {
    slug: "north-delta",
    name: "North Delta Recreation Centre",
    shortName: "North Delta",
    municipality: "Delta",
    address: "11415 84 Ave, Delta, BC V4C 2L9",
    lat: 49.1554,
    lng: -122.9067,
    bookingPlatform: "perfectmind",
  },
  {
    slug: "sungod",
    name: "Sungod Recreation Centre",
    shortName: "Sungod",
    municipality: "Delta",
    address: "7815 112 St, Delta, BC V4C 4V9",
    lat: 49.1447,
    lng: -122.9103,
    bookingPlatform: "perfectmind",
  },
  {
    slug: "south-delta",
    name: "South Delta Recreation Centre",
    shortName: "South Delta",
    municipality: "Delta",
    address: "1720 56 St, Delta, BC V4L 2B1",
    lat: 49.0347,
    lng: -123.0717,
    bookingPlatform: "perfectmind",
  },
  {
    slug: "tilbury",
    name: "Tilbury Ice",
    shortName: "Tilbury",
    municipality: "Delta",
    address: "7187 Vantage Way, Delta, BC V4G 1K7",
    lat: 49.1332,
    lng: -123.0116,
    bookingPlatform: "perfectmind",
  },

  // ── Surrey (PerfectMind) ────────────────────────────────────────────────
  {
    slug: "north-surrey",
    name: "North Surrey Sport & Ice Complex",
    shortName: "North Surrey",
    municipality: "Surrey",
    address: "10950 126A St, Surrey, BC V3V 0E5",
    lat: 49.2016,
    lng: -122.8719,
    bookingPlatform: "perfectmind",
    sheets: 3,
  },
  {
    slug: "surrey-sport-leisure",
    name: "Surrey Sport & Leisure Complex",
    shortName: "Surrey Sport & Leisure",
    municipality: "Surrey",
    address: "16555 Fraser Hwy #100, Surrey, BC V4N 0E9",
    lat: 49.1601,
    lng: -122.7645,
    bookingPlatform: "perfectmind",
    sheets: 3,
  },
  {
    slug: "cloverdale-ice",
    name: "Cloverdale Sport & Ice Complex",
    shortName: "Cloverdale Ice",
    municipality: "Surrey",
    address: "6336 177B St, Surrey, BC V3S 4J1",
    lat: 49.1177,
    lng: -122.7302,
    bookingPlatform: "perfectmind",
    sheets: 2,
  },
  {
    slug: "south-surrey",
    name: "South Surrey Arena",
    shortName: "South Surrey",
    municipality: "Surrey",
    address: "2199 148 St, Surrey, BC V4A 9P5",
    lat: 49.0416,
    lng: -122.8122,
    bookingPlatform: "perfectmind",
    sheets: 1,
  },
  {
    slug: "newton-arena",
    name: "Newton Arena",
    shortName: "Newton",
    municipality: "Surrey",
    address: "7120 136B St, Surrey, BC V3W 5X2",
    lat: 49.1321,
    lng: -122.8447,
    bookingPlatform: "perfectmind",
    sheets: 1,
  },

  // ── North Vancouver (PerfectMind) ───────────────────────────────────────
  {
    slug: "karen-magnussen",
    name: "Karen Magnussen Community Recreation Centre",
    shortName: "Karen Magnussen",
    municipality: "North Vancouver",
    address: "2300 Kirkstone Rd, North Vancouver, BC V7J 3K7",
    lat: 49.3308,
    lng: -123.0336,
    bookingPlatform: "perfectmind",
    sheets: 1,
  },
  {
    slug: "harry-jerome",
    name: "Harry Jerome Community Recreation Centre",
    shortName: "Harry Jerome",
    municipality: "North Vancouver",
    address: "123 E 23rd St, North Vancouver, BC V7L 3E2",
    lat: 49.3303,
    lng: -123.0674,
    bookingPlatform: "perfectmind",
    sheets: 1,
  },

  // ── West Vancouver (ActiveNet) ──────────────────────────────────────────
  {
    slug: "west-vancouver-arena",
    name: "West Vancouver Ice Arena",
    shortName: "West Vancouver",
    municipality: "West Vancouver",
    address: "786 22nd St, West Vancouver, BC V7V 4B9",
    lat: 49.3364,
    lng: -123.1706,
    bookingPlatform: "activenet",
    sheets: 1,
    activenetSite: "Ice Arena",
  },

  // ── New Westminster (PerfectMind) ───────────────────────────────────────
  {
    slug: "moody-park",
    name: "Moody Park Arena",
    shortName: "Moody Park",
    municipality: "New Westminster",
    address: "708 8th Ave, New Westminster, BC V3M 2R3",
    lat: 49.2132,
    lng: -122.9317,
    bookingPlatform: "perfectmind",
    sheets: 1,
  },
  {
    slug: "queens-park-arena",
    name: "Queen's Park Arena",
    shortName: "Queen's Park",
    municipality: "New Westminster",
    address: "51 Third Ave, New Westminster, BC V3L 1L7",
    lat: 49.2149,
    lng: -122.9058,
    bookingPlatform: "perfectmind",
    sheets: 1,
  },

  // ── Langley (Township of Langley / PerfectMind) ─────────────────────────
  {
    slug: "george-preston",
    name: "George Preston Recreation Centre",
    shortName: "George Preston",
    municipality: "Langley",
    address: "20699 42 Ave, Langley, BC V3A 5A9",
    lat: 49.0789,
    lng: -122.6517,
    bookingPlatform: "perfectmind",
    sheets: 1,
  },
  {
    slug: "aldergrove-cucc",
    name: "Aldergrove Credit Union Community Centre",
    shortName: "Aldergrove CUCC",
    municipality: "Langley",
    address: "27032 Fraser Hwy, Aldergrove, BC V4W 3P6",
    lat: 49.0579,
    lng: -122.4749,
    bookingPlatform: "perfectmind",
    sheets: 1,
  },

  // ── Planet Ice (DaySmart) ────────────────────────────────────────────────
  {
    slug: "planet-ice-coquitlam",
    name: "Planet Ice Coquitlam",
    shortName: "Planet Ice Coquitlam",
    municipality: "Coquitlam",
    address: "2300 Rocket Way, Coquitlam, BC V3K 6Z2",
    lat: 49.2304,
    lng: -122.8281,
    bookingPlatform: "daysmart",
    sheets: 4,
    daysmartFacilityId: 3,
  },
  {
    slug: "planet-ice-delta",
    name: "Planet Ice Delta",
    shortName: "Planet Ice Delta",
    municipality: "Delta",
    address: "10388 Nordel Ct, Delta, BC V4G 1J7",
    lat: 49.1491,
    lng: -122.938,
    bookingPlatform: "daysmart",
    sheets: 4,
    daysmartFacilityId: 5,
  },
  {
    slug: "planet-ice-maple-ridge",
    name: "Planet Ice Maple Ridge",
    shortName: "Planet Ice Maple Ridge",
    municipality: "Maple Ridge",
    address: "23588 Jim Robson Way, Maple Ridge, BC V2W 1B8",
    lat: 49.1938,
    lng: -122.5659,
    bookingPlatform: "daysmart",
    sheets: 2,
    daysmartFacilityId: 4,
  },

  // ── Seasonal Outdoor Rinks ──────────────────────────────────────────────
  {
    slug: "robson-square",
    name: "Robson Square Ice Rink",
    shortName: "Robson Square",
    municipality: "Vancouver",
    address: "800 Robson St, Vancouver, BC V6Z 3B7",
    lat: 49.2827,
    lng: -123.1207,
    bookingPlatform: "outdoor",
    sheets: 1,
    isOutdoor: true,
  },
  {
    slug: "shipyards-skate-plaza",
    name: "The Shipyards Skate Plaza",
    shortName: "Shipyards Skate Plaza",
    municipality: "North Vancouver",
    address: "125 Victory Ship Way, North Vancouver, BC V7L 0G1",
    lat: 49.3106,
    lng: -123.0815,
    bookingPlatform: "outdoor",
    sheets: 1,
    isOutdoor: true,
  },

  // ── Central Ottawa (Pilot) ──────────────────────────────────────────────
  {
    slug: "jim-durrell",
    name: "Jim Durrell Recreation Centre",
    shortName: "Jim Durrell",
    municipality: "Ottawa",
    region: "ottawa",
    timezone: "America/Toronto",
    address: "1265 Walkley Rd, Ottawa, ON K1V 6P9",
    lat: 45.3742,
    lng: -75.6681,
    bookingPlatform: "frontdesk",
    sheets: 2,
    scheduleUrl: "https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/jim-durrell-recreation-centre",
  },
  {
    slug: "canterbury-rec",
    name: "Canterbury Recreation Complex",
    shortName: "Canterbury Rec",
    municipality: "Ottawa",
    region: "ottawa",
    timezone: "America/Toronto",
    address: "2185 Arch St, Ottawa, ON K1G 2H5",
    lat: 45.3941,
    lng: -75.6476,
    bookingPlatform: "frontdesk",
    sheets: 1,
    scheduleUrl: "https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/canterbury-recreation-complex",
  },
  {
    slug: "brewer-arena",
    name: "Brewer Pool and Arena",
    shortName: "Brewer Arena",
    municipality: "Ottawa",
    region: "ottawa",
    timezone: "America/Toronto",
    address: "151 Brewer Way, Ottawa, ON K1S 5T1",
    lat: 45.3887,
    lng: -75.6895,
    bookingPlatform: "frontdesk",
    sheets: 1,
    scheduleUrl: "https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/brewer-pool-and-arena",
  },
  {
    slug: "ja-dulude",
    name: "J.A. Dulude Arena",
    shortName: "J.A. Dulude",
    municipality: "Ottawa",
    region: "ottawa",
    timezone: "America/Toronto",
    address: "941 Clyde Ave, Ottawa, ON K1Z 5A6",
    lat: 45.3806,
    lng: -75.7366,
    bookingPlatform: "frontdesk",
    sheets: 1,
    scheduleUrl: "https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/ja-dulude-arena",
  },
  {
    slug: "nepean-sportsplex",
    name: "Nepean Sportsplex",
    shortName: "Nepean Sportsplex",
    municipality: "Ottawa",
    region: "ottawa",
    timezone: "America/Toronto",
    address: "1701 Woodroffe Ave, Ottawa, ON K2G 1W2",
    lat: 45.3358,
    lng: -75.7582,
    bookingPlatform: "frontdesk",
    sheets: 3,
    scheduleUrl: "https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/nepean-sportsplex",
  },
];

export const FACILITY_SHORT_NAME: Record<string, string> = Object.fromEntries(
  FACILITIES.map((f) => [f.slug, f.shortName]),
);

export const TIMEZONE = "America/Vancouver";
export const OTTAWA_TIMEZONE = "America/Toronto";

export const METRO_VANCOUVER_FACILITIES = FACILITIES.filter(
  (f) => (f.region ?? "metro-vancouver") === "metro-vancouver",
);

export const OTTAWA_FACILITIES = FACILITIES.filter((f) => f.region === "ottawa");

export const OTTAWA_FACILITY_SLUGS = new Set(OTTAWA_FACILITIES.map((f) => f.slug));

export function getFacilityRegion(slug?: string | null): Region {
  if (slug && OTTAWA_FACILITY_SLUGS.has(slug)) return "ottawa";
  return "metro-vancouver";
}

export function getFacilityTimezone(slug?: string | null): string {
  if (slug && OTTAWA_FACILITY_SLUGS.has(slug)) return OTTAWA_TIMEZONE;
  return TIMEZONE;
}

/**
 * Detect when a session is sourced from an offline schedule or club partner
 */
export function isSpecialSession(session: {
  source?: string | null;
  facilitySlug: string;
  category: string;
  bookingUrl?: string | null;
  externalId?: string | null;
  external_id?: string | null;
}): boolean {
  const extId = session.externalId ?? session.external_id;
  const isFromTolPerfectMind =
    Boolean(extId?.startsWith("perfectmind:")) ||
    (session.source === "live" && Boolean(session.bookingUrl?.includes("tol.perfectmind.com")));

  return (
    session.source === "special_schedule" ||
    session.source === "schedule_footer" ||
    (session.facilitySlug === "poirier" && session.category === "figure_buyon") ||
    (session.facilitySlug === "george-preston" &&
      session.category === "figure_buyon" &&
      !isFromTolPerfectMind)
  );
}

// ── 27th Annual Winter Ice Palace (Cloverdale Arena, Dec 12, 2026 – Jan 3, 2027) ──

export const WINTER_ICE_PALACE_TAG = "Winter Ice Palace";
export const WINTER_ICE_PALACE_START = "2026-12-12";
export const WINTER_ICE_PALACE_END = "2027-01-03";
export const WINTER_ICE_PALACE_CLOSED_DATES = new Set([
  "2026-12-13",
  "2026-12-14",
  "2026-12-15",
  "2026-12-25",
]);

export const WINTER_ICE_PALACE_THEMES = [
  "🎅 Santa Skate",
  "🧝 Elf Hunt Theme Skate",
  "🧥 Ugly Sweater Skate",
  "🏒 Junior Hockey Fan Skate",
  "🎆 New Year's Eve Skate",
  "✨ Disney Theme Skate",
] as const;

export function getVancouverYmd(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function getVancouverHm(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const hour = parts.find((p) => p.type === "hour")?.value ?? "";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "";
  return `${hour}:${minute}`;
}

export function isWinterIcePalaceDate(date: Date | string): boolean {
  const ymd = getVancouverYmd(date);
  if (!ymd) return false;
  return (
    ymd >= WINTER_ICE_PALACE_START &&
    ymd <= WINTER_ICE_PALACE_END &&
    !WINTER_ICE_PALACE_CLOSED_DATES.has(ymd)
  );
}

export function isWinterIcePalaceSession(session: {
  facilitySlug: string;
  startTime: Date | string;
  category?: string;
  rawTitle?: string | null;
  requirements?: string[] | null;
  isWinterIcePalace?: boolean;
}): boolean {
  if (session.isWinterIcePalace) return true;
  if (session.facilitySlug !== "cloverdale-ice") return false;
  if (session.requirements?.includes(WINTER_ICE_PALACE_TAG)) return true;
  if (!isWinterIcePalaceDate(session.startTime)) return false;

  const title = session.rawTitle ?? "";
  return (
    session.category === "public_skate" ||
    /winter\s*ice\s*palace|public\s*skat|theme\s*skat|santa\s*skat|elf\s*hunt|ugly\s*sweater|junior\s*hockey|new\s*year|disney/i.test(
      title,
    )
  );
}

export function getWinterIcePalaceTheme(session: {
  facilitySlug: string;
  startTime: Date | string;
  category?: string;
  rawTitle?: string | null;
  requirements?: string[] | null;
  isWinterIcePalace?: boolean;
}): string | null {
  if (!isWinterIcePalaceSession(session)) return null;

  const reqMatch = session.requirements?.find((r) =>
    (WINTER_ICE_PALACE_THEMES as readonly string[]).includes(r),
  );
  if (reqMatch) return reqMatch;

  const title = session.rawTitle ?? "";
  if (/santa\s*skat/i.test(title)) return "🎅 Santa Skate";
  if (/elf\s*hunt/i.test(title)) return "🧝 Elf Hunt Theme Skate";
  if (/ugly\s*sweater/i.test(title)) return "🧥 Ugly Sweater Skate";
  if (/junior\s*hockey/i.test(title)) return "🏒 Junior Hockey Fan Skate";
  if (/new\s*year/i.test(title)) return "🎆 New Year's Eve Skate";
  if (/disney/i.test(title)) return "✨ Disney Theme Skate";

  const ymd = getVancouverYmd(session.startTime);
  const hm = getVancouverHm(session.startTime);

  if (ymd === "2026-12-19" && (hm === "13:30" || hm === "15:30" || hm === "17:30")) {
    return "🎅 Santa Skate";
  }
  if (ymd === "2026-12-21") return "🧝 Elf Hunt Theme Skate";
  if (ymd === "2026-12-24") return "🧥 Ugly Sweater Skate";
  if (ymd === "2026-12-28") return "🏒 Junior Hockey Fan Skate";
  if (ymd === "2026-12-31" && hm === "15:30") return "🎆 New Year's Eve Skate";
  if (ymd === "2027-01-02") return "✨ Disney Theme Skate";

  return null;
}
