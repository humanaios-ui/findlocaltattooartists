# Deploy

The canonical domain is https://findlocaltattooartists.com. It currently serves the standalone Coming Soon Worker from `launch/`; the Astro marketplace is a separate Worker. Cloudflare is the sole intended hosted target. Keep the landing route, existing DNS/mail, and rollback resources intact. GitHub Pages is not an application host. The private review application must be isolated and Access-protected before functional testing. This document does not authorize deployment or provider-account deletion.

`src/config/site.ts` holds the brand name and the default site URL. Set `PUBLIC_SITE_URL` in the host if a preview should use a different origin.

## Build target

`astro.config.mjs` reads `DEPLOY_TARGET`:

| Value | Adapter | When |
|---|---|---|
| `node` (default outside Workers Builds) | `@astrojs/node` standalone | Local development and CI only |
| `cloudflare` | `@astrojs/cloudflare` | Cloudflare Workers; selected automatically with `WORKERS_CI=1` when `DEPLOY_TARGET` is unset |
| `cloudflare-beta` | `@astrojs/cloudflare` | Closed beta Worker build using `wrangler.beta.candidate.jsonc` |

Use `DEPLOY_TARGET=cloudflare-beta npm run build` to package the beta. Inspect `dist/server/wrangler.json` for the separate Worker name, no routes, disabled preview URLs, and required invitations. Use Wrangler's dry run while the [staging preflight](staging-preflight-e0.md) is open.

For a protected hosted replay, set `FLTA_HOSTED_BETA=1` only after confirming the isolated bindings and exact-host Cloudflare Access application. Configure `FLTA_BETA_ACCESS_ISSUER` as the lowercase HTTPS origin `https://<team>.cloudflareaccess.com` with no trailing slash, `FLTA_BETA_ACCESS_AUD`, and `FLTA_BETA_ACCESS_EMAILS` as a JSON array of exactly two distinct lowercase approved pilot email addresses through private Worker configuration. The application verifies signed Access assertions on dynamic requests. Cloudflare Access must also cover static assets. Leave `FLTA_S1_LOCAL` unset on the hosted Worker.

Hosted beta requires the restricted roles in `staging/s1-e1/isolation.sql`, `staging/s1-e2/overlay.sql`, and `staging/s1-e3/hosted-overlay.sql`, in that order after the base migrations. Apply them only to the approved isolated beta Supabase project. Assign distinct passwords privately to the two beta login roles. Set Worker secrets `FLTA_BETA_CATALOGUE_DB_URL` and `FLTA_BETA_BOOKING_DB_URL` using the project's shared **session** pooler on port 5432 and usernames `flta_beta_catalogue_login.<project-ref>` and `flta_beta_booking_login.<project-ref>`. The Worker validates the project ref against the beta API URL and uses verified TLS. Each login can assume only its matching restricted role. A missing or invalid binding closes dynamic routes.

Keep `portfolio` private. Beta pages use the Access-checked image route, which serves bytes from Storage. Pending and hidden previews also require the existing owner or moderator policy. Verify direct API and Storage denial, approved catalogue and image delivery, and booking storage on the exact version before the pilot. Run the local hosted-path isolation replay against an empty database in a disposable PostgreSQL cluster with `FLTA_R2_TEST_DATABASE_URL` set: `npx vitest run tests/hosted-beta-isolation.test.ts`. This replay uses synthetic Access assertions and mock Storage, plus real PostgreSQL roles and policies.

The beta candidate sets `keep_vars: false`. A Wrangler redeploy can remove dashboard-only plain-text variables, including `FLTA_HOSTED_BETA` and `FLTA_BETA_ACCESS_*`. These bindings can persist as [Worker secrets](https://developers.cloudflare.com/workers/wrangler/configuration/#source-of-truth) on `flta-marketplace-beta`. If you use plain-text variables, keep the values in a private deployment configuration that supplies them on every deploy, or restore them on the beta Worker after each redeploy. Verify the bindings and Access behavior before resuming hosted testing. Changing `keep_vars` requires owner approval.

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
- `BETA_INVITE_REQUIRED` (**required on a Supabase-backed deployment**: `1` = invite-only beta, `0` = open registration. If unset, sign-up is refused rather than defaulting to open; see `docs/BETA-TEST-OPERATIONS.md`)

Password recovery (implemented; real Supabase Auth and mail **unverified** until an authorized staging replay) needs the Supabase Auth recovery email template to link to `{{ .SiteURL }}/artist/reset?token_hash={{ .TokenHash }}&type=recovery`, and `PUBLIC_SITE_URL` plus the Auth redirect allow-list to name only the beta host. The token is verified only when the new-password form is submitted. The app reports completion only when the password changed and the provider confirmed global sign-out; otherwise it reports partial or unknown outcomes.

Identity cleanup: the app has **no** delete path for Auth identities. `auth_identity_review()` is read-only and there is no database function that deletes Auth identities either (the earlier `delete_unadmitted_identity()` was removed; direct deletion from `auth.users` is unverified against supported Supabase account management, and a test asserts no API role can delete from it). Remove an unadmitted identity only by hand in the Supabase dashboard after human review. The migration also adds `auth_email_registered()` (service role only), which signup uses to refuse an address that already has an identity before it calls Auth.
- `EMAIL_FROM` plus either `RESEND_API_KEY` or `POSTMARK_SERVER_TOKEN`

Apply every file in `supabase/migrations/` in filename order in the Supabase project first (the latest, `20261206160000_beta_invites.sql`, adds the invite table). Create the operator in Authentication, then:

```sql
insert into public.user_roles (user_id, role) values ('<auth user uuid>', 'admin');
```

Do not set `FLTA_DEMO=1` on the public host. Without Supabase keys, a non-local host returns a configuration error instead of fictional artists.

## Cloudflare

In the Cloudflare Workers project for the marketplace (not the separate landing Worker):

- Build command: `DEPLOY_TARGET=cloudflare npm run build`
- Node 22
- The same environment variables as above

The adapter compiles images at build time and prerenders static pages with Node, so the hero WebP does not depend on the Cloudflare Images binding. No KV binding is required; this app keeps its own cookies and sets Astro sessions off.

## Legacy hosting retirement

The Vercel Astro adapter is removed from the build targets and direct dependencies. Optional peer packages retained by npm through `unstorage` are not an active hosting integration. See `docs/cloudflare-consolidation-e0.md` for the provider-side inventory, Git disconnection, domain assignments, rollback and protected preview acceptance steps. Never copy production secrets into a preview; re-enter or rotate only the missing authorized binding through the provider's secret interface. Preserve existing Supabase and mail provider configuration. Do not delete the Vercel project, domains or DNS records as part of this source change.

Participant data removal: Auth-user deletion does not remove the redeemed invitation's email/affiliation note or the Storage files. Use `anonymize_beta_invite(invite_id)` (service role / SQL editor only) after deleting the user, and delete the `portfolio/<user id>/` folder first. Full steps and the data inventory are in `docs/BETA-TEST-OPERATIONS.md` ("Authorized data removal"). Do not run on real data without the Champion's written approval.
