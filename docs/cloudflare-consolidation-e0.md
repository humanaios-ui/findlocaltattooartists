# FLTA Cloudflare hosting consolidation — E0

Operator direction: move FLTA hosted deployment and previews from Vercel to Cloudflare. Scope: FLTA only. GitHub remains canonical source; Node remains local/CI only. Supabase data/auth/storage and Resend/Postmark mail remain external services, not hosting migration targets. No database copy, credential export, paid provisioning, nameserver/mail modification or project deletion.

## Verified source migration
- Current main at reconciliation: `893b780b205293f9ad473746b70dc9c7db283cd3`; previous PR #10 head `5696037f2f45315f2a7ac9af5179f014f8f1d7aa`. Preserve both histories in the readiness branch. Use current main tree, existing #10 Cloudflare CI/config and readiness guidance, remove only obsolete Vercel adapter/retrigger marker; no unrelated source rollback.
- [CI replay 47484561277](https://github.com/humanaios-ui/findlocaltattooartists/actions/runs/47484561277), source `6d2364447ecfdef7705215be1728da6a89404e54`: npm regenerated lock, clean install, typecheck, 41 application tests passed / 1 database-dependent skipped, audit zero vulnerabilities, explicit Node build, explicit Cloudflare build, automatic Workers Builds adapter selection and 37/37 landing tests passed.
- Manifest SHA-256: d45813fb5b5a96172b2e15cc2fc9e2f77032505667696bb2c5b7c4cdbd962c74.
- Lock SHA-256: 5c8c8feaa5350355a2033e8857b3210e89564e3a7c78fcefadae344e430678ce.
- Direct @astrojs/vercel removed; 82 lock entries removed. Four optional @vercel peer packages retained via unstorage optional @vercel/functions peer; no Vercel adapter or configured build target. Do not force-remove optional peers at the expense of a valid dependency graph. Prior security fixes retained where applicable. Audit still mandatory.
- CI replay is not final-head release acceptance. Require fresh GitHub checks and actual Cloudflare preview verification.

## Provider inventory and boundaries (observed 2026-12-04 CT)
Canonical route points to flta-public-landing; the marketplace Worker findlocaltattooartists remains deployed separately. Landing has no bindings. Marketplace runtime has ASSETS, IMAGES, DEPLOY_TARGET, EMAIL_FROM, FLTA, PUBLIC_SITE_URL, PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY and secret bindings RESEND_API_KEY, SESSION_SECRET, SUPABASE_SERVICE_ROLE_KEY. Names/type only inspected; values not exported, compared, or changed. Preserve them. No matching Access application found, so isolated private review is NOT ready. Prior marketplace version remains a rollback resource; do not assume most recent marketplace version equals a verified release.

## Remaining retirement gates
1. Inventory FLTA Vercel project, Git integration, assigned domains, deployment protection, environment variable names/scopes (not values), and any Vercel-only storage, cron, or integration. Provider access not available in this session; existence/ownership of those resources UNKNOWN. Do not touch unrelated projects.
2. Confirm each remaining necessary runtime binding is present in its intended Cloudflare environment; separately verify staging credentials, DB isolation, SMTP/auth and mail delivery. Re-enter/rotate missing secrets securely; do not export secrets into chat, GitHub, build logs or preview.
3. Confirm Cloudflare preview builds and protected access for all alternate hosts/version URLs. No real data in unauthenticated previews. Existing canonical landing and rollback remain untouched. Verify #1521's four hostname/redirect checks before detaching stale domain assignments.
4. Once parity is accepted, disconnect only FLTA's Vercel Git integration and stop new Vercel preview builds; remove stale FLTA project domain assignments only after all host checks. Preserve project and rollback history, domain registrations, zones, nameservers, DNS/mail, and unrelated GitHub installations. If checks remain required in GitHub, replace only obsolete Vercel requirement with proven Cloudflare check; retain audit, CodeQL, RLS, tests, independent review and human acceptance. Do not manufacture green statuses.
5. Recheck PR combined status, live landing, protected staging and route/version. Document actual provider receipts and exact SHAs. No complete-migration claim until these pass.

Authority effect: NONE for this evidence record. Existing #1521/#1523 controls remain. No provider changes, merge or deployment authorized by this document. Dot retains progression ownership.
