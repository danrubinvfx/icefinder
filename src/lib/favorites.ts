"use client";

import { useCallback, useEffect, useState } from "react";

export const FAVORITE_RINKS_KEY = "icefinder_favorite_rinks";
export const LAST_CATEGORY_KEY = "icefinder_last_category";
const FAVORITES_CHANGED_EVENT = "icefinder:favorites-changed";

export function readFavoriteRinks(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FAVORITE_RINKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    return [];
  }
}

export function writeFavoriteRinks(slugs: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FAVORITE_RINKS_KEY, JSON.stringify(slugs));
    window.dispatchEvent(new CustomEvent(FAVORITES_CHANGED_EVENT, { detail: slugs }));
  } catch {
    // ignore storage errors
  }
}

export function toggleFavoriteRink(slug: string): string[] {
  const current = readFavoriteRinks();
  const exists = current.includes(slug);
  const next = exists ? current.filter((s) => s !== slug) : [...current, slug];
  writeFavoriteRinks(next);
  return next;
}

export function useFavoriteRinks() {
  const [favoriteRinks, setFavoriteRinks] = useState<string[]>([]);

  useEffect(() => {
    setFavoriteRinks(readFavoriteRinks());

    const onChanged = (e: Event) => {
      const detail = (e as CustomEvent<string[]>).detail;
      if (Array.isArray(detail)) {
        setFavoriteRinks(detail);
      } else {
        setFavoriteRinks(readFavoriteRinks());
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === FAVORITE_RINKS_KEY) {
        setFavoriteRinks(readFavoriteRinks());
      }
    };

    window.addEventListener(FAVORITES_CHANGED_EVENT, onChanged);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(FAVORITES_CHANGED_EVENT, onChanged);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const isFavorite = useCallback(
    (slug: string) => favoriteRinks.includes(slug),
    [favoriteRinks],
  );

  const toggleFavorite = useCallback((slug: string) => {
    const next = toggleFavoriteRink(slug);
    setFavoriteRinks(next);
  }, []);

  return { favoriteRinks, isFavorite, toggleFavorite };
}
