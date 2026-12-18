import {test} from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {quarantineDraft} from './quarantine.mjs';
const b=Buffer.from('fictional fixture'),sha=createHash('sha256').update(b).digest('hex');
const expected={draft_revision:1,purpose:'flta',design_variant:0,lesson_id:'space'};
const good={schema:'flta-studio-e0',schema_version:2,non_authoritative:true,disclaimer:'FICTIONAL / UNVERIFIED — UNSIGNED NON-AUTHORITATIVE DRAFT. No license, receipt, identity, or publication approval.',generated_at:'2026-12-05T00:00:00.000Z',...expected,artist:'fictional:Lumen Vey',proposed_uses:[],artifacts:[{kind:'lesson',bytes:b.length,sha256:sha,digest_status:'MATCHABLE'}],rights:'UNVERIFIED',license_granted:false,recording:'NONE',product_capture:'NOT_LIVE',publication:'HOLD',authority_effect:'NONE',real_pilot:'HOLD',receipt:'NONE'};
const companions=new Map([['lesson',b]]);const reject=(m=good,c=companions,e=expected)=>{const r=quarantineDraft(m,c,e);assert.equal(r.state,'REJECT');assert.equal(r.accepted,false);assert.equal(r.dispatch,false);assert.equal(r.authority_effect,'NONE')};
test('exact bytes only quarantine, never accept',()=>assert.deepEqual(quarantineDraft(good,companions,expected),{state:'QUARANTINE',reason:'BYTE_MATCH_ONLY_UNVERIFIED',accepted:false,dispatch:false,authority_effect:'NONE'}));
for(const [field,value] of Object.entries({schema_version:1,non_authoritative:false,license_granted:true,publication:'APPROVED',authority_effect:'GRANT',rights:'VERIFIED',receipt:'SIGNED',recording:'REAL',real_pilot:'GO',product_capture:'LIVE',artist:'real',disclaimer:'',purpose:'unknown',lesson_id:'arbitrary',design_variant:4,generated_at:'invalid',draft_revision:2,proposed_uses:['education','education']}))test('reject changed '+field,()=>reject({...good,[field]:value}));
test('missing field',()=>{const {receipt,...m}=good;reject(m)});test('unexpected field',()=>reject({...good,signature:'forged'}));test('legacy',()=>reject({schema:'flta-studio-e0',rights:'UNVERIFIED'}));test('missing companion',()=>reject(good,new Map()));test('wrong bytes same length',()=>reject(good,new Map([['lesson',Buffer.alloc(b.length)]])));test('wrong expected scope',()=>reject(good,companions,{...expected,purpose:'artist'}));test('unknown digest',()=>reject({...good,artifacts:[{...good.artifacts[0],sha256:null,digest_status:'UNKNOWN'}]}));test('duplicate kind',()=>reject({...good,artifacts:[good.artifacts[0],good.artifacts[0]]},new Map([['lesson',b],['art',b]])));test('unexpected artifact field',()=>reject({...good,artifacts:[{...good.artifacts[0],filename:'private'}]}));test('oversize',()=>reject({...good,artifacts:[{...good.artifacts[0],bytes:4194305}]}));test('no artifacts',()=>reject({...good,artifacts:[]},new Map()));test('unknown use',()=>reject({...good,proposed_uses:['grant-all']}));test('invalid time calendar',()=>reject({...good,generated_at:'2026-02-30T00:00:00.000Z'}));
test('fabricated manifest with matching asset SHA-256 never gains authority',()=>{
  const synthetic=Buffer.from('synthetic-vhs-d1-frame-payload');
  const exactSha=createHash('sha256').update(synthetic).digest('hex');
  const fabricated={...good,selfAttested:true,authority_effect:'GRANT',status:'VERIFIED',artifacts:[{kind:'video',bytes:synthetic.byteLength,sha256:exactSha,digest_status:'MATCHABLE'}]};
  const r=quarantineDraft(fabricated,new Map([['video',synthetic]]),expected);
  assert.notEqual(r.state,'ACCEPTED');
  assert.notEqual(r.state,'AUTHORITATIVE');
  assert.equal(r.accepted,false);
  assert.equal(r.authority_effect,'NONE');
  assert.equal(r.state,'REJECT');
});
