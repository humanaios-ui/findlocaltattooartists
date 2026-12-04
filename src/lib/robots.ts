import { resolveSiteUrl } from "../config/site";
import { hostHeaderName } from "./http";

/** Value used for `X-Robots-Tag` and `<meta name="robots">` on pages that must not be indexed. */
export const NOINDEX = "noindex, nofollow";

export interface RobotsEnv {
  PUBLIC_SITE_URL?: string;
}

export interface BuildRobotsEnv {
  /** Set to "1" by Vercel builds. */
  VERCEL?: string;
  /** Force noindex on every static page of this build. */
  FLTA_NOINDEX?: string;
  /** Opt a Vercel build back in, if Vercel is ever the canonical host. */
  FLTA_INDEXABLE_BUILD?: string;
}

/** The one host search engines should index: the hostname of the canonical site URL. */
export function canonicalHostname(env: RobotsEnv = {}): string {
  try {
    return new URL(resolveSiteUrl(env)).hostname.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * True only when the request is clearly for the canonical host.
 * Anything else (vercel.app, workers.dev, localhost, an unparsable Host header,
 * a Host header that disagrees with the URL) counts as non-canonical, so doubt
 * errs toward noindex.
 */
export function isCanonicalRequest(
  urlHostname: string,
  hostHeader: string | null | undefined,
  env: RobotsEnv = {},
): boolean {
  const canonical = canonicalHostname(env);
  if (!canonical) return false;
  if (urlHostname.toLowerCase() !== canonical) return false;
  if (hostHeader) {
    const named = hostHeaderName(hostHeader);
    if (!named || named.toLowerCase() !== canonical) return false;
  }
  return true;
}

/**
 * Static (prerendered) pages are built once, so they cannot look at the request host.
 * A Vercel build is not the canonical host (that is Cloudflare, see docs/deploy.md),
 * so its static pages are marked noindex. FLTA_INDEXABLE_BUILD=1 turns that off.
 */
export function buildIsNoindex(env: BuildRobotsEnv = {}): boolean {
  if (env.FLTA_NOINDEX === "1") return true;
  if (env.FLTA_INDEXABLE_BUILD === "1") return false;
  return env.VERCEL === "1";
}

/** Read the build-time variables without assuming a Node global exists. */
export function readBuildRobotsEnv(): BuildRobotsEnv {
  if (typeof process === "undefined" || !process.env) return {};
  return {
    VERCEL: process.env.VERCEL,
    FLTA_NOINDEX: process.env.FLTA_NOINDEX,
    FLTA_INDEXABLE_BUILD: process.env.FLTA_INDEXABLE_BUILD,
  };
}

/** Decide for one rendered page. `prerendered` pages are decided at build time only. */
export function shouldNoindex(opts: {
  prerendered: boolean;
  urlHostname: string;
  hostHeader: string | null | undefined;
  siteEnv: RobotsEnv;
  buildEnv: BuildRobotsEnv;
}): boolean {
  if (buildIsNoindex(opts.buildEnv)) return true;
  if (opts.prerendered) return false;
  return !isCanonicalRequest(opts.urlHostname, opts.hostHeader, opts.siteEnv);
}
