// Mutation check for the observatory controls: each mutation disables ONE control in place, runs the test files, and
// expects at least one failing test. Files are restored byte-for-byte afterwards (also on error). Run: node observatory/mutation.mjs
import {readFileSync, writeFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const WF = '.github/workflows/observatory-refresh.yml';
const REFRESH_IF_TAIL = "github.actor != 'github-actions[bot]' &&\n      !contains(github.event.head_commit.message || '', '[skip observatory]')\n    runs-on: ubuntu-24.04\n    timeout-minutes: 10\n    outputs:";
const M = [
  ['collect-copies-pr-head-into-check-runs', 'observatory/collect.mjs', 'head_sha: k.head_sha}', 'head_sha: p.headRefOid}'],
  ['collect-no-head-reread', 'observatory/collect.mjs', 'const headEnd = b1 ? b1.commit.sha : null;', 'const headEnd = head;'],
  ['collect-hides-omitted', 'observatory/collect.mjs', 'c.inspected = kept.length; c.omitted = Math.max(0, c.total_available - kept.length);', 'c.inspected = c.total_available; c.omitted = 0;'],
  ['core-pr-ci-ignores-run-head-mismatch', 'observatory/core.mjs', 'if (wrong.length) return stale(', 'if (false) return stale('],
  ['core-partial-threads-read-as-clean', 'observatory/core.mjs', 'if (t.complete === false) return unknown(', 'if (false) return unknown('],
  ['core-freshness-ignores-head-stability', 'observatory/core.mjs', "if (col.head_stable !== true) return mk(", 'if (false) return mk('],
  ['core-freshness-ignores-incomplete-collection', 'observatory/core.mjs', "if (col.complete !== true) return mk(", 'if (false) return mk('],
  ['core-freshness-ignores-ttl', 'observatory/core.mjs', 'if (now - at > ttl) return mk(', 'if (false) return mk('],
  ['status-unknown-run-result-can-be-fresh', 'observatory/status.mjs', "else if (runResult !== 'success') {", 'else if (false) {'],
  ['status-cancelled-not-stale', 'observatory/status.mjs', "else if (runResult === 'cancelled' || runResult === 'skipped') {", 'else if (false) {'],
  ['status-ignores-partial-coverage', 'observatory/status.mjs', 'else if (!covOk) {', 'else if (false) {'],
  ['generate-no-boundary-scan', 'observatory/generate.mjs', 'if (leaks.length) throw', 'if (false) throw'],
  ['generate-echoes-diagnostics', 'observatory/generate.mjs', "'GENERATION_ERROR')}`);", "'GENERATION_ERROR')}: ${e.message}`);"],
  ['boundary-projection-keeps-unscanned-text', 'observatory/boundary.mjs', "return scanText(t).length ? '[REDACTED]' : t;", 'return t;'],
  ['workflow-events-gate-removed', WF, `(github.event_name != 'workflow_dispatch' && vars.OBSERVATORY_EVENTS_ENABLED == 'true')) &&\n      ${REFRESH_IF_TAIL}`, `github.event_name != 'workflow_dispatch') &&\n      ${REFRESH_IF_TAIL}`],
  ['workflow-publish-var-enables-refresh', WF, `(github.event_name != 'workflow_dispatch' && vars.OBSERVATORY_EVENTS_ENABLED == 'true')) &&\n      ${REFRESH_IF_TAIL}`, `(github.event_name != 'workflow_dispatch' && (vars.OBSERVATORY_EVENTS_ENABLED == 'true' || vars.OBSERVATORY_PUBLISH_ENABLED == 'true'))) &&\n      ${REFRESH_IF_TAIL}`],
  ['workflow-publish-without-successful-refresh', WF, "github.event_name == 'workflow_dispatch' && inputs.publish &&\n      needs.refresh.result == 'success'", "github.event_name == 'workflow_dispatch' && inputs.publish"],
  ['workflow-publish-without-input', WF, "github.event_name == 'workflow_dispatch' && inputs.publish &&", "github.event_name == 'workflow_dispatch' &&"],
  ['workflow-schedule-activated', WF, '  # schedule:   # REQUIRES', "  schedule:\n    - cron: '23 6 * * *'\n  # schedule:   # REQUIRES"],
  ['workflow-bot-guard-removed', WF, REFRESH_IF_TAIL, REFRESH_IF_TAIL.replace("github.actor != 'github-actions[bot]' &&\n      ", '')],
  ['workflow-write-permission-on-refresh', WF, '    runs-on: ubuntu-24.04\n    timeout-minutes: 10\n    outputs:', '    runs-on: ubuntu-24.04\n    timeout-minutes: 10\n    permissions:\n      contents: write\n    outputs:'],
  ['workflow-uploads-error-text', WF, '            observatory-out/failure-class.txt\n          if-no-files-found', '            observatory-out/failure-class.txt\n            observatory-work/error.txt\n          if-no-files-found'],
  ['workflow-pull-request-target', WF, '  pull_request:\n    branches: [main]', '  pull_request_target:\n    branches: [main]'],
];

const TESTS = ['observatory/observatory.test.mjs', 'observatory/phase3.test.mjs'];
const run = () => {
  const r = spawnSync('node', ['--test', '--test-reporter=spec', ...TESTS], {cwd: ROOT, encoding: 'utf8'});
  const failing = [...new Set([...r.stdout.matchAll(/^\s*✖ (.+?) \(\d/gm)].map(m => m[1]))].filter(n => n !== 'failing tests:');
  return {status: r.status, failing};
};

const baseline = run();
if (baseline.status !== 0) { console.log(JSON.stringify({error: 'BASELINE_NOT_GREEN', failing: baseline.failing})); process.exit(2); }
const results = [];
for (const [id, file, find, replace] of M) {
  const path = join(ROOT, file), original = readFileSync(path, 'utf8');
  try {
    if (original.split(find).length !== 2) { results.push({id, result: 'MUTATION_NOT_APPLICABLE'}); continue; }
    writeFileSync(path, original.replace(find, () => replace));
    const r = run();
    results.push({id, result: r.failing.length ? 'CAUGHT' : 'SURVIVED', failing_tests: r.failing.length, first_failing: r.failing[0] ?? null});
  } finally { writeFileSync(path, original); }
}
const after = run();
console.log(JSON.stringify({baseline_green: true, restored_green: after.status === 0, caught: results.filter(r => r.result === 'CAUGHT').length, total: results.length, results}, null, 2));
process.exitCode = results.every(r => r.result === 'CAUGHT') && after.status === 0 ? 0 : 1;
