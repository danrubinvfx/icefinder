"use client";

import { useEffect, useId, useState } from "react";
import { X, MapPinPlus, CheckCircle2, Loader2, Send } from "lucide-react";

export interface RequestRinkModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DISCIPLINES = [
  "Public Skate",
  "Drop-in Hockey",
  "Stick & Puck",
  "Figure Skating",
] as const;

export function RequestRinkModal({ isOpen, onClose }: RequestRinkModalProps) {
  const [rinkName, setRinkName] = useState("");
  const [city, setCity] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [sessionTypes, setSessionTypes] = useState<string[]>([]);
  const [requesterEmail, setRequesterEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const titleId = useId();
  const rinkInputId = useId();
  const cityInputId = useId();
  const urlInputId = useId();
  const emailInputId = useId();

  useEffect(() => {
    if (isOpen) {
      setRinkName("");
      setCity("");
      setWebsiteUrl("");
      setSessionTypes([]);
      setRequesterEmail("");
      setStatus("idle");
      setErrorMessage("");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (status !== "success") return;
    const timer = setTimeout(() => {
      onClose();
    }, 2400);
    return () => clearTimeout(timer);
  }, [status, onClose]);

  if (!isOpen) return null;

  const toggleDiscipline = (discipline: string) => {
    setSessionTypes((prev) =>
      prev.includes(discipline)
        ? prev.filter((item) => item !== discipline)
        : [...prev, discipline],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rinkName.trim() || !city.trim()) {
      setStatus("error");
      setErrorMessage("Please enter both the rink name and city/municipality.");
      return;
    }

    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/rink-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rinkName: rinkName.trim(),
          city: city.trim(),
          websiteUrl: websiteUrl.trim() || undefined,
          sessionTypes,
          requesterEmail: requesterEmail.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit rink request.");
      }
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error ? err.message : "An unexpected error occurred. Please try again.",
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-ice-100 bg-gradient-to-r from-ice-50 via-sky-50 to-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-ice-600 text-white shadow-xs">
              <MapPinPlus className="size-4.5" aria-hidden />
            </span>
            <div>
              <h3 id={titleId} className="text-base font-bold text-slate-900">
                Missing a Rink?
              </h3>
              <p className="text-xs font-medium text-slate-600">
                Suggest an arena to add to IceFinder
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-white/80 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-ice-500 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="px-5 py-4">
          {status === "success" ? (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="mx-auto size-11 text-emerald-600" aria-hidden />
              <h4 className="text-base font-bold text-slate-900">Request Received!</h4>
              <p className="text-sm text-slate-600">
                Thanks for helping expand IceFinder. We&apos;ll review{" "}
                <span className="font-semibold text-slate-800">{rinkName}</span> soon.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor={rinkInputId} className="block text-xs font-semibold text-slate-700">
                  Rink / Arena Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id={rinkInputId}
                  type="text"
                  required
                  value={rinkName}
                  onChange={(e) => setRinkName(e.target.value)}
                  placeholder="e.g., Port Coquitlam Community Centre"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ice-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ice-500/20"
                />
              </div>

              <div>
                <label htmlFor={cityInputId} className="block text-xs font-semibold text-slate-700">
                  City / Municipality <span className="text-rose-600">*</span>
                </label>
                <input
                  id={cityInputId}
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Port Coquitlam"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ice-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ice-500/20"
                />
              </div>

              <div>
                <label htmlFor={urlInputId} className="block text-xs font-semibold text-slate-700">
                  Schedule URL <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id={urlInputId}
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ice-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ice-500/20"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  Disciplines Wanted
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {DISCIPLINES.map((discipline) => {
                    const selected = sessionTypes.includes(discipline);
                    return (
                      <button
                        key={discipline}
                        type="button"
                        onClick={() => toggleDiscipline(discipline)}
                        aria-pressed={selected}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          selected
                            ? "bg-ice-900 text-white shadow-2xs"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {discipline}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor={emailInputId} className="block text-xs font-semibold text-slate-700">
                  Email for launch notification{" "}
                  <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id={emailInputId}
                  type="email"
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ice-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ice-500/20"
                />
              </div>

              {status === "error" && errorMessage && (
                <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {errorMessage}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-ice-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-ice-700 disabled:opacity-60 cursor-pointer"
                >
                  {status === "loading" ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" aria-hidden />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="size-3.5" aria-hidden />
                      Submit Rink Request
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
