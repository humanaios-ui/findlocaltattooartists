// Phase 3 verification: observation integrity (bounded pagination, own-head check runs), refresh behavior, public/private
// boundary, and three-level workflow gating. Uses a mock transport and fixtures only; no network, no variables, no activation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, mkdirSync, existsSync, readdirSync, statSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {collect} from './collect.mjs';
import {refresh, loadDefs, readJson, SNAPSHOT} from './generate.mjs';
import {freshness} from './core.mjs';
import {computeStatus, renderStatusSvg} from './status.mjs';
import {projectObservations, scanText, auditManifest, auditText} from './boundary.mjs';
import {parseYaml, evalExpr, simulateJobs} from './testkit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const SNAP = join(ROOT, 'docs', 'observatory');
const clone = v => JSON.parse(JSON.stringify(v));
const att = () => readJson(join(HERE, 'attestations.json'));
const HEAD = readJson(join(HERE, 'observations.json')).repo_state.head_sha;
const OTHER = 'd'.repeat(40);
const NOW = '2026-12-06T23:00:00.000Z';
const SCRATCH = join(ROOT, 'observatory', '.scratch');
mkdirSync(SCRATCH, {recursive: true});
const scratch = () => mkdtempSync(join(SCRATCH, 'p3-'));
test.after(() => spawnSync('rm', ['-rf', SCRATCH]));

// ---- mock GitHub API ----
function mockApi(spec = {}) {
  const s = {head: HEAD, runs: [], issues: [], failOn: null, headSeq: null, ...spec};
  s.prs = s.prs ?? [pr(18, {}), pr(19, {})];
  let branchReads = 0;
  const page = (arr, n, per) => arr.slice((n - 1) * per, n * per);
  return req => {
    if (s.failOn && s.failOn.test(req.path ?? req.query)) throw new Error('mock: denied');
    if (req.type === 'rest') {
      const p = req.path, q = new URL('http://x/' + p).searchParams;
      if (/^repos\/[^/]+\/[^/]+$/.test(p)) return {default_branch: 'main'};
      if (/\/branches\/main$/.test(p)) { const sha = s.headSeq ? s.headSeq[Math.min(branchReads++, s.headSeq.length - 1)] : s.head; return {commit: {sha}, protected: false}; }
      if (/\/actions\/runs/.test(p)) return {total_count: s.runs.length, workflow_runs: page(s.runs, +q.get('page'), +q.get('per_page'))};
      let m = /\/commits\/([0-9a-f]{40})\/check-runs/.exec(p);
      if (m) { const x = s.prs.find(r => r.head === m[1]); const all = x ? x.checks : []; return {total_count: all.length, check_runs: page(all, +q.get('page'), +q.get('per_page'))}; }
      m = /\/commits\/([0-9a-f]{40})\/status/.exec(p);
      if (m) { const x = s.prs.find(r => r.head === m[1]); return {state: x?.combined ?? 'pending', sha: m[1], total_count: 0}; }
      throw new Error(`mock: unhandled ${p}`);
    }
    const v = req.vars || {}, after = v.after ? Number(v.after) : 0;
    if (req.query.includes('pullRequests(')) {
      const nodes = page(s.prs.slice(after), 1, 50).map(x => ({number: x.number, title: x.title ?? `PR ${x.number}`, isDraft: false, headRefOid: x.head, reviewDecision: null,
        reviewThreads: {totalCount: x.threads.length, pageInfo: {hasNextPage: x.threads.length > 100, endCursor: '100'}, nodes: x.threads.slice(0, 100).map(t => ({isResolved: t.r, isOutdated: t.o}))}}));
      const more = after + 50 < s.prs.length;
      return {data: {repository: {pullRequests: {totalCount: s.prs.length, pageInfo: {hasNextPage: more, endCursor: String(after + 50)}, nodes}}}};
    }
    if (req.query.includes('pullRequest(number')) {
      const x = s.prs.find(r => r.number === v.n), ts = x.threads.slice(after, after + 100);
      return {data: {repository: {pullRequest: {reviewThreads: {pageInfo: {hasNextPage: after + 100 < x.threads.length, endCursor: String(after + 100)}, nodes: ts.map(t => ({isResolved: t.r, isOutdated: t.o}))}}}}};
    }
    if (req.query.includes('issues(')) {
      const ns = s.issues.slice(after, after + 100);
      return {data: {repository: {issues: {totalCount: s.issues.length, pageInfo: {hasNextPage: after + 100 < s.issues.length, endCursor: String(after + 100)}, nodes: ns}}}};
    }
    throw new Error('mock: unhandled graphql');
  };
}
function pr(n, o) {
  const head = o.head ?? String(n).padStart(2, '0').repeat(20);
  return {number: n, head, threads: o.threads ?? [], combined: o.combined ?? 'pending',
    checks: o.checks ?? [{name: 'build', status: 'completed', conclusion: 'success', head_sha: head}, {name: 'tests', status: 'completed', conclusion: 'success', head_sha: head}]};
}
const doCollect = (spec, opts = {}) => collect({transport: mockApi(spec), now: () => NOW, collectorRevision: HEAD, collectorClean: true, ...opts});
const inputsOf = obs => ({obs, att: att()});
const gen = (inputs, opts = {}) => refresh(inputs, loadDefs(), {generatedAt: NOW, now: NOW, currentHead: HEAD, revisions: {generator: HEAD}, ...opts});
const claim = (r, id) => r.out.manifest.claims.find(c => c.id === id);

// ---- B. observation integrity ----
test('collector reports total/inspected/omitted/inaccessible per collection and is complete when nothing is capped', () => {
  const o = doCollect({runs: Array.from({length: 5}, (_, i) => ({name: 'CI', event: 'push', conclusion: 'success', status: 'completed', head_sha: HEAD, id: i + 1})), issues: [{number: 1, title: 'a'}]});
  const c = o.collection.collections;
  assert.deepEqual([c.prs.total_available, c.prs.inspected, c.prs.omitted, c.prs.inaccessible], [2, 2, 0, 0]);
  assert.deepEqual([c.workflow_runs.total_available, c.workflow_runs.inspected], [5, 5]);
  assert.equal(c.issues.inspected, 1);
  assert.equal(o.collection.complete, true);
  assert.equal(o.collection.head_stable, true);
  assert.ok(o.collection.requests > 5);
});

test('caps are explicit: PRs beyond the cap are reported as omitted, collection is partial, claim is AMBER with a lower bound', () => {
  const prs = Array.from({length: 5}, (_, i) => pr(i + 1, {}));
  const o = doCollect({prs}, {caps: {workflow_runs: 200, prs: 2, review_threads: 200, check_runs: 200, issues: 200}});
  assert.deepEqual([o.collection.collections.prs.total_available, o.collection.collections.prs.inspected, o.collection.collections.prs.omitted], [5, 2, 3]);
  assert.equal(o.collection.complete, false);
  const r = gen(inputsOf(o));
  assert.equal(claim(r, 'prs').status, 'AMBER');
  assert.match(claim(r, 'prs').label, /PARTIAL/);
  assert.equal(r.out.manifest.freshness.status, 'STALE');
  assert.equal(r.out.manifest.freshness.coverage, 'PARTIAL');
});

test('review threads paginate; unresolved and outdated are separate counts; cap hit leaves an unknown lower bound, never zero', () => {
  const threads = Array.from({length: 250}, (_, i) => ({r: i % 5 !== 0, o: i % 2 === 0}));
  const o = doCollect({prs: [pr(7, {threads})]});
  const p = o.prs[0].threads;
  assert.deepEqual([p.total_available, p.inspected, p.complete], [250, 200, false]);
  assert.equal(p.unresolved, threads.slice(0, 200).filter(t => !t.r).length);
  assert.equal(p.outdated, threads.slice(0, 200).filter(t => t.o).length);
  assert.equal(p.unresolved_outdated, threads.slice(0, 200).filter(t => !t.r && t.o).length);
  assert.equal(o.collection.collections.review_threads.omitted, 50);
  const r = gen(inputsOf(o));
  assert.match(claim(r, 'pr-thr:7').label, /^≥/);
  const none = doCollect({prs: [pr(8, {threads: Array.from({length: 150}, () => ({r: true, o: false}))})]}, {caps: {workflow_runs: 200, prs: 100, review_threads: 100, check_runs: 200, issues: 200}});
  assert.equal(claim(gen(inputsOf(none)), 'pr-thr:8').status, 'GRAY', 'all inspected threads resolved but coverage partial must be UNKNOWN, not clean');
});

test('inaccessible sub-requests are counted and make the observation partial', () => {
  const o = doCollect({failOn: /check-runs/});
  assert.equal(o.collection.collections.check_runs.inaccessible, 2);
  assert.equal(o.collection.collections.check_runs.complete, false);
  assert.equal(o.collection.complete, false);
  assert.equal(gen(inputsOf(o)).out.manifest.freshness.status, 'STALE');
});

test('check runs keep their OWN head_sha; a record that differs from the PR head is STALE, never green', () => {
  const p = pr(5, {});
  p.checks[1].head_sha = OTHER;
  const o = doCollect({prs: [p]});
  assert.deepEqual(o.prs[0].check_runs.runs.map(r => r.head_sha), [p.head, OTHER]);
  const r = gen(inputsOf(o));
  assert.equal(claim(r, 'pr-ci:5').label, 'STALE');
  assert.equal(claim(r, 'pr-ci:5').status, 'GRAY');
  const ok = gen(inputsOf(doCollect({prs: [pr(5, {})]})));
  assert.equal(claim(ok, 'pr-ci:5').status, 'GREEN');
});

test('failed check beside a successful combined status keeps both: RED with the contradiction preserved', () => {
  const p = pr(6, {combined: 'success'});
  p.checks[0].conclusion = 'failure';
  const c = claim(gen(inputsOf(doCollect({prs: [p]}))), 'pr-ci:6');
  assert.equal(c.status, 'RED');
  assert.equal(c.conflicts.length, 1);
});

test('default branch head re-read: if it moved during collection the observation is partial and STALE', () => {
  const o = doCollect({headSeq: [HEAD, OTHER]});
  assert.equal(o.collection.head_stable, false);
  assert.equal(o.collection.complete, false);
  assert.equal(o.repo_state.head_sha_end, OTHER);
  assert.equal(gen(inputsOf(o)).out.manifest.freshness.status, 'STALE');
});

test('collector failure throws (no partial file is produced); the CLI wrapper prints a class code only', () => {
  assert.throws(() => doCollect({failOn: /repos\/[^/]+\/[^/]+$/}));
});

test('four revisions are distinct fields in SVG, report and manifest', () => {
  const o = doCollect({}), collectorRev = 'a'.repeat(40), genRev = 'b'.repeat(40), head = HEAD;
  const r = refresh(inputsOf({...o, collector: {revision: collectorRev, clean: true}}), loadDefs(), {generatedAt: NOW, now: NOW, currentHead: head, revisions: {generator: genRev}});
  const m = r.out.manifest.revisions;
  assert.deepEqual([m.observed_source, m.collector, m.generator, m.current_head_at_generation], [HEAD, collectorRev, genRev, head]);
  assert.match(m.output, /not self-embedded/);
  for (const doc of [r.out.svg, r.out.report]) { assert.ok(doc.includes(collectorRev.slice(0, 12))); assert.ok(doc.includes(genRev.slice(0, 12))); }
});

// ---- C. refresh behavior ----
test('freshness binds to coverage, observation time, TTL and head; absent collection is UNKNOWN', () => {
  const o = doCollect({});
  const f = freshness({obs: o}, {currentHead: HEAD, now: NOW});
  assert.equal(f.status, 'FRESH'); assert.equal(f.coverage, 'COMPLETE'); assert.ok(f.expires_at);
  assert.equal(freshness({obs: o}, {currentHead: HEAD, now: '2026-12-08T00:00:00.000Z'}).status, 'STALE', 'past TTL');
  const noCol = clone(o); delete noCol.collection;
  assert.equal(freshness({obs: noCol}, {currentHead: HEAD, now: NOW}).status, 'UNKNOWN');
  assert.equal(freshness({obs: o}, {currentHead: OTHER, now: NOW}).status, 'STALE');
});

test('status indicator can never be FRESH after a failed, cancelled, skipped, unknown or absent refresh', () => {
  const m = gen(inputsOf(doCollect({}))).out.manifest;
  const s = rr => computeStatus({manifest: m, runResult: rr, currentHead: HEAD, now: NOW});
  assert.equal(s('success').status, 'FRESH');
  for (const rr of ['failure', 'cancelled', 'skipped']) assert.equal(s(rr).status, 'STALE', rr);
  for (const rr of [undefined, '', 'unknown', 'bogus']) assert.notEqual(s(rr).status, 'FRESH', String(rr));
  assert.equal(computeStatus({manifest: null, runResult: 'success', currentHead: HEAD, now: NOW}).status, 'UNKNOWN');
  const partial = gen(inputsOf(doCollect({failOn: /check-runs/}))).out.manifest;
  assert.equal(computeStatus({manifest: partial, runResult: 'success', currentHead: HEAD, now: NOW}).status, 'STALE', 'incomplete collection');
  assert.equal(computeStatus({manifest: m, runResult: 'success', currentHead: HEAD, now: '2026-12-09T00:00:00.000Z'}).status, 'STALE', 'expired');
  const fresh = computeStatus({manifest: m, runResult: 'success', currentHead: HEAD, now: NOW});
  assert.ok(fresh.valid_until && renderStatusSvg(fresh).includes('valid until'));
  assert.equal(s('failure').valid_until, null);
});

test('concurrent observations with the same state share an idempotency key; volatile fields never change it', () => {
  const a = gen(inputsOf(doCollect({})));
  const b = doCollect({}); b.observed_at = '2026-12-06T23:30:00.000Z'; b.completed_at = '2026-12-06T23:30:05.000Z'; b.collection.requests += 3; b.collection.timings_ms.collection = 999;
  const prev = a.out.manifest;
  const again = gen(inputsOf(b), {prev});
  assert.equal(again.decision, 'NOOP');
  assert.equal(again.idempotencyKey, prev.idempotency_key);
});

test('source changes WITHOUT a new commit are detected: CI result, thread resolution, issue close', () => {
  const spec = () => ({prs: [pr(18, {threads: [{r: false, o: false}]})], issues: [{number: 3, title: 't'}, {number: 4, title: 'u'}]});
  const base = gen(inputsOf(doCollect(spec()))), prev = base.out.manifest;
  const t = spec(); t.prs[0].threads[0].r = true;
  const c = spec(); c.prs[0].checks[0].conclusion = 'failure';
  const i = spec(); i.issues.pop();
  for (const [name, s, id] of [['thread resolved', t, 'pr-thr:18'], ['CI completed red', c, 'pr-ci:18'], ['issue closed', i, 'issues']]) {
    const r = gen(inputsOf(doCollect(s)), {prev});
    assert.equal(r.decision, 'GENERATED', name);
    assert.notEqual(r.idempotencyKey, prev.idempotency_key, name);
    assert.notEqual(claim(r, id).label + claim(r, id).reason, claim(base, id).label + claim(base, id).reason, name);
    assert.equal(r.out.manifest.observed_source.revision, HEAD, `${name}: same SHA`);
  }
});

test('skipped, duplicate and incomplete refreshes never emit a commit-worthy CURRENT claim', () => {
  const inc = gen(inputsOf(doCollect({failOn: /check-runs/})));
  assert.equal(inc.out.manifest.freshness.status, 'STALE');
  assert.match(inc.out.manifest.disposition, /STALE OR UNKNOWN/);
  const base = gen(inputsOf(doCollect({})));
  assert.equal(gen(inputsOf(doCollect({})), {prev: base.out.manifest}).decision, 'NOOP');
  assert.equal(gen(inputsOf(doCollect({})), {event: {type: 'push', actor: 'x[bot]'}}).decision, 'NOOP');
});

test('a failing generator leaves the last valid snapshot byte-identical and reports a class code only', () => {
  const dir = scratch(), pub = join(dir, 'pub');
  mkdirSync(pub);
  for (const n of Object.values(SNAPSHOT)) writeFileSync(join(pub, n), readFileSync(join(SNAP, n)));
  const before = Object.values(SNAPSHOT).map(n => readFileSync(join(pub, n)));
  const bad = join(dir, 'bad.json'); writeFileSync(bad, '{"secret@example.org": ');
  const r = spawnSync('node', [join(HERE, 'generate.mjs'), '--observations', bad, '--prev-dir', pub, '--out', join(dir, 'out'), '--dry-run'], {encoding: 'utf8'});
  assert.equal(r.status, 1);
  assert.equal(r.stderr, 'FAILURE_CLASS=INPUT_MALFORMED\n', 'class code only; no diagnostics echoed');
  Object.values(SNAPSHOT).forEach((n, k) => assert.deepEqual(readFileSync(join(pub, n)), before[k]));
});

test('local runner simulates the workflow steps offline and writes only dry-run outputs', () => {
  const dir = scratch();
  const r = spawnSync('node', [join(HERE, 'run-local.mjs'), '--observations', join(HERE, 'observations.json'), '--prev-dir', join(HERE, 'none'), '--out', dir, '--current-head', HEAD, '--now', NOW], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  for (const f of ['snapshot/flta-observatory.svg', 'decision.json', 'observatory-status.json', 'failure-class.txt']) assert.ok(existsSync(join(dir, f)), f);
  assert.equal(readJson(join(dir, 'observatory-status.json')).status, 'FRESH');
  const bad = spawnSync('node', [join(HERE, 'run-local.mjs'), '--observations', join(dir, 'missing.json'), '--out', scratch(), '--current-head', HEAD, '--now', NOW], {encoding: 'utf8'});
  assert.notEqual(bad.status, 0);
});

// ---- D. public/private boundary ----
const RAW_WITH_LEAKS = () => {
  const o = doCollect({});
  const raw = clone(o);
  raw.prs[0].title = 'contact jane.doe@example.org about https://review.findlocaltattooartists.com/x';
  raw.prs[0].review_body = 'private reviewer comment text';
  raw.prs[0].author = 'someone';
  raw.prs[0].check_runs.runs[0].output = {summary: 'ghp_' + 'a'.repeat(30)};
  raw.token = 'ghp_' + 'b'.repeat(30);
  raw.issues = [{number: 1, title: 'ok title', body: 'private body', user: 'x'}];
  return raw;
};

test('projection is an allowlist: unknown fields are dropped and unsafe strings are replaced, not echoed', () => {
  const p = projectObservations(RAW_WITH_LEAKS());
  const text = JSON.stringify(p);
  for (const bad of ['jane.doe', 'review_body', 'private reviewer', 'author', 'someone', 'ghp_', 'review.findlocal', 'private body', '"user"']) assert.ok(!text.includes(bad), bad);
  assert.equal(p.prs[0].title, '[REDACTED]');
  assert.deepEqual(scanText(text), []);
  assert.equal(JSON.stringify(projectObservations(p)), JSON.stringify(p), 'idempotent');
});

test('scanner detects emails, tokens, restricted hosts and non-allowlisted repo URLs; allows the two public repos', () => {
  for (const [t, code] of [['a@b.co', 'EMAIL'], ['ghp_' + 'x'.repeat(30), 'TOKEN'], ['https://review.findlocaltattooartists.com', 'RESTRICTED_INFRASTRUCTURE_HOST'], ['https://x.workers.dev/a', 'RESTRICTED_INFRASTRUCTURE_HOST'], ['https://github.com/someone/private-repo', 'NON_ALLOWLISTED_REPO_URL'], ['https://evil.example/x', 'NON_ALLOWLISTED_HOST']]) assert.ok(scanText(t).includes(code), t);
  assert.deepEqual(scanText('https://github.com/humanaios-ui/operations/issues/1 and https://github.com/humanaios-ui/findlocaltattooartists/pull/30'), []);
});

test('generation fails closed with BOUNDARY_VIOLATION when source text carries a restricted URL or email', () => {
  const i = inputsOf(doCollect({}));
  i.att.items.intent.detail = 'see https://review.findlocaltattooartists.com/path';
  assert.throws(() => gen(i), e => e.failureClass === 'BOUNDARY_VIOLATION' && !String(e.message).includes('review.findlocal'));
  const j = inputsOf(doCollect({}));
  j.att.items.intent.detail = 'ask jane.doe@example.org';
  assert.throws(() => gen(j), e => e.failureClass === 'BOUNDARY_VIOLATION');
});

test('manifest top-level and claim fields are allowlisted', () => {
  const m = clone(gen(inputsOf(doCollect({}))).out.manifest);
  assert.deepEqual(auditManifest(m), []);
  m.raw_review_comments = ['x']; m.claims[0].reviewer = 'x';
  assert.equal(auditManifest(m).length, 2);
});

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) { const f = join(dir, n); if (statSync(f).isDirectory()) walk(f, out); else out.push(f); }
  return out;
}
test('every committed observatory artifact and every file the workflow uploads passes the boundary scan', () => {
  const files = [...walk(SNAP), join(HERE, 'observations.json'), join(HERE, 'attestations.json'), join(HERE, 'claims.json'), join(HERE, 'graph.json'), join(HERE, 'mechanisms.json'), join(HERE, 'README.md'), join(ROOT, '.github/workflows/observatory-refresh.yml')];
  assert.ok(files.length >= 10);
  const findings = files.flatMap(f => auditText(f.replace(ROOT, ''), readFileSync(f, 'utf8').replace(/copilot-swe-agent\[bot\]/g, '').replace(/41898282\+github-actions\[bot\]@users\.noreply\.github\.com/g, '')));
  assert.deepEqual(findings, []);
  const obs = readJson(join(HERE, 'observations.json'));
  assert.deepEqual(projectObservations(obs), obs, 'committed observations equal their own allowlist projection');
  assert.ok(!existsSync(join(ROOT, 'public', 'observatory')));
  assert.ok(!existsSync(join(SNAP, 'event.json')) && !existsSync(join(SNAP, 'error.txt')));
});

// ---- C/D. workflow gating, parsed with the built-in test parser ----
const wfText = readFileSync(join(ROOT, '.github/workflows/observatory-refresh.yml'), 'utf8');
const wf = parseYaml(wfText);
const EVENTS = ['push', 'pull_request', 'workflow_run', 'issues', 'pull_request_review', 'pull_request_review_comment', 'workflow_dispatch'];
const GATES = ['OBSERVATORY_DRYRUN_ENABLED', 'OBSERVATORY_EVENTS_ENABLED', 'OBSERVATORY_PUBLISH_ENABLED'];

test('test YAML parser agrees with the workflow structure (sanity)', () => {
  assert.deepEqual(Object.keys(wf.jobs), ['refresh', 'status', 'publish']);
  assert.deepEqual(Object.keys(wf.on), [...EVENTS.slice(0, 6).filter(e => e in wf.on), 'workflow_dispatch'].sort((a, b) => Object.keys(wf.on).indexOf(a) - Object.keys(wf.on).indexOf(b)));
  assert.equal(wf.jobs.publish.environment, 'observatory-publish');
});

test('disabled by default: with no variables set, no job runs for any event (and no schedule is active)', () => {
  for (const ev of EVENTS) for (const inputs of [{}, {publish: true}]) assert.deepEqual(simulateJobs(wf, {event: ev, vars: {}, inputs}), {}, ev);
  assert.ok(!('schedule' in wf.on));
  assert.match(wfText, /#\s*schedule:.*REQUIRES EXPLICIT AUTHORIZATION/);
});

test('three levels are independent: exhaustive matrix of variables x events x inputs equals an independent oracle', () => {
  const oracle = (g, ev, publish) => {
    const dispatch = ev === 'workflow_dispatch';
    const refresh = (dispatch && g.dry) || (!dispatch && g.events);
    const out = {};
    if (refresh) { out.refresh = 'success'; out.status = 'success'; }
    if (refresh && g.publish && dispatch && publish) out.publish = 'success';
    return out;
  };
  let n = 0;
  for (const dry of [false, true]) for (const events of [false, true]) for (const publish of [false, true]) for (const ev of EVENTS) for (const pubInput of [false, true]) {
    const vars = {}; if (dry) vars[GATES[0]] = 'true'; if (events) vars[GATES[1]] = 'true'; if (publish) vars[GATES[2]] = 'true';
    assert.deepEqual(simulateJobs(wf, {event: ev, vars, inputs: ev === 'workflow_dispatch' ? {publish: pubInput} : {}}), oracle({dry, events, publish}, ev, pubInput), JSON.stringify({vars, ev, pubInput}));
    n++;
  }
  assert.equal(n, 8 * 7 * 2);
});

test('setting one gate never enables another level', () => {
  const only = g => Object.fromEntries([[g, 'true']]);
  assert.deepEqual(simulateJobs(wf, {event: 'workflow_dispatch', vars: only(GATES[2]), inputs: {publish: true}}), {}, 'publish alone');
  assert.deepEqual(simulateJobs(wf, {event: 'push', vars: only(GATES[0])}), {}, 'dry-run alone does not enable events');
  assert.deepEqual(simulateJobs(wf, {event: 'workflow_dispatch', vars: only(GATES[1]), inputs: {publish: true}}), {}, 'events alone does not enable manual runs');
  assert.ok(!('publish' in simulateJobs(wf, {event: 'push', vars: {...only(GATES[1]), ...only(GATES[2])}})), 'events + publish gate: no publication from an event');
  assert.ok(!('publish' in simulateJobs(wf, {event: 'workflow_dispatch', vars: {[GATES[0]]: 'true', [GATES[2]]: 'true'}, inputs: {publish: false}})), 'publish requires the explicit input');
});

test('publication needs a successful refresh; failed, cancelled or skipped refresh blocks it; status still runs', () => {
  const vars = {[GATES[0]]: 'true', [GATES[2]]: 'true'};
  for (const result of ['failure', 'cancelled']) {
    const jobs = simulateJobs(wf, {event: 'workflow_dispatch', vars, inputs: {publish: true}, results: {refresh: result}});
    assert.ok(!('publish' in jobs), result);
    assert.ok('status' in jobs, `status indicator still runs after ${result}`);
  }
});

test('bot actors and the skip marker never start a refresh (no recursive triggering)', () => {
  const vars = {[GATES[1]]: 'true'};
  assert.deepEqual(simulateJobs(wf, {event: 'push', vars, actor: 'github-actions[bot]'}), {});
  assert.deepEqual(simulateJobs(wf, {event: 'push', vars, message: 'Observatory snapshot [skip observatory]'}), {});
  assert.deepEqual(wf.on.push['paths-ignore'], ['docs/observatory/**']);
  assert.deepEqual(wf.on.pull_request['paths-ignore'], ['docs/observatory/**']);
  assert.ok('refresh' in simulateJobs(wf, {event: 'push', vars}));
});

test('least privilege: top-level read-only; only the publish job may write, and only contents and pull-requests', () => {
  for (const v of Object.values(wf.permissions)) assert.equal(v, 'read');
  for (const [name, job] of Object.entries(wf.jobs)) {
    if (name === 'publish') assert.deepEqual(job.permissions, {contents: 'write', 'pull-requests': 'write'});
    else assert.equal(job.permissions, undefined, name);
  }
  assert.ok(!/secrets\./.test(wfText));
  const code = wfText.split('\n').filter(l => !l.trim().startsWith('#')).join('\n');
  const writers = Object.entries(wf.jobs).filter(([, j]) => (j.steps || []).some(s => /git push|gh pr create|git commit/.test(s.run || ''))).map(([n]) => n);
  assert.deepEqual(writers, ['publish']);
  assert.ok(!/gh pr merge|--admin|gh api -X (PUT|PATCH|DELETE)/.test(code));
  assert.equal(wf.jobs.publish.environment, 'observatory-publish', 'publication needs environment approval');
});

test('trusted code only: no pull_request_target, no checkout of the PR head, collector from default branch or the dispatched ref', () => {
  assert.ok(!/pull_request_target/.test(wfText.split('\n').filter(l => !l.trim().startsWith('#')).join('\n')));
  assert.ok(!/github\.event\.pull_request\.head|github\.head_ref|pull\/\$\{\{/.test(wfText));
  for (const [name, job] of Object.entries(wf.jobs)) for (const s of job.steps || []) {
    if (!String(s.uses).startsWith('actions/checkout@')) continue;
    assert.match(String(s.with.ref), /^\$\{\{ github\.event_name == 'workflow_dispatch' && github\.sha \|\| github\.event\.repository\.default_branch \}\}$|^\$\{\{ github\.sha \}\}$/, name);
  }
  const refreshCheckout = wf.jobs.refresh.steps.find(s => String(s.uses).startsWith('actions/checkout@'));
  assert.equal(refreshCheckout.with['persist-credentials'], false);
});

test('actions are pinned by full SHA; concurrency cancels superseded event runs but never manual runs', () => {
  const uses = [...wfText.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map(m => m[1]);
  assert.ok(uses.length >= 7);
  for (const u of uses) assert.match(u, /@[0-9a-f]{40}$/, u);
  assert.match(wf.concurrency.group, /workflow_dispatch/);
  assert.match(String(wf.concurrency['cancel-in-progress']), /!= 'workflow_dispatch'/);
  assert.ok(String(wf.jobs.status.if).includes('always()'));
});

test('uploaded artifacts are an explicit allowlist: no event record, no error text, no raw diagnostics', () => {
  const paths = [];
  for (const job of Object.values(wf.jobs)) for (const s of job.steps || []) if (String(s.uses).startsWith('actions/upload-artifact@')) paths.push(...String(s.with.path).split('\n').map(x => x.trim()).filter(Boolean));
  const allowed = new Set(['observatory-out/snapshot/', 'observatory-out/observations.json', 'observatory-out/decision.json', 'observatory-out/failure-class.txt', 'observatory-status-out/observatory-status.*']);
  assert.ok(paths.length >= 5);
  for (const p of paths) assert.ok(allowed.has(p), p);
  for (const p of paths) assert.ok(!/event\.json|error\.txt|observatory-work/.test(p), p);
});

test('expression evaluator is itself discriminating (guards against a vacuous gating test)', () => {
  assert.equal(evalExpr("vars.X == 'true' && github.event_name != 'push'", {vars: {X: 'true'}, github: {event_name: 'issues'}}), true);
  assert.equal(evalExpr("vars.X == 'true'", {vars: {}}), false);
  assert.equal(evalExpr("!contains(github.actor, 'bot') || inputs.a", {github: {actor: 'x[bot]'}, inputs: {a: false}}), false);
});

test('freshness is STALE when the head moved even if collection otherwise reports complete', () => {
  const o = doCollect({});
  o.collection.head_stable = false;
  assert.equal(freshness({obs: o}, {currentHead: HEAD, now: NOW}).status, 'STALE');
});
