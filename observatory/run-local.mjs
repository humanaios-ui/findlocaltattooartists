// Local simulation of the refresh workflow's steps (observe -> generate --dry-run -> classify -> status), for checking a
// candidate branch before any workflow is enabled. Offline when --observations is given; otherwise it runs the real
// read-only collector (needs an authenticated `gh`). Writes only under --out. Activates nothing.
import {spawnSync} from 'node:child_process';
import {mkdirSync, writeFileSync, readFileSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const out = arg('out', 'observatory-local-out');
const now = arg('now', new Date().toISOString());
const node = (script, args) => spawnSync('node', [join(HERE, script), ...args], {encoding: 'utf8'});

mkdirSync(out, {recursive: true});
let cls = 'NONE';
let obsPath = arg('observations', '');
if (!obsPath) {
  obsPath = join(out, 'observations.json');
  const c = node('collect.mjs', ['--out', obsPath]);
  if (c.status !== 0) cls = 'COLLECTION_FAILED';
}
let currentHead = arg('current-head', '');
if (cls === 'NONE') {
  if (!existsSync(obsPath)) cls = 'INPUT_MISSING';
  else {
    if (!currentHead) currentHead = JSON.parse(readFileSync(obsPath, 'utf8')).repo_state?.head_sha ?? '';
    const g = node('generate.mjs', ['--observations', obsPath, '--prev-dir', arg('prev-dir', join(HERE, '..', 'docs', 'observatory')), '--out', join(out, 'snapshot'), '--current-head', currentHead, '--generated-at', now, '--dry-run']);
    writeFileSync(join(out, 'decision.json'), g.stdout);
    if (g.status !== 0) cls = (/^FAILURE_CLASS=([A-Z_]+)$/m.exec(g.stderr) || [])[1] || 'UNKNOWN';
  }
}
writeFileSync(join(out, 'failure-class.txt'), cls + '\n');
const prev = arg('prev-dir', join(HERE, '..', 'docs', 'observatory'));
const snapDir = existsSync(join(out, 'snapshot', 'flta-observatory.manifest.json')) ? join(out, 'snapshot') : prev;
const s = node('status.mjs', ['--snapshot-dir', snapDir, '--out', out, '--run-result', cls === 'NONE' ? 'success' : 'failure', '--failure-class', cls, '--current-head', currentHead, '--now', now]);
process.stdout.write(s.stdout);
process.exitCode = cls === 'NONE' ? 0 : 1;
