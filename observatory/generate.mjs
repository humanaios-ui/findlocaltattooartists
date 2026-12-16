// Orchestration: event guard -> plan -> evaluate -> render -> validate -> (optionally) write. Failure never touches the last valid snapshot.
import {readFileSync, writeFileSync, renameSync, existsSync, mkdirSync} from 'node:fs';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {GENERATOR_VERSION, STATUSES, RANK, ObservatoryError, validateEvent, ignoreReason, evaluateAll, freshness, inputHash, sha256, canonical} from './core.mjs';
import {auditManifest, auditText} from './boundary.mjs';
import {renderSvg, renderReport, buildManifest, contentHashOf} from './render.mjs';

export const SNAPSHOT = {svg: 'flta-observatory.svg', report: 'flta-observatory.md', manifest: 'flta-observatory.manifest.json'};
const HERE = dirname(fileURLToPath(import.meta.url));
const HEX40 = /^[0-9a-f]{40}$/;

export function checkXml(xml) {
  if (/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD]/u.test(xml)) throw new Error('invalid XML character');
  const body = xml.replace(/^<\?xml[^>]*\?>\s*/, '');
  const stack = []; let i = 0, root = 0;
  while (i < body.length) {
    if (body[i] !== '<') {
      const j = body.indexOf('<', i), text = body.slice(i, j < 0 ? body.length : j);
      if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(text) || (stack.length === 0 && text.trim())) throw new Error('bad text or entity');
      i = j < 0 ? body.length : j; continue;
    }
    const m = /^<(\/)?([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/)?>/.exec(body.slice(i));
    if (!m) throw new Error(`malformed tag near ${i}`);
    for (const a of m[3].matchAll(/="([^"]*)"/g)) if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(a[1])) throw new Error('bad attribute entity');
    if (m[1]) { if (stack.pop() !== m[2]) throw new Error(`mismatched </${m[2]}>`); }
    else { if (!stack.length) root++; if (!m[4]) stack.push(m[2]); }
    i += m[0].length;
  }
  if (stack.length || root !== 1) throw new Error('unbalanced document');
}

const UNSAFE = [/<script/i, /<foreignObject/i, /<image/i, /<iframe/i, /<a[\s>]/i, /\son[a-z]+\s*=/i, /javascript:/i, /(?:xlink:)?href\s*=/i, /url\(\s*['"]?(?:https?:)?\/\//i, /@import/i, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/i, /<!ENTITY/i, /<!DOCTYPE/i];

export function validateOutputs(out, prev) {
  checkXml(out.svg);
  for (const re of UNSAFE) if (re.test(out.svg)) throw new ObservatoryError('VALIDATION_FAILED', `unsafe SVG pattern ${re}`);
  const m = out.manifest;
  if (!HEX40.test(m.observed_source.revision || '')) throw new ObservatoryError('VALIDATION_FAILED', 'manifest lacks observed SHA');
  for (const c of m.claims) {
    if (!STATUSES.includes(c.status)) throw new ObservatoryError('VALIDATION_FAILED', `bad status ${c.id}`);
    if (c.status === 'GREEN' && (c.stale || c.hold)) throw new ObservatoryError('VALIDATION_FAILED', `green stale/hold ${c.id}`);
    if (c.status === 'GREEN' && !c.sources?.length) throw new ObservatoryError('VALIDATION_FAILED', `green without source ${c.id}`);
  }
  const leaks = [...auditManifest(m), ...auditText('svg', out.svg), ...auditText('report', out.report), ...auditText('manifest', JSON.stringify(m))];
  if (leaks.length) throw new ObservatoryError('BOUNDARY_VIOLATION', 'output failed the public boundary scan');
  if (prev?.claims) {
    const pm = new Map(prev.claims.map(c => [c.id, c]));
    for (const c of m.claims) {
      const p = pm.get(c.id);
      if (p && p.fingerprint === c.fingerprint && p.status !== c.status) throw new ObservatoryError('VALIDATION_FAILED', `status changed without input change ${c.id}`);
    }
  }
  if (!out.svg.includes(m.observed_source.revision) || !out.report.includes(m.observed_source.revision) || !out.svg.includes(m.freshness.status)) throw new ObservatoryError('VALIDATION_FAILED', 'snapshot lacks embedded revision/freshness');
}

// Returns {decision, ...}. decision: HOLD (bad event) | NOOP (ignored, duplicate or unchanged) | GENERATED.
export function refresh(inputs, defsIn, opts = {}) {
  const {event = null, prev = null, generatedAt, currentHead, now, metrics = {}, revisions = {}} = opts;
  const defs = {...defsIn};
  if (event) {
    const bad = validateEvent(event);
    if (bad) return {decision: 'HOLD', reason: bad.reason, commit: false};
    const ig = ignoreReason(event);
    if (ig) return {decision: 'NOOP', reason: ig, commit: false};
  }
  if (!inputs?.obs || !inputs?.att || !defs.claims || !defs.graph) throw new ObservatoryError('INPUT_MISSING', 'inputs or definitions missing');
  const t0 = Date.now();
  const inHash = inputHash(inputs, {claims: defs.claims, graph: defs.graph, ladder: defs.ladder, actions: defs.actions, hooks: defs.hooks, surfaces: defs.surfaces, mechanisms: defs.mechanisms});
  const key = `${inputs.obs.repo_state?.head_sha}:${inHash}`;
  if (prev && prev.idempotency_key === key && prev.generator_version === GENERATOR_VERSION) return {decision: 'NOOP', reason: 'DUPLICATE_OR_UNCHANGED_INPUTS', idempotencyKey: key, commit: false};
  const fresh = freshness(inputs, {currentHead, now: now ?? generatedAt});
  const results = evaluateAll(inputs, defs, {prev, event});
  const contentHash = contentHashOf(results, inputs, fresh, inHash);
  const meta = {generatedAt, idempotencyKey: key, inputHash: inHash, contentHash, metrics, revisions: {generator: revisions.generator ?? null, currentHead: currentHead ?? null}};
  const out = {svg: renderSvg(results, defs, inputs, fresh, meta), report: renderReport(results, defs, inputs, fresh, meta), manifest: buildManifest(results, defs, inputs, fresh, meta)};
  validateOutputs(out, prev);
  const commit = !prev || prev.content_hash !== contentHash;
  const counts = {recompute: results.filter(r => r.disposition === 'RECOMPUTE').length, reuse: results.filter(r => r.disposition === 'REUSE').length, hold: results.filter(r => r.disposition === 'HOLD').length};
  return {decision: 'GENERATED', commit, reason: commit ? 'CONTENT_CHANGED' : 'CONTENT_HASH_UNCHANGED', out, idempotencyKey: key, contentHash, counts, ms: Date.now() - t0};
}

export function writeSnapshot(dir, out) {
  mkdirSync(dir, {recursive: true});
  const files = {[SNAPSHOT.svg]: out.svg, [SNAPSHOT.report]: out.report.endsWith('\n') ? out.report : out.report + '\n', [SNAPSHOT.manifest]: JSON.stringify(out.manifest, null, 2) + '\n'};
  for (const [n, c] of Object.entries(files)) writeFileSync(join(dir, n + '.new'), c);
  for (const n of Object.keys(files)) renameSync(join(dir, n + '.new'), join(dir, n));
}

export const readJson = f => JSON.parse(readFileSync(f, 'utf8'));
export function loadDefs(dir = HERE) { return {...readJson(join(dir, 'claims.json')), graph: readJson(join(dir, 'graph.json')), mechanisms: readJson(join(dir, 'mechanisms.json'))}; }

function arg(name, d) { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : d; }

if (import.meta.url === `file://${process.argv[1]}`) {
  const outDir = arg('out', 'docs/observatory');
  const dry = process.argv.includes('--dry-run');
  const t = Date.now();
  try {
    const inputs = {obs: readJson(arg('observations', join(HERE, 'observations.json'))), att: readJson(arg('attestations', join(HERE, 'attestations.json')))};
    const publishDir = arg('prev-dir', 'docs/observatory');
    if (dry && resolve(outDir) === resolve(publishDir)) throw new ObservatoryError('INPUT_MALFORMED', 'dry-run must not write to the publish directory');
    const prevPath = join(publishDir, SNAPSHOT.manifest);
    const prev = existsSync(prevPath) ? readJson(prevPath) : null;
    const event = arg('event') ? readJson(arg('event')) : null;
    const generatedAt = arg('generated-at', new Date().toISOString());
    const full = refresh(inputs, loadDefs(), {event, prev: null, generatedAt, currentHead: arg('current-head', inputs.obs.repo_state?.head_sha), now: generatedAt, revisions: {generator: arg('generator-revision', null)}});
    const r = refresh(inputs, loadDefs(), {event, prev, generatedAt, currentHead: arg('current-head', inputs.obs.repo_state?.head_sha), now: generatedAt, revisions: {generator: arg('generator-revision', null)},
      metrics: {generation_ms: Date.now() - t, full_regeneration_ms: full.ms ?? null, selective_regeneration_ms: null, node: process.version}});
    if (r.decision === 'GENERATED') {
      const selectiveMs = r.ms;
      r.out.manifest.run_metrics = {...r.out.manifest.run_metrics, selective_regeneration_ms: selectiveMs, claims_recomputed: r.counts.recompute, claims_reused: r.counts.reuse, claims_held: r.counts.hold};
    }
    console.log(JSON.stringify({decision: r.decision, reason: r.reason, commit: r.commit, counts: r.counts, ms: r.ms}));
    if (r.decision === 'GENERATED' && (dry || r.commit)) writeSnapshot(outDir, r.out);
    process.exitCode = r.decision === 'HOLD' ? 3 : 0;
  } catch (e) {
    console.error(`FAILURE_CLASS=${e.failureClass || (e instanceof SyntaxError ? 'INPUT_MALFORMED' : 'GENERATION_ERROR')}`);
    process.exitCode = 1;
  }
}
