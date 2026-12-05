# Deploy

The canonical domain is https://findlocaltattooartists.com. It already serves this Astro app. This file does not change DNS, GitHub Pages, Cloudflare routes, or Vercel accounts. GitHub Pages is not the host for this app: auth, uploads, and booking requests need a server. The Coming Soon handler in `launch/` is a separate Worker candidate. Do not point the production route at it from this document.

`src/config/site.ts` holds the brand name and the default site URL. Set `PUBLIC_SITE_URL` in the host if a preview should use a different origin.

## Build target

`astro.config.mjs` reads `DEPLOY_TARGET`:

| Value | Adapter | When |
|---|---|---|
| `node` (default) | `@astrojs/node` standalone | Local `npm run build` and CI |
| `cloudflare` | `@astrojs/cloudflare` | Cloudflare Workers / Pages |
| `vercel` | `@astrojs/vercel` | Vercel |

Pages are static unless they export `prerender = false`. The home page, terms, and privacy are static. Search, city pages, profiles, artist pages, bookings, and moderation render on each request so a moderator’s decision shows up without another build.

Form posts require a same-origin browser signal. Astro’s own origin check stays off. `security.allowedDomains` lists the canonical host from `src/config/site.ts`, plus `PUBLIC_SITE_URL` when that is set at build time, and localhost. On those hosts the Node adapter trusts `X-Forwarded-For`, so booking and sign-up limits are per visitor instead of one shared proxy address. The in-memory limiter is still per server process. Set Turnstile when more than one process is serving the site. A preview hostname that is not in that list keeps the proxy address until it is added.

Local preview after a node build:

```bash
npm run build
npm run preview
```

## Shared environment

Set these in the host, not in git:

- `PUBLIC_SUPABASE_URL`
- `PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `SESSION_SECRET` (16+ random characters)
- `PUBLIC_SITE_URL` (optional)
- `EMAIL_FROM` plus either `RESEND_API_KEY` or `POSTMARK_SERVER_TOKEN`

Apply `supabase/migrations/20261126120000_init.sql` in the Supabase project first. Create the operator in Authentication, then:

```sql
insert into public.user_roles (user_id, role) values ('<auth user uuid>', 'admin');
```

Do not set `FLTA_DEMO=1` on the public host. Without Supabase keys, a non-local host returns a configuration error instead of fictional artists.

## Cloudflare

In the Workers / Pages project:

- Build command: `DEPLOY_TARGET=cloudflare npm run build`
- Node 22
- The same environment variables as above

The adapter compiles images at build time and prerenders static pages with Node, so the hero WebP does not depend on the Cloudflare Images binding. No KV binding is required; this app keeps its own cookies and sets Astro sessions off.

## Vercel

In the Vercel project:

- Build command: `DEPLOY_TARGET=vercel npm run build` (or set `DEPLOY_TARGET=vercel` in the project env and use `npm run build`)
- Node 22
- The same environment variables

Do not change the custom domain from this repo.
