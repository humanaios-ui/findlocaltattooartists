import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const page=read('./index.html');
const names=[...page.matchAll(/<div class="style-list"[^>]*>([\s\S]*?)<\/div>/g)][0]?.[1]?.match(/<span>[^<]+<\/span>/g)?.map(x=>x.slice(6,-7));
const fixture=JSON.parse(read('../fixture.json'));
const cases=JSON.parse(read('../transmission-cases-e3.json'));
const officialSource=read('../../../src/lib/styles.ts');
const officialBlock=officialSource.match(/export const STYLES\s*=\s*\[([\s\S]*?)\]\s*as const/);
assert(officialBlock,'Missing canonical official style array');
const official=[...officialBlock[1].matchAll(/\{\s*slug:\s*"([^"]+)"\s*,\s*name:\s*"([^"]+)"\s*\}/g)].map(m=>({slug:m[1],name:m[2]}));
const encodeText=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]);

test('style text comparison preserves literal entity-looking text',()=>{
 assert.equal(encodeText('Black & Grey'),'Black &amp; Grey');
 assert.equal(encodeText('&lt;'), '&amp;lt;');
 assert.equal(encodeText('<>'), '&lt;&gt;');
});

test('14 exact live FLTA styles are identical in both variants',()=>{
 assert.equal(official.length,14);
 assert.deepEqual(fixture.styles.map(x=>({slug:x.slug,name:x.name})),official);
 assert.deepEqual(names,official.map(x=>encodeText(x.name)));
 assert.equal((page.match(/class="style-list"/g)||[]).length,1);
});

test('nine evidenced case IDs and source URLs match existing E3 research',()=>{
 assert.equal(cases.cases.length,9);
 const ids=[...page.matchAll(/<article class="history-card" id="([^"]+)"/g)].map(x=>x[1]);
 assert.deepEqual(ids,cases.cases.map(x=>x.id));
 for(const c of cases.cases){
   assert(c.evidence?.url?.startsWith('https://'));
   assert(page.includes(`href="${c.evidence.url.replaceAll('&','&amp;')}"`),c.id+' source missing');
   assert.equal(c.visual_asset_permission,'UNKNOWN_LINK_ONLY');
 }
});

test('A and B share precisely one immutable history/quiz DOM',()=>{
 assert.equal((page.match(/id="room"/g)||[]).length,1);
 assert.equal((page.match(/id="quiz"/g)||[]).length,1);
 assert.equal((page.match(/id="enter"/g)||[]).length,1);
 assert.equal((page.match(/<article class="history-card"/g)||[]).length,9);
 assert.match(page,/id="a" aria-pressed="true"/);
 assert.match(page,/id="b" aria-pressed="false"/);
 assert.match(page,/href="#room" id="enter"/);
 assert.doesNotMatch(page,/data-variant="A"|data-variant="B"/);
});

test('pulse is opt-in, silent, transient and separately skippable',()=>{
 assert.match(page,/variant==='A'\|\|window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
 assert.match(page,/data-pulsing/);
 assert.match(page,/setTimeout\(\(\)=>\{go\(\)/);
 assert.match(page,/skip\.addEventListener\('click'/);
 assert.match(page,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(page,/prefers-reduced-motion:reduce/);
 assert.match(page,/role="status" aria-live="polite"/);
 assert.doesNotMatch(page,/new Audio|AudioContext|play\(|autoplay|<audio/i);
});

test('no network calls, telemetry, private records or authentic image claim',()=>{
 for(const forbidden of [/\bfetch\s*\(/,/XMLHttpRequest/,/sendBeacon/,/localStorage/,/sessionStorage/,/WebSocket\s*\(/,/<img\b/i,/<script[^>]+src=/i,/<form[^>]+action=/i,/anderson family/i,/gedcom/i]){
   assert.doesNotMatch(page,forbidden);
 }
 assert.match(page,/Gorilla is a simple geometric placeholder/);
 assert.match(page,/no data was transmitted/);
 assert.match(page,/not the uploaded photograph/);
});

test('no demonstrated historical artist genealogy or new user authority',()=>{
 assert.equal(cases.authority_effect,'NONE');
 assert.equal(cases.deployment,'RESEARCH_ONLY');
 assert.equal(cases.unresolved.unique_styles_origins_verified,0);
 assert.equal(cases.unresolved.artist_specific_knowledge_adoption,'NOT_MEASURED');
 assert.match(page,/shared visual style does not prove/i);
 assert.match(page,/No single pan-Indigenous tattoo origin/i);
});

test('baseline/prototype differences do not change sources, filters or user consent',()=>{
 assert.match(page,/A · Plain link/);
 assert.match(page,/B · DRIP pulse/);
 assert.match(page,/the same source-linked history/i);
 assert.match(page,/a\.addEventListener\('click',\(\)=>setVariant\('A'\)\)/);
 assert.match(page,/b\.addEventListener\('click',\(\)=>setVariant\('B'\)\)/);
 assert.match(page,/No personal data is collected/);
});