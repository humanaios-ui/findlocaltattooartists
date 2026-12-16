// Public/private boundary. A draft PR is not a private boundary: everything the observatory writes is treated as public.
// Observations are PROJECTED through an explicit field allowlist (never a blocklist), and every output is scanned.

export const ALLOWED_HOSTS = new Set(['github.com', 'www.w3.org']);
export const ALLOWED_REPOS = new Set(['humanaios-ui/findlocaltattooartists', 'humanaios-ui/operations']);

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/;
const SECRET = /(?:\bghp_|\bgho_|\bghs_|\bgithub_pat_|\bxox[abprs]-|\bsk-[A-Za-z0-9]{10,}|AKIA[0-9A-Z]{12,}|eyJ[A-Za-z0-9_-]{20,}\.|-----BEGIN [A-Z ]*PRIVATE KEY)/;
const URL_RE = /https?:\/\/([A-Za-z0-9.-]+)([^\s"'<>)]*)/g;
const PRIVATE_HOST = /(?:^|\.)(?:workers\.dev|supabase\.co|vercel\.app|pages\.dev|cloudflareaccess\.com|findlocaltattooartists\.com)$/i;

export const clean = s => String(s ?? '').replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD]/gu, '');

// Free text kept only after it passes the scan; otherwise replaced by a fixed marker (never echoed).
export function safeText(s, max = 160) {
  const t = clean(s).replace(/\s+/g, ' ').trim().slice(0, max);
  return scanText(t).length ? '[REDACTED]' : t;
}

export function scanText(text) {
  const f = [];
  if (EMAIL.test(text.replace(/copilot-swe-agent\[bot\]/g, ''))) f.push('EMAIL');
  if (SECRET.test(text)) f.push('TOKEN');
  for (const m of text.matchAll(URL_RE)) {
    const host = m[1].toLowerCase();
    if (host === 'github.com') {
      const mm = m[2].match(/^\/([^/]+\/[^/]+)/);
      if (mm && !ALLOWED_REPOS.has(mm[1].replace(/\.git$/, '').toLowerCase()) && !ALLOWED_REPOS.has(mm[1])) f.push('NON_ALLOWLISTED_REPO_URL');
    } else if (!ALLOWED_HOSTS.has(host)) f.push('NON_ALLOWLISTED_HOST');
    if (PRIVATE_HOST.test(host)) f.push('RESTRICTED_INFRASTRUCTURE_HOST');
  }
  if (/\b(?:service[_-]?role|anon[_-]?key|SUPABASE_[A-Z_]+|CLOUDFLARE_[A-Z_]+_TOKEN)\b/i.test(text)) f.push('CREDENTIAL_NAME');
  return [...new Set(f)];
}

const int = v => (Number.isSafeInteger(v) && v >= 0 ? v : null);
const sha = v => (typeof v === 'string' && /^[0-9a-f]{40}$/.test(v) ? v : null);
const word = (v, max = 40) => (typeof v === 'string' && /^[A-Za-z0-9_ .\-]{1,40}$/.test(v) ? v.slice(0, max) : null);
const iso = v => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null);
const cov = c => c ? {cap: int(c.cap), total_available: int(c.total_available), inspected: int(c.inspected), omitted: int(c.omitted), inaccessible: int(c.inaccessible), total_exact: c.total_exact !== false, complete: c.complete === true} : null;

// Allowlist projection of raw collector output. Anything not named here is dropped.
export function projectObservations(raw) {
  const r = raw || {};
  const col = r.collection || {};
  return {
    schema: 'flta-observations/2',
    repo: ALLOWED_REPOS.has(r.repo) ? r.repo : null,
    observed_at: iso(r.observed_at),
    completed_at: iso(r.completed_at),
    repo_state: {default_branch: word(r.repo_state?.default_branch), head_sha: sha(r.repo_state?.head_sha), head_sha_end: sha(r.repo_state?.head_sha_end), branch_protected: typeof r.repo_state?.branch_protected === 'boolean' ? r.repo_state.branch_protected : null},
    collector: {revision: sha(r.collector?.revision), clean: r.collector?.clean === true},
    collection: {
      complete: col.complete === true, head_stable: col.head_stable === true, requests: int(col.requests),
      timings_ms: {collection: int(col.timings_ms?.collection)},
      collections: Object.fromEntries(['workflow_runs', 'prs', 'review_threads', 'check_runs', 'issues'].map(k => [k, cov(col.collections?.[k])])),
    },
    ci: r.ci ? {head_sha: sha(r.ci.head_sha), runs: (r.ci.runs || []).map(x => ({name: safeText(x.name, 80), event: word(x.event), conclusion: word(x.conclusion), status: word(x.status), head_sha: sha(x.head_sha), run_id: int(x.run_id)}))} : null,
    prs: (r.prs || []).map(p => ({
      number: int(p.number), title: safeText(p.title, 120), draft: p.draft === true, head_sha: sha(p.head_sha), review_decision: word(p.review_decision),
      threads: p.threads ? {total_available: int(p.threads.total_available), inspected: int(p.threads.inspected), unresolved: int(p.threads.unresolved), outdated: int(p.threads.outdated), unresolved_outdated: int(p.threads.unresolved_outdated), complete: p.threads.complete === true} : null,
      check_runs: p.check_runs ? {total_available: int(p.check_runs.total_available), inspected: int(p.check_runs.inspected), complete: p.check_runs.complete === true,
        runs: (p.check_runs.runs || []).map(c => ({name: safeText(c.name, 80), status: word(c.status), conclusion: word(c.conclusion), head_sha: sha(c.head_sha)}))} : null,
      combined_status: p.combined_status ? {state: word(p.combined_status.state), sha: sha(p.combined_status.sha), total_count: int(p.combined_status.total_count)} : null,
    })),
    issues: (r.issues || []).map(i => ({number: int(i.number), title: safeText(i.title, 120)})),
  };
}

// Fields a published manifest may contain at the top level (allowlist). Claim objects are checked separately.
export const MANIFEST_TOP_ALLOW = ['schema', 'generator_version', 'authority_effect', 'revisions', 'observed_source', 'generated_at', 'freshness', 'idempotency_key', 'input_hash', 'content_hash', 'totals', 'disposition', 'recommendation', 'inspection', 'run_metrics', 'collection', 'mechanisms', 'claims', 'graph', 'hooks'];
export const CLAIM_ALLOW = ['id', 'chain', 'label_kind', 'short', 'text', 'kind', 'depends_on', 'rule', 'fingerprint', 'disposition', 'event_affected', 'status', 'label', 'stale', 'hold', 'reason', 'conflicts', 'sources'];

export function auditManifest(m) {
  const f = [];
  for (const k of Object.keys(m)) if (!MANIFEST_TOP_ALLOW.includes(k)) f.push(`MANIFEST_FIELD_NOT_ALLOWED:${k}`);
  for (const c of m.claims || []) for (const k of Object.keys(c)) if (!CLAIM_ALLOW.includes(k)) f.push(`CLAIM_FIELD_NOT_ALLOWED:${k}`);
  return f;
}

export function auditText(name, text) {
  return scanText(text).map(x => `${name}:${x}`);
}
