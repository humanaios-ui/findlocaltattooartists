import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = (path) => readFileSync(new URL(path,import.meta.url),'utf8');
const study=JSON.parse(read('./transmission-cases-e3.json'));
const fixture=JSON.parse(read('./fixture.json'));
const styleFile=read('../../src/lib/styles.ts');
const match=styleFile.match(/export const STYLES\s*=\s*\[([\s\S]*?)\]\s*as const/);
assert(match,'Missing canonical FLTA style declaration');
const official=[...match[1].matchAll(/\{\s*slug:\s*"([^"]+)"\s*,\s*name:\s*"([^"]+)"\s*\}/g)].map(x=>({slug:x[1],name:x[2]}));
const bySlug=new Map(official.map(s=>[s.slug,s]));
const cases=study.cases;

test('original FLTA taxonomy retains all fourteen exact style names and slugs',()=>{
 assert.equal(official.length,14);
 assert.deepEqual(official,fixture.styles.map(({slug,name})=>({slug,name})));
 for(const c of cases)assert.equal(c.style_context.label,bySlug.get(c.style_context.slug)?.name);
});
test('nine distinct, source-linked historical practices; no fabricated named teachers',()=>{
 assert.equal(cases.length,9);
 assert.equal(new Set(cases.map(c=>c.id)).size,9);
 assert.equal(new Set(cases.map(c=>c.mechanism)).size,9);
 for(const c of cases){
   assert.match(c.evidence.url,/^https:\/\//);
   assert(c.evidence.publisher.length>3&&c.evidence.claim.length>60);
   assert.equal(c.transmission_edge.evidence_status,'SUPPORTED_AS_BOUNDED_CONTEXT');
   assert.equal(c.transmission_edge.rights_to_reproduce,'NOT_ESTABLISHED');
   assert.equal(c.visual_asset_permission,'UNKNOWN_LINK_ONLY');
   assert.equal(c.public_artifacts_copied,false);
   assert.equal(c.real_artist_marketplace_connection,'NONE');
   assert.equal(c.authority_effect,'NONE');
   assert(c.unknown_or_limit.length>24);
 }
});
test('a published design is not person-to-person teaching; a studio practice is not a teacher',()=>{
 const named=cases.filter(c=>c.transmission_edge.specific_person_to_person_link_verified);
 assert.deepEqual(named.map(c=>c.id),['hardy-horihide-1973']);
 assert.equal(study.unresolved.specific_named_teacher_student_edges_verified,1);
 assert.equal(cases.find(c=>c.id==='waters-flash-1918-1939').transmission_edge.specific_person_to_person_link_verified,false);
 assert.equal(cases.find(c=>c.id==='chicano-black-grey-1970s').transmission_edge.specific_person_to_person_link_verified,false);
 assert.match(study.graph_rule,/Never promote visual similarity/);
});
test('Indigenous community cases are culturally specific and require independent review',()=>{
 const ids=['samoan-tufuga-1960s','maori-samoan-mentoring','tongan-revival-1990s','native-revival-2026'];
 for(const id of ids){
   const c=cases.find(c=>c.id===id);
   assert(c&&c.community_review_required);
   assert.equal(c.style_context.relation,'CATEGORY_CAUTION_ONLY_NOT_EQUIVALENT');
   assert.equal(c.transmission_edge.specific_person_to_person_link_verified,false);
 }
 assert.match(cases.find(c=>c.id==='tongan-revival-1990s').transmission_edge.from,/Sulu/);
 assert.match(cases.find(c=>c.id==='maori-samoan-mentoring').transmission_edge.from,/Sāmoan/);
});
test('media diffusion, cross-group mentorship, cross-medium influence all stay distinct',()=>{
 const mechanisms=cases.map(x=>x.mechanism);
 for(const kind of ['PUBLISHED_AND_DISTRIBUTED','DIRECT_STUDY_WITH_NAMED_MASTER','COMMUNITY_TO_STUDIO_ADAPTATION','CROSS_MEDIUM_VISUAL_INFLUENCE','CROSS_COMMUNITY_MENTORSHIP','NAMED_MASTERS_GUIDED_COMMUNITY_REVIVAL','CROSS_MEDIUM_TECHNIQUE_EXPERIMENT'])assert(mechanisms.includes(kind));
 assert.equal(cases.find(c=>c.id==='wachob-watercolor-2008').evidence.source_access.includes('BLOCKED'),true);
});
test('no museum image license, automatic genealogy, marketplace artist availability or deployment',()=>{
 assert.equal(study.authority_effect,'NONE');
 assert.equal(study.deployment,'RESEARCH_ONLY');
 assert.equal(study.unresolved.unique_styles_origins_verified,0);
 assert.equal(study.unresolved.public_reproduction_licenses,0);
 assert.equal(study.unresolved.user_benefit,'UNKNOWN');
 assert(cases.every(c=>c.transmission_edge.rights_to_reproduce==='NOT_ESTABLISHED'));
 assert(cases.every(c=>c.real_artist_marketplace_connection==='NONE'));
 for(const token of ['anderson','mayflower','gedcom','personal email','live bookings'])assert(!JSON.stringify(study).toLowerCase().includes(token));
});
test('a four-actor weak-tie graph is conditional, not proof of a historical chain',()=>{
 function diffuse(links){
   const known=new Set(['A']);
   for(const [teacher,student] of links)if(known.has(teacher))known.add(student);
   return [...known].sort();
 }
 assert.deepEqual(diffuse([['A','B'],['B','C'],['C','D']]),['A','B','C','D']);
 assert.deepEqual(diffuse([['A','B'],['C','D']]),['A','B']);
 assert.match(study.model_rule,/Synthetic four-agent/);
 assert.equal(study.unresolved.historical_graph_reconstruction,'NOT_COMPLETE');
});
test('DRIP study has a named Band entrance but does not pretend animation is live',()=>{
 const nav=read('./movement.mjs');
 assert(nav.includes("action === 'enter-heritage-band'"));
 assert(nav.includes('RESEARCH_ONLY_NO_LIVE_ROUTE'));
 assert.equal(study.room,'Tattoo Heritage Band');
 assert(fixture.motion_states.includes('HERITAGE_BAND'));
});
