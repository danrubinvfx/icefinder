import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/Footer";
import { GearGrid } from "@/components/GearGrid";
import { getHockeyGear } from "@/lib/affiliates";

export const metadata: Metadata = {
  title: {
    absolute: "Hockey & Stick-and-Puck Accessories | IceFinder",
  },
  description:
    "Rink bag essentials for Metro Vancouver drop-in hockey and stick-and-puck sessions: skate soakers, walking blade guards, gear deodorizer spray, and spare waxed laces.",
  alternates: {
    canonical: "https://www.icefinder.ca/gear/hockey",
  },
  openGraph: {
    title: "Hockey & Stick-and-Puck Accessories | IceFinder",
    description:
      "Rink bag essentials for Metro Vancouver drop-in hockey and stick-and-puck sessions.",
    url: "https://www.icefinder.ca/gear/hockey",
    siteName: "IceFinder",
    locale: "en_CA",
    type: "website",
  },
};

export default function HockeyGearPage() {
  const items = getHockeyGear();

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
            <Link href="/drop-in-hockey" className="hover:text-white transition">
              Drop-In Hockey
            </Link>
            <span aria-hidden>·</span>
            <Link href="/stick-and-puck" className="hover:text-white transition">
              Stick &amp; Puck
            </Link>
          </div>

          <div className="mt-4 flex items-start gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-ice-100 ring-1 ring-white/15">
              <ShieldCheck className="size-5" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Hockey &amp; Stick-and-Puck Accessories
              </h1>
              <p className="mt-1.5 text-sm text-ice-100/90 leading-relaxed">
                Blade protection, bag care, and spare essentials for Metro Vancouver
                adult shinny and stick-and-puck sessions.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-8">
        <GearGrid items={items} category="hockey_dropin" />

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Looking for Hockey Ice Time?
            </h2>
            <p className="text-xs text-slate-600">
              Check live open spots for adult drop-in hockey and stick-and-puck across Metro Vancouver.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/drop-in-hockey"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-ice-900 px-4 text-xs font-semibold text-white hover:bg-ice-700 transition"
            >
              Drop-In Hockey
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
            <Link
              href="/stick-and-puck"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-ice-50 px-4 text-xs font-semibold text-ice-800 ring-1 ring-ice-200 hover:bg-ice-100 transition"
            >
              Stick &amp; Puck
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          As an Amazon Associate I earn from qualifying purchases.
        </p>

        <Footer />
      </main>
    </div>
  );
}
