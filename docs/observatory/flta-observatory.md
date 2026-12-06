# Find Local Tattoo Artists — Product Observatory (systems analysis)

> Authority effect: NONE. This report is a projection of evidence, not approval, release acceptance or deployment authority.

![Observatory dashboard](flta-observatory.svg)

## A. Identity and observation

| Field | Value |
|---|---|
| Repository | humanaios-ui/findlocaltattooartists |
| Observed source revision | `2ce5e340bb8a99a3bd27f4c50bab4d0c60e47e99` |
| Observation timestamp | 2026-12-06T21:55:05.580Z |
| Generation timestamp | 2026-12-06T22:30:00.000Z |
| Freshness | **FRESH** — Observed head equals current default-branch head 2ce5e34. |
| Generator | observatory-e0/1 |

Release surfaces (public Coming Soon, private research laboratory, protected marketplace beta and production release are different things):

| Surface | Status | Evidence state |
|---|---|---|
| Public Coming Soon | GRAY | HOLD: Conflicting evidence preserved; not resolved. |
| Private research lab | AMBER | CONDITIONAL: Private review Worker exists with Access deny-by-default; Access logs reportedly confirm OTP login; denial root cause not established. No acceptance recorded. |
| Protected marketplace beta | GRAY | NOT EVIDENCED: Protected marketplace beta is not evidenced: PR #28 is open, not merged or deployed, nobody invited. |
| Production release | GRAY | NOT RELEASED: Issue #9 states: deployed, not production ready. No production release decision found. |

## B. Executive summary

- Disposition: **NOT RELEASE-READY: 4 observed red claims; Coming Soon only**
- Claims: 8 GREEN, 12 AMBER, 4 RED, 21 GRAY (UNKNOWN, STALE or HOLD), 8 BLUE.
- Hosted CI at the exact observed head: HOSTED CI PASS.
- Unresolved review threads across 5 open PRs: 16.
- Release gates passed of 59: UNKNOWN.
- Real artists onboarded, real bookings, human benefit, net resource benefit: UNKNOWN.
- Contradictory evidence sets preserved: 3.

## Truth and authority ladder

| Level | Status | Detail |
|---|---|---|
| Implemented | GREEN IMPLEMENTED | Astro 7 app, Supabase RLS migrations, email provider interface, moderation and booking routes exist in the tree. Existence in the tree is not acceptance. |
| Locally tested | AMBER LOCAL ONLY | At the observed revision: vitest 48 passed, 1 skipped (database integration); node --test 97/97. Counts differ from other documents because those describe other revisions. |
| Hosted CI tested | GREEN HOSTED CI PASS | 4/4 named workflows succeeded on the exact head. Passing CI is not release acceptance. |
| Independently verified | GRAY NOT EVIDENCED | Independent release review (R16) not evidenced. |
| Human accepted | GRAY NOT EVIDENCED | Owner release decision not evidenced; documents say the owner decides. |
| Authorized for deployment | GRAY NOT GRANTED | production marketplace release: no authorization evidenced. |
| Actual human benefit | GRAY UNKNOWN | actual human benefit: no measurement exists; UNKNOWN, not zero. |
| Net resource benefit | GRAY UNKNOWN | net resource benefit: no measurement exists; UNKNOWN, not zero. |

## Evidence map (intention → requirements → resources → tasks → implementation → tests → findings → outcomes)

Every claim keeps source repository, reference, exact revision, observation time, classification, verification, dependencies and remaining uncertainty. UNKNOWN is never converted to zero, complete or accepted.

| Claim | Stage | Method label | Status | Evidence state | Source repo | Ref | Revision | Observed | Classification | Verification | Depends on | Uncertainty | Disposition |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| intent Owned two-city marketplace intent | intention | native | BLUE | DECLARED: Owned two-city marketplace (Phoenix, Fort Walton Beach): artists list, guests request, artist confirms; no payment. | humanaios-ui/findlocaltattooartists | README.md; issue #1 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | declared-intent | none | — | Declaration only. | RECOMPUTE |
| mvp Issue #1 launch-day definition | requirements | native | BLUE | PROPOSED: Issue #1 launch-day definition: M0-M9 in production, M10 supply (25 Phoenix, 10 Fort Walton Beach listings) and real booking requests per city. | humanaios-ui/findlocaltattooartists | issue #1 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | requirement | none | — | Requirement text only; no satisfaction evidence. | RECOMPUTE |
| gates 59 release gates in snapshot | requirements | native | GRAY | UNKNOWN: Operations #1523 snapshot lists 59 gates (R0-R6). The snapshot holds requirement text only; how many gates passed is UNKNOWN. | humanaios-ui/findlocaltattooartists | release-desk/checklist.snapshot.json | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | requirement-snapshot | none | — | Snapshot of text; pass status unknown. | RECOMPUTE |
| tiers Release tiers A, B, C | requirements | native | BLUE | PROPOSED: R0.05 defines three tiers: A static Coming Soon, B private invite-only lab, C limited two-city marketplace. | humanaios-ui/findlocaltattooartists | release-desk/checklist.snapshot.json#R0.05 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | requirement | none | — | Requirement text only; no satisfaction evidence. | RECOMPUTE |
| app-tree Marketplace app in tree | resources | native | GREEN | IMPLEMENTED: Astro 7 app, Supabase RLS migrations, email provider interface, moderation and booking routes exist in the tree. Existence in the tree is not acceptance. | humanaios-ui/findlocaltattooartists | src/; supabase/migrations/; README.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | repo-observed | tree-inspection | — | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| coming-soon-code Coming Soon handler code | resources | native | GREEN | IMPLEMENTED: Dependency-free static handler serves exactly three paths; local launch tests exist. | humanaios-ui/findlocaltattooartists | launch/worker.mjs; launch/README.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | repo-observed | local-run | ci-head | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| review-worker Private review Worker | resources | synthetic | AMBER | CONDITIONAL: Synthetic-only private review Worker. Operator deployed it by dashboard; actual tester login and DRIP inference are recorded as pending. | humanaios-ui/findlocaltattooartists | review/README.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | operator-statement-in-doc | none | — | Statement in a repository document; not independently verified. | RECOMPUTE |
| release-desk Release desk fixture | resources | synthetic | BLUE | SYNTHETIC: Release desk and shared guide adapter are synthetic fixtures. No route, no database, no production access. | humanaios-ui/findlocaltattooartists | release-desk/README.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | synthetic-demonstration | local-run | — | Synthetic fixture; no real data or users. | RECOMPUTE |
| ibi-desk IBI field desk (unmounted) | resources | synthetic | AMBER | UNMOUNTED: IBI private field desk candidate is unmounted by design; 11/11 tests ran on a SQLite harness, not Supabase RLS; staging checklist all pending. | humanaios-ui/findlocaltattooartists | research/ibi/README.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | operator-statement-in-doc | local-run | — | Statement in a repository document; not independently verified. | RECOMPUTE |
| resource-miner Resource Miner projection | resources | synthetic | BLUE | SYNTHETIC: Resource Miner appears as a public-source projection with no live acquisition and an external model reference. Resource Brokerage: no implementation found in this repository. | humanaios-ui/findlocaltattooartists | research/ibi/resource-market.mjs | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | synthetic-demonstration | local-run | — | Synthetic fixture; no real data or users. | RECOMPUTE |
| no-integration Router/Graph/TMS/Reflex/SCVC/ACAT | resources | not-found | GRAY | NOT FOUND: Signal Router, Session Graph, Truth Maintenance, On-Track Reflex, SCVC and ACAT: no string match in this repository at the observed revision. Integration is not assumed. | humanaios-ui/findlocaltattooartists | git grep at observed revision | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | absence-of-match | tree-search | — | Absence of a match is not proof of absence elsewhere. | RECOMPUTE |
| staging Isolated staging project | resources | proposed | GRAY | UNKNOWN: No separately identified staging project as of 2026-12-05; provider access was unavailable, so absence is unverified. PR #29 is a draft preflight. | humanaios-ui/findlocaltattooartists | release-desk/README.md; PR #29 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | operator-statement-in-doc | none | — | Statement in a repository document; not independently verified. | RECOMPUTE |
| restoration Rollback and restore rehearsal | resources | synthetic | AMBER | CONDITIONAL: Rollback checkpoint for the apex route recorded and tested locally. Database restore rehearsal exists only in draft PR #29 on synthetic data. | humanaios-ui/findlocaltattooartists | docs/rollback-coming-soon-e0.md; launch/rollback.test.mjs; PR #29 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | repo-observed | local-run | — | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| prs Open pull requests | tasks | operational | BLUE | 5 OPEN: 5 open pull requests: #18, #21, #25, #28, #29. | humanaios-ui/findlocaltattooartists | pulls?state=open | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| issues Open issues | tasks | operational | BLUE | 3 OPEN: 3 open issues: #1, #9, #11. | humanaios-ui/findlocaltattooartists | issues?state=open | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| az-coming Authorization: Coming Soon | tasks | operational | GREEN | GRANTED: public Coming Soon route: granted (docs/rollback-coming-soon-e0.md (operator route change 2026-12-04)). Authority is scoped to this record only. | humanaios-ui/findlocaltattooartists | docs/rollback-coming-soon-e0.md (operator route change 2026-12-04) | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| az-lab Authorization: private lab | tasks | operational | GRAY | UNKNOWN: private research laboratory access: authorization state UNKNOWN. | humanaios-ui/findlocaltattooartists | review/README.md says no route activation is authorized by the document | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| az-beta Authorization: beta invitations | tasks | operational | GRAY | NOT GRANTED: protected marketplace beta invitations: no authorization evidenced. | humanaios-ui/findlocaltattooartists | PR #28: nobody invited | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| az-prod Authorization: production | tasks | operational | GRAY | NOT GRANTED: production marketplace release: no authorization evidenced. | humanaios-ui/findlocaltattooartists | issue #9; docs/production-readiness.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| mvp-features M0-M9 features (README claim) | implementation | native | AMBER | CONDITIONAL: README lists search, two city pages, listing, portfolio, booking request, moderation as working. Isolated end-to-end replay (R07-R11) is NOT RUN. | humanaios-ui/findlocaltattooartists | README.md; docs/production-readiness.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | repo-observed | none | app-tree, ci-head | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| cities Two-city scope in code | implementation | native | GREEN | IMPLEMENTED: City scope is limited to Phoenix, AZ and Fort Walton Beach, FL in code. | humanaios-ui/findlocaltattooartists | src/lib/cities.ts | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | repo-observed | local-run | — | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| notices Booking notice evidence (#11) | implementation | native | GRAY | HOLD: Conflicting evidence preserved; not resolved. | humanaios-ui/findlocaltattooartists | issue #11; PR #12; tests/booking-notice-evidence.test.ts | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | repo-observed | none | — | Observed in the tree at the revision; behavior not independently verified. | HOLD |
| drip DRIP E0 guidance | implementation | native | AMBER | CONDITIONAL: DRIP E0 profile preview merged (PR #15); local browser acceptance runs in CI; human acceptance and real artist use are UNKNOWN. | humanaios-ui/findlocaltattooartists | docs/flta-drip-e0.md; PR #15 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | repo-observed | hosted-ci | — | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| coop-research Cooperative research | implementation | not-found | GRAY | NOT FOUND: No cooperative-research artifact found on main beyond the IBI field desk. PR #26 merged into the PR #25 branch, not main. | humanaios-ui/findlocaltattooartists | git ls-files; PR #25; PR #26 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | absence-of-match | tree-search | — | Absence of a match is not proof of absence elsewhere. | RECOMPUTE |
| ci-head Hosted CI at exact observed head | tests | operational | GREEN | HOSTED CI PASS: 4/4 named workflows succeeded on the exact head. Passing CI is not release acceptance. | humanaios-ui/findlocaltattooartists | actions/runs?head_sha=&lt;observed head&gt; | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| local-tests Local tests (48 + 97) | tests | native | AMBER | LOCAL ONLY: At the observed revision: vitest 48 passed, 1 skipped (database integration); node --test 97/97. Counts differ from other documents because those describe other revisions. | humanaios-ui/findlocaltattooartists | npm test; node --test release-desk review research/ibi launch | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | local-run | local-run | — | Run once locally by the author; not hosted CI. | RECOMPUTE |
| pages-fail Legacy Pages deployment run | tests | operational | RED | FAILED: pages build and deployment: failure observed at the exact head. | humanaios-ui/findlocaltattooartists | actions/runs: pages build and deployment | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| protection Default branch protection | tests | operational | RED | UNPROTECTED: GitHub API reports the default branch unprotected. | humanaios-ui/findlocaltattooartists | branches/&lt;default&gt;#protected | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:18 PR #18 CI at its head | tests | operational | RED | CHECK FAILED: Head 30d8df7: vhs-browser=FAILURE. | humanaios-ui/findlocaltattooartists | pull/18 | `30d8df7b75dc` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:21 PR #21 CI at its head | tests | operational | GREEN | CI PASS AT HEAD: Head fb15797: 8 checks succeeded or neutral. Not review acceptance. | humanaios-ui/findlocaltattooartists | pull/21 | `fb15797559d1` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:25 PR #25 CI at its head | tests | operational | GREEN | CI PASS AT HEAD: Head 678da0d: 17 checks succeeded or neutral. Not review acceptance. | humanaios-ui/findlocaltattooartists | pull/25 | `678da0da03cd` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:28 PR #28 CI at its head | tests | operational | GREEN | CI PASS AT HEAD: Head eea3a45: 10 checks succeeded or neutral. Not review acceptance. | humanaios-ui/findlocaltattooartists | pull/28 | `eea3a4514671` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:29 PR #29 CI at its head | tests | operational | RED | CHECK FAILED: Head 77cd564: rls=FAILURE. | humanaios-ui/findlocaltattooartists | pull/29 | `77cd5641cb15` | 2026-12-06T21:55:05.580Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:18 PR #18 review threads | findings | operational | AMBER | 1 UNRESOLVED: 1 of 12 review threads unresolved; decision CHANGES_REQUESTED. | humanaios-ui/findlocaltattooartists | pull/18 | `30d8df7b75dc` | 2026-12-06T21:55:05.580Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:21 PR #21 review threads | findings | operational | AMBER | 1 UNRESOLVED: 1 of 1 review threads unresolved; decision NONE. | humanaios-ui/findlocaltattooartists | pull/21 | `fb15797559d1` | 2026-12-06T21:55:05.580Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:25 PR #25 review threads | findings | operational | AMBER | 13 UNRESOLVED: 13 of 13 review threads unresolved; decision CHANGES_REQUESTED. | humanaios-ui/findlocaltattooartists | pull/25 | `678da0da03cd` | 2026-12-06T21:55:05.580Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:28 PR #28 review threads | findings | operational | AMBER | 1 UNRESOLVED: 1 of 6 review threads unresolved; decision CHANGES_REQUESTED. | humanaios-ui/findlocaltattooartists | pull/28 | `eea3a4514671` | 2026-12-06T21:55:05.580Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:29 PR #29 review threads | findings | operational | AMBER | AWAITING REVIEW: 0 of 0 threads unresolved; no approving review (NONE). | humanaios-ui/findlocaltattooartists | pull/29 | `77cd5641cb15` | 2026-12-06T21:55:05.580Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr28-body PR #28 description vs head CI | findings | operational | GRAY | HOLD: Conflicting evidence preserved; not resolved. | humanaios-ui/findlocaltattooartists | PR #28 description | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | self-report | none | — | Self-reported by a PR author. | HOLD |
| counts Test counts by revision | findings | native | BLUE | RECONCILED: Test counts differ by revision: 41 (older doc), 48 (main), 105 (PR #28 body, local). Each is shown with its own revision. | humanaios-ui/findlocaltattooartists | docs/cloudflare-consolidation-e0.md; PR #28 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | reconciliation | none | — | Reconciled by revision. | RECOMPUTE |
| supply-phx Phoenix published listings | outcomes | operational | GRAY | UNKNOWN: published Phoenix listings: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | issue #1 M10 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| supply-fwb Fort Walton Beach listings | outcomes | operational | GRAY | UNKNOWN: published Fort Walton Beach listings: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | issue #1 M10 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| artists Real artists onboarded | outcomes | operational | GRAY | UNKNOWN: real artists onboarded: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | none found | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| bookings Real booking requests | outcomes | operational | GRAY | UNKNOWN: real non-team booking requests: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | issue #1 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| benefit Actual human benefit | outcomes | operational | GRAY | UNKNOWN: actual human benefit: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | none found | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| net Net resource benefit | outcomes | operational | GRAY | UNKNOWN: net resource benefit: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | none found | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| gates-passed Release gates passed of 59 | outcomes | operational | GRAY | UNKNOWN: release gates passed of 59: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | release-desk/checklist.snapshot.json | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| s-coming Public Coming Soon | outcomes | operational | GRAY | HOLD: Conflicting evidence preserved; not resolved. | humanaios-ui/findlocaltattooartists | docs/rollback-coming-soon-e0.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | operator-statement-in-doc | none | az-coming | Statement in a repository document; not independently verified. | HOLD |
| s-lab Private research laboratory | outcomes | operational | AMBER | CONDITIONAL: Private review Worker exists with Access deny-by-default; Access logs reportedly confirm OTP login; denial root cause not established. No acceptance recorded. | humanaios-ui/findlocaltattooartists | review/README.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | operator-statement-in-doc | none | az-lab | Statement in a repository document; not independently verified. | RECOMPUTE |
| s-beta Protected marketplace beta | outcomes | operational | GRAY | NOT EVIDENCED: Protected marketplace beta is not evidenced: PR #28 is open, not merged or deployed, nobody invited. | humanaios-ui/findlocaltattooartists | PR #28 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | absence-of-evidence | none | az-beta | No evidence found; this is UNKNOWN, not a negative result. | RECOMPUTE |
| s-prod Production release | outcomes | operational | GRAY | NOT RELEASED: Issue #9 states: deployed, not production ready. No production release decision found. | humanaios-ui/findlocaltattooartists | issue #9 | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | absence-of-evidence | none | az-prod | No evidence found; this is UNKNOWN, not a negative result. | RECOMPUTE |
| indep Independent verification | outcomes | operational | GRAY | NOT EVIDENCED: Independent release review (R16) not evidenced. | humanaios-ui/findlocaltattooartists | docs/production-readiness.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | absence-of-evidence | none | — | No evidence found; this is UNKNOWN, not a negative result. | RECOMPUTE |
| human Human acceptance | outcomes | operational | GRAY | NOT EVIDENCED: Owner release decision not evidenced; documents say the owner decides. | humanaios-ui/findlocaltattooartists | docs/production-readiness.md | `2ce5e340bb8a` | 2026-12-06T21:55:05.580Z | absence-of-evidence | none | — | No evidence found; this is UNKNOWN, not a negative result. | RECOMPUTE |

### Contradictory evidence (preserved, unresolved)

- **Booking notice evidence (#11)**: issue #11 (open) says "booking notices overstate email delivery" | PR #12 (merged 2026-12-01) says "bounds booking notification claims to available evidence"
- **PR #28 description vs head CI**: PR #28 description (earlier head e7b78f1) says "build and invited-journey FAILED" | PR #28 observed head eea3a45 says "all listed checks SUCCESS"
- **Public Coming Soon**: docs/rollback-coming-soon-e0.md says "apex serves Coming Soon (observed 2026-12-04)" | probe from this environment 2026-12-06 says "DNS resolution failed; no HTTP response"

## C. Development and research progression

| Stage | OK | ! | X | ? | i |
|---|---|---|---|---|---|
| intention | 0 | 0 | 0 | 0 | 1 |
| requirements | 0 | 0 | 0 | 1 | 2 |
| resources | 2 | 3 | 0 | 2 | 2 |
| tasks | 1 | 0 | 0 | 3 | 2 |
| implementation | 1 | 2 | 0 | 2 | 0 |
| tests | 4 | 1 | 4 | 0 | 0 |
| findings | 0 | 5 | 0 | 1 | 1 |
| outcomes | 0 | 1 | 0 | 12 | 0 |

## D. Architecture and dependency map

Observed edges name repository evidence that exists at the observed revision; proposed edges are not implemented.

| From | To | Relation | Evidence |
|---|---|---|---|
| guest | landing | observed | launch/worker.mjs |
| guest | app | proposed | none (proposed) |
| artist | app | proposed | none (proposed) |
| app | supa | observed | src/lib/supabase-repository.ts |
| app | mail | observed | src/lib/email/provider.ts |
| ci | app | observed | .github/workflows/ci.yml |
| review | desk | observed | release-desk/guide-agent.mjs |
| ibi | app | proposed | none (proposed) |
| stage | supa | proposed | none (proposed) |

## E. Repo and CI status

Default branch `main` at `2ce5e340bb8a99a3bd27f4c50bab4d0c60e47e99`. A CI claim is valid only when the run head SHA equals the observed SHA.

| Workflow run | Conclusion | Head matches observed |
|---|---|---|
| pages build and deployment | failure | yes |
| CI | success | yes |
| Public landing checks | success | yes |
| CodeQL | success | yes |
| FLTA bounded pilot checks | success | yes |

| PR | Head | Draft | CI at head | Review threads |
|---|---|---|---|---|
| #18 FLTA-MARKETING-STACK-E0 — draft marketing stack, ten concepts and foundation review | `30d8df7` | false | CHECK FAILED | 1 UNRESOLVED |
| #21 Synchronize private review Access issuer | `fb15797` | false | CI PASS AT HEAD | 1 UNRESOLVED |
| #25 Z1 Tattoo Heritage Band E1: styles, artist lineage and DRIP research | `678da0d` | false | CI PASS AT HEAD | 13 UNRESOLVED |
| #28 Private beta: invite-only artist signup, Champion operations guide, requirements matrix | `eea3a45` | false | CI PASS AT HEAD | 1 UNRESOLVED |
| #29 [FLTA] Staging preflight E0 — isolated restore rehearsal and closed beta candidate | `77cd564` | true | CHECK FAILED | AWAITING REVIEW |

## F. Measured progress and experiments

Local runs at the observed revision: vitest 48 passed, 1 skipped (needs a database); `node --test` 97/97. Hosted CI is a separate claim. Counts differ from other documents because they describe other revisions. Human usefulness of this dashboard is UNKNOWN.

## G. Existing resources versus missing requirements

- GREEN IMPLEMENTED — Marketplace app in tree (native)
- GREEN IMPLEMENTED — Coming Soon handler code (native)
- AMBER CONDITIONAL — Private review Worker (synthetic)
- BLUE SYNTHETIC — Release desk fixture (synthetic)
- AMBER UNMOUNTED — IBI field desk (unmounted) (synthetic)
- BLUE SYNTHETIC — Resource Miner projection (synthetic)
- GRAY NOT FOUND — Router/Graph/TMS/Reflex/SCVC/ACAT (not-found)
- GRAY UNKNOWN — Isolated staging project (proposed)
- AMBER CONDITIONAL — Rollback and restore rehearsal (synthetic)

## H. Open findings and corrective priorities

1. GRAY HOLD — Booking notice evidence (#11): Conflicting evidence preserved; not resolved.
2. RED FAILED — Legacy Pages deployment run: pages build and deployment: failure observed at the exact head.
3. RED UNPROTECTED — Default branch protection: GitHub API reports the default branch unprotected.
4. RED CHECK FAILED — PR #18 CI at its head: Head 30d8df7: vhs-browser=FAILURE.
5. RED CHECK FAILED — PR #29 CI at its head: Head 77cd564: rls=FAILURE.
6. GRAY HOLD — PR #28 description vs head CI: Conflicting evidence preserved; not resolved.
7. GRAY HOLD — Public Coming Soon: Conflicting evidence preserved; not resolved.

## I. Human-required versus agent-actionable

| Actor | Action | Related claim status |
|---|---|---|
| agent | Establish cause of the failed rls check on PR #29 at its head | RED CHECK FAILED |
| agent | Address the unresolved review thread on PR #28 | AMBER 1 UNRESOLVED |
| human | Independent review of the protected-beta candidate (PR #28) | GRAY NOT EVIDENCED |
| human | Identify or authorize an isolated staging project | GRAY UNKNOWN |
| agent | Replay R07-R11 on isolated staging at an exact SHA | AMBER CONDITIONAL |
| human | Configure default-branch protection and required checks | RED UNPROTECTED |
| human | Triage the unresolved review threads on PR #25 | AMBER 13 UNRESOLVED |
| agent | Verify the #11 correction on staging, then update the issue | GRAY HOLD |
| human | Decide whether to disable the legacy Pages deployment | RED FAILED |
| human | Owner release decision after independent evidence | GRAY NOT EVIDENCED |

## J. Critical path to the next verified outcome

Next verified outcome: R07-R11 replay recorded on isolated staging at an exact SHA with independent review.

1. [agent] Establish cause of the failed rls check on PR #29 at its head — RED CHECK FAILED
2. [agent] Address the unresolved review thread on PR #28 — AMBER 1 UNRESOLVED
3. [human] Independent review of the protected-beta candidate (PR #28) — GRAY NOT EVIDENCED
4. [human] Identify or authorize an isolated staging project — GRAY UNKNOWN
5. [agent] Replay R07-R11 on isolated staging at an exact SHA — AMBER CONDITIONAL

## K. Evidence limitations and overall disposition

**NOT RELEASE-READY: 4 observed red claims; Coming Soon only**

- Repository documents are statements, not independent verification.
- The live public site was not re-probed successfully (DNS failed from this environment).
- No match for Signal Router, Session Graph, Truth Maintenance, On-Track Reflex, SCVC or ACAT in this repository; their integration is not assumed. INTENT-OS and Witness are referenced in docs; Resource Miner is a synthetic projection; Resource Brokerage is absent.
- Operations #1523 body was not read; its gate pass status is UNKNOWN.

## L. Primary recommendation

Next verified outcome: Replay R07-R11 on isolated staging at an exact SHA. Smallest next step: Establish cause of the failed rls check on PR #29 at its head (agent).

## Loop

Observe → identify gap → match resource (proposed) → perform work → verify outcome → update evidence → reconsider next action. Observe, gap rules, verify, update and reconsider are implemented by this observatory; resource matching is a proposed integration.

## Hook table (stale-claim events)

No monitoring is activated. Fingerprints, not events, decide reuse.

| Event | Existing mechanism | Source kinds | Claims affected now |
|---|---|---|---|
| New commit on default branch | push (main) | repo, ci, docs, tests | intent, mvp, gates, tiers, app-tree, ci-head, coming-soon-code, review-worker, release-desk, resource-miner, no-integration, mvp-features, cities, notices, drip, coop-research, local-tests, pages-fail, protection, counts, s-coming, s-lab, s-beta, s-prod, indep, human |
| Changed PR head | pull_request (synchronize) | prs | prs, pr-ci:18, pr-ci:21, pr-ci:25, pr-ci:28, pr-ci:29, pr-thr:18, pr-thr:21, pr-thr:25, pr-thr:28, pr-thr:29, pr28-body |
| CI completion or failure | workflow_run (completed) | ci, prs | ci-head, coming-soon-code, prs, mvp-features, pages-fail, pr-ci:18, pr-ci:21, pr-ci:25, pr-ci:28, pr-ci:29, pr-thr:18, pr-thr:21, pr-thr:25, pr-thr:28, pr-thr:29, pr28-body |
| Review finding | pull_request_review, pull_request_review_comment | prs | prs, pr-ci:18, pr-ci:21, pr-ci:25, pr-ci:28, pr-ci:29, pr-thr:18, pr-thr:21, pr-thr:25, pr-thr:28, pr-thr:29, pr28-body |
| Resolved issue | issues | issues | issues |
| Changed authorization | none native; push touching attestations | authorizations | az-coming, az-lab, az-beta, az-prod, s-coming, s-lab, s-beta, s-prod |
| Resource availability change | none native; push touching attestations | resources | staging, restoration |
| Experiment result | none native; push touching attestations | experiments | ibi-desk |
| Human outcome observation | none native; push touching attestations | outcomes | supply-phx, supply-fwb, artists, bookings, benefit, net, gates-passed |

## Recompute / validated reuse / HOLD (by evidence stage)

| Stage | Disposition |
|---|---|
| intention | RECOMPUTE |
| requirements | RECOMPUTE |
| resources | RECOMPUTE |
| tasks | RECOMPUTE |
| implementation | HOLD |
| tests | RECOMPUTE |
| findings | HOLD |
| outcomes | HOLD |

Claim-level dispositions are in the evidence map and manifest. Stale labels are preserved, never cleared by reuse.

## Update mechanism (proposal; disabled)

No new event system, database or monitoring service is introduced: GitHub Actions already delivers push, pull_request, workflow_run, issues and review events, and the release-desk HOLD / authority_effect NONE pattern already exists. Signal Router, Session Graph, Truth Maintenance and On-Track Reflex are absent from this repository, so nothing was reused from them.

- Workflow: `.github/workflows/observatory-refresh.yml`. INACTIVE: every job needs the repository variable `OBSERVATORY_ENABLED` to equal `true` (unset by default); `schedule` is commented out and marked as requiring explicit authorization; `workflow_dispatch` is dry-run only; permissions are read-only; there is no commit-back or publish step.
- Pipeline: identify changed source (event) → affected claims and dependencies → RECOMPUTE / VALIDATED REUSE / HOLD per claim by fingerprint → validate → regenerate SVG, report and manifest → publish only the public-safe snapshot after human review.
- Guards: paths-ignore of `docs/observatory/**`, bot-actor and `[skip observatory]` ignore, concurrency group with cancel-in-progress, idempotency key (observed SHA + input hash), content hash that excludes timestamps, CI claims valid only when the run head SHA equals the observed SHA.
- Failure: a failed refresh leaves the last valid snapshot untouched; `observatory-status.json` / `observatory-status.svg` are written by a separate generator-independent job and show STALE, the last valid source SHA and time, and the failure class.
- Stable image path for README display: `docs/observatory/flta-observatory.svg` (status badge: `docs/observatory/observatory-status.svg`). Proposed README snippet (NOT applied; public/private boundary review required first): `![Product Observatory](docs/observatory/flta-observatory.svg)`.
- Measurements (generation time, full versus selective cost, fixture accuracy, review burden) are in `observatory/README.md` and `run_metrics` in the manifest. Human usefulness: UNKNOWN. Review-thread resolution has no Actions event; only scheduled reconciliation (not enabled) would observe it.
