# Find Local Tattoo Artists (FLTA)

A HumanAIOS-owned, two-city tattoo marketplace for Phoenix, AZ and Fort Walton Beach, FL. Guests request appointments; artists confirm or decline. No payment is taken. The approved brand and canonical URL live in [src/config/site.ts](src/config/site.ts).

**Release status: Coming Soon / marketplace release HOLD.** GitHub is the source of truth. The [public homepage](https://findlocaltattooartists.com) is documented as a separate landing Worker, not a released marketplace. The [Figma prototype](https://skew-beam-81147771.figma.site/) is a design reference using fictional data, not production code or launch inventory.

Repository snapshot reviewed on 2026-12-13 against main `de3cde93717dbb0570bffd14056ecb403ef3d707`. This is a source and recorded-evidence review, not a live provider or device test.

## Start here

| Surface | Purpose | Release boundary |
| --- | --- | --- |
| [Marketplace](src/pages/) | Astro/Tailwind search, profiles, artist onboarding, booking and moderation | Implemented source; full release acceptance outstanding |
| [Public landing](launch/README.md) | Standalone Cloudflare Coming Soon page | Separate Worker; recorded route and rollback evidence |
| [DRIP guidance](docs/flta-drip-e0.md) | Contextual navigation, next steps and local artist preview | Bounded guidance; no autonomous actions or proof of user benefit |
| [Private review lab](review/README.md) | Access-protected synthetic DRIP review and bounded receipt ledger | Not marketplace staging; actual authenticated replay and provider acceptance remain gated |
| [IBI field desk](research/ibi/README.md) | Individual Business Intelligence research, synthetic persistence candidate | Unmounted route and draft schema; not a production feature |

## Implemented marketplace source

- Astro 7 and Tailwind 4; the dark homepage and optimized WebP hero.
- Search at `/search`, `/phoenix` and `/fort-walton-beach`; two-city filtering and featured sorting. Featured placement is not sold.
- Artist registration and one listing per artist. Shop name is a listing field, not a separate shop account. No customer account.
- Portfolio image compression, rights acknowledgment, local preview before save, and separate listing/image moderation. Approved content only is public.
- Public artist profile and guest booking requests with a private management link. Artists can confirm, decline, propose another time or cancel.
- Application notifications through Resend, Postmark or console fallback. Provider acceptance and console output do not prove inbox delivery; see [#11](https://github.com/humanaios-ui/findlocaltattooartists/issues/11).
- Admin moderation, reporting and featured flags. Existing database access rules and private portfolio storage.
- DRIP/Witness navigation and contextual guidance, with unavailable capabilities distinguished from actual actions.
- Terms and Privacy are drafts requiring human legal review. Decap CMS is not used.

These are source capabilities, not a claim that every path has passed hosted end-to-end or physical-device acceptance.

## Run locally

Use Node 22.23.4 or newer (see `.nvmrc`). For the synthetic demo, leave Supabase and external mail configuration unset; do not use production credentials.

```bash
npm ci
npm run dev       # http://localhost:4321
```

| Who | Fictional email | Demo password |
| --- | --- | --- |
| Featured Phoenix artist | rosa@demo.invalid | demo-pass-123 |
| Other seeded artists | leo@demo.invalid, casey@demo.invalid, june@demo.invalid, andre@demo.invalid, riley@demo.invalid | demo-pass-123 |
| Operator | admin@demo.invalid | demo-admin-123 |

Casey Quinn is pending; Riley Cho is hidden. Operator login is at `/admin/login`. These accounts are local synthetic fixtures only; never seed the live database. Restarting the demo resets its state.

A built server does not automatically enable demo mode. For a deliberately local built-demo replay with an empty provider configuration, use:

```bash
npm run build
FLTA_DEMO=1 SESSION_SECRET="$(openssl rand -hex 32)" npm run preview -- --host 127.0.0.1
```

Never set `FLTA_DEMO=1` on a public or production host. A built demo also requires a random session secret.

## Database, authentication and email

See [data model](docs/data-model.md), [deployment guide](docs/deploy.md) and [migration history](supabase/migrations/). Use an approved isolated project for staging. Apply the complete applicable ordered migration set to a fresh disposable database; reconcile existing project migration history before any changes. Do not run initialization blindly on an existing project. A Supabase project was previously configured; current bindings, exact live schema parity, isolation and end-to-end delivery still require evidence.

Copy `.env.example` for the intended environment. Required configuration includes:

- `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only; never expose or commit)
- `SESSION_SECRET` (random, at least 16 characters)
- `PUBLIC_SITE_URL` for the intended origin
- `EMAIL_FROM` with either `RESEND_API_KEY` or `POSTMARK_SERVER_TOKEN`
- Optional Turnstile settings: `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`

Artist signup uses Supabase Auth signup and a redirect to `/artist/login`. Preserve email-confirmation requirements; verify the exact Site URL, redirect allowlist, independent Auth SMTP and application notification delivery. Do not disable confirmation to make a test pass. Operator role provisioning follows the approved isolated-environment procedure in the deployment guide. Do not copy production secrets or customer records to previews or research.

## Checks and deployment

```bash
npm run check
npm test
npm audit --audit-level=moderate
npm run build
DEPLOY_TARGET=cloudflare npm run build
```

See [CI](.github/workflows/ci.yml) for database RLS, browser, isolated review packaging and additional tests. Cloudflare is the sole intended hosted target. Node is local/CI only. Workers Builds selects the Cloudflare adapter automatically when `WORKERS_CI=1` and `DEPLOY_TARGET` is unset. Legacy Vercel disconnection still requires provider inventory and verification; GitHub Pages is not an application host.

The last inspected [bounded pilot run](https://github.com/humanaios-ui/findlocaltattooartists/actions/runs/48957318144) for the baseline above passed the landing, browser, RLS and Cloudflare-build jobs; dependency audit failed and the aggregate receipt failed. The Node build step did not establish a fresh pass. This is historical CI evidence, not live deployment approval. The pilot's approved window was December 6–12, 2026; do not extend or reactivate it without review.

- [Release gates R01–R16](docs/production-readiness.md)
- [Cloudflare consolidation](docs/cloudflare-consolidation-e0.md)
- [Public identity and private laboratory](docs/public-identity-private-lab-e0.md)
- [Landing rollback](docs/rollback-coming-soon-e0.md)
- [Guest acceptance](docs/guest-prototype-validation.md) and [DRIP browser acceptance](docs/drip-context-acceptance.md)
- [Artwork publication rights](docs/artwork-rights-e0.md)

## Active work and release gaps

The following were open at the source review. Follow their current GitHub state rather than assuming these snapshots are permanent.

| Work | Tracking |
| --- | --- |
| Two-city MVP; launch supply and genuine bookings | [#1](https://github.com/humanaios-ui/findlocaltattooartists/issues/1) |
| Production readiness and design convergence | [#9](https://github.com/humanaios-ui/findlocaltattooartists/issues/9); CI gate [#10](https://github.com/humanaios-ui/findlocaltattooartists/pull/10) merged |
| Notification delivery evidence | [#11](https://github.com/humanaios-ui/findlocaltattooartists/issues/11) |
| Private beta invites, recovery and operations guide | [PR #28](https://github.com/humanaios-ui/findlocaltattooartists/pull/28) — candidate |
| Staging isolation and restore rehearsal | [PR #29](https://github.com/humanaios-ui/findlocaltattooartists/pull/29) — candidate |
| Private review Access issuer | [PR #21](https://github.com/humanaios-ui/findlocaltattooartists/pull/21) — candidate |
| Studio/marketing research, tattoo heritage and observatory | [PR #18](https://github.com/humanaios-ui/findlocaltattooartists/pull/18), [PR #25](https://github.com/humanaios-ui/findlocaltattooartists/pull/25), [PR #30](https://github.com/humanaios-ui/findlocaltattooartists/pull/30) — candidates, not released |

Launch requires the existing #1 supply targets (25 approved Phoenix listings and 10 Fort Walton Beach listings, each with bio and at least four images), real booking evidence, legal approval, protected staging, current clean security checks, verified recovery/rollback, independent review and owner release approval. Physical iPhone acceptance and exact live integration remain separate from synthetic tests. Current live counts are not asserted here.

Payments, extra cities, paid featured placement, customer/shop accounts, community, authorized content import, immersive studio and full lifecycle features are not released marketplace capabilities.

## README maintenance and release review

For every PR that changes user-visible behavior, setup, dependencies, data model, hosting, research scope, test procedure or release status, update this README and the relevant linked document in the same reviewed change, or explicitly record why no README change is needed. Before each release, compare the README with the exact candidate SHA, CI receipts, provider evidence and open release gates. Label source implementation, synthetic test, deployed behavior and independent acceptance separately. Keep historical evidence dated and linked; unknown remains unknown. Never publish credentials, tester identities, customer data or unapproved release claims.

Track documentation reconciliation through the existing [production readiness issue #9](https://github.com/humanaios-ui/findlocaltattooartists/issues/9); do not create a parallel queue or scheduled workflow. Owner review remains required. This documentation rule does not grant deployment, admission, merge or spending authority.
