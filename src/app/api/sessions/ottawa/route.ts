import { NextResponse } from "next/server";
import { getFeed, getEmptyFeed } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** JSON feed for the Ottawa pilot client refresh. */
export async function GET() {
  try {
    const feed = await getFeed("ottawa");
    return NextResponse.json(feed, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
      },
    });
  } catch (err) {
    console.error("[IceFinder] Error in /api/sessions/ottawa, returning empty feed:", err);
    const empty = getEmptyFeed(Date.now(), "ottawa");
    return NextResponse.json(empty, { headers: { "Cache-Control": "no-store" } });
  }
}
