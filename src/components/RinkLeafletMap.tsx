"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { FacilityContact } from "@/lib/facilities";

export interface MapPinData {
  facility: FacilityContact;
  sessionCount: number;
  hasGoalieOpen: boolean;
  hasBuyonOpen: boolean;
}

interface RinkLeafletMapProps {
  pins: MapPinData[];
  selectedSlug: string | null;
  onSelectFacility: (slug: string) => void;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createPinIcon(pin: MapPinData, isSelected: boolean): L.DivIcon {
  const { sessionCount, hasGoalieOpen, hasBuyonOpen, facility } = pin;

  let bgClass = "bg-slate-800/90 text-slate-400 border-slate-600/80 opacity-75";
  let labelClass = "text-slate-400 bg-slate-950/80 border-slate-800/70";
  let dotHtml = "";

  if (sessionCount > 0) {
    labelClass = "text-slate-100 bg-slate-950/90 border-slate-700/70";
    if (hasGoalieOpen) {
      bgClass = "bg-amber-500 text-slate-950 border-amber-200 shadow-lg shadow-amber-500/30";
      dotHtml = `<span class="ml-1 inline-block size-1.5 rounded-full bg-slate-950"></span>`;
    } else if (hasBuyonOpen) {
      bgClass = "bg-sky-500 text-white border-sky-200 shadow-lg shadow-sky-500/30";
      dotHtml = `<span class="ml-1 inline-block size-1.5 rounded-full bg-white"></span>`;
    } else {
      bgClass = "bg-emerald-500 text-slate-950 border-emerald-200 shadow-lg shadow-emerald-500/30";
    }
  }

  const ringClass = isSelected
    ? "ring-4 ring-white scale-110 z-50 opacity-100"
    : "hover:scale-105";

  const label = sessionCount > 0 ? String(sessionCount) : "0";

  return L.divIcon({
    className: "icefinder-map-pin",
    html: `
      <div class="group relative flex flex-col items-center -translate-x-1/2 -translate-y-1/2 cursor-pointer hover:z-50" title="${escapeHtml(facility.name)}">
        <div class="flex items-center justify-center rounded-full border-2 px-2 py-0.5 text-[11px] font-extrabold leading-tight tabular-nums transition-transform ${bgClass} ${ringClass}">
          <span>${label}</span>${dotHtml}
        </div>
        <div class="mt-0.5 whitespace-nowrap rounded px-1 py-px text-[9px] font-semibold leading-tight shadow-sm backdrop-blur-xs border ${labelClass}">
          ${escapeHtml(facility.name.replace(/\s*(Recreation Centre|Community Centre|Sport & Leisure Complex|Sports Centre|Community Recreation Centre)\s*/gi, "").trim() || facility.name)}
        </div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export default function RinkLeafletMap({
  pins,
  selectedSlug,
  onSelectFacility,
}: RinkLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectFacility);
  onSelectRef.current = onSelectFacility;

  // Initialize Leaflet map once on mount
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [49.205, -122.91],
      zoom: 11.5,
      zoomSnap: 0.5,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Update markers whenever pins or selectedSlug changes
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    for (const pin of pins) {
      const isSelected = pin.facility.slug === selectedSlug;
      const marker = L.marker([pin.facility.lat, pin.facility.lng], {
        icon: createPinIcon(pin, isSelected),
        zIndexOffset: isSelected ? 1000 : pin.sessionCount > 0 ? 100 : 0,
      });

      marker.on("click", () => {
        onSelectRef.current(pin.facility.slug);
      });

      marker.addTo(layer);
    }
  }, [pins, selectedSlug]);

  // Pan smoothly to selected arena
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedSlug) return;
    const target = pins.find((p) => p.facility.slug === selectedSlug);
    if (target) {
      map.panTo([target.facility.lat, target.facility.lng], { animate: true });
    }
  }, [selectedSlug, pins]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full bg-slate-950"
      aria-label="Interactive map of Metro Vancouver skating rinks and arenas"
    />
  );
}
