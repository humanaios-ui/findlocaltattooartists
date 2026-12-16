// Deterministic evidence evaluation and refresh planning. Pure functions: no clock, network or filesystem access.
import {createHash} from 'node:crypto';

export const GENERATOR_VERSION = 'observatory-e0/2';
export const STATUSES = ['GREEN', 'AMBER', 'RED', 'GRAY', 'BLUE'];
export const RANK = {GREEN: 0, BLUE: 1, AMBER: 2, GRAY: 3, RED: 4};
export const CHAIN = ['intention', 'requirements', 'resources', 'tasks', 'implementation', 'tests', 'findings', 'outcomes'];
export const OWN_OUTPUT_PREFIX = 'docs/observatory/';
const VERIFIED = new Set(['tree-inspection', 'local-run', 'hosted-ci', 'independent', 'human']);
const SHA = /^[0-9a-f]{40}$/;

export class ObservatoryError extends Error {
  constructor(cls, message) { super(message); this.failureClass = cls; }
}

export const sha256 = s => createHash('sha256').update(s).digest('hex');
export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v === undefined ? null : v);
}
// Volatile fields never count as a change: observation time and run ids.
const stable = v => JSON.parse(canonical(v), (k, x) => (['observed_at', 'completed_at', 'run_id', 'timings_ms', 'requests'].includes(k) ? undefined : x));

const EVENT_KINDS = {
  push: ['repo', 'ci', 'docs', 'tests', 'resources', 'authorizations', 'experiments', 'outcomes'],
  pull_request: ['prs'], workflow_run: ['ci', 'prs'], issues: ['issues'],
  pull_request_review: ['prs'], pull_request_review_comment: ['prs'],
  schedule: 'ALL', workflow_dispatch: 'ALL',
};
export const EVENT_TYPES = Object.keys(EVENT_KINDS);
const HOLD_EVENT = reason => ({state: 'HOLD', reason, authority_effect: 'NONE', accepted: false, dispatch: false});

export function validateEvent(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return HOLD_EVENT('MALFORMED_EVENT');
  if (typeof e.type !== 'string' || !Object.hasOwn(EVENT_KINDS, e.type)) return HOLD_EVENT('UNKNOWN_EVENT_TYPE');
  if (e.sha !== undefined && !(typeof e.sha === 'string' && SHA.test(e.sha))) return HOLD_EVENT('MALFORMED_SHA');
  if (e.actor !== undefined && typeof e.actor !== 'string') return HOLD_EVENT('MALFORMED_ACTOR');
  if (e.message !== undefined && typeof e.message !== 'string') return HOLD_EVENT('MALFORMED_MESSAGE');
  if (e.changed_paths !== undefined && !(Array.isArray(e.changed_paths) && e.changed_paths.every(p => typeof p === 'string'))) return HOLD_EVENT('MALFORMED_PATHS');
  return null;
}

// Own-output events must never retrigger a refresh (the workflow mirrors this with paths-ignore).
export function ignoreReason(e) {
  if (typeof e.actor === 'string' && /\[bot\]$/.test(e.actor)) return 'BOT_ACTOR';
  if (typeof e.message === 'string' && /\[skip observatory\]/i.test(e.message)) return 'SKIP_MARKER';
  const paths = e.changed_paths;
  if (Array.isArray(paths) && paths.length > 0 && paths.every(p => p.startsWith(OWN_OUTPUT_PREFIX))) return 'OWN_OUTPUT_PATHS';
  return null;
}

export function expandClaims(defs, obs) {
  const out = [];
  for (const c of defs.claims) {
    if (c.template !== 'pr') { out.push(c); continue; }
    for (const pr of obs.prs || []) {
      const n = pr.number;
      out.push({...c, id: `${c.id}:${n}`, short: c.short.replace('#{n}', `#${n}`), text: c.text.replace('#{n}', `#${n}`), pr: n, template: undefined});
    }
  }
  return out;
}

export function claimKind(c, att) {
  const t = c.rule.type;
  if (t === 'ci_workflows' || t === 'workflow_failure') return 'ci';
  if (t === 'branch_protection') return 'repo';
  if (t === 'pr_ci' || t === 'pr_threads' || t === 'prs_open') return 'prs';
  if (t === 'issues_open') return 'issues';
  if (t === 'authorization') return 'authorizations';
  if (t === 'measurement') return att.measurements?.[c.rule.key]?.kind || 'outcomes';
  return att.items?.[c.rule.item]?.kind || 'docs';
}

const R = (status, label, extra = {}) => ({status, label, stale: false, hold: false, reason: '', conflicts: [], sources: [], ...extra});
const hold = (reason, extra) => R('GRAY', 'HOLD', {hold: true, reason, ...extra});
const unknown = (reason, extra) => R('GRAY', 'UNKNOWN', {reason, ...extra});
const stale = (reason, extra) => R('GRAY', 'STALE', {stale: true, reason, ...extra});

function apiSource(inputs, ref, cls = 'github-api') {
  return {repo: inputs.obs.repo, ref, revision: inputs.obs.repo_state?.head_sha ?? null, observed_at: inputs.obs.observed_at ?? null, classification: cls, verification: 'hosted-ci'};
}

function evalCiWorkflows(c, inputs) {
  const head = inputs.obs.repo_state?.head_sha, ci = inputs.obs.ci;
  const src = [apiSource(inputs, 'actions/runs?head_sha=<observed head>')];
  if (!SHA.test(head || '') || !ci || !Array.isArray(ci.runs)) return unknown('No exact-head CI observation.', {sources: src});
  if (ci.head_sha !== head) return stale(`CI observation is for ${String(ci.head_sha).slice(0, 7)}, not observed head ${head.slice(0, 7)}.`, {sources: src});
  const wc = inputs.obs.collection?.collections?.workflow_runs;
  const bad = [], failed = [], pending = [], missing = [], conflicting = [], mismatched = [];
  for (const name of c.rule.names) {
    const rs = ci.runs.filter(r => r.name === name);
    if (!rs.length) { missing.push(name); continue; }
    if (rs.some(r => r.head_sha !== head)) { mismatched.push(name); continue; }
    const ok = rs.some(r => r.conclusion === 'success'), no = rs.some(r => r.conclusion === 'failure' || r.conclusion === 'timed_out' || r.conclusion === 'cancelled');
    if (ok && no) conflicting.push(name);
    else if (no) failed.push(name);
    else if (rs.some(r => r.conclusion !== 'success')) pending.push(name);
    else bad.push(name);
  }
  const total = c.rule.names.length, passed = bad.length;
  const detail = `${passed}/${total} named workflows succeeded on the exact head`;
  if (mismatched.length) return stale(`Run head SHA differs from observed head for: ${mismatched.join(', ')}.`, {sources: src});
  if (conflicting.length) return hold(`Conflicting runs at the same SHA for: ${conflicting.join(', ')}.`, {sources: src, conflicts: conflicting.map(n => ({source: `workflow ${n}`, value: 'success and failure both recorded'}))});
  if (failed.length) return R('RED', 'FAILED', {reason: `${detail}; failed: ${failed.join(', ')}.`, sources: src});
  if (missing.length && !(wc && wc.complete === false)) return unknown(`${detail}; no run found for: ${missing.join(', ')}.`, {sources: src});
  if (wc && wc.complete === false) return R('AMBER', 'PARTIAL', {reason: `${detail}; only ${wc.inspected} of ${wc.total_available} workflow runs inspected.`, sources: src});
  if (pending.length) return R('AMBER', 'PENDING', {reason: `${detail}; not complete: ${pending.join(', ')}.`, sources: src});
  return R('GREEN', 'HOSTED CI PASS', {reason: `${detail}. Passing CI is not release acceptance.`, sources: src});
}

function evalClaim(c, inputs) {
  const {obs, att} = inputs, rule = c.rule, head = obs.repo_state?.head_sha;
  switch (rule.type) {
    case 'ci_workflows': return evalCiWorkflows(c, inputs);
    case 'workflow_failure': {
      const src = [apiSource(inputs, `actions/runs: ${rule.name}`)];
      const rs = (obs.ci?.runs || []).filter(r => r.name === rule.name);
      if (obs.ci?.head_sha !== head || !SHA.test(head || '')) return stale('CI observation does not match observed head.', {sources: src});
      if (!rs.length) return unknown('No such run at the observed head.', {sources: src});
      if (rs.some(r => r.head_sha !== head)) return stale('Run head SHA differs from observed head.', {sources: src});
      if (rs.some(r => r.conclusion === 'failure')) return R('RED', 'FAILED', {reason: `${rule.name}: failure observed at the exact head.`, sources: src});
      return rs.every(r => r.conclusion === 'success') ? R('GREEN', 'PASSED', {sources: src}) : R('AMBER', 'PENDING', {sources: src});
    }
    case 'branch_protection': {
      const p = obs.repo_state?.branch_protected, src = [apiSource(inputs, 'branches/<default>#protected')];
      if (p === false) return R('RED', 'UNPROTECTED', {reason: 'GitHub API reports the default branch unprotected.', sources: src});
      if (p === true) return R('GREEN', 'PROTECTED', {reason: 'Protection exists; required checks not inspected.', sources: src});
      return unknown('Protection state not observed.', {sources: src});
    }
    case 'prs_open': {
      const n = Array.isArray(obs.prs) ? obs.prs.length : null;
      const pc = obs.collection?.collections?.prs;
      if (n !== null && pc && pc.complete === false) return R('AMBER', `≥${n} OPEN (PARTIAL)`, {reason: `Inspected ${pc.inspected} of ${pc.total_available} open pull requests; ${pc.omitted} omitted, ${pc.inaccessible} inaccessible.`, sources: [apiSource(inputs, 'pulls?state=open')]});
      return n === null ? unknown('Pull requests not observed.') : R('BLUE', `${n} OPEN`, {reason: `${n} open pull requests: ${obs.prs.map(p => '#' + p.number).join(', ') || 'none'}.`, sources: [apiSource(inputs, 'pulls?state=open')]});
    }
    case 'issues_open': {
      const n = Array.isArray(obs.issues) ? obs.issues.length : null;
      const ic = obs.collection?.collections?.issues;
      if (n !== null && ic && ic.complete === false) return R('AMBER', `≥${n} OPEN (PARTIAL)`, {reason: `Inspected ${ic.inspected} of ${ic.total_available} open issues; ${ic.omitted} omitted, ${ic.inaccessible} inaccessible.`, sources: [apiSource(inputs, 'issues?state=open')]});
      return n === null ? unknown('Issues not observed.') : R('BLUE', `${n} OPEN`, {reason: `${n} open issues: ${obs.issues.map(p => '#' + p.number).join(', ') || 'none'}.`, sources: [apiSource(inputs, 'issues?state=open')]});
    }
    case 'pr_ci': case 'pr_threads': {
      const pr = (obs.prs || []).find(p => p.number === c.pr);
      const src = [{repo: obs.repo, ref: `pull/${c.pr}`, revision: pr?.head_sha ?? null, observed_at: obs.observed_at ?? null, classification: 'github-api', verification: rule.type === 'pr_ci' ? 'hosted-ci' : 'none'}];
      if (!pr || !SHA.test(pr.head_sha || '')) return unknown('PR not observed.', {sources: src});
      if (rule.type === 'pr_ci') {
        const cr = pr.check_runs;
        if (!cr || !Array.isArray(cr.runs)) return unknown('Check runs not observed for this PR head.', {sources: src});
        if (!cr.runs.length) return unknown('No check runs recorded for this head.', {sources: src});
        const wrong = cr.runs.filter(k => k.head_sha !== pr.head_sha);
        if (wrong.length) return stale(`${wrong.length} check run(s) carry their own head_sha that differs from PR head ${pr.head_sha.slice(0, 7)}.`, {sources: src});
        const FAIL = ['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'STARTUP_FAILURE', 'ACTION_REQUIRED'];
        const bad = cr.runs.filter(k => FAIL.includes(String(k.conclusion).toUpperCase()));
        const cs = pr.combined_status;
        const conflicts = [];
        if (bad.length && cs?.state === 'success') conflicts.push({source: 'combined commit status', value: 'success while a check run failed'});
        if (bad.length) return R('RED', 'CHECK FAILED', {reason: `Head ${pr.head_sha.slice(0, 7)}: ${bad.map(k => `${k.name}=${k.conclusion}`).join(', ')}.${cs ? ` Combined status: ${cs.state}.` : ''}`, conflicts, sources: src});
        if (cr.complete === false) return R('AMBER', 'PARTIAL', {reason: `Only ${cr.inspected} of ${cr.total_available} check runs inspected; cannot claim all passed.`, sources: src});
        const open = cr.runs.filter(k => !['SUCCESS', 'NEUTRAL', 'SKIPPED'].includes(String(k.conclusion).toUpperCase()));
        if (open.length) return R('AMBER', 'PENDING', {reason: `Not complete: ${open.map(k => k.name).join(', ')}.`, sources: src});
        return R('GREEN', 'CI PASS AT HEAD', {reason: `Head ${pr.head_sha.slice(0, 7)}: ${cr.runs.length} check runs (own head_sha verified) succeeded or neutral. Not review acceptance.`, sources: src});
      }
      const t = pr.threads;
      if (!t || typeof t.unresolved !== 'number') return unknown('Review threads not observed.', {sources: src});
      const tot = t.total_available;
      if (t.unresolved > 0) return R('AMBER', `${t.complete ? '' : '≥'}${t.unresolved} UNRESOLVED`, {reason: `${t.unresolved} unresolved (${t.unresolved_outdated} of them outdated) of ${tot} review threads; ${t.outdated} outdated in total; inspected ${t.inspected}; decision ${pr.review_decision}.`, sources: src});
      if (t.complete === false) return unknown(`Only ${t.inspected} of ${tot} threads inspected; unresolved count is a lower bound.`, {sources: src});
      if (pr.review_decision === 'CHANGES_REQUESTED') return R('AMBER', 'CHANGES REQUESTED', {reason: `0 unresolved threads but decision is CHANGES_REQUESTED.`, sources: src});
      if (pr.review_decision === 'APPROVED') return R('GREEN', 'APPROVED', {reason: '0 unresolved threads and an approving review.', sources: src});
      return R('AMBER', 'AWAITING REVIEW', {reason: `0 of ${tot} threads unresolved; no approving review (${pr.review_decision}).`, sources: src});
    }
    case 'measurement': {
      const m = att.measurements?.[rule.key];
      if (!m) return hold('MISSING_SOURCE: no measurement record.');
      const src = [{repo: att.defaults?.repo, ref: m.ref, revision: att.defaults?.revision ?? null, observed_at: att.defaults?.observed_at ?? null, classification: 'measurement', verification: 'none'}];
      if (m.value === null || m.value === undefined) return unknown(`${m.label}: no measurement exists; UNKNOWN, not zero.`, {sources: src});
      return R('BLUE', `MEASURED ${m.value}`, {reason: `${m.label}: ${m.value}${m.target != null ? ` of target ${m.target}` : ''}. A count is not acceptance.`, sources: src});
    }
    case 'authorization': {
      const a = att.authorizations?.[rule.key];
      if (!a) return hold('MISSING_SOURCE: no authorization record.');
      const src = [{repo: att.defaults?.repo, ref: a.ref, revision: att.defaults?.revision ?? null, observed_at: att.defaults?.observed_at ?? null, classification: 'authorization-record', verification: 'none'}];
      if (a.state === 'GRANTED') return R('GREEN', 'GRANTED', {reason: `${a.scope}: granted (${a.ref}). Authority is scoped to this record only.`, sources: src});
      if (a.state === 'CONDITIONAL') return R('AMBER', 'CONDITIONAL', {reason: `${a.scope}: conditional (${a.ref}). ${a.condition || ''}`.trim(), sources: src});
      if (a.state === 'REVOKED') return R('RED', 'REVOKED', {reason: `${a.scope}: authorization revoked.`, sources: src});
      if (a.state === 'NOT_GRANTED') return R('GRAY', 'NOT GRANTED', {reason: `${a.scope}: no authorization evidenced.`, sources: src});
      return unknown(`${a.scope}: authorization state UNKNOWN.`, {sources: src});
    }
    case 'attested': {
      const it = att.items?.[rule.item];
      if (!it) return hold('MISSING_SOURCE: attestation record absent.');
      const rev = it.revision ?? att.defaults?.revision, at = it.observed_at ?? att.defaults?.observed_at, repo = it.repo ?? att.defaults?.repo;
      const src = [{repo, ref: it.ref, revision: rev ?? null, observed_at: at ?? null, classification: it.classification, verification: it.verification}];
      if (!it.ref || !SHA.test(rev || '') || !at || !repo || !STATUSES.includes(it.state)) return hold('UNSUPPORTED: source ref, revision, time or state missing or invalid.', {sources: src});
      if (Array.isArray(it.conflicts) && it.conflicts.length) return hold('Conflicting evidence preserved; not resolved.', {sources: src, conflicts: it.conflicts});
      if (rev !== head) return stale(`Evidence was read at ${rev.slice(0, 7)}; observed head is ${String(head).slice(0, 7)}.`, {sources: src});
      if (it.state === 'GREEN' && !VERIFIED.has(it.verification)) return R('AMBER', 'UNVERIFIED', {reason: 'Declared GREEN without a verification method; demoted.', sources: src});
      return R(it.state, it.label || it.state, {reason: it.detail, sources: src});
    }
    default: return hold(`UNSUPPORTED_RULE: ${rule.type}`);
  }
}

function applyDependencies(c, r, byId, known) {
  if (r.hold) return r;
  for (const d of c.depends_on || []) {
    const dr = byId.get(d);
    if (!dr) return hold(known.has(d) ? `DEPENDENCY_CYCLE: ${d}.` : `MISSING_DEPENDENCY: ${d}.`, {sources: r.sources});
    if (dr.hold && dr.label === 'HOLD') return hold(`Dependency ${d} is on HOLD.`, {sources: r.sources});
    if (dr.label === 'REVOKED') return {...r, status: 'RED', label: 'AUTHORIZATION REVOKED', reason: `Dependency ${d} revoked.`};
    if (r.status === 'GREEN' && !['GREEN', 'BLUE'].includes(dr.status)) {
      return {...r, status: 'AMBER', label: 'CONDITIONAL', reason: `Own evidence is GREEN but dependency ${d} is ${dr.label}.`};
    }
  }
  return r;
}

export function fingerprint(c, inputs, byId) {
  const {obs, att} = inputs, rule = c.rule, head = obs.repo_state?.head_sha;
  let slice;
  switch (rule.type) {
    case 'ci_workflows': case 'workflow_failure': slice = {ci: obs.ci, head}; break;
    case 'branch_protection': slice = obs.repo_state; break;
    case 'prs_open': slice = (obs.prs || []).map(p => p.number); break;
    case 'issues_open': slice = (obs.issues || []).map(p => p.number); break;
    case 'pr_ci': case 'pr_threads': slice = (obs.prs || []).find(p => p.number === c.pr) ?? null; break;
    case 'measurement': slice = att.measurements?.[rule.key] ?? null; break;
    case 'authorization': slice = att.authorizations?.[rule.key] ?? null; break;
    default: slice = {item: att.items?.[rule.item] ?? null, def: att.defaults, head};
  }
  const deps = (c.depends_on || []).map(d => [d, byId.get(d)?.status ?? 'MISSING', byId.get(d)?.label ?? null]);
  return sha256(canonical({v: GENERATOR_VERSION, c: {id: c.id, rule, depends_on: c.depends_on || [], short: c.short, text: c.text}, slice: stable(slice), deps}));
}

export function inputHash(inputs, defs) {
  return sha256(canonical({v: GENERATOR_VERSION, obs: stable(inputs.obs), att: stable({...inputs.att, defaults: {...inputs.att.defaults, observed_at: undefined}}), defs}));
}

export function freshness(inputs, ctx = {}) {
  const head = inputs.obs.repo_state?.head_sha, at = Date.parse(inputs.obs.observed_at), col = inputs.obs.collection;
  const ttlH = ctx.maxAgeHours ?? 24, ttl = ttlH * 3600e3;
  const expires = Number.isNaN(at) ? null : new Date(at + ttl).toISOString();
  const coverage = !col ? 'UNKNOWN' : col.complete === true && col.head_stable === true ? 'COMPLETE' : 'PARTIAL';
  const mk = (status, reason) => ({status, reason, coverage, expires_at: expires, ttl_hours: ttlH});
  if (!SHA.test(head || '')) return mk('UNKNOWN', 'No valid observed source SHA.');
  if (Number.isNaN(at)) return mk('UNKNOWN', 'Observation timestamp missing or invalid.');
  if (!col) return mk('UNKNOWN', 'No collection coverage record; completeness of the observation is unknown.');
  if (!ctx.currentHead) return mk('UNKNOWN', 'Current default-branch head not supplied; cannot compare.');
  if (ctx.currentHead !== head) return mk('STALE', `Default branch moved to ${ctx.currentHead.slice(0, 7)}; snapshot observed ${head.slice(0, 7)}.`);
  if (col.head_stable !== true) return mk('STALE', 'Default branch head moved during collection; observation is partial.');
  if (col.complete !== true) return mk('STALE', 'Collection incomplete (cap reached or sub-requests inaccessible); observation is partial.');
  const now = Date.parse(ctx.now);
  if (Number.isNaN(now)) return mk('UNKNOWN', 'Evaluation time not supplied.');
  if (now - at > ttl) return mk('STALE', `Observation older than the ${ttlH} h TTL.`);
  return mk('FRESH', `Observed head equals current default-branch head ${head.slice(0, 7)}; collection complete; within ${ttlH} h TTL.`);
}

function order(claims) {
  const byId = new Map(claims.map(c => [c.id, c])), seen = new Set(), out = [], active = new Set();
  const visit = id => {
    if (seen.has(id) || !byId.has(id)) return;
    if (active.has(id)) return; // cycle: handled as HOLD below
    active.add(id);
    for (const d of byId.get(id).depends_on || []) visit(d);
    active.delete(id); seen.add(id); out.push(byId.get(id));
  };
  claims.forEach(c => visit(c.id));
  return out;
}

// Plans and evaluates: each claim is RECOMPUTE, REUSE (validated by fingerprint against the previous manifest) or HOLD.
export function evaluateAll(inputs, defs, {prev = null, event = null} = {}) {
  const claims = expandClaims(defs, inputs.obs);
  const changed = event ? EVENT_KINDS[event.type] : 'ALL';
  const prevOk = prev && prev.generator_version === GENERATOR_VERSION && Array.isArray(prev.claims);
  const prevById = new Map(prevOk ? prev.claims.map(c => [c.id, c]) : []);
  const byId = new Map(), results = [];
  const kindOf = new Map(claims.map(c => [c.id, claimKind(c, inputs.att)]));
  const affected = new Set(claims.filter(c => changed === 'ALL' || changed.includes(kindOf.get(c.id))).map(c => c.id));
  for (let grew = true; grew;) { grew = false; for (const c of claims) if (!affected.has(c.id) && (c.depends_on || []).some(d => affected.has(d))) { affected.add(c.id); grew = true; } }
  const known = new Set(claims.map(c => c.id));
  for (const c of order(claims)) {
    const fp = fingerprint(c, inputs, byId), p = prevById.get(c.id);
    let r, disposition;
    if (p && p.fingerprint === fp && p.status && STATUSES.includes(p.status)) {
      r = {status: p.status, label: p.label, stale: p.stale, hold: p.hold, reason: p.reason, conflicts: p.conflicts, sources: p.sources};
      disposition = 'REUSE';
    } else {
      r = applyDependencies(c, evalClaim(c, inputs), byId, known);
      disposition = r.hold ? 'HOLD' : 'RECOMPUTE';
    }
    if (r.hold && disposition === 'REUSE') disposition = 'HOLD';
    const full = {id: c.id, chain: c.chain, label_kind: c.label_kind, short: c.short, text: c.text, kind: kindOf.get(c.id), depends_on: c.depends_on || [], rule: c.rule, fingerprint: fp, disposition, event_affected: affected.has(c.id), ...r};
    byId.set(c.id, full); results.push(full);
  }
  return results;
}

export function sectionDispositions(claimsBySection) {
  const out = {};
  for (const [s, cs] of Object.entries(claimsBySection)) {
    out[s] = cs.length === 0 ? 'RECOMPUTE' : cs.some(c => c.disposition === 'HOLD') ? 'HOLD' : cs.every(c => c.disposition === 'REUSE') ? 'REUSE' : 'RECOMPUTE';
  }
  return out;
}
