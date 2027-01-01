"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Clock,
  MapPin,
  ShieldHalf,
  DollarSign,
  Users,
  Footprints,
  Info,
  AlertCircle,
  Bell,
  Flag,
  Share,
} from "lucide-react";
import {
  CATEGORY_SHORT,
  WINTER_ICE_PALACE_TAG,
  WINTER_ICE_PALACE_THEMES,
  getFacilityTimezone,
  getWinterIcePalaceTheme,
  isSpecialSession,
  isWinterIcePalaceSession,
  type Category,
} from "@/lib/domain";
import { FACILITY_CONTACTS } from "@/lib/facilities";
import { extractSessionRequirements, sanitizeSessionNotes } from "@/lib/normalize";
import { formatTimeRange, getSyncFreshness, type SyncFreshness } from "@/lib/time";
import { resolveBookingUrl } from "@/lib/links";
import type { SessionDTO } from "@/lib/queries";
import { trackOutboundBooking, trackSessionShare } from "@/lib/analytics";
import { useFavoriteRinks } from "@/lib/favorites";
import { shareSession } from "@/lib/share";
import { SessionDetailsModal } from "./SessionDetailsModal";
import { SpotAlertModal } from "./SpotAlertModal";
import { ReportIssueModal } from "./ReportIssueModal";
import { AddToCalendarMenu } from "./AddToCalendarMenu";

const CATEGORY_STYLE: Record<Category, { bar: string; text: string; bg: string }> = {
  figure_buyon: { bar: "bg-pink-500", text: "text-pink-700 ring-1 ring-pink-300/80 font-bold", bg: "bg-pink-50" },
  hockey_dropin: { bar: "bg-ice-600", text: "text-ice-700", bg: "bg-ice-50" },
  stick_and_puck: { bar: "bg-violet-500", text: "text-violet-700", bg: "bg-violet-50" },
  public_skate: { bar: "bg-teal-500", text: "text-teal-700", bg: "bg-teal-50" },
};

import {
  hasGoalieNeeded,
  isGoalieFree,
  parseDivisionChips,
  allowsCoaches,
  goalieNeeded,
  goalieFree,
  type DivisionChip,
  type DivisionTag,
} from "@/lib/sessions";

export {
  hasGoalieNeeded,
  isGoalieFree,
  parseDivisionChips,
  allowsCoaches,
  goalieNeeded,
  goalieFree,
  type DivisionChip,
  type DivisionTag,
};

function getRequirementBadgeStyle(req: string): string {
  if (req === "Women+ / 19+") {
    return "bg-purple-50 text-purple-800 ring-1 ring-purple-200 font-bold";
  }
  if (req === "Figure Skates Only" || req === "Prior Experience Required" || req === "No Coaches Allowed") {
    return "bg-rose-50 text-rose-800 ring-1 ring-rose-200 font-bold";
  }
  if (req === "Coquitlam Skate Club" || req === "Coaches Free") {
    return "bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200 font-semibold";
  }
  if (req === "Lap Skate / Conditioning") {
    return "bg-cyan-50 text-cyan-800 ring-1 ring-cyan-200 font-semibold";
  }
  return "bg-amber-50/90 text-amber-900 ring-1 ring-amber-200/90 font-semibold";
}

export function CapacityChip({
  s,
  freshness,
  syncDelayed = false,
}: {
  s: SessionDTO;
  freshness: SyncFreshness;
  syncDelayed?: boolean;
}) {
  if (isSpecialSession(s)) {
    return (
      <span
        title="Unlisted session sourced from facility schedule notices. Pay at arena office."
        className="inline-flex h-7 items-center gap-1.5 rounded-full bg-amber-100/90 px-2.5 text-xs font-bold text-amber-900 ring-1 ring-amber-300 shadow-xs"
      >
        <span aria-hidden>✨</span> Unlisted Ice
      </span>
    );
  }
  const isWinterIcePalace = isWinterIcePalaceSession(s);
  const isWalkIn =
    !isWinterIcePalace &&
    (s.category === "public_skate" ||
      Boolean(s.is_walkin) ||
      s.source === "schedule" ||
      (s.requirements && s.requirements.includes("Lap Skate / Conditioning")) ||
      /lap\s*skat/i.test(s.rawTitle));
  if (isWalkIn) {
    const extra = s as SessionDTO & { isFree?: boolean; price?: number | null };
    const isFreeWalkIn =
      extra.isFree === true ||
      extra.price === 0 ||
      s.cost === 0 ||
      Boolean(s.requirements?.some((r) => /^(play\s*free|free)$/i.test(r))) ||
      /\bplay\s*free\b|\bfree\b/i.test(s.rawTitle);

    return (
      <span
        title={
          isFreeWalkIn
            ? "Free drop-in session. First-come, first-served — no online reservation required."
            : "First-come, first-served at the front desk. No online reservation required."
        }
        className={
          isFreeWalkIn
            ? "inline-flex h-7 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200"
            : "inline-flex h-7 items-center gap-1.5 rounded-full bg-slate-100 px-2.5 text-xs font-semibold text-slate-800 ring-1 ring-slate-300"
        }
      >
        <Footprints className="size-3.5" aria-hidden /> {isFreeWalkIn ? "Walk-in · free" : "Walk-in · pay at door"}
      </span>
    );
  }
  if (s.openSpots <= 0) {
    return (
      <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-red-50 px-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
        <span className="size-2 rounded-full bg-red-500" aria-hidden />
        {s.waitlistCount > 0 ? `Full · ${s.waitlistCount} on waitlist` : "Full / Waitlist"}
      </span>
    );
  }
  const spotsText = `${s.openSpots} spot${s.openSpots === 1 ? "" : "s"} left`;
  if (freshness.state === "stale" || (syncDelayed && s.source === "live")) {
    const staleLabel = freshness.ageMin > 90 ? freshness.compactLabel : "Stale · verify on site";
    return (
      <span
        title="Feed sync is over 90 minutes old. Verify spots on the city site."
        className="inline-flex h-7 items-center gap-1.5 rounded-full bg-slate-100 px-2.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-300"
      >
        <span className={`size-2 rounded-full ${freshness.dotClass}`} aria-hidden />
        {staleLabel} · {spotsText}
      </span>
    );
  }
  if (freshness.state === "aging" || s.openSpots <= 2) {
    const prefix = freshness.state === "aging" ? freshness.compactLabel : freshness.compactLabel;
    return (
      <span
        title={freshness.label}
        className="inline-flex h-7 items-center gap-1.5 rounded-full bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-300"
      >
        <span className={`size-2 rounded-full ${freshness.dotClass}`} aria-hidden />
        {prefix} · {spotsText}{s.openSpots <= 2 ? " · Act fast" : ""}
      </span>
    );
  }
  return (
    <span
      title={freshness.label}
      className="inline-flex h-7 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"
    >
      <span className={`size-2 rounded-full ${freshness.dotClass}`} aria-hidden />
      {freshness.compactLabel} · {spotsText}
    </span>
  );
}

export function SessionCard({
  s,
  relUpdated,
  lastSyncAt,
  now = Date.now(),
  syncDelayed = false,
  distanceKm,
}: {
  s: SessionDTO;
  relUpdated?: string;
  lastSyncAt?: string | null;
  now?: number;
  syncDelayed?: boolean;
  distanceKm?: number;
}) {
  const freshness = getSyncFreshness(s.updatedAt || lastSyncAt, now);
  const [modalOpen, setModalOpen] = useState(false);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { isFavorite, toggleFavorite } = useFavoriteRinks();
  const fav = isFavorite(s.facilitySlug);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  async function handleShare(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    const result = await shareSession(s);
    if (result === "shared") {
      trackSessionShare({
        facilitySlug: s.facilitySlug,
        category: s.category,
        method: "native",
      });
    } else if (result === "copied") {
      trackSessionShare({
        facilitySlug: s.facilitySlug,
        category: s.category,
        method: "clipboard",
      });
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    }
  }
  const style = CATEGORY_STYLE[s.category];
  const isOutdoor = Boolean(FACILITY_CONTACTS[s.facilitySlug]?.isOutdoor);
  const isSpecial = isSpecialSession(s);
  const isWinterIcePalace = isWinterIcePalaceSession(s);
  const isWalkIn =
    !isWinterIcePalace &&
    (s.category === "public_skate" ||
      Boolean(s.is_walkin) ||
      s.source === "schedule" ||
      (s.requirements && s.requirements.includes("Lap Skate / Conditioning")) ||
      /lap\s*skat/i.test(s.rawTitle));
  const isReservable =
    !isWalkIn &&
    (isWinterIcePalace ||
      s.category === "hockey_dropin" ||
      s.category === "stick_and_puck" ||
      s.category === "figure_buyon");
  const winterTheme = getWinterIcePalaceTheme(s);
  const full = isReservable && s.source !== "schedule" && s.openSpots <= 0;
  const needsGoalie = goalieNeeded(s);
  const isFreeGoalie = goalieFree(s);
  const divisionChips = parseDivisionChips(s);

  const cleanNotes = sanitizeSessionNotes(s.notes);
  const requirements =
    s.requirements && s.requirements.length > 0
      ? s.requirements
      : extractSessionRequirements(cleanNotes, s.rawTitle);
  const coachPolicy = s.category === "figure_buyon" ? allowsCoaches(s) : null;
  const coachesFree =
    coachPolicy === true &&
    (requirements.includes("Coaches Free") ||
      /\bcoaches?\s*(?:are\s*)?free\b/i.test(`${s.rawTitle}\n${cleanNotes ?? ""}`));
  const filteredRequirements = requirements.filter(
    (req) =>
      req !== WINTER_ICE_PALACE_TAG &&
      !(WINTER_ICE_PALACE_THEMES as readonly string[]).includes(req),
  );
  const displayRequirements =
    coachPolicy !== null
      ? filteredRequirements.filter(
          (req) =>
            req !== "Coaches Free" &&
            req !== "Coaches Allowed" &&
            req !== "No Coaches Allowed",
        )
      : filteredRequirements;
  const hasNotesOrReqs = Boolean(cleanNotes) || requirements.length > 0;

  const cta =
    s.bookingPlatform === "canlan"
      ? "Register"
      : isReservable
      ? "Book on City Site"
      : "Confirm on City Schedule";

  const buttonType: "register" | "book_city_site" | "schedule_fallback" =
    s.bookingPlatform === "canlan"
      ? "register"
      : isReservable
      ? "book_city_site"
      : "schedule_fallback";

  const destinationUrl = resolveBookingUrl({
    bookingUrl: s.bookingUrl,
    category: s.category,
    bookingPlatform: s.bookingPlatform,
    activityId: s.activityId,
    externalId: s.externalId,
    external_id: s.external_id,
    facilitySlug: s.facilitySlug,
    municipality: s.municipality,
    source: s.source,
    rawTitle: s.rawTitle,
  });

  return (
    <>
      <article
        className={`relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 transition hover:shadow-md ${
          needsGoalie
            ? "ring-2 ring-emerald-500/80 hover:ring-emerald-500"
            : isSpecial
            ? "ring-amber-300/80 hover:ring-amber-400"
            : isWinterIcePalace
            ? "ring-emerald-300/80 hover:ring-emerald-400"
            : "ring-slate-200"
        }`}
      >
        <span className={`absolute inset-y-0 left-0 w-1.5 ${style.bar}`} aria-hidden />
        <div className="flex flex-col gap-3 p-4 pl-5 sm:flex-row sm:items-center sm:gap-5">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {s.category === "hockey_dropin" ? (
                <Link
                  href="/drop-in-hockey"
                  title="Metro Vancouver Drop-In Hockey Schedule"
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide hover:underline ${style.bg} ${style.text}`}
                >
                  {CATEGORY_SHORT[s.category]}
                </Link>
              ) : (
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${style.bg} ${style.text}`}>
                  {CATEGORY_SHORT[s.category]}
                </span>
              )}
              {isOutdoor && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-sky-50 to-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-sky-200/90">
                  <span aria-hidden>❄️</span> Outdoor · Seasonal
                </span>
              )}
              {isWinterIcePalace && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-300/90 shadow-2xs">
                  <span aria-hidden>🎄</span> Winter Ice Palace
                </span>
              )}
              {winterTheme && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 ring-1 ring-rose-300/90 shadow-2xs">
                  {winterTheme}
                </span>
              )}
              {divisionChips.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200/80"
                >
                  {chip}
                </span>
              ))}
              {s.category === "hockey_dropin" && needsGoalie && (
                <span
                  role="status"
                  aria-label="Goalie spot needed"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400 border border-emerald-500/40 shadow-xs animate-pulse"
                >
                  <span aria-hidden>🥅</span> Goalie Needed
                </span>
              )}
              {s.category === "hockey_dropin" && isFreeGoalie && (
                <span
                  aria-label="Goalies play free"
                  className="inline-flex items-center gap-1 rounded-full bg-teal-950/80 px-2.5 py-0.5 text-[11px] font-bold text-teal-300 border border-teal-500/30 shadow-2xs"
                >
                  <span aria-hidden>🆓</span> Goalies Free
                </span>
              )}
              {isSpecial && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-300 shadow-2xs">
                  <span aria-hidden>✨</span> Unlisted Ice
                </span>
              )}
              {coachPolicy === true && (
                <span
                  aria-label={coachesFree ? "Coaches free" : "Coaches allowed"}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800 ring-1 ring-indigo-200"
                >
                  <span aria-hidden>🎓</span> {coachesFree ? "Coaches Free" : "Coaches Allowed"}
                </span>
              )}
              {coachPolicy === false && (
                <span
                  aria-label="No coaches allowed"
                  className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 ring-1 ring-rose-200"
                >
                  <span aria-hidden>🚫</span> No Coaches
                </span>
              )}
              {displayRequirements.map((req) => (
                <span
                  key={req}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${getRequirementBadgeStyle(req)}`}
                >
                  <AlertCircle className="size-3 shrink-0" aria-hidden />
                  {req}
                </span>
              ))}
            </div>

            <div className="flex items-baseline gap-2">
              <Clock className="size-4 shrink-0 translate-y-0.5 text-slate-500" aria-hidden />
              <p className="text-lg font-bold tabular-nums tracking-tight text-slate-900" suppressHydrationWarning>{formatTimeRange(s.startTime, s.endTime, getFacilityTimezone(s.facilitySlug))}</p>
            </div>
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-medium text-slate-700" title={s.rawTitle}>
                {isWinterIcePalace
                  ? s.rawTitle
                  : s.category === "public_skate"
                  ? `Public Skate – ${s.facilityName}`
                  : s.rawTitle}
              </h3>
              {hasNotesOrReqs && !isWalkIn && (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-300 transition hover:bg-ice-50 hover:text-ice-700 hover:ring-ice-200 cursor-pointer"
                  aria-label={`More info and requirements for ${s.rawTitle}`}
                >
                  <Info className="size-3.5" aria-hidden />
                  More Info
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-slate-700">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 pl-2.5 pr-1 py-0.5 font-semibold text-white">
                <MapPin className="size-3" aria-hidden />
                <span>
                  {s.facilityShort}
                  {s.rink ? ` • ${s.rink}` : ""}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(s.facilitySlug);
                  }}
                  aria-pressed={fav}
                  aria-label={fav ? `Remove ${s.facilityName} from favorite rinks` : `Save ${s.facilityName} to favorite rinks`}
                  title={fav ? "Saved to My Rinks" : "Save to My Rinks"}
                  className={`ml-0.5 inline-flex size-6 items-center justify-center rounded-full text-sm leading-none transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    fav ? "text-amber-400 hover:bg-white/10" : "text-slate-400 hover:bg-white/10 hover:text-amber-300"
                  }`}
                >
                  {fav ? "★" : "☆"}
                </button>
              </span>
              {distanceKm !== undefined && Number.isFinite(distanceKm) && (
                <span
                  className="inline-flex items-center rounded-full bg-ice-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-ice-800 ring-1 ring-ice-200"
                  aria-label={`${distanceKm.toFixed(1)} km away`}
                >
                  {distanceKm.toFixed(1)} km
                </span>
              )}
              {s.cost !== null && (
                <span className="inline-flex items-center gap-0.5">
                  {s.cost === 0 ? (
                    <span className="font-semibold text-emerald-700">Free</span>
                  ) : (
                    <>
                      <DollarSign className="size-3" aria-hidden />
                      {s.cost.toFixed(2)}
                    </>
                  )}
                </span>
              )}
              {s.goalieSpots !== null && (
                <span className="inline-flex items-center gap-1">
                  <ShieldHalf className="size-3" aria-hidden />
                  Goalies {s.goaliesRegistered ?? "?"}/{s.goalieSpots}
                  {s.isGoalieFree && <span className="font-semibold text-emerald-700">· free</span>}
                </span>
              )}
              {s.source !== "schedule" && s.source !== "special_schedule" && s.totalSpots > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Users className="size-3" aria-hidden />
                  {s.totalSpots - s.openSpots}/{s.totalSpots}
                </span>
              )}
            </div>

            {isSpecial ? (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-xs font-medium text-amber-800">
                  ✨ Special schedule ice time. Sourced from facility notice. Pay at arena office.
                </p>
                {s.facilitySlug === "poirier" && (
                  <Link
                    href="/schedules/coquitlam-poirier"
                    className="text-[11px] font-bold text-amber-900 underline underline-offset-2 hover:text-amber-950"
                  >
                    View Full Poirier Schedule Table
                  </Link>
                )}
              </div>
            ) : isWalkIn ? (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-xs font-medium text-slate-700">
                  First-come, first-served at the front desk. No online reservation required.
                </p>
                {s.facilitySlug === "poirier" && (
                  <Link
                    href="/schedules/coquitlam-poirier"
                    className="text-[11px] font-bold text-teal-800 underline underline-offset-2 hover:text-teal-950"
                  >
                    View Full Poirier Schedule Table
                  </Link>
                )}
              </div>
            ) : isWinterIcePalace ? (
              <p className="text-xs font-medium text-emerald-800">
                72-hr advance online registration required ($5.25/person; free with Surrey Annual Pass). Skate rentals $3.75 · Helmets $2.00 (mandatory 12 &amp; under).
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
            <CapacityChip s={s} freshness={freshness} syncDelayed={syncDelayed} />
            {isSpecial ? (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 cursor-pointer"
              >
                <Info className="size-3.5" aria-hidden />
                Session Info
              </button>
            ) : isWalkIn ? (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 cursor-pointer"
              >
                Session Details
                <Info className="size-3.5" aria-hidden />
              </button>
            ) : full ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAlertModalOpen(true)}
                  className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 cursor-pointer"
                >
                  <Bell className="size-3.5" aria-hidden />
                  Spot Drop Alert
                </button>
                <a
                  href={destinationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackOutboundBooking({
                      facilitySlug: s.facilitySlug,
                      category: s.category,
                      municipality: s.municipality,
                      bookingUrl: destinationUrl,
                      buttonType: s.bookingPlatform === "canlan" ? "register" : "book_city_site",
                    })
                  }
                  className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-800 shadow-sm transition hover:bg-slate-200 focus:outline-none cursor-pointer"
                  title="Open booking site"
                >
                  Waitlist
                  <ExternalLink className="size-3" aria-hidden />
                </a>
              </div>
            ) : (
              <a
                href={destinationUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackOutboundBooking({
                    facilitySlug: s.facilitySlug,
                    category: s.category,
                    municipality: s.municipality,
                    bookingUrl: destinationUrl,
                    buttonType,
                  })
                }
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ice-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-ice-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ice-500 focus-visible:ring-offset-2"
              >
                {cta}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-2 text-xs font-medium text-slate-600">
          <p className="inline-flex items-center gap-1.5" suppressHydrationWarning>
            {isSpecial ? (
              "⭐ Special Schedule · Offline Notice"
            ) : s.source === "schedule" ? (
              "Published schedule"
            ) : (
              <>
                <span className={`size-1.5 rounded-full ${freshness.dotClass}`} aria-hidden />
                <span>{freshness.label || (relUpdated ? `Synced ${relUpdated}` : "Awaiting sync")}</span>
              </>
            )}
          </p>
          <div className="flex items-center gap-3">
            <AddToCalendarMenu session={s} variant="compact" />
            <button
              type="button"
              onClick={handleShare}
              className={`inline-flex min-h-[44px] items-center gap-1 text-xs transition cursor-pointer ${
                copied ? "text-emerald-700 font-semibold" : "text-slate-600 hover:text-ice-700"
              }`}
              title="Share this session"
              aria-label={copied ? "Session link copied to clipboard" : `Share ${s.rawTitle}`}
            >
              <Share className="size-3.5" aria-hidden />
              <span>{copied ? "✓ Copied" : "Share"}</span>
            </button>
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1 text-xs text-slate-600 hover:text-amber-700 transition cursor-pointer"
              title="Report an issue with this session"
              aria-label={`Report an issue with ${s.rawTitle}`}
            >
              <Flag className="size-3.5" aria-hidden />
              <span>Report issue</span>
            </button>
          </div>
        </div>
      </article>

      <SessionDetailsModal session={s} isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      <SpotAlertModal session={s} isOpen={alertModalOpen} onClose={() => setAlertModalOpen(false)} />
      <ReportIssueModal session={s} isOpen={reportModalOpen} onClose={() => setReportModalOpen(false)} />
    </>
  );
}
