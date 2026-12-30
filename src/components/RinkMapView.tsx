"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  Check,
} from "lucide-react";
import { CATEGORY_SHORT, type Category } from "@/lib/domain";
import { FACILITY_CONTACTS, getFacilitySheets } from "@/lib/facilities";
import type { FeedPayload, SessionDTO } from "@/lib/queries";
import { allowsCoaches, hasGoalieNeeded } from "@/lib/sessions";
import {
  addDaysYmd,
  formatDayHeading,
  formatDayNumber,
  formatTimeRange,
  localHour,
  localYmd,
  shortDow,
  weekendDays,
} from "@/lib/time";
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
type MapDateMode = "today" | "tomorrow" | "weekend" | "week";

const REFRESH_MS = 300_000;

const CATEGORY_PILLS: { value: MapCategoryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "public_skate", label: "Public Skate" },
  { value: "hockey_dropin", label: "Drop-in Hockey" },
  { value: "stick_and_puck", label: "Stick & Puck" },
  { value: "figure_buyon", label: "Figure Skating" },
];

const DATE_HORIZON_PILLS: { value: MapDateMode; label: string }[] = [
  { value: "week", label: "Next 7 Days" },
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "weekend", label: "This Weekend" },
];

interface RinkMapViewProps {
  initialFeed: FeedPayload;
}

export function RinkMapView({ initialFeed }: RinkMapViewProps) {
  const [feed, setFeed] = useState<FeedPayload>(initialFeed);
  const [nowMs, setNowMs] = useState(() => new Date(initialFeed.generatedAt).getTime());

  const [selectedCategory, setSelectedCategory] = useState<MapCategoryFilter>("all");
  const [dateMode, setDateMode] = useState<MapDateMode>("week");
  const [selectedWeekDayYmd, setSelectedWeekDayYmd] = useState<string | null>(null);
  const [openSpotsOnly, setOpenSpotsOnly] = useState(false);
  const [coachesAllowedOnly, setCoachesAllowedOnly] = useState(false);
  const [goaliesNeededOnly, setGoaliesNeededOnly] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const refreshFeed = useCallback(async () => {
    try {
      const res = await fetch("/api/sessions", {
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const nextFeed: FeedPayload = await res.json();
        setFeed(nextFeed);
      }
    } catch (err) {
      console.warn("Map feed refresh failed:", err);
    } finally {
      setNowMs(Date.now());
    }
  }, []);

  useEffect(() => {
    setNowMs(Date.now());
    void refreshFeed();
    const tick = setInterval(() => setNowMs(Date.now()), 30_000);
    const poll = setInterval(() => {
      if (!document.hidden) void refreshFeed();
    }, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshFeed();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshFeed]);

  // Reset contextual sub-filters when switching away from their category
  useEffect(() => {
    if (selectedCategory !== "figure_buyon") setCoachesAllowedOnly(false);
    if (selectedCategory !== "hockey_dropin") setGoaliesNeededOnly(false);
  }, [selectedCategory]);

  // Reset single-day chip when leaving Next 7 Days
  useEffect(() => {
    if (dateMode !== "week") setSelectedWeekDayYmd(null);
  }, [dateMode]);

  const todayYmd = useMemo(() => localYmd(new Date(nowMs)), [nowMs]);
  const tomorrowYmd = useMemo(() => addDaysYmd(todayYmd, 1), [todayYmd]);
  const weekDays = useMemo(
    () => [0, 1, 2, 3, 4, 5, 6].map((i) => addDaysYmd(todayYmd, i)),
    [todayYmd],
  );

  const selectedDays = useMemo<string[]>(() => {
    switch (dateMode) {
      case "today":
        return [todayYmd];
      case "tomorrow":
        return [tomorrowYmd];
      case "weekend":
        return weekendDays(todayYmd);
      case "week":
        return selectedWeekDayYmd ? [selectedWeekDayYmd] : weekDays;
    }
  }, [dateMode, todayYmd, tomorrowYmd, selectedWeekDayYmd, weekDays]);

  const selectedDaySet = useMemo(() => new Set(selectedDays), [selectedDays]);

  const todayRemainingCount = useMemo(
    () =>
      feed.sessions.filter(
        (s) => new Date(s.endTime).getTime() > nowMs && localYmd(s.startTime) === todayYmd,
      ).length,
    [feed.sessions, nowMs, todayYmd],
  );

  const isLateEveningNoToday = localHour(new Date(nowMs)) >= 21 && todayRemainingCount === 0;

  const filteredSessions = useMemo(() => {
    return feed.sessions.filter((s) => {
      if (new Date(s.endTime).getTime() <= nowMs) return false;
      if (!selectedDaySet.has(localYmd(s.startTime))) return false;
      if (selectedCategory !== "all" && s.category !== selectedCategory) return false;
      if (openSpotsOnly && !(Boolean(s.is_walkin) || s.openSpots > 0)) return false;
      if (selectedCategory === "figure_buyon" && coachesAllowedOnly && allowsCoaches(s) !== true) {
        return false;
      }
      if (selectedCategory === "hockey_dropin" && goaliesNeededOnly && !hasGoalieNeeded(s)) {
        return false;
      }
      return true;
    });
  }, [
    feed.sessions,
    nowMs,
    selectedDaySet,
    selectedCategory,
    openSpotsOnly,
    coachesAllowedOnly,
    goaliesNeededOnly,
  ]);

  const pins: MapPinData[] = useMemo(() => {
    const byFacility = new Map<string, SessionDTO[]>();
    for (const s of filteredSessions) {
      const list = byFacility.get(s.facilitySlug);
      if (list) list.push(s);
      else byFacility.set(s.facilitySlug, [s]);
    }

    return Object.values(FACILITY_CONTACTS)
      .filter((f) => (f.region ?? "metro-vancouver") === "metro-vancouver")
      .map((facility) => {
      const sessions = byFacility.get(facility.slug) ?? [];
      const hasGoalieOpen = sessions.some((s) => hasGoalieNeeded(s));
      const hasBuyonOpen = sessions.some((s) => s.category === "figure_buyon");

      return {
        facility,
        sessionCount: sessions.length,
        hasGoalieOpen,
        hasBuyonOpen,
      };
    });
  }, [filteredSessions]);

  const selectedFacility = selectedSlug ? FACILITY_CONTACTS[selectedSlug] : null;
  const selectedSheets = selectedSlug ? getFacilitySheets(selectedSlug) : undefined;

  const selectedFacilitySessions = useMemo(() => {
    if (!selectedSlug) return [];
    return filteredSessions.filter((s) => s.facilitySlug === selectedSlug);
  }, [filteredSessions, selectedSlug]);

  const selectedFacilitySessionsByDay = useMemo(() => {
    const groups: { ymd: string; label: string; sessions: SessionDTO[] }[] = [];
    const byDay = new Map<string, SessionDTO[]>();
    for (const s of selectedFacilitySessions) {
      const ymd = localYmd(s.startTime);
      const list = byDay.get(ymd);
      if (list) list.push(s);
      else byDay.set(ymd, [s]);
    }
    for (const [ymd, sessions] of byDay.entries()) {
      const label =
        ymd === todayYmd
          ? "Today"
          : ymd === tomorrowYmd
            ? "Tomorrow"
            : formatDayHeading(sessions[0].startTime);
      groups.push({ ymd, label, sessions });
    }
    return groups;
  }, [selectedFacilitySessions, todayYmd, tomorrowYmd]);

  const totalMatchingSessions = filteredSessions.length;
  const activeArenaCount = useMemo(
    () => pins.filter((p) => p.sessionCount > 0).length,
    [pins],
  );

  const timeframeLabel = useMemo(() => {
    if (dateMode === "today") return "Today";
    if (dateMode === "tomorrow") return "Tomorrow";
    if (dateMode === "weekend") return "This Weekend";
    if (selectedWeekDayYmd) {
      const dt = new Date(`${selectedWeekDayYmd}T12:00:00Z`);
      return `${shortDow(dt)} ${formatDayNumber(dt)}`;
    }
    return "Next 7 Days";
  }, [dateMode, selectedWeekDayYmd]);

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
            <span
              className={`size-2 rounded-full ${totalMatchingSessions > 0 ? "bg-emerald-400" : "bg-slate-500"}`}
              aria-hidden
            />
            <span>
              <strong className="text-white tabular-nums">{totalMatchingSessions}</strong>{" "}
              {totalMatchingSessions === 1 ? "session" : "sessions"} ({timeframeLabel}) across{" "}
              <strong className="text-white tabular-nums">{activeArenaCount}</strong>{" "}
              {activeArenaCount === 1 ? "arena" : "arenas"}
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
          className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pb-2"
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
              Available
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

        {/* Date Horizon & Contextual Sub-Filters Strip */}
        <div
          role="group"
          aria-label="Filter map pins by date horizon and availability"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pb-2.5"
        >
          {DATE_HORIZON_PILLS.map((pill) => {
            const active = dateMode === pill.value;
            return (
              <button
                key={pill.value}
                type="button"
                onClick={() => setDateMode(pill.value)}
                aria-pressed={active}
                className={`inline-flex min-h-[34px] shrink-0 items-center rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-white text-slate-900 shadow-sm"
                    : "bg-slate-800/80 text-slate-300 ring-1 ring-slate-700/80 hover:bg-slate-700 hover:text-white"
                }`}
              >
                {pill.label}
              </button>
            );
          })}

          <span className="h-5 w-px shrink-0 bg-slate-700/80" aria-hidden />

          <button
            type="button"
            onClick={() => setOpenSpotsOnly((prev) => !prev)}
            aria-pressed={openSpotsOnly}
            className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
              openSpotsOnly
                ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/60"
                : "bg-slate-800/80 text-slate-300 ring-1 ring-slate-700/80 hover:bg-slate-700 hover:text-white"
            }`}
          >
            {openSpotsOnly && <Check className="size-3.5" aria-hidden />}
            <span>Open Spots Only</span>
          </button>

          {selectedCategory === "figure_buyon" && (
            <button
              type="button"
              onClick={() => setCoachesAllowedOnly((prev) => !prev)}
              aria-pressed={coachesAllowedOnly}
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
                coachesAllowedOnly
                  ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/60"
                  : "bg-slate-800/80 text-slate-300 ring-1 ring-slate-700/80 hover:bg-slate-700 hover:text-white"
              }`}
            >
              <span aria-hidden>🎓</span>
              <span>Coaches Allowed</span>
            </button>
          )}

          {selectedCategory === "hockey_dropin" && (
            <button
              type="button"
              onClick={() => setGoaliesNeededOnly((prev) => !prev)}
              aria-pressed={goaliesNeededOnly}
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
                goaliesNeededOnly
                  ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/60"
                  : "bg-slate-800/80 text-slate-300 ring-1 ring-slate-700/80 hover:bg-slate-700 hover:text-white"
              }`}
            >
              <span aria-hidden>🥅</span>
              <span>Goalies Needed</span>
            </button>
          )}
        </div>

        {/* Optional Single-Day Chips when Next 7 Days is active */}
        {dateMode === "week" && (
          <div
            role="group"
            aria-label="Filter by specific day in the next 7 days"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-slate-800/80 px-4 py-2"
          >
            <button
              type="button"
              onClick={() => setSelectedWeekDayYmd(null)}
              aria-pressed={selectedWeekDayYmd === null}
              className={`inline-flex min-h-[30px] shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold transition cursor-pointer ${
                selectedWeekDayYmd === null
                  ? "bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/60"
                  : "bg-slate-800/70 text-slate-300 ring-1 ring-slate-700/70 hover:bg-slate-700"
              }`}
            >
              All 7 Days
            </button>
            {weekDays.map((ymd) => {
              const dt = new Date(`${ymd}T12:00:00Z`);
              const active = selectedWeekDayYmd === ymd;
              return (
                <button
                  key={ymd}
                  type="button"
                  onClick={() => setSelectedWeekDayYmd(active ? null : ymd)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? "bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/60"
                      : "bg-slate-800/70 text-slate-300 ring-1 ring-slate-700/70 hover:bg-slate-700"
                  }`}
                >
                  <span>{shortDow(dt)}</span>
                  <span className="tabular-nums opacity-80">{formatDayNumber(dt)}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Late evening suggestion when user manually selects Today after 9 PM with 0 remaining */}
        {dateMode === "today" && isLateEveningNoToday && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 bg-slate-900 px-4 py-1.5 text-xs text-slate-300">
            <span>No sessions remaining tonight.</span>
            <button
              type="button"
              onClick={() => setDateMode("tomorrow")}
              className="font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              Switch to Tomorrow →
            </button>
          </div>
        )}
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
            aria-label={`${selectedFacility.name} sessions for ${timeframeLabel}`}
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
                <span>
                  {selectedFacilitySessions.length}{" "}
                  {selectedFacilitySessions.length === 1 ? "Session" : "Sessions"} · {timeframeLabel}
                </span>
                {selectedCategory !== "all" && (
                  <span className="text-ice-400">{CATEGORY_SHORT[selectedCategory]}</span>
                )}
              </div>

              {selectedFacilitySessions.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                  No sessions found for {timeframeLabel} with the active filters at{" "}
                  {selectedFacility.name}.
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedFacilitySessionsByDay.map((group) => (
                    <div key={group.ymd} className="space-y-1.5">
                      <h2 className="sticky top-0 z-10 bg-slate-900/95 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 backdrop-blur-xs">
                        {group.label}
                      </h2>
                      <ul className="space-y-2">
                        {group.sessions.map((session) => {
                          const goalieNeeded = hasGoalieNeeded(session);
                          const coachPolicy =
                            session.category === "figure_buyon" ? allowsCoaches(session) : null;
                          const isWalkIn = Boolean(session.is_walkin);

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
                                  {coachPolicy === true && (
                                    <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-sky-300 ring-1 ring-sky-500/30">
                                      Coaches Allowed
                                    </span>
                                  )}
                                  {coachPolicy === false && (
                                    <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-rose-300 ring-1 ring-rose-500/30">
                                      No Coaches
                                    </span>
                                  )}
                                </div>

                                {session.bookingUrl ? (
                                  <a
                                    href={session.bookingUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-ice-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-ice-500 transition"
                                  >
                                    {isWalkIn ? "Info" : "Book"}
                                    <ExternalLink className="size-3" aria-hidden />
                                  </a>
                                ) : (
                                  <Link
                                    href={`/rinks/${selectedFacility.slug}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition"
                                  >
                                    Details
                                    <ArrowRight className="size-3" aria-hidden />
                                  </Link>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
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
