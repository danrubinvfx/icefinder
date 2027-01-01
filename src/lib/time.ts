import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { TIMEZONE } from "./domain";

/** All date math is done in the facility's timezone (default America/Vancouver) so server and client render identically. */

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function getFmt(key: string, options: Intl.DateTimeFormatOptions, locale = "en-US"): Intl.DateTimeFormat {
  const existing = fmtCache.get(key);
  if (existing) return existing;
  const created = new Intl.DateTimeFormat(locale, options);
  fmtCache.set(key, created);
  return created;
}

export const localYmd = (d: Date | string, timeZone = TIMEZONE) =>
  getFmt(`ymd:${timeZone}`, { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA").format(new Date(d));

export const formatTime = (d: Date | string, timeZone = TIMEZONE) =>
  getFmt(`time:${timeZone}`, { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(d)).replace(/\u202f/g, " ");

export const formatDayHeading = (d: Date | string, timeZone = TIMEZONE) =>
  getFmt(`day:${timeZone}`, { timeZone, weekday: "long", month: "short", day: "numeric" }).format(new Date(d)).replace(/\u202f/g, " ");

export const formatDayNumber = (d: Date | string, timeZone = TIMEZONE) =>
  getFmt(`daynum:${timeZone}`, { timeZone, day: "numeric" }).format(new Date(d)).replace(/\u202f/g, " ");

export const localHour = (d: Date | string, timeZone = TIMEZONE) =>
  Number(getFmt(`hour:${timeZone}`, { timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(d)));

export function formatTimeRange(start: string, end: string, timeZone = TIMEZONE) {
  return `${formatTime(start, timeZone)} – ${formatTime(end, timeZone)}`;
}

/** Add whole days to a YYYY-MM-DD string (calendar math, DST-safe). */
export function addDaysYmd(ymd: string, n: number) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export function dowOfYmd(ymd: string, timeZone = TIMEZONE) {
  return toZonedTime(fromZonedTime(`${ymd}T12:00:00`, timeZone), timeZone).getDay();
}

export function shortDow(d: Date | string, timeZone = TIMEZONE) {
  return getFmt(`dow:${timeZone}`, { timeZone, weekday: "short" }).format(new Date(d)).replace(/\u202f/g, " ");
}

/** The set of local dates that make up "this weekend" (today included if it's Sat/Sun). */
export function weekendDays(todayYmd: string, timeZone = TIMEZONE): string[] {
  const dow = dowOfYmd(todayYmd, timeZone);
  if (dow === 6) return [todayYmd, addDaysYmd(todayYmd, 1)];
  if (dow === 0) return [todayYmd];
  const sat = addDaysYmd(todayYmd, 6 - dow);
  return [sat, addDaysYmd(sat, 1)];
}

export function relativeTime(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  return `${Math.round(h / 24)} d ago`;
}

export interface SyncFreshness {
  state: "fresh" | "aging" | "stale";
  ageMin: number;
  label: string;
  compactLabel: string;
  dotClass: string;
}

export function getSyncFreshness(iso: string | null | undefined, now = Date.now()): SyncFreshness {
  if (!iso) {
    return {
      state: "stale",
      ageMin: Infinity,
      label: "Awaiting first sync",
      compactLabel: "Awaiting sync",
      dotClass: "bg-slate-400",
    };
  }
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) {
    return {
      state: "stale",
      ageMin: Infinity,
      label: "Awaiting first sync",
      compactLabel: "Awaiting sync",
      dotClass: "bg-slate-400",
    };
  }
  const ageMin = Math.max(0, Math.round((now - ts) / 60_000));
  if (ageMin < 45) {
    return {
      state: "fresh",
      ageMin,
      label: ageMin < 1 ? "Synced just now" : `Synced ${ageMin}m ago`,
      compactLabel: "Synced",
      dotClass: "bg-emerald-500",
    };
  }
  if (ageMin <= 90) {
    return {
      state: "aging",
      ageMin,
      label: `Synced ${ageMin}m ago`,
      compactLabel: `Synced ${ageMin}m ago`,
      dotClass: "bg-amber-500",
    };
  }
  const hours = Math.max(1, Math.round(ageMin / 60));
  const ageText = hours >= 24 ? `${Math.round(hours / 24)}d` : `${hours}h`;
  return {
    state: "stale",
    ageMin,
    label: `Stale · ${ageText} ago`,
    compactLabel: `Stale · ${ageText} ago`,
    dotClass: "bg-slate-400",
  };
}
