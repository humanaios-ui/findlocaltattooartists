# Find Local Tattoo Artists

A HumanAIOS-owned marketplace for tattoo artists in two cities: Phoenix, AZ and Fort Walton Beach, FL. Guests request a booking. The artist confirms or declines. Nothing on the site takes payment.

The plan is issue #1. This tree builds on the Astro 7 scaffold from PR #2. The canonical URL is https://findlocaltattooartists.com. The brand line in `src/config/site.ts` on `main` is still “Poco Loco’s Local Tattoo Artists”; the approved name “Find Local Tattoo Artists” arrives with PR #16. Both live in `src/config/site.ts`.

**Status (2026-12-04): deployed, not production ready.** The apex currently shows a Coming Soon page, not this app. See [Where this runs today](docs/runtime.md).

## What works

- Astro 7 and Tailwind 4. The home page keeps the dark look. The hero PNG is re-encoded to WebP at build time, with the old “worldwide” line and the fake login buttons painted out of the artwork.
- Search at `/search`, plus `/phoenix` and `/fort-walton-beach`. Results stay inside those two cities. Featured listings sort first. The featured flag is stored, not sold.
- Artist sign-up and one listing. No shop account and no customer account.
- Portfolio upload. The browser compresses the photo to WebP before it is stored. Images can be tagged healed or fresh.
- A public artist page with a Book button. The guest gets a private link. The artist confirms, declines, proposes another time, or cancels.
- Email through a small provider interface: Resend, Postmark, or the console when no key is set. Demo mode also keeps a local inbox.
- A moderation queue for an admin role: pending, approve, hide, remove, plus the featured pin.
- Terms and Privacy. Both are marked DRAFT and need a human legal review.
- Row-level security in `supabase/migrations/`. The app runs without those keys.

There is no CMS. Decap was dropped in PR #2.

## Run the demo

Needs Node 22.23.4 or newer (see `.nvmrc`).

```bash
npm ci
npm run dev       # http://localhost:4321
```

Leave `.env` empty. Under `npm run dev` the site then uses fictional artists. They are not real people and they are not a launch supply. A built server (`npm run build`, any host, including `npm run preview`) refuses that demo unless `FLTA_DEMO=1` is set on purpose.

| Who | Email | Password |
|---|---|---|
| Artist (Phoenix, featured) | rosa@demo.invalid | demo-pass-123 |
| Other seeded artists | leo@, casey@, june@, andre@, riley@demo.invalid | demo-pass-123 |
| Operator | admin@demo.invalid | demo-admin-123 |

Casey Quinn starts pending, so the operator queue has something to approve. Riley Cho is hidden and does not appear in search. The operator login is at `/admin/login` and is not linked from the public footer.

`npm run build` then `npm run preview` serves the same demo. Restarting the process resets it.

## Supabase

Create a project, then apply every file in `supabase/migrations/` in filename order (five files today: `init`, `harden_function_grants`, `rls_perf`, `public_read_split`, `portfolio_integrity`). Whether the live project has all five has not been checked; that comparison is part of issue #9. Copy `.env.example` to `.env` and set:

- `PUBLIC_SUPABASE_URL`
- `PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only — never prefix it with `PUBLIC_` and never commit it)
- `SESSION_SECRET` (at least 16 random characters)

Sign-up uses Supabase's normal email confirmation, so leave “Confirm email” on and set up a working SMTP sender (see the paragraph below). Create the operator in Authentication, then:

```sql
insert into public.user_roles (user_id, role)
values ('<auth user uuid>', 'admin');
```

Do not load fictional artists into that database. `supabase/seed.sql` intentionally inserts none. The schema is described in `docs/data-model.md`.

For mail, set `EMAIL_FROM` and either `RESEND_API_KEY` or `POSTMARK_SERVER_TOKEN`. The from-address has to be verified with that provider. With neither key, messages are logged.

Supabase sign-up uses email confirmation. If the project requires it, the artist confirms the address before the session exists. Turnstile is optional: set `PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` to require it on sign-up, booking, and reports.

## Scripts

```bash
npm run check     # astro check
npm test          # vitest
npm run build     # node adapter by default
npm run preview
```

## Deployment

Short version: Cloudflare Workers serve the canonical domain. Two Workers exist. `flta-public-landing` (Coming Soon) is on the apex route today, and `findlocaltattooartists` (this app) is deployed but not routed. Vercel and GitHub Pages are not the production host. DNS stays at GoDaddy and was not changed. How to switch back, what is on which host, and what still depends on unmerged PRs #10 and #16 is in [docs/runtime.md](docs/runtime.md). Build commands are in [docs/deploy.md](docs/deploy.md). The default `npm run build` is a Node server, which is what CI runs.

## Not in this repo yet

Verification of the live Supabase project against the migrations, email-provider verification, legal review of the draft Terms and Privacy, and the launch supply of real artists (M10 in issue #1). No Stripe, ads, affiliates, Pro tier, or extra cities.
