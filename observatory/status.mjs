// Independent status indicator. Deliberately imports nothing from the generator, so a generator failure cannot break it.
// It only reads the last valid manifest (never modifies it) and writes observatory-status.json and observatory-status.svg.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';

const HEX40 = /^[0-9a-f]{40}$/;
const esc = s => String(s ?? '').replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD]/gu, '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const FAILURE_CLASSES = ['NONE', 'INPUT_MISSING', 'INPUT_MALFORMED', 'GENERATION_ERROR', 'VALIDATION_FAILED', 'COLLECTION_FAILED', 'INCOMPLETE_COLLECTION', 'BOUNDARY_VIOLATION', 'CANCELLED_OR_SKIPPED', 'UNKNOWN'];

export function computeStatus({manifest, runResult, failureClass, currentHead, now, maxAgeHours = 24}) {
  const valid = manifest && typeof manifest === 'object' && HEX40.test(manifest.observed_source?.revision || '');
  const cls = FAILURE_CLASSES.includes(failureClass) ? failureClass : (failureClass ? 'UNKNOWN' : 'NONE');
  const last = valid ? {source_sha: manifest.observed_source.revision, observed_at: manifest.observed_source.observed_at, generated_at: manifest.generated_at, content_hash: manifest.content_hash} : null;
  const covOk = manifest?.freshness?.coverage === 'COMPLETE' && manifest?.freshness?.status === 'FRESH';
  const expires = last && !Number.isNaN(Date.parse(last.observed_at)) ? new Date(Date.parse(last.observed_at) + maxAgeHours * 3600e3).toISOString() : null;
  let status, reason;
  // FRESH is the last branch: any failure, cancel, skip, absent/unknown result, partial coverage, moved head or expiry wins first.
  if (!last) { status = 'UNKNOWN'; reason = 'No valid snapshot manifest exists.'; }
  else if (runResult === 'failure' || cls !== 'NONE') { status = 'STALE'; reason = `Last refresh failed (${cls}); the last valid snapshot is preserved and may be outdated.`; }
  else if (runResult === 'cancelled' || runResult === 'skipped') { status = 'STALE'; reason = `Last refresh was ${runResult}; the snapshot was not confirmed against the current head.`; }
  else if (runResult !== 'success') { status = 'UNKNOWN'; reason = 'No successful refresh result is recorded; currency is not established.'; }
  else if (!currentHead) { status = 'UNKNOWN'; reason = 'Current default-branch head not supplied.'; }
  else if (currentHead !== last.source_sha) { status = 'STALE'; reason = `Default branch is at ${currentHead.slice(0, 7)}; snapshot observed ${last.source_sha.slice(0, 7)}.`; }
  else if (!covOk) { status = 'STALE'; reason = 'Snapshot observation coverage is partial, unknown or itself not fresh.'; }
  else if (Number.isNaN(Date.parse(last.observed_at)) || Number.isNaN(Date.parse(now)) || Date.parse(now) - Date.parse(last.observed_at) > maxAgeHours * 3600e3) { status = 'STALE'; reason = `Observation older than ${maxAgeHours} h or time invalid.`; }
  else { status = 'FRESH'; reason = 'Successful refresh; source equals current head; coverage complete; within TTL.'; }
  return {schema: 'flta-observatory-status/1', authority_effect: 'NONE', evaluated_at: now, status, reason, run_result: ['success', 'failure', 'cancelled', 'skipped'].includes(runResult) ? runResult : 'unknown', failure_class: cls, current_head: currentHead || null, valid_until: status === 'FRESH' ? expires : null, last_valid: last};
}

export function renderStatusSvg(s) {
  const shape = {FRESH: '<circle cx="28" cy="34" r="14" fill="#dafbe1" stroke="#1a7f37" stroke-width="3"/><text x="28" y="39" text-anchor="middle" font-size="13" font-weight="700" fill="#1a7f37">OK</text>',
    STALE: '<path d="M28 20 L42 48 L14 48 Z" fill="#fff8c5" stroke="#9a6700" stroke-width="3"/><text x="28" y="44" text-anchor="middle" font-size="14" font-weight="700" fill="#9a6700">!</text>',
    UNKNOWN: '<path d="M28 20 L42 34 L28 48 L14 34 Z" fill="#eaeef2" stroke="#57606a" stroke-width="3" stroke-dasharray="4 3"/><text x="28" y="39" text-anchor="middle" font-size="13" font-weight="700" fill="#57606a">?</text>'}[s.status];
  const l = s.last_valid;
  const lines = [`Observatory snapshot: ${s.status}`, s.reason, l ? `Last valid source SHA ${l.source_sha.slice(0, 12)} · generated ${l.generated_at}` : 'Last valid source SHA: none', `Failure class: ${s.failure_class} · evaluated ${s.evaluated_at}${s.valid_until ? ` · valid until ${s.valid_until}` : ' · no validity claimed'}`];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 860 96" width="100%" role="img" aria-labelledby="t d" font-family="system-ui, 'Segoe UI', Helvetica, Arial, sans-serif">\n<title id="t">${esc(lines[0])}</title>\n<desc id="d">${esc(lines.slice(1).join(' '))}</desc>\n<rect x="1" y="1" width="858" height="94" rx="8" fill="#fff" stroke="#8c959f" stroke-width="2"/>\n${shape}\n<text x="58" y="26" font-size="16" font-weight="700" fill="#1f2328">${esc(lines[0])}</text>\n<text x="58" y="46" font-size="12.5" fill="#1f2328">${esc(lines[1].slice(0, 120))}</text>\n<text x="58" y="64" font-size="12.5" fill="#1f2328">${esc(lines[2])}</text>\n<text x="58" y="82" font-size="12.5" fill="#1f2328">${esc(lines[3])}</text>\n</svg>\n`;
}

function arg(n, d) { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; }

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = arg('snapshot-dir', 'docs/observatory'), out = arg('out', dir);
  let manifest = null;
  const mp = join(dir, 'flta-observatory.manifest.json');
  try { if (existsSync(mp)) manifest = JSON.parse(readFileSync(mp, 'utf8')); } catch { manifest = null; }
  const s = computeStatus({manifest, runResult: arg('run-result', 'unknown'), failureClass: arg('failure-class', ''), currentHead: arg('current-head', ''), now: arg('now', new Date().toISOString())});
  writeFileSync(join(out, 'observatory-status.json'), JSON.stringify(s, null, 2) + '\n');
  writeFileSync(join(out, 'observatory-status.svg'), renderStatusSvg(s));
  console.log(`${s.status}: ${s.reason}`);
}
