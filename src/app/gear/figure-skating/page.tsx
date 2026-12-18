import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { Footer } from "@/components/Footer";
import { GearGrid } from "@/components/GearGrid";
import { getFigureSkatingGear } from "@/lib/affiliates";

export const metadata: Metadata = {
  title: {
    absolute: "Figure Skating Accessories & Rink Bag Essentials | IceFinder",
  },
  description:
    "Essential figure skating accessories for Metro Vancouver buy-ons and StarSkate practice: hard blade guards, practice tights, thermal gloves, off-ice spinners, and knee pads.",
  alternates: {
    canonical: "https://www.icefinder.ca/gear/figure-skating",
  },
  openGraph: {
    title: "Figure Skating Accessories & Rink Bag Essentials | IceFinder",
    description:
      "Essential figure skating accessories for Metro Vancouver buy-ons and StarSkate practice.",
    url: "https://www.icefinder.ca/gear/figure-skating",
    siteName: "IceFinder",
    locale: "en_CA",
    type: "website",
  },
};

export default function FigureSkatingGearPage() {
  const items = getFigureSkatingGear();

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-ice-900 text-white">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-ice-100">
            <Link
              href="/gear"
              className="inline-flex items-center gap-1.5 hover:text-white transition"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              All Gear
            </Link>
            <span aria-hidden>·</span>
            <Link href="/figure-skating" className="hover:text-white transition">
              Figure Skating Buy-Ons
            </Link>
          </div>

          <div className="mt-4 flex items-start gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-ice-100 ring-1 ring-white/15">
              <Sparkles className="size-5" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Figure Skating Accessories &amp; Rink Bag Essentials
              </h1>
              <p className="mt-1.5 text-sm text-ice-100/90 leading-relaxed">
                Curated rink bag staples for early-morning buy-ons, StarSkate
                sessions, and off-ice training.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-8">
        <GearGrid items={items} category="figure_buyon" />

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Looking for Figure Skating Buy-Ons?
            </h2>
            <p className="text-xs text-slate-600">
              View live figure skating practice ice and buy-on availability across Metro Vancouver.
            </p>
          </div>
          <Link
            href="/figure-skating"
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ice-900 px-4 text-xs font-semibold text-white hover:bg-ice-700 transition"
          >
            Browse Figure Skating Ice
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        <p className="text-xs text-slate-500">
          As an Amazon Associate I earn from qualifying purchases.
        </p>

        <Footer />
      </main>
    </div>
  );
}
