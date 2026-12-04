# FLTA public identity and private laboratory — E0

Operator direction: build the public Coming Soon identity and a protected tester environment. Existing operations #1521 is the handoff tracker; Dot owns progression. FLTA #9, PR #10 and PR #15 retain their scope. This branch adds an isolated candidate, not a live release. No change to Astro app, CI checks, deployment config or production.

## Public candidate
`launch/worker.mjs` is a standalone dependency-free Worker handler. Exact HTTPS canonical host, root GET/HEAD only. No database, forms, scripts, credentials, external resources or active login link. All other routes fail closed. Burgundy/gold typography is provisional; authoritative Figma Make export and Gorilla art rights are missing. Do not represent this as the approved final design. Test with `node --test launch/worker.test.mjs`. Local run 25/25; no live Cloudflare runtime proof.

## Private review gate — not yet provisioned
1. Locate approved Figma homepage/export and record asset rights; owner reviews actual rendering.
2. Inventory existing staging resources read-only; reuse isolated staging if verified, else propose a separate Supabase staging project and deployment with synthetic fixtures only. Never share production secrets, sessions or data.
3. Establish Cloudflare Access or equivalent outer authentication for exactly two approved tester identities. Use server-side token verification (issuer, audience, signature, expiry), deny-by-default; disable or equivalently protect workers.dev, Vercel and branch-preview bypasses. No public login forms until access is proven. No identities or secrets in repository.
4. Inside the private gate, use existing FLTA login/session/role endpoints; test recovery, session expiry, logout, replay, CSRF, rate limits, direct URL/API/assets, cross-account RLS and negative authorization. Prove both outer gate and inner login separately; do not rely on hidden links/noindex. Existing dependency audit and CodeQL gates must pass; do not suppress.
5. Publish only public approved landing after owner-reviewed exact-build evidence and rollback. Bind only canonical host to approved public handler; preserve old Worker and previous route target for rollback, existing aliases/mail/nameservers/Vercel unchanged unless separately approved. Test HTTP/HTTPS and aliases after switch, expect public search/signup/API routes intentionally closed, verify direct preview/old-worker entry not exposing private lab. Do not enable private link until verification and approved tester invitation.
6. Retain R3/R4 offline fixtures and DRIP feedback export; server review requires authenticated role-bound feedback, privacy-preserving diagnostic records, build ID and human-approved change request intake. No voice, payment, image import, or new agent routing in first gate.

## Acceptance evidence
Exact SHA and environment; actual rendering; 200 root, other paths closed, no unauthenticated write; invalid identity/token rejection; cross-role/data tests; restore rollback. Record observed vs expected and independent reviewer. Human benefit UNKNOWN. No deployment or provisioning permission inferred from this draft.
