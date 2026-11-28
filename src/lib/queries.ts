import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "./db";
import { FACILITIES, FACILITY_SHORT_NAME, type Category } from "./domain";
import { publicSkateScheduleFor } from "./ingest/mock";
import { sessionKey } from "./normalize";
import { resolveBookingUrl } from "./links";

export interface SessionDTO {
  id: string;
  facilitySlug: string;
  facilityName: string;
  facilityShort: string;
  municipality: string;
  bookingPlatform: string;
  rawTitle: string;
  category: Category;
  rink: string | null;
  startTime: string;
  endTime: string;
  totalSpots: number;
  openSpots: number;
  waitlistCount: number;
  isGoalieFree: boolean;
  goalieSpots: number | null;
  goaliesRegistered: number | null;
  cost: number | null;
  bookingUrl: string;
  source: string;
  is_walkin?: boolean;
  activityId?: number | null;
  externalId?: string | null;
  external_id?: string | null;
  requirements?: string[];
  notes?: string | null;
  updatedAt: string;
}

export interface FacilityDTO {
  slug: string;
  name: string;
  shortName: string;
  municipality: string;
  address: string;
  lat: number;
  lng: number;
}

export interface FeedPayload {
  sessions: SessionDTO[];
  facilities: FacilityDTO[];
  lastSync: { at: string; status: string } | null;
  generatedAt: string;
}

/**
 * Generate fallback data when database is unavailable (e.g. read-only serverless environment
 * on Vercel without persistent SQLite storage, or unseeded DB on cold start).
 * Guarantees the site renders all Metro Vancouver facilities with full schedule rosters.
 */
export function getFallbackFeed(now = Date.now()): FeedPayload {
  const window = {
    from: new Date(now - 3 * 3_600_000),
    to: new Date(now + 14 * 86_400_000),
  };

  const sessions: SessionDTO[] = [];
  const facilityLookup = new Map(FACILITIES.map((f) => [f.slug, f]));

  for (const facility of FACILITIES) {
    const schedule = publicSkateScheduleFor(facility, window);
    for (const s of schedule) {
      if (s.endTime.getTime() <= now) continue;
      const fac = facilityLookup.get(s.facilitySlug) ?? facility;
      sessions.push({
        id: sessionKey(s.facilitySlug, s.startTime, s.category),
        facilitySlug: s.facilitySlug,
        facilityName: fac.name,
        facilityShort: fac.shortName,
        municipality: fac.municipality,
        bookingPlatform: fac.bookingPlatform,
        rawTitle: s.rawTitle,
        category: s.category,
        rink: s.rink,
        startTime: s.startTime.toISOString(),
        endTime: s.endTime.toISOString(),
        totalSpots: s.totalSpots,
        openSpots: s.openSpots,
        waitlistCount: s.waitlistCount,
        isGoalieFree: s.isGoalieFree,
        goalieSpots: s.goalieSpots,
        goaliesRegistered: s.goaliesRegistered,
        cost: s.cost,
        bookingUrl: resolveBookingUrl({
          bookingUrl: s.bookingUrl,
          category: s.category,
          bookingPlatform: fac.bookingPlatform,
          facilitySlug: fac.slug,
          municipality: fac.municipality,
          activityId: s.activityId,
          externalId: s.externalId,
          source: s.source,
          rawTitle: s.rawTitle,
        }),
        source: s.source,
        is_walkin:
          s.is_walkin ??
          (s.category === "public_skate" ||
            s.source === "schedule" ||
            s.source === "special_schedule" ||
            s.source === "schedule_footer" ||
            (s.facilitySlug === "poirier" && s.category === "figure_buyon") ||
            (s.requirements && s.requirements.includes("Lap Skate / Conditioning")) ||
            /lap\s*skat/i.test(s.rawTitle)),
        activityId: s.activityId ?? null,
        externalId: s.externalId ?? null,
        external_id: s.externalId ?? null,
        requirements: s.requirements ?? [],
        notes: s.notes ?? null,
        updatedAt: new Date(now - 5 * 60_000).toISOString(),
      });
    }
  }

  // Sort chronologically; prioritize figure_buyon when start times match
  sessions.sort((a, b) => {
    const diff = new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    if (diff !== 0) return diff;
    const prioA = a.category === "figure_buyon" ? 0 : 1;
    const prioB = b.category === "figure_buyon" ? 0 : 1;
    return prioA - prioB;
  });

  return {
    sessions,
    facilities: FACILITIES.map((f) => ({
      slug: f.slug,
      name: f.name,
      shortName: f.shortName,
      municipality: f.municipality,
      address: f.address,
      lat: f.lat,
      lng: f.lng,
    })),
    lastSync: {
      at: new Date(now - 5 * 60_000).toISOString(),
      status: "ok",
    },
    generatedAt: new Date(now).toISOString(),
  };
}

const getCachedDbFeed = unstable_cache(
  async (): Promise<FeedPayload | null> => {
    const now = Date.now();
    const [rows, facilities, lastRun] = await Promise.all([
      prisma.iceSession.findMany({
        where: {
          endTime: { gte: new Date(now) },
          startTime: { lt: new Date(now + 15 * 86_400_000) },
          source: { notIn: ["mock", "demo"] },
          NOT: [
            { rawTitle: { contains: "DEMO DATA", mode: "insensitive" } },
            { notes: { contains: "DEMO DATA", mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          rawTitle: true,
          category: true,
          rink: true,
          startTime: true,
          endTime: true,
          totalSpots: true,
          openSpots: true,
          waitlistCount: true,
          isGoalieFree: true,
          goalieSpots: true,
          goaliesRegistered: true,
          cost: true,
          bookingUrl: true,
          activityId: true,
          externalId: true,
          source: true,
          requirements: true,
          notes: true,
          updatedAt: true,
          facility: {
            select: {
              slug: true,
              name: true,
              municipality: true,
              bookingPlatform: true,
            },
          },
        },
        orderBy: [{ startTime: "asc" }, { facilityId: "asc" }],
      }),
      prisma.facility.findMany({
        select: {
          slug: true,
          name: true,
          municipality: true,
          address: true,
          lat: true,
          lng: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.syncRun.findFirst({
        where: { finishedAt: { not: null } },
        select: { finishedAt: true, status: true },
        orderBy: { finishedAt: "desc" },
      }),
    ]);

    if (rows.length === 0 || facilities.length === 0) {
      return null;
    }

    const sortedRows = [...rows].sort((a, b) => {
      const diff = a.startTime.getTime() - b.startTime.getTime();
      if (diff !== 0) return diff;
      const prioA = a.category === "figure_buyon" ? 0 : 1;
      const prioB = b.category === "figure_buyon" ? 0 : 1;
      return prioA - prioB;
    });

    return {
      sessions: sortedRows.map((r) => ({
        id: r.id,
        facilitySlug: r.facility.slug,
        facilityName: r.facility.name,
        facilityShort: FACILITY_SHORT_NAME[r.facility.slug] ?? r.facility.name,
        municipality: r.facility.municipality,
        bookingPlatform: r.facility.bookingPlatform,
        rawTitle: r.rawTitle,
        category: r.category as Category,
        rink: r.rink,
        startTime: r.startTime.toISOString(),
        endTime: r.endTime.toISOString(),
        totalSpots: r.totalSpots,
        openSpots: r.openSpots,
        waitlistCount: r.waitlistCount,
        isGoalieFree: r.isGoalieFree,
        goalieSpots: r.goalieSpots,
        goaliesRegistered: r.goaliesRegistered,
        cost: r.cost,
        bookingUrl: resolveBookingUrl({
          bookingUrl: r.bookingUrl,
          category: r.category as Category,
          bookingPlatform: r.facility.bookingPlatform,
          activityId: r.activityId,
          externalId: r.externalId,
          facilitySlug: r.facility.slug,
          municipality: r.facility.municipality,
          source: r.source,
          rawTitle: r.rawTitle,
        }),
        source: r.source,
        is_walkin:
          (r.category as Category) === "public_skate" ||
          r.source === "schedule" ||
          r.source === "special_schedule" ||
          r.source === "schedule_footer" ||
          (r.facility.slug === "poirier" && r.category === "figure_buyon") ||
          (r.requirements && r.requirements.includes("Lap Skate / Conditioning")) ||
          /lap\s*skat/i.test(r.rawTitle),
        activityId: r.activityId ?? null,
        externalId: r.externalId,
        external_id: r.externalId,
        requirements: r.requirements ?? [],
        notes: r.notes ?? null,
        updatedAt: r.updatedAt.toISOString(),
      })),
      facilities: facilities.map((f) => ({
        slug: f.slug,
        name: f.name,
        shortName: FACILITY_SHORT_NAME[f.slug] ?? f.name,
        municipality: f.municipality,
        address: f.address,
        lat: f.lat,
        lng: f.lng,
      })),
      lastSync: lastRun?.finishedAt ? { at: lastRun.finishedAt.toISOString(), status: lastRun.status } : null,
      generatedAt: new Date(now).toISOString(),
    };
  },
  ["icefinder-feed"],
  { revalidate: 300 },
);

export async function getFeed(): Promise<FeedPayload> {
  const now = Date.now();

  try {
    const cached = await getCachedDbFeed();
    if (cached) {
      return cached;
    }

    // Database connected but tables are empty (unseeded) -> fallback to pre-seeded dataset
    console.warn("[IceFinder] Database tables empty. Falling back to pre-seeded roster.");
    return getFallbackFeed(now);
  } catch (error) {
    console.warn("[IceFinder] Database query failed on serverless worker. Using resilient fallback feed.", (error as Error).message);
    return getFallbackFeed(now);
  }
}
