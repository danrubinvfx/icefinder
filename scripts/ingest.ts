#!/usr/bin/env -S npx tsx
/**
 * IceFinder ingestion CLI — Multi-municipality sweep across Metro Vancouver.
 *
 * Parallelizes sweeps across independent software networks:
 *  - Worker 1: ActiveNet (Burnaby, City of Vancouver, West Vancouver, New Westminster)
 *  - Worker 2: PerfectMind / Xplor (Richmond, Coquitlam, Delta, Surrey, NVRC, Langley)
 *  - Worker 3: DaySmart / Dash (Canlan Scotia Barn, Planet Ice)
 *
 *   npx tsx scripts/ingest.ts                 # live, with per-rink fallback (default)
 *   npx tsx scripts/ingest.ts --mock          # mock data only (offline demo)
 *   npx tsx scripts/ingest.ts --live          # live only; failing rinks are logged + skipped
 *   npx tsx scripts/ingest.ts --days 10       # look-ahead window (default 8)
 *   npx tsx scripts/ingest.ts --only scotia-barn,kensington
 *   npx tsx scripts/ingest.ts --watch 15      # long-running: re-sync every 15 minutes
 */
import { PrismaClient } from "@prisma/client";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { FACILITIES, METRO_VANCOUVER_FACILITIES, TIMEZONE, type Category } from "../src/lib/domain";
import {
  runIngestion,
  runActiveNetIngest,
  runPerfectMindIngest,
  runDaySmartIngest,
  runMindbodyIngest,
  POLITE_FACILITY_COOLDOWN_MS,
  type IngestOptions,
} from "../src/lib/ingest/engine";
import {
  resolveBookingUrl,
  COQUITLAM_PERFECTMIND_ARENA_DROPIN_CALENDAR_URL,
  COQUITLAM_PERFECTMIND_PUBLIC_SKATE_CALENDAR_URL,
  RICHMOND_ICE_CENTRE_CALENDAR_URL,
  RICHMOND_MINORU_CALENDAR_URL,
  RICHMOND_OVAL_DROPIN_URL,
  SURREY_PERFECTMIND_SKATING_CALENDAR_URL,
  NVRC_DROPIN_SCHEDULES_URL,
  getWestVancouverUrl,
  getNewWestminsterUrl,
  getLangleyUrl,
} from "../src/lib/links";
import { extractSessionRequirements, normalizeCategory, sanitizeSessionNotes, sessionKey } from "../src/lib/normalize";
import { FACILITY_CONTACTS } from "../src/lib/facilities";
import { generateOutdoorSessions, OUTDOOR_FACILITY_SLUGS } from "../src/lib/schedules/outdoor";
import { checkAndDispatchAlerts, type TransitionedSession } from "../src/lib/alerts/dispatcher";

export { runActiveNetIngest, runPerfectMindIngest, runDaySmartIngest, runMindbodyIngest };

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return undefined;
  const next = process.argv[i + 1];
  return next && !next.startsWith("--") ? next : "";
}

const opts: IngestOptions = {
  mode: arg("mock") !== undefined ? "mock" : arg("live") !== undefined ? "live" : "auto",
  days: Number(arg("days") || 21),
  only: arg("only")?.split(",").filter(Boolean),
};
const watch = arg("watch");
const intervalMin = watch !== undefined ? Number(watch || 15) : 0;

const prisma = new PrismaClient();

async function seedAllFacilities(prismaClient: PrismaClient) {
  for (const f of METRO_VANCOUVER_FACILITIES) {
    try {
      await prismaClient.facility.upsert({
        where: { slug: f.slug },
        update: {
          name: f.name,
          municipality: f.municipality,
          address: f.address,
          lat: f.lat,
          lng: f.lng,
          bookingPlatform: f.bookingPlatform,
          sheets: f.sheets ?? 1,
        },
        create: {
          slug: f.slug,
          name: f.name,
          municipality: f.municipality,
          address: f.address,
          lat: f.lat,
          lng: f.lng,
          bookingPlatform: f.bookingPlatform,
          sheets: f.sheets ?? 1,
        },
      });
    } catch (err) {
      console.error(`Failed to seed facility ${f.slug}:`, err);
    }
  }
  console.log(`Seeded ${METRO_VANCOUVER_FACILITIES.length} facilities across Metro Vancouver (POLITE_FACILITY_COOLDOWN_MS=${POLITE_FACILITY_COOLDOWN_MS}).`);
}

async function sanitizeAllDatabaseRows(prismaClient: PrismaClient) {
  const metroSlugs = METRO_VANCOUVER_FACILITIES.map((f) => f.slug);
  const sessions = await prismaClient.iceSession.findMany({
    where: {
      facility: { slug: { in: metroSlugs } },
    },
    select: {
      id: true,
      category: true,
      startTime: true,
      bookingUrl: true,
      activityId: true,
      externalId: true,
      source: true,
      notes: true,
      rawTitle: true,
      requirements: true,
      facility: {
        select: {
          slug: true,
          municipality: true,
          bookingPlatform: true,
        },
      },
    },
  });

  let updatedCount = 0;
  for (const s of sessions) {
    // Ensure Bill Copeland has 0 phantom walk-in / public_skate sessions on Sunday (dayOfWeek === 0 in America/Vancouver)
    if (
      s.facility.slug === "bill-copeland" &&
      s.category === "public_skate" &&
      toZonedTime(s.startTime, TIMEZONE).getDay() === 0
    ) {
      await prismaClient.iceSession.delete({ where: { id: s.id } });
      continue;
    }

    // Purge stale Saturday/7am Minoru figure skating sessions
    if (
      s.facility.slug === "minoru" &&
      s.category === "figure_buyon" &&
      (toZonedTime(s.startTime, TIMEZONE).getDay() === 6 || toZonedTime(s.startTime, TIMEZONE).getHours() === 7)
    ) {
      await prismaClient.iceSession.delete({ where: { id: s.id } });
      continue;
    }

    // Purge invalid Kensington Thursday 3:30 PM (15:30) public skate sessions
    // Thursdays from 3:30 PM to 7:00 PM are dedicated to Burnaby Skating Lessons (e.g. Blades 1/2) and club packages, not drop-in public skate.
    if (
      s.facility.slug === "kensington" &&
      s.category === "public_skate" &&
      toZonedTime(s.startTime, TIMEZONE).getDay() === 4
    ) {
      const zHours = toZonedTime(s.startTime, TIMEZONE).getHours();
      const zMinutes = toZonedTime(s.startTime, TIMEZONE).getMinutes();
      const totalMinutes = zHours * 60 + zMinutes;
      if (totalMinutes >= 15 * 60 + 30 && totalMinutes < 19 * 60) {
        await prismaClient.iceSession.delete({ where: { id: s.id } });
        continue;
      }
    }

    const cleanUrl =
      s.facility.bookingPlatform === "outdoor" || FACILITY_CONTACTS[s.facility.slug]?.isOutdoor
        ? (FACILITY_CONTACTS[s.facility.slug]?.scheduleUrl ?? s.bookingUrl)
        : s.facility.bookingPlatform === "daysmart" || s.facility.slug.startsWith("planet-ice-")
        ? resolveBookingUrl({
            bookingUrl: s.bookingUrl,
            category: s.category as Category,
            bookingPlatform: s.facility.bookingPlatform,
            activityId: s.activityId,
            externalId: s.externalId,
            facilitySlug: s.facility.slug,
            municipality: s.facility.municipality,
            source: s.source,
          })
        : s.facility.slug === "richmond-oval"
        ? RICHMOND_OVAL_DROPIN_URL
        : s.facility.slug === "minoru"
        ? RICHMOND_MINORU_CALENDAR_URL
        : s.facility.municipality === "Richmond" || s.facility.slug === "richmond-ice-centre"
        ? RICHMOND_ICE_CENTRE_CALENDAR_URL
        : s.facility.municipality === "Coquitlam" || s.facility.slug === "poirier"
        ? (s.category === "public_skate"
            ? COQUITLAM_PERFECTMIND_PUBLIC_SKATE_CALENDAR_URL
            : COQUITLAM_PERFECTMIND_ARENA_DROPIN_CALENDAR_URL)
        : s.facility.municipality === "Surrey"
        ? SURREY_PERFECTMIND_SKATING_CALENDAR_URL
        : s.facility.municipality === "North Vancouver"
        ? NVRC_DROPIN_SCHEDULES_URL
        : s.facility.municipality === "West Vancouver" || s.facility.slug === "west-vancouver-arena"
        ? getWestVancouverUrl(s.activityId)
        : s.facility.municipality === "New Westminster" || s.facility.slug === "moody-park" || s.facility.slug === "queens-park-arena"
        ? getNewWestminsterUrl(null, s.category)
        : s.facility.municipality === "Langley" || s.facility.slug === "george-preston" || s.facility.slug === "aldergrove-cucc"
        ? getLangleyUrl({
            activityId: s.activityId,
            category: s.category as Category,
            facilitySlug: s.facility.slug,
            source: s.source,
            externalId: s.externalId,
          })
        : resolveBookingUrl({
            bookingUrl: s.bookingUrl,
            category: s.category as Category,
            bookingPlatform: s.facility.bookingPlatform,
            activityId: s.activityId,
            externalId: s.externalId,
            facilitySlug: s.facility.slug,
            municipality: s.facility.municipality,
            source: s.source,
          });

    const cleanNotes = sanitizeSessionNotes(s.notes);
    const derivedReqs = extractSessionRequirements(cleanNotes, s.rawTitle);
    const mergedReqs = Array.from(new Set([...(s.requirements ?? []), ...derivedReqs]));

    const targetCat = normalizeCategory(s.rawTitle);
    const cleanCat = targetCat ?? s.category;
    const needsCatUpdate = targetCat !== null && s.category !== targetCat;

    const needsUrlUpdate = s.bookingUrl !== cleanUrl;
    const needsNotesUpdate = (s.notes ?? null) !== cleanNotes;
    const needsReqsUpdate =
      JSON.stringify(s.requirements ?? []) !== JSON.stringify(mergedReqs);

    if (needsUrlUpdate || needsNotesUpdate || needsReqsUpdate || needsCatUpdate) {
      await prismaClient.iceSession.update({
        where: { id: s.id },
        data: {
          bookingUrl: cleanUrl,
          notes: cleanNotes,
          requirements: mergedReqs,
          category: cleanCat,
        },
      });
      updatedCount++;
    }
  }

  // Purge any demo/mock rows across all facilities in Supabase
  const purgedMock = await prismaClient.iceSession.deleteMany({
    where: {
      OR: [
        { source: { in: ["mock", "demo"] } },
        { rawTitle: { contains: "DEMO DATA", mode: "insensitive" } },
        { notes: { contains: "DEMO DATA", mode: "insensitive" } },
      ],
    },
  });
  if (purgedMock.count > 0) {
    console.log(`Purged ${purgedMock.count} demo/mock session row(s) from database.`);
  }

  if (updatedCount > 0) {
    console.log(`Sanitized ${updatedCount} sessions in database to direct registration endpoints.`);
  }
}

async function upsertOutdoorSessions(prismaClient: PrismaClient, only?: string[]) {
  const targetSlugs = only?.length
    ? OUTDOOR_FACILITY_SLUGS.filter((slug) => only.includes(slug))
    : [...OUTDOOR_FACILITY_SLUGS];

  if (targetSlugs.length === 0) return;

  const cutoff = new Date(Date.now() - 2 * 86_400_000);
  const sessions = generateOutdoorSessions({ only: targetSlugs }).filter((s) => s.endTime >= cutoff);

  const facilities = await prismaClient.facility.findMany({
    where: { slug: { in: targetSlugs } },
    select: { id: true, slug: true },
  });
  const facilityIdBySlug = new Map(facilities.map((f) => [f.slug, f.id]));

  const BATCH_SIZE = 25;
  let upserted = 0;

  for (let i = 0; i < sessions.length; i += BATCH_SIZE) {
    const chunk = sessions.slice(i, i + BATCH_SIZE);
    await Promise.all(
      chunk.map(async (s) => {
        const facilityId = facilityIdBySlug.get(s.facilitySlug);
        if (!facilityId) return;
        const id = sessionKey(s.facilitySlug, s.startTime, s.category);
        await prismaClient.iceSession.upsert({
          where: { id },
          update: {
            rawTitle: s.rawTitle,
            rink: s.rink,
            endTime: s.endTime,
            totalSpots: s.totalSpots,
            openSpots: s.openSpots ?? 0,
            waitlistCount: s.waitlistCount ?? 0,
            updatedAt: new Date(),
            isGoalieFree: s.isGoalieFree,
            goalieSpots: s.goalieSpots,
            goaliesRegistered: s.goaliesRegistered,
            cost: s.cost,
            bookingUrl: s.bookingUrl,
            source: s.source,
            externalId: s.externalId,
            requirements: s.requirements ?? [],
            notes: s.notes ?? null,
          },
          create: {
            id,
            facilityId,
            rawTitle: s.rawTitle,
            category: s.category,
            rink: s.rink,
            startTime: s.startTime,
            endTime: s.endTime,
            totalSpots: s.totalSpots,
            openSpots: s.openSpots ?? 0,
            waitlistCount: s.waitlistCount ?? 0,
            isGoalieFree: s.isGoalieFree,
            goalieSpots: s.goalieSpots,
            goaliesRegistered: s.goaliesRegistered,
            cost: s.cost,
            bookingUrl: s.bookingUrl,
            source: s.source,
            externalId: s.externalId,
            requirements: s.requirements ?? [],
            notes: s.notes ?? null,
          },
        });
        upserted++;
      }),
    );
  }

  // Prune stale source='schedule' rows for shipyards-skate-plaza on >= 2027-01-01 (e.g. legacy 10:00 AM rows)
  const shipyardsId = facilityIdBySlug.get("shipyards-skate-plaza");
  if (shipyardsId) {
    const jan2027Start = fromZonedTime("2027-01-01T00:00:00", TIMEZONE);
    const validShipyardsIds = sessions
      .filter((s) => s.facilitySlug === "shipyards-skate-plaza" && s.startTime >= jan2027Start)
      .map((s) => sessionKey(s.facilitySlug, s.startTime, s.category));

    const prunedShipyards = await prismaClient.iceSession.deleteMany({
      where: {
        facilityId: shipyardsId,
        source: "schedule",
        startTime: { gte: jan2027Start },
        ...(validShipyardsIds.length > 0 ? { id: { notIn: validShipyardsIds } } : {}),
      },
    });
    if (prunedShipyards.count > 0) {
      console.log(`Pruned ${prunedShipyards.count} stale >= 2027-01-01 schedule row(s) for shipyards-skate-plaza.`);
    }
  }

  console.log(`Upserted ${upserted} seasonal outdoor sessions (${targetSlugs.join(", ")}).`);
}

async function once() {
  try {
    await seedAllFacilities(prisma);
    await upsertOutdoorSessions(prisma, opts.only);
    const report = await runIngestion(prisma, opts);
    const transitionedSessions: TransitionedSession[] = [...(report.transitionedSessions ?? [])];

    if (transitionedSessions.length > 0) {
      console.log(`\n🔔 Spot drop alerts: ${transitionedSessions.length} session(s) transitioned from 0 spots to > 0!`);
      const alertResult = await checkAndDispatchAlerts(transitionedSessions, prisma);
      console.log(`  ✓ Dispatched ${alertResult.dispatched} notification email(s) (${alertResult.failed} failed).`);
    }

    await sanitizeAllDatabaseRows(prisma);
    console.table(report.results.map(({ error, ...r }) => ({ ...r, error: error?.slice(0, 60) ?? "" })));
    return report.status;
  } catch (err) {
    console.error("Fatal ingest error:", err);
    return "failed" as const;
  }
}

async function main() {
  try {
    if (!intervalMin) {
      await once();
      await prisma.$disconnect();
      process.exit(0);
    }
    console.log(`Watch mode: syncing every ${intervalMin} min. Ctrl+C to stop.`);
    for (;;) {
      await once();
      await new Promise((r) => setTimeout(r, intervalMin * 60_000));
    }
  } catch (err) {
    console.error("Fatal error in main:", err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

main();
