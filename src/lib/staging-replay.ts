/**
 * Guards and step list for a staging-only replay of the launch-day loop.
 * The runner in scripts/staging-replay.mjs calls this. Nothing here talks to
 * a host until main() runs, and main() refuses the production hosts below.
 */

export const PRODUCTION_HOSTS = [
  "findlocaltattooartists.com",
  "www.findlocaltattooartists.com",
  "findlocaltattooartists.vercel.app",
] as const;

/** Steps of the M4–M9 loop, in order. Later steps need the earlier ones to have passed. */
export const REPLAY_STEPS = [
  { id: "R-host", title: "Reach the staging origin and confirm it is not Coming Soon" },
  { id: "R-public", title: "Public pages respond: home, search, both city indexes, terms, privacy, artist login and sign-up" },
  { id: "R-signup", title: "Create a synthetic artist (18+ and image-rights acknowledged)" },
  { id: "R-confirm", title: "Confirm the sign-up email if the project requires it (inbox is staging-only)" },
  { id: "R-login", title: "Log in, then log out and back in" },
  { id: "R-listing", title: "Save a listing in one of the two cities, then upload four portfolio images" },
  { id: "R-moderate", title: "Operator approves the listing and each image; pending work stays out of search" },
  { id: "R-search", title: "A signed-out guest finds the listing by city and by style" },
  { id: "R-book", title: "The guest submits a booking request (18+ acknowledged)" },
  { id: "R-decide", title: "The artist confirms, then a second request is declined" },
  { id: "R-guest", title: "The guest’s private link shows the decision; email delivery is recorded as verified or not" },
  { id: "R-remove", title: "The operator hides or removes the listing; the public profile is gone" },
] as const;

export interface StagingReplayConfig {
  baseUrl: string;
  /** Set to the string "1" to actually run. Anything else is a skip. */
  enabled: boolean;
}

export type StagingUrlError = "missing" | "unparsable" | "not-https" | "production-host";

export function hostnameOf(raw: string): string | null {
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function classifyStagingUrl(raw: string | undefined): StagingUrlError | "ok" {
  const value = raw?.trim() ?? "";
  if (!value) return "missing";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "unparsable";
  }
  if (url.protocol !== "https:") return "not-https";
  if ((PRODUCTION_HOSTS as readonly string[]).includes(url.hostname.toLowerCase())) return "production-host";
  return "ok";
}

export function readStagingConfig(env: Record<string, string | undefined> = process.env): StagingReplayConfig {
  return {
    baseUrl: env.STAGING_BASE_URL?.trim() ?? "",
    enabled: env.FLTA_STAGING_REPLAY === "1",
  };
}

/**
 * A run starts only when the operator has opted in and the URL is a
 * non-production https origin. Missing config is a skip, not a failure.
 * A production URL is always a failure, even if the opt-in flag is off,
 * when the URL is also set — so a bad pointer cannot hide behind a skip.
 * If the flag is off and no URL is set, that is a quiet skip.
 */
export function decideRun(config: StagingReplayConfig): "run" | "skip" | "refuse-production" | "refuse-url" {
  const kind = classifyStagingUrl(config.baseUrl || undefined);
  if (kind === "production-host") return "refuse-production";
  if (!config.enabled) return "skip";
  if (kind !== "ok") return "refuse-url";
  return "run";
}

/** Hide local parts of emails in logs. Never log passwords or keys. */
export function redactEmail(email: string): string {
  const trimmed = email.trim();
  const at = trimmed.indexOf("@");
  if (at <= 0) return "(redacted)";
  return `${trimmed[0]}***${trimmed.slice(at)}`;
}

export function isComingSoonHtml(html: string): boolean {
  return /coming soon/i.test(html) && !/artist login/i.test(html);
}
