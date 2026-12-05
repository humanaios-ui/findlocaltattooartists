/**
 * Brand and canonical URL live here on purpose.
 * Canonical brand approved by the operator. Keep shared app branding here.
 * PUBLIC_SITE_URL may override the URL for a preview deploy; it does not fork the brand.
 */
export const siteConfig = {
  brandName: "Find Local Tattoo Artists",
  siteUrl: "https://findlocaltattooartists.com",
  description: "Find tattoo artists in Phoenix, AZ and Fort Walton Beach, FL.",
} as const;

export function resolveSiteUrl(env: { PUBLIC_SITE_URL?: string } = {}): string {
  const raw = env.PUBLIC_SITE_URL?.trim() || siteConfig.siteUrl;
  return raw.replace(/\/$/, "");
}
