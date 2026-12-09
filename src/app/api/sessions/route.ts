import { NextResponse } from "next/server";
import { getFeed, getEmptyFeed } from "@/lib/queries";

export const revalidate = 300;

/** JSON feed used by the client for background refresh (and by future native apps). */
export async function GET() {
  try {
    const feed = await getFeed();
    return NextResponse.json(feed, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
        "CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
        "Vercel-CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
      },
    });
  } catch (err) {
    console.error("[IceFinder] Error in /api/sessions, returning empty feed:", err);
    const empty = getEmptyFeed();
    return NextResponse.json(empty, { headers: { "Cache-Control": "no-store" } });
  }
}
