# Requirements coverage matrix

Source of truth: issue #1 (M0–M10), issue #9 (P0/P1 and R01–R16 in `docs/production-readiness.md`), issue #11, and Operations #1523 (R0–R6; only the issue header was read in this pass, so its per-item IDs are not yet mapped). #1495, #1519–#1521, #588, #826, #711, #1002, #641, #928, #576, #1043 and #677 were **not** read; their requirements are not covered here and must be reconciled before acceptance.

Rules: a merged PR, green build or synthetic test is never `ACCEPTED`. Only the Champion or the named independent reviewer sets `ACCEPTED`. Evidence column values refer to files in this repository or CI runs; "none" means no evidence yet. Statuses: NOT_STARTED, IN_PROGRESS, IMPLEMENTED, TESTED, INDEPENDENT_REVIEW_REQUIRED, BLOCKED, HUMAN_ACTION_REQUIRED, ACCEPTED, DEFERRED_WITH_REASON.

Last updated against `main` 2ce5e34 plus the invite-gating change on the candidate branch. No row has been independently reviewed.

## Immediate beta requirements

| ID | Source | Gate | Implementation today | Remaining work | Acceptance test | Evidence | Depends on | Role | Status | Human approval |
|---|---|---|---|---|---|---|---|---|---|---|
| M0 | #1 | R01 | Astro, Tailwind, Supabase, CI; Node and Cloudflare targets | Verify `engines` Node ≥22.23.4 in CI (CI uses 22) | R01 build both targets | `npm run build` passes locally; `ci.yml` | none | Builder | TESTED | Reviewer |
| M1 | #1, #9 | R12 | Landing Worker `launch/` separate from marketplace | Domain cutover; owner-controlled | R12 | `docs/deploy.md` | owner | Champion | HUMAN_ACTION_REQUIRED | Yes |
| M2 | #1 | R15 | Draft terms, privacy, 18+ and image-rights checkboxes | Legal review | R15 | `src/pages/terms.astro` | legal | Champion | HUMAN_ACTION_REQUIRED | Yes |
| M3 | #1 | R05 | Two-city model and RLS | Run against live staging | R09 | `tests/rls.integration.test.ts` passes on local Postgres 16 | H1 | Builder | TESTED | Reviewer |
| M4 | #1, #9 | R03/R04 | Signup, login, logout, session refresh; **invite-gated signup added** | Account recovery route (none exists); expiry and revocation of live sessions untested; staging replay | R03, R04 | `tests/beta-invites.test.ts`, `tests/mvp.test.ts` | H1, H3 | Builder | IN_PROGRESS | Reviewer |
| M5 | #1 | R05 | Client WebP compression and server upload validation (`src/lib/images.ts`) | Staging replay; decompression-limit test | R05 | `tests/security.test.ts` | H1 | Builder | TESTED | Reviewer |
| M6 | #1 | R07 | Search, city pages | Staging replay of G01–G08 | R07 | `tests/mvp.test.ts` | none | Builder | TESTED | Reviewer |
| M7 | #1 | R07 | Public profile | Replay | R07 | `src/pages/artists/[slug].astro` | M9 | Builder | TESTED | Reviewer |
| M8 | #1, #11 | R08/R10 | Guest request, artist decision, truthful notices | Real mail provider test; concurrent-decision test on Postgres | R08, R10 | `tests/booking-notice-evidence.test.ts` | H3 | Builder | TESTED | Reviewer |
| M9 | #1 | R06 | Moderation queue | Replay | R06 | `src/pages/admin/index.astro` | M4 | Builder | TESTED | Reviewer |
| B-INV | Beta directive §4B | R02 | Admin-created single-use invites bound to email, expiry, revoke, consent flag, cap of 10 open; hash-only storage; RLS denies clients | Staging replay; invitation-expiry of Access policy is separate | `tests/beta-invites.test.ts` (7), RLS block in `tests/rls.integration.test.ts` | exact head in PR | H1, H2 | Builder | TESTED | Reviewer |
| B-ROLE | Directive §4B | — | Roles in code: `admin`, `artist`. Shop rep = affiliated artist (invite note). Customer = guest booking | A separate "internal reviewer" role is not implemented; use the admin role sparingly | Role isolation tests R09 | RLS test | none | Builder | IN_PROGRESS | Champion decides |
| B-OPS | Directive §6 | — | `docs/BETA-TEST-OPERATIONS.md` | Champion trial of the guide | Walkthrough by a non-programmer | guide | H1–H4 | Builder | INDEPENDENT_REVIEW_REQUIRED | Yes |
| R02 | #9 | P0 | No staging project exists (per Operations issue evidence) | Create it | R02 | none | H1 | Champion | HUMAN_ACTION_REQUIRED | Yes |
| R09–R11 | #9 | P0 | Origin checks, in-memory rate limit, Turnstile hook | Distributed limiter or Turnstile on; partial-notification failure on staging | R11 | `tests/security.test.ts` | H2 | Builder | IN_PROGRESS | Reviewer |
| R13 | #9 | P0 | Docs only | Restore rehearsal | R13 | none | H1 | Champion | HUMAN_ACTION_REQUIRED | Yes |
| R14 | #9 | P0 | CI + CodeQL workflows | Branch protection | R14 | `.github/workflows` | owner | Champion | HUMAN_ACTION_REQUIRED | Yes |
| #11 | #11 | R10 | Notice text no longer claims delivery | Provider receipts later | `tests/booking-notice-evidence.test.ts` | file | none | Builder | INDEPENDENT_REVIEW_REQUIRED | Reviewer |
| DRIP-G | Directive §4D | — | Guidance and next-step components in `src/lib/guide-navigation.ts`, `DripNextSteps.astro` | Check no action-success claims; reduced-motion; keyboard test | `tests/guide-navigation.test.ts`, `drip-browser.yml` | CI | none | Builder | IN_PROGRESS | Reviewer |
| DESK | Directive §4F | R5 | `release-desk/` synthetic evidence and drafting only; no route, persistence or submission form | Authenticated tester desk, schema/RLS, human-submitted redacted issues | R5 | `release-desk/*.test.mjs` | R2 | Builder | BLOCKED (needs R2/R5 authorization per `release-desk/README.md`) | Yes |
| A11Y | #9 | P1 | Some labelled forms | 390px and 1280px, contrast and keyboard audit | manual + browser | none | none | Builder | NOT_STARTED | Reviewer |

## Later scope (not beta dependencies)

| Item | Source | Reason |
|---|---|---|
| M10 founding supply (25 Phoenix, 10 Fort Walton Beach, ≥4 images) | #1 | Public-launch gate; not required for an invited first-user beta. Preserved, not fabricated. Status: NOT_STARTED |
| Real bookings in each city | #1 | Public-launch gate; requires human pilot |
| Resource Miner, IBI, brokerage, cooperative demand | #588, #711, #1519 and `research/ibi/` | Research; `research/ibi` is not wired into the marketplace. DEFERRED_WITH_REASON: needs read of those issues |
| Embodied Resource Navigation (map, hand, feet, gathering) | Directive §4D | DEFERRED_WITH_REASON: not a beta prerequisite; accessible nav remains the fallback |
| Payments, instant book, shop/customer accounts, new cities, Pro tier, social, 3D | #1, #9 | Explicitly out of MVP |
| Cooperative membership, avatars, licensing, machine tattooing | Directive §4E | Separately governed research |
| Figma design convergence | #9 P1 | Not started in this pass |

## Resource gaps and possible existing alternatives

| Gap | Existing alternative |
|---|---|
| Staging Supabase and Access-protected Worker | `docs/cloudflare-consolidation-e0.md`; Cloudflare Access app already created for review host (per `release-desk/README.md`) |
| Account recovery | Supabase Auth recovery; manual reset by operator until a route exists |
| Distributed rate limiting | Turnstile (already supported) |
| Tester desk persistence | `release-desk/` fixtures plus GitHub issue process |
