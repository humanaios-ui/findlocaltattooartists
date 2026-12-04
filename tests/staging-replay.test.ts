import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PRODUCTION_HOSTS,
  REPLAY_STEPS,
  classifyStagingUrl,
  decideRun,
  isComingSoonHtml,
  readStagingConfig,
  redactEmail,
} from "../src/lib/staging-replay";

describe("staging replay guards", () => {
  it("names the production hosts that must never be targeted", () => {
    expect([...PRODUCTION_HOSTS].sort()).toEqual([
      "findlocaltattooartists.com",
      "findlocaltattooartists.vercel.app",
      "www.findlocaltattooartists.com",
    ]);
  });

  it("accepts only https origins that are not those hosts", () => {
    expect(classifyStagingUrl("https://flta-staging.example.test")).toBe("ok");
    expect(classifyStagingUrl("https://findlocaltattooartists.com")).toBe("production-host");
    expect(classifyStagingUrl("https://www.findlocaltattooartists.com/search")).toBe("production-host");
    expect(classifyStagingUrl("https://findlocaltattooartists.vercel.app")).toBe("production-host");
    expect(classifyStagingUrl("http://flta-staging.example.test")).toBe("not-https");
    expect(classifyStagingUrl("not a url")).toBe("unparsable");
    expect(classifyStagingUrl("")).toBe("missing");
    expect(classifyStagingUrl(undefined)).toBe("missing");
  });

  it("skips when not opted in, refuses a production URL even then, and runs only when both are set", () => {
    expect(decideRun({ enabled: false, baseUrl: "" })).toBe("skip");
    expect(decideRun({ enabled: true, baseUrl: "" })).toBe("refuse-url");
    expect(decideRun({ enabled: false, baseUrl: "https://findlocaltattooartists.com" })).toBe("refuse-production");
    expect(decideRun({ enabled: true, baseUrl: "https://findlocaltattooartists.com" })).toBe("refuse-production");
    expect(decideRun({ enabled: true, baseUrl: "https://flta-staging.example.test" })).toBe("run");
  });

  it("reads the opt-in from the environment and does not invent a URL", () => {
    expect(readStagingConfig({ FLTA_STAGING_REPLAY: "1", STAGING_BASE_URL: " https://flta-staging.example.test/ " })).toEqual({
      enabled: true,
      baseUrl: "https://flta-staging.example.test/",
    });
    expect(readStagingConfig({}).enabled).toBe(false);
  });

  it("redacts emails and spots a Coming Soon homepage", () => {
    expect(redactEmail("rosa@demo.invalid")).toBe("r***@demo.invalid");
    expect(isComingSoonHtml("<title>Find Local Tattoo Artists | Coming Soon</title>")).toBe(true);
    expect(isComingSoonHtml("<title>Poco Loco’s Local Tattoo Artists</title><a href=\"/artist/login\">Artist login</a>")).toBe(false);
  });

  it("keeps the script's host list in sync with the source list, and documents twelve steps", () => {
    const script = readFileSync("scripts/staging-replay.mjs", "utf8");
    for (const host of PRODUCTION_HOSTS) expect(script).toContain(host);
    expect(REPLAY_STEPS).toHaveLength(12);
    expect(REPLAY_STEPS[0].id).toBe("R-host");
    expect(REPLAY_STEPS.at(-1)?.id).toBe("R-remove");
  });
});
