import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,reverseMapBusiness,safeStyleDevelopment,permittedEdgeKinds} from './style-development-e6.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
const all=fixture.businesses, allEdges=all.flatMap(x=>reverseMapBusiness(x.id).edges);
test('IBI 14 business records are not 14 verified individual artists',()=>{
 assert.equal(all.length,14); assert.equal(new Set(all.map(x=>x.id)).size,14);
 assert.equal(all.filter(x=>x.city==='phoenix').length,7);
 assert.equal(all.filter(x=>x.city==='fort-walton-beach').length,7);
 assert(all.every(x=>x.approved_FLTA_profile===false && x.artist_consents_for_publication===false));
 assert(all.every(x=>x.actual_skill_development_timeline==='UNKNOWN'));
});
test('four signal-bearing businesses and ten unassessed businesses stay distinct',()=>{
 assert.equal(all.filter(x=>x.status!=='STYLE_EVIDENCE_NOT_ASSESSED').length,4);
 assert.equal(all.filter(x=>x.status==='STYLE_EVIDENCE_NOT_ASSESSED').length,10);
 assert.deepEqual(all.filter(x=>x.status!=='STYLE_EVIDENCE_NOT_ASSESSED').map(x=>x.id),['LB','GA','TS','GW']);
});
test('studio category claims do not become identified artist claims',()=>{
 const ga=reverseMapBusiness('GA'); assert.equal(ga.artist_count,0);
 assert.equal(ga.edges.length,5); assert(ga.edges.every(x=>x.edge_type==='STUDIO_REPORTED_STYLE'));
 assert(ga.edges.every(x=>!x.from.includes(':artist:')));
});
test('five first-party artist bios give eight claimed style edges, not eight confirmed abilities',()=>{
 const ts=reverseMapBusiness('TS');assert.equal(ts.artist_count,5);assert.equal(ts.edges.length,8);
 assert(ts.edges.every(x=>x.edge_type==='SELF_REPORTED_ARTIST_STYLE'));
 assert(ts.edges.every(x=>x.verification.includes('NOT_INDEPENDENTLY')));
 assert.equal(ts.verified_teaching_links,0);
});
test('anime as subject interest does not establish FLTA Anime style specialization',()=>{
 const ts=all.find(x=>x.id==='TS');const david=ts.artist_claims.find(x=>x.artist==="David O'Donnell");
 assert.deepEqual(david.styles,['neo-traditional','illustrative']);
 assert(david.subject_notes.some(x=>x.includes('anime is listed among preferred subjects')));
 assert(!reverseMapBusiness('TS').edges.some(x=>x.to==='style:anime'));
});
test('27 Tattoo public address-suite conflict preserved for independent verification',()=>{
 const t=reverseMapBusiness('TS');assert.equal(t.location_conflict.status,'UNRESOLVED_HOLD');
 assert.equal(t.location_conflict.IBI_public_suite,'#141');assert.equal(t.location_conflict.first_party_site_suite,'145F');
});
test('broad black-grey is not evidence of the specific FLTA realism taxonomy',()=>{
 const gw=reverseMapBusiness('GW');assert.equal(gw.edges.length,1);
 assert.equal(gw.edges[0].edge_type,'RELATED_SERVICE_NOT_EXACT_STYLE');
});
test('third party fine-line mention cannot create verified local artist or location',()=>{
 const lb=reverseMapBusiness('LB');assert.equal(lb.edges[0].edge_type,'THIRD_PARTY_STYLE_MENTION');
 assert.equal(lb.location_conflict,'PRESERVE_TWO_IBI_CANDIDATES');
 assert.equal(lb.verified_teaching_links,0);
});
test('none of the claims qualifies as an authorized teacher, artist listing, or art license',()=>{
 assert(allEdges.every(x=>permittedEdgeKinds.includes(x.edge_type)));
 assert(allEdges.every(x=>x.no_apprenticeship_claim===true));
 assert(allEdges.every(x=>x.rights==='UNKNOWN'&&x.publication==='HOLD_FOR_ARTIST_REVIEW'));
 assert(all.every(x=>x.lineage_edges.length===0));
});
test('unassessed businesses remain unknown and eligible for later source audit',()=>{
 const x=reverseMapBusiness('HH');assert.equal(x.edges.length,0);
 assert.equal(x.status,'STYLE_EVIDENCE_NOT_ASSESSED');
 assert.equal(x.known_training_gap,'UNKNOWN');
 assert.equal(x.actual_benefit,'UNKNOWN');
});
test('reverse engineering proposes questions and resource candidates, not final skills',()=>{
 for(const b of all){const r=safeStyleDevelopment(b.id);
  assert.equal(r.past_style_timeline,'UNKNOWN');assert.equal(r.public_profile_approved,false);
  assert.equal(r.authority_effect,'NONE');assert.equal(r.resource_eligibility,'UNKNOWN');}
});
test('fake business and prohibited side effects fail closed',()=>{
 assert.equal(reverseMapBusiness('MADE_UP').status,'HOLD');
 assert.equal(reverseMapBusiness('MADE_UP').edges.length,0);
 assert(fixture.controls.no_artwork_reproduction&&fixture.controls.no_private_ibi_desk&&fixture.controls.no_profile_publication);
 assert(fixture.no_external_actions===true&&fixture.authority_effect==='NONE');
});

test('canonical taxonomy is checked against actual repository styles when available',()=>{
 const path=new URL('../../src/lib/styles.ts',import.meta.url);
 if(!existsSync(path)){assert.equal(process.env.CI,undefined,'Cannot verify actual style registry in CI');return}
 const code=readFileSync(path,'utf8');
 const m=code.match(/export const STYLES\s*=\s*\[([\s\S]*?)\]\s*as const/);
 assert(m,'Canonical style source changed; fail closed');
 const valid=new Set([...m[1].matchAll(/\{\s*slug:\s*"([^"]+)"\s*,\s*name:\s*"([^"]+)"\s*\}/g)].map(z=>z[1]));
 assert.equal(valid.size,14);
 for(const x of allEdges)assert(valid.has(x.to.replace('style:','')),x.to);
});
test('frozen IBI PR24 source contains exactly this same 14-shop cohort',()=>{
 const dir=process.env.IBI_PR24_SOURCE_DIR;
 if(!dir){assert.equal(process.env.CI,undefined,'Cannot verify pinned IBI source in CI');return}
 const raw=readFileSync(join(dir,'workflow-map.mjs'),'utf8');
 const block=raw.match(/export const COHORT=\[([\s\S]*?)\n\];/);assert(block);
 const tuples=[...block[1].matchAll(/\[\s*\n\s*"([A-Z]{2})"\s*,\s*\n\s*"(Fort Walton Beach|Phoenix)"\s*,\s*\n\s*"([^"]+)"/g)]
 .map(x=>({id:x[1],city:x[2]==='Phoenix'?'phoenix':'fort-walton-beach',business:x[3]}));
 assert.deepEqual(tuples,all.map(({id,city,business})=>({id,city,business})));
});
