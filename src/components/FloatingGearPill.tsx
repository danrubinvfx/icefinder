"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import {
  trackAffiliateClick,
  type AffiliateSportCategory,
} from "@/lib/analytics";

function getGearDestination(pathname: string): {
  href: string;
  label: string;
  category: AffiliateSportCategory;
} {
  if (pathname === "/figure-skating") {
    return {
      href: "/gear/figure-skating",
      label: "Figure Gear",
      category: "figure_buyon",
    };
  }
  if (pathname === "/drop-in-hockey") {
    return {
      href: "/gear/hockey",
      label: "Hockey Gear",
      category: "hockey_dropin",
    };
  }
  if (pathname === "/stick-and-puck") {
    return {
      href: "/gear/hockey",
      label: "Hockey Gear",
      category: "stick_and_puck",
    };
  }
  if (pathname === "/public-skate") {
    return {
      href: "/gear",
      label: "Rink Gear",
      category: "public_skate",
    };
  }
  return { href: "/gear", label: "Rink Gear", category: "all" };
}

export function FloatingGearPill() {
  const pathname = usePathname() ?? "/";

  if (pathname === "/gear" || pathname.startsWith("/gear/")) {
    return null;
  }

  const { href, label, category } = getGearDestination(pathname);

  return (
    <Link
      href={href}
      onClick={() =>
        trackAffiliateClick({
          partner: "floating-gear-pill",
          category,
          page: pathname,
          placement: "floating_pill",
        })
      }
      className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-3 sm:right-4 z-40 inline-flex min-h-[42px] sm:min-h-[44px] items-center gap-1.5 sm:gap-2 rounded-full bg-slate-900/95 px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md transition hover:bg-slate-800 active:scale-95"
    >
      <ShoppingBag className="size-4 shrink-0 text-ice-100" aria-hidden />
      <span>{label}</span>
    </Link>
  );
}
