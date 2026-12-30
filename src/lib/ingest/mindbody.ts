/**
 * Target: Richmond Olympic Oval (Mindbody / HealCode widget).
 *
 * The Oval embeds a Mindbody Branded Web schedule widget (`ba162542010a`) on
 * https://richmondoval.ca/drop_ins/drop-in-ice/ backed by:
 *   https://widgets.mindbodyonline.com/widgets/schedules/ba162542010a/load_markup
 *
 * The endpoint returns JSON `{ class_sessions: string }` containing structured
 * `.bw-session` HTML blocks with local ISO datetimes (`hc_starttime` / `hc_endtime`),
 * rink/room (`bw-session__room`), availability/waitlist button state, and session rules.
 */
import { fromZonedTime } from "date-fns-tz";
import { TIMEZONE, type Category, type FacilitySeed } from "../domain";
import { RICHMOND_OVAL_DROPIN_URL } from "../links";
import {
  cleanTitle,
  extractSessionRequirements,
  normalizeCategory,
  sanitizeSessionNotes,
  sessionKey,
} from "../normalize";
import { fetchJson } from "./http";
import type { IngestLogger, IngestWindow, NormalizedSession } from "./types";

const WIDGET_ID = "ba162542010a";
const WIDGET_MARKUP_URL = `https://widgets.mindbodyonline.com/widgets/schedules/${WIDGET_ID}/load_markup`;
const OVAL_STANDARD_NOTES =
  "$10 weekday non-peak (6 AM–4 PM) / $23 peak / Members free. Booking opens 7 days ahead at 8 PM.";

interface MindbodyLoadMarkupResponse {
  class_sessions?: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—");
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function resolveOvalCategory(rawTitle: string): Category | null {
  const normalized = normalizeCategory(rawTitle);
  if (normalized) return normalized;

  const t = rawTitle.toLowerCase();
  if (/\b(stick\s*(&|and)\s*puck|shoot\s*(&|and)\s*score)\b/.test(t)) {
    return "stick_and_puck";
  }
  if (/\b(hockey|shinny)\b/.test(t)) {
    return "hockey_dropin";
  }
  if (/\b(figure|freestyle|buy[\s-]?on)\b/.test(t)) {
    return "figure_buyon";
  }
  if (/\b(public|family|holiday\s*skate|leisure)\b/.test(t)) {
    return "public_skate";
  }
  return null;
}

function defaultCapacityFor(category: Category): number {
  switch (category) {
    case "public_skate":
      return 150;
    case "hockey_dropin":
      return 24;
    case "stick_and_puck":
      return 30;
    case "figure_buyon":
      return 20;
  }
}

function parseAvailability(
  availabilityText: string,
  buttonText: string,
  category: Category,
): { openSpots: number; totalSpots: number; waitlistCount: number } {
  const totalSpots = defaultCapacityFor(category);
  const availLower = availabilityText.toLowerCase();
  const btnLower = buttonText.toLowerCase();

  // Explicit waitlist, full, or not-yet-open states always preserve openSpots = 0
  if (
    /\b(waitlist|full|sold\s*out|closed|not\s*yet\s*open)\b/.test(btnLower) ||
    /\b(waitlist|full|sold\s*out|not\s*yet\s*open|0\s*(?:spots?|open|left|remaining))\b/.test(
      availLower,
    )
  ) {
    const wlMatch = availLower.match(/(\d+)\s*(?:on\s*)?waitlist/);
    return {
      openSpots: 0,
      totalSpots,
      waitlistCount: wlMatch ? Number(wlMatch[1]) : btnLower.includes("waitlist") ? 1 : 0,
    };
  }

  // Parse explicit spot count if Mindbody displays it (e.g. "3 spots left", "5 of 30 open")
  const ofMatch = availLower.match(/(\d+)\s*(?:of|\/)\s*(\d+)\s*(?:spots?|open|available)?/);
  if (ofMatch) {
    const open = Number(ofMatch[1]);
    const cap = Number(ofMatch[2]);
    return {
      openSpots: Math.max(0, open),
      totalSpots: Math.max(cap, open),
      waitlistCount: 0,
    };
  }

  const leftMatch = availLower.match(/(\d+)\s*(?:spots?|spaces?|open|left|remaining|available)/);
  if (leftMatch) {
    const open = Number(leftMatch[1]);
    return {
      openSpots: Math.max(0, open),
      totalSpots: Math.max(totalSpots, open),
      waitlistCount: 0,
    };
  }

  // Active registration button with no explicit spot cap shown
  if (/\b(register|book|sign\s*up)\b/.test(btnLower)) {
    return {
      openSpots: Math.min(10, totalSpots),
      totalSpots,
      waitlistCount: 0,
    };
  }

  // Empty/disabled cart button (registration closed or unavailable online)
  return {
    openSpots: 0,
    totalSpots,
    waitlistCount: 0,
  };
}

function detectGoalieFree(rawTitle: string, notes: string | null, category: Category): boolean {
  if (category === "hockey_dropin") {
    return true;
  }
  if (category !== "stick_and_puck") {
    return false;
  }
  const combined = `${rawTitle}\n${notes ?? ""}`.toLowerCase();
  return /goalies?[^.\n]*(?:free|complimentary|no\s*charge|no\s*fee|free\s*of\s*charge)/i.test(
    combined,
  );
}

export async function collectRichmondOval(
  facility: FacilitySeed,
  window: IngestWindow,
  log: IngestLogger,
): Promise<NormalizedSession[]> {
  const startDate = new Date(Math.max(window.from.getTime(), Date.now())).toLocaleDateString(
    "en-CA",
    { timeZone: TIMEZONE },
  );
  const url = `${WIDGET_MARKUP_URL}?options%5Bstart_date%5D=${encodeURIComponent(startDate)}`;

  const payload = await fetchJson<MindbodyLoadMarkupResponse>(url, {
    timeoutMs: 8_000,
    headers: {
      Origin: "https://richmondoval.ca",
      Referer: RICHMOND_OVAL_DROPIN_URL,
    },
  });

  const html = payload.class_sessions ?? "";
  if (!html) {
    log.warn("  richmond-oval: empty class_sessions payload from Mindbody widget");
    return [];
  }

  const blocks = html.split('<div class="bw-session"').slice(1);
  log.info(`  richmond-oval: ${blocks.length} raw Mindbody session block(s)`);

  const sessions = new Map<string, NormalizedSession>();

  for (const block of blocks) {
    // Skip canceled sessions
    if (/bw-session--canceled|bw-session__canceled--show/.test(block)) continue;

    const id = block.match(/id="(\d+)"/)?.[1] ?? null;
    const mboClassId = block.match(/data-bw-widget-mbo-class-id="(\d+)"/)?.[1] ?? null;

    const startAttr = block.match(/class="hc_starttime"[^>]*datetime="([^"]+)"/)?.[1];
    const endAttr = block.match(/class="hc_endtime"[^>]*datetime="([^"]+)"/)?.[1];
    if (!startAttr || !endAttr) continue;

    const startIso = startAttr.length === 16 ? `${startAttr}:00` : startAttr;
    const endIso = endAttr.length === 16 ? `${endAttr}:00` : endAttr;
    const startTime = fromZonedTime(startIso, TIMEZONE);
    const endTime = fromZonedTime(endIso, TIMEZONE);

    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) continue;
    if (startTime < window.from || startTime >= window.to) continue;

    // Extract display name (strip hidden "Ice - " prefix if present)
    const nameHtml = block.match(/class="bw-session__name"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
    const withoutHiddenType = nameHtml.replace(
      /<span[^>]*class="bw-session__type"[^>]*>[\s\S]*?<\/span>/gi,
      "",
    );
    const rawTitle = cleanTitle(stripTags(withoutHiddenType) || stripTags(nameHtml));
    if (!rawTitle) continue;

    const category = resolveOvalCategory(rawTitle);
    if (!category) continue;

    const roomHtml = block.match(/class="bw-session__room"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
    const rink = stripTags(roomHtml).replace(/^Room:\s*/i, "").trim() || null;

    const availHtml =
      block.match(/class="bw-session__availability[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
    const availabilityText = stripTags(availHtml);

    const btnHtml =
      block.match(/class="bw-widget__cart_button"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? "";
    const buttonText = stripTags(btnHtml);

    const { openSpots, totalSpots, waitlistCount } = parseAvailability(
      availabilityText,
      buttonText,
      category,
    );

    const descHtml =
      block.match(/class="bw-session__description"[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/)?.[1] ??
      block.match(/class="bw-session__description"[^>]*>([\s\S]*?)<\/div>/)?.[1] ??
      "";
    const parsedNotes = sanitizeSessionNotes(descHtml);
    const notes = parsedNotes
      ? `${OVAL_STANDARD_NOTES}\n${parsedNotes}`
      : OVAL_STANDARD_NOTES;
    const requirements = extractSessionRequirements(notes, rawTitle);
    const isGoalieFree = detectGoalieFree(rawTitle, notes, category);

    const key = sessionKey(facility.slug, startTime, category);
    if (sessions.has(key)) continue;

    sessions.set(key, {
      facilitySlug: facility.slug,
      rawTitle,
      category,
      rink,
      startTime,
      endTime,
      totalSpots,
      openSpots,
      waitlistCount,
      isGoalieFree,
      goalieSpots: null,
      goaliesRegistered: null,
      cost: null,
      bookingUrl: RICHMOND_OVAL_DROPIN_URL,
      source: "live",
      activityId: mboClassId ? Number(mboClassId) : null,
      externalId: id ? `mindbody:${id}` : null,
      requirements,
      notes,
    });
  }

  return [...sessions.values()];
}
