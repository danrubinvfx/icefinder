"use client";

import Link from "next/link";
import { ExternalLink, ShoppingBag } from "lucide-react";
import type { AffiliatePartner } from "@/lib/affiliates";
import { trackAffiliateClick, type AffiliateSportCategory } from "@/lib/analytics";

interface GearSectionProps {
  title: string;
  viewAllHref: string;
  items: readonly AffiliatePartner[];
  category: AffiliateSportCategory;
}

function GearSection({ title, viewAllHref, items, category }: GearSectionProps) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          {title}
        </h2>
        <Link
          href={viewAllHref}
          className="text-xs font-semibold text-ice-700 hover:text-ice-900 hover:underline underline-offset-2 shrink-0"
        >
          View all →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {items.map((partner) => (
          <article
            key={partner.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  {partner.badge}
                </span>
                <ShoppingBag className="size-4 shrink-0 text-slate-400" aria-hidden />
              </div>

              <h3 className="text-sm font-bold text-slate-900 leading-snug">
                {partner.title}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {partner.tagline}
              </p>
            </div>

            <a
              href={partner.url}
              target="_blank"
              rel="sponsored nofollow noopener"
              onClick={() =>
                trackAffiliateClick({
                  partner: partner.id,
                  category,
                  page: "/gear",
                  placement: "gear_card",
                })
              }
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-ice-900 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-ice-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ice-500"
            >
              {partner.ctaLabel}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

export function GearHubItems({
  hockeyItems,
  figureItems,
}: {
  hockeyItems: readonly AffiliatePartner[];
  figureItems: readonly AffiliatePartner[];
}) {
  return (
    <div className="space-y-8">
      <GearSection
        title="Hockey & Stick-and-Puck Essentials"
        viewAllHref="/gear/hockey"
        items={hockeyItems}
        category="hockey_dropin"
      />
      <GearSection
        title="Figure Skating Essentials"
        viewAllHref="/gear/figure-skating"
        items={figureItems}
        category="figure_buyon"
      />
    </div>
  );
}
