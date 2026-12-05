import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const file=process.argv[2]||new URL('./flta-studio-e0.html',import.meta.url);const html=readFileSync(file,'utf8');
for(const tag of ['script','style']){const blocks=[...html.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`,'g'))];assert.equal(blocks.length,1);const expected=createHash('sha256').update(blocks[0][1]).digest('base64');assert.ok(html.includes(`${tag}-src 'sha256-${expected}'`),`${tag} CSP mismatch`)}
assert.ok(html.includes("default-src 'none'"));assert.ok(html.includes("connect-src 'none'"));assert.ok(!html.includes("'unsafe-inline'"));console.log('CSP hash check PASS');
