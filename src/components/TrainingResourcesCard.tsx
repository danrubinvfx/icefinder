"use client";

import Link from "next/link";
import { ExternalLink, PlayCircle, ShoppingBag } from "lucide-react";
import { getActiveAffiliatesForCategory } from "@/lib/affiliates";
import {
  normalizeAffiliateCategory,
  trackAffiliateClick,
} from "@/lib/analytics";

interface TrainingResourcesCardProps {
  category: string;
}

function getGearListHref(category: string): string {
  if (category === "figure_buyon") return "/gear/figure-skating";
  if (category === "hockey_dropin" || category === "stick_and_puck") {
    return "/gear/hockey";
  }
  return "/gear";
}

export function TrainingResourcesCard({ category }: TrainingResourcesCardProps) {
  const items = getActiveAffiliatesForCategory(category);
  if (items.length === 0) return null;

  const hasAmazonLink = items.some(
    (item) => item.isAmazon || /amazon\.|amzn\.to/i.test(item.url),
  );
  const gearHref = getGearListHref(category);

  return (
    <aside
      aria-label="Training partner resources"
      className="space-y-3"
    >
      {items.map((item) => {
        const Icon = item.isAmazon ? ShoppingBag : PlayCircle;
        return (
          <div
            key={item.id}
            className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-ice-50 text-ice-700 ring-1 ring-ice-200/70">
                <Icon className="size-5" aria-hidden />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                    Partner Resource
                  </span>
                  <span className="inline-flex items-center rounded-full bg-ice-50 px-2 py-0.5 text-[10px] font-semibold text-ice-700">
                    {item.badge}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.tagline}
                </p>
              </div>
            </div>

            <a
              href={item.url}
              target="_blank"
              rel="sponsored nofollow noopener"
              onClick={() =>
                trackAffiliateClick({
                  partner: item.id,
                  category: normalizeAffiliateCategory(category),
                  placement: "training_card",
                })
              }
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ice-900 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-ice-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ice-500"
            >
              {item.ctaLabel}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </div>
        );
      })}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
        {hasAmazonLink ? (
          <p>As an Amazon Associate I earn from qualifying purchases.</p>
        ) : (
          <span />
        )}
        <Link
          href={gearHref}
          className="font-medium text-ice-700 hover:text-ice-900 underline underline-offset-2"
        >
          View Full Gear List →
        </Link>
      </div>
    </aside>
  );
}
