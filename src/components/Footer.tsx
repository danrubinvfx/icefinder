"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Map, MapPinPlus } from "lucide-react";
import { RequestRinkModal } from "./RequestRinkModal";

export function Footer() {
  const [requestModalOpen, setRequestModalOpen] = useState(false);

  return (
    <footer className="mt-8 border-t border-slate-200/80 pt-6 pb-20 text-center text-xs leading-relaxed text-slate-600">
      <div className="mx-auto max-w-2xl space-y-3 px-4">
        <div className="flex flex-wrap items-center justify-center gap-2 pb-1">
          <Link
            href="/map"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs ring-1 ring-slate-200 hover:bg-slate-100 hover:text-ice-700 transition"
          >
            <Map className="size-3.5 text-ice-600" aria-hidden />
            Interactive Rink Map
          </Link>
          <button
            type="button"
            onClick={() => setRequestModalOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-ice-50 px-3.5 py-1.5 text-xs font-semibold text-ice-800 ring-1 ring-ice-200 hover:bg-ice-100 transition cursor-pointer"
          >
            <MapPinPlus className="size-3.5 text-ice-600" aria-hidden />
            Missing a Rink?
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-700 font-medium">
          <span className="text-slate-800 font-bold">Browse by Sport:</span>
          <Link href="/figure-skating" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Figure Skating Buy-ons
          </Link>
          <span>·</span>
          <Link href="/drop-in-hockey" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Drop-In Hockey
          </Link>
          <span>·</span>
          <Link href="/stick-and-puck" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Stick &amp; Puck
          </Link>
          <span>·</span>
          <Link href="/public-skate" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Public Skating
          </Link>
          <span>·</span>
          <Link href="/richmond?category=hockey_dropin" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Richmond Drop-In Hockey
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-700 font-medium">
          <span className="text-slate-800 font-bold">Drop-in Ice Schedules:</span>
          <Link href="/burnaby" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Burnaby
          </Link>
          <span>·</span>
          <Link href="/vancouver" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Vancouver
          </Link>
          <span>·</span>
          <Link href="/richmond" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Richmond
          </Link>
          <span>·</span>
          <Link href="/coquitlam" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Coquitlam
          </Link>
          <span>·</span>
          <Link href="/delta" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Delta
          </Link>
          <span>·</span>
          <Link href="/maple-ridge" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Maple Ridge
          </Link>
          <span>·</span>
          <Link href="/ottawa" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Ottawa (Beta)
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-700 font-medium">
          <span className="text-slate-800 font-bold">Popular Arenas:</span>
          <Link href="/rinks/rosemary-brown" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Rosemary Brown
          </Link>
          <span>·</span>
          <Link href="/rinks/bill-copeland" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Bill Copeland
          </Link>
          <span>·</span>
          <Link href="/rinks/scotia-barn" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Scotia Barn
          </Link>
          <span>·</span>
          <Link href="/rinks/richmond-ice-centre" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Richmond Ice Centre
          </Link>
          <span>·</span>
          <Link href="/rinks/minoru" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Minoru Arenas
          </Link>
          <span>·</span>
          <Link href="/rinks/poirier" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Poirier Complex
          </Link>
          <span>·</span>
          <Link href="/rinks/hillcrest" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Hillcrest Rink
          </Link>
          <span>·</span>
          <Link href="/rinks/kitsilano" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Kitsilano Rink
          </Link>
          <span>·</span>
          <Link href="/rinks/robson-square" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Robson Square
          </Link>
          <span>·</span>
          <Link href="/rinks/shipyards-skate-plaza" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Shipyards Skate Plaza
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-700 font-medium">
          <span className="text-slate-800 font-bold">Rink Bag &amp; Gear:</span>
          <Link href="/gear" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            All Gear
          </Link>
          <span>·</span>
          <Link href="/gear/figure-skating" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Figure Skating Gear
          </Link>
          <span>·</span>
          <Link href="/gear/hockey" className="hover:text-ice-600 underline underline-offset-2 py-1 inline-block">
            Hockey &amp; Stick-and-Puck Gear
          </Link>
        </div>
        <p className="text-slate-600 font-normal">
          Schedules and spot availability are synced periodically from municipal recreation
          portals. Times, capacity, and holiday hours are subject to change. Please confirm
          directly with the host facility or city booking page prior to heading to the rink.
        </p>
        <p className="text-xs font-medium text-slate-600">
          Data from Metro Vancouver Municipalities, Canlan Sports &amp; Planet Ice · icefinder.ca ·
          Built for Metro Vancouver skaters
        </p>
        <p className="text-xs text-slate-400">
          As an Amazon Associate I earn from qualifying purchases.
        </p>
      </div>
      <RequestRinkModal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
      />
    </footer>
  );
}
