import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CITIES } from "../src/lib/cities";
import { createDemoRepository } from "../src/lib/demo/repository";
import { buildSeedDatabase } from "../src/lib/demo/seed";
import {
  STATIC_SITEMAP_PATHS,
  artistSitemapPath,
  collectSitemapPaths,
  escapeXml,
  renderSitemapXml,
} from "../src/lib/sitemap";
import type { DataRepository, PublicCard } from "../src/lib/types";

function card(slug: string): PublicCard {
  return {
    slug,
    displayName: slug,
    citySlug: "phoenix",
    cityLabel: "Phoenix, AZ",
    shopName: null,
    styles: [],
    featured: false,
    photoUrl: null,
    photoAlt: null,
  };
}

describe("sitemap paths", () => {
  it("lists the stable public pages, including both city indexes", () => {
    expect(STATIC_SITEMAP_PATHS).toEqual([
      "/",
      "/search",
      "/phoenix",
      "/fort-walton-beach",
      "/terms",
      "/privacy",
    ]);
    expect(CITIES.map((city) => `/${city.slug}`).every((path) => STATIC_SITEMAP_PATHS.includes(path as typeof STATIC_SITEMAP_PATHS[number]))).toBe(true);
  });

  it("accepts ordinary slugs and rejects anything that could break a URL or the XML", () => {
    expect(artistSitemapPath("rosa-navarro")).toBe("/artists/rosa-navarro");
    expect(artistSitemapPath("x")).toBe("/artists/x");
    expect(artistSitemapPath("")).toBeNull();
    expect(artistSitemapPath("../admin")).toBeNull();
    expect(artistSitemapPath("has space")).toBeNull();
    expect(artistSitemapPath("UPPER")).toBeNull();
    expect(artistSitemapPath("ok?x=1")).toBeNull();
  });

  it("does not list fictional demo artists", async () => {
    const repo = createDemoRepository(await buildSeedDatabase());
    expect(repo.mode).toBe("demo");
    const paths = await collectSitemapPaths(repo);
    expect(paths).toEqual([...STATIC_SITEMAP_PATHS]);
    expect(paths.join(" ")).not.toMatch(/rosa-navarro|artists\//);
  });

  it("lists only public slugs from a supabase-mode repository", async () => {
    const repo = {
      mode: "supabase" as const,
      cityListings: async (city: string) => {
        if (city === "phoenix") return [card("ana-diaz"), card("bad slug"), card("ana-diaz")];
        return [card("lee-brooks")];
      },
    } as unknown as DataRepository;
    const paths = await collectSitemapPaths(repo);
    expect(paths).toEqual([...STATIC_SITEMAP_PATHS, "/artists/ana-diaz", "/artists/lee-brooks"]);
  });

  it("renders escaped canonical URLs and no other host", () => {
    const xml = renderSitemapXml("https://findlocaltattooartists.com/", ["/", "/artists/ana-diaz"]);
    expect(xml).toContain("<loc>https://findlocaltattooartists.com/</loc>");
    expect(xml).toContain("<loc>https://findlocaltattooartists.com/artists/ana-diaz</loc>");
    expect(xml).not.toContain("vercel.app");
    expect(escapeXml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&apos;");
  });

  it("points robots.txt at the canonical sitemap only", () => {
    const robots = readFileSync("public/robots.txt", "utf8");
    expect(robots).toContain("Sitemap: https://findlocaltattooartists.com/sitemap.xml");
    expect(robots).not.toContain("vercel.app");
  });
});
