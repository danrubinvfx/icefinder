"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Snowflake,
  List,
  X,
  ExternalLink,
  MapPin,
  Clock,
  ArrowRight,
  Users,
} from "lucide-react";
import { CATEGORY_SHORT, type Category } from "@/lib/domain";
import { FACILITY_CONTACTS, getFacilitySheets } from "@/lib/facilities";
import type { FeedPayload, SessionDTO } from "@/lib/queries";
import { hasGoalieNeeded } from "@/lib/sessions";
import { formatDayHeading, formatTimeRange, localYmd } from "@/lib/time";
import type { MapPinData } from "./RinkLeafletMap";

const RinkLeafletMap = dynamic(() => import("./RinkLeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-slate-950 text-sm font-medium text-slate-300">
      Loading interactive Metro Vancouver rink map...
    </div>
  ),
});

type MapCategoryFilter = "all" | Category;

const CATEGORY_PILLS: { value: MapCategoryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "public_skate", label: "Public Skate" },
  { value: "hockey_dropin", label: "Drop-in Hockey" },
  { value: "stick_and_puck", label: "Stick & Puck" },
  { value: "figure_buyon", label: "Figure Skating" },
];

interface RinkMapViewProps {
  initialFeed: FeedPayload;
}

export function RinkMapView({ initialFeed }: RinkMapViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<MapCategoryFilter>("all");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const nowMs = useMemo(() => new Date(initialFeed.generatedAt).getTime(), [initialFeed.generatedAt]);
  const todayYmd = useMemo(() => localYmd(new Date(nowMs)), [nowMs]);

  const filteredSessions = useMemo(() => {
    return initialFeed.sessions.filter((s) => {
      if (new Date(s.endTime).getTime() <= nowMs) return false;
      if (selectedCategory !== "all" && s.category !== selectedCategory) return false;
      return true;
    });
  }, [initialFeed.sessions, nowMs, selectedCategory]);

  const pins: MapPinData[] = useMemo(() => {
    const byFacility = new Map<string, SessionDTO[]>();
    for (const s of filteredSessions) {
      const list = byFacility.get(s.facilitySlug);
      if (list) list.push(s);
      else byFacility.set(s.facilitySlug, [s]);
    }

    return Object.values(FACILITY_CONTACTS).map((facility) => {
      const sessions = byFacility.get(facility.slug) ?? [];
      const openToday = sessions.filter((s) => {
        if (localYmd(s.startTime) !== todayYmd) return false;
        return s.openSpots > 0 || Boolean(s.is_walkin);
      });

      const hasGoalieOpen = openToday.some((s) => hasGoalieNeeded(s));
      const hasBuyonOpen = openToday.some((s) => s.category === "figure_buyon");

      return {
        facility,
        openTodayCount: openToday.length,
        hasGoalieOpen,
        hasBuyonOpen,
      };
    });
  }, [filteredSessions, todayYmd]);

  const selectedFacility = selectedSlug ? FACILITY_CONTACTS[selectedSlug] : null;
  const selectedSheets = selectedSlug ? getFacilitySheets(selectedSlug) : undefined;

  const selectedNext5Sessions = useMemo(() => {
    if (!selectedSlug) return [];
    return filteredSessions
      .filter((s) => s.facilitySlug === selectedSlug)
      .slice(0, 5);
  }, [filteredSessions, selectedSlug]);

  const totalOpenToday = useMemo(
    () => pins.reduce((acc, p) => acc + p.openTodayCount, 0),
    [pins],
  );

  return (
    <div className="flex h-dvh flex-col bg-slate-950 text-slate-100">
      {/* Top Map Header */}
      <header className="z-30 border-b border-slate-800 bg-slate-900/95 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2"
            aria-label="IceFinder home"
          >
            <span className="grid size-8 place-items-center rounded-xl bg-ice-600 text-white shadow-sm">
              <Snowflake className="size-4.5" aria-hidden />
            </span>
            <div className="leading-tight">
              <span className="text-base font-extrabold tracking-tight text-white">
                IceFinder
              </span>
              <span className="ml-1.5 hidden text-xs font-semibold text-slate-400 sm:inline">
                Rink Map
              </span>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-2 rounded-full bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-300">
            <span className="size-2 rounded-full bg-emerald-400" aria-hidden />
            <span>
              <strong className="text-white tabular-nums">{totalOpenToday}</strong> open sessions today across{" "}
              <strong className="text-white">{pins.length}</strong> arenas
            </span>
          </div>

          <div className="flex-1" />

          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-semibold text-slate-900 shadow-xs hover:bg-slate-100 transition"
          >
            <List className="size-3.5 text-ice-600" aria-hidden />
            <span>List View</span>
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div
          role="group"
          aria-label="Filter map pins by discipline"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pb-2.5"
        >
          {CATEGORY_PILLS.map((pill) => {
            const active = selectedCategory === pill.value;
            return (
              <button
                key={pill.value}
                type="button"
                onClick={() => setSelectedCategory(pill.value)}
                aria-pressed={active}
                className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full px-3.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-ice-500 text-white shadow-sm"
                    : "bg-slate-800 text-slate-300 ring-1 ring-slate-700 hover:bg-slate-700 hover:text-white"
                }`}
              >
                {pill.label}
              </button>
            );
          })}

          {/* Legend */}
          <div className="ml-auto hidden lg:flex items-center gap-3 pl-4 text-[11px] text-slate-400 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-emerald-500" aria-hidden />
              Open Today
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-amber-500" aria-hidden />
              Goalie Needed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-sky-500" aria-hidden />
              Figure Buy-on
            </span>
          </div>
        </div>
      </header>

      {/* Main Map Canvas + Drawer */}
      <div className="relative flex-1 overflow-hidden">
        <RinkLeafletMap
          pins={pins}
          selectedSlug={selectedSlug}
          onSelectFacility={(slug) => setSelectedSlug(slug)}
        />

        {/* Slide-up (mobile) / Side Drawer (desktop) for selected arena */}
        {selectedFacility && (
          <aside
            aria-label={`${selectedFacility.name} upcoming sessions`}
            className="absolute inset-x-0 bottom-0 z-[500] max-h-[65dvh] overflow-y-auto rounded-t-2xl border-t border-slate-700/80 bg-slate-900/95 p-4 shadow-2xl backdrop-blur-md md:inset-x-auto md:left-4 md:top-4 md:bottom-4 md:max-h-none md:w-96 md:rounded-2xl md:border"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-ice-500/20 px-2 py-0.5 text-[11px] font-semibold text-ice-300 ring-1 ring-ice-500/30">
                    <MapPin className="size-3" aria-hidden />
                    {selectedFacility.municipality}
                  </span>
                  {selectedSheets !== undefined && (
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                      {selectedSheets} {selectedSheets === 1 ? "Sheet" : "Sheets"}
                    </span>
                  )}
                </div>
                <h1 className="mt-1.5 text-base font-extrabold text-white">
                  {selectedFacility.name}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSlug(null)}
                aria-label="Close arena drawer"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="size-4.5" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>Next {Math.min(5, selectedNext5Sessions.length)} Upcoming Sessions</span>
                {selectedCategory !== "all" && (
                  <span className="text-ice-400">{CATEGORY_SHORT[selectedCategory]}</span>
                )}
              </div>

              {selectedNext5Sessions.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                  No upcoming sessions found for this filter at {selectedFacility.name}.
                </div>
              ) : (
                <ul className="space-y-2">
                  {selectedNext5Sessions.map((session) => {
                    const goalieNeeded = hasGoalieNeeded(session);
                    const isWalkIn = Boolean(session.is_walkin);
                    const isToday = localYmd(session.startTime) === todayYmd;

                    return (
                      <li
                        key={session.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-white">
                              {session.rawTitle}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                              <Clock className="size-3 shrink-0" aria-hidden />
                              <span>
                                {isToday ? "Today" : formatDayHeading(session.startTime)} ·{" "}
                                {formatTimeRange(session.startTime, session.endTime)}
                              </span>
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                            {CATEGORY_SHORT[session.category]}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                                session.openSpots > 0
                                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                                  : isWalkIn
                                  ? "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              <Users className="size-3" aria-hidden />
                              {session.openSpots > 0
                                ? `${session.openSpots} open`
                                : isWalkIn
                                ? "Drop-in"
                                : "Full"}
                            </span>
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-slate-300">
                              {isWalkIn ? "Walk-in" : "Pre-book"}
                            </span>
                            {goalieNeeded && (
                              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-amber-300 ring-1 ring-amber-500/30">
                                Goalie Needed
                              </span>
                            )}
                          </div>

                          {session.bookingUrl && (
                            <a
                              href={session.bookingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-ice-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-ice-500 transition"
                            >
                              Book
                              <ExternalLink className="size-3" aria-hidden />
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800">
              <Link
                href={`/rinks/${selectedFacility.slug}`}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-100 transition"
              >
                <span>View Full {selectedFacility.name} Schedule</span>
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
