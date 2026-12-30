"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, MapPin, MapPinPlus, SearchX, Building2, Phone, Layers, ExternalLink, Navigation, SlidersHorizontal, RefreshCw } from "lucide-react";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  MUNICIPALITIES,
  TIMEZONE,
  WINTER_ICE_PALACE_END,
  WINTER_ICE_PALACE_START,
  matchesMunicipalityFilter,
  municipalityToTab,
  type Category,
  type Municipality,
  type Region,
} from "@/lib/domain";
import { SURREY_PERFECTMIND_SKATING_CALENDAR_URL } from "@/lib/links";
import type { FeedPayload, ProviderKey, SessionDTO } from "@/lib/queries";
import { FACILITY_CONTACTS, type SkateSharpeningInfo } from "@/lib/facilities";
import { calculateDistanceKm } from "@/lib/geo";
import { useUserLocation } from "@/hooks/useUserLocation";
import {
  addDaysYmd,
  formatDayHeading,
  formatDayNumber,
  formatTime,
  localYmd,
  relativeTime,
  shortDow,
  weekendDays,
} from "@/lib/time";
import { SessionCard, hasGoalieNeeded, isGoalieFree, allowsCoaches } from "./SessionCard";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { RequestRinkModal } from "./RequestRinkModal";
import { TrainingResourcesCard } from "./TrainingResourcesCard";
import { WinterBreakBanner } from "./WinterBreakBanner";
import { LAST_CATEGORY_KEY, useFavoriteRinks } from "@/lib/favorites";

type DateMode = "today" | "tomorrow" | "3days" | "week" | "weekend" | "pick";
type CategoryFilter = "all" | Category;

const REFRESH_MS = 300_000;
const STALE_SYNC_MS = 2 * 3_600_000; // 2 hours
const OTTAWA_STALE_SYNC_MIN = 390; // 6.5 hours (matches 6h sync-ottawa.yml cadence)

function providerForPlatform(platform: string): ProviderKey | null {
  if (platform === "activenet") return "activenet";
  if (platform === "perfectmind") return "perfectmind";
  if (platform === "canlan" || platform === "daysmart") return "daysmart";
  return null;
}

function Pill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ice-500 cursor-pointer ${
        active ? "bg-ice-900 text-white shadow-sm" : "bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100"
      }`}
    >
      {children}
      {count !== undefined && (
        <span
          className={`min-w-5 rounded-full px-1.5 text-center text-[11px] tabular-nums ${
            active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700 font-bold"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  icon,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex min-h-[48px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-2 pr-4 text-sm font-semibold ring-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ice-500 cursor-pointer ${
        checked ? "bg-emerald-50 text-emerald-800 ring-emerald-300" : "bg-white text-slate-800 ring-slate-300 hover:bg-slate-100"
      }`}
    >
      <span className={`relative h-6 w-10 rounded-full transition ${checked ? "bg-emerald-500" : "bg-slate-300"}`} aria-hidden>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {icon}
      {label}
    </button>
  );
}

export interface FacilityHeaderInfo {
  name: string;
  address: string;
  phone: string;
  sheets?: number;
  isOutdoor?: boolean;
  scheduleUrl?: string;
  municipality: string;
  sharpening?: SkateSharpeningInfo;
}

interface OutdoorRinkSummary {
  seasonLabel: string;
  decemberHours: string;
  holidayOrCleaningLabel: string;
  holidayOrCleaningDetails: string;
  rentalRates: string;
  statusLabel: string;
}

const OUTDOOR_RINK_SUMMARIES: Record<string, OutdoorRinkSummary> = {
  "robson-square": {
    seasonLabel: "Nov 30, 2026 – Feb 28, 2027",
    decemberHours: "Daily 9:00 AM – 9:00 PM (weather permitting).",
    holidayOrCleaningLabel: "Holiday Exceptions (Dec 24 – Jan 1)",
    holidayOrCleaningDetails:
      "Dec 24 (Christmas Eve): 9:00 AM – 5:00 PM · Dec 25 (Christmas Day): 12:00 PM – 5:00 PM · Dec 26, Dec 31 & Jan 1: 9:00 AM – 9:00 PM.",
    rentalRates:
      "Free admission for all ages. On-site skate & helmet rentals are available at the plaza counter.",
    statusLabel: "Robson Square Official Status & Weather Hotline",
  },
  "shipyards-skate-plaza": {
    seasonLabel: "Nov 27, 2026 – Feb 28, 2027",
    decemberHours:
      "Dec weekdays (Mon–Fri): 10:00 AM – 8:00 PM · Weekends & Jan–Feb daily: 12:00 PM – 8:00 PM.",
    holidayOrCleaningLabel: "Zamboni Ice-Cleaning Closures",
    holidayOrCleaningDetails:
      "30-minute ice cleaning breaks daily at 1:30 PM, 3:30 PM, and 5:30 PM (plus 11:30 AM on December weekdays).",
    rentalRates:
      "Free admission (helmets mandatory for ages 12 & under). Skate rentals: $8.00 adults / $5.50 kids until 7:30 PM; free helmets & skate aids available.",
    statusLabel: "City of North Vancouver Plaza Status & Weather Hotline",
  },
};

export interface NearbyArenaItem {
  slug: string;
  name: string;
  municipality: string;
  distanceKm: number;
  openSessions48h: number;
}

interface IceFinderAppProps {
  initialFeed: FeedPayload;
  region?: Region;
  timezone?: string;
  initialMunicipality?: Municipality;
  initialCategory?: CategoryFilter;
  initialFacility?: string;
  initialDateMode?: DateMode;
  facilityInfo?: FacilityHeaderInfo;
  nearbyArenas?: NearbyArenaItem[];
  seoTitle?: string;
  seoDescription?: string;
  showWinterBreakBanner?: boolean;
}

export function IceFinderApp({
  initialFeed,
  region = "metro-vancouver",
  timezone = TIMEZONE,
  initialMunicipality,
  initialCategory,
  initialFacility,
  initialDateMode,
  facilityInfo,
  nearbyArenas,
  seoTitle,
  seoDescription,
  showWinterBreakBanner = false,
}: IceFinderAppProps) {
  const [feed, setFeed] = useState(initialFeed);
  // `now` starts at the server render time so the first client render matches SSR exactly.
  const [now, setNow] = useState(() => new Date(initialFeed.generatedAt).getTime());
  const [mounted, setMounted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [municipality, setMunicipality] = useState<Municipality>(
    initialMunicipality ?? "All Metro Van",
  );
  const [dateMode, setDateMode] = useState<DateMode>(initialDateMode ?? "today");
  const [pickedDate, setPickedDate] = useState<string>("");
  const [category, setCategory] = useState<CategoryFilter>(initialCategory ?? "all");
  const [openOnly, setOpenOnly] = useState(false);
  const [goalieOnly, setGoalieOnly] = useState(false);
  const [coachesOnly, setCoachesOnly] = useState(false);
  const [facility, setFacility] = useState<string>(initialFacility ?? "all");
  const dateInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const [toast, setToast] = useState<string | null>(null);
  const [requestRinkOpen, setRequestRinkOpen] = useState(false);
  const [myRinksOnly, setMyRinksOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const { favoriteRinks, isFavorite, toggleFavorite } = useFavoriteRinks();
  const {
    location: userLocation,
    sortByDistance,
    loading: locationLoading,
    error: locationError,
    toggleSortByDistance,
    clearLocation,
  } = useUserLocation();

  const sessionsApiUrl = region === "ottawa" ? "/api/sessions/ottawa" : "/api/sessions";

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      router.refresh();
      const res = await fetch(sessionsApiUrl, {
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const nextFeed = await res.json();
        setFeed(nextFeed);
      }
    } catch (err) {
      console.warn("Manual refresh fallback:", err);
    } finally {
      setRefreshing(false);
      setNow(Date.now());
    }
  }, [router, sessionsApiUrl]);

  const handleManualRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      if (region !== "ottawa") {
        const syncRes = await fetch("/api/sync/manual", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(120_000),
        });
        const data = await syncRes.json();
        if (data.status === "cached") {
          setToast("Already up to date");
        } else if (data.status === "refreshed") {
          setToast("Live sweep complete");
        }
        setTimeout(() => setToast(null), 2500);
      }

      // Re-fetch sessions to update UI
      const res = await fetch(sessionsApiUrl, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const nextFeed = await res.json();
        setFeed(nextFeed);
      }
      router.refresh();
    } catch (err) {
      console.warn("Manual refresh failed:", err);
      setToast("Refresh failed");
      setTimeout(() => setToast(null), 2500);
    } finally {
      setRefreshing(false);
      setNow(Date.now());
    }
  }, [refreshing, router, region, sessionsApiUrl]);

  useEffect(() => {
    setMounted(true);
    setNow(Date.now());
    try {
      const params = new URLSearchParams(window.location.search);
      const urlCategory = params.get("category");
      const isValidCat = (v: string | null): v is CategoryFilter =>
        v === "all" || (v !== null && (CATEGORIES as readonly string[]).includes(v));
      if (isValidCat(urlCategory)) {
        setCategory(urlCategory);
      } else if (!initialCategory) {
        const saved = window.localStorage.getItem(LAST_CATEGORY_KEY);
        if (isValidCat(saved)) {
          setCategory(saved);
        }
      }
    } catch {
      // ignore storage / URL errors
    }
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    const poll = setInterval(() => {
      if (!document.hidden) void refresh();
    }, REFRESH_MS);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, initialCategory]);

  const today = localYmd(new Date(now), timezone);
  const selectedDays = useMemo<string[]>(() => {
    switch (dateMode) {
      case "today":
        return [today];
      case "tomorrow":
        return [addDaysYmd(today, 1)];
      case "3days":
        return [0, 1, 2].map((i) => addDaysYmd(today, i));
      case "week":
        return [0, 1, 2, 3, 4, 5, 6].map((i) => addDaysYmd(today, i));
      case "weekend":
        return weekendDays(today, timezone);
      case "pick":
        return pickedDate ? [pickedDate] : [today];
    }
  }, [dateMode, pickedDate, today, timezone]);

  const effectiveDays = useMemo<string[]>(() => {
    if (myRinksOnly) {
      return [0, 1, 2, 3, 4, 5, 6].map((i) => addDaysYmd(today, i));
    }
    return selectedDays;
  }, [myRinksOnly, today, selectedDays]);

  const handleSelectCategory = useCallback((next: CategoryFilter) => {
    setCategory(next);
    try {
      window.localStorage.setItem(LAST_CATEGORY_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleMyRinks = useCallback(() => {
    setMyRinksOnly((prev) => {
      const next = !prev;
      if (next) {
        setDateMode("week");
        setMunicipality("All Metro Van");
        setFacility("all");
      }
      return next;
    });
  }, []);
  // Pre-index day key once per feed so filter toggles are O(n) with no date parsing.
  const indexed = useMemo(
    () => feed.sessions.map((s) => ({ s, day: localYmd(s.startTime, timezone), endMs: new Date(s.endTime).getTime() })),
    [feed.sessions, timezone],
  );

  const availableFacilities = useMemo(() => {
    if (municipality === "All Metro Van") return feed.facilities;
    return feed.facilities.filter((f) => matchesMunicipalityFilter(f.municipality, municipality));
  }, [feed.facilities, municipality]);

  // Automatically reset coachesOnly when switching away from figure_buyon
  useEffect(() => {
    if (category !== "figure_buyon") {
      setCoachesOnly(false);
    }
  }, [category]);

  // If active facility is not in current municipality, reset facility to "all"
  useEffect(() => {
    if (facility !== "all" && !availableFacilities.some((f) => f.slug === facility)) {
      setFacility("all");
    }
  }, [municipality, facility, availableFacilities]);

  const municipalityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of MUNICIPALITIES) counts[m] = 0;
    const days = new Set(selectedDays);
    for (const { s, day, endMs } of indexed) {
      if (days.has(day) && endMs > now) {
        counts["All Metro Van"] = (counts["All Metro Van"] || 0) + 1;
        for (const m of MUNICIPALITIES) {
          if (m !== "All Metro Van" && matchesMunicipalityFilter(s.municipality, m)) {
            counts[m] = (counts[m] || 0) + 1;
          }
        }
      }
    }
    return counts;
  }, [indexed, selectedDays, now]);

  const baseFiltered = useMemo(() => {
    const days = new Set(effectiveDays);
    const favSet = myRinksOnly ? new Set(favoriteRinks) : null;
    return indexed.filter(
      ({ s, day, endMs }) =>
        days.has(day) &&
        endMs > now &&
        (!favSet || favSet.has(s.facilitySlug)) &&
        matchesMunicipalityFilter(s.municipality, municipality) &&
        (facility === "all" || s.facilitySlug === facility) &&
        (!openOnly || s.source === "schedule" || s.openSpots > 0) &&
        (!goalieOnly || hasGoalieNeeded(s) || isGoalieFree(s)),
    );
  }, [indexed, effectiveDays, now, myRinksOnly, favoriteRinks, municipality, facility, openOnly, goalieOnly]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    for (const c of CATEGORIES) counts[c] = 0;
    const days = new Set(effectiveDays);
    const favSet = myRinksOnly ? new Set(favoriteRinks) : null;
    for (const { s, day, endMs } of indexed) {
      if (
        days.has(day) &&
        endMs > now &&
        (!favSet || favSet.has(s.facilitySlug)) &&
        matchesMunicipalityFilter(s.municipality, municipality) &&
        (facility === "all" || s.facilitySlug === facility) &&
        (!openOnly || s.source === "schedule" || s.openSpots > 0) &&
        (!goalieOnly || hasGoalieNeeded(s) || isGoalieFree(s))
      ) {
        counts.all++;
        counts[s.category] = (counts[s.category] ?? 0) + 1;
      }
    }
    return counts;
  }, [indexed, effectiveDays, now, myRinksOnly, favoriteRinks, municipality, facility, openOnly, goalieOnly]);

  const goalieNeededCount = useMemo(() => {
    const days = new Set(effectiveDays);
    const favSet = myRinksOnly ? new Set(favoriteRinks) : null;
    let count = 0;
    for (const { s, day, endMs } of indexed) {
      if (
        days.has(day) &&
        endMs > now &&
        (!favSet || favSet.has(s.facilitySlug)) &&
        matchesMunicipalityFilter(s.municipality, municipality) &&
        (facility === "all" || s.facilitySlug === facility) &&
        (!openOnly || s.source === "schedule" || s.openSpots > 0) &&
        (category === "all" || s.category === category) &&
        (hasGoalieNeeded(s) || isGoalieFree(s))
      ) {
        count++;
      }
    }
    return count;
  }, [indexed, effectiveDays, now, myRinksOnly, favoriteRinks, municipality, facility, openOnly, category]);

  const visible = useMemo(() => {
    return baseFiltered.filter(({ s }) => {
      if (category !== "all" && s.category !== category) return false;
      if (coachesOnly && category === "figure_buyon" && allowsCoaches(s) !== true) return false;
      return true;
    });
  }, [baseFiltered, category, coachesOnly]);

  const facilityDistances = useMemo(() => {
    if (!userLocation || !sortByDistance) return {} as Record<string, number>;
    const map: Record<string, number> = {};
    for (const [slug, contact] of Object.entries(FACILITY_CONTACTS)) {
      if (typeof contact.lat === "number" && typeof contact.lng === "number") {
        map[slug] = calculateDistanceKm(userLocation.lat, userLocation.lng, contact.lat, contact.lng);
      }
    }
    return map;
  }, [userLocation, sortByDistance]);

  // Group visible sessions by local date (YYYY-MM-DD)
  const groups = useMemo(() => {
    const map = new Map<string, SessionDTO[]>();
    for (const { s, day } of visible) {
      const list = map.get(day);
      if (list) list.push(s);
      else map.set(day, [s]);
    }
    // Sort each day block: by distance ascending when enabled, otherwise chronologically
    for (const list of map.values()) {
      list.sort((a, b) => {
        if (sortByDistance && userLocation) {
          const distA = facilityDistances[a.facilitySlug] ?? Infinity;
          const distB = facilityDistances[b.facilitySlug] ?? Infinity;
          if (distA !== distB) return distA - distB;
        }
        const diff = new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
        if (diff !== 0) return diff;
        const prioA = a.category === "figure_buyon" ? 0 : 1;
        const prioB = b.category === "figure_buyon" ? 0 : 1;
        return prioA - prioB;
      });
    }
    return [...map.entries()];
  }, [visible, sortByDistance, userLocation, facilityDistances]);

  // Per-day counts for the quick ribbon in week/multi-day views
  const dayCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of effectiveDays) counts[d] = 0;
    for (const { day } of visible) {
      if (counts[day] !== undefined) counts[day]++;
    }
    return counts;
  }, [effectiveDays, visible]);

  const lastSyncAt = feed.lastSync?.at;
  const syncAgeMin = lastSyncAt ? (now - new Date(lastSyncAt).getTime()) / 60_000 : Infinity;

  const delayedProviders = useMemo(() => {
    const delayed = new Set<ProviderKey>();
    if (region === "ottawa") {
      return delayed;
    }
    const providers: ProviderKey[] = ["activenet", "perfectmind", "daysmart"];
    for (const p of providers) {
      const info = feed.providerSync?.[p];
      const ts = info?.lastSuccessAt ?? lastSyncAt;
      if (info?.status === "failed" && !info.lastSuccessAt) {
        delayed.add(p);
      } else if (ts && now - new Date(ts).getTime() > STALE_SYNC_MS) {
        delayed.add(p);
      }
    }
    return delayed;
  }, [feed.providerSync, lastSyncAt, now, region]);

  const hasDelayedProvider =
    region === "ottawa"
      ? Boolean(lastSyncAt && syncAgeMin > OTTAWA_STALE_SYNC_MIN)
      : delayedProviders.size > 0;
  const syncTone =
    region === "ottawa"
      ? syncAgeMin <= OTTAWA_STALE_SYNC_MIN
        ? "fresh"
        : "stale"
      : hasDelayedProvider
      ? "stale"
      : syncAgeMin < 30
      ? "fresh"
      : syncAgeMin <= 120
      ? "stale"
      : "old";

  const openPicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
      el.click();
    }
  };

  const pickLabel =
    dateMode === "pick" && pickedDate
      ? new Date(`${pickedDate}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
      : "Pick Date";

  const resetFilters = () => {
    setMunicipality(initialMunicipality ?? "All Metro Van");
    setCategory(initialCategory ?? "all");
    setOpenOnly(false);
    setGoalieOnly(false);
    setCoachesOnly(false);
    setMyRinksOnly(false);
    setFacility(initialFacility ?? "all");
  };

  const scrollToDay = (day: string) => {
    const el = document.getElementById(`day-${day}`);
    if (el) {
      const yOffset = -150;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  const mobileActiveFilterCount =
    (openOnly ? 1 : 0) +
    (goalieOnly ? 1 : 0) +
    (coachesOnly && category === "figure_buyon" ? 1 : 0) +
    (myRinksOnly ? 1 : 0) +
    (facility !== "all" ? 1 : 0);

  return (
    <div className="mx-auto min-h-dvh max-w-3xl pb-24 sm:pb-16">
      {/* ── Header ───────────────────────────────────────────── */}
      <Header
        region={region}
        municipality={municipality}
        onSelectMunicipality={(m) => {
          setMunicipality(m);
          setFacility("all");
        }}
        municipalityCounts={municipalityCounts}
        mounted={mounted}
        hasDelayedProvider={hasDelayedProvider}
        sortByDistance={sortByDistance}
        hasUserLocation={Boolean(userLocation)}
        locationLoading={locationLoading}
        onToggleSortByDistance={toggleSortByDistance}
        onClearLocation={clearLocation}
      />

      <div className="border-b border-slate-200/80 bg-slate-50/90 px-3 sm:px-4 py-2 md:pt-2 md:pb-0">
        {/* Mobile: single compact filter row (< md) */}
        <div className="flex md:hidden items-center gap-1.5">
          {region !== "ottawa" && (
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Municipality</span>
              <select
                value={municipality}
                onChange={(e) => {
                  setMunicipality(e.target.value as Municipality);
                  setFacility("all");
                }}
                className="min-h-[40px] w-full appearance-none truncate rounded-full bg-white pl-2.5 pr-6 text-xs font-semibold text-slate-800 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-ice-500 cursor-pointer"
              >
                {MUNICIPALITIES.map((m) => (
                  <option key={m} value={m}>
                    {m === "All Metro Van" ? "All Cities" : m}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" aria-hidden />
            </label>
          )}

          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Timeframe</span>
            <select
              value={dateMode}
              onChange={(e) => {
                const next = e.target.value as DateMode;
                if (next === "pick") {
                  openPicker();
                } else {
                  setDateMode(next);
                }
              }}
              className="min-h-[40px] w-full appearance-none truncate rounded-full bg-white pl-2.5 pr-6 text-xs font-semibold text-slate-800 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-ice-500 cursor-pointer"
            >
              <option value="today">Today</option>
              <option value="tomorrow">Tomorrow</option>
              <option value="3days">Next 3 Days</option>
              <option value="week">Next 7 Days</option>
              <option value="weekend">Weekend</option>
              {dateMode === "pick" && pickedDate && (
                <option value="pick">{pickLabel}</option>
              )}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" aria-hidden />
          </label>

          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Category</span>
            <select
              value={category}
              onChange={(e) => handleSelectCategory(e.target.value as CategoryFilter)}
              className="min-h-[40px] w-full appearance-none truncate rounded-full bg-white pl-2.5 pr-6 text-xs font-semibold text-slate-800 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-ice-500 cursor-pointer"
            >
              <option value="all">All Ice</option>
              <option value="hockey_dropin">Hockey</option>
              <option value="stick_and_puck">Stick &amp; Puck</option>
              <option value="figure_buyon">Figure Skating</option>
              <option value="public_skate">Public Skate</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" aria-hidden />
          </label>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            aria-label="Toggle extra filters"
            className={`relative inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-semibold ring-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ice-500 cursor-pointer ${
              mobileFiltersOpen || mobileActiveFilterCount > 0
                ? "bg-ice-900 text-white ring-ice-900"
                : "bg-white text-slate-800 ring-slate-300 hover:bg-slate-100"
            }`}
          >
            <SlidersHorizontal className="size-3.5" aria-hidden />
            <span>Filters</span>
            {mobileActiveFilterCount > 0 && (
              <span className="inline-flex size-4 items-center justify-center rounded-full bg-emerald-400 text-[10px] font-bold text-slate-950 tabular-nums">
                {mobileActiveFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Mobile collapsible extra filters */}
        {mobileFiltersOpen && (
          <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-2 md:hidden">
            <Toggle checked={openOnly} onChange={setOpenOnly} label="Open Spots Only" />
            <Toggle
              checked={goalieOnly}
              onChange={(next) => setGoalieOnly(next)}
              label="Goalies Needed"
              icon={<span aria-hidden>🥅</span>}
            />
            {category === "figure_buyon" && (
              <Toggle
                checked={coachesOnly}
                onChange={setCoachesOnly}
                label="Coaches Allowed"
                icon={<span aria-hidden>🎓</span>}
              />
            )}
            {mounted && favoriteRinks.length > 0 && (
              <button
                type="button"
                onClick={handleToggleMyRinks}
                aria-pressed={myRinksOnly}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-bold transition cursor-pointer ${
                  myRinksOnly
                    ? "bg-amber-500 text-slate-950 ring-1 ring-amber-600"
                    : "bg-amber-50 text-amber-900 ring-1 ring-amber-300"
                }`}
              >
                <span aria-hidden>★</span>
                <span>My Rinks ({favoriteRinks.length})</span>
              </button>
            )}
            <label className="relative shrink-0">
              <span className="sr-only">Facility</span>
              <Building2 className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-600" aria-hidden />
              <select
                value={facility}
                onChange={(e) => setFacility(e.target.value)}
                className="min-h-[44px] appearance-none rounded-full bg-white pl-8 pr-7 text-xs font-semibold text-slate-800 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-ice-500 cursor-pointer"
              >
                <option value="all">
                  {municipality === "All Metro Van" ? "All arenas" : `All ${municipality} arenas`}
                </option>
                {availableFacilities.map((f) => (
                  <option key={f.slug} value={f.slug}>
                    {f.shortName}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-600" aria-hidden />
            </label>
          </div>
        )}

        {/* Desktop: Date / Timeframe pills (md+) */}
        <nav aria-label="Timeframe" className="no-scrollbar hidden md:flex gap-2 overflow-x-auto pb-2">
          <Pill active={dateMode === "today"} onClick={() => setDateMode("today")}>
            Today
          </Pill>
          <Pill active={dateMode === "tomorrow"} onClick={() => setDateMode("tomorrow")}>
            Tomorrow
          </Pill>
          <Pill active={dateMode === "3days"} onClick={() => setDateMode("3days")}>
            Next 3 Days
          </Pill>
          <Pill active={dateMode === "week"} onClick={() => setDateMode("week")}>
            Next 7 Days
          </Pill>
          <Pill active={dateMode === "weekend"} onClick={() => setDateMode("weekend")}>
            This Weekend
          </Pill>
          <span className="relative shrink-0">
            <Pill active={dateMode === "pick"} onClick={openPicker}>
              <CalendarDays className="size-4" aria-hidden />
              <span suppressHydrationWarning>{pickLabel}</span>
            </Pill>
            <input
              ref={dateInputRef}
              type="date"
              aria-label="Pick a date"
              min={today}
              max={addDaysYmd(today, 14)}
              value={pickedDate}
              onChange={(e) => {
                setPickedDate(e.target.value);
                if (e.target.value) setDateMode("pick");
              }}
              className="pointer-events-none absolute inset-0 opacity-0"
              tabIndex={-1}
            />
          </span>
        </nav>

        {/* Desktop: Category pills (md+) */}
        <nav aria-label="Category" className="no-scrollbar hidden md:flex items-center gap-2 overflow-x-auto pb-2">
          {mounted && favoriteRinks.length > 0 && (
            <button
              type="button"
              onClick={handleToggleMyRinks}
              aria-pressed={myRinksOnly}
              className={`inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer ${
                myRinksOnly
                  ? "bg-amber-500 text-slate-950 shadow-sm ring-1 ring-amber-600"
                  : "bg-amber-50 text-amber-900 ring-1 ring-amber-300 hover:bg-amber-100"
              }`}
            >
              <span aria-hidden>★</span>
              <span>My Rinks</span>
              <span
                className={`min-w-5 rounded-full px-1.5 text-center text-[11px] tabular-nums font-bold ${
                  myRinksOnly ? "bg-slate-950/15 text-slate-950" : "bg-amber-200/80 text-amber-950"
                }`}
              >
                {favoriteRinks.length}
              </span>
            </button>
          )}
          <Pill active={category === "all"} onClick={() => handleSelectCategory("all")} count={categoryCounts.all}>
            All
          </Pill>
          {CATEGORIES.map((c) => (
            <Pill key={c} active={category === c} onClick={() => handleSelectCategory(c)} count={categoryCounts[c]}>
              {CATEGORY_LABELS[c]}
            </Pill>
          ))}
          <button
            type="button"
            onClick={() => setGoalieOnly(!goalieOnly)}
            aria-pressed={goalieOnly}
            className={`inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer ${
              goalieOnly
                ? "bg-emerald-950 text-emerald-400 ring-2 ring-emerald-500 shadow-md animate-pulse"
                : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100"
            }`}
          >
            <span aria-hidden>🥅</span> Goalies Needed
            {goalieNeededCount > 0 && (
              <span
                className={`min-w-5 rounded-full px-1.5 text-center text-[11px] tabular-nums font-bold ${
                  goalieOnly ? "bg-emerald-500 text-slate-950" : "bg-emerald-200 text-emerald-900"
                }`}
              >
                {goalieNeededCount}
              </span>
            )}
          </button>
        </nav>

        {/* Desktop: Toggles + facility dropdown (md+) */}
        <div className="no-scrollbar hidden md:flex items-center gap-2 overflow-x-auto pb-3">
          <Toggle checked={openOnly} onChange={setOpenOnly} label="Open Spots Only" />
          {category === "figure_buyon" && (
            <Toggle
              checked={coachesOnly}
              onChange={setCoachesOnly}
              label="Coaches Allowed"
              icon={<span aria-hidden>🎓</span>}
            />
          )}
          <Toggle
            checked={goalieOnly}
            onChange={(next) => setGoalieOnly(next)}
            label="Goalies Needed"
            icon={<span aria-hidden>🥅</span>}
          />
          <label className="relative shrink-0">
            <span className="sr-only">Facility</span>
            <Building2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-600" aria-hidden />
            <select
              value={facility}
              onChange={(e) => setFacility(e.target.value)}
              className="min-h-[48px] appearance-none rounded-full bg-white pl-9 pr-8 text-sm font-semibold text-slate-800 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-ice-500 cursor-pointer"
            >
              <option value="all">
                {municipality === "All Metro Van" ? "All arenas" : `All ${municipality} arenas`}
              </option>
              {availableFacilities.map((f) => (
                <option key={f.slug} value={f.slug}>
                  {f.shortName}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-600" aria-hidden />
          </label>
        </div>

        {locationError && (
          <p role="status" className="pt-1.5 md:pt-0 pb-1.5 md:pb-2.5 text-xs font-medium text-amber-800">
            {locationError}
          </p>
        )}
      </div>

      {/* ── Feed ─────────────────────────────────────────────── */}
      <main className="space-y-3 md:space-y-6 px-3 sm:px-4 pt-2.5 md:pt-4">
        {/* Subtle inline live sync status + refresh */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
          <div className="flex items-center gap-1.5">
            <span
              className={`size-1.5 rounded-full ${
                refreshing ? "bg-ice-500 animate-pulse" : syncTone === "fresh" ? "bg-emerald-500" : syncTone === "stale" ? "bg-amber-500" : "bg-slate-400"
              }`}
              aria-hidden
            />
            <span className="tabular-nums" suppressHydrationWarning>
              {refreshing
                ? "Checking live ice..."
                : !mounted
                ? "Live · synced"
                : lastSyncAt
                ? hasDelayedProvider
                  ? `Sync delayed · ${formatTime(lastSyncAt, timezone)}`
                  : `Live · updated ${formatTime(lastSyncAt, timezone)}`
                : "Awaiting first sync"}
            </span>
            {toast && (
              <span role="status" className="ml-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {toast}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            aria-label="Refresh feed"
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            <RefreshCw className={`size-3 ${refreshing ? "animate-spin text-ice-600" : ""}`} aria-hidden />
            <span>Refresh</span>
          </button>
        </div>
        {/* SEO Header or Facility Details Header */}
        {facilityInfo ? (
          <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            {(facilityInfo.municipality.toLowerCase() === "richmond" || facility === "richmond-ice-centre" || facility === "minoru") && (
              <nav aria-label="Breadcrumb" className="mb-2">
                <Link
                  href="/richmond"
                  className="text-xs sm:text-sm font-semibold text-sky-600 hover:text-sky-700 hover:underline inline-flex items-center gap-1"
                >
                  ← View all Richmond Drop-In Hockey &amp; Public Skating Schedules
                </Link>
              </nav>
            )}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-ice-50 px-2.5 py-0.5 text-xs font-semibold text-ice-700 ring-1 ring-ice-600/20">
                    {facilityInfo.municipality}
                  </span>
                  {facilityInfo.sheets !== undefined && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      <Layers className="size-3.5 text-slate-500" aria-hidden />
                      {facilityInfo.sheets} {facilityInfo.sheets === 1 ? "Ice Sheet" : "Ice Sheets"}
                    </span>
                  )}
                  {facilityInfo.isOutdoor && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-sky-50 to-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-sky-200/90">
                      <span aria-hidden>❄️</span> Outdoor · Seasonal
                    </span>
                  )}
                </div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                  {seoTitle ?? `${facilityInfo.name} Ice Schedule`}
                </h1>
                <p className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-600">
                  <MapPin className="size-4 shrink-0 text-slate-400" aria-hidden />
                  <span>{facilityInfo.address}</span>
                </p>
              </div>

              {/* Action buttons: Favorite, Tap-to-call & Official Schedule */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {facility !== "all" && (
                  <button
                    type="button"
                    onClick={() => toggleFavorite(facility)}
                    aria-pressed={isFavorite(facility)}
                    aria-label={isFavorite(facility) ? `Remove ${facilityInfo.name} from favorite rinks` : `Save ${facilityInfo.name} to favorite rinks`}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      isFavorite(facility)
                        ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200"
                        : "bg-slate-100 text-slate-700 ring-1 ring-slate-200 hover:bg-amber-50 hover:text-amber-900"
                    }`}
                  >
                    <span className="text-sm leading-none" aria-hidden>
                      {isFavorite(facility) ? "★" : "☆"}
                    </span>
                    <span>{isFavorite(facility) ? "Saved Rink" : "Save Rink"}</span>
                  </button>
                )}
                {facilityInfo.phone && (
                  <a
                    href={`tel:${facilityInfo.phone.replace(/[^0-9+]/g, "")}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-ice-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-ice-700 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ice-500"
                    aria-label={`Call ${facilityInfo.name} at ${facilityInfo.phone}`}
                  >
                    <Phone className="size-3.5" aria-hidden />
                    <span>Call Arena ({facilityInfo.phone})</span>
                  </a>
                )}
                {facilityInfo.scheduleUrl && (
                  <a
                    href={facilityInfo.scheduleUrl}
                    target={facilityInfo.scheduleUrl.startsWith("http") ? "_blank" : undefined}
                    rel={facilityInfo.scheduleUrl.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                  >
                    <ExternalLink className="size-3.5 text-slate-500" aria-hidden />
                    <span>Official Schedule</span>
                  </a>
                )}
              </div>
            </div>
            {seoDescription && (
              <p className="border-t border-slate-100 pt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {seoDescription}
              </p>
            )}
            {facilityInfo.sharpening && (() => {
              const badgeStyles: Record<SkateSharpeningInfo["type"], { label: string; className: string }> = {
                "pro-shop": {
                  label: "In-House Pro Shop",
                  className: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200",
                },
                counter: {
                  label: "Rental Counter",
                  className: "bg-sky-50 text-sky-800 ring-1 ring-sky-200",
                },
                none: {
                  label: "Off-Site Nearby",
                  className: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
                },
              };
              const badge = badgeStyles[facilityInfo.sharpening.type];
              return (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Skate Sharpening &amp; Pro Shop
                    </h2>
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {facilityInfo.sharpening.hoursNote}
                  </p>
                  {facilityInfo.sharpening.nearestShop && (
                    <div className="rounded-lg bg-white px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200/80">
                      <span className="font-semibold text-slate-800">Nearest Pro Shop:</span>{" "}
                      {facilityInfo.sharpening.nearestShop.name} ({facilityInfo.sharpening.nearestShop.distanceNote}) ·{" "}
                      {facilityInfo.sharpening.nearestShop.hoursNote}
                    </div>
                  )}
                </div>
              );
            })()}
            {facilityInfo.isOutdoor && OUTDOOR_RINK_SUMMARIES[facility] && (() => {
              const summary = OUTDOOR_RINK_SUMMARIES[facility];
              return (
                <section
                  aria-label={`${facilityInfo.name} Seasonal Outdoor Rink Summary`}
                  className="rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50/90 via-white to-emerald-50/70 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-sky-950">
                      {today <= "2027-01-04"
                        ? "❄️ Winter Break & Holiday Hours (Dec 19 – Jan 4)"
                        : "⛸️ Seasonal Outdoor Rink Hours"}
                    </h2>
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-300/80">
                      {summary.seasonLabel}
                    </span>
                  </div>
                  <dl className="grid gap-2.5 sm:grid-cols-2 text-xs sm:text-sm text-slate-700">
                    <div className="rounded-lg bg-white/90 p-3 ring-1 ring-slate-200/80">
                      <dt className="font-bold text-slate-900">
                        {today <= "2027-01-04" ? "December Hours" : "Operating Hours"}
                      </dt>
                      <dd className="mt-0.5 leading-relaxed">{summary.decemberHours}</dd>
                    </div>
                    <div className="rounded-lg bg-white/90 p-3 ring-1 ring-slate-200/80">
                      <dt className="font-bold text-slate-900">{summary.holidayOrCleaningLabel}</dt>
                      <dd className="mt-0.5 leading-relaxed">{summary.holidayOrCleaningDetails}</dd>
                    </div>
                    <div className="rounded-lg bg-white/90 p-3 ring-1 ring-slate-200/80">
                      <dt className="font-bold text-slate-900">Admission &amp; Rental Rates</dt>
                      <dd className="mt-0.5 leading-relaxed">{summary.rentalRates}</dd>
                    </div>
                    <div className="rounded-lg bg-white/90 p-3 ring-1 ring-slate-200/80">
                      <dt className="font-bold text-slate-900">Weather Hotline &amp; Status</dt>
                      <dd className="mt-1 flex flex-wrap items-center gap-2">
                        {facilityInfo.phone && (
                          <a
                            href={`tel:${facilityInfo.phone.replace(/[^0-9+]/g, "")}`}
                            className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                          >
                            <Phone className="size-3.5" aria-hidden />
                            {facilityInfo.phone}
                          </a>
                        )}
                        {facilityInfo.scheduleUrl && (
                          <a
                            href={facilityInfo.scheduleUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                            title={summary.statusLabel}
                          >
                            <ExternalLink className="size-3.5" aria-hidden />
                            Official Plaza Status
                          </a>
                        )}
                      </dd>
                    </div>
                  </dl>
                </section>
              );
            })()}
          </header>
        ) : (
          <header className="space-y-0.5 sm:space-y-1">
            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 leading-tight">
              {seoTitle ?? "Metro Vancouver Ice Times & Drop-In Tracker (Live Spots)"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 sm:line-clamp-none">
              {seoDescription ??
                "Find real-time drop-in hockey, stick & puck, figure skating buy-ons, and public skates across Burnaby, Vancouver, Richmond, Coquitlam & Delta. Check live open spots and register directly."}
            </p>
            {(municipality === "Richmond" || seoTitle?.toLowerCase().includes("richmond")) && (
              <p className="text-sm text-muted-foreground mt-1">
                Looking for adult shinny? Browse{" "}
                <Link href="/drop-in-hockey" className="text-sky-400 underline font-medium">
                  Richmond drop-in hockey schedule
                </Link>{" "}
                or filter{" "}
                <Link href="/richmond?category=hockey_dropin" className="text-sky-400 underline font-medium">
                  Richmond drop-in hockey
                </Link>
                .
              </p>
            )}
            {municipality === "Vancouver" && (
              <p className="text-sm text-muted-foreground mt-1">
                Popular Vancouver rinks: view the{" "}
                <Link href="/rinks/sunset" className="text-sky-600 underline font-medium hover:text-sky-700">
                  Sunset Ice Rink schedule
                </Link>
                ,{" "}
                <Link href="/rinks/trout-lake" className="text-sky-600 underline font-medium hover:text-sky-700">
                  Trout Lake Rink schedule
                </Link>
                , or{" "}
                <Link href="/rinks/robson-square" className="text-sky-600 underline font-medium hover:text-sky-700">
                  Robson Square outdoor skating
                </Link>
                .
              </p>
            )}
          </header>
        )}

        {region === "ottawa" && (
          <div className="rounded-xl border border-ice-200 bg-ice-50/80 px-4 py-2.5 text-xs font-medium text-ice-900">
            Ottawa Pilot (Beta) — Missing your rink? Email{" "}
            <a href="mailto:feedback@icefinder.ca" className="font-bold underline underline-offset-2 hover:text-ice-700">
              feedback@icefinder.ca
            </a>
          </div>
        )}

        {showWinterBreakBanner && today <= "2027-01-04" && <WinterBreakBanner />}

        {(facility === "cloverdale-ice" ||
          (municipality === "Surrey" &&
            (effectiveDays.some((d) => d >= WINTER_ICE_PALACE_START && d <= WINTER_ICE_PALACE_END) ||
              (today >= WINTER_ICE_PALACE_START && today <= WINTER_ICE_PALACE_END)))) && (
          <section
            aria-label="Winter Ice Palace Spotlight"
            className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-rose-50/70 p-5 shadow-xs space-y-3"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-900 ring-1 ring-emerald-300/80">
                  27th Annual Holiday Event
                </div>
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">
                  🎄 Winter Ice Palace at Cloverdale Arena (Dec 12, 2026 – Jan 3, 2027)
                </h2>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  90-minute festive indoor sessions with lights &amp; music. Admission $5.25 (free with Surrey Annual Rec Pass). Sign-up opens 72 hours in advance and closes 1 hour before start time; no waitlist. Skate rentals $3.75, helmets $2.00 (mandatory for ages 12 &amp; under). Closed Dec 13–15 &amp; Dec 25.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={SURREY_PERFECTMIND_SKATING_CALENDAR_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <span>Book Spot on Surrey Site ↗</span>
                </a>
                <a
                  href="tel:6045015100"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-800 ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  aria-label="Call City of Surrey booking at 604-501-5100"
                >
                  <Phone className="size-3.5 text-emerald-700" aria-hidden />
                  <span>604-501-5100</span>
                </a>
              </div>
            </div>
          </section>
        )}

        {/* Quick Day-Selector Ribbon for 7-Day / Multi-Day View */}
        {(dateMode === "week" || dateMode === "3days" || myRinksOnly) && effectiveDays.length > 1 && (
          <div className="sticky top-14 z-10 -mx-4 border-b border-slate-200/80 bg-slate-50/95 px-4 py-2 backdrop-blur">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-slate-600 mr-1">
                Jump to:
              </span>
              {effectiveDays.map((d) => {
                const dayDate = new Date(`${d}T12:00:00Z`);
                const isCurrentToday = d === today;
                const count = dayCounts[d] ?? 0;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => scrollToDay(d)}
                    className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs ring-1 ring-slate-300 hover:bg-slate-100 hover:text-ice-600 transition cursor-pointer"
                  >
                    <span>{shortDow(dayDate, timezone)}</span>
                    <span className="font-bold">{formatDayNumber(dayDate, timezone)}</span>
                    {isCurrentToday && (
                      <span className="text-[10px] uppercase font-bold text-ice-600 ml-0.5">· today</span>
                    )}
                    <span className="ml-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700 font-bold tabular-nums">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-xs">
            <SearchX className="mx-auto size-10 text-slate-400" aria-hidden />
            <h2 className="mt-3 text-base font-bold text-slate-800">No sessions match your filters</h2>
            <p className="mt-1 text-sm text-slate-600">
              {goalieOnly
                ? "No open goalie spots found for the selected timeframe and municipality. Try expanding to Next 7 Days or All Metro Vancouver."
                : dateMode === "today"
                ? "Today's sessions may have already finished for the day. Check the upcoming week, switch municipality, or clear filters."
                : "Try widening your date range, switching municipality, or turning off \u201cOpen Spots Only\u201d."}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {dateMode === "today" && (
                <button
                  type="button"
                  onClick={() => setDateMode("week")}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-ice-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-ice-700 cursor-pointer"
                >
                  View Next 7 Days
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
              >
                Reset filters
              </button>
              <button
                type="button"
                onClick={() => setRequestRinkOpen(true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full bg-ice-50 px-5 text-sm font-semibold text-ice-800 ring-1 ring-ice-200 hover:bg-ice-100 cursor-pointer"
              >
                <MapPinPlus className="size-4 text-ice-600" aria-hidden />
                Missing a Rink?
              </button>
            </div>
          </div>
        ) : (
          groups.map(([day, sessions]) => (
            <section key={day} aria-labelledby={`day-${day}`} className="space-y-3">
              {(groups.length > 1 || dateMode !== "today") && (
                <div id={`day-${day}`} className="scroll-mt-36 pt-2 pb-1">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800" suppressHydrationWarning>
                      {day === today ? `Today · ${formatDayHeading(sessions[0].startTime, timezone)}` : formatDayHeading(sessions[0].startTime, timezone)}
                    </h2>
                    <span className="text-xs font-semibold text-slate-600">
                      {sessions.length} session{sessions.length === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>
              )}
              {sessions.map((s) => {
                const provider = providerForPlatform(s.bookingPlatform);
                const syncDelayed = Boolean(mounted && provider && delayedProviders.has(provider));
                return (
                  <SessionCard
                    key={s.id}
                    s={s}
                    relUpdated={relativeTime(s.updatedAt, now)}
                    syncDelayed={syncDelayed}
                    distanceKm={sortByDistance && userLocation ? facilityDistances[s.facilitySlug] : undefined}
                  />
                );
              })}
            </section>
          ))
        )}

        <TrainingResourcesCard category={category} />

        {/* ── Arenas & Facilities Directory ────────────────── */}
        {region === "ottawa" ? (
          <section aria-labelledby="arenas-heading" className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
            <div className="space-y-1">
              <h2 id="arenas-heading" className="text-base font-bold uppercase tracking-wider text-slate-900">
                Central Ottawa Arenas &amp; Drop-In Facilities (Beta)
              </h2>
              <p className="text-xs text-slate-600">
                City of Ottawa drop-in hockey, stick &amp; puck, figure skating, and public skating schedules (Eastern Time · ET).
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {feed.facilities.map((fac) => (
                <article
                  key={fac.slug}
                  id={fac.slug}
                  className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-slate-300 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900">{fac.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-600">{fac.address}</p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2 text-xs font-semibold">
                    <Link
                      href={`/rinks/${fac.slug}`}
                      className="text-ice-700 hover:underline"
                    >
                      View 7-day schedule →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : (
        <section aria-labelledby="arenas-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
          <div className="space-y-1">
            <h2 id="arenas-heading" className="text-base font-bold uppercase tracking-wider text-slate-900">
              Metro Vancouver Arenas &amp; Drop-In Facilities
            </h2>
            <p className="text-xs text-slate-600">
              Real-time drop-in hockey, stick &amp; puck, and figure skating buy-on schedules tracked across Burnaby, Vancouver, North Shore, Richmond, Tri-Cities, Surrey, Delta, Langley, and New West.
            </p>
          </div>

          <div className="space-y-4">
            {MUNICIPALITIES.filter((m) => m !== "All Metro Van").map((mun) => {
              const munFacilities = feed.facilities.filter((f) => matchesMunicipalityFilter(f.municipality, mun));
              if (munFacilities.length === 0) return null;
              return (
                <div key={mun} id={mun.toLowerCase().replace(/\s+/g, "-")} className="scroll-mt-24 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    {mun} Arenas &amp; Schedules
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {munFacilities.map((fac) => (
                      <article
                        key={fac.slug}
                        id={fac.slug}
                        className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-slate-300 hover:shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h2 className="text-sm font-bold text-slate-900">
                                {fac.name}
                              </h2>
                              <button
                                type="button"
                                onClick={() => toggleFavorite(fac.slug)}
                                aria-pressed={isFavorite(fac.slug)}
                                aria-label={isFavorite(fac.slug) ? `Remove ${fac.name} from favorite rinks` : `Save ${fac.name} to favorite rinks`}
                                title={isFavorite(fac.slug) ? "Saved to My Rinks" : "Save to My Rinks"}
                                className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full text-sm leading-none transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                                  isFavorite(fac.slug)
                                    ? "bg-amber-50 text-amber-500 ring-1 ring-amber-200 hover:bg-amber-100"
                                    : "text-slate-400 hover:bg-slate-100 hover:text-amber-500"
                                }`}
                              >
                                {isFavorite(fac.slug) ? "★" : "☆"}
                              </button>
                            </div>
                            <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                              <MapPin className="size-3 shrink-0 text-slate-500" aria-hidden />
                              <span className="truncate">{fac.address}</span>
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                            {fac.municipality}
                          </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1 text-[11px]">
                          <span className="rounded bg-ice-50 px-1.5 py-0.5 font-medium text-ice-700">Drop-in Hockey</span>
                          <span className="rounded bg-violet-50 px-1.5 py-0.5 font-medium text-violet-700">Stick &amp; Puck</span>
                          <span className="rounded bg-pink-50 px-1.5 py-0.5 font-medium text-pink-700">Figure Buy-ons</span>
                          <span className="rounded bg-teal-50 px-1.5 py-0.5 font-medium text-teal-700">Public Skate</span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setMunicipality(municipalityToTab(fac.municipality));
                              setFacility(fac.slug);
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-ice-700 hover:text-ice-900 cursor-pointer"
                          >
                            Filter ice times for {fac.shortName} &rarr;
                          </button>
                          <a
                            href={`/rinks/${fac.slug}`}
                            className="text-xs text-sky-400 hover:underline"
                          >
                            View full {fac.name} schedule & live spots →
                          </a>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        )}

        {nearbyArenas && nearbyArenas.length > 0 && (
          <section
            aria-labelledby="nearby-arenas-heading"
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Navigation className="size-4 text-ice-600" aria-hidden />
                <h2 id="nearby-arenas-heading" className="text-base font-extrabold text-slate-900">
                  Nearby Arenas
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Next 48 hours
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {nearbyArenas.map((nearby) => (
                <Link
                  key={nearby.slug}
                  href={`/rinks/${nearby.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition hover:border-ice-300 hover:bg-ice-50/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 group-hover:text-ice-700 transition">
                      {nearby.name} →
                    </span>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                      {nearby.municipality}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">
                      {nearby.distanceKm.toFixed(1)} km away
                    </span>
                    <span aria-hidden>·</span>
                    <span
                      className={`font-semibold ${
                        nearby.openSessions48h > 0 ? "text-emerald-700" : "text-slate-500"
                      }`}
                    >
                      {nearby.openSessions48h}{" "}
                      {nearby.openSessions48h === 1 ? "open session" : "open sessions"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <Footer />
        <RequestRinkModal
          isOpen={requestRinkOpen}
          onClose={() => setRequestRinkOpen(false)}
        />
      </main>
    </div>
  );
}
