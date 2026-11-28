"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { ENGAGEMENT_COUNT_KEY, ENGAGEMENT_EVENT, recordEngagement } from "@/lib/analytics";

const DISMISSED_KEY = "icefinder_install_dismissed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [engaged, setEngaged] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isStandalone =
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone) ||
      window.matchMedia("(display-mode: standalone)").matches;
    if (isStandalone) return;

    try {
      if (window.localStorage.getItem(DISMISSED_KEY) === "1") {
        return;
      }
    } catch {
      return;
    }

    setDismissed(false);

    const ios =
      !(window.navigator as Navigator & { standalone?: boolean }).standalone &&
      /iPhone|iPad|iPod/.test(navigator.userAgent);
    setIsIosSafari(ios);

    const count = recordEngagement(1);
    if (count >= 2) {
      setEngaged(true);
    }

    const onEngagement = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === "number" && detail >= 2) {
        setEngaged(true);
        return;
      }
      try {
        const current = Number.parseInt(window.localStorage.getItem(ENGAGEMENT_COUNT_KEY) || "0", 10);
        if (current >= 2) setEngaged(true);
      } catch {
        // ignore storage errors
      }
    };

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setDismissed(true);
      try {
        window.localStorage.setItem(DISMISSED_KEY, "1");
      } catch {
        // ignore
      }
    };

    window.addEventListener(ENGAGEMENT_EVENT, onEngagement);
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener(ENGAGEMENT_EVENT, onEngagement);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // ignore
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDismissed(true);
        try {
          window.localStorage.setItem(DISMISSED_KEY, "1");
        } catch {
          // ignore
        }
      }
    } finally {
      setDeferredPrompt(null);
    }
  };

  const canShow = !dismissed && engaged && (Boolean(deferredPrompt) || isIosSafari);
  if (!canShow) return null;

  return (
    <div
      role="region"
      aria-label="Install IceFinder app"
      className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-md rounded-2xl border border-slate-700/80 bg-[#090d16]/95 p-3.5 text-white shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center gap-3">
        <img
          src="/icon-192.png"
          alt=""
          width={40}
          height={40}
          className="size-10 shrink-0 rounded-xl ring-1 ring-white/10"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold tracking-tight text-white">
            Add IceFinder to Home Screen
          </p>
          {deferredPrompt ? (
            <p className="mt-0.5 text-xs text-slate-300">
              1-tap access to live Metro Van rink spots.
            </p>
          ) : (
            <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-slate-300">
              <span>Tap Share</span>
              <span
                className="inline-flex items-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-sky-300 ring-1 ring-slate-700"
                aria-hidden
              >
                <Share className="size-3" />
                <span>↑</span>
              </span>
              <span>then &apos;Add to Home Screen&apos; for 1-tap rink checks.</span>
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
            >
              <Download className="size-3.5" aria-hidden />
              Install App
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
