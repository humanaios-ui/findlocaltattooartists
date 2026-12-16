// Test helpers using Node built-ins only. The repository declares no YAML or XML parser, and tests must not import
// undeclared packages, so this is a deliberately small YAML subset reader (block maps/lists, quoted and plain scalars,
// flow lists, folded/literal block scalars, comments) sufficient for the observatory workflow, plus a small evaluator
// for the GitHub Actions `if:` expression subset the workflow uses. Unsupported syntax throws instead of guessing.

export function parseYaml(src) {
  const raw = src.split('\n');
  let i = 0;
  const indent = l => l.length - l.trimStart().length;
  const blank = l => l.trim() === '' || l.trim().startsWith('#');
  const skip = () => { while (i < raw.length && blank(raw[i])) i++; };

  function scalar(s) {
    s = s.trim();
    if (s[0] === '"' || s[0] === "'") {
      const q = s[0]; let j = 1, out = '';
      for (; j < s.length; j++) {
        if (s[j] === '\\' && q === '"') { out += s[j + 1]; j++; continue; }
        if (s[j] === q) { if (q === "'" && s[j + 1] === "'") { out += "'"; j++; continue; } break; }
        out += s[j];
      }
      if (j >= s.length) throw new Error(`unterminated quote: ${s}`);
      return out;
    }
    const hash = s.search(/\s#/);
    if (hash >= 0) s = s.slice(0, hash).trim();
    if (s.startsWith('[')) {
      if (!s.endsWith(']')) throw new Error(`unsupported flow sequence: ${s}`);
      const inner = s.slice(1, -1).trim();
      return inner ? inner.split(',').map(scalar) : [];
    }
    if (s.startsWith('{')) throw new Error('unsupported flow mapping');
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (s === 'null' || s === '~' || s === '') return null;
    if (/^-?\d+$/.test(s)) return Number(s);
    return s;
  }

  function blockScalar(style, parentIndent) {
    const lines = [];
    while (i < raw.length && (raw[i].trim() === '' || indent(raw[i]) > parentIndent)) lines.push(raw[i++]);
    const base = Math.min(...lines.filter(l => l.trim()).map(indent));
    const body = lines.map(l => l.slice(Math.min(base, indent(l)))).map(l => l.replace(/\s+$/, ''));
    while (body.length && body[body.length - 1] === '') body.pop();
    const text = style[0] === '>' ? body.join(' ') : body.join('\n');
    return style.endsWith('-') ? text : text + '\n';
  }

  function parseNode() {
    skip();
    if (i >= raw.length) return null;
    const t = raw[i].trim();
    return t === '-' || t.startsWith('- ') ? parseList(indent(raw[i])) : parseMap(indent(raw[i]));
  }

  function parseList(ind) {
    const out = [];
    for (skip(); i < raw.length && indent(raw[i]) === ind && /^-(\s|$)/.test(raw[i].trim()); skip()) {
      const rest = raw[i].trim().slice(1).trim();
      if (/^[^\s'"#\[{][^:]*:(\s|$)/.test(rest)) { raw[i] = ' '.repeat(ind + 2) + rest; out.push(parseMap(ind + 2)); }
      else { i++; out.push(rest === '' ? parseNode() : scalar(rest)); }
    }
    return out;
  }

  function parseMap(ind) {
    const out = {};
    for (skip(); i < raw.length && indent(raw[i]) === ind && !/^-(\s|$)/.test(raw[i].trim()); skip()) {
      const m = /^([^\s#'"][^:]*?):(?:\s+(.*))?$/.exec(raw[i].trim());
      if (!m) throw new Error(`unsupported YAML line: ${raw[i]}`);
      i++;
      const v = (m[2] ?? '').trim();
      if (/^[>|][+-]?$/.test(v)) out[m[1]] = blockScalar(v, ind);
      else if (v === '' || v.startsWith('#')) {
        skip();
        if (i < raw.length && (indent(raw[i]) > ind || (indent(raw[i]) === ind && /^-(\s|$)/.test(raw[i].trim())))) out[m[1]] = parseNode();
        else out[m[1]] = null;
      } else out[m[1]] = scalar(v);
    }
    return out;
  }

  return parseNode();
}

// GitHub expression subset: || && ! == != ( ) , string/boolean/number literals, dotted context paths, contains(), always().
export function evalExpr(expr, ctx) {
  const toks = [];
  const re = /\s*(?:('(?:[^']|'')*')|(&&|\|\||==|!=|!|\(|\)|,)|([A-Za-z_][\w.\-]*)|(\d+(?:\.\d+)?))/y;
  let p = 0;
  while (p < expr.length) {
    re.lastIndex = p;
    const m = re.exec(expr);
    if (!m) { if (/^\s*$/.test(expr.slice(p))) break; throw new Error(`bad expression near: ${expr.slice(p)}`); }
    p = re.lastIndex;
    toks.push(m[1] !== undefined ? {s: m[1].slice(1, -1).replace(/''/g, "'")} : m[2] ? {op: m[2]} : m[3] ? {id: m[3]} : {n: Number(m[4])});
  }
  let k = 0;
  const truthy = v => !(v === '' || v === null || v === undefined || v === false || v === 0);
  const lookup = path => path.split('.').reduce((o, key) => (o == null ? null : o[key] ?? null), ctx);
  const norm = v => (typeof v === 'string' ? v.toLowerCase() : v);
  const eq = (a, b) => {
    if (a == null) a = ''; if (b == null) b = '';
    if (typeof a === 'boolean' || typeof b === 'boolean') return Boolean(a) === Boolean(b) && String(a).toLowerCase() === String(b).toLowerCase();
    return norm(a) === norm(b);
  };
  const peek = () => toks[k], op = o => peek()?.op === o && (k++, true);
  function or() { let v = and(); while (op('||')) { const r = and(); v = truthy(v) ? v : r; } return v; }
  function and() { let v = eqs(); while (op('&&')) { const r = eqs(); v = truthy(v) ? r : v; } return v; }
  function eqs() {
    let v = un();
    for (;;) { if (op('==')) v = eq(v, un()); else if (op('!=')) v = !eq(v, un()); else return v; }
  }
  function un() { return op('!') ? !truthy(un()) : prim(); }
  function prim() {
    const t = toks[k++];
    if (!t) throw new Error('unexpected end');
    if (t.op === '(') { const v = or(); if (!op(')')) throw new Error('missing )'); return v; }
    if (t.s !== undefined) return t.s;
    if (t.n !== undefined) return t.n;
    if (t.id === 'true') return true;
    if (t.id === 'false') return false;
    if (t.id === 'null') return null;
    if (peek()?.op === '(') {
      k++;
      const args = [];
      if (!op(')')) { do args.push(or()); while (op(',')); if (!op(')')) throw new Error('missing )'); }
      if (t.id === 'always') return true;
      if (t.id === 'contains') return String(args[0] ?? '').toLowerCase().includes(String(args[1] ?? '').toLowerCase());
      throw new Error(`unsupported function ${t.id}`);
    }
    return lookup(t.id);
  }
  const v = or();
  if (k !== toks.length) throw new Error('trailing tokens');
  return truthy(v);
}

// Which jobs run for a given context. A job without a status-check function (always()) is skipped when a needed job did not succeed.
export function simulateJobs(wf, {event, vars = {}, inputs = {}, actor = 'a-human', message = '', results = {}}) {
  const ctx = {github: {event_name: event, actor, event: {head_commit: {message}, repository: {default_branch: 'main'}}}, vars, inputs, needs: {}};
  const state = {};
  const order = Object.keys(wf.jobs).sort((a, b) => ((wf.jobs[a].needs ? 1 : 0) - (wf.jobs[b].needs ? 1 : 0)));
  for (const name of order) {
    const job = wf.jobs[name], needs = [].concat(job.needs || []);
    ctx.needs = Object.fromEntries(needs.map(n => [n, {result: state[n]?.result ?? 'skipped'}]));
    const cond = job.if === undefined ? 'success()' : String(job.if);
    const hasAlways = /always\(\)/.test(cond);
    const needsOk = needs.every(n => state[n]?.result === 'success');
    let run;
    try { run = (hasAlways || needsOk) && (job.if === undefined ? true : evalExpr(cond, ctx)); } catch (e) { throw new Error(`${name}: ${e.message}`); }
    state[name] = {ran: run, result: run ? (results[name] ?? 'success') : 'skipped'};
  }
  return Object.fromEntries(Object.entries(state).filter(([, s]) => s.ran).map(([n, s]) => [n, s.result]));
}
