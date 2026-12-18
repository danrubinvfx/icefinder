"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { trackAffiliateClick } from "@/lib/analytics";

function getGearDestination(pathname: string): { href: string; label: string } {
  if (pathname === "/figure-skating") {
    return { href: "/gear/figure-skating", label: "Figure Gear" };
  }
  if (pathname === "/drop-in-hockey" || pathname === "/stick-and-puck") {
    return { href: "/gear/hockey", label: "Hockey Gear" };
  }
  return { href: "/gear", label: "Rink Gear" };
}

export function FloatingGearPill() {
  const pathname = usePathname() ?? "/";

  if (pathname === "/gear" || pathname.startsWith("/gear/")) {
    return null;
  }

  const { href, label } = getGearDestination(pathname);

  return (
    <Link
      href={href}
      onClick={() =>
        trackAffiliateClick({
          partner: "floating-gear-pill",
          category: pathname,
        })
      }
      className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 z-40 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-slate-900/95 px-4 py-2.5 text-sm font-semibold text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md transition hover:bg-slate-800 active:scale-95"
    >
      <ShoppingBag className="size-4 shrink-0 text-ice-100" aria-hidden />
      <span>{label}</span>
    </Link>
  );
}
