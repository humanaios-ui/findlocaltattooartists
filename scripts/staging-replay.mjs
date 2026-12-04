#!/usr/bin/env node
/**
 * Staging replay runner. Opt in with FLTA_STAGING_REPLAY=1 and STAGING_BASE_URL.
 * Refuses the production hosts listed in src/lib/staging-replay.ts.
 * Does not read or print secrets. See docs/staging-replay.md.
 *
 * This file stays JavaScript so it runs on the CI Node version without a
 * TypeScript loader. The decision helpers are duplicated in a short form
 * below and tested from the TypeScript source; keep the host lists in sync.
 */
import { readFileSync } from "node:fs";

const PRODUCTION_HOSTS = new Set([
  "findlocaltattooartists.com",
  "www.findlocaltattooartists.com",
  "findlocaltattooartists.vercel.app",
]);

function classify(raw) {
  const value = (raw ?? "").trim();
  if (!value) return "missing";
  let url;
  try {
    url = new URL(value);
  } catch {
    return "unparsable";
  }
  if (url.protocol !== "https:") return "not-https";
  if (PRODUCTION_HOSTS.has(url.hostname.toLowerCase())) return "production-host";
  return "ok";
}

function decide(enabled, baseUrl) {
  const kind = classify(baseUrl);
  if (kind === "production-host") return "refuse-production";
  if (!enabled) return "skip";
  if (kind !== "ok") return "refuse-url";
  return "run";
}

function comingSoon(html) {
  return /coming soon/i.test(html) && !/artist login/i.test(html);
}

async function probe(baseUrl) {
  const origin = new URL(baseUrl).origin;
  const home = await fetch(origin + "/", { redirect: "manual" });
  const html = await home.text();
  if (comingSoon(html)) {
    throw new Error("The origin served Coming Soon. Point STAGING_BASE_URL at an isolated marketplace deploy, not the apex route.");
  }
  const paths = ["/", "/search", "/phoenix", "/fort-walton-beach", "/terms", "/privacy", "/artist/login", "/artist/signup"];
  const rows = [];
  for (const path of paths) {
    const response = await fetch(origin + path, { redirect: "manual" });
    rows.push({ path, status: response.status, ok: response.status === 200 });
  }
  return rows;
}

async function main() {
  const enabled = process.env.FLTA_STAGING_REPLAY === "1";
  const baseUrl = process.env.STAGING_BASE_URL ?? "";
  const decision = decide(enabled, baseUrl);

  if (decision === "skip") {
    console.log("staging-replay: skipped (set FLTA_STAGING_REPLAY=1 and STAGING_BASE_URL to run)");
    process.exit(0);
  }
  if (decision === "refuse-production") {
    console.error("staging-replay: refused. STAGING_BASE_URL points at a production host. Use an isolated staging origin.");
    process.exit(2);
  }
  if (decision === "refuse-url") {
    console.error("staging-replay: refused. STAGING_BASE_URL must be an https URL that is not a production host.");
    process.exit(2);
  }

  console.log("staging-replay: probing", new URL(baseUrl).origin);
  const rows = await probe(baseUrl);
  const failed = rows.filter((row) => !row.ok);
  for (const row of rows) console.log(`  ${row.status} ${row.path}`);
  if (failed.length) {
    console.error("staging-replay: public pages failed", failed.map((row) => row.path).join(", "));
    process.exit(1);
  }
  console.log("staging-replay: public pages passed. Authenticated steps (sign-up through removal) are not run by this scaffold yet; follow docs/staging-replay.md.");
  // Touch the source list so a missing file fails loudly in the repo.
  readFileSync(new URL("../src/lib/staging-replay.ts", import.meta.url));
}

main().catch((error) => {
  console.error("staging-replay:", error instanceof Error ? error.message : error);
  process.exit(1);
});
