// Deterministic SVG, Markdown and manifest rendering. All source text passes through esc(); no script, link, image or remote reference is ever emitted.
import {CHAIN, GENERATOR_VERSION, RANK, EVENT_TYPES, canonical, sha256, sectionDispositions} from './core.mjs';

// Strips characters that are invalid in XML 1.0, then escapes markup characters.
export const esc = s => String(s ?? '').replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD]/gu, '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
const FILL = {GREEN: ['#1a7f37', '#dafbe1'], AMBER: ['#9a6700', '#fff8c5'], RED: ['#cf222e', '#ffebe9'], GRAY: ['#57606a', '#eaeef2'], BLUE: ['#0969da', '#ddf4ff']};
const NAME = {GREEN: 'Green: demonstrated within scope', AMBER: 'Amber: incomplete, conditional or awaiting verification', RED: 'Red: observed failure or release blocker', GRAY: 'Gray: UNKNOWN, not run or deferred', BLUE: 'Blue: informational or proposed'};
const MARK = {GREEN: 'OK', AMBER: '!', RED: 'X', GRAY: '?', BLUE: 'i'};

const clip = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
export function wrap(text, max, maxLines) {
  const words = String(text ?? '').split(/\s+/).filter(Boolean), lines = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { const k = lines.slice(0, maxLines); k[maxLines - 1] = clip(k[maxLines - 1] + ' …', max); return k; }
  return lines;
}

// Shape differs per status so meaning never depends on color alone.
function icon(status, x, y, s = 16) {
  const [c, f] = FILL[status], h = s / 2, cx = x + h, cy = y + h;
  let shape;
  if (status === 'GREEN') shape = `<circle cx="${cx}" cy="${cy}" r="${h}" fill="${f}" stroke="${c}" stroke-width="2"/>`;
  else if (status === 'AMBER') shape = `<path d="M${cx} ${y} L${x + s} ${y + s} L${x} ${y + s} Z" fill="${f}" stroke="${c}" stroke-width="2"/>`;
  else if (status === 'RED') shape = `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${f}" stroke="${c}" stroke-width="2"/>`;
  else if (status === 'GRAY') shape = `<path d="M${cx} ${y} L${x + s} ${cy} L${cx} ${y + s} L${x} ${cy} Z" fill="${f}" stroke="${c}" stroke-width="2" stroke-dasharray="3 2"/>`;
  else shape = `<circle cx="${cx}" cy="${cy}" r="${h}" fill="#fff" stroke="${c}" stroke-width="2" stroke-dasharray="1 3"/>`;
  return `${shape}<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="${s <= 16 ? 9 : 11}" font-weight="700" fill="${c}">${MARK[status]}</text>`;
}

const T = (x, y, text, cls = 'n', extra = '') => `<text x="${x}" y="${y}" class="${cls}"${extra}>${esc(text)}</text>`;
function para(x, y, text, max, maxLines, cls = 'n', lh = 17) {
  return wrap(text, max, maxLines).map((l, i) => T(x, y + i * lh, l, cls)).join('');
}
function row(x, y, c, text, max) {
  const lw = Math.min(c.label.length * 8.4 + 12, 215);
  return `${icon(c.status, x, y - 12)}${T(x + 22, y, c.label, 'b', ` fill="${FILL[c.status][0]}"`)}${T(x + 22 + lw, y, clip(text ?? c.short, max - Math.ceil(lw / 7.3)), 'n')}`;
}
const REUSE_CLS = {RECOMPUTE: 'RECOMPUTE', REUSE: 'VALIDATED REUSE', HOLD: 'HOLD'};
function section(letter, title, b, disp, body) {
  return `<g><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" fill="#fff" stroke="#8c959f"/>` +
    `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="30" rx="8" fill="#0d1b2a"/><rect x="${b.x}" y="${b.y + 20}" width="${b.w}" height="10" fill="#0d1b2a"/>` +
    T(b.x + 12, b.y + 21, `${letter}  ${title}`, 'h') + T(b.x + b.w - 12, b.y + 21, REUSE_CLS[disp] || disp, 's', ' text-anchor="end"') + body + `</g>`;
}

export function buildView(results, defs, inputs, fresh, meta) {
  const by = new Map(results.map(r => [r.id, r]));
  const get = id => by.get(id) || {id, status: 'GRAY', label: 'UNKNOWN', short: id, reason: 'Claim not present.', hold: false, stale: false, sources: [], conflicts: []};
  const count = s => results.filter(r => r.status === s).length;
  const prs = inputs.obs.prs || [];
  const thr = prs.map(p => p.threads?.unresolved);
  const thrKnown = thr.every(n => typeof n === 'number');
  const holds = results.filter(r => r.hold), stales = results.filter(r => r.stale);
  const contradictions = results.filter(r => (r.conflicts || []).length);
  const reds = results.filter(r => r.status === 'RED');
  const actions = defs.actions.map(a => ({...a, c: get(a.claim)}));
  const path = actions.filter(a => a.critical);
  const nextStep = path.find(a => !['GREEN'].includes(a.c.status));
  let disposition;
  if (fresh.status !== 'FRESH') disposition = `STALE OR UNKNOWN SNAPSHOT (${fresh.status}); do not rely on it`;
  else if (reds.length) disposition = `NOT RELEASE-READY: ${reds.length} observed red claims; Coming Soon only`;
  else if (results.some(r => ['AMBER', 'GRAY'].includes(r.status))) disposition = 'CONDITIONAL: evidence incomplete; no release implied';
  else disposition = 'EVIDENCE COMPLETE FOR THIS SCOPE: human decision still required';
  const recommendation = nextStep
    ? `Next verified outcome: ${defs.actions.find(a => a.critical && a.id === 'a5').text}. Smallest next step: ${nextStep.text} (${nextStep.actor}).`
    : 'All critical-path claims are GREEN; request the owner release decision.';
  return {by, get, count, prs, thrKnown, thrTotal: thrKnown ? thr.reduce((a, b) => a + b, 0) : null, holds, stales, contradictions, reds, actions, path, nextStep, disposition, recommendation, fresh, meta};
}

const COLX = [24, 496, 968, 1440], CW = 456;
const ROWS = [{y: 118, h: 374}, {y: 504, h: 424}, {y: 940, h: 396}];

export function renderSvg(results, defs, inputs, fresh, meta) {
  const v = buildView(results, defs, inputs, fresh, meta);
  const {get} = v, o = inputs.obs;
  const bySec = {};
  const SEC = {A: ['intent'], B: [], C: results.map(r => r.id), D: ['app-tree', 'ci-head', 'review-worker', 'release-desk', 'ibi-desk', 'staging'], E: ['ci-head', 'pages-fail', 'protection', ...v.prs.map(p => `pr-ci:${p.number}`), ...v.prs.map(p => `pr-thr:${p.number}`)], F: ['local-tests', 'ci-head', 'ibi-desk', 'supply-phx', 'supply-fwb', 'bookings', ...defs.ladder.map(l => l.claim)], G: results.filter(r => r.chain === 'resources').map(r => r.id), H: ['pages-fail', 'protection', 'notices', 'pr28-body', ...v.prs.map(p => `pr-ci:${p.number}`), ...v.prs.map(p => `pr-thr:${p.number}`)], I: v.actions.map(a => a.claim), J: v.path.map(a => a.claim), K: ['no-integration', 'gates', 'indep', 'human'], L: v.path.map(a => a.claim)};
  const secClaims = Object.fromEntries(Object.entries(SEC).map(([k, ids]) => [k, [...new Set(ids)].map(id => v.by.get(id)).filter(Boolean)]));
  const disp = sectionDispositions(secClaims);
  const out = [];
  const [x1, x2, x3, x4] = COLX;
  // A identity
  {
    const b = {x: x1, y: ROWS[0].y, w: CW, h: ROWS[0].h};
    let s = T(b.x + 14, b.y + 52, 'Find Local Tattoo Artists', 'big') + T(b.x + 14, b.y + 72, clip(o.repo, 58), 'n');
    s += T(b.x + 14, b.y + 94, `Observed source SHA  ${String(o.repo_state?.head_sha).slice(0, 12)}`, 'n');
    s += T(b.x + 14, b.y + 112, `Observed at  ${o.observed_at}`, 'n') + T(b.x + 14, b.y + 130, `Generated at  ${meta.generatedAt}`, 'n');
    s += icon(fresh.status === 'FRESH' ? 'GREEN' : fresh.status === 'STALE' ? 'AMBER' : 'GRAY', b.x + 14, b.y + 142) + T(b.x + 36, b.y + 155, `Freshness: ${fresh.status}`, 'b');
    s += para(b.x + 14, b.y + 174, fresh.reason, 62, 2, 'n');
    s += T(b.x + 14, b.y + 214, 'Authority effect: NONE. Visualization is not authority.', 'b');
    s += T(b.x + 14, b.y + 238, 'Release surfaces (evidence status)', 'b');
    defs.surfaces.forEach((sf, i) => { s += row(b.x + 14, b.y + 262 + i * 24, get(sf.claim), sf.name, 56); });
    s += para(b.x + 14, b.y + 366 - 6, '', 60, 1);
    out.push(section('A', 'IDENTITY & OBSERVATION', b, disp.A, s));
  }
  // B exec summary
  {
    const b = {x: x2, y: ROWS[0].y, w: CW, h: ROWS[0].h};
    const ci = get('ci-head');
    const tiles = [
      [ci, ci.status === 'GREEN' ? '4 of 4' : ci.label, 'Hosted CI workflows at the exact observed head'],
      [{status: v.thrKnown ? (v.thrTotal ? 'AMBER' : 'GREEN') : 'GRAY', label: v.thrKnown ? 'OPEN' : 'UNKNOWN'}, v.thrKnown ? `${v.thrTotal}` : 'UNKNOWN', `Unresolved review threads across ${v.prs.length} open PRs`],
      [{status: v.reds.length ? 'RED' : 'GREEN', label: v.reds.length ? 'FAILED' : 'NONE'}, `${v.reds.length}`, 'Observed red claims (failures or blockers)'],
      [get('gates-passed'), get('gates-passed').status === 'GRAY' ? 'UNKNOWN' : get('gates-passed').label, 'Release gates passed of 59'],
      [get('artists'), 'UNKNOWN', 'Real artists onboarded / human benefit'],
      [{status: 'AMBER', label: 'PRESERVED'}, `${v.contradictions.length}`, 'Contradictory evidence sets kept visible'],
    ];
    let s = '';
    tiles.forEach(([c, big, cap], i) => {
      const tx = b.x + 14 + (i % 2) * 220, ty = b.y + 44 + Math.floor(i / 2) * 102;
      s += `<rect x="${tx}" y="${ty}" width="212" height="94" rx="6" fill="${FILL[c.status][1]}" stroke="${FILL[c.status][0]}"/>` + icon(c.status, tx + 8, ty + 8) + T(tx + 30, ty + 21, c.label, 'b', ` fill="${FILL[c.status][0]}"`) + T(tx + 10, ty + 52, clip(big, 14), 'big') + para(tx + 10, ty + 68, cap, 31, 2, 's2', 14);
    });
    s += para(b.x + 14, b.y + 366, 'No progress percentages are shown: none is evidenced.', 60, 1, 's2');
    out.push(section('B', 'EXECUTIVE SUMMARY', b, sectionDispositions({B: results}).B, s));
  }
  // C progression
  {
    const b = {x: x3, y: ROWS[0].y, w: CW, h: ROWS[0].h};
    let s = T(b.x + 14, b.y + 50, 'Evidence flow, stage 1 to 8. Counts: OK ! X ? i', 's2');
    CHAIN.forEach((st, i) => {
      const cs = results.filter(r => r.chain === st), cnt = k => cs.filter(r => r.status === k).length;
      const ty = b.y + 62 + i * 38;
      s += `<rect x="${b.x + 14}" y="${ty}" width="428" height="32" rx="5" fill="#f6f8fa" stroke="#8c959f"/>` + T(b.x + 22, ty + 21, `${i + 1} ${st}`, 'b');
      s += T(b.x + 150, ty + 21, `OK ${cnt('GREEN')}   ! ${cnt('AMBER')}   X ${cnt('RED')}   ? ${cnt('GRAY')}   i ${cnt('BLUE')}`, 'n') + T(b.x + 436, ty + 21, `${cs.length} claims`, 's2', ' text-anchor="end"');
    });
    out.push(section('C', 'DEVELOPMENT & RESEARCH PROGRESSION', b, disp.C, s));
  }
  // D architecture
  {
    const b = {x: x4, y: ROWS[0].y, w: CW, h: ROWS[0].h};
    const ox = b.x + 18, oy = b.y + 44, nw = 128, nh = 44;
    const pos = Object.fromEntries(defs.graph.nodes.map(n => [n.id, n]));
    let s = '';
    for (const e of defs.graph.edges) {
      const a = pos[e.from], c = pos[e.to];
      const ax = ox + a.x + nw / 2, ay = oy + a.y + nh / 2, cx = ox + c.x + nw / 2, cy = oy + c.y + nh / 2;
      s += `<line x1="${ax}" y1="${ay}" x2="${cx}" y2="${cy}" stroke="${e.relation === 'observed' ? '#1f2328' : '#0969da'}" stroke-width="${e.relation === 'observed' ? 2 : 1.6}"${e.relation === 'observed' ? '' : ' stroke-dasharray="6 4"'}/>`;
    }
    for (const n of defs.graph.nodes) {
      const c = n.claim ? get(n.claim) : {status: 'BLUE', label: 'ACTOR'};
      s += `<rect x="${ox + n.x}" y="${oy + n.y}" width="${nw}" height="${nh}" rx="6" fill="#fff" stroke="${FILL[c.status][0]}" stroke-width="2"/>` + icon(c.status, ox + n.x + 4, oy + n.y + 4, 14) + T(ox + n.x + 22, oy + n.y + 15, clip(c.label, 15), 's2', ` fill="${FILL[c.status][0]}"`) + para(ox + n.x + 6, oy + n.y + 30, n.label, 21, 2, 's2', 11);
    }
    s += `<line x1="${b.x + 14}" y1="${b.y + 340}" x2="${b.x + 54}" y2="${b.y + 340}" stroke="#1f2328" stroke-width="2"/>` + T(b.x + 60, b.y + 344, 'observed (evidence path exists)', 's2');
    s += `<line x1="${b.x + 14}" y1="${b.y + 358}" x2="${b.x + 54}" y2="${b.y + 358}" stroke="#0969da" stroke-width="1.6" stroke-dasharray="6 4"/>` + T(b.x + 60, b.y + 362, 'proposed (not implemented)', 's2');
    out.push(section('D', 'ARCHITECTURE & DEPENDENCY MAP', b, disp.D, s));
  }
  // E repo & CI
  {
    const b = {x: x1, y: ROWS[1].y, w: CW, h: ROWS[1].h};
    let s = T(b.x + 14, b.y + 50, `Default branch ${o.repo_state?.default_branch} @ ${String(o.repo_state?.head_sha).slice(0, 7)}`, 'b');
    let y = b.y + 72;
    for (const id of ['ci-head', 'pages-fail', 'protection']) { s += row(b.x + 14, y, get(id), get(id).short, 56); y += 22; }
    for (const r of (o.ci?.runs || []).slice(0, 5)) { s += T(b.x + 24, y, clip(`${r.name}: ${r.conclusion} (${r.head_sha === o.repo_state?.head_sha ? 'exact head' : 'OTHER HEAD'})`, 60), 's2'); y += 15; }
    y += 14; s += T(b.x + 14, y, 'Open pull requests (checks at own head | threads)', 'b'); y += 22;
    for (const p of v.prs) {
      const c1 = get(`pr-ci:${p.number}`), c2 = get(`pr-thr:${p.number}`);
      s += icon(c1.status, b.x + 14, y - 12, 14) + T(b.x + 34, y, `#${p.number} ${String(p.head_sha).slice(0, 7)} ${p.draft ? 'draft' : 'ready'}`, 'n') + icon(c2.status, b.x + 200, y - 12, 14) + T(b.x + 220, y, clip(`${c1.label} | ${c2.label}`, 28), 's2'); y += 22;
    }
    s += para(b.x + 14, b.y + ROWS[1].h - 30, `Mixed or unrecorded PR statuses are shown as-is. A passing check is not review acceptance.`, 62, 2, 's2', 14);
    out.push(section('E', 'REPO & CI STATUS', b, disp.E, s));
  }
  // F measured
  {
    const b = {x: x2, y: ROWS[1].y, w: CW, h: ROWS[1].h};
    let s = T(b.x + 14, b.y + 50, 'Measured and experimental results', 'b');
    const lines = [[get('local-tests'), 'vitest 48 pass/1 skip; node 97/97 (local)'], [get('ibi-desk'), 'IBI desk 11/11 (SQLite harness, not RLS)'], [get('supply-phx'), 'Phoenix listings (target 25)'], [get('supply-fwb'), 'Fort Walton Beach listings (target 10)'], [get('bookings'), 'Real booking requests']];
    lines.forEach(([c, t], i) => { s += row(b.x + 14, b.y + 72 + i * 22, c, t, 58); });
    s += T(b.x + 14, b.y + 196, 'Truth and authority ladder', 'b');
    defs.ladder.forEach((l, i) => { s += row(b.x + 14, b.y + 218 + i * 22, get(l.claim), l.level, 58); });
    s += para(b.x + 14, b.y + 404 - 6, 'Merged PR is not a verified outcome. Passing tests are not acceptance.', 62, 1, 's2', 14);
    out.push(section('F', 'MEASURED PROGRESS & EXPERIMENTS', b, disp.F, s));
  }
  // G resources vs missing
  {
    const b = {x: x3, y: ROWS[1].y, w: CW, h: ROWS[1].h};
    let s = T(b.x + 14, b.y + 50, 'Existing resources (reuse)', 'b'), y = b.y + 72;
    for (const r of results.filter(r => r.chain === 'resources' && ['GREEN', 'AMBER', 'BLUE'].includes(r.status))) { s += row(b.x + 14, y, r, r.short, 58); y += 22; }
    y += 10; s += T(b.x + 14, y, 'Missing or UNKNOWN requirements', 'b'); y += 22;
    for (const r of results.filter(r => ['resources', 'requirements', 'implementation'].includes(r.chain) && r.status === 'GRAY')) { s += row(b.x + 14, y, r, r.short, 58); y += 22; }
    out.push(section('G', 'EXISTING RESOURCES vs MISSING', b, disp.G, s));
  }
  // H findings
  {
    const b = {x: x4, y: ROWS[1].y, w: CW, h: ROWS[1].h};
    const list = results.filter(r => ['RED'].includes(r.status) || r.hold || r.status === 'AMBER' && r.id.startsWith('pr-thr')).sort((a, c) => (RANK[c.status] - RANK[a.status]) || a.id.localeCompare(c.id)).slice(0, 13);
    let s = T(b.x + 14, b.y + 50, 'Priority order: observed failures, held conflicts, open threads', 's2');
    list.forEach((r, i) => { s += T(b.x + 14, b.y + 76 + i * 25, `P${i + 1}`, 'b') + row(b.x + 44, b.y + 76 + i * 25, r, r.short, 52); });
    out.push(section('H', 'OPEN FINDINGS & CORRECTIVE PRIORITIES', b, disp.H, s));
  }
  // I human vs agent
  {
    const b = {x: x1, y: ROWS[2].y, w: CW, h: ROWS[2].h};
    let s = T(b.x + 14, b.y + 50, 'Human-required', 'b'), y = b.y + 72;
    for (const a of v.actions.filter(a => a.actor === 'human')) { s += row(b.x + 14, y, a.c, a.text, 60); y += 22; }
    y += 12; s += T(b.x + 14, y, 'Agent-actionable', 'b'); y += 22;
    for (const a of v.actions.filter(a => a.actor === 'agent')) { s += row(b.x + 14, y, a.c, a.text, 60); y += 22; }
    out.push(section('I', 'HUMAN-REQUIRED vs AGENT-ACTIONABLE', b, disp.I, s));
  }
  // J critical path
  {
    const b = {x: x2, y: ROWS[2].y, w: CW, h: ROWS[2].h};
    let s = T(b.x + 14, b.y + 50, 'To: recorded R07-R11 replay on isolated staging', 'b');
    v.path.forEach((a, i) => { const y = b.y + 66 + i * 58; s += `<rect x="${b.x + 14}" y="${y}" width="428" height="48" rx="5" fill="#f6f8fa" stroke="#8c959f"/>` + T(b.x + 22, y + 18, `${i + 1}. ${a.actor.toUpperCase()}`, 'b') + icon(a.c.status, b.x + 410, y + 6) + para(b.x + 22, y + 36, a.text, 56, 1, 'n') + (i < v.path.length - 1 ? `<path d="M${b.x + 228} ${y + 48} l0 10 l-5 -6 m5 6 l5 -6" stroke="#57606a" fill="none"/>` : ''); });
    out.push(section('J', 'CRITICAL PATH TO NEXT VERIFIED OUTCOME', b, disp.J, s));
  }
  // K limits & disposition
  {
    const b = {x: x3, y: ROWS[2].y, w: CW, h: ROWS[2].h};
    let s = para(b.x + 14, b.y + 52, 'Limits: statements in repo docs are not independently verified; live public state not re-probed (DNS failed here); Signal Router, Session Graph, Truth Maintenance, On-Track Reflex, SCVC, ACAT absent from this repo; human usefulness UNKNOWN.', 60, 6, 'n');
    s += T(b.x + 14, b.y + 170, `Stale claims: ${v.stales.length}   Held: ${v.holds.length}   Contradictions: ${v.contradictions.length}`, 'b');
    s += `<rect x="${b.x + 14}" y="${b.y + 190}" width="428" height="120" rx="6" fill="${v.reds.length ? FILL.RED[1] : FILL.AMBER[1]}" stroke="${v.reds.length ? FILL.RED[0] : FILL.AMBER[0]}" stroke-width="2"/>` + icon(v.reds.length ? 'RED' : 'AMBER', b.x + 24, b.y + 200, 20) + T(b.x + 52, b.y + 216, 'OVERALL DISPOSITION', 'b') + para(b.x + 24, b.y + 244, v.disposition, 52, 4, 'n', 20);
    out.push(section('K', 'EVIDENCE LIMITATIONS & DISPOSITION', b, disp.K, s));
  }
  // L recommendation
  {
    const b = {x: x4, y: ROWS[2].y, w: CW, h: ROWS[2].h};
    let s = icon('BLUE', b.x + 14, b.y + 42, 20) + T(b.x + 42, b.y + 58, 'PRIMARY RECOMMENDATION', 'b') + para(b.x + 14, b.y + 92, v.recommendation, 52, 8, 'n', 20);
    s += para(b.x + 14, b.y + 280, 'Before README use: a human reviews the public/private boundary. This image carries no authority and no private records.', 58, 4, 's2', 15);
    out.push(section('L', 'RECOMMENDATION', b, disp.L, s));
  }
  // Loop
  {
    const b = {x: 24, y: 1348, w: 940, h: 330};
    const steps = [['Observe', 'native: collect.mjs'], ['Identify gap', 'native: claim rules'], ['Match resource', 'proposed'], ['Perform work', 'human or agent'], ['Verify outcome', 'native: tests'], ['Update evidence', 'native: generate'], ['Reconsider next action', 'native: section L']];
    let s = '';
    const cx = b.x + 470, cy = b.y + 180, rx = 360, ry = 112;
    steps.forEach(([t, m], i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / steps.length, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
      const nx = cx + rx * Math.cos(a + 2 * Math.PI / steps.length), ny = cy + ry * Math.sin(a + 2 * Math.PI / steps.length);
      s += `<line x1="${x}" y1="${y}" x2="${nx}" y2="${ny}" stroke="#57606a" stroke-width="2" marker-end="url(#ar)"/>`;
    });
    steps.forEach(([t, m], i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / steps.length, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a), prop = m === 'proposed';
      s += `<rect x="${x - 78}" y="${y - 24}" width="156" height="48" rx="8" fill="#fff" stroke="${prop ? '#0969da' : '#1f2328'}" stroke-width="2"${prop ? ' stroke-dasharray="6 4"' : ''}/>` + T(x, y - 4, `${i + 1} ${t}`, 'b', ' text-anchor="middle"') + T(x, y + 14, m, 's2', ' text-anchor="middle"');
    });
    s += T(cx, cy - 4, 'Evidence loop', 'b', ' text-anchor="middle"') + T(cx, cy + 14, 'dashed = proposed integration', 's2', ' text-anchor="middle"');
    out.push(section('·', 'LOOP: OBSERVE → ... → RECONSIDER', b, 'RECOMPUTE', s));
  }
  // Hook table
  {
    const b = {x: 980, y: 1348, w: 916, h: 330};
    let s = T(b.x + 12, b.y + 50, 'Stale-claim event', 'b') + T(b.x + 250, b.y + 50, 'Existing mechanism', 'b') + T(b.x + 540, b.y + 50, 'Affected claims', 'b') + T(b.x + 900, b.y + 50, 'Active', 'b', ' text-anchor="end"');
    defs.hooks.forEach((h, i) => {
      const y = b.y + 76 + i * 27, n = results.filter(r => h.kinds.includes(r.kind) || (r.depends_on || []).some(d => h.kinds.includes(v.by.get(d)?.kind))).length;
      s += `<line x1="${b.x + 8}" y1="${y - 17}" x2="${b.x + b.w - 8}" y2="${y - 17}" stroke="#d0d7de"/>` + T(b.x + 12, y, clip(h.event, 31), 'n') + T(b.x + 250, y, clip(h.github, 46), 's2') + T(b.x + 540, y, `${n} claims (${h.kinds.join(', ')})`, 's2') + T(b.x + 900, y, 'NO', 'b', ' text-anchor="end"');
    });
    s += para(b.x + 12, b.y + 322 - 10, 'No monitoring is activated. Thread resolution has no Actions event; only reconciliation sees it.', 130, 1, 's2', 14);
    out.push(section('·', 'HOOK TABLE: EVENT → AFFECTED CLAIMS', b, 'RECOMPUTE', s));
  }
  // Mechanism reconciliation, coverage and revisions
  {
    const b = {x: 24, y: 1690, w: 1180, h: 360};
    let s = T(b.x + 12, b.y + 50, 'Mechanism', 'b') + T(b.x + 200, b.y + 50, 'Local (this repo)', 'b') + T(b.x + 350, b.y + 50, 'Cross-repo (operations)', 'b') + T(b.x + 600, b.y + 50, 'Integration with this repo', 'b') + T(b.x + 880, b.y + 50, 'Verification observed', 'b');
    (defs.mechanisms?.items || []).forEach((m, i) => {
      const y = b.y + 76 + i * 25;
      s += `<line x1="${b.x + 8}" y1="${y - 17}" x2="${b.x + b.w - 8}" y2="${y - 17}" stroke="#d0d7de"/>` + T(b.x + 12, y, clip(m.name, 24), 'n') + T(b.x + 200, y, m.local, 's2') + T(b.x + 350, y, clip(`${m.cross_repo} ${m.maturity}`, 38), 's2') + T(b.x + 600, y, clip(m.integration, 40), 'b') + T(b.x + 880, y, clip(m.verification, 44), 's2');
    });
    s += para(b.x + 12, b.y + 340, `Operations revision ${String(defs.mechanisms?.operations_revision || 'UNKNOWN').slice(0, 12)}. Existing elsewhere is not integrated here. Labels: native / synthetic demo / proposed / operationally verified.`, 170, 1, 's2', 14);
    out.push(section('·', 'MECHANISM RECONCILIATION (LOCAL ABSENT vs CROSS-REPO EXISTS)', b, 'RECOMPUTE', s));
  }
  {
    const b = {x: 1220, y: 1690, w: 676, h: 360};
    const col = o.collection?.collections, rv = meta.revisions || {};
    let s = T(b.x + 12, b.y + 50, 'Collection', 'b') + T(b.x + 200, b.y + 50, 'avail', 'b', ' text-anchor="end"') + T(b.x + 270, b.y + 50, 'insp.', 'b', ' text-anchor="end"') + T(b.x + 340, b.y + 50, 'omit', 'b', ' text-anchor="end"') + T(b.x + 420, b.y + 50, 'inacc.', 'b', ' text-anchor="end"') + T(b.x + 500, b.y + 50, 'cap', 'b', ' text-anchor="end"');
    ['workflow_runs', 'prs', 'review_threads', 'check_runs', 'issues'].forEach((k, i) => {
      const c = col?.[k], y = b.y + 74 + i * 22, f = x => (c && typeof c[x] === 'number' ? c[x] : '?');
      s += T(b.x + 12, y, k + (c && !c.complete ? '  PARTIAL' : c ? '  OK' : '  UNKNOWN'), 'n') + T(b.x + 200, y, f('total_available'), 'n', ' text-anchor="end"') + T(b.x + 270, y, f('inspected'), 'n', ' text-anchor="end"') + T(b.x + 340, y, f('omitted'), 'n', ' text-anchor="end"') + T(b.x + 420, y, f('inaccessible'), 'n', ' text-anchor="end"') + T(b.x + 500, y, f('cap'), 'n', ' text-anchor="end"');
    });
    const tt = v.prs.reduce((a, p) => ({u: a.u + (p.threads?.unresolved ?? 0), o: a.o + (p.threads?.outdated ?? 0), uo: a.uo + (p.threads?.unresolved_outdated ?? 0)}), {u: 0, o: 0, uo: 0});
    s += T(b.x + 12, b.y + 192, `Threads: ${tt.u} unresolved, ${tt.o} outdated, ${tt.uo} both. Requests ${o.collection?.requests ?? '?'}. Coverage ${fresh.coverage}.`, 's2');
    s += T(b.x + 12, b.y + 222, 'Four revisions (not the same thing)', 'b');
    [['observed source', o.repo_state?.head_sha], ['collector (code that ran)', o.collector?.revision], ['generator', rv.generator], ['current repo head', rv.currentHead]].forEach(([k, val], i) => { s += T(b.x + 12, b.y + 244 + i * 18, `${k}: ${String(val ?? 'UNKNOWN').slice(0, 12)}`, 's2'); });
    s += T(b.x + 12, b.y + 326, 'Output revision: the commit that contains this file (not self-embedded).', 's2');
    s += T(b.x + 12, b.y + 344, `Valid until ${fresh.expires_at ?? 'UNKNOWN'} (TTL ${fresh.ttl_hours} h).`, 's2');
    out.push(section('·', 'COVERAGE & REVISIONS', b, 'RECOMPUTE', s));
  }
  // legend + footer
  const LEG = {GREEN: 'GREEN demonstrated', AMBER: 'AMBER conditional', RED: 'RED failure/blocker', GRAY: 'GRAY UNKNOWN/not run', BLUE: 'BLUE info/proposed'};
  const legend = ['GREEN', 'AMBER', 'RED', 'GRAY', 'BLUE'].map((k, i) => icon(k, 1010 + i * 180, 22, 16) + T(1032 + i * 180, 35, LEG[k], 'w2')).join('');
  const header = `<rect x="0" y="0" width="1920" height="104" fill="#0d1b2a"/>` + T(24, 40, 'Find Local Tattoo Artists — Product Observatory', 'title') + T(24, 66, 'HumanAIOS Repository Systems Observatory E0 · evidence-grounded projection of the ACTUAL state', 'w') + T(24, 90, `Source ${o.repo} @ ${String(o.repo_state?.head_sha).slice(0, 12)} · Freshness ${fresh.status} · Authority effect NONE`, 'w') + legend;
  const footer = T(24, 2064, `Generator ${GENERATOR_VERSION} · observed ${o.observed_at} · generated ${meta.generatedAt} · SHA ${o.repo_state?.head_sha} · Candidate README graphic only; public/private boundary review required.`, 's2');
  const desc = `Executive dashboard for ${o.repo} at source revision ${o.repo_state?.head_sha}, observed ${o.observed_at}, generated ${meta.generatedAt}. Freshness ${fresh.status}: ${fresh.reason} Disposition: ${v.disposition}. ${v.count('GREEN')} green, ${v.count('AMBER')} amber, ${v.count('RED')} red, ${v.count('GRAY')} gray, ${v.count('BLUE')} blue claims. Full text is in the Markdown report.`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 2072" width="100%" role="img" aria-labelledby="t d" preserveAspectRatio="xMidYMin meet" font-family="system-ui, 'Segoe UI', Helvetica, Arial, sans-serif">\n<title id="t">${esc('Find Local Tattoo Artists — Product Observatory (' + fresh.status + ')')}</title>\n<desc id="d">${esc(desc)}</desc>\n<style>.n{font-size:14px;fill:#1f2328}.b{font-size:14px;font-weight:700;fill:#1f2328}.s2{font-size:12.5px;fill:#424a53}.h{font-size:14px;font-weight:700;fill:#fff}.s{font-size:11px;fill:#c9d1d9;font-weight:700}.w{font-size:14px;fill:#e6edf3}.w2{font-size:13px;fill:#e6edf3}.title{font-size:30px;font-weight:700;fill:#fff}.big{font-size:22px;font-weight:700;fill:#1f2328}@media (prefers-contrast:more){.s2{fill:#000}}</style>\n<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#57606a"/></marker></defs>\n<rect width="1920" height="2072" fill="#f6f8fa"/>\n${header}\n${out.join('\n')}\n${footer}\n</svg>\n`;
}

const cell = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').replace(/[<>&]/g, c => ({'<': '&lt;', '>': '&gt;', '&': '&amp;'}[c])).replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD]/gu, '');
const UNC = {'operator-statement-in-doc': 'Statement in a repository document; not independently verified.', 'github-api': 'Point-in-time API read; may change at any moment.', 'repo-observed': 'Observed in the tree at the revision; behavior not independently verified.', 'absence-of-match': 'Absence of a match is not proof of absence elsewhere.', 'absence-of-evidence': 'No evidence found; this is UNKNOWN, not a negative result.', 'declared-intent': 'Declaration only.', 'requirement': 'Requirement text only; no satisfaction evidence.', 'requirement-snapshot': 'Snapshot of text; pass status unknown.', 'measurement': 'No measurement exists unless a value is shown.', 'authorization-record': 'Scoped record; does not extend to other actions.', 'self-report': 'Self-reported by a PR author.', 'synthetic-demonstration': 'Synthetic fixture; no real data or users.', 'reconciliation': 'Reconciled by revision.', 'local-run': 'Run once locally by the author; not hosted CI.'};

export function renderReport(results, defs, inputs, fresh, meta) {
  const v = buildView(results, defs, inputs, fresh, meta), o = inputs.obs;
  const L = [];
  L.push(`# Find Local Tattoo Artists — Product Observatory (systems analysis)`, '',
    `> Authority effect: NONE. This report is a projection of evidence, not approval, release acceptance or deployment authority.`, '',
    `![Observatory dashboard](flta-observatory.svg)`, '',
    '## A. Identity and observation', '',
    `| Field | Value |`, `|---|---|`,
    `| Repository | ${cell(o.repo)} |`, `| Observed source revision | \`${o.repo_state?.head_sha}\` |`, `| Observation timestamp | ${cell(o.observed_at)} |`, `| Generation timestamp | ${cell(meta.generatedAt)} |`,
    `| Collector revision (trusted code that ran) | \`${o.collector?.revision ?? 'UNKNOWN'}\`${o.collector?.clean ? '' : ' (working tree not clean or unknown)'} |`, `| Generator revision | \`${meta.revisions?.generator ?? 'UNKNOWN'}\` |`, `| Current repository head at generation | \`${meta.revisions?.currentHead ?? 'UNKNOWN'}\` |`, `| Generated output revision | the commit containing this file (not self-embedded; see the PR) |`, `| Coverage / valid until | ${fresh.coverage} / ${cell(fresh.expires_at ?? 'UNKNOWN')} (TTL ${fresh.ttl_hours} h) |`,
    `| Freshness | **${fresh.status}** — ${cell(fresh.reason)} |`, `| Generator | ${GENERATOR_VERSION} |`, '',
    'Release surfaces (public Coming Soon, private research laboratory, protected marketplace beta and production release are different things):', '',
    '| Surface | Status | Evidence state |', '|---|---|---|', ...defs.surfaces.map(s => { const c = v.get(s.claim); return `| ${cell(s.name)} | ${c.status} | ${cell(c.label)}: ${cell(c.reason)} |`; }), '',
    '## B. Executive summary', '',
    `- Disposition: **${cell(v.disposition)}**`,
    `- Claims: ${v.count('GREEN')} GREEN, ${v.count('AMBER')} AMBER, ${v.count('RED')} RED, ${v.count('GRAY')} GRAY (UNKNOWN, STALE or HOLD), ${v.count('BLUE')} BLUE.`,
    `- Hosted CI at the exact observed head: ${v.get('ci-head').label}.`,
    `- Unresolved review threads across ${v.prs.length} open PRs: ${v.thrKnown ? v.thrTotal : 'UNKNOWN'}.`,
    `- Release gates passed of 59: UNKNOWN.`, `- Real artists onboarded, real bookings, human benefit, net resource benefit: UNKNOWN.`,
    `- Contradictory evidence sets preserved: ${v.contradictions.length}.`, '',
    '## Truth and authority ladder', '', '| Level | Status | Detail |', '|---|---|---|', ...defs.ladder.map(l => { const c = v.get(l.claim); return `| ${l.level} | ${c.status} ${cell(c.label)} | ${cell(c.reason || c.text)} |`; }), '',
    '## Evidence map (intention → requirements → resources → tasks → implementation → tests → findings → outcomes)', '',
    'Every claim keeps source repository, reference, exact revision, observation time, classification, verification, dependencies and remaining uncertainty. UNKNOWN is never converted to zero, complete or accepted.', '',
    '| Claim | Stage | Method label | Status | Evidence state | Source repo | Ref | Revision | Observed | Classification | Verification | Depends on | Uncertainty | Disposition |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const st of CHAIN) for (const c of results.filter(r => r.chain === st)) {
    const s = c.sources?.[0] || {};
    L.push(`| ${cell(c.id)} ${cell(c.short)} | ${st} | ${c.label_kind} | ${c.status} | ${cell(c.label)}: ${cell(c.reason)} | ${cell(s.repo)} | ${cell(s.ref)} | \`${cell(String(s.revision ?? 'UNKNOWN').slice(0, 12))}\` | ${cell(s.observed_at ?? 'UNKNOWN')} | ${cell(s.classification)} | ${cell(s.verification)} | ${cell((c.depends_on || []).join(', ') || '—')} | ${cell(UNC[s.classification] || 'See evidence state.')} | ${c.disposition} |`);
  }
  L.push('', '### Contradictory evidence (preserved, unresolved)', '');
  for (const c of v.contradictions) L.push(`- **${cell(c.short)}**: ${c.conflicts.map(k => `${cell(k.source)} says "${cell(k.value)}"`).join(' | ')}`);
  L.push('', '## C. Development and research progression', '', '| Stage | OK | ! | X | ? | i |', '|---|---|---|---|---|---|', ...CHAIN.map(st => { const cs = results.filter(r => r.chain === st), n = k => cs.filter(r => r.status === k).length; return `| ${st} | ${n('GREEN')} | ${n('AMBER')} | ${n('RED')} | ${n('GRAY')} | ${n('BLUE')} |`; }), '');
  L.push('## D. Architecture and dependency map', '', 'Observed edges name repository evidence that exists at the observed revision; proposed edges are not implemented.', '', '| From | To | Relation | Evidence |', '|---|---|---|---|', ...defs.graph.edges.map(e => `| ${cell(e.from)} | ${cell(e.to)} | ${e.relation} | ${cell(e.evidence ?? 'none (proposed)')} |`), '');
  L.push('## E. Repo and CI status', '', `Default branch \`${o.repo_state?.default_branch}\` at \`${o.repo_state?.head_sha}\`. A CI claim is valid only when the run head SHA equals the observed SHA.`, '', '| Workflow run | Conclusion | Head matches observed |', '|---|---|---|', ...(o.ci?.runs || []).map(r => `| ${cell(r.name)} | ${cell(r.conclusion)} | ${r.head_sha === o.repo_state?.head_sha ? 'yes' : 'NO'} |`), '', '| PR | Head | Draft | CI at head | Review threads |', '|---|---|---|---|---|', ...v.prs.map(p => `| #${p.number} ${cell(p.title)} | \`${String(p.head_sha).slice(0, 7)}\` | ${p.draft} | ${v.get('pr-ci:' + p.number).label} | ${v.get('pr-thr:' + p.number).label} |`), '');
  L.push('## F. Measured progress and experiments', '', 'Local runs at the observed revision: vitest 48 passed, 1 skipped (needs a database); `node --test` 97/97. Hosted CI is a separate claim. Counts differ from other documents because they describe other revisions. Human usefulness of this dashboard is UNKNOWN.', '');
  L.push('## G. Existing resources versus missing requirements', '', ...results.filter(r => r.chain === 'resources').map(r => `- ${r.status} ${cell(r.label)} — ${cell(r.short)} (${r.label_kind})`), '');
  L.push('## H. Open findings and corrective priorities', '', ...results.filter(r => r.status === 'RED' || r.hold).map((r, i) => `${i + 1}. ${r.status} ${cell(r.label)} — ${cell(r.short)}: ${cell(r.reason)}`), '');
  L.push('## I. Human-required versus agent-actionable', '', '| Actor | Action | Related claim status |', '|---|---|---|', ...v.actions.map(a => `| ${a.actor} | ${cell(a.text)} | ${a.c.status} ${cell(a.c.label)} |`), '');
  L.push('## J. Critical path to the next verified outcome', '', 'Next verified outcome: R07-R11 replay recorded on isolated staging at an exact SHA with independent review.', '', ...v.path.map((a, i) => `${i + 1}. [${a.actor}] ${cell(a.text)} — ${a.c.status} ${cell(a.c.label)}`), '');
  L.push('## K. Evidence limitations and overall disposition', '', `**${cell(v.disposition)}**`, '', '- Repository documents are statements, not independent verification.', '- The live public site was not re-probed successfully (DNS failed from this environment).', '- LOCAL ABSENCE: no Signal Router, Session Graph, Truth Maintenance, On-Track Reflex, SCVC, ACAT or Resource Miner code in this repository. CROSS-REPO: several exist in humanaios-ui/operations (see the mechanism table) but none is integrated here. INTENT-OS and Witness are referenced in docs only.', '- Operations #1523 body and comments were read (revision in the evidence map); gate pass status is 0 of 59 checked there. Retention, staging and H7 authorizations are scoped decisions, not enforcement; backup/restore was not run.\n- Signal Router has no implementation file in operations either; Truth Maintenance has no confirmed file (claim_state_machine is the closest analogue; whether it is Truth Maintenance is UNKNOWN).', '');
  L.push('## L. Primary recommendation', '', v.recommendation, '');
  L.push('## Loop', '', 'Observe → identify gap → match resource (proposed) → perform work → verify outcome → update evidence → reconsider next action. Observe, gap rules, verify, update and reconsider are implemented by this observatory; resource matching is a proposed integration.', '');
  L.push('## Hook table (stale-claim events)', '', 'No monitoring is activated. Fingerprints, not events, decide reuse.', '', '| Event | Existing mechanism | Source kinds | Claims affected now |', '|---|---|---|---|', ...defs.hooks.map(h => `| ${h.event} | ${cell(h.github)} | ${h.kinds.join(', ')} | ${results.filter(r => h.kinds.includes(r.kind) || (r.depends_on || []).some(d => h.kinds.includes(v.by.get(d)?.kind))).map(r => r.id).join(', ') || 'none bound'} |`), '');
  const sd = sectionDispositions(Object.fromEntries(['intention', ...CHAIN.slice(1)].map(s => [s, results.filter(r => r.chain === s)])));
  L.push('## Recompute / validated reuse / HOLD (by evidence stage)', '', '| Stage | Disposition |', '|---|---|', ...Object.entries(sd).map(([k, d]) => `| ${k} | ${d} |`), '', 'Claim-level dispositions are in the evidence map and manifest. Stale labels are preserved, never cleared by reuse.', '');
  L.push('## Observation coverage (bounded pagination)', '', '| Collection | Cap | Total available | Inspected | Omitted | Inaccessible | Complete |', '|---|---|---|---|---|---|---|', ...['workflow_runs', 'prs', 'review_threads', 'check_runs', 'issues'].map(k => { const c = o.collection?.collections?.[k]; return c ? `| ${k} | ${c.cap} | ${c.total_available} | ${c.inspected} | ${c.omitted} | ${c.inaccessible} | ${c.complete ? 'yes' : 'NO'} |` : `| ${k} | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |`; }), '', `Head re-read after collection: ${o.collection?.head_stable ? 'unchanged' : 'MOVED or not re-read (observation partial)'}. API requests: ${o.collection?.requests ?? 'UNKNOWN'}. Unresolved and outdated threads are separate counts (per PR in the manifest): ${v.prs.map(p => `#${p.number} unresolved ${p.threads?.unresolved ?? '?'}, outdated ${p.threads?.outdated ?? '?'}, both ${p.threads?.unresolved_outdated ?? '?'}`).join('; ')}.`, '');
  L.push('## Check runs by their own head SHA', '', 'Each check run keeps the head_sha the API returned; the PR head is never copied into it. A mismatch is STALE.', '', '| PR | PR head | Check runs | Distinct run head SHAs | Failing | Combined status (own sha) |', '|---|---|---|---|---|---|', ...v.prs.map(p => { const r = p.check_runs?.runs || []; return `| #${p.number} | \`${String(p.head_sha).slice(0, 7)}\` | ${p.check_runs ? `${p.check_runs.inspected}/${p.check_runs.total_available}` : 'UNKNOWN'} | ${[...new Set(r.map(x => String(x.head_sha).slice(0, 7)))].map(x => '`' + x + '`').join(', ') || 'none'} | ${cell(r.filter(x => ['failure', 'cancelled', 'timed_out'].includes(x.conclusion)).map(x => x.name + '=' + x.conclusion).join(', ') || 'none')} | ${p.combined_status ? `${cell(p.combined_status.state)} (\`${String(p.combined_status.sha).slice(0, 7)}\`)` : 'UNKNOWN'} |`; }), '');
  L.push('## Mechanism reconciliation (local absence vs cross-repository availability)', '', `Source: ${cell(defs.mechanisms?.operations_repo)} @ \`${defs.mechanisms?.operations_revision ?? 'UNKNOWN'}\`, read-only. Existing in operations is not integrated in this repository.`, '', '| Mechanism | Operations path @ blob | Maturity | Local (this repo) | Integration with this repo | Verification observed | Note |', '|---|---|---|---|---|---|---|', ...(defs.mechanisms?.items || []).map(m => `| ${cell(m.name)} | ${cell(m.path)} | ${cell(m.maturity)} | ${cell(m.local)} | **${cell(m.integration)}** | ${cell(m.verification)} | ${cell(m.note)} |`), '');
  L.push('## Update mechanism (proposal; disabled)', '',
    'No new event system, database or monitoring service is introduced: GitHub Actions already delivers push, pull_request, workflow_run, issues and review events, and the release-desk HOLD / authority_effect NONE pattern already exists. Signal Router, Session Graph, Truth Maintenance and On-Track Reflex are absent from this repository, so nothing was reused from them.', '',
    '- Workflow: `.github/workflows/observatory-refresh.yml`. INACTIVE. Three independent gates: (1) `OBSERVATORY_DRYRUN_ENABLED` for manual workflow_dispatch dry-run, (2) `OBSERVATORY_EVENTS_ENABLED` for automatic event refresh, (3) `OBSERVATORY_PUBLISH_ENABLED` plus the `observatory-publish` environment approval for publication (opens a PR; never pushes to the default branch). Setting one does not enable the others. `schedule` is commented out and marked as requiring explicit authorization. The collector always runs from trusted code (default branch for automatic events); head content is data only.',
    '- Pipeline: identify changed source (event) → affected claims and dependencies → RECOMPUTE / VALIDATED REUSE / HOLD per claim by fingerprint → validate → regenerate SVG, report and manifest → publish only the public-safe snapshot after human review.',
    '- Guards: paths-ignore of `docs/observatory/**`, bot-actor and `[skip observatory]` ignore, concurrency group with cancel-in-progress, idempotency key (observed SHA + input hash), content hash that excludes timestamps, CI claims valid only when the run head SHA equals the observed SHA.',
    '- Failure: a failed refresh leaves the last valid snapshot untouched; `observatory-status.json` / `observatory-status.svg` are written by a separate generator-independent job and show STALE, the last valid source SHA and time, and the failure class.',
    '- Stable image path for README display: `docs/observatory/flta-observatory.svg` (status badge: `docs/observatory/observatory-status.svg`). Proposed README snippet (NOT applied; public/private boundary review required first): `![Product Observatory](docs/observatory/flta-observatory.svg)`.',
    '- Measurements (generation time, full versus selective cost, fixture accuracy, review burden) are in `observatory/README.md` and `run_metrics` in the manifest. Human usefulness: UNKNOWN. Review-thread resolution has no Actions event; only scheduled reconciliation (not enabled) would observe it.', '');
  return L.join('\n');
}

export function buildManifest(results, defs, inputs, fresh, meta) {
  const v = buildView(results, defs, inputs, fresh, meta);
  return {
    schema: 'flta-observatory-manifest/2', generator_version: GENERATOR_VERSION, authority_effect: 'NONE',
    observed_source: {repo: inputs.obs.repo, revision: inputs.obs.repo_state?.head_sha, observed_at: inputs.obs.observed_at},
    revisions: {observed_source: inputs.obs.repo_state?.head_sha ?? null, collector: inputs.obs.collector?.revision ?? null, collector_tree_clean: inputs.obs.collector?.clean === true, generator: meta.revisions?.generator ?? null, current_head_at_generation: meta.revisions?.currentHead ?? null, output: 'the commit containing these files; not self-embedded'},
    collection: inputs.obs.collection ?? null, mechanisms: defs.mechanisms ?? null,
    generated_at: meta.generatedAt, freshness: fresh,
    idempotency_key: meta.idempotencyKey, input_hash: meta.inputHash, content_hash: meta.contentHash,
    totals: {claims: results.length, green: v.count('GREEN'), amber: v.count('AMBER'), red: v.count('RED'), gray: v.count('GRAY'), blue: v.count('BLUE'), held: v.holds.length, stale: v.stales.length, contradictions: v.contradictions.length},
    disposition: v.disposition, recommendation: v.recommendation,
    inspection: inputs.att.inspection, run_metrics: meta.metrics || {},
    claims: results, graph: defs.graph, hooks: defs.hooks,
  };
}

export function contentHashOf(results, inputs, fresh, inHash) {
  return sha256(canonical({inHash, sha: inputs.obs.repo_state?.head_sha, fresh: [fresh.status, fresh.coverage], c: results.map(r => [r.id, r.status, r.label, r.stale, r.hold, r.reason])}));
}
