import type { SessionDTO } from "./queries";
import { formatDayHeading, formatTimeRange } from "./time";

export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/**
 * Share a session via the Web Share API when available, falling back to
 * copying a formatted summary and rink URL to the clipboard.
 */
export async function shareSession(session: SessionDTO): Promise<ShareResult> {
  const formattedDate = formatDayHeading(session.startTime);
  const formattedTime = formatTimeRange(session.startTime, session.endTime);

  const title = `${session.rawTitle} at ${session.facilityName}`;
  const text = `${session.rawTitle} · ${session.facilityName}\n${formattedDate} (${formattedTime})${
    session.openSpots > 0 ? ` · ${session.openSpots} spots open` : ""
  }`;
  const url = `https://www.icefinder.ca/rinks/${session.facilitySlug}`;

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return "cancelled";
      }
      // Fall through to clipboard fallback if native share fails unexpectedly
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      return "copied";
    } catch {
      return "failed";
    }
  }

  return "failed";
}
