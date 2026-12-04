# Where this runs today

Status as of **2026-12-04**. Public status: deployed, not production ready (issue #9). Everything here is a record, not a change: writing this file does not touch Cloudflare, DNS, Vercel, GitHub Pages, or Supabase.

## The two Cloudflare Workers

| Worker | What it is | Routed to the apex? |
|---|---|---|
| `flta-public-landing` | The Coming Soon page: one page, one stylesheet, one image, no script. Source is the `launch/` folder. | **Yes.** The route `findlocaltattooartists.com/*` points at it since 2026-12-04 18:31 UTC. |
| `findlocaltattooartists` | This repository's Astro app: search, artist pages, login, terms, booking requests, moderation. | **No.** Still deployed, not deleted, and still built from this repo by the Cloudflare dashboard's Git integration. |

On the apex today: `/` returns Coming Soon. `/search`, `/artist/login`, and `/terms` return 404, because the landing Worker serves only the page, its stylesheet, and its image. `www` redirects to the apex (301). The landing Worker's own `workers.dev` address returns 404.

Runtime facts that apply to the marketplace Worker:

- Adapter: `@astrojs/cloudflare`, built with `DEPLOY_TARGET=cloudflare npm run build` (see [deploy.md](deploy.md)).
- Production variables and secrets (Supabase keys, `SESSION_SECRET`, mail keys) are owned by the Cloudflare dashboard, not by this repo. They must never be committed.
- Demo data never runs on the public host: without Supabase keys the app answers 503 instead of showing fictional artists.

## Switching back to the marketplace (rollback)

The Coming Soon page replaced the marketplace only by moving the route. Going back is the same move in reverse:

1. Do not delete either Worker.
2. Point the existing route `findlocaltattooartists.com/*` back at the Worker `findlocaltattooartists`. The zone and route IDs are recorded in the cutover comment on issue #9 and in `docs/rollback-coming-soon-e0.md` (that file arrives with PR #16).
3. Do not change DNS, nameservers, or mail records. None were touched by the cutover.
4. Re-check: `/` shows the marketplace home page, `/search` is 200 (not 404), and `www` still redirects to the apex.
5. Cloudflare may serve a cached copy for a short time after either move. The Coming Soon responses send `no-store`.

Only the owner moves the route. Moving it back to the marketplace is the go-live decision, so it also needs the release gate in issue #9 to pass first.

## Other places this app shows up

| Place | Status today | Notes |
|---|---|---|
| Vercel project `findlocaltattooartists` | Builds a preview for every pull request. `findlocaltattooartists.vercel.app` serves this app. | Not canonical, not production. It is the repository's "website" link on GitHub. Keep, protect, or retire is an owner decision. Whether its variables point at the live Supabase project has not been checked. |
| GitHub Pages | Still switched on for the repository. | The legacy "pages build and deployment" run fails on every push to `main`, because `main` is an Astro app, not a static site. It is not a host for this app. Turning it off is an owner action in repository settings. |
| GoDaddy DNS | Unchanged. | Domains stay at GoDaddy. The apex and `www` records were not edited for the Coming Soon cutover. |
| Mail (verified sending domain, Supabase Auth SMTP) | Not verified. | Listed as open in issue #9. |

## What depends on pull requests that are not merged yet

| Statement in this file or the README | Becomes true when |
|---|---|
| The Coming Soon source (`launch/`) and its rollback record are in the repository | PR #16 merges. Until then they exist only on branch `flta/coming-soon-review-e0`. |
| The approved brand is "Find Local Tattoo Artists" | PR #16 merges. `main` still says "Poco Loco’s Local Tattoo Artists". |
| `wrangler.jsonc` and the Cloudflare build check in CI exist | PR #10 merges. `main` has neither; the Cloudflare build is configured in the dashboard only. |
| `npm audit` passes on `main` | The `tar` fix merges (the PR that carries the override; #16 carries the same change). |
| Pages and responses on non-canonical hosts are marked noindex | The noindex PR merges. |

Recommended merge order: the `tar` fix, then PR #16, then PR #10 rebased. Merging is the owner's call.

## Still open (from issue #9)

Branch protection and independent review, isolated staging, authentication and mail delivery checks, live schema comparison, Terms and Privacy legal review, founding artist supply, and the owner's release decision. This file does not close any of them.
