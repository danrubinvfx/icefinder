"use client";

import { useEffect, useId, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { CalendarPlus, ChevronDown, Download, ExternalLink } from "lucide-react";
import { downloadSessionIcs, getGoogleCalendarUrl } from "@/lib/calendar";
import type { SessionDTO } from "@/lib/queries";

export interface AddToCalendarMenuProps {
  session: SessionDTO;
  variant?: "compact" | "full";
}

export function AddToCalendarMenu({ session, variant = "compact" }: AddToCalendarMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open]);

  const trackSelection = (provider: "google" | "ics") => {
    try {
      track("session_added_to_calendar", {
        facilitySlug: session.facilitySlug,
        category: session.category,
        provider,
      });
    } catch {
      // Non-blocking analytics
    }
  };

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setOpen((prev) => !prev);
  };

  const handleGoogleSelect = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
    trackSelection("google");
    setOpen(false);
  };

  const handleIcsSelect = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    downloadSessionIcs(session);
    trackSelection("ics");
    setOpen(false);
  };

  const googleUrl = getGoogleCalendarUrl(session);

  return (
    <div
      ref={containerRef}
      className={variant === "full" ? "relative w-full" : "relative inline-flex"}
      onClick={(e) => e.stopPropagation()}
    >
      {variant === "full" ? (
        <button
          type="button"
          onClick={handleToggle}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 cursor-pointer"
        >
          <span aria-hidden>📅</span>
          <span>Add to Calendar</span>
          <ChevronDown
            className={`size-3.5 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleToggle}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-label={`Add ${session.rawTitle} to calendar`}
          title="Add to calendar"
          className={`inline-flex min-h-[44px] items-center gap-1 text-xs transition cursor-pointer ${
            open ? "text-ice-700 font-semibold" : "text-slate-600 hover:text-ice-700"
          }`}
        >
          <CalendarPlus className="size-3.5" aria-hidden />
          <span className="sr-only sm:not-sr-only">Calendar</span>
        </button>
      )}

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Calendar options"
          className={`absolute z-30 min-w-[210px] rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-slate-200 ${
            variant === "full"
              ? "left-0 right-0 top-full mt-1.5"
              : "bottom-full right-0 mb-1.5"
          }`}
        >
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            onClick={handleGoogleSelect}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 focus:bg-slate-100 focus:outline-none"
          >
            <span>Google Calendar</span>
            <span className="inline-flex items-center gap-0.5 text-slate-400" aria-hidden>
              ↗
              <ExternalLink className="size-3" />
            </span>
          </a>
          <button
            type="button"
            role="menuitem"
            onClick={handleIcsSelect}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 focus:bg-slate-100 focus:outline-none cursor-pointer"
          >
            <span>Apple / Outlook (.ics)</span>
            <Download className="size-3.5 text-slate-400" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
