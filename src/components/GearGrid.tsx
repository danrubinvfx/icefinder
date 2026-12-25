"use client";

import { ExternalLink, ShoppingBag } from "lucide-react";
import type { AffiliateCategory, AffiliatePartner } from "@/lib/affiliates";
import { trackAffiliateClick } from "@/lib/analytics";

interface GearGridProps {
  items: readonly AffiliatePartner[];
  category: AffiliateCategory;
}

/**
 * Mobile-first card grid for Rink Bag Essentials & gear items.
 * Renders outbound Amazon.ca affiliate links when `url` is populated,
 * or a subtle "Coming Soon" disabled state while `url` is empty.
 */
export function GearGrid({ items, category }: GearGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {items.map((item) => {
        const isActive = item.url.trim() !== "";
        return (
          <article
            key={item.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <div className="flex items-start gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-ice-50 text-ice-700 ring-1 ring-ice-200/70">
                <ShoppingBag className="size-5" aria-hidden />
              </div>
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                    Partner Resource
                  </span>
                  <span className="inline-flex items-center rounded-full bg-ice-50 px-2 py-0.5 text-[10px] font-semibold text-ice-700">
                    {item.badge}
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900 leading-snug">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.tagline}
                </p>
              </div>
            </div>

            <div>
              {isActive ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="sponsored nofollow noopener"
                  onClick={() =>
                    trackAffiliateClick({
                      partner: item.id,
                      category,
                      placement: "gear_card",
                    })
                  }
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-ice-900 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-ice-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ice-500"
                >
                  {item.ctaLabel}
                  <ExternalLink className="size-3.5" aria-hidden />
                </a>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-[42px] w-full cursor-not-allowed items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-4 text-xs font-semibold text-slate-500"
                >
                  Coming Soon
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
