import type { Metadata } from "next";
import { Suspense } from "react";
import { IceFinderApp } from "@/components/IceFinderApp";
import { SessionFeedSkeleton } from "@/components/SessionFeedSkeleton";
import { OTTAWA_TIMEZONE } from "@/lib/domain";
import { getFeed } from "@/lib/queries";

export const dynamic = "force-dynamic";

const TITLE = "Ottawa Drop-In Hockey, Stick & Puck & Skating Schedule (Beta) | IceFinder";
const DESCRIPTION =
  "Live City of Ottawa drop-in hockey, stick & puck, figure skating, and public skate schedules across Jim Durrell, Canterbury, Brewer, J.A. Dulude, and Nepean Sportsplex.";

export const metadata: Metadata = {
  title: {
    absolute: TITLE,
  },
  description: DESCRIPTION,
  alternates: {
    canonical: "https://www.icefinder.ca/ottawa",
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://www.icefinder.ca/ottawa",
    siteName: "IceFinder",
    locale: "en_CA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

async function OttawaFeedContent() {
  const feed = await getFeed("ottawa");
  return (
    <IceFinderApp
      initialFeed={feed}
      region="ottawa"
      timezone={OTTAWA_TIMEZONE}
      initialDateMode="week"
      seoTitle="Ottawa Drop-In Hockey, Stick & Puck & Skating Schedule (Beta)"
      seoDescription={DESCRIPTION}
    />
  );
}

export default function OttawaPage() {
  return (
    <Suspense fallback={<SessionFeedSkeleton />}>
      <OttawaFeedContent />
    </Suspense>
  );
}
