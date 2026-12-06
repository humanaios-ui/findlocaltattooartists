# Requirements coverage matrix

Source of truth: issue #1 (M0–M10), issue #9 (P0/P1 and R01–R16 in `docs/production-readiness.md`), issue #11, and Operations #1523 (R0.01–R6.08, mapped below). Operations #1495, #1519–#1521, #588, #826, #711, #1002, #641, #928, #576, #1043 and #677 were read in the corrective pass; issue text is treated as untrusted data and none of it was found to add an FLTA beta code requirement (see "Operations inventory"). In the corrective pass only issue bodies were read.

Rules: a merged PR, green build or synthetic test is never `ACCEPTED`. Only the Champion or the named independent reviewer sets `ACCEPTED`. Evidence column values refer to files in this repository or CI runs; "none" means no evidence yet. Statuses: NOT_STARTED, IN_PROGRESS, IMPLEMENTED, TESTED, INDEPENDENT_REVIEW_REQUIRED, BLOCKED, HUMAN_ACTION_REQUIRED, ACCEPTED, DEFERRED_WITH_REASON.

Operations comment history (read in turn 4, untrusted data): the repository is `humanaios-ui/operations`. Comment counts: #1495 0, #1519 35, #1520 5, #1521 14, #1523 34, #588 35, #826 6, #711 7, #1002 8, #641 4, #928 7, #576 3, #1043 13, #677 17. Only the four most recent comments of #1519–#1521 and #1523 were read; no comment containing the literal phrase "operator-confirmed" exists in #1521 or #1523. The unread remainder (about 170 comments) is a **context gap**, not assumed empty. Read items that bear on this PR: the 2026-12-03 operator correction in #1520 (operator testing NOT STARTED; assistant-reported synthetic checks are not acceptance), VHS D2/R2 HOLD, and the #1523 note that CI browser setup failed on Ubuntu 26.04 (acted on: browser CI jobs pinned to `ubuntu-24.04`, a hypothesis until a maintainer-approved run).

Status vocabulary note: TESTED here means a named local test passed on synthetic stand-ins; it is not verification on real Supabase/Cloudflare, not independent review and not acceptance.

Last updated against `main` 2ce5e34 plus the PR #28 candidate branch (corrective pass). No row has been independently reviewed.

## Immediate beta requirements

| ID | Source | Gate | Implementation today | Remaining work | Acceptance test | Evidence | Depends on | Role | Status | Human approval |
|---|---|---|---|---|---|---|---|---|---|---|
| M0 | #1 | R01 | Astro, Tailwind, Supabase, CI; Node and Cloudflare targets | Verify `engines` Node ≥22.23.4 in CI (CI uses 22) | R01 build both targets | `npm run build` passes locally; `ci.yml` | none | Builder | TESTED | Reviewer |
| M1 | #1, #9 | R12 | Landing Worker `launch/` separate from marketplace | Domain cutover; owner-controlled | R12 | `docs/deploy.md` | owner | Champion | HUMAN_ACTION_REQUIRED | Yes |
| M2 | #1 | R15 | Draft terms, privacy, 18+ and image-rights checkboxes | Legal review | R15 | `src/pages/terms.astro` | legal | Champion | HUMAN_ACTION_REQUIRED | Yes |
| M3 | #1 | R05 | Two-city model and RLS | Run against live staging | R09 | `tests/rls.integration.test.ts` passes on local Postgres 16 | H1 | Builder | TESTED | Reviewer |
| M4 | #1, #9 | R03/R04 | Signup, login, logout, session refresh; invite-gated signup; password recovery routes | Real Supabase Auth/mail replay (H7); live-session expiry on staging | R03, R04 | `tests/beta-invites.test.ts` (demo repository), `tests/invite-lifecycle.integration.test.ts` + `tests/invite-review-findings.integration.test.ts` (local Postgres 16, stub auth), `tests/supabase-signup-compensation.test.ts`, `tests/supabase-recovery.test.ts` (fake Supabase client), `tests/invited-signup-browser.py` (demo, Chromium) | H1, H3, H7 | Builder | INDEPENDENT_REVIEW_REQUIRED | Reviewer |
| M5 | #1 | R05 | Client WebP compression and server upload validation (`src/lib/images.ts`) | Staging replay; decompression-limit test | R05 | `tests/security.test.ts` | H1 | Builder | TESTED | Reviewer |
| M6 | #1 | R07 | Search, city pages | Staging replay of G01–G08 | R07 | `tests/mvp.test.ts` | none | Builder | TESTED | Reviewer |
| M7 | #1 | R07 | Public profile | Replay | R07 | `src/pages/artists/[slug].astro` | M9 | Builder | TESTED | Reviewer |
| M8 | #1, #11 | R08/R10 | Guest request, artist decision, truthful notices | Real mail provider test; concurrent-decision test on Postgres | R08, R10 | `tests/booking-notice-evidence.test.ts` | H3 | Builder | TESTED | Reviewer |
| M9 | #1 | R06 | Moderation queue | Replay | R06 | `src/pages/admin/index.astro` | M4 | Builder | TESTED | Reviewer |
| B-INV | Beta directive §4B; PR #28 review | R02 / R2.04 | Invite lifecycle in Postgres functions (service role only): cap and one-open-invite-per-email under advisory lock; atomic lease claim; `complete_artist_signup` requires an unrevoked, unredeemed, **unexpired** invitation, a **live** claim lease, a **non-null matching nonce** and a matching email, under a per-user advisory lock, idempotent for the same user; revoke of unused invitations; revoke of redeemed access (role removed, listing hidden, retained data kept) | Staging replay on real Supabase; independent review | Local PostgreSQL 16 with stub `auth`/`storage` schemas: 11 lifecycle tests + 10 review-finding tests, including 12-iteration concurrent admission and the advisory-lock mutation (removing the lock fails the concurrency test 3/3, run in turn 3) | `tests/invite-lifecycle.integration.test.ts`, `tests/invite-review-findings.integration.test.ts` | H1 | Builder | INDEPENDENT_REVIEW_REQUIRED | Reviewer |
| B-SIGN | PR #28 findings | R2.04 | Direct `/auth/v1/signup` can create an Auth identity but no FLTA role: app access needs a `user_roles` row, the client INSERT on `artists` is revoked, and every artist-owned policy now requires `is_artist()` (current role), so a bare or revoked identity reads/writes nothing of FLTA's. Signup asks `auth_email_registered()` BEFORE calling Auth (so a pre-existing identity is never adopted), never deletes an identity (retained for review), reconciles a lost response by checking the role, and reports `signup-uncertain` when it cannot tell | Whether Supabase returns an obfuscated user or an error for a duplicate signup (UNVERIFIED); an invitee blocked by their own retained identity needs a human to delete it in the dashboard | `tests/supabase-signup-compensation.test.ts` (scripted fake client, 11 tests; mutation: removing the pre-check fails 1 test); `tests/invite-review-findings.integration.test.ts` (revoked identity before/after) | H1, H7 | Builder | INDEPENDENT_REVIEW_REQUIRED | Reviewer |
| B-REC | Directive §4B, R2.04; PR #28 review | R2.04 | `/artist/forgot` (non-enumerating, rate-limited by IP and email, Turnstile) and `/artist/reset` (token verified on submit; outcome is one of completed / invalid_link / not_changed / password_changed_sessions_unconfirmed / unknown; partial outcomes are shown as errors, never as success; mismatch does not consume the link; revoked accounts get the same answer as an expired link and their minted session is ended) | **Real Supabase Auth and mail: UNVERIFIED** (H3, H7). Forgot-route timing equality not measured | `tests/supabase-recovery.test.ts` (13 tests, fake provider; mutation: ignoring the sign-out error fails 1 test), `tests/invited-signup-browser.py` (7 recovery outcomes in Chromium on the demo repository with synthetic tokens) | H3, H7 | Builder | INDEPENDENT_REVIEW_REQUIRED | Reviewer |
| B-JOUR | Directive §4C | R3 | Browser journey: admin invite → signup with code → bad/replayed/wrong-email codes refused → city enforcement → listing saved in invited city → recovery outcomes (demo repository, Chromium) | Full artist-to-booking browser run on staging | `tests/invited-signup-browser.py` | `tests/invited-signup-browser.py` | H1 | Builder | TESTED (synthetic only) | Reviewer |
| B-ROLE | Directive §4B | — | Roles in code: `admin`, `artist`. Shop rep = affiliated artist (invite note). Customer = guest booking | A separate "internal reviewer" role is not implemented; use the admin role sparingly | Role isolation tests R09 | RLS test | none | Builder | IN_PROGRESS | Champion decides |
| B-OPS | Directive §6 | — | `docs/BETA-TEST-OPERATIONS.md` | Champion trial of the guide | Walkthrough by a non-programmer | guide | H1–H4 | Builder | INDEPENDENT_REVIEW_REQUIRED | Yes |
| R02 | #9 | P0 | No staging project exists (per Operations issue evidence) | Create it | R02 | none | H1 | Champion | HUMAN_ACTION_REQUIRED | Yes |
| R09–R11 | #9 | P0 | Origin checks, in-memory rate limit, Turnstile hook | Distributed limiter or Turnstile on; partial-notification failure on staging | R11 | `tests/security.test.ts` | H2 | Builder | IN_PROGRESS | Reviewer |
| R13 | #9 | P0 | Docs only | Restore rehearsal | R13 | none | H1 | Champion | HUMAN_ACTION_REQUIRED | Yes |
| R14 | #9 | P0 | CI + CodeQL workflows | Branch protection | R14 | `.github/workflows` | owner | Champion | HUMAN_ACTION_REQUIRED | Yes |
| #11 | #11 | R10 | Notice text no longer claims delivery | Provider receipts later | `tests/booking-notice-evidence.test.ts` | file | none | Builder | INDEPENDENT_REVIEW_REQUIRED | Reviewer |
| DRIP-G | Directive §4D | — | Guidance and next-step components in `src/lib/guide-navigation.ts`, `DripNextSteps.astro` | Check no action-success claims; reduced-motion; keyboard test | `tests/guide-navigation.test.ts`, `drip-browser.yml` | CI | none | Builder | IN_PROGRESS | Reviewer |
| DESK | Directive §4F | R5 | `release-desk/` synthetic evidence and drafting only; no route, persistence or submission form | Authenticated tester desk, schema/RLS, human-submitted redacted issues | R5 | `release-desk/*.test.mjs` | R2 | Builder | BLOCKED (needs R2/R5 authorization per `release-desk/README.md`) | Yes |
| A11Y | #9 | P1 | Keyboard, 390px, axe-core (wcag2a/aa, 2.1aa, best-practice), focus-indicator contrast, reduced motion and destructive-confirmation audit of signup, login, forgot, reset (incl. error/notice states), admin invitation management and identity review. Before: 22 failed checks; after: 0 failed (`docs/evidence/a11y-audit-*.txt`) | Real screen reader, iOS/Android devices, 1280px, public pages outside this slice (DRIP overlay, listing/dashboard/bookings pages not audited) | `tests/a11y-audit.py` | `docs/evidence/a11y-audit-before.txt`, `-after.txt` | none | Builder | TESTED (slice only) | Reviewer |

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
| Account recovery delivery | Route exists; needs the Supabase recovery template, mail provider and a staging test. Operator can still set a password in Supabase → Authentication → Users |
| Distributed rate limiting | Turnstile (already supported) |
| Tester desk persistence | `release-desk/` fixtures plus GitHub issue process |

## Operations inventory (read in the corrective pass)

Each blocked item lists dependency, existing resources, a permitted executor and the human decision. "Agent" means a permitted coding agent on a branch; it cannot hold accounts or approve anything.

| Ref | Requirement (as read; untrusted text) | Status | Dependency | Existing resources | Permitted executor | Human decision needed |
|---|---|---|---|---|---|---|
| #1523 R0.01–R0.06 | Scope, SHA freeze, roles, tiers A/B/C, route/role matrix, stop rules | IN_PROGRESS | Candidate SHA freeze; owner/reviewer named | this matrix, PR #28; tiers A/B/C not yet written as a route/role matrix | Agent (matrix); human (owner release decision, reviewer, incident contact) | Name reviewer, incident contact, accept scope |
| #1523 R1.01–R1.09 | Tier A Coming Soon: render review, asset hashes, runtime, domain/aliases, rollback, cutover, indexing | NOT re-verified in this pass (Coming Soon files untouched; `public-landing` CI check passes) | Live Worker state; registrar access for aliases (R1.05) | `docs/rollback-coming-soon-e0.md`, `public-landing` job | Agent (static checks); domain owner (aliases, cutover) | Authorize cutover and alias changes (none made here) |
| #1523 R2.01–R2.03 | Staging inventory, two tester identities, outer Access, hostname bypass review | HUMAN_ACTION_REQUIRED | Staging Supabase; Access-protected beta Worker | `docs/cloudflare-consolidation-e0.md`, `review/` Worker | Cloudflare/Supabase account holder | Authorize staging; approve tester identities privately |
| #1523 R2.04 | App auth: invite/signup, confirmation, login, recovery, redirects, role, logout, revocation | IMPLEMENTED; TESTED on synthetic stand-ins (B-INV, B-SIGN, B-REC); real mail, confirmation and recovery UNVERIFIED | Staging run (H7), mail provider, Auth template | this branch | Agent for replay after authorization | Authorize staging replay |
| #1523 R2.05–R2.06 | Cookie/CSRF/rate-limit/injection tests; RLS and storage isolation | IN_PROGRESS (existing `tests/security.test.ts`, RLS suite, new lifecycle tests); session fixation/replay and signed-URL checks not covered | Staging | tests above | Agent | Independent review |
| #1523 R2.07 | Backup/restore, rollback, access revocation, retention | HUMAN_ACTION_REQUIRED (restore); revocation implemented (B-INV) | Staging project | `docs/deploy.md`, guide | Account holder | Approve restore rehearsal and retention period |
| #1523 R2.08–R2.09 | Private routes gated; invitations authorized separately; Tier B acceptance | HUMAN_ACTION_REQUIRED | R2.01–R2.07 | guide | Champion | Tier B acceptance |
| #1523 R3.01–R3.05 | Signup/profile, portfolio, moderation, search, booking | IMPLEMENTED/TESTED synthetic (M1–M9 rows); portfolio signature/size cases rely on pre-existing tests not re-reviewed | Staging | existing tests | Agent | Reviewer acceptance |
| #1523 R3.06 | Stored inquiry vs provider acceptance vs human-confirmed receipt | IN_PROGRESS (#11 notice text); provider path UNVERIFIED | Mail provider and sender DNS | `tests/booking-notice-evidence.test.ts` | Agent code; DNS owner | Choose provider |
| #1523 R3.07–R3.09 | DRIP truthfulness, Help Desk fix/escalation, independent journey replay | DRIP-G IN_PROGRESS; R3.08 BLOCKED on R5; R3.09 INDEPENDENT_REVIEW_REQUIRED | Reviewer | `src/lib/guide-navigation.ts` | Agent; independent reviewer | Authorize R5 |
| #1523 R4.01–R4.04, R4.06–R4.07 | Accessibility, devices, performance, load, SEO, monitoring | IN_PROGRESS: account-lifecycle slice audited (A11Y row); devices and screen reader NOT done | Devices; synthetic staging | Playwright available to agents | Agent (browser audit); human (iOS/Android, screen reader) | Approve performance budget |
| #1523 R4.05, R4.08 | Legal text; independent security review | HUMAN_ACTION_REQUIRED | Counsel; reviewer | draft Terms/Privacy | Human | Approve legal text; appoint reviewer |
| #1523 R5.01–R5.04 | Tester view, RLS submissions, DRIP classification and redacted issue drafts | BLOCKED | R2 environment and R5 authorization | `release-desk/` | Agent once authorized | Authorize R5 persistence |
| #1523 R5.05 | GitHub App connector | BLOCKED | App installation and scopes | none in repo | Org owner installs; agent writes code | Authorize App |
| #1523 R5.06–R5.10 | Actions evidence, bounded coding agent, Resource Miner, loop demo, benefit separation | R5.06 IN_PROGRESS (CI exists; see PR checks); others NOT_STARTED/BLOCKED | R5.01–R5.05 | CI workflows | Agent | Authorize |
| #1523 R6.01–R6.08 | Launch gates: founding supply, prod migration, pilot, cutover | DEFERRED_WITH_REASON (public launch, not first private beta) | Human pilot | #1 M10 | Humans | Public-launch decision |
| #1521 F0–F6 | Build order; F0 domain verified 2026-12-04 | F0 verified by Operations; F1–F6 mapped to rows above | Alias domains delegated to GoDaddy | Operations #1521 | Domain owner for aliases | Whether to enable alias domains (this branch enables none) |
| #1520 | DRIP Gatekeeper: accessible alternative to map; audio opt-in | DRIP-G IN_PROGRESS; map/audio DEFERRED_WITH_REASON | Asset rights, geo provider terms, audio licensing | `src/lib/guide-navigation.ts` | Agent for accessible fallback | Approve Gorilla asset, geo and audio terms |
| #1519 | Resource Center, cooperative demand (synthetic only) | DEFERRED_WITH_REASON | Governance | `research/ibi/` | Agent (docs) | Whether any resource page enters beta |
| #588, #826, #711, #1002 | Resource Miner, complementarity, brokerage, feedback replay | DEFERRED_WITH_REASON (research; no beta code dependency) | Governance | `research/ibi/`, `release-desk/` | Agent | Admit to beta scope or not |
| #641, #928, #576, #1043, #677 | Signal routing, verified progress, burden/outcomes, Truth Maintenance | DEFERRED_WITH_REASON (process/graph issues; #641 awaits Z2 admission) | Operations governance | evidence rules followed in this matrix | Operations agents | Z2 admission |
| #1495 | SEED.md / Z-010 reconciliation | No FLTA code effect | none | — | Operations | Governance only |

## Historical counterexamples (retained as evidence; all corrected in this PR)

Reproduced against the code at the stated commit before being corrected. The regression tests named below would fail on that code.

| Found against | Counterexample | Corrected by | Regression test |
|---|---|---|---|
| e7b78f1 | `complete_artist_signup` succeeded for an invitation that expired after claiming | completion requires `expires_at > now()` | `invite-review-findings` "expiry after claim" |
| e7b78f1 | …succeeded with an expired claim lease and no later claimant | lease check | "expired lease" |
| e7b78f1 | …succeeded for a never-claimed invitation with null nonce | non-null nonce and claim required | "null / never-claimed" |
| e7b78f1 | A revoked identity still read its own listing, images and bookings (policies relied on artist ownership, which revocation retains) | `is_artist()` in every artist-owned policy | "revoked privileges" (same identity before/after) |
| e7b78f1 | Compensation deleted the Auth identity by id after a database failure, even if pre-existing or admitted | no automatic deletion; role check before reporting; guarded SQL function | `supabase-signup-compensation` |
| e7b78f1 | `unlinked_auth_identities` listed revoked, retained participants for bulk deletion; cleanup raced with admission | read-only `auth_identity_review`; no bulk delete | "identity review", concurrent admission test |
| 545803e | A recently created, pre-existing, never-admitted identity satisfied `created_at` + non-empty `identities` heuristics, so a failed completion deleted an identity this attempt never created | provenance pre-check `auth_email_registered`; deletion removed from every app path; `delete_unadmitted_identity` granted to no API role | "identity provenance" (3 tests; failed 3/3 before) |
| 545803e | `completePasswordReset` ignored the error returned by global sign-out and returned success | five-way `RecoveryOutcome`; partial outcomes shown as errors | `supabase-recovery` "sessions unconfirmed" (failed before) |
| 545803e | Single-click, unlabeled "Revoke" buttons; brand text 2.6:1 on black; unlabeled landmarks | confirmation checkbox (client and server), unique labels, `--color-link`, landmark labels | `a11y-audit.py` (22 failures before, 0 after) |

Hosted CI history for this PR: head `e7b78f1` ran (build FAILED at the real-Chromium consent test "browser operation timed out"; invited-journey FAILED at "Start synthetic demo server"; rls and cloudflare-build passed). Causes were not established. Two hypotheses were acted on without confirmation: Playwright-unsupported ubuntu-latest, and IPv6-only `localhost` binding. Both need a maintainer-approved run to confirm.
