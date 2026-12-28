"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

const GA4_ID_REGEX = /^G-[A-Z0-9]+$/i;
const ADMIN_OPT_OUT_KEYS = ["if_admin_opt_out", "tw_admin_opt_out"] as const;

export function parseGa4Id(rawId: string | undefined): string | null {
  const trimmed = rawId?.trim() ?? "";
  if (!trimmed || !GA4_ID_REGEX.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function isAllowedGa4Host(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return normalized === "icefinder.ca" || normalized.endsWith(".icefinder.ca");
}

export interface Ga4GuardContext {
  gaId: string | undefined;
  nodeEnv: string | undefined;
  hostname: string;
  getStorageItem: (key: string) => string | null;
}

export function shouldEnableGa4({
  gaId,
  nodeEnv,
  hostname,
  getStorageItem,
}: Ga4GuardContext): string | null {
  if (nodeEnv !== "production") {
    return null;
  }

  const validId = parseGa4Id(gaId);
  if (!validId) {
    return null;
  }

  if (!isAllowedGa4Host(hostname)) {
    return null;
  }

  for (const key of ADMIN_OPT_OUT_KEYS) {
    try {
      if (getStorageItem(key) === "true") {
        return null;
      }
    } catch {
      return null;
    }
  }

  return validId;
}

function readLocalStorageItem(key: string): string | null {
  return window.localStorage.getItem(key);
}

export function GoogleAnalytics() {
  const rawGaId = process.env.NEXT_PUBLIC_GA4_ID;
  const nodeEnv = process.env.NODE_ENV;
  const validGaId = parseGa4Id(rawGaId);
  const [enabledGaId, setEnabledGaId] = useState<string | null>(null);

  useEffect(() => {
    const resolvedId = shouldEnableGa4({
      gaId: rawGaId,
      nodeEnv,
      hostname: window.location.hostname,
      getStorageItem: readLocalStorageItem,
    });
    setEnabledGaId(resolvedId);
  }, [rawGaId, nodeEnv]);

  if (!validGaId || !enabledGaId) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${enabledGaId}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', ${JSON.stringify(enabledGaId)}, { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
