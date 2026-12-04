import { CITIES, cityPath } from "./cities";
import type { DataRepository } from "./types";

/** Public pages that exist whether or not any artist is published. */
export const STATIC_SITEMAP_PATHS = [
  "/",
  "/search",
  ...CITIES.map((city) => cityPath(city.slug)),
  "/terms",
  "/privacy",
] as const;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** A public profile path, or null if the slug is not a safe URL fragment. */
export function artistSitemapPath(slug: string): string | null {
  if (!SLUG.test(slug)) return null;
  return `/artists/${slug}`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Paths to list. Listings are included only for a real (Supabase) repository,
 * so a demo or preview never advertises fictional artists to crawlers.
 */
export async function collectSitemapPaths(repo: DataRepository | null): Promise<string[]> {
  const paths = [...STATIC_SITEMAP_PATHS];
  if (!repo || repo.mode !== "supabase") return paths;
  const seen = new Set(paths);
  for (const city of CITIES) {
    const cards = await repo.cityListings(city.slug);
    for (const card of cards) {
      const path = artistSitemapPath(card.slug);
      if (path && !seen.has(path)) {
        seen.add(path);
        paths.push(path);
      }
    }
  }
  return paths;
}

export function renderSitemapXml(origin: string, paths: string[]): string {
  const base = origin.replace(/\/$/, "");
  const urls = paths
    .map((path) => `  <url>\n    <loc>${escapeXml(`${base}${path}`)}</loc>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
