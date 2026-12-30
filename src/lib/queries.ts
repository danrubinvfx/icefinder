import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "./db";
import {
  FACILITY_SHORT_NAME,
  METRO_VANCOUVER_FACILITIES,
  OTTAWA_FACILITIES,
  type Category,
  type Region,
} from "./domain";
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

export type ProviderKey = "activenet" | "perfectmind" | "daysmart";

export interface ProviderSyncInfo {
  status: "ok" | "partial" | "failed";
  lastSuccessAt: string | null;
}

export interface FeedPayload {
  sessions: SessionDTO[];
  facilities: FacilityDTO[];
  lastSync: { at: string; status: string } | null;
  providerSync?: Partial<Record<ProviderKey, ProviderSyncInfo>>;
  generatedAt: string;
}

/**
 * Empty feed returned when database is unavailable or unseeded.
 * Never injects mock or demo fallback cards.
 */
export function getEmptyFeed(now = Date.now(), region: Region = "metro-vancouver"): FeedPayload {
  const regionFacilities = region === "ottawa" ? OTTAWA_FACILITIES : METRO_VANCOUVER_FACILITIES;
  return {
    sessions: [],
    facilities: regionFacilities.map((f) => ({
      slug: f.slug,
      name: f.name,
      shortName: f.shortName,
      municipality: f.municipality,
      address: f.address,
      lat: f.lat,
      lng: f.lng,
    })),
    lastSync: null,
    generatedAt: new Date(now).toISOString(),
  };
}

async function fetchDbFeedForRegion(region: Region): Promise<FeedPayload | null> {
  const now = Date.now();
  const regionSlugs = (region === "ottawa" ? OTTAWA_FACILITIES : METRO_VANCOUVER_FACILITIES).map((f) => f.slug);

  const [rows, facilities, lastRun] = await Promise.all([
    prisma.iceSession.findMany({
      where: {
        endTime: { gte: new Date(now) },
        startTime: { lt: new Date(now + 15 * 86_400_000) },
        source: { notIn: ["mock", "demo"] },
        facility: { slug: { in: regionSlugs } },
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
        take: 2500,
      }),
      prisma.facility.findMany({
        where: { slug: { in: regionSlugs } },
        select: {
          slug: true,
          name: true,
          municipality: true,
          address: true,
          lat: true,
          lng: true,
        },
        orderBy: { name: "asc" },
        take: 200,
      }),
      prisma.syncRun.findFirst({
        where: { finishedAt: { not: null } },
        select: { finishedAt: true, status: true, providerStatus: true },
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
      providerSync: (lastRun?.providerStatus as Partial<Record<ProviderKey, ProviderSyncInfo>> | null) ?? undefined,
      generatedAt: new Date(now).toISOString(),
    };
}

const getCachedMetroVancouverFeed = unstable_cache(
  () => fetchDbFeedForRegion("metro-vancouver"),
  ["icefinder-feed-metro-vancouver"],
  { revalidate: 300 },
);

const getCachedOttawaFeed = unstable_cache(
  () => fetchDbFeedForRegion("ottawa"),
  ["icefinder-feed-ottawa"],
  { revalidate: 300 },
);

export async function getFeed(region: Region = "metro-vancouver"): Promise<FeedPayload> {
  const now = Date.now();

  try {
    const cached =
      region === "ottawa" ? await getCachedOttawaFeed() : await getCachedMetroVancouverFeed();
    if (cached) {
      return cached;
    }

    console.warn(`[IceFinder] Database tables empty for ${region}. Returning empty feed (mock fallback disabled).`);
    return getEmptyFeed(now, region);
  } catch (error) {
    console.warn("[IceFinder] Database query failed on serverless worker. Returning empty feed.", (error as Error).message);
    return getEmptyFeed(now, region);
  }
}
