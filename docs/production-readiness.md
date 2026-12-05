# Production readiness — #9

Original baseline: df1e5c46f909e1e62351dd5f5eb4ba5303c96f2f. Reconciled with main at 893b780b205293f9ad473746b70dc9c7db283cd3; see Cloudflare consolidation evidence. The Worker home page was observed; that is not an end-to-end test. Existing #1 launch targets remain authoritative. This document is a proposed release gate, not release approval.

## Release evidence

For every case record revision SHA, environment, UTC time, fixture ID, expected/observed outcome, evidence link (redacted), and independent reviewer. Status is NOT RUN until evidence exists. Missing or contradictory evidence blocks the gate. Do not put customer data, tokens, screenshots of credentials, or secrets into GitHub.

| ID | Action | Required result |
|---|---|---|
| R01 | Build Node and Cloudflare targets without credentials | Both succeed; no deploy or external mail |
| R02 | Review isolated staging settings | Different database and secrets; synthetic fixtures only; no public demo |
| R03 | Register artist, confirm email, log in/out | Correct origin and recipient; unconfirmed user cannot log in when confirmation required |
| R04 | Exercise expired session, invalid token, password recovery | Fail closed; supported recovery or documented manual path |
| R05 | Create listing and four owned images | Pending by default; no public leakage; upload limits enforced |
| R06 | Admin approves listing and images; artist edits/removes | Approved-only public display; edits requeue; removed images inaccessible after signed URL expiry |
| R07 | Replay G01–G08 from guest-prototype-validation.md | Correct filters, city scope, keyboard navigation, no hidden listings |
| R08 | Guest requests appointment; artist confirms/declines/proposes/cancels | Immutable artist/request identity; correct state; no payment |
| R09 | Replay cross-artist and anonymous access attempts | No unauthorized booking, image, moderation, role or private data access |
| R10 | Test both mail paths with controlled inboxes | Supabase Auth SMTP and application notification delivery independently verified; correct links |
| R11 | Exercise abuse and failures | Rate controls, invalid origin, repeated requests, failed mail and database outage handled; no false success |
| R12 | Verify domain, TLS, redirects and DNS | Canonical origin and HTTPS; mail verification and existing records preserved |
| R13 | Restore isolated backup and rehearse rollback | Document recovery time, restore evidence and reviewed release SHA |
| R14 | Review production release settings | Owner-only reviewed merge; CI/CodeQL/Cloudflare job required; no direct push or bypass |
| R15 | Review legal, age, image rights and reporting | Owner/legal sign-off; no draft legal terms at launch |
| R16 | Independent review and launch supply | #1 real artist and booking thresholds met; owner records decision |

## Design convergence

Use the published Figma demo as a visual reference, not deployable code. First slice: discovery and artist profile/shop presentation, keeping existing search, city filters, booking actions and approved-only data. Preserve the two-city scope; do not introduce disabled/deceptive social buttons. Test 390px and 1280px layouts, keyboard focus, contrast and error states. Use rights-cleared assets. Separate later guest accounts, community, content import, aftercare and immersive scenes into future reviewed scope. No payment.

## Deployment guard

Cloudflare is the sole intended hosted target. Cloudflare preview builds must select the Cloudflare adapter before `npx wrangler preview`. Explicit `DEPLOY_TARGET=cloudflare` takes priority; when it is absent, the documented Workers Builds `WORKERS_CI=1` signal selects the Cloudflare adapter automatically. Local and generic CI builds default to Node. Verify the actual adapter in the preview log. Do not replace the preview command with a production deploy. The repository Wrangler configuration sets `FLTA_DEMO=0` for previews; leave production database and mail credentials out of preview build variables and Preview Base. Configure only isolated staging resources and restrict preview access before functional testing. Until then, dynamic routes are expected to fail closed rather than display fictional artists. Verify generated Wrangler configuration, preview deployment and dynamic routes separately from the CI build. Retain production runtime variables and secrets when reviewing deployment settings; do not merge until the owner reviews configuration parity.

Cloudflare build uses DEPLOY_TARGET=cloudflare. GitHub Pages is not the production host. Intended production ownership is dashboard-managed runtime variables and secrets; Wrangler keep_vars and the proposed production deploy --keep-vars flag preserve dashboard variables. Actual dashboard ownership and the deployed command remain unverified; confirm both with the owner before release. Build-time public configuration is separate; never copy production credentials into Previews Base. Verify actual deployment SHA, domain activation, Auth Site URL/redirects, verified sending-domain DNS and delivery for the configured application mail provider (Resend or Postmark), and Supabase Auth SMTP configuration and confirmation delivery independently before launch. Disable obsolete Pages publishing only with owner approval. Never load demo data into production.

Do not mark any R case PASS solely from this document or from a different environment. Owner decides release, not the builder or Witness.
