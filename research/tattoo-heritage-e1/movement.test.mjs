import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { navigate, artistLineage, resourceProjection, allowedAlbumLink, fixture } from './movement.mjs';

const styleSource = readFileSync(new URL('../../src/lib/styles.ts',import.meta.url),'utf8');
function actualStylesFromRepo(source) {
 const block = source.match(/export const STYLES\s*=\s*\[([\s\S]*?)\]\s*as const/);
 assert(block,'Could not parse official STYLES from src/lib/styles.ts. Fail closed.');
 const regex=/\{\s*slug:\s*"([^"]+)"\s*,\s*name:\s*"([^"]+)"\s*\}/g;
 const out=[...block[1].matchAll(regex)].map(m=>({slug:m[1],name:m[2]}));
 assert(out.length>0,'No official styles extracted');
 assert.equal((block[1].match(/\{\s*slug:/g)||[]).length,out.length,'Unparsed style found');
 return out;
}
const officialStyles=actualStylesFromRepo(styleSource);
const inventedApproved={...fixture.artists[0],public_profile_confirmed:true};
const chooseStyle=s=>navigate({state:'REGION_FOCUS',action:'choose-style',style:s});

test('all 14 actual FLTA styles are reproduced exactly without invented styles',()=>{
 assert.deepEqual(fixture.styles.map(({slug,name})=>({slug,name})),officialStyles);
 assert.equal(officialStyles.length,14);
 assert.equal(new Set(officialStyles.map(s=>s.slug)).size,14);
});

test('global history is public even without a local city or artist',()=>{
 assert.equal(navigate({state:'HOME_IDLE',action:'browse-global-history'}).state,'STYLE_HISTORY');
 const x=resourceProjection(fixture.resources,'nashville');
 assert.equal(x.find(y=>y.id==='global-history').discoverable,true);
 assert.equal(x.find(y=>y.id==='local-artist').discoverable,false);
});

test('only Phoenix and Fort Walton Beach trigger local artist geography',()=>{
 for(const city of fixture.scope.local)assert.equal(navigate({state:'HOME_IDLE',action:'choose-region',city}).state,'REGION_FOCUS');
 for(const city of ['nashville','global','new-york','','tucson']){
  let r=navigate({state:'HOME_IDLE',action:'choose-region',city});
  assert.equal(r.state,'HOLD');assert.equal(r.reason,'NO_LOCAL_ARTIST_SERVICE');assert.equal(r.history_available,true);
 }
});

for(const style of fixture.styles){
 test('style '+style.slug+' maps to a real graph node with no invented origin',()=>{
  const x=chooseStyle(style.slug);
  assert.equal(x.state,'STYLE_GRAPH');assert.equal(x.style,style.slug);
  assert.equal(x.history_state,style.relation);
  if(style.history_ref===null)assert.equal(x.history_source,null);
  else assert(fixture.history_sources.some(s=>s.id===style.history_ref));
 });
}

test('unknown style cannot be introduced by a query or AI',()=>{
 for(const s of ['tribal-cherokee','geisha','biological-ancestry','']){
  const r=chooseStyle(s);assert.equal(r.state,'HOLD');
 }
});

test('historical museum source is contextual, not a reuse license or personal origin',()=>{
 for(const s of fixture.history_sources){
  assert.match(s.url,/^https:\/\//);
  assert.equal(s.artwork_reuse_permission,'UNKNOWN_LINK_ONLY');
  assert(s.evidence_state.startsWith('SUPPORTED_'));
 }
 assert.equal(fixture.styles.find(s=>s.slug==='traditional').relation,'HISTORICAL_EXAMPLE_NOT_STYLE_ORIGIN');
});

test('tribal category never implies one origin or grants reproduction right',()=>{
 const t=fixture.styles.find(s=>s.slug==='tribal');
 assert.equal(t.relation,'CATEGORY_WARNING_NO_SHARED_TRIBAL_ORIGIN');
 assert.equal(navigate({state:'STYLE_GRAPH',action:'reproduce-cultural-design',culturalPermission:false}).state,'HOLD');
 assert.equal(navigate({state:'STYLE_GRAPH',action:'reproduce-cultural-design',culturalPermission:true}).state,'HOLD');
});

test('artist style overlap is not proof of teaching',()=>{
 assert.equal(artistLineage(fixture.artist_edges).length,1);
 assert.equal(artistLineage(fixture.artist_edges)[0].type,'TAUGHT');
 assert.equal(artistLineage([{type:'TAUGHT',status:'UNVERIFIED',source:null}]).length,0);
 assert.equal(artistLineage([{type:'STYLE_SIMILARITY',status:'SYNTHETIC_SUPPORTED',source:'x'}]).length,0);
});

test('fictional artist listings cannot become real local availability',()=>{
 const real=navigate({state:'STYLE_GRAPH',action:'choose-artist',city:'phoenix',style:'traditional',artist:fixture.artists[0],approvedProfile:true});
 assert.equal(real.state,'HOLD');assert.equal(real.reason,'NO_VERIFIED_LOCAL_ARTIST');
 const mock=navigate({state:'STYLE_GRAPH',action:'choose-artist',city:'phoenix',style:'traditional',artist:inventedApproved,approvedProfile:true});
 assert.equal(mock.state,'ARTIST_SELECTION'); // mock-only branch, not published artist
 assert.equal(navigate({state:'ARTIST_SELECTION',action:'open-virtual-studio'}).state,'VIRTUAL_STUDIO');
 assert.equal(navigate({state:'STYLE_GRAPH',action:'open-virtual-studio'}).state,'HOLD');
});

test('cross-city or outside service area cannot fabricate artists',()=>{
 for(const city of ['fort-walton-beach','nashville']){
  assert.equal(navigate({state:'STYLE_GRAPH',action:'choose-artist',city,style:'traditional',artist:inventedApproved,approvedProfile:true}).state,'HOLD');
 }
});

test('every resource retains public, local or private boundary and no allocation authority',()=>{
 for(const city of ['phoenix','fort-walton-beach','nashville']){
  const r=resourceProjection(fixture.resources,city);
  assert.equal(r.length,3);
  assert(r.every(x=>x.authority_effect==='NONE'));
  assert.equal(r.find(x=>x.id==='personal-album').discoverable,false);
  assert.equal(r.find(x=>x.id==='local-artist').availability,'NOT_VERIFIED');
 }
});

test('no prior family identity or ancestors in fixture and no automatic sharing',()=>{
 const serialized=JSON.stringify(fixture).toLowerCase();
 for(const token of ['anderson','eaton','mayflower','gedcom','daniel anderson'])assert(!serialized.includes(token));
 assert.equal(allowedAlbumLink(fixture.generic_album),true);
 assert.equal(allowedAlbumLink({...fixture.generic_album,public_by_default:true}),false);
 assert.equal(allowedAlbumLink({...fixture.generic_album,opt_in:false}),false);
 assert.equal(allowedAlbumLink({...fixture.generic_album,family_genealogy_attachment:true}),false);
 assert.equal(allowedAlbumLink({...fixture.generic_album,shares:['someone']}),false);
});

test('reduced motion removes animation but not the path',()=>{
 for(const action of ['choose-region','browse-global-history','choose-style','resource-center','return']){
  const r=navigate({state:'HOME_IDLE',action,city:'phoenix',style:'traditional',reducedMotion:true});
  assert.notEqual(r.state,'HOLD');assert.equal(r.animation,'NONE');
 }
});

test('DRIP context never exposes private data; guide is not access control',()=>{
 const r=navigate({state:'REGION_FOCUS',action:'resource-center',city:'phoenix',reducedMotion:true});
 assert.equal(r.state,'RESOURCE_CENTER');assert.equal(r.local_supply,'QUERY_VERIFIED_PROFILES');
 assert(!JSON.stringify(r).includes('owner'));
 assert(!JSON.stringify(r).includes('email'));
 assert.equal(r.authority_effect,'NONE');
});

test('unknown movements and silent consent fail closed',()=>{
 assert.equal(navigate({state:'FOG',action:'return'}).reason,'UNKNOWN_STATE');
 assert.equal(navigate({state:'HOME_IDLE',action:'open-private-album'}).reason,'MISSING_OWNER_CONSENT');
 assert.equal(navigate({state:'HOME_IDLE',action:'teleport'}).reason,'UNKNOWN_ACTION');
 assert.equal(navigate({state:'HOME_IDLE',action:'open-private-album',hasAlbumConsent:true}).state,'PRIVATE_ALBUM');
});

test('fixture never requests live side effects',()=>{
 const code=readFileSync(new URL('./movement.mjs',import.meta.url),'utf8');
 for(const forbidden of ['fetch(', 'XMLHttpRequest','WebSocket(','createClient(','POST ', 'sendBeacon','exec(', 'eval('])assert(!code.includes(forbidden));
 assert.equal(fixture.authority_effect,'NONE');
});


test('public E1 research materials do not identify a personal family or upload genealogy',()=>{
 const paths=['fixture.json','preview.html','README.md'];
 for(const path of paths){
  const content=readFileSync(new URL('./'+path,import.meta.url),'utf8').toLowerCase();
  for(const forbidden of ['anderson','daniel','mayflower','gedcom','ancestry.com account','family photo upload'])
   assert(!content.includes(forbidden),'Private-family keyword in '+path+': '+forbidden);
 }
});


test('approved room name appears in research preview without implying actual family descent',()=>{
 const html=readFileSync(new URL('./preview.html',import.meta.url),'utf8');
 const readme=readFileSync(new URL('./README.md',import.meta.url),'utf8');
 assert.match(html,/<title>Tattoo Heritage Band · FLTA DRIP Research Preview<\/title>/);
 assert.match(html,/<h1>Tattoo Heritage Band<\/h1>/);
 assert.match(readme,/\*\*Room name ratified:\*\* \*\*Tattoo Heritage Band\*\*/);
 assert.match(readme,/not.*biological family/i);
 assert.equal(fixture.authority_effect,'NONE');
});

test('DRIP homepage breathing concept has a named Tattoo Heritage Band entrance, no live route',()=>{
  assert(fixture.motion_states.includes('HERITAGE_BAND'));
  const r=navigate({state:'HOME_IDLE',action:'enter-heritage-band'});
  assert.equal(r.state,'HERITAGE_BAND');
  assert.equal(r.room,'Tattoo Heritage Band');
  assert.equal(r.map_scope,'GLOBAL');
  assert.equal(r.destination,'RESEARCH_ONLY_NO_LIVE_ROUTE');
  assert.equal(r.animation,'DRIP_REVEALS_HERITAGE_BAND');
  assert.equal(r.authority_effect,'NONE');
  assert.equal(navigate({state:'HERITAGE_BAND',action:'enter-heritage-band'}).state,'HOLD');
  assert.equal(navigate({state:'HERITAGE_BAND',action:'browse-global-history'}).state,'STYLE_HISTORY');
  assert.equal(navigate({state:'HERITAGE_BAND',action:'open-virtual-studio'}).state,'HOLD');
  const reduced=navigate({state:'HOME_IDLE',action:'enter-heritage-band',reducedMotion:true});
  assert.equal(reduced.state,'HERITAGE_BAND');
  assert.equal(reduced.animation,'NONE');
  const html=readFileSync(new URL('./preview.html',import.meta.url),'utf8');
  assert.match(html,/id="band"/);
  assert.match(html,/id="home"/);
  assert.match(html,/drip-idle-breath/);
  assert.match(html,/prefers-reduced-motion:reduce/);
  assert.match(html,/DRIP reveals the global tattoo-history/);
});
