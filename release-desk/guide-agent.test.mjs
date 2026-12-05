import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MODEL,FIXTURE,runGuideFixture,validateFixtureResponse} from './guide-agent.mjs';
const good={source_id:'synthetic-A',stored_request:'CONFIRMED',inbox_delivery:'UNKNOWN'};
const permit={environment:'synthetic-local',enabled:true,one_call_reserved:true};
const input=surface=>({surface,fixture_id:FIXTURE.source_id,consent:true});
for(const surface of ['WITNESS','LDER','DRIP'])test(surface+' shares one bounded provider contract',async()=>{
  let calls=0;
  const r=await runGuideFixture(input(surface),permit,{run:async(model,opts)=>{
    calls++;assert.equal(model,MODEL);assert.equal(opts.max_tokens,96);
    assert.equal(opts.messages.length,2);assert.deepEqual(JSON.parse(opts.messages[1].content),FIXTURE);
    assert.equal(Object.hasOwn(opts,'tools'),false);
    return {response:good,usage:{prompt_tokens:127,completion_tokens:31,neurons:1.604}};
  }});
  assert.equal(calls,1);assert.equal(r.state,'SYNTHETIC_RESPONSE_OBSERVED');
  assert.equal(r.surface,surface);assert.equal(r.authority_effect,'NONE');assert.equal(r.dispatch,false);
});
test('both actual response object and JSON-string response validate',()=>{
  assert.deepEqual(validateFixtureResponse(good),good);assert.deepEqual(validateFixtureResponse(JSON.stringify(good)),good);
});
test('incorrect delivery, added authority and malformed text rejected',()=>{
  for(const bad of [{...good,inbox_delivery:'CONFIRMED'},{...good,authority_effect:'ALLOW'},'bad','x'.repeat(2049),null])assert.equal(validateFixtureResponse(bad),null);
});
test('no call for unauthorized, extra data, unknown surface or stale scope',async()=>{
  let calls=0;const ai={run:async()=>{calls++;return {response:good}}};
  for(const [i,p] of [[{...input('DRIP'),consent:false},permit],[{...input('DRIP'),private_data:'x'},permit],[input('unknown'),permit],[input('DRIP'),{...permit,environment:'production'}],[input('DRIP'),{...permit,one_call_reserved:false}],[input('DRIP'),null]])assert.equal((await runGuideFixture(i,p,ai)).state,'HOLD');
  assert.equal(calls,0);
});
test('provider failure stops without retry or leaking error',async()=>{
  let calls=0;const r=await runGuideFixture(input('DRIP'),permit,{run:async()=>{calls++;throw Error('private diagnostic')}});
  assert.equal(calls,1);assert.equal(r.reason,'PROVIDER_ERROR');assert.equal(JSON.stringify(r).includes('private diagnostic'),false);
});
test('bad model answer is not authority or evidence',async()=>{
  const r=await runGuideFixture(input('DRIP'),permit,{run:async()=>({response:{...good,inbox_delivery:'CONFIRMED'}})});
  assert.equal(r.reason,'MODEL_RESPONSE_REJECTED');assert.equal(r.accepted,false);
});
