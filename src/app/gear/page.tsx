import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import { Footer } from "@/components/Footer";
import { GearHubItems } from "@/components/GearHubItems";
import { PopularGearStrip, type PopularGearItem } from "@/components/PopularGearStrip";
import {
  FIGURE_SKATING_GEAR,
  HOCKEY_GEAR,
  getFigureSkatingGear,
  getHockeyGear,
  type AffiliateCategory,
  type AffiliatePartner,
} from "@/lib/affiliates";

const POPULAR_HOCKEY_IDS = [
  "amazon-elite-pro-guards",
  "amazon-howies-soakers",
  "amazon-waxed-laces",
] as const;

const POPULAR_FIGURE_IDS = [
  "amazon-figure-tights",
  "amazon-guardog-solidz",
  "amazon-mondor-gloves",
] as const;

function pickPopularItems(
  source: readonly AffiliatePartner[],
  ids: readonly string[],
  sport: "Figure" | "Hockey",
  category: AffiliateCategory,
): PopularGearItem[] {
  const byId = new Map(source.map((item) => [item.id, item]));
  return ids.flatMap((id) => {
    const partner = byId.get(id);
    return partner && partner.url.trim() !== ""
      ? [{ partner, sport, category }]
      : [];
  });
}

export const metadata: Metadata = {
  title: {
    absolute: "Skating Accessories & Rink Bag Essentials | IceFinder",
  },
  description:
    "Curated rink bag essentials and skating accessories for Metro Vancouver figure skaters, drop-in hockey players, and stick-and-puck regulars.",
  alternates: {
    canonical: "https://www.icefinder.ca/gear",
  },
  openGraph: {
    title: "Skating Accessories & Rink Bag Essentials | IceFinder",
    description:
      "Curated rink bag essentials and skating accessories for Metro Vancouver figure skaters, drop-in hockey players, and stick-and-puck regulars.",
    url: "https://www.icefinder.ca/gear",
    siteName: "IceFinder",
    locale: "en_CA",
    type: "website",
  },
};

export default function GearHubPage() {
  const popularItems: PopularGearItem[] = [
    ...pickPopularItems(
      HOCKEY_GEAR,
      POPULAR_HOCKEY_IDS,
      "Hockey",
      "hockey_dropin",
    ),
    ...pickPopularItems(
      FIGURE_SKATING_GEAR,
      POPULAR_FIGURE_IDS,
      "Figure",
      "figure_buyon",
    ),
  ];

  const topHockeyItems = getHockeyGear()
    .filter((item) => item.url.trim() !== "")
    .slice(0, 3);
  const topFigureItems = getFigureSkatingGear()
    .filter((item) => item.url.trim() !== "")
    .slice(0, 3);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-ice-900 text-white">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ice-100 hover:text-white transition"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to Live Ice Schedules
          </Link>
          <div className="mt-4 flex items-start gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-ice-100 ring-1 ring-white/15">
              <ShoppingBag className="size-5" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Skating Accessories &amp; Rink Bag Essentials
              </h1>
              <p className="mt-1.5 text-sm text-ice-100/90 leading-relaxed">
                Practical gear checklists for Metro Vancouver figure skating buy-ons,
                drop-in hockey, and stick-and-puck sessions.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-8">
        <PopularGearStrip items={popularItems} />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Link
            href="/gear/figure-skating"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs transition hover:border-ice-500/60 hover:shadow-sm"
          >
            <div className="space-y-3">
              <div className="inline-flex size-10 items-center justify-center rounded-xl bg-ice-50 text-ice-700 ring-1 ring-ice-200/70">
                <Sparkles className="size-5" aria-hidden />
              </div>
              <h2 className="text-lg font-bold text-slate-900 group-hover:text-ice-700 transition">
                Figure Skating Gear
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Hard blade guards, spare practice tights, thermal gloves, off-ice
                spinners, and low-profile impact protection for morning buy-ons.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ice-700 group-hover:text-ice-900">
              Browse All Figure Skating Gear
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>

          <Link
            href="/gear/hockey"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs transition hover:border-ice-500/60 hover:shadow-sm"
          >
            <div className="space-y-3">
              <div className="inline-flex size-10 items-center justify-center rounded-xl bg-ice-50 text-ice-700 ring-1 ring-ice-200/70">
                <ShieldCheck className="size-5" aria-hidden />
              </div>
              <h2 className="text-lg font-bold text-slate-900 group-hover:text-ice-700 transition">
                Hockey &amp; Stick-and-Puck Gear
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Rust-prevention skate soakers, trim-to-fit walking guards, gear
                deodorizer spray, and spare waxed laces for shinny nights.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ice-700 group-hover:text-ice-900">
              Browse All Hockey Gear
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
        </div>

        <GearHubItems hockeyItems={topHockeyItems} figureItems={topFigureItems} />

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Ready to hit the ice?
            </h3>
            <p className="text-xs text-slate-600">
              Check real-time drop-in spots across Burnaby, Vancouver, Richmond, Coquitlam, and Delta.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ice-50 px-4 text-xs font-semibold text-ice-800 ring-1 ring-ice-200 hover:bg-ice-100 transition"
          >
            View Live Ice Schedules
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        <p className="text-xs text-slate-500">
          As an Amazon Associate I earn from qualifying purchases.
        </p>

        <Footer />
      </main>
    </div>
  );
}
