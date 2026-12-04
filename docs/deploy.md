# Deploy

The canonical domain is https://findlocaltattooartists.com, set in `src/config/site.ts`. Production runs on Cloudflare Workers; what is routed where today, and how to roll back, is in [runtime.md](runtime.md). This file does not change DNS, GitHub Pages, Cloudflare routes, or Vercel accounts. GitHub Pages is not a host for this app: auth, uploads, and booking requests need a server.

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

The marketplace is the Worker `findlocaltattooartists`, built from this repo by the Cloudflare dashboard's Git integration. The dashboard owns its build command and its production variables and secrets. Do not copy those into the repo. As of 2026-12-04 the apex route points at a different Worker (`flta-public-landing`), so this app is deployed but not serving the canonical domain; see [runtime.md](runtime.md).

In the Workers project:

- Build command: `DEPLOY_TARGET=cloudflare npm run build`
- Node 22
- The same environment variables as above

The adapter compiles images at build time and prerenders static pages with Node, so the hero WebP does not depend on the Cloudflare Images binding. No KV binding is required; this app keeps its own cookies and sets Astro sessions off.

## Vercel

Status on 2026-12-04: a Vercel project named `findlocaltattooartists` builds previews for pull requests, and its `findlocaltattooartists.vercel.app` address serves this app. It is not the canonical host and is not production. It is not yet marked noindex (that is a separate PR). Whether to keep, protect, or retire it is an owner decision.

In the Vercel project:

- Build command: `DEPLOY_TARGET=vercel npm run build` (or set `DEPLOY_TARGET=vercel` in the project env and use `npm run build`)
- Node 22
- The same environment variables

Do not add a custom domain from this repo. That stays a human decision in issue #1.
