import { defineMiddleware } from "astro:middleware";
import { allowedRoute, closed, marketplaceRequestMode, verifyHostedBeta } from "../staging/s1-e3/request-boundary";
import { clearSession, writeSupabaseSession } from "./lib/auth/cookies";
import { verifySession } from "./lib/auth/session";
import { siteConfig } from "./config/site";
import { demoAllowed, readEnv, resolveMode, sessionSecret } from "./lib/mode";
import { getRepository } from "./lib/repository";

function plain(status: number, message: string): Response {
  const body = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${siteConfig.brandName}</title><body style="font-family:sans-serif;background:#070708;color:#fff;padding:2rem"><h1>${siteConfig.brandName}</h1><p>${message}</p></body></html>`;
  return new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}

const standardOnRequest = defineMiddleware(async (context, next) => {
  const sensitive = /^\/(?:artist\/reset|api\/auth\/reset)\/?$/.test(context.url.pathname) || context.url.searchParams.has("token_hash");
  const finalize = (response: Response): Response => {
    response.headers.set("x-content-type-options", "nosniff");
    if (sensitive) {
      response.headers.set("referrer-policy", "no-referrer");
      response.headers.set("cache-control", "no-store");
    } else if (response.headers.get("referrer-policy") !== "no-referrer") {
      response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
    }
    return response;
  };
  const env = readEnv();
  const mode = resolveMode(env);
  const allowedDemo = mode.mode === "demo" && demoAllowed(context.url.hostname, env);
  context.locals.demo = allowedDemo && !context.isPrerendered;
  context.locals.user = null;

  if (!context.isPrerendered) {
    if (mode.mode === "misconfigured") return finalize(plain(503, mode.message));
    if (mode.mode === "demo" && !allowedDemo) {
      return finalize(plain(
        503,
        "This server has no Supabase configuration. Demo artists only run under npm run dev. Set the Supabase keys, or set FLTA_DEMO=1 for a private preview.",
      ));
    }
    if (mode.mode === "demo" && !import.meta.env.DEV && (env.SESSION_SECRET?.trim().length ?? 0) < 16) {
      return finalize(plain(503, "FLTA_DEMO=1 outside npm run dev also needs SESSION_SECRET (at least 16 random characters)."));
    }
    if (mode.mode === "demo") {
      const token = context.cookies.get("flta_session")?.value;
      if (token) context.locals.user = await verifySession(token, sessionSecret(env, "demo"));
    } else if (mode.mode === "supabase") {
      const access = context.cookies.get("sb-access-token")?.value;
      const repo = await getRepository(access);
      if (access) context.locals.user = await repo.userFromAccessToken(access);
      if (!context.locals.user) {
        const refresh = context.cookies.get("sb-refresh-token")?.value;
        if (refresh) {
          const refreshed = await repo.refresh(refresh);
          if (refreshed?.tokens) {
            writeSupabaseSession(context.cookies, refreshed.tokens, context.url.protocol === "https:");
            context.locals.user = refreshed.user;
          } else {
            clearSession(context.cookies);
          }
        }
      }
    }
  }

  return finalize(await next());
});

export const onRequest = defineMiddleware(async (context,next) => {
  const requestMode = marketplaceRequestMode(context.request, process.env.FLTA_S1_LOCAL, process.env.FLTA_HOSTED_BETA);
  if (context.isPrerendered) return (await standardOnRequest(context, next)) ?? closed(503);
  if (requestMode === "standard") {
    if (process.env.FLTA_BETA_BUILD === "1") return closed(503);
    return (await standardOnRequest(context, next)) ?? closed(503);
  }
  if (requestMode === "closed") return closed(503);
  if (requestMode === "hosted") {
    const env = readEnv();
    const mode = resolveMode(env);
    if (env.FLTA_DEMO !== "0" || env.BETA_INVITE_REQUIRED !== "1" || mode.mode !== "supabase") return closed(503);
    if (!(await verifyHostedBeta(context.request, process.env))) return closed(403);
    try {
      const { hostedMarketplace } = await import("../staging/s1-e3/hosted-runtime");
      context.locals.protectedMarketplace = hostedMarketplace(
        context.request, process.env, mode, () => context.cookies.get("sb-access-token")?.value,
      );
      context.locals.hostedBeta = true;
      const response = (await standardOnRequest(context, next)) ?? closed(503);
      response.headers.set("cache-control", "private, no-store");
      return response;
    } catch {
      return closed(503);
    }
  }
  if (!allowedRoute(context.request)) return closed(404);
  try {
    const {localMarketplace} = await import("../staging/s1-e3/local-runtime");
    const marketplace = await localMarketplace(context.request);
    if (!marketplace) return closed(403);
    context.locals.protectedMarketplace=marketplace;
    context.locals.demo=false;
    context.locals.user=null;
    const response=await next();
    response.headers.set("cache-control","private, no-store");
    // Booking pages need the browser's same-origin POST signal. Never send a cross-origin referrer.
    const bookingPage = context.request.method === "GET" && /^\/artists\/[a-z0-9-]+$/.test(context.url.pathname) && !context.url.searchParams.has("token_hash") && response.status === 200;
    response.headers.set("referrer-policy",bookingPage ? "same-origin" : "no-referrer");
    response.headers.set("x-content-type-options","nosniff");
    return response;
  } catch { return closed(503); }
});
