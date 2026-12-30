import { track } from "@vercel/analytics";

export const ENGAGEMENT_COUNT_KEY = "icefinder_engagement_count";
export const ENGAGEMENT_EVENT = "icefinder:engagement";

export function recordEngagement(weight = 1): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(ENGAGEMENT_COUNT_KEY);
    const prev = raw ? Number.parseInt(raw, 10) : 0;
    const next = (Number.isFinite(prev) ? prev : 0) + weight;
    window.localStorage.setItem(ENGAGEMENT_COUNT_KEY, String(next));
    window.dispatchEvent(new CustomEvent(ENGAGEMENT_EVENT, { detail: next }));
    return next;
  } catch {
    return 0;
  }
}

export function trackOutboundBooking(payload: {
  facilitySlug: string;
  category: string;
  municipality?: string;
  bookingUrl: string;
  buttonType: "register" | "book_city_site" | "schedule_fallback";
}) {
  recordEngagement(2);
  try {
    track("outbound_click", {
      facility: payload.facilitySlug,
      category: payload.category,
      municipality: payload.municipality ?? "unknown",
      destination: payload.bookingUrl,
      button_type: payload.buttonType,
    });
  } catch (err) {
    console.warn("Analytics tracking error:", err);
  }
}

export function trackSessionShare(payload: {
  facilitySlug: string;
  category: string;
  method: "native" | "clipboard";
}) {
  recordEngagement(2);
  try {
    track("session_shared", {
      facility: payload.facilitySlug,
      category: payload.category,
      method: payload.method,
    });
  } catch (err) {
    console.warn("Analytics tracking error:", err);
  }
}

export function trackSortByDistanceEnabled() {
  recordEngagement(1);
  try {
    track("sort_by_distance_enabled");
  } catch (err) {
    console.warn("Analytics tracking error:", err);
  }
}

export type AffiliateSportCategory =
  | "hockey_dropin"
  | "stick_and_puck"
  | "figure_buyon"
  | "public_skate"
  | "all";

export type AffiliatePlacement =
  | "floating_pill"
  | "gear_top_strip"
  | "gear_card"
  | "training_card";

const VALID_AFFILIATE_CATEGORIES: ReadonlySet<string> = new Set<AffiliateSportCategory>([
  "hockey_dropin",
  "stick_and_puck",
  "figure_buyon",
  "public_skate",
  "all",
]);

export function normalizeAffiliateCategory(category?: string | null): AffiliateSportCategory {
  if (!category) return "all";
  const trimmed = category.trim();
  if (VALID_AFFILIATE_CATEGORIES.has(trimmed)) {
    return trimmed as AffiliateSportCategory;
  }
  if (trimmed === "/drop-in-hockey") return "hockey_dropin";
  if (trimmed === "/stick-and-puck") return "stick_and_puck";
  if (trimmed === "/figure-skating") return "figure_buyon";
  if (trimmed === "/public-skate") return "public_skate";
  return "all";
}

export function trackAffiliateClick(payload: {
  partner: string;
  category: AffiliateSportCategory;
  page?: string;
  placement: AffiliatePlacement;
}) {
  recordEngagement(1);
  const category = normalizeAffiliateCategory(payload.category);
  const page =
    payload.page ??
    (typeof window !== "undefined" ? window.location.pathname : "/");
  const placement = payload.placement;

  try {
    track("affiliate_click", {
      partner: payload.partner,
      category,
      page,
      placement,
    });
  } catch (err) {
    console.warn("Analytics tracking error:", err);
  }

  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify({
      partner: payload.partner,
      category,
      page,
      placement,
    });
    const sent =
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function" &&
      navigator.sendBeacon(
        "/api/track-click",
        new Blob([body], { type: "application/json" }),
      );
    if (!sent) {
      void fetch("/api/track-click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Non-blocking: never interfere with outbound navigation
  }
}
