// Read-only collector. Bounded pagination with explicit caps; every collection reports total available, inspected, omitted
// and inaccessible. CI evidence keeps each check run's OWN head_sha (the PR head is never copied into a check record).
// The default branch head is read before and after collection; if it moved, collection is marked incomplete.
// Writes only an allowlist projection (boundary.mjs) to the file named by --out. Failure output is a CLASS code, never content.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
import {projectObservations} from './boundary.mjs';

export const CAPS = {workflow_runs: 200, prs: 100, review_threads: 200, check_runs: 200, issues: 200};
const PAGE = 100;

export function ghTransport(req) {
  const args = req.type === 'graphql'
    ? ['api', 'graphql', '-f', `query=${req.query}`, ...Object.entries(req.vars || {}).flatMap(([k, v]) => [typeof v === 'number' ? '-F' : '-f', `${k}=${v}`])]
    : ['api', req.path];
  return JSON.parse(execFileSync('gh', args, {encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'pipe']}));
}

const emptyCov = cap => ({cap, total_available: 0, inspected: 0, omitted: 0, inaccessible: 0, total_exact: true, complete: true});
function addCov(a, b) {
  a.total_available += b.total_available; a.inspected += b.inspected; a.omitted += b.omitted; a.inaccessible += b.inaccessible;
  a.total_exact = a.total_exact && b.total_exact; a.complete = a.complete && b.complete;
}

export function collect({transport = ghTransport, repo = 'humanaios-ui/findlocaltattooartists', now = () => new Date().toISOString(), caps = CAPS, collectorRevision = null, collectorClean = false} = {}) {
  const t0 = Date.now(), [owner, name] = repo.split('/');
  let requests = 0;
  const call = req => { requests++; return transport(req); };
  const attempt = (fn, fallback) => { try { return fn(); } catch { return fallback; } };
  const cov = {workflow_runs: emptyCov(caps.workflow_runs), prs: emptyCov(caps.prs), review_threads: emptyCov(caps.review_threads), check_runs: emptyCov(caps.check_runs), issues: emptyCov(caps.issues)};
  const observedAt = now();

  const repoInfo = call({type: 'rest', path: `repos/${repo}`});
  const branch = repoInfo.default_branch;
  const b0 = call({type: 'rest', path: `repos/${repo}/branches/${branch}`});
  const head = b0.commit.sha;

  const runs = [];
  {
    const c = cov.workflow_runs;
    for (let page = 1; page <= Math.ceil(c.cap / PAGE); page++) {
      const r = attempt(() => call({type: 'rest', path: `repos/${repo}/actions/runs?head_sha=${head}&per_page=${PAGE}&page=${page}`}), null);
      if (!r) { c.inaccessible++; break; }
      c.total_available = r.total_count;
      runs.push(...r.workflow_runs.slice(0, c.cap - runs.length));
      if (runs.length >= r.total_count || r.workflow_runs.length < PAGE) break;
    }
    c.inspected = runs.length; c.omitted = Math.max(0, c.total_available - runs.length);
    c.complete = c.omitted === 0 && c.inaccessible === 0;
  }

  const prs = [];
  {
    const c = cov.prs;
    const q = 'query($o:String!,$r:String!,$after:String){repository(owner:$o,name:$r){pullRequests(states:OPEN,first:50,after:$after,orderBy:{field:CREATED_AT,direction:ASC}){totalCount pageInfo{hasNextPage endCursor} nodes{number title isDraft headRefOid reviewDecision reviewThreads(first:100){totalCount pageInfo{hasNextPage endCursor} nodes{isResolved isOutdated}}}}}}';
    const nodes = [];
    let after = null;
    for (let page = 0; page < Math.ceil(c.cap / 50); page++) {
      const r = attempt(() => call({type: 'graphql', query: q, vars: {o: owner, r: name, ...(after ? {after} : {})}}), null);
      if (!r) { c.inaccessible++; break; }
      const pr = r.data.repository.pullRequests;
      c.total_available = pr.totalCount;
      nodes.push(...pr.nodes);
      if (!pr.pageInfo.hasNextPage) break;
      after = pr.pageInfo.endCursor;
    }
    const kept = nodes.slice(0, c.cap);
    c.inspected = kept.length; c.omitted = Math.max(0, c.total_available - kept.length);
    c.complete = c.omitted === 0 && c.inaccessible === 0;
    for (const p of kept) {
      const rt = p.reviewThreads;
      let tn = [...rt.nodes], tNext = rt.pageInfo.hasNextPage ? rt.pageInfo.endCursor : null, tInacc = 0;
      const tq = 'query($o:String!,$r:String!,$n:Int!,$after:String){repository(owner:$o,name:$r){pullRequest(number:$n){reviewThreads(first:100,after:$after){pageInfo{hasNextPage endCursor} nodes{isResolved isOutdated}}}}}';
      while (tNext && tn.length < caps.review_threads) {
        const r = attempt(() => call({type: 'graphql', query: tq, vars: {o: owner, r: name, n: p.number, after: tNext}}), null);
        if (!r) { tInacc++; break; }
        const t = r.data.repository.pullRequest.reviewThreads;
        tn.push(...t.nodes); tNext = t.pageInfo.hasNextPage ? t.pageInfo.endCursor : null;
      }
      tn = tn.slice(0, caps.review_threads);
      const tc = {total_available: rt.totalCount, inspected: tn.length, omitted: Math.max(0, rt.totalCount - tn.length), inaccessible: tInacc, total_exact: true};
      tc.complete = tc.omitted === 0 && tc.inaccessible === 0;
      addCov(cov.review_threads, tc);
      const cc = {total_available: 0, inspected: 0, omitted: 0, inaccessible: 0, total_exact: true};
      const list = [];
      for (let page = 1; page <= Math.ceil(caps.check_runs / PAGE); page++) {
        const r = attempt(() => call({type: 'rest', path: `repos/${repo}/commits/${p.headRefOid}/check-runs?per_page=${PAGE}&page=${page}`}), null);
        if (!r) { cc.inaccessible++; break; }
        cc.total_available = r.total_count;
        list.push(...r.check_runs.slice(0, caps.check_runs - list.length));
        if (list.length >= r.total_count || r.check_runs.length < PAGE) break;
      }
      cc.inspected = list.length; cc.omitted = Math.max(0, cc.total_available - list.length);
      cc.complete = cc.omitted === 0 && cc.inaccessible === 0;
      addCov(cov.check_runs, cc);
      const checkRuns = {total_available: cc.total_available, inspected: cc.inspected, complete: cc.complete, runs: list.map(k => ({name: k.name, status: k.status, conclusion: k.conclusion, head_sha: k.head_sha}))};
      const cs = attempt(() => call({type: 'rest', path: `repos/${repo}/commits/${p.headRefOid}/status`}), null);
      const combined = cs ? {state: cs.state, sha: cs.sha, total_count: cs.total_count} : null;
      prs.push({number: p.number, title: p.title, draft: p.isDraft, head_sha: p.headRefOid, review_decision: p.reviewDecision || 'NONE',
        threads: {total_available: rt.totalCount, inspected: tn.length, unresolved: tn.filter(n => !n.isResolved).length, outdated: tn.filter(n => n.isOutdated).length, unresolved_outdated: tn.filter(n => !n.isResolved && n.isOutdated).length, complete: tc.complete},
        check_runs: checkRuns, combined_status: combined});
    }
    prs.sort((a, z) => a.number - z.number);
  }

  const issues = [];
  {
    const c = cov.issues;
    const q = 'query($o:String!,$r:String!,$after:String){repository(owner:$o,name:$r){issues(states:OPEN,first:100,after:$after,orderBy:{field:CREATED_AT,direction:ASC}){totalCount pageInfo{hasNextPage endCursor} nodes{number title}}}}';
    let after = null;
    for (let page = 0; page < Math.ceil(c.cap / 100); page++) {
      const r = attempt(() => call({type: 'graphql', query: q, vars: {o: owner, r: name, ...(after ? {after} : {})}}), null);
      if (!r) { c.inaccessible++; break; }
      const i = r.data.repository.issues;
      c.total_available = i.totalCount; issues.push(...i.nodes);
      if (!i.pageInfo.hasNextPage) break;
      after = i.pageInfo.endCursor;
    }
    issues.length = Math.min(issues.length, c.cap);
    c.inspected = issues.length; c.omitted = Math.max(0, c.total_available - issues.length);
    c.complete = c.omitted === 0 && c.inaccessible === 0;
  }

  // Source consistency: re-read the head after collection.
  const b1 = attempt(() => call({type: 'rest', path: `repos/${repo}/branches/${branch}`}), null);
  const headEnd = b1 ? b1.commit.sha : null;
  const headStable = headEnd === head;
  const complete = headStable && Object.values(cov).every(c => c.complete);
  return projectObservations({
    repo, observed_at: observedAt, completed_at: now(),
    repo_state: {default_branch: branch, head_sha: head, head_sha_end: headEnd, branch_protected: b0.protected},
    collector: {revision: collectorRevision, clean: collectorClean},
    collection: {complete, head_stable: headStable, requests, timings_ms: {collection: Date.now() - t0}, collections: cov},
    ci: {head_sha: head, runs: runs.map(r => ({name: r.name, event: r.event, conclusion: r.conclusion, status: r.status, head_sha: r.head_sha, run_id: r.id})).sort((a, z) => a.run_id - z.run_id)},
    prs, issues,
  });
}

function localRevision() {
  const here = dirname(fileURLToPath(import.meta.url));
  try {
    const rev = execFileSync('git', ['-C', here, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
    const dirty = execFileSync('git', ['-C', here, 'status', '--porcelain', '--', '.'], {encoding: 'utf8'}).trim() !== '';
    return {rev, clean: !dirty};
  } catch { return {rev: null, clean: false}; }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const i = process.argv.indexOf('--out');
  const out = i > 0 ? process.argv[i + 1] : 'observatory/observations.json';
  try {
    const l = localRevision();
    const obs = collect({repo: process.env.OBSERVATORY_REPO || 'humanaios-ui/findlocaltattooartists', collectorRevision: process.env.OBSERVATORY_COLLECTOR_REVISION || l.rev, collectorClean: l.clean});
    writeFileSync(out, JSON.stringify(obs, null, 2) + '\n');
    console.log(`wrote ${out}; complete=${obs.collection.complete}; requests=${obs.collection.requests}`);
  } catch {
    console.error('FAILURE_CLASS=COLLECTION_FAILED');
    process.exitCode = 1;
  }
}
