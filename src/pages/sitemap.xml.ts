export const prerender = false;

import type { APIRoute } from "astro";
import { resolveSiteUrl } from "../config/site";
import { readEnv, resolveMode } from "../lib/mode";
import { getRepository } from "../lib/repository";
import { collectSitemapPaths, renderSitemapXml } from "../lib/sitemap";

export const GET: APIRoute = async () => {
  // Always advertise the canonical origin, even when this response is served
  // from a preview host. The noindex rules for those hosts are separate.
  const origin = resolveSiteUrl(readEnv());
  let repo = null;
  try {
    if (resolveMode(readEnv()).mode === "supabase") {
      repo = await getRepository();
    }
  } catch (error) {
    console.error(error);
  }
  const xml = renderSitemapXml(origin, await collectSitemapPaths(repo));
  return new Response(xml, {
    status: 200,
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
};
