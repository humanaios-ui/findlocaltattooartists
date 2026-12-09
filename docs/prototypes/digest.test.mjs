import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash,webcrypto} from 'node:crypto';import vm from 'node:vm';
const html=readFileSync(new URL('./flta-studio-e0.html',import.meta.url),'utf8');
const exact=html.match(/async function digest\(blob\)\{[^\n]*\}/)?.[0];assert.ok(exact,'digest function absent');
const evaluate=crypto=>vm.runInNewContext(exact+';digest',{crypto,Uint8Array,Array});
const b=new Blob(['synthetic bytes']);
test('exact digest source with Node WebCrypto matches independent SHA256',async()=>assert.equal(await evaluate(webcrypto)(b),createHash('sha256').update(Buffer.from(await b.arrayBuffer())).digest('hex')));
test('unsupported crypto returns unknown',async()=>assert.equal(await evaluate(undefined)(b),null));
test('digest rejection returns unknown',async()=>assert.equal(await evaluate({subtle:{digest:()=>Promise.reject(Error('fixture'))}})(b),null));
