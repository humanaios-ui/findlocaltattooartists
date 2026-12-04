import { describe, expect, it } from "vitest";
import {
  NOINDEX,
  buildIsNoindex,
  canonicalHostname,
  isCanonicalRequest,
  shouldNoindex,
} from "../src/lib/robots";

const canonical = "findlocaltattooartists.com";

describe("canonical host", () => {
  it("is the hostname of the site URL, and follows PUBLIC_SITE_URL when set", () => {
    expect(canonicalHostname({})).toBe(canonical);
    expect(canonicalHostname({ PUBLIC_SITE_URL: "https://staging.example.test/" })).toBe("staging.example.test");
  });

  it("accepts only the canonical host", () => {
    expect(isCanonicalRequest(canonical, canonical)).toBe(true);
    expect(isCanonicalRequest("FindLocalTattooArtists.com", null)).toBe(true);
    expect(isCanonicalRequest("findlocaltattooartists.vercel.app", "findlocaltattooartists.vercel.app")).toBe(false);
    expect(isCanonicalRequest("flta-public-landing.humanaios.workers.dev", null)).toBe(false);
    expect(isCanonicalRequest("humanaios-ui.github.io", null)).toBe(false);
    expect(isCanonicalRequest("localhost", "localhost:4321")).toBe(false);
  });

  it("does not trust a URL host that disagrees with the Host header, or an unparsable header", () => {
    expect(isCanonicalRequest(canonical, "findlocaltattooartists.vercel.app")).toBe(false);
    expect(isCanonicalRequest(canonical, "evil.test/@x")).toBe(false);
    expect(isCanonicalRequest("www.findlocaltattooartists.com", null)).toBe(false);
  });
});

describe("noindex decision", () => {
  const site = {};
  const plain = {};
  const base = { siteEnv: site, buildEnv: plain, hostHeader: null as string | null };

  it("leaves the canonical host indexable", () => {
    expect(shouldNoindex({ ...base, prerendered: false, urlHostname: canonical, hostHeader: canonical })).toBe(false);
    expect(shouldNoindex({ ...base, prerendered: true, urlHostname: canonical })).toBe(false);
  });

  it("marks every other host noindex at request time", () => {
    for (const host of ["findlocaltattooartists.vercel.app", "x.workers.dev", "humanaios-ui.github.io"]) {
      expect(shouldNoindex({ ...base, prerendered: false, urlHostname: host, hostHeader: host })).toBe(true);
    }
  });

  it("decides prerendered pages from the build, not from a request host", () => {
    expect(shouldNoindex({ ...base, prerendered: true, urlHostname: "localhost" })).toBe(false);
    expect(buildIsNoindex({ VERCEL: "1" })).toBe(true);
    expect(buildIsNoindex({ VERCEL: "1", FLTA_INDEXABLE_BUILD: "1" })).toBe(false);
    expect(buildIsNoindex({ FLTA_NOINDEX: "1" })).toBe(true);
    expect(buildIsNoindex({})).toBe(false);
    expect(
      shouldNoindex({ ...base, prerendered: true, urlHostname: canonical, buildEnv: { VERCEL: "1" } }),
    ).toBe(true);
  });

  it("uses a value search engines understand", () => {
    expect(NOINDEX).toContain("noindex");
  });
});
