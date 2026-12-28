"use client";

import { useCallback, useEffect, useState } from "react";
import { trackSortByDistanceEnabled } from "@/lib/analytics";

export interface UserCoordinates {
  lat: number;
  lng: number;
}

const LOCATION_STORAGE_KEY = "icefinder_user_location";
const SORT_PREF_STORAGE_KEY = "icefinder_sort_by_distance";

function parseStoredLocation(raw: string | null): UserCoordinates | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { lat?: unknown; lng?: unknown };
    if (
      typeof parsed.lat === "number" &&
      typeof parsed.lng === "number" &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng)
    ) {
      return { lat: parsed.lat, lng: parsed.lng };
    }
  } catch {
    // ignore malformed storage
  }
  return null;
}

export function useUserLocation() {
  const [location, setLocation] = useState<UserCoordinates | null>(null);
  const [sortByDistance, setSortByDistance] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Restore saved coordinates from localStorage after mount (never triggers browser permission prompt).
  useEffect(() => {
    try {
      const saved = parseStoredLocation(window.localStorage.getItem(LOCATION_STORAGE_KEY));
      if (saved) {
        setLocation(saved);
        const pref = window.localStorage.getItem(SORT_PREF_STORAGE_KEY);
        if (pref === "true") {
          setSortByDistance(true);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistSortPref = useCallback((enabled: boolean) => {
    try {
      window.localStorage.setItem(SORT_PREF_STORAGE_KEY, enabled ? "true" : "false");
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleSortByDistance = useCallback(() => {
    setError(null);

    if (sortByDistance) {
      setSortByDistance(false);
      persistSortPref(false);
      return;
    }

    if (location) {
      setSortByDistance(true);
      persistSortPref(true);
      trackSortByDistanceEnabled();
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Location unavailable — use the municipality filter above instead.");
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: UserCoordinates = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setLocation(coords);
        setSortByDistance(true);
        setLoading(false);
        setError(null);
        try {
          window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(coords));
          window.localStorage.setItem(SORT_PREF_STORAGE_KEY, "true");
        } catch {
          // ignore storage errors
        }
        trackSortByDistanceEnabled();
      },
      (err) => {
        setLoading(false);
        setSortByDistance(false);
        if (err.code === err.PERMISSION_DENIED) {
          setError("Location blocked — use the municipality filter above instead.");
        } else {
          setError("Couldn't determine your location — use the municipality filter above instead.");
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 300000,
      },
    );
  }, [location, persistSortPref, sortByDistance]);

  const clearLocation = useCallback(() => {
    setLocation(null);
    setSortByDistance(false);
    setError(null);
    try {
      window.localStorage.removeItem(LOCATION_STORAGE_KEY);
      window.localStorage.removeItem(SORT_PREF_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  return {
    location,
    sortByDistance,
    loading,
    error,
    toggleSortByDistance,
    clearLocation,
  };
}
