# Product Observatory (HumanAIOS Repository Systems Observatory E0)

Evidence-grounded dashboard of the repository's ACTUAL state. **Authority effect: NONE.** A visualization is not approval, release acceptance or deployment authority. Nothing here is published to the site: outputs live in `docs/observatory/`, not `public/`.

## Outputs (stable paths)

| File | Purpose |
|---|---|
| `docs/observatory/flta-observatory.svg` | Landscape dashboard (candidate README graphic; public/private boundary review required first) |
| `docs/observatory/flta-observatory.md` | Accessible Markdown systems analysis |
| `docs/observatory/flta-observatory.manifest.json` | Evidence manifest bound to the OBSERVED source SHA (not to the commit holding the output) |
| `docs/observatory/observatory-status.{json,svg}` | Independent freshness indicator (FRESH / STALE / UNKNOWN, last valid SHA and time, failure class) |

Every snapshot embeds observed SHA, observation time, generation time and freshness in the SVG, report and manifest.

## Source layout

- `collect.mjs` read-only `gh` observer → `observations.json`
- `attestations.json` curated, revision-bound statements (kind, state, verification, conflicts). Measurements are `null` = UNKNOWN.
- `claims.json`, `graph.json` claim rules, dependencies, hooks, observed vs proposed graph edges
- `core.mjs` evaluation, event validation, fingerprints, freshness · `render.mjs` SVG/report/manifest · `generate.mjs` pipeline and CLI · `status.mjs` independent status writer (imports nothing from the generator)

Status semantics: Green demonstrated/verified in scope; Amber incomplete/conditional; Red observed failure/blocker; Gray UNKNOWN/not run/deferred/HOLD/STALE; Blue informational/proposed. Every status also has a shape and text label. Missing evidence is never turned into zero, complete or accepted. Conflicting evidence is preserved and forces HOLD.

## Reproduce

```sh
node observatory/collect.mjs                      # optional: re-observe (needs authenticated gh, read-only)
node observatory/generate.mjs --prev-dir observatory/none --out docs/observatory \
  --generated-at 2026-12-06T22:30:00.000Z --current-head <default-branch-sha>
node observatory/status.mjs --snapshot-dir docs/observatory --out docs/observatory --run-result success --current-head <sha> --now <iso>
node --test observatory/                          # 63 tests (observatory.test.mjs + phase3.test.mjs)
```

Without `--prev-dir observatory/none` an existing manifest with the same idempotency key yields NOOP (no write). `--dry-run` writes only to a directory other than `docs/observatory`. Rendering to PNG for review used headless Chrome (not committed; no repo tooling renders PNG).

## Update mechanism (proposal; disabled)

**Determination:** no new event system, database or monitoring service is needed. GitHub Actions already delivers the events; `gh` observes state; the release-desk HOLD / `authority_effect: "NONE"` pattern is reused. Signal Router, Session Graph, Truth Maintenance, On-Track Reflex, SCVC and ACAT do not exist in this repository, so nothing was reused from them.

Workflow: `.github/workflows/observatory-refresh.yml`.

- Inactive: both jobs require `vars.OBSERVATORY_ENABLED == 'true'` (unset by default); `workflow_dispatch` runs only with `dry_run=true`; `schedule` is commented out and marked *requires explicit authorization*.
- Read-only permissions, no secrets, SHA-pinned actions, no commit/push/publish step; output is a 14-day dry-run artifact.
- Pipeline: event → ignore check (bot actor, `[skip observatory]`, `docs/observatory/**` only) → affected claims → per-claim RECOMPUTE / VALIDATED REUSE (fingerprint match) / HOLD → validation → SVG, report, manifest.
- Guards: `paths-ignore`, actor and message guard, concurrency group `observatory-refresh` with cancel-in-progress, idempotency key `observedSHA:inputHash`, content hash excluding timestamps (unchanged → no commit), CI valid only when run `head_sha` equals observed SHA.
- Failure: generation/validation failure leaves the published snapshot untouched; the separate `status` job (`if: always()`) writes the status indicator showing STALE, the last valid SHA/time and failure class.
- Known gap: review-thread resolution has no Actions event; only a scheduled reconciliation would see it.

### Human steps to enable (NOT performed)

1. Review this PR (workflow, `observatory/`, `docs/observatory/`) and the public/private boundary of the SVG.
2. Set repository variable `OBSERVATORY_ENABLED=true` (Settings → Secrets and variables → Actions → Variables). Dry-run artifacts only.
3. Optional: uncomment `schedule:` after approving periodic runs.
4. Optional: implement publish as a separate reviewed job with `contents: write` that opens a pull request (main is not branch-protected today, so prefer PR over direct push), committing only when the generator reports `commit: true`, with `[skip observatory]` in the message.
5. Optional: add the README snippet `![Product Observatory](docs/observatory/flta-observatory.svg)` (not applied here).

## Measurements (this run; UNKNOWN where unmeasured)

- Generation: ~4–11 ms per full regeneration (Node 26, 53 claims). Selective with 48/53 claims validated-reused (one thread count changed): ~4.1 ms vs 4.4 ms full. Difference is within noise; full regeneration is simpler and chosen. No cache or event store built.
- Verification accuracy on fixtures: 33/33 tests pass; stale and failure fixtures behave as asserted (this measures the fixtures, not field accuracy; false-positive/negative rates in production: UNKNOWN).
- Review burden: 1 workflow (166 lines), 5 generator modules (~850 lines), 4 data files, 1 test file (373 lines), 5 generated artifacts. Decisions needed: boundary review of the SVG, whether to set the variable, whether to authorise schedule/publish.
- Dependencies introduced: 0 (tests use `yaml`/`sax` only if already present transitively; workflow linted with actionlint v1.7.12 outside the repo).
- Human usefulness: UNKNOWN. Source records inspected, claims independently supported and counts of stale/contradicted claims are in the manifest (`inspection`, `totals`).

## Phase 3: reconciliation and refresh verification

**Revisions (four, never conflated):** observed source (default-branch SHA the evidence describes), collector (trusted code that ran), generator, and the output commit (not self-embedded; it is the commit that contains `docs/observatory/`), plus the current head at generation.

**Bounded collection** (`collect.mjs`, caps: runs 200, PRs 100, threads 200, check runs 200, issues 200). Per collection: total available, inspected, omitted, inaccessible. Each check run keeps its OWN `head_sha`; a mismatch with the PR head is STALE. The default-branch head is re-read after collection; movement or incomplete coverage makes the snapshot PARTIAL/STALE. Freshness binds to coverage, head, observation time and a 24 h TTL.

**Boundary.** `boundary.mjs` is an allowlist projection (`observations.json` holds only permitted fields). Generation fails closed with class `BOUNDARY_VIOLATION`; failures print a class code only. Assume anything pushed is public.

**Test dependencies.** The workflow tests use `testkit.mjs` (built-in YAML-subset parser and expression evaluator) instead of the undeclared `yaml`/`sax` packages; this avoids a new devDependency and lockfile change.

**Three independent gates (all unset by default; NOT performed):**
1. Manual dry-run: set repo variable `OBSERVATORY_DRYRUN_ENABLED=true`, then run the workflow via `workflow_dispatch` on the candidate branch (`gh workflow run observatory-refresh.yml --ref <branch>`). Artifacts only.
2. Event refresh: set `OBSERVATORY_EVENTS_ENABLED=true`. Dry-run artifacts only.
3. Publication: set `OBSERVATORY_PUBLISH_ENABLED=true`, create environment `observatory-publish` with required reviewers, dispatch with `publish=true`. Opens a draft PR. The schedule stays commented out until explicitly authorized.

**Local candidate check (no activation):** `node observatory/run-local.mjs --observations observatory/observations.json --out observatory/.local --prev-dir observatory/none`. `act` was not run.

**Verification:** `node --test observatory/`; `node observatory/mutation.mjs` disables 23 controls one at a time: 22 caught. `workflow-publish-without-successful-refresh` survives because `needs` already implies `success()`; the explicit check is redundant defense in depth.

**Proposed README snippet (not applied):** `![Observatory](docs/observatory/flta-observatory.svg)`; public/private boundary review is required first.
