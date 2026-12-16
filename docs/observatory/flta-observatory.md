# Find Local Tattoo Artists — Product Observatory (systems analysis)

> Authority effect: NONE. This report is a projection of evidence, not approval, release acceptance or deployment authority.

![Observatory dashboard](flta-observatory.svg)

## A. Identity and observation

| Field | Value |
|---|---|
| Repository | humanaios-ui/findlocaltattooartists |
| Observed source revision | `2ce5e340bb8a99a3bd27f4c50bab4d0c60e47e99` |
| Observation timestamp | 2026-12-06T22:49:16.807Z |
| Generation timestamp | 2026-12-06T22:49:23.000Z |
| Collector revision (trusted code that ran) | `2fb8da13639c5db36e0aae238d74eae8eab7383e` |
| Generator revision | `2fb8da13639c5db36e0aae238d74eae8eab7383e` |
| Current repository head at generation | `2ce5e340bb8a99a3bd27f4c50bab4d0c60e47e99` |
| Generated output revision | the commit containing this file (not self-embedded; see the PR) |
| Coverage / valid until | COMPLETE / 2026-12-07T22:49:16.807Z (TTL 24 h) |
| Freshness | **FRESH** — Observed head equals current default-branch head 2ce5e34; collection complete; within 24 h TTL. |
| Generator | observatory-e0/2 |

Release surfaces (public Coming Soon, private research laboratory, protected marketplace beta and production release are different things):

| Surface | Status | Evidence state |
|---|---|---|
| Public Coming Soon | GRAY | HOLD: Conflicting evidence preserved; not resolved. |
| Private research lab | AMBER | CONDITIONAL: Private review Worker exists with Access deny-by-default; Access logs reportedly confirm OTP login; denial root cause not established. No acceptance recorded. |
| Protected marketplace beta | GRAY | NOT EVIDENCED: Protected marketplace beta is not evidenced: PR #28 is open, not merged or deployed, nobody invited. |
| Production release | GRAY | NOT RELEASED: Issue #9 states: deployed, not production ready. No production release decision found. |

## B. Executive summary

- Disposition: **NOT RELEASE-READY: 4 observed red claims; Coming Soon only**
- Claims: 11 GREEN, 15 AMBER, 4 RED, 19 GRAY (UNKNOWN, STALE or HOLD), 9 BLUE.
- Hosted CI at the exact observed head: HOSTED CI PASS.
- Unresolved review threads across 6 open PRs: 16.
- Release gates passed of 59: UNKNOWN.
- Real artists onboarded, real bookings, human benefit, net resource benefit: UNKNOWN.
- Contradictory evidence sets preserved: 4.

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
| intent Owned two-city marketplace intent | intention | native | BLUE | DECLARED: Owned two-city marketplace (Phoenix, Fort Walton Beach): artists list, guests request, artist confirms; no payment. | humanaios-ui/findlocaltattooartists | README.md; issue #1 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | declared-intent | none | — | Declaration only. | RECOMPUTE |
| mvp Issue #1 launch-day definition | requirements | native | BLUE | PROPOSED: Issue #1 launch-day definition: M0-M9 in production, M10 supply (25 Phoenix, 10 Fort Walton Beach listings) and real booking requests per city. | humanaios-ui/findlocaltattooartists | issue #1 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | requirement | none | — | Requirement text only; no satisfaction evidence. | RECOMPUTE |
| gates 59 release gates in snapshot | requirements | native | AMBER | 0 OF 59 CHECKED: Operations #1523 lists 59 release gates (R0-R6); 0 are checked and 59 unchecked at the 2026-12-06 read. Unchecked is not failed: the checklist does not record per-gate verification. | humanaios-ui/findlocaltattooartists | humanaios-ui/operations#1523 body; release-desk/checklist.snapshot.json | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | requirement-snapshot | none | — | Snapshot of text; pass status unknown. | RECOMPUTE |
| tiers Release tiers A, B, C | requirements | native | BLUE | PROPOSED: R0.05 defines three tiers: A static Coming Soon, B private invite-only lab, C limited two-city marketplace. | humanaios-ui/findlocaltattooartists | release-desk/checklist.snapshot.json#R0.05 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | requirement | none | — | Requirement text only; no satisfaction evidence. | RECOMPUTE |
| app-tree Marketplace app in tree | resources | native | GREEN | IMPLEMENTED: Astro 7 app, Supabase RLS migrations, email provider interface, moderation and booking routes exist in the tree. Existence in the tree is not acceptance. | humanaios-ui/findlocaltattooartists | src/; supabase/migrations/; README.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | repo-observed | tree-inspection | — | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| coming-soon-code Coming Soon handler code | resources | native | GREEN | IMPLEMENTED: Dependency-free static handler serves exactly three paths; local launch tests exist. | humanaios-ui/findlocaltattooartists | launch/worker.mjs; launch/README.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | repo-observed | local-run | ci-head | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| review-worker Private review Worker | resources | synthetic | AMBER | CONDITIONAL: Synthetic-only private review Worker. Operator deployed it by dashboard; actual tester login and DRIP inference are recorded as pending. | humanaios-ui/findlocaltattooartists | review/README.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | operator-statement-in-doc | none | — | Statement in a repository document; not independently verified. | RECOMPUTE |
| release-desk Release desk fixture | resources | synthetic | BLUE | SYNTHETIC: Release desk and shared guide adapter are synthetic fixtures. No route, no database, no production access. | humanaios-ui/findlocaltattooartists | release-desk/README.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | synthetic-demonstration | local-run | — | Synthetic fixture; no real data or users. | RECOMPUTE |
| ibi-desk IBI field desk (unmounted) | resources | synthetic | AMBER | UNMOUNTED: IBI private field desk candidate is unmounted by design; 11/11 tests ran on a SQLite harness, not Supabase RLS; staging checklist all pending. | humanaios-ui/findlocaltattooartists | research/ibi/README.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | operator-statement-in-doc | local-run | — | Statement in a repository document; not independently verified. | RECOMPUTE |
| resource-miner Resource Miner projection | resources | synthetic | BLUE | SYNTHETIC / CROSS-REPO: Local: a synthetic public-source projection (research/ibi/resource-market.mjs) only. Cross-repo: Resource Miner and a Broker exist in humanaios-ui/operations, and a synthetic FLTA IBI brokerage adapter replays there; it is documented as not a live adapter. Not integrated here; adapter tests were not run here (UNKNOWN). | humanaios-ui/findlocaltattooartists | research/ibi/resource-market.mjs; humanaios-ui/operations@cb46954 resource-miner/ | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | synthetic-demonstration | local-run | — | Synthetic fixture; no real data or users. | RECOMPUTE |
| no-integration Router/Graph/TMS/Reflex/SCVC/ACAT | resources | not-found | BLUE | LOCAL ABSENT: No Signal Router, Session Graph, Truth Maintenance, On-Track Reflex, SCVC or ACAT code exists in THIS repository (git grep at the observed revision). Several exist in humanaios-ui/operations at cb46954 (see mechanism table) and none is integrated here. Signal Router has no implementation file even there. | humanaios-ui/findlocaltattooartists | git grep at observed revision; humanaios-ui/operations@cb46954c7b43 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | absence-of-match | tree-inspection | — | Absence of a match is not proof of absence elsewhere. | RECOMPUTE |
| staging Isolated staging environment | resources | proposed | AMBER | NOT ESTABLISHED: Champion authorized PREPARATION of isolated staging (2026-12-06, role: Principal Project Champion). Assessment: reuse of the existing project is a CONDITIONAL REUSE CANDIDATE with release HOLD; it is not empty, public read access on a table means outer access control is not a data firewall, and a separate isolated staging environment is not established. Draft PR #29 is a preflight. | humanaios-ui/findlocaltattooartists | humanaios-ui/operations#1523 comments 2026-12-06T17:53Z and T18:11Z; release-desk/README.md; PR #29 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| restoration Rollback and restore rehearsal | resources | synthetic | GRAY | HOLD: Conflicting evidence preserved; not resolved. | humanaios-ui/findlocaltattooartists | docs/rollback-coming-soon-e0.md; launch/rollback.test.mjs; PR #29; humanaios-ui/operations#1523 comment 2026-12-06T18:52Z | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | repo-observed | local-run | — | Observed in the tree at the revision; behavior not independently verified. | HOLD |
| prs Open pull requests | tasks | operational | BLUE | 6 OPEN: 6 open pull requests: #18, #21, #25, #28, #29, #30. | humanaios-ui/findlocaltattooartists | pulls?state=open | `2ce5e340bb8a` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| issues Open issues | tasks | operational | BLUE | 3 OPEN: 3 open issues: #1, #9, #11. | humanaios-ui/findlocaltattooartists | issues?state=open | `2ce5e340bb8a` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| az-coming Authorization: Coming Soon | tasks | operational | GREEN | GRANTED: public Coming Soon route: granted (docs/rollback-coming-soon-e0.md (operator route change 2026-12-04)). Authority is scoped to this record only. | humanaios-ui/findlocaltattooartists | docs/rollback-coming-soon-e0.md (operator route change 2026-12-04) | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| az-lab Authorization: private lab | tasks | operational | GRAY | UNKNOWN: private research laboratory access: authorization state UNKNOWN. | humanaios-ui/findlocaltattooartists | review/README.md says no route activation is authorized by the document | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| az-beta Authorization: beta invitations | tasks | operational | GRAY | NOT GRANTED: protected marketplace beta invitations: no authorization evidenced. | humanaios-ui/findlocaltattooartists | PR #28: nobody invited | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| az-prod Authorization: production | tasks | operational | GRAY | NOT GRANTED: production marketplace release: no authorization evidenced. | humanaios-ui/findlocaltattooartists | issue #9; docs/production-readiness.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| az-staging Authorization: staging preparation | tasks | operational | GREEN | GRANTED: preparation of isolated staging: granted (humanaios-ui/operations#1523 champion comment 2026-12-06T17:53Z (preparation only; no real artists, no external invites, no production cutover, no paid resources)). Authority is scoped to this record only. | humanaios-ui/findlocaltattooartists | humanaios-ui/operations#1523 champion comment 2026-12-06T17:53Z (preparation only; no real artists, no external invites, no production cutover, no paid resources) | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| az-h7 Authorization: H7 replay | tasks | operational | AMBER | CONDITIONAL: bounded H7 account-lifecycle replay (synthetic data, approved internal test identities): conditional (humanaios-ui/operations#1523 champion comment 2026-12-06T17:53Z). Only after isolation is independently verified and exact-head checks and security reviews pass; isolation is not yet verified. | humanaios-ui/findlocaltattooartists | humanaios-ui/operations#1523 champion comment 2026-12-06T17:53Z | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| az-retention Authorization: retention | tasks | operational | GREEN | GRANTED: test-data retention direction (synthetic accounts until test end; invites expire in 7 days; raw test records 30 days; redacted findings in GitHub): granted (humanaios-ui/operations#1523 decision comment 2026-12-06T17:59Z; direction only, enforcement and provider backup retention unverified; real-participant policy and legal review still needed). Authority is scoped to this record only. | humanaios-ui/findlocaltattooartists | humanaios-ui/operations#1523 decision comment 2026-12-06T17:59Z; direction only, enforcement and provider backup retention unverified; real-participant policy and legal review still needed | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | authorization-record | none | — | Scoped record; does not extend to other actions. | RECOMPUTE |
| mvp-features M0-M9 features (README claim) | implementation | native | AMBER | CONDITIONAL: README lists search, two city pages, listing, portfolio, booking request, moderation as working. Isolated end-to-end replay (R07-R11) is NOT RUN. | humanaios-ui/findlocaltattooartists | README.md; docs/production-readiness.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | repo-observed | none | app-tree, ci-head | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| cities Two-city scope in code | implementation | native | GREEN | IMPLEMENTED: City scope is limited to Phoenix, AZ and Fort Walton Beach, FL in code. | humanaios-ui/findlocaltattooartists | src/lib/cities.ts | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | repo-observed | local-run | — | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| notices Booking notice evidence (#11) | implementation | native | GRAY | HOLD: Conflicting evidence preserved; not resolved. | humanaios-ui/findlocaltattooartists | issue #11; PR #12; tests/booking-notice-evidence.test.ts | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | repo-observed | none | — | Observed in the tree at the revision; behavior not independently verified. | HOLD |
| drip DRIP E0 guidance | implementation | native | AMBER | CONDITIONAL: DRIP E0 profile preview merged (PR #15); local browser acceptance runs in CI; human acceptance and real artist use are UNKNOWN. | humanaios-ui/findlocaltattooartists | docs/flta-drip-e0.md; PR #15 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | repo-observed | hosted-ci | — | Observed in the tree at the revision; behavior not independently verified. | RECOMPUTE |
| coop-research Cooperative research | implementation | not-found | GRAY | NOT FOUND: No cooperative-research artifact found on main beyond the IBI field desk. PR #26 merged into the PR #25 branch, not main. | humanaios-ui/findlocaltattooartists | git ls-files; PR #25; PR #26 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | absence-of-match | tree-search | — | Absence of a match is not proof of absence elsewhere. | RECOMPUTE |
| ci-head Hosted CI at exact observed head | tests | operational | GREEN | HOSTED CI PASS: 4/4 named workflows succeeded on the exact head. Passing CI is not release acceptance. | humanaios-ui/findlocaltattooartists | actions/runs?head_sha=&lt;observed head&gt; | `2ce5e340bb8a` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| local-tests Local tests (48 + 97) | tests | native | AMBER | LOCAL ONLY: At the observed revision: vitest 48 passed, 1 skipped (database integration); node --test 97/97. Counts differ from other documents because those describe other revisions. | humanaios-ui/findlocaltattooartists | npm test; node --test release-desk review research/ibi launch | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | local-run | local-run | — | Run once locally by the author; not hosted CI. | RECOMPUTE |
| pages-fail Legacy Pages deployment run | tests | operational | RED | FAILED: pages build and deployment: failure observed at the exact head. | humanaios-ui/findlocaltattooartists | actions/runs: pages build and deployment | `2ce5e340bb8a` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| protection Default branch protection | tests | operational | RED | UNPROTECTED: GitHub API reports the default branch unprotected. | humanaios-ui/findlocaltattooartists | branches/&lt;default&gt;#protected | `2ce5e340bb8a` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:18 PR #18 CI at its head | tests | operational | RED | CHECK FAILED: Head 30d8df7: vhs-browser=failure. Combined status: pending. | humanaios-ui/findlocaltattooartists | pull/18 | `30d8df7b75dc` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:21 PR #21 CI at its head | tests | operational | GREEN | CI PASS AT HEAD: Head fb15797: 9 check runs (own head_sha verified) succeeded or neutral. Not review acceptance. | humanaios-ui/findlocaltattooartists | pull/21 | `fb15797559d1` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:25 PR #25 CI at its head | tests | operational | GREEN | CI PASS AT HEAD: Head 678da0d: 17 check runs (own head_sha verified) succeeded or neutral. Not review acceptance. | humanaios-ui/findlocaltattooartists | pull/25 | `678da0da03cd` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:28 PR #28 CI at its head | tests | operational | GREEN | CI PASS AT HEAD: Head eea3a45: 10 check runs (own head_sha verified) succeeded or neutral. Not review acceptance. | humanaios-ui/findlocaltattooartists | pull/28 | `eea3a4514671` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:29 PR #29 CI at its head | tests | operational | RED | CHECK FAILED: Head 77cd564: rls=failure. Combined status: pending. | humanaios-ui/findlocaltattooartists | pull/29 | `77cd5641cb15` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-ci:30 PR #30 CI at its head | tests | operational | GREEN | CI PASS AT HEAD: Head 8e9acda: 1 check runs (own head_sha verified) succeeded or neutral. Not review acceptance. | humanaios-ui/findlocaltattooartists | pull/30 | `8e9acda19440` | 2026-12-06T22:49:16.807Z | github-api | hosted-ci | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:18 PR #18 review threads | findings | operational | AMBER | 1 UNRESOLVED: 1 unresolved (1 of them outdated) of 12 review threads; 11 outdated in total; inspected 12; decision CHANGES_REQUESTED. | humanaios-ui/findlocaltattooartists | pull/18 | `30d8df7b75dc` | 2026-12-06T22:49:16.807Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:21 PR #21 review threads | findings | operational | AMBER | 1 UNRESOLVED: 1 unresolved (0 of them outdated) of 1 review threads; 0 outdated in total; inspected 1; decision NONE. | humanaios-ui/findlocaltattooartists | pull/21 | `fb15797559d1` | 2026-12-06T22:49:16.807Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:25 PR #25 review threads | findings | operational | AMBER | 13 UNRESOLVED: 13 unresolved (0 of them outdated) of 13 review threads; 0 outdated in total; inspected 13; decision CHANGES_REQUESTED. | humanaios-ui/findlocaltattooartists | pull/25 | `678da0da03cd` | 2026-12-06T22:49:16.807Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:28 PR #28 review threads | findings | operational | AMBER | 1 UNRESOLVED: 1 unresolved (1 of them outdated) of 6 review threads; 4 outdated in total; inspected 6; decision CHANGES_REQUESTED. | humanaios-ui/findlocaltattooartists | pull/28 | `eea3a4514671` | 2026-12-06T22:49:16.807Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:29 PR #29 review threads | findings | operational | AMBER | AWAITING REVIEW: 0 of 0 threads unresolved; no approving review (NONE). | humanaios-ui/findlocaltattooartists | pull/29 | `77cd5641cb15` | 2026-12-06T22:49:16.807Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr-thr:30 PR #30 review threads | findings | operational | AMBER | AWAITING REVIEW: 0 of 0 threads unresolved; no approving review (NONE). | humanaios-ui/findlocaltattooartists | pull/30 | `8e9acda19440` | 2026-12-06T22:49:16.807Z | github-api | none | — | Point-in-time API read; may change at any moment. | RECOMPUTE |
| pr28-body PR #28 description vs head CI | findings | operational | GRAY | HOLD: Conflicting evidence preserved; not resolved. | humanaios-ui/findlocaltattooartists | PR #28 description | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | self-report | none | — | Self-reported by a PR author. | HOLD |
| counts Test counts by revision | findings | native | BLUE | RECONCILED: Test counts differ by revision: 41 (older doc), 48 (main), 105 (PR #28 body, local). Each is shown with its own revision. | humanaios-ui/findlocaltattooartists | docs/cloudflare-consolidation-e0.md; PR #28 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | reconciliation | none | — | Reconciled by revision. | RECOMPUTE |
| supply-phx Phoenix published listings | outcomes | operational | GRAY | UNKNOWN: published Phoenix listings: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | issue #1 M10 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| supply-fwb Fort Walton Beach listings | outcomes | operational | GRAY | UNKNOWN: published Fort Walton Beach listings: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | issue #1 M10 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| artists Real artists onboarded | outcomes | operational | GRAY | UNKNOWN: real artists onboarded: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | none found | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| bookings Real booking requests | outcomes | operational | GRAY | UNKNOWN: real non-team booking requests: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | issue #1 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| benefit Actual human benefit | outcomes | operational | GRAY | UNKNOWN: actual human benefit: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | none found | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| net Net resource benefit | outcomes | operational | GRAY | UNKNOWN: net resource benefit: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | none found | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| gates-passed Release gates passed of 59 | outcomes | operational | GRAY | UNKNOWN: release gates passed of 59: no measurement exists; UNKNOWN, not zero. | humanaios-ui/findlocaltattooartists | release-desk/checklist.snapshot.json | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | measurement | none | — | No measurement exists unless a value is shown. | RECOMPUTE |
| s-coming Public Coming Soon | outcomes | operational | GRAY | HOLD: Conflicting evidence preserved; not resolved. | humanaios-ui/findlocaltattooartists | docs/rollback-coming-soon-e0.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | operator-statement-in-doc | none | az-coming | Statement in a repository document; not independently verified. | HOLD |
| s-lab Private research laboratory | outcomes | operational | AMBER | CONDITIONAL: Private review Worker exists with Access deny-by-default; Access logs reportedly confirm OTP login; denial root cause not established. No acceptance recorded. | humanaios-ui/findlocaltattooartists | review/README.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | operator-statement-in-doc | none | az-lab | Statement in a repository document; not independently verified. | RECOMPUTE |
| s-beta Protected marketplace beta | outcomes | operational | GRAY | NOT EVIDENCED: Protected marketplace beta is not evidenced: PR #28 is open, not merged or deployed, nobody invited. | humanaios-ui/findlocaltattooartists | PR #28 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | absence-of-evidence | none | az-beta | No evidence found; this is UNKNOWN, not a negative result. | RECOMPUTE |
| s-prod Production release | outcomes | operational | GRAY | NOT RELEASED: Issue #9 states: deployed, not production ready. No production release decision found. | humanaios-ui/findlocaltattooartists | issue #9 | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | absence-of-evidence | none | az-prod | No evidence found; this is UNKNOWN, not a negative result. | RECOMPUTE |
| indep Independent verification | outcomes | operational | GRAY | NOT EVIDENCED: Independent release review (R16) not evidenced. | humanaios-ui/findlocaltattooartists | docs/production-readiness.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | absence-of-evidence | none | — | No evidence found; this is UNKNOWN, not a negative result. | RECOMPUTE |
| human Human acceptance | outcomes | operational | GRAY | NOT EVIDENCED: Owner release decision not evidenced; documents say the owner decides. | humanaios-ui/findlocaltattooartists | docs/production-readiness.md | `2ce5e340bb8a` | 2026-12-06T22:37:18Z | absence-of-evidence | none | — | No evidence found; this is UNKNOWN, not a negative result. | RECOMPUTE |

### Contradictory evidence (preserved, unresolved)

- **Rollback and restore rehearsal**: operations #1523 comment (2026-12-06T18:52Z) says "synthetic rehearsal job reported SUCCESS" | PR #29 check run rls at head 77cd564 says "failure"
- **Booking notice evidence (#11)**: issue #11 (open) says "booking notices overstate email delivery" | PR #12 (merged 2026-12-01) says "bounds booking notification claims to available evidence"
- **PR #28 description vs head CI**: PR #28 description (earlier head e7b78f1) says "build and invited-journey FAILED" | PR #28 observed head eea3a45 says "all listed checks SUCCESS"
- **Public Coming Soon**: docs/rollback-coming-soon-e0.md says "apex serves Coming Soon (observed 2026-12-04)" | probe from this environment 2026-12-06 says "no network path to public hosts; no HTTP response" | GitHub repository homepage field says "names a different hosting origin than the docs" | GitHub Pages API says "errored build, no custom domain"

## C. Development and research progression

| Stage | OK | ! | X | ? | i |
|---|---|---|---|---|---|
| intention | 0 | 0 | 0 | 0 | 1 |
| requirements | 0 | 1 | 0 | 0 | 2 |
| resources | 2 | 3 | 0 | 1 | 3 |
| tasks | 3 | 1 | 0 | 3 | 2 |
| implementation | 1 | 2 | 0 | 2 | 0 |
| tests | 5 | 1 | 4 | 0 | 0 |
| findings | 0 | 6 | 0 | 1 | 1 |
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
| #30 Product Observatory E0: evidence dashboard + disabled refresh workflow | `8e9acda` | true | CI PASS AT HEAD | AWAITING REVIEW |

## F. Measured progress and experiments

Local runs at the observed revision: vitest 48 passed, 1 skipped (needs a database); `node --test` 97/97. Hosted CI is a separate claim. Counts differ from other documents because they describe other revisions. Human usefulness of this dashboard is UNKNOWN.

## G. Existing resources versus missing requirements

- GREEN IMPLEMENTED — Marketplace app in tree (native)
- GREEN IMPLEMENTED — Coming Soon handler code (native)
- AMBER CONDITIONAL — Private review Worker (synthetic)
- BLUE SYNTHETIC — Release desk fixture (synthetic)
- AMBER UNMOUNTED — IBI field desk (unmounted) (synthetic)
- BLUE SYNTHETIC / CROSS-REPO — Resource Miner projection (synthetic)
- BLUE LOCAL ABSENT — Router/Graph/TMS/Reflex/SCVC/ACAT (not-found)
- AMBER NOT ESTABLISHED — Isolated staging environment (proposed)
- GRAY HOLD — Rollback and restore rehearsal (synthetic)

## H. Open findings and corrective priorities

1. GRAY HOLD — Rollback and restore rehearsal: Conflicting evidence preserved; not resolved.
2. GRAY HOLD — Booking notice evidence (#11): Conflicting evidence preserved; not resolved.
3. RED FAILED — Legacy Pages deployment run: pages build and deployment: failure observed at the exact head.
4. RED UNPROTECTED — Default branch protection: GitHub API reports the default branch unprotected.
5. RED CHECK FAILED — PR #18 CI at its head: Head 30d8df7: vhs-browser=failure. Combined status: pending.
6. RED CHECK FAILED — PR #29 CI at its head: Head 77cd564: rls=failure. Combined status: pending.
7. GRAY HOLD — PR #28 description vs head CI: Conflicting evidence preserved; not resolved.
8. GRAY HOLD — Public Coming Soon: Conflicting evidence preserved; not resolved.

## I. Human-required versus agent-actionable

| Actor | Action | Related claim status |
|---|---|---|
| agent | Establish cause of the failed rls check on PR #29 at its head | RED CHECK FAILED |
| agent | Address the unresolved review thread on PR #28 | AMBER 1 UNRESOLVED |
| human | Independent review of the protected-beta candidate (PR #28) | GRAY NOT EVIDENCED |
| human | Identify or authorize an isolated staging project | AMBER NOT ESTABLISHED |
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
4. [human] Identify or authorize an isolated staging project — AMBER NOT ESTABLISHED
5. [agent] Replay R07-R11 on isolated staging at an exact SHA — AMBER CONDITIONAL

## K. Evidence limitations and overall disposition

**NOT RELEASE-READY: 4 observed red claims; Coming Soon only**

- Repository documents are statements, not independent verification.
- The live public site was not re-probed successfully (DNS failed from this environment).
- LOCAL ABSENCE: no Signal Router, Session Graph, Truth Maintenance, On-Track Reflex, SCVC, ACAT or Resource Miner code in this repository. CROSS-REPO: several exist in humanaios-ui/operations (see the mechanism table) but none is integrated here. INTENT-OS and Witness are referenced in docs only.
- Operations #1523 body and comments were read (revision in the evidence map); gate pass status is 0 of 59 checked there. Retention, staging and H7 authorizations are scoped decisions, not enforcement; backup/restore was not run.
- Signal Router has no implementation file in operations either; Truth Maintenance has no confirmed file (claim_state_machine is the closest analogue; whether it is Truth Maintenance is UNKNOWN).

## L. Primary recommendation

Next verified outcome: Replay R07-R11 on isolated staging at an exact SHA. Smallest next step: Establish cause of the failed rls check on PR #29 at its head (agent).

## Loop

Observe → identify gap → match resource (proposed) → perform work → verify outcome → update evidence → reconsider next action. Observe, gap rules, verify, update and reconsider are implemented by this observatory; resource matching is a proposed integration.

## Hook table (stale-claim events)

No monitoring is activated. Fingerprints, not events, decide reuse.

| Event | Existing mechanism | Source kinds | Claims affected now |
|---|---|---|---|
| New commit on default branch | push (main) | repo, ci, docs, tests | intent, mvp, gates, tiers, app-tree, ci-head, coming-soon-code, review-worker, release-desk, resource-miner, no-integration, mvp-features, cities, notices, drip, coop-research, local-tests, pages-fail, protection, counts, s-coming, s-lab, s-beta, s-prod, indep, human |
| Changed PR head | pull_request (synchronize) | prs | prs, pr-ci:18, pr-ci:21, pr-ci:25, pr-ci:28, pr-ci:29, pr-ci:30, pr-thr:18, pr-thr:21, pr-thr:25, pr-thr:28, pr-thr:29, pr-thr:30, pr28-body |
| CI completion or failure | workflow_run (completed) | ci, prs | ci-head, coming-soon-code, prs, mvp-features, pages-fail, pr-ci:18, pr-ci:21, pr-ci:25, pr-ci:28, pr-ci:29, pr-ci:30, pr-thr:18, pr-thr:21, pr-thr:25, pr-thr:28, pr-thr:29, pr-thr:30, pr28-body |
| Review finding | pull_request_review, pull_request_review_comment | prs | prs, pr-ci:18, pr-ci:21, pr-ci:25, pr-ci:28, pr-ci:29, pr-ci:30, pr-thr:18, pr-thr:21, pr-thr:25, pr-thr:28, pr-thr:29, pr-thr:30, pr28-body |
| Resolved issue | issues | issues | issues |
| Changed authorization | none native; push touching attestations | authorizations | az-coming, az-lab, az-beta, az-prod, s-coming, s-lab, s-beta, s-prod, az-staging, az-h7, az-retention |
| Resource availability change | none native; push touching attestations | resources | staging, restoration |
| Experiment result | none native; push touching attestations | experiments | ibi-desk |
| Human outcome observation | none native; push touching attestations | outcomes | supply-phx, supply-fwb, artists, bookings, benefit, net, gates-passed |

## Recompute / validated reuse / HOLD (by evidence stage)

| Stage | Disposition |
|---|---|
| intention | RECOMPUTE |
| requirements | RECOMPUTE |
| resources | HOLD |
| tasks | RECOMPUTE |
| implementation | HOLD |
| tests | RECOMPUTE |
| findings | HOLD |
| outcomes | HOLD |

Claim-level dispositions are in the evidence map and manifest. Stale labels are preserved, never cleared by reuse.

## Observation coverage (bounded pagination)

| Collection | Cap | Total available | Inspected | Omitted | Inaccessible | Complete |
|---|---|---|---|---|---|---|
| workflow_runs | 200 | 5 | 5 | 0 | 0 | yes |
| prs | 100 | 6 | 6 | 0 | 0 | yes |
| review_threads | 200 | 32 | 32 | 0 | 0 | yes |
| check_runs | 200 | 56 | 56 | 0 | 0 | yes |
| issues | 200 | 3 | 3 | 0 | 0 | yes |

Head re-read after collection: unchanged. API requests: 18. Unresolved and outdated threads are separate counts (per PR in the manifest): #18 unresolved 1, outdated 11, both 1; #21 unresolved 1, outdated 0, both 0; #25 unresolved 13, outdated 0, both 0; #28 unresolved 1, outdated 4, both 1; #29 unresolved 0, outdated 0, both 0; #30 unresolved 0, outdated 0, both 0.

## Check runs by their own head SHA

Each check run keeps the head_sha the API returned; the PR head is never copied into it. A mismatch is STALE.

| PR | PR head | Check runs | Distinct run head SHAs | Failing | Combined status (own sha) |
|---|---|---|---|---|---|
| #18 | `30d8df7` | 10/10 | `30d8df7` | vhs-browser=failure | pending (`30d8df7`) |
| #21 | `fb15797` | 9/9 | `fb15797` | none | pending (`fb15797`) |
| #25 | `678da0d` | 17/17 | `678da0d` | none | pending (`678da0d`) |
| #28 | `eea3a45` | 10/10 | `eea3a45` | none | pending (`eea3a45`) |
| #29 | `77cd564` | 9/9 | `77cd564` | rls=failure | pending (`77cd564`) |
| #30 | `8e9acda` | 1/1 | `8e9acda` | none | pending (`8e9acda`) |

## Mechanism reconciliation (local absence vs cross-repository availability)

Source: humanaios-ui/operations @ `cb46954c7b43fe91227552ffb536ccfdcd5a45f4`, read-only. Existing in operations is not integrated in this repository.

| Mechanism | Operations path @ blob | Maturity | Local (this repo) | Integration with this repo | Verification observed | Note |
|---|---|---|---|---|---|---|
| AI Context Generator | tools/ai_context_generator_v0_1.py @ 15301a55; schemas/ai_context_v1.schema.json @ c2e5a6d0 | v0.1, 693 lines | ABSENT | **NOT INTEGRATED (cross-repo native)** | pytest 48 passed (with SCVC tests, needs jsonschema) | Reads REGISTERED.md, CLAUDE.md, system_graph.json and the GitHub API of operations. |
| Session Graph (chat_graph) | chat_graph/build_longitudinal_graph.py @ 9cfe049e | derived, non-canonical, authority none; planning surface (ops #677 open) | ABSENT | **NOT INTEGRATED (proposed)** | UNKNOWN: no test file found | Whether it is the full Session Graph is UNKNOWN. |
| Resource Miner: document_source_reflex | humanaios-funding-pipeline/resource-miner/resource_miner/document_source_reflex.py @ 34e2a6b0 | 529 lines | ABSENT | **NOT INTEGRATED (synthetic projection only here)** | pytest passed (53 passed with the two rows below) | No FLTA-specific operational use observed. |
| Claim state machine (Truth Maintenance analogue) | humanaios-funding-pipeline/resource-miner/resource_miner/claim_state_machine.py @ d00a2cc0 | 622 lines; SUPPORTED/CONTRADICTED/FALSIFIED/NOT_APPLICABLE | ABSENT | **NOT INTEGRATED** | pytest passed | Truth Maintenance has no confirmed file; whether this IS Truth Maintenance is UNKNOWN. |
| On-Track Reflex | humanaios-funding-pipeline/resource-miner/resource_miner/on_track_progress.py @ 9449dc5a | 185 lines; doc says PROPOSED, read-only; receipt UNSIGNED | ABSENT | **NOT INTEGRATED** | python tests passed; browser tests not run | Operations workflow runs on its own PRs; no FLTA binding. |
| SCVC state continuity | tools/state_continuity_verification_v0_1.py @ 971e27ed | 236 lines; read-only, non-authoritative, synthetic sets | ABSENT | **NOT INTEGRATED** | pytest passed; scvc-milestone-witness workflow last runs FAILED | Hosted witness workflow failure observed in operations. |
| Resource Brokerage | humanaios-funding-pipeline/resource-miner/resource_miner/broker.py @ 25957e7b; experiments/flta_ibi_broker_e1e/ | 668 lines; FLTA IBI adapter is a synthetic replay, README: not a live adapter | ABSENT | **NOT INTEGRATED (reconciliation blocker)** | adapter tests NOT RUN here (UNKNOWN) | Replay workflow runs only on specific research branches. |
| Signal Router | none (ops #641 is a process issue, ADMISSION_REQUESTED) | proposed | ABSENT | **PROPOSED only** | n/a | Only mentions in schema and hydration JSON. |
| ACAT | acat_x_truth.py @ 4191aa45 and acat-* workflows | depth not reviewed | ABSENT | **NOT INTEGRATED** | UNKNOWN | Not relevant to FLTA evidence so far. |

## Update mechanism (proposal; disabled)

No new event system, database or monitoring service is introduced: GitHub Actions already delivers push, pull_request, workflow_run, issues and review events, and the release-desk HOLD / authority_effect NONE pattern already exists. Signal Router, Session Graph, Truth Maintenance and On-Track Reflex are absent from this repository, so nothing was reused from them.

- Workflow: `.github/workflows/observatory-refresh.yml`. INACTIVE. Three independent gates: (1) `OBSERVATORY_DRYRUN_ENABLED` for manual workflow_dispatch dry-run, (2) `OBSERVATORY_EVENTS_ENABLED` for automatic event refresh, (3) `OBSERVATORY_PUBLISH_ENABLED` plus the `observatory-publish` environment approval for publication (opens a PR; never pushes to the default branch). Setting one does not enable the others. `schedule` is commented out and marked as requiring explicit authorization. The collector always runs from trusted code (default branch for automatic events); head content is data only.
- Pipeline: identify changed source (event) → affected claims and dependencies → RECOMPUTE / VALIDATED REUSE / HOLD per claim by fingerprint → validate → regenerate SVG, report and manifest → publish only the public-safe snapshot after human review.
- Guards: paths-ignore of `docs/observatory/**`, bot-actor and `[skip observatory]` ignore, concurrency group with cancel-in-progress, idempotency key (observed SHA + input hash), content hash that excludes timestamps, CI claims valid only when the run head SHA equals the observed SHA.
- Failure: a failed refresh leaves the last valid snapshot untouched; `observatory-status.json` / `observatory-status.svg` are written by a separate generator-independent job and show STALE, the last valid source SHA and time, and the failure class.
- Stable image path for README display: `docs/observatory/flta-observatory.svg` (status badge: `docs/observatory/observatory-status.svg`). Proposed README snippet (NOT applied; public/private boundary review required first): `![Product Observatory](docs/observatory/flta-observatory.svg)`.
- Measurements (generation time, full versus selective cost, fixture accuracy, review burden) are in `observatory/README.md` and `run_metrics` in the manifest. Human usefulness: UNKNOWN. Review-thread resolution has no Actions event; only scheduled reconciliation (not enabled) would observe it.
