import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  GoogleAnalytics,
  isAllowedGa4Host,
  parseGa4Id,
  shouldEnableGa4,
} from "../src/components/analytics/GoogleAnalytics";

function createStorage(entries: Record<string, string> = {}) {
  return (key: string) => (key in entries ? entries[key] : null);
}

test("parseGa4Id returns null when missing or malformed", () => {
  assert.equal(parseGa4Id(undefined), null);
  assert.equal(parseGa4Id(""), null);
  assert.equal(parseGa4Id("   "), null);
  assert.equal(parseGa4Id("UA-12345-1"), null);
  assert.equal(parseGa4Id("G-"), null);
  assert.equal(parseGa4Id("G-123_ABC"), null);
  assert.equal(parseGa4Id("123456"), null);
});

test("parseGa4Id trims and accepts valid G- measurement IDs", () => {
  assert.equal(parseGa4Id("G-ABC123XYZ"), "G-ABC123XYZ");
  assert.equal(parseGa4Id("  g-ab12cd  "), "g-ab12cd");
});

test("isAllowedGa4Host allows icefinder.ca and subdomains only", () => {
  assert.equal(isAllowedGa4Host("icefinder.ca"), true);
  assert.equal(isAllowedGa4Host("www.icefinder.ca"), true);
  assert.equal(isAllowedGa4Host("WWW.ICEFINDER.CA"), true);
  assert.equal(isAllowedGa4Host("localhost"), false);
  assert.equal(isAllowedGa4Host("icefinder.vercel.app"), false);
  assert.equal(isAllowedGa4Host("evilicefinder.ca"), false);
});

test("shouldEnableGa4 returns null outside production", () => {
  for (const nodeEnv of ["development", "test", undefined]) {
    assert.equal(
      shouldEnableGa4({
        gaId: "G-ABC123XYZ",
        nodeEnv,
        hostname: "www.icefinder.ca",
        getStorageItem: createStorage(),
      }),
      null,
    );
  }
});

test("shouldEnableGa4 returns null when GA4 ID is missing or malformed", () => {
  for (const gaId of [undefined, "", "   ", "UA-12345", "G-bad_id"]) {
    assert.equal(
      shouldEnableGa4({
        gaId,
        nodeEnv: "production",
        hostname: "www.icefinder.ca",
        getStorageItem: createStorage(),
      }),
      null,
    );
  }
});

test("shouldEnableGa4 returns null on non-icefinder.ca hosts", () => {
  for (const hostname of ["localhost", "127.0.0.1", "icefinder-preview.vercel.app", "noticefinder.ca"]) {
    assert.equal(
      shouldEnableGa4({
        gaId: "G-ABC123XYZ",
        nodeEnv: "production",
        hostname,
        getStorageItem: createStorage(),
      }),
      null,
    );
  }
});

test("shouldEnableGa4 returns null when admin opt-out is set in localStorage", () => {
  assert.equal(
    shouldEnableGa4({
      gaId: "G-ABC123XYZ",
      nodeEnv: "production",
      hostname: "www.icefinder.ca",
      getStorageItem: createStorage({ if_admin_opt_out: "true" }),
    }),
    null,
  );

  assert.equal(
    shouldEnableGa4({
      gaId: "G-ABC123XYZ",
      nodeEnv: "production",
      hostname: "icefinder.ca",
      getStorageItem: createStorage({ tw_admin_opt_out: "true" }),
    }),
    null,
  );

  assert.equal(
    shouldEnableGa4({
      gaId: "G-ABC123XYZ",
      nodeEnv: "production",
      hostname: "www.icefinder.ca",
      getStorageItem: () => {
        throw new Error("SecurityError");
      },
    }),
    null,
  );
});

test("shouldEnableGa4 returns validated ID when all production guards pass", () => {
  assert.equal(
    shouldEnableGa4({
      gaId: " G-ABC123XYZ ",
      nodeEnv: "production",
      hostname: "www.icefinder.ca",
      getStorageItem: createStorage({ if_admin_opt_out: "false" }),
    }),
    "G-ABC123XYZ",
  );
});

test("GoogleAnalytics renders null when env var is missing or malformed", () => {
  const prevId = process.env.NEXT_PUBLIC_GA4_ID;
  try {
    delete process.env.NEXT_PUBLIC_GA4_ID;
    assert.equal(renderToStaticMarkup(React.createElement(GoogleAnalytics)), "");

    process.env.NEXT_PUBLIC_GA4_ID = "INVALID";
    assert.equal(renderToStaticMarkup(React.createElement(GoogleAnalytics)), "");
  } finally {
    if (prevId === undefined) {
      delete process.env.NEXT_PUBLIC_GA4_ID;
    } else {
      process.env.NEXT_PUBLIC_GA4_ID = prevId;
    }
  }
});
