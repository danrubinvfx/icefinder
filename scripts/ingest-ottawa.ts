#!/usr/bin/env -S npx tsx
/**
 * Isolated Ottawa pilot ingestion CLI.
 * Collects Drop-in Skating and Ice Sports schedules from ottawa.ca for the 5 Central Ottawa arenas,
 * upserts them into Supabase on deterministic key (facility_slug + startTime + category),
 * and prunes stale Ottawa rows (end_time < NOW()).
 *
 *   npx tsx scripts/ingest-ottawa.ts
 *   npx tsx scripts/ingest-ottawa.ts --dry-run
 */
import { PrismaClient } from "@prisma/client";
import { OTTAWA_FACILITIES } from "../src/lib/domain";
import { collectOttawaSessions } from "../src/lib/ingest/ottawa";
import { sessionKey } from "../src/lib/normalize";

const isDryRun = process.argv.includes("--dry-run");

async function main() {
  const sessions = await collectOttawaSessions({ days: 10 });
  console.log(`[Ottawa] Collected ${sessions.length} total sessions across ${OTTAWA_FACILITIES.length} facilities.`);

  if (isDryRun) {
    const byFac = new Map<string, number>();
    for (const s of sessions) {
      byFac.set(s.facilitySlug, (byFac.get(s.facilitySlug) ?? 0) + 1);
    }
    console.log("[Ottawa] Dry-run counts by facility:", Object.fromEntries(byFac));
    return;
  }

  const prisma = new PrismaClient();
  try {
    const facilityIdsBySlug = new Map<string, string>();
    for (const f of OTTAWA_FACILITIES) {
      const row = await prisma.facility.upsert({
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
      facilityIdsBySlug.set(f.slug, row.id);
    }

    let upserted = 0;
    for (const s of sessions) {
      const facilityId = facilityIdsBySlug.get(s.facilitySlug);
      if (!facilityId) continue;

      const id = sessionKey(s.facilitySlug, s.startTime, s.category);
      await prisma.iceSession.upsert({
        where: { id },
        update: {
          rawTitle: s.rawTitle,
          endTime: s.endTime,
          totalSpots: s.totalSpots,
          openSpots: s.openSpots ?? 0,
          waitlistCount: s.waitlistCount,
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
          waitlistCount: s.waitlistCount,
          isGoalieFree: s.isGoalieFree,
          goalieSpots: s.goalieSpots,
          goaliesRegistered: s.goaliesRegistered,
          cost: s.cost,
          bookingUrl: s.bookingUrl,
          activityId: s.activityId ?? null,
          source: s.source,
          externalId: s.externalId,
          requirements: s.requirements ?? [],
          notes: s.notes ?? null,
        },
      });
      upserted++;
    }

    const ottawaFacilityIds = Array.from(facilityIdsBySlug.values());
    const pruned = await prisma.iceSession.deleteMany({
      where: {
        facilityId: { in: ottawaFacilityIds },
        endTime: { lt: new Date() },
      },
    });

    console.log(`[Ottawa] Upserted ${upserted} sessions, pruned ${pruned.count} stale Ottawa rows.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[Ottawa] Ingestion failed:", err);
  process.exit(1);
});
