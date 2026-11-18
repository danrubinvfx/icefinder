import { Suspense } from "react";
import type { Metadata } from "next";
import { getFeed } from "@/lib/queries";
import { RinkMapView } from "@/components/RinkMapView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Metro Vancouver Rink Map & Live Drop-In Ice Times | IceFinder",
  description:
    "Interactive map of all Metro Vancouver ice rinks and arenas. View live open drop-in hockey, stick & puck, figure skating buy-ons, and public skate counts by arena.",
  alternates: {
    canonical: "https://www.icefinder.ca/map",
  },
};

function SessionFeedSkeleton() {
  return (
    <div className="flex h-dvh flex-col bg-slate-950 text-slate-100 animate-pulse">
      <div className="border-b border-slate-800 bg-slate-900 px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="h-8 w-36 rounded-lg bg-slate-800" />
          <div className="h-9 w-24 rounded-full bg-slate-800" />
        </div>
        <div className="flex gap-2">
          <div className="h-8 w-14 rounded-full bg-slate-800" />
          <div className="h-8 w-24 rounded-full bg-slate-800" />
          <div className="h-8 w-28 rounded-full bg-slate-800" />
          <div className="h-8 w-24 rounded-full bg-slate-800" />
        </div>
      </div>
      <div className="flex-1 bg-slate-950 grid place-items-center">
        <div className="h-8 w-56 rounded-full bg-slate-900" />
      </div>
    </div>
  );
}

async function MapFeedContent() {
  const feed = await getFeed();
  return <RinkMapView initialFeed={feed} />;
}

export default function MapPage() {
  return (
    <Suspense fallback={<SessionFeedSkeleton />}>
      <MapFeedContent />
    </Suspense>
  );
}
