import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixture} from './movement.mjs';

const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const source=read('../../src/lib/styles.ts');
const block=source.match(/export const STYLES\s*=\s*\[([\s\S]*?)\]\s*as const/);
if(!block)throw new Error('Current official style array not found; no source substitution');
const matcher=/\{\s*slug:\s*"([^"]+)"\s*,\s*name:\s*"([^"]+)"\s*\}/g;
const official=[...block[1].matchAll(matcher)].map(m=>({slug:m[1],name:m[2]}));
const byStyle=new Map(fixture.styles.map(s=>[s.slug,s]));
const sources=new Map(fixture.history_sources.map(s=>[s.id,s]));
const known=fixture.styles.filter(s=>s.history_ref);
const unknown=fixture.styles.filter(s=>s.relation==='UNKNOWN');

test('exact 14 repo labels and slugs, including all previously unknown cases',()=>{
 assert.equal(official.length,14);
 assert.deepEqual(fixture.styles.map(s=>({slug:s.slug,name:s.name})),official);
 assert.equal(new Set(official.map(s=>s.slug)).size,14);
});
test('initial three independent institutional context anchors remain unchanged',()=>{
 for(const [style,ref] of [['traditional','h-percy-waters'],['japanese','h-edo-prints'],['tribal','h-indigenous-protocol']]){
  assert.equal(byStyle.get(style).history_ref,ref);
  assert(sources.has(ref));
 }
 assert.equal(sources.get('h-percy-waters').publisher,'The Henry Ford');
 assert.equal(sources.get('h-edo-prints').publisher,'Museum of Fine Arts Boston');
 assert.equal(sources.get('h-indigenous-protocol').publisher,'Smithsonian National Museum of the American Indian');
});
test('seven new narrowly sourced historical contexts; four unsolved histories',()=>{
 const newNames=['neo-traditional','black-and-grey','fine-line','illustrative','watercolor','blackwork','script'];
 const unresolved=['geometric','color-realism','ornamental','anime'];
 assert.deepEqual(known.map(s=>s.slug).filter(s=>newNames.includes(s)),newNames);
 assert.deepEqual(unknown.map(s=>s.slug),unresolved);
 assert.equal(known.length,10);
 assert.equal(unknown.length,4);
 assert.equal(fixture.research_review.historical_context_linked_count,10);
 assert.equal(fixture.research_review.unknown_history_count,4);
 for(const slug of unresolved){
   assert.equal(byStyle.get(slug).history_ref,null);
   assert(fixture.research_review.unknown_style_reasons[slug].length>30);
 }
});
test('no unresolved style silently inherits a neighboring historical context',()=>{
 assert.notEqual(byStyle.get('black-and-grey').history_ref,byStyle.get('fine-line').history_ref);
 assert.notEqual(byStyle.get('blackwork').history_ref,byStyle.get('tribal').history_ref);
 assert.equal(byStyle.get('anime').history_ref,null);
 assert.equal(byStyle.get('color-realism').history_ref,null);
});
test('source identity, context-only limits, and rights preserved',()=>{
 assert.equal(fixture.history_sources.length,10);
 assert.equal(sources.size,10);
 for(const style of known){
   assert(style.relation!=='UNKNOWN');
   const item=sources.get(style.history_ref);
   assert(item,style.slug+' missing source');
   assert.match(item.url,/^https:\/\//);
   assert.equal(item.artwork_reuse_permission,'UNKNOWN_LINK_ONLY');
   assert.match(item.evidence_state,/^SUPPORTED_(CONTEXT|CAUTION)$/);
   assert(item.statement.length>60);
 }
 for(const item of fixture.history_sources.slice(3)){
   assert.equal(item.source_checked,'2026-12-05');
   assert.equal(item.historical_origin_verified,false);
   assert.equal(item.artist_genealogy_verified,false);
   // Structured booleans are the gate; wording of an accurate source caveat may vary.
   assert.equal(item.historical_origin_verified,false);
 }
});
test('repeated Brick Store source is ONE institution not three confirmations',()=>{
 const brick=fixture.history_sources.filter(s=>s.publisher==='Brick Store Museum');
 assert.equal(brick.length,3);
 assert.equal(new Set(brick.map(s=>s.url)).size,1);
 assert(brick.every(s=>s.retrieval_mode.includes('INDEXED')));
});
test('historical sources cannot certify an apprenticeship or personal album access',()=>{
 assert.equal(fixture.artists.length,3);
 assert(fixture.artists.every(a=>a.fictional===true && a.public_profile_confirmed===false));
 assert(fixture.artist_edges.every(e=>e.not_a_biological_relationship===true));
 assert.equal(fixture.generic_album.private,true);
 assert.equal(fixture.generic_album.public_by_default,false);
 assert.equal(fixture.scope.personal.includes('no external ancestry'),true);
 assert.equal(fixture.authority_effect,'NONE');
});
test('review metadata records source access limits and no automatic origin discovery',()=>{
 assert.equal(fixture.schema_version,'1.1.0');
 assert.equal(fixture.research_review.human_review,'REQUIRED');
 assert.equal(fixture.research_review.authority_effect,'NONE');
 assert.equal(fixture.research_review.artifact_rights.startsWith('LINK_ONLY'),true);
 assert.match(fixture.research_review.access_limit,/blocked|resisted/i);
});
