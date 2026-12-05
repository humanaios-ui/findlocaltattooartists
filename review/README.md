# Private review E0

Synthetic-only, separate Worker. Exact hostname and independent RS256 Access JWT verification with fixed issuer/audience, two private email identities mapped to slots 1 and 2, deny every other host/route. D1 is a tiny isolated test quota/receipt ledger, NOT a replacement for Supabase or a staging marketplace database. Two lifetime attempts total, one per slot, reservation INSERT OR IGNORE before model invocation, no reset or retry; failure/timeout consumes quota. No raw identity, prompt, token, real booking, production binding or private data in ledger. User consent required and strict browser origin/form validation. Logout via Access. Test uses real generated RSA signatures and local SQLite with mocked provider, not actual OTP sign-in. Provider integration is existing release-desk/guide-agent.mjs. No arbitrary prompt, tools or execution. Deployment must bind exact app audience/issuer, private allowlist, fresh D1 and AI binding only. Disable workers.dev and preview URLs before route attachment. Preserve canonical homepage. Actual OTP sign-in requires each human. Independent review and full staging R2 gates remain separate.

## Separate deployment configuration

`review/wrangler.jsonc` names only the isolated review Worker, binds the existing dedicated D1 quota ledger and native Workers AI, and disables workers.dev and version URLs. It intentionally contains no custom domain, production database, email provider, private identities or authentication secrets. No automatic resource provisioning is intended.

From the repository root, after `npm ci`:

- Test: `node --test release-desk/*.test.mjs review/*.test.mjs`.
- Package only: `./node_modules/.bin/wrangler deploy --config review/wrangler.jsonc --dry-run --outdir /tmp/flta-review-bundle`.
- Workers Builds root: `review` (its own Wrangler config); use the existing root-installed, lockfile-pinned dependencies and a verified branch containing this file. Do not run the marketplace Astro build or use the repository-root Wrangler config. Disable preview builds; use separate scoped build credentials. Confirm source and build command behavior before enabling automatic deployment.
- Set `ACCESS_ISSUER`, `ACCESS_AUD` and `REVIEW_EMAILS` as **Worker runtime** configuration in the private dashboard, not build-time variables or Git. REVIEW_EMAILS is a secret JSON array of the two exact approved emails in stable Carly/Randy slot order. Obtain issuer and audience from the existing dedicated Access app and organization. Missing values fail closed. `keep_vars` preserves dashboard runtime variables across redeployments; validate the actual deployed binding names and access configuration after every deploy.
- Do not attach the custom hostname or enable live access until the exact source, binding configuration, disabled alternate URLs and dedicated two-person Access policy have been checked. No account-wide policy modifications. Keep the public homepage untouched. Verify anonymous denial before human OTP login and consent. No claim of successful deployment from a dry run.

Current operator-side deployment was blocked by a connector safety check; this change is configuration preparation only, not a deployment or workaround. The branch requires fresh CI evidence and independent review. Actual tester login and DRIP inference remain pending.
