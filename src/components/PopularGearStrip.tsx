"use client";

import { ExternalLink, ShoppingBag } from "lucide-react";
import type { AffiliateCategory, AffiliatePartner } from "@/lib/affiliates";
import { trackAffiliateClick } from "@/lib/analytics";

export interface PopularGearItem {
  partner: AffiliatePartner;
  sport: "Figure" | "Hockey";
  category: AffiliateCategory;
}

interface PopularGearStripProps {
  items: readonly PopularGearItem[];
}

/**
 * Compact 1-tap strip of top Amazon.ca rink bag essentials for the /gear hub.
 */
export function PopularGearStrip({ items }: PopularGearStripProps) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="popular-gear-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="popular-gear-heading"
          className="text-base font-bold tracking-tight text-slate-900 sm:text-lg"
        >
          Most Popular Essentials
        </h2>
        <span className="text-xs font-medium text-slate-500">
          1-tap Amazon.ca picks
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ partner, sport, category }) => (
          <article
            key={partner.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={
                      sport === "Figure"
                        ? "inline-flex items-center rounded-full bg-ice-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ice-700 ring-1 ring-ice-200/70"
                        : "inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700 ring-1 ring-slate-200/80"
                    }
                  >
                    {sport}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    {partner.badge}
                  </span>
                </div>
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
                  placement: "gear_top_strip",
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
