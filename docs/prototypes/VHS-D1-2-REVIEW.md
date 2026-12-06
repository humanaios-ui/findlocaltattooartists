# VHS-D1.2 — Review reconciliation

Status: candidate corrections implemented and author-replayed, independent reviewer acceptance and hosted D2 HOLD. authority_effect: NONE. Parent 154500807bb5aa0d44fa589892d719e8fc45c647. Eight inline threads plus the additional body-only CodeRabbit finding across two review submissions, nine reported findings grouped into seven distinct concerns (including digest eligibility). Review refs: [CodeRabbit](https://github.com/humanaios-ui/findlocaltattooartists/pull/18#pullrequestreview-6201959840), [Copilot](https://github.com/humanaios-ui/findlocaltattooartists/pull/18#pullrequestreview-6202564262). Historical reports retained. No self-approval.

| Review concern | Candidate disposition and evidence |
|---|---|
| Scene omission / 4810212328 | Require successful drawing of opening disclosure and all three scenes during the recording callbacks. Incomplete coverage rejects nonempty chunks, no video retained. Three new browser mock-recorder cases: complete draw coverage, skipped lesson, skipped disclosure. Actual video separately decoded; draw coverage does not prove each scene was faithfully encoded. |
| Wrong BLOCKED classification / 4810212320, 4810621016 | Shared replay_policy.py separates navigation from assertions. Only a Playwright navigation exception containing net::ERR_BLOCKED_BY_ADMINISTRATOR may be BLOCKED; assertions/other exceptions FAIL. Native WebCrypto test must have successful secure navigation, exact intended URL and isSecureContext, otherwise not PASS. Successful navigation but absent capability FAIL. Seven Python policy tests include bad headers, missing heading, failure even if assertion text resembles admin error, and connection failure. |
| Frozen receipt overwrite / 4810212324, 4810621098 | Both corrected harnesses write to fresh per-run ignored directories. Old D1 runner requires exact historical HTML via VHS_D1_HTML; never run it against v3. New receipt files distinct; prior tracked receipt blobs unchanged. |
| Active CSP / 4810212325 | Existing strict D1.1 checker further requires the canonical active early head CSP and sole declaration, not a comment or template. Negative fixtures reject commented/inert meta, duplicate policy and stale/weak active policy with decoy; --write cannot repair a structurally invalid document. Checker is intentionally limited to known static document shape, not arbitrary HTML. |
| Vercel retrigger / 4810621074 | Remove inherited .vercel-retrigger from candidate. Its text recorded an earlier preview-retrigger attempt; execution/authorization not established by that text. Preserve Git history and distinguish this correction from prior work; no provider operation or actual deployment verified here. |
| Forged authority / 4810212318 | Existing v3 schema-valid fabricated sidecar/register tests remain QUARANTINE; changed authority and invalid fields REJECT; no authority, acceptance or dispatch. Documentation now qualifies criterion precisely. |
| Digest eligibility / CodeRabbit review body, no distinct inline thread | Even genuine UI output with UNKNOWN digest, missing/extra/mismatching companion bytes or invalid scope fails quarantine. Only schema-valid non-authoritative exact-match records are eligible, including fabricated copies; quarantine never authenticates source or grants rights. |

## Author replay at candidate bytes
Current HTML SHA-256 1e5e6d6fb5aaed78ecedbe0f7972a4e94e74628f3cbe2718016bc6e944e06b14, Git blob 899d7af8d09900e88fc04c3c52914eb1ca109405. Local 60/60 Node cases (older fabricated-case equivalent assertion formatting, repository unchanged), CSP PASS, 7/7 standard-library Python policy tests. [Current Chromium receipt](browser-results-d1-2.json): 37 PASS / 0 FAIL / 1 BLOCKED. VP8 360x640, 144491 bytes, 9.001s packet span, decoded. [Historical D1 replay](browser-results-d1-historical-replay.json): 25 PASS / 0 FAIL / 2 BLOCKED at historical HTML SHA d583d347629d7d844c6d008df9373df77e24390438bf2690ca457ca63f0a7693. The historical receipt content happened to match the prior frozen receipt; kept separate and not counted as new-head assertions. Administrator policy blocked native secure browser origin, actual file open and loopback HTTP. Sidecar test digest adapter only, native browser WebCrypto remains unverified. Same assistant authored and replayed; independent acceptance not established. No production claims, trusted provenance, actual ledger, rights, real artist media, hosted isolation or release authority. New-head CI includes Python policy tests; browser replay remains local, not CI.

## Replay
From docs/prototypes:
```sh
node check-csp.mjs
node --test quarantine.test.mjs digest.test.mjs d1-1.test.mjs csp-drift.test.mjs
python3 -B -m unittest replay_policy_test.py
python3 browser-test-d1-1.py
git show be188efe1b3f174d092ca5eab9e5f53c8241823d:docs/prototypes/flta-studio-e0.html > /tmp/vhs-d1-frozen.html
VHS_D1_HTML=/tmp/vhs-d1-frozen.html python3 browser-test.py
```
Both replay runners write under new run directories. Frozen receipts read-only. Browser/ffmpeg dependencies must already exist. No extra services or provider changes. Reviewers should inspect current exact head and rerun, including actual native secure-context and hosted framing only in authorized isolated R2 environment. Preserve outstanding audit/D2 gates.

## D1.3 follow-up
See [D1.3 reconciliation](VHS-D1-3-REVIEW.md) for two new findings, actual encoded-frame verification and CI evidence scope. Historical results above remain frozen. No acceptance inferred from a completed review check.
