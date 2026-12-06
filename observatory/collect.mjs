// Read-only collector: gathers GitHub facts for the observatory with the gh CLI. Writes nothing but the file named by --out.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';

const REPO = process.env.OBSERVATORY_REPO || 'humanaios-ui/findlocaltattooartists';
const [owner, name] = REPO.split('/');
const gh = (...args) => JSON.parse(execFileSync('gh', args, {encoding: 'utf8', maxBuffer: 32e6}));

export function collect(now = new Date().toISOString()) {
  const branch = gh('api', `repos/${REPO}`).default_branch;
  const b = gh('api', `repos/${REPO}/branches/${branch}`);
  const head = b.commit.sha;
  const runs = gh('api', `repos/${REPO}/actions/runs?head_sha=${head}&per_page=100`).workflow_runs
    .map(r => ({name: r.name, event: r.event, conclusion: r.conclusion, status: r.status, head_sha: r.head_sha, run_id: r.id}))
    .sort((a, c) => a.run_id - c.run_id);
  const prs = gh('pr', 'list', '-R', REPO, '--state', 'open', '--limit', '100', '--json', 'number,title,isDraft,headRefOid,reviewDecision,statusCheckRollup')
    .map(p => {
      let threads = null;
      try {
        const q = 'query($o:String!,$r:String!,$n:Int!){repository(owner:$o,name:$r){pullRequest(number:$n){reviewThreads(first:100){nodes{isResolved}}}}}';
        const nodes = gh('api', 'graphql', '-f', `query=${q}`, '-f', `o=${owner}`, '-f', `r=${name}`, '-F', `n=${p.number}`).data.repository.pullRequest.reviewThreads.nodes;
        threads = {total: nodes.length, unresolved: nodes.filter(n => !n.isResolved).length};
      } catch { /* leave null => UNKNOWN, never zero */ }
      return {number: p.number, title: p.title, draft: p.isDraft, head_sha: p.headRefOid, checks_head_sha: p.headRefOid,
        review_decision: p.reviewDecision || 'NONE', threads,
        checks: p.statusCheckRollup.filter(c => c.name).map(c => ({name: c.name, conclusion: c.conclusion || c.status}))};
    }).sort((a, c) => a.number - c.number);
  const issues = gh('issue', 'list', '-R', REPO, '--state', 'open', '--limit', '100', '--json', 'number,title').sort((a, c) => a.number - c.number);
  return {schema: 'flta-observations/1', repo: REPO, observed_at: now,
    repo_state: {default_branch: branch, head_sha: head, branch_protected: b.protected},
    ci: {head_sha: head, runs}, prs, issues};
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const i = process.argv.indexOf('--out');
  const out = i > 0 ? process.argv[i + 1] : 'observatory/observations.json';
  writeFileSync(out, JSON.stringify(collect(), null, 2) + '\n');
  console.log(`wrote ${out}`);
}
