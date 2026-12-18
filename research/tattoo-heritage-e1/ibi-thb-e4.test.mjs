import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fixture } from './movement.mjs';
import { mapIbiToHeritage, baselineProjection, IBI_FROZEN } from './ibi-thb-bridge-e4.mjs';

const e3=JSON.parse(readFileSync(new URL('./transmission-cases-e3.json',import.meta.url),'utf8'));
const cohort=Object.entries(IBI_FROZEN.sources_by_city).flatMap(([city,ids])=>ids.map(id=>({city,id})));
const LB={shopId:'LB',city:'fort-walton-beach',styleSlug:'fine-line',sourceKind:'PUBLIC_REVIEW',
  sourceUri:'https://www.tattooshops.net/styles/fine-line/florida/',evidenceState:'REPORTED_UNVERIFIED',locationConflict:true};
const get=(styleSlug='fine-line',city='fort-walton-beach',other={})=>
  mapIbiToHeritage({styleSlug,city,...other});

test('canonical style registry and 9 source-linked history cases survive crosswalk unchanged',()=>{
 assert.equal(fixture.styles.length,14);
 assert.equal(e3.cases.length,9);
 assert.equal(new Set(fixture.styles.map(s=>s.slug)).size,14);
 for(const style of fixture.styles){
   const r=get(style.slug,'global');
   assert.equal(r.status,'RESEARCH_PROJECTION');
   assert.equal(r.style.slug,style.slug);
   assert.equal(r.style.exclusiveOriginVerified,false);
   assert.equal(r.ibi.currentArtistAvailability,'UNKNOWN');
   assert.deepEqual(r.externalActions,[]);
 }
});
test('frozen IBI source contract contains precisely 14 distinct public business research IDs, 7 per city',()=>{
 assert.deepEqual(Object.entries(IBI_FROZEN.sources_by_city).map(([c,x])=>[c,x.length]),
   [['fort-walton-beach',7],['phoenix',7]]);
 assert.equal(cohort.length,14);
 assert.equal(new Set(cohort.map(x=>x.id)).size,14);
 assert.deepEqual(IBI_FROZEN.known_gap_ids,
   ['G01','G02','G03','G04','G05','G06','G07','G08','G09']);
 assert.equal(IBI_FROZEN.restricted_desk,'PRIVATE_UNMOUNTED_NO_CROSS_ACCESS');
});
test('at exact pinned PR24 source, compare real public cohort ID/city and nine gap definitions',()=>{
 // This is a separate, non-executing file read of PR #24 at pinned SHA.
 // The E4 CI workflow MUST supply an independent checkout of that SHA.
 const dir=process.env.IBI_PR24_SOURCE_DIR;
 if(!dir){ assert.equal(process.env.CI,undefined,'CI requires independent IBI source checkout');return; }
 const raw=readFileSync(join(dir,'workflow-map.mjs'),'utf8');
 const block=raw.match(/export const COHORT=\[([\s\S]*?)\n\];/);
 assert(block,'Unable to inspect pinned IBI source; stop instead of guessing.');
 const entries=[...block[1].matchAll(/\[\s*\n\s*"([A-Z]{2})"\s*,\s*\n\s*"(Fort Walton Beach|Phoenix)"/g)]
   .map(x=>({id:x[1],city:x[2]==='Phoenix'?'phoenix':'fort-walton-beach'}));
 assert.deepEqual(entries,cohort,'Pinned IBI public cohort changed: crosswalk HOLD');
 const gaps=readFileSync(join(dir,'gap-map.mjs'),'utf8');
 assert(gaps.includes("REPORT_BLOB='ffa55cac6fc287f7b1086e38fd6f4dc254f21498'"));
 const ids=[...gaps.matchAll(/\['(G[0-9]{2})',/g)].map(x=>x[1]);
 assert.deepEqual(ids,IBI_FROZEN.known_gap_ids);
 const desk=readFileSync(join(dir,'desk.mjs'),'utf8');
 assert(desk.includes('PRIVATE_UNMOUNTED')===false);
 assert(desk.includes('authorized(request,ctx)'));
 assert(desk.includes('owner=ctx.userId'));
});
test('global Japanese history remains available even outside local marketplace',()=>{
 const x=get('japanese','nashville');
 assert.equal(x.region,'OUT_OF_MARKET');
 assert.equal(x.historicalCases.length,2);
 assert.equal(x.ibi.localBusinessLinkAllowed,false);
 assert.equal(x.ibi.currentArtistAvailability,'UNKNOWN');
});
test('real historical master study is contextual, not an FLTA artist profile',()=>{
 const x=get('japanese','phoenix',{intent:'FIND_ARTIST'});
 assert(x.historicalCases.some(c=>c.id==='hardy-horihide-1973'));
 assert.deepEqual(x.ibi.reportedSignals,[]);
 assert.equal(x.ibi.localBusinessLinkAllowed,false);
 assert.equal(x.publication,'BLOCKED_PENDING_SEPARATE_ARTIST_APPROVAL');
 assert.deepEqual(x.ibi.gaps,['G02','G05','G09']);
});
test('IBI reviewed style mention visible only as RESEARCH candidate, not a local artist listing',()=>{
 const pub=get('fine-line','fort-walton-beach',{signals:[LB]});
 assert.equal(pub.status,'RESEARCH_PROJECTION');
 assert.equal(pub.ibi.reportedSignals.length,0);
 const review=get('fine-line','fort-walton-beach',{mode:'RESEARCH',signals:[LB],intent:'EXPLORE_LEARNING'});
 assert.equal(review.ibi.reportedSignals.length,1);
 assert.equal(review.ibi.reportedSignals[0].shopId,'LB');
 assert.equal(review.ibi.reportedSignals[0].locationStatus,'CONFLICT_HOLD');
 assert.equal(review.ibi.reportedSignals[0].display,'RESEARCH_ONLY_NO_PUBLIC_LISTING');
 assert.equal(review.ibi.needConfirmed,false);
 assert.deepEqual(review.ibi.gaps,['G07','G02']);
 assert.equal(review.suggestedWWNL.response,'UNKNOWN');
 assert.match(review.suggestedWWNL.next,/consent/);
 assert.equal(review.publication,'BLOCKED_PENDING_SEPARATE_ARTIST_APPROVAL');
 assert.deepEqual(review.externalActions,[]);
});
test('unmatched studio report or city never manufactures an artist/style association',()=>{
 const a=get('japanese','fort-walton-beach',{mode:'RESEARCH',signals:[LB]});
 assert.equal(a.ibi.reportedSignals.length,0);
 const b=get('fine-line','phoenix',{mode:'RESEARCH',signals:[LB]});
 assert.equal(b.ibi.reportedSignals.length,0);
});
test('unsupported style and private account fields fail closed',()=>{
 for(const bad of ['anime-tribal','mayflower','japanese-horihide','']){
   assert.equal(get(bad,'phoenix').status,'HOLD');
 }
 for(const extras of [{privateNotes:'real names'},{ownerId:'abc'},{familyTree:'data'},{paid:'yes'}]){
   const a=get('japanese','phoenix',extras);
   assert.equal(a.status,'HOLD');
   assert.equal(a.reason,'UNAPPROVED_OR_PRIVATE_INPUT');
   assert.equal(a.private_data_exposed,false);
 }
});
test('unapproved/forged verification or unknown shops reject the entire request',()=>{
 const fake={...LB,evidenceState:'VERIFIED'};
 const wrongId={...LB,shopId:'ZZ'};
 const wrongCity={...LB,city:'phoenix'};
 const plainHttp={...LB,sourceUri:'http://not-secure.test/'};
 const xss={...LB,script:'<script>alert(1)</script>'};
 for(const s of [fake,wrongId,wrongCity,plainHttp,xss]){
   const r=get('fine-line','fort-walton-beach',{mode:'RESEARCH',signals:[s]});
   assert.equal(r.status,'HOLD');
   assert.equal(r.private_data_exposed,false);
 }
});
test('Indigenous practices can be learned about but cannot grant motif reproduction',()=>{
 const x=get('tribal','global');
 assert(x.historicalCases.length>=3);
 assert(x.historicalCases.every(c=>c.cultural_review_required));
 assert.equal(x.culturalMotifReproduction,'HOLD_PERMISSION_UNKNOWN');
 assert.equal(x.resourceCandidate.license,'UNKNOWN');
 assert.equal(x.style.exclusiveOriginVerified,false);
});
test('education matches are only candidate relevance, never training offers or income',()=>{
 const x=get('watercolor','phoenix',{intent:'EXPLORE_LEARNING'});
 assert.equal(x.ibi.educationalOfferAvailability,'UNKNOWN');
 assert.equal(x.resourceCandidate.relevance,'HYPOTHESIS');
 assert.equal(x.resourceCandidate.eligibility,'UNKNOWN');
 assert.equal(x.resourceCandidate.actualBenefit,'UNKNOWN');
 assert.equal(x.ibi.needConfirmed,false);
});
test('historical, local market, artist agency, and private accounts are separate',()=>{
 for(const styleSlug of ['traditional','watercolor','japanese','fine-line']){
   const x=get(styleSlug,'phoenix');
   assert.equal(x.authority_effect,'NONE');
   assert.equal(x.privateDataExposed,false);
   assert.equal(x.ibi.publicCohortSize,14);
   assert.equal(x.ibi.localBusinessLinkAllowed,false);
   assert.equal(x.publication,'BLOCKED_PENDING_SEPARATE_ARTIST_APPROVAL');
   assert.equal(x.historicalContexts.length,1);
 }
 assert.deepEqual(baselineProjection('japanese','phoenix').historicalCaseIds,
  ['japanese-ukiyoe-1800s','hardy-horihide-1973']);
});
test('unknown histories remain UNKNOWN even when IBI reports and gaps exist',()=>{
 for(const slug of ['geometric','color-realism','ornamental','anime']){
   const x=get(slug,'fort-walton-beach');
   assert.equal(x.style.historyRelation,'UNKNOWN');
   assert.equal(x.historyLinkCount,0);
   assert.deepEqual(x.historicalContexts,[]);
 }
});
test('no enabled runtime writes, network, booking, file import or private desk route',()=>{
 const raw=readFileSync(new URL('./ibi-thb-bridge-e4.mjs',import.meta.url),'utf8');
 for(const token of ['fetch(', 'XMLHttpRequest', 'WebSocket(', 'POST ', 'createClient(', 'writeFile', 'handleDesk(', 'eval('])
   assert(!raw.includes(token),token);
 assert.equal(IBI_FROZEN.authority_effect,'NONE');
});
