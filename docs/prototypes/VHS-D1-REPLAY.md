# VHS-D1 reproducible local replay

Scope: author-run independent verification harness; not independently authored/reviewed acceptance. Frozen prototype SHA-256 d583d347629d7d844c6d008df9373df77e24390438bf2690ca457ca63f0a7693, Git blob c0d214a3cdd28ca44fbaa8686701f23a8b7060fe. No real data, publishing, provider calls or deployment. No operational authority.

## Run
From this directory, with existing Node 22, Python Playwright, Chromium and FFmpeg/ffprobe installed:
```sh
node check-csp.mjs
node --test quarantine.test.mjs digest.test.mjs
python browser-test.py
```
Set CHROMIUM to the installed executable if needed. Browser harness writes local replay-output/, browser-results.json and vhs-d1-preview.png; do not commit media artifacts or overwrite historical receipt. It uses direct-content Chromium for functional checks, with a separate loopback response-header and file navigation attempt; localhost server is a test fixture only, not deployment code or an auth service. Browser test injection simulates faults, not an actual exploitation result. Test environment Chromium 144.0.7559.96, Playwright 1.57.0, Node 22.16.0. CI workflow proposed for deterministic Node and CSP tests only; not yet run at new head. No browser installation or third-party provider access authorized.

## CSP edits
To regenerate hashes, read exact UTF-8 bytes between each sole inline script/style tag, calculate SHA-256 in base64, update its existing meta CSP sha256 token, then run check-csp.mjs. Do not add unsafe-inline or change script/style whitespace without rehashing. Production HTTP frame-ancestors 'none' and X-Frame-Options DENY must be set by the actual protected host; meta cannot enforce frame-ancestors. Local frame guard is not security against a malicious parent. No host integration here.

## Results
35/35 Node tests (32 quarantine negative/positive fixture checks; 3 exact digest function with Node WebCrypto/unsupported/error cases). CSP exact hash check passed. Browser receipt 25 PASS / 0 FAIL / 2 BLOCKED at exact HTML SHA; browser policy ERR_BLOCKED_BY_ADMINISTRATOR prevented real file navigation and loopback HTTP header validation. Direct-content context insecure: browser exports explicitly report digest UNKNOWN (observed download byte lengths match; SHA-256 verified in Node separately, not secure-context UI). Actual WebM VP8 360x640, 130268 bytes, 9.001s packet-span, ffmpeg decoded all frames. Streamed WebM may not include duration metadata: initial test assumption failed, corrected to packet timestamps; no claim of seekability or universal playback. No unintended HTTP requests or script errors in main scenario. Controlled mock tests cover start/error/budget/stop throw/missing callback track release; not complete native memory/resource proof. Safari/iOS, actual low-memory devices, full accessibility, live R2 origin/tenant/auth/HTTP framing and independent human review unverified. Same assistant wrote code and ran separate replay; reviewer independence not established. Browser test has conditional BLOCKED outcomes, not silently accepted. All downstream manifest bytes only eligible for QUARANTINE, never accepted, even when hashes match. Standalone Node validator is a fixture, not wired into Release Desk or a ledger. Unknown digests, forged rights/receipts, changed context and legacy data reject. Actual signature/provenance and real licensing remain held.

## Historical replay scope
This D1 receipt and browser harness apply to the exact D1 commit be188efe1b3f174d092ca5eab9e5f53c8241823d. For current v3 behavior use [VHS-D1-1-REPLAY.md](VHS-D1-1-REPLAY.md) and browser-test-d1-1.py. Do not interpret the historical receipt as evidence for the new HTML.

## Corrected replay runner (D1.2)
Use the **current corrected** browser-test.py with VHS_D1_HTML pointing to the exact historical D1 HTML (extract via git show as in [D1.2 review register](VHS-D1-2-REVIEW.md)). Do not use the original harness at historical commit for current acceptance: it masked some failed assertions as BLOCKED and overwrote tracked receipts. New output goes to fresh replay-output/run-*; the frozen receipt above remains historical evidence with those limitations.
