"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { localYmd } from "@/lib/time";

const DISMISSED_KEY = "icefinder_winter_break_2026_dismissed";
const WINTER_BREAK_END = "2027-01-04";

const QUICK_JUMP_PILLS = [
  {
    label: "The Shipyards Skate Plaza (Free Outdoor)",
    href: "/rinks/shipyards-skate-plaza",
  },
  {
    label: "Robson Square Ice Rink (Free Outdoor)",
    href: "/rinks/robson-square",
  },
  {
    label: "Cloverdale Winter Ice Palace",
    href: "/rinks/cloverdale-ice",
  },
  {
    label: "All Public Skates",
    href: "/public-skate",
  },
] as const;

export function WinterBreakBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const today = localYmd(new Date().toISOString());
    if (today > WINTER_BREAK_END) {
      setIsExpired(true);
      return;
    }

    if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
      setCollapsed(true);
    }

    try {
      if (window.localStorage.getItem(DISMISSED_KEY) === "true") {
        setDismissed(true);
      }
    } catch {
      // Storage unavailable or disabled
    }
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, "true");
    } catch {
      // Storage unavailable or disabled
    }
  };

  if (dismissed || isExpired) {
    return null;
  }

  return (
    <section
      aria-label="Winter Break and Holiday Public Skate Spotlight"
      className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-emerald-50/70 p-3 sm:p-5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 sm:items-start sm:gap-3">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-expanded={!collapsed}
          className="min-w-0 flex-1 text-left focus:outline-none cursor-pointer"
        >
          <h2 className="truncate sm:whitespace-normal text-xs sm:text-base font-extrabold tracking-tight text-slate-900">
            ❄️ Winter Break &amp; Holiday Public Skates (Dec 19 – Jan 4)
          </h2>
          {!collapsed && (
            <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
              Outdoor plazas &amp; extended holiday arena sessions are live. Check hours, Zamboni
              ice-cleaning breaks &amp; free admission info:
            </p>
          )}
        </button>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand Winter Break skate banner" : "Collapse Winter Break skate banner"}
            className="inline-flex min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] items-center justify-center rounded-lg text-slate-500 transition hover:bg-sky-100/80 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
          >
            {collapsed ? <ChevronDown className="size-4" aria-hidden /> : <ChevronUp className="size-4" aria-hidden />}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss Winter Break skate banner"
            className="inline-flex min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] items-center justify-center rounded-lg text-slate-500 transition hover:bg-sky-100/80 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      {!collapsed && (
        <nav aria-label="Winter Break Featured Rinks" className="mt-3 flex flex-wrap gap-2">
          {QUICK_JUMP_PILLS.map((pill) => (
            <Link
              key={pill.href}
              href={pill.href}
              className="inline-flex min-h-[40px] items-center rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-sky-900 ring-1 ring-sky-200 shadow-2xs transition hover:bg-sky-50 hover:ring-sky-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {pill.label} →
            </Link>
          ))}
        </nav>
      )}
    </section>
  );
}
