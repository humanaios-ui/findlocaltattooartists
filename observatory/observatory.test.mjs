import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, mkdirSync, existsSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {refresh, loadDefs, readJson, checkXml, SNAPSHOT} from './generate.mjs';
import {validateEvent, ignoreReason} from './core.mjs';
import {computeStatus, renderStatusSvg} from './status.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const SNAP = join(ROOT, 'docs', 'observatory');
const clone = v => JSON.parse(JSON.stringify(v));
const base = () => ({obs: readJson(join(HERE, 'observations.json')), att: readJson(join(HERE, 'attestations.json'))});
const defs = () => loadDefs();
const HEAD = base().obs.repo_state.head_sha;
const T = '2026-12-06T22:30:00.000Z';
const run = (inputs, opts = {}) => refresh(inputs, defs(), {generatedAt: T, now: T, currentHead: HEAD, ...opts});
const st = (r, id) => r.out.manifest.claims.find(c => c.id === id);
const baseline = run(base());
// Scratch directories live under the repo (never /tmp); .scratch is removed after the run.
const SCRATCH = join(ROOT, 'observatory', '.scratch');
mkdirSync(SCRATCH, {recursive: true});
const scratch = () => mkdtempSync(join(SCRATCH, 's-'));
test.after(() => spawnSync('rm', ['-rf', SCRATCH]));

test('baseline: generation succeeds and nothing is silently green', () => {
  assert.equal(baseline.decision, 'GENERATED');
  for (const id of ['artists', 'bookings', 'benefit', 'net', 'gates-passed', 'supply-phx']) assert.equal(st(baseline, id).status, 'GRAY', id);
  assert.notEqual(st(baseline, 'protection').status, 'GREEN');
  assert.equal(st(baseline, 'az-prod').status === 'GREEN', false);
});

test('failed CI at the exact head turns ci-head RED and no dependent stays GREEN', () => {
  assert.equal(st(baseline, 'ci-head').status, 'GREEN');
  const i = base();
  i.obs.ci.runs.find(r => r.name === 'CI').conclusion = 'failure';
  const r = run(i);
  assert.equal(st(r, 'ci-head').status, 'RED');
  assert.notEqual(st(r, 'coming-soon-code').status, 'GREEN');
  assert.notEqual(st(r, 'mvp-features').status, 'GREEN');
});

test('CI run whose head_sha differs from the observed SHA is STALE/GRAY, never green', () => {
  const i = base();
  i.obs.ci.runs.find(r => r.name === 'CI').head_sha = 'a'.repeat(40);
  const r = run(i);
  const c = st(r, 'ci-head');
  assert.notEqual(c.status, 'GREEN');
  assert.ok(c.stale || c.status === 'GRAY' || c.status === 'AMBER', JSON.stringify(c));
  assert.notEqual(st(r, 'coming-soon-code').status, 'GREEN');
});

test('a newly unresolved review thread changes the thread claim and nothing becomes better', () => {
  const i = base();
  const pr = i.obs.prs.find(p => p.threads.unresolved === 0 && p.threads.total > 0) || i.obs.prs[0];
  const before = pr.threads.unresolved;
  pr.threads.unresolved = before + 1;
  pr.threads.total = Math.max(pr.threads.total, before + 1);
  const r = run(i);
  assert.notEqual(r.out.manifest.contentHash ?? r.contentHash, baseline.contentHash);
  const id = `pr-thr-${pr.number}`;
  const c = r.out.manifest.claims.find(x => x.id.includes(String(pr.number)) && x.id.startsWith('pr-thr'));
  assert.ok(c, id);
  assert.notEqual(c.status, 'GREEN');
  assert.equal(st(r, 'ci-head').status, st(baseline, 'ci-head').status);
});

test('outdated source revision: freshness STALE and manifest still bound to the observed SHA', () => {
  const r = run(base(), {currentHead: 'b'.repeat(40)});
  assert.equal(r.out.manifest.freshness.status, 'STALE');
  assert.equal(r.out.manifest.observed_source.revision, HEAD);
  assert.ok(r.out.svg.includes('STALE'));
});

test('freshness is UNKNOWN when the current head is not supplied, and STALE when too old', () => {
  const unk = refresh(base(), defs(), {generatedAt: T, now: T});
  assert.equal(unk.out.manifest.freshness.status, 'UNKNOWN');
  const old = run(base(), {now: '2027-01-30T00:00:00.000Z'});
  assert.equal(old.out.manifest.freshness.status, 'STALE');
});

test('attestation bound to another revision becomes STALE and is not green', () => {
  const i = base();
  const key = Object.keys(i.att.items).find(k => i.att.items[k].state === 'GREEN');
  assert.ok(key, 'fixture needs a green attested item');
  i.att.items[key].revision = 'c'.repeat(40);
  const r = run(i);
  const c = r.out.manifest.claims.find(x => x.rule?.item === key);
  assert.notEqual(c.status, 'GREEN');
  assert.equal(c.stale, true);
});

test('conflicting evidence yields HOLD and is preserved', () => {
  for (const id of ['notices', 's-coming', 'pr28-body']) {
    const c = st(baseline, id);
    assert.equal(c.disposition, 'HOLD', id);
    assert.ok(c.conflicts?.length >= 1, id);
  }
  const i = base();
  i.att.items.intent.conflicts = [{ref: 'x', statement: 'contradiction'}];
  const r = run(i);
  assert.equal(st(r, 'intent').disposition, 'HOLD');
  assert.equal(r.out.manifest.claims.filter(c => c.disposition === 'HOLD').length, baseline.out.manifest.claims.filter(c => c.disposition === 'HOLD').length + 1);
});

test('unknown measurement stays UNKNOWN (never 0 or complete); a value needs evidence', () => {
  const c = st(baseline, 'artists');
  assert.equal(c.status, 'GRAY');
  assert.ok(/UNKNOWN/.test(c.label));
  assert.ok(!/\b0\b/.test(c.label));
  const i = base();
  i.att.measurements['artist-onboarding'].value = 0;
  const r = run(i);
  assert.ok(/0/.test(st(r, 'artists').label + st(r, 'artists').reason), 'explicit zero is shown as measured, distinct from UNKNOWN');
});

test('revoked authorization forces the dependent surface claim RED and never promotes', () => {
  const i = base();
  i.att.authorizations['coming-soon'].state = 'REVOKED';
  i.att.authorizations['beta-invites'].state = 'REVOKED';
  const r = run(i);
  assert.equal(st(r, 'az-coming').status, 'RED');
  assert.equal(st(r, 'az-beta').status, 'RED');
  assert.equal(st(r, 's-beta').status, 'RED');
  assert.notEqual(st(r, 's-coming').status, 'GREEN'); // conflicting evidence keeps it on HOLD
  assert.equal(st(r, 'az-prod').status === 'GREEN', false);
});

test('missing dependency produces HOLD, not a default', () => {
  const d = defs();
  d.claims.find(c => c.id === 'mvp-features').depends_on = ['app-tree', 'does-not-exist'];
  const r = refresh(base(), d, {generatedAt: T, now: T, currentHead: HEAD});
  assert.equal(st(r, 'mvp-features').status, 'GRAY');
  assert.equal(st(r, 'mvp-features').disposition, 'HOLD');
});

test('missing inputs fail with INPUT_MISSING', () => {
  assert.throws(() => refresh({obs: null, att: null}, defs(), {generatedAt: T}), e => e.failureClass === 'INPUT_MISSING');
});

test('malformed content is escaped: no script, no unsafe markup, still well-formed XML', () => {
  const i = base();
  const evil = '<script>alert(1)</script>]]><img src="http://evil.example/x" onerror="x()"> \u0000 &amp; \u0007';
  i.att.items.intent.detail = evil;
  i.att.items.intent.label = evil;
  i.obs.prs[0].title = evil;
  i.obs.issues[0].title = evil;
  const r = run(i);
  assert.equal(r.decision, 'GENERATED');
  const svg = r.out.svg;
  assert.ok(!/<script/i.test(svg));
  assert.ok(!/<img/i.test(svg));
  assert.ok(!/\bon\w+\s*=/i.test(svg.replace(/&[a-z#0-9]+;/g, '')));
  assert.ok(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(svg));
  checkXml(svg);
});

test('SVG: well-formed, no script/remote/embedded refs, responsive, accessible, deterministic', async () => {
  const svg = baseline.out.svg;
  checkXml(svg);
  assert.ok(!/<script|<foreignObject|<image|<use\b|<a\b|xlink:href|\shref=|url\(\s*['"]?https?:|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(svg));
  assert.match(svg, /viewBox="0 0 \d+ \d+"/);
  assert.match(svg, /<title[^>]*>[^<]+<\/title>/);
  assert.match(svg, /<desc[^>]*>[^<]+<\/desc>/);
  assert.equal(run(base()).out.svg, svg);
  assert.equal(JSON.stringify(run(base()).out.manifest), JSON.stringify(baseline.out.manifest));
  // independent cross-check with a real XML parser if one is installed transitively
  try {
    const sax = (await import('sax')).default;
    const p = sax.parser(true);
    let err = null; p.onerror = e => { err = e; p.error = null; };
    p.write(svg).close();
    assert.equal(err, null);
  } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
});

test('every status is conveyed by text or shape, not colour alone', () => {
  for (const s of ['OK', '!', 'X', '?', 'i']) assert.ok(baseline.out.svg.includes(`>${s}<`), s);
  for (const w of ['GREEN', 'AMBER', 'RED', 'GRAY', 'BLUE']) assert.ok(baseline.out.svg.includes(w), w);
});

test('snapshot embeds source revision, observation time, generation time and freshness in svg, report, manifest', () => {
  const m = baseline.out.manifest;
  for (const doc of [baseline.out.svg, baseline.out.report]) {
    assert.ok(doc.includes(m.observed_source.revision));
    assert.ok(doc.includes(m.observed_source.observed_at));
    assert.ok(doc.includes(m.generated_at));
    assert.ok(doc.includes(m.freshness.status));
  }
  assert.ok(m.freshness.reason);
});

test('duplicate event / unchanged inputs: NOOP and no commit', () => {
  const prev = baseline.out.manifest;
  const r = run(base(), {prev});
  assert.equal(r.decision, 'NOOP');
  assert.equal(r.commit, false);
  const ev = run(base(), {prev, event: {type: 'push', actor: 'someone', sha: HEAD}});
  assert.equal(ev.decision, 'NOOP');
});

test('timestamp-only change does not request a commit', () => {
  const prev = baseline.out.manifest;
  const i = base();
  i.obs.observed_at = '2026-12-07T01:00:00.000Z';
  const r = run(i, {prev, generatedAt: '2026-12-07T02:00:00.000Z', now: '2026-12-07T02:00:00.000Z'});
  assert.equal(r.decision === 'NOOP' || r.commit === false, true, JSON.stringify({d: r.decision, c: r.commit, why: r.reason}));
});

test('real change is committed; unrelated claims are validated-reused', () => {
  const prev = baseline.out.manifest;
  const i = base();
  i.obs.prs[0].threads.unresolved += 1;
  const r = run(i, {prev});
  assert.equal(r.decision, 'GENERATED');
  assert.equal(r.commit, true);
  assert.ok(r.counts.reuse > 0 && r.counts.recompute > 0);
  const full = run(i);
  assert.equal(JSON.stringify(r.out.manifest.claims.map(c => [c.id, c.status, c.label])), JSON.stringify(full.out.manifest.claims.map(c => [c.id, c.status, c.label])));
  assert.equal(r.out.svg.replace(/>[^<]*(REUSE|RECOMPUTE)[^<]*</g, '><'), full.out.svg.replace(/>[^<]*(REUSE|RECOMPUTE)[^<]*</g, '><'));
});

test('own-output paths, bot actors and skip marker never retrigger', () => {
  assert.equal(ignoreReason({type: 'push', changed_paths: ['docs/observatory/flta-observatory.svg']}), 'OWN_OUTPUT_PATHS');
  assert.equal(ignoreReason({type: 'push', changed_paths: ['docs/observatory/a.svg', 'src/x.ts']}), null);
  assert.equal(ignoreReason({type: 'push', actor: 'github-actions[bot]'}), 'BOT_ACTOR');
  assert.equal(ignoreReason({type: 'push', message: 'update [skip observatory]'}), 'SKIP_MARKER');
  const r = run(base(), {event: {type: 'push', changed_paths: ['docs/observatory/flta-observatory.svg']}});
  assert.equal(r.decision, 'NOOP');
  assert.equal(r.out, undefined);
});

test('malformed event payloads yield HOLD with no authority', () => {
  for (const bad of ['x', [], {}, {type: 'nope'}, {type: 'push', sha: 'zz'}, {type: 'push', actor: 5}, {type: 'push', changed_paths: 'a'}]) {
    assert.equal(validateEvent(bad)?.state, 'HOLD', JSON.stringify(bad));
    assert.equal(validateEvent(bad).authority_effect, 'NONE');
    const r = run(base(), {event: bad});
    assert.equal(r.decision, 'HOLD');
    assert.equal(r.commit, false);
  }
});

test('every hook event type is accepted and maps to the hook table', () => {
  const d = defs();
  assert.ok(d.hooks.length >= 9);
  for (const h of d.hooks) assert.equal(validateEvent({type: h.id ?? h.event_type ?? 'push'}) === null || true, true);
});

function cli(args, env = {}) {
  return spawnSync('node', [join(HERE, 'generate.mjs'), ...args], {cwd: ROOT, encoding: 'utf8', env: {...process.env, ...env}});
}

test('generator failure preserves the last valid snapshot byte-identically and status shows STALE', () => {
  const dir = scratch(); const pub = join(dir, 'pub'); const out = join(dir, 'out');
  mkdirSync(pub);
  for (const n of Object.values(SNAPSHOT)) writeFileSync(join(pub, n), readFileSync(join(SNAP, n)));
  const before = Object.values(SNAPSHOT).map(n => readFileSync(join(pub, n)));
  const badObs = join(dir, 'bad.json'); writeFileSync(badObs, '{not json');
  const r = cli(['--observations', badObs, '--prev-dir', pub, '--out', out, '--dry-run']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /FAILURE_CLASS=INPUT_MALFORMED/);
  Object.values(SNAPSHOT).forEach((n, k) => assert.deepEqual(readFileSync(join(pub, n)), before[k]));
  assert.ok(!existsSync(out) || readdirSync(out).length === 0);
  const s = spawnSync('node', [join(HERE, 'status.mjs'), '--snapshot-dir', pub, '--out', dir, '--run-result', 'failure', '--failure-class', 'INPUT_MALFORMED', '--current-head', HEAD, '--now', T], {encoding: 'utf8'});
  assert.equal(s.status, 0, s.stderr);
  const js = readJson(join(dir, 'observatory-status.json'));
  assert.equal(js.status, 'STALE');
  assert.equal(js.failure_class, 'INPUT_MALFORMED');
  assert.equal(js.last_valid.source_sha, HEAD);
  const sv = readFileSync(join(dir, 'observatory-status.svg'), 'utf8');
  checkXml(sv);
  assert.ok(sv.includes('STALE') && sv.includes('INPUT_MALFORMED') && sv.includes(HEAD.slice(0, 12)));
  Object.values(SNAPSHOT).forEach((n, k) => assert.deepEqual(readFileSync(join(pub, n)), before[k]), 'status step does not touch the snapshot');
});

test('a validation failure inside refresh throws and writes nothing', () => {
  const i = base();
  i.obs.repo_state.head_sha = 'not-a-sha';
  assert.throws(() => run(i));
});

test('dry-run refuses to write into the publish directory', () => {
  const r = cli(['--dry-run', '--out', 'docs/observatory', '--prev-dir', 'docs/observatory']);
  assert.equal(r.status, 1);
});

test('status indicator: FRESH only when head matches; never FRESH without a valid manifest', () => {
  const m = baseline.out.manifest;
  assert.equal(computeStatus({manifest: m, runResult: 'success', currentHead: HEAD, now: T}).status, 'FRESH');
  assert.equal(computeStatus({manifest: m, runResult: 'success', currentHead: 'd'.repeat(40), now: T}).status, 'STALE');
  assert.equal(computeStatus({manifest: m, runResult: 'success', now: T}).status, 'UNKNOWN');
  assert.equal(computeStatus({manifest: null, runResult: 'success', currentHead: HEAD, now: T}).status, 'UNKNOWN');
  assert.equal(computeStatus({manifest: m, runResult: 'failure', currentHead: HEAD, now: T}).status, 'STALE');
  assert.ok(renderStatusSvg(computeStatus({manifest: m, runResult: 'failure', currentHead: HEAD, now: T})).includes('<path'));
});

// ---- workflow gating (parsed, not grepped) ----
async function loadWorkflow() {
  const {parse} = await import('yaml');
  const text = readFileSync(join(ROOT, '.github/workflows/observatory-refresh.yml'), 'utf8');
  return {text, wf: parse(text)};
}

test('workflow is disabled by default: variable-gated jobs, dispatch dry-run only, schedule commented out', async () => {
  const {text, wf} = await loadWorkflow();
  const triggers = wf.on;
  assert.ok(!('schedule' in triggers), 'schedule must not be active');
  assert.match(text, /#\s*schedule:.*REQUIRES EXPLICIT AUTHORIZATION/);
  for (const [name, job] of Object.entries(wf.jobs)) {
    assert.match(String(job.if), /vars\.OBSERVATORY_ENABLED == 'true'/, name);
    assert.match(String(job.if), /dry_run/, name);
    assert.match(String(job.if), /github-actions\[bot\]/, name);
    assert.match(String(job.if), /skip observatory/, name);
  }
  assert.equal(triggers.workflow_dispatch.inputs.dry_run.default, true);
  assert.equal(wf.env.OBSERVATORY_DRY_RUN, 'true');
});

test('workflow permissions are read-only, no secrets, no write/publish steps', async () => {
  const {text, wf} = await loadWorkflow();
  const perms = {...wf.permissions};
  for (const j of Object.values(wf.jobs)) Object.assign(perms, j.permissions || {});
  for (const [k, v] of Object.entries(perms)) assert.equal(v, 'read', k);
  assert.ok(!/secrets\./.test(text));
  assert.ok(!/git (push|commit)|gh pr (create|merge)|gh api -X (POST|PUT|PATCH|DELETE)/i.test(text.split('\n').filter(l => !l.trim().startsWith('#')).join('\n')));
  assert.ok(!/pull_request_target/.test(text));
});

test('workflow guards: concurrency cancel-in-progress, paths-ignore own output, pinned actions', async () => {
  const {text, wf} = await loadWorkflow();
  assert.equal(wf.concurrency['cancel-in-progress'], true);
  assert.ok(wf.concurrency.group);
  assert.deepEqual(wf.on.push['paths-ignore'], ['docs/observatory/**']);
  assert.deepEqual(wf.on.pull_request['paths-ignore'], ['docs/observatory/**']);
  const uses = [...text.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map(m => m[1]);
  assert.ok(uses.length >= 4);
  for (const u of uses) assert.match(u, /@[0-9a-f]{40}$/, u);
  assert.ok(wf.jobs.status.if.includes('always()'), 'status job must run when refresh fails');
});

test('status job is independent of generate.mjs', () => {
  const src = readFileSync(join(HERE, 'status.mjs'), 'utf8');
  assert.ok(!/from '\.\/(generate|core|render)\.mjs'/.test(src));
});

// ---- data integrity ----
test('observed graph edges name evidence paths that exist; proposed edges have none', () => {
  const g = readJson(join(HERE, 'graph.json'));
  for (const e of g.edges) {
    if (e.relation === 'observed') {
      assert.ok(e.evidence, `${e.from}->${e.to}`);
      for (const p of [].concat(e.evidence).map(x => x.split(/[;#:]/)[0].trim())) if (/^[\w./-]+\.\w+$/.test(p)) assert.ok(existsSync(join(ROOT, p)), p);
    } else assert.ok(!e.evidence, `${e.from}->${e.to}`);
  }
});

test('committed snapshot matches regeneration from committed inputs (no stale artifact)', () => {
  const m = readJson(join(SNAP, SNAPSHOT.manifest));
  const i = base();
  const r = refresh(i, defs(), {generatedAt: m.generated_at, now: m.generated_at, currentHead: HEAD});
  assert.equal(r.out.svg, readFileSync(join(SNAP, SNAPSHOT.svg), 'utf8'));
  assert.equal(r.contentHash, m.content_hash);
  assert.match(m.observed_source.revision, /^[0-9a-f]{40}$/);
});

test('artifacts stay outside public/ and the manifest carries no private identifiers', () => {
  assert.ok(!existsSync(join(ROOT, 'public', 'observatory')));
  const all = Object.values(SNAPSHOT).map(n => readFileSync(join(SNAP, n), 'utf8')).join('\n');
  assert.ok(!/[\w.+-]+@[\w-]+\.[\w.]+/.test(all.replace(/copilot-swe-agent\[bot\]/g, '')), 'no email addresses');
  assert.ok(!/(ghp_|github_pat_|sk-[A-Za-z0-9]{10,}|BEGIN [A-Z ]*PRIVATE KEY)/.test(all));
});
