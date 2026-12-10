import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {assets,grants,model,fixtureNow,permit,placement,handoff,dHash,compare} from "./core.mjs";
const a=assets[0],g=grants[0],p={asset_id:a.id,revision:1,body_model_version:model,zone:"left-arm",x:.5,y:.5,scale:.6,angle:0};
test("three allow fixtures and one denied control",()=>{for(const x of assets)assert.equal(permit(x,grants.find(y=>y.asset_id===x.id),fixtureNow),x.permission==="allow");});
test("grant fail closed",()=>{for(const v of [null,{...g,state:"deny"},{...g,state:"revoked"},{...g,scope:"gallery"},{...g,revision:2},{...g,asset_id:"sample-b"},{...g,subject:"other"},{...g,expires_at:"invalid"},{...g,expires_at:"2026-12-09T00:00:00Z"}])assert.equal(permit(a,v,fixtureNow),false);assert.equal(permit(a,g,NaN),false);});
test("bounded placement and exact contract",()=>{const out=placement({...p,extra:"ignored"},g,fixtureNow);assert.deepEqual(out,{schema:"flta-placement-v1",...p});assert.ok(Object.isFrozen(out));});
test("malformed placements rejected",()=>{for(const v of [null,{...p,zone:"head"},{...p,x:-1},{...p,y:Infinity},{...p,scale:1.1},{...p,angle:181},{...p,x:"0.5"},{...p,body_model_version:"other"},{...p,revision:2}])assert.throws(()=>placement(v,g,fixtureNow));});
test("blocked sample cannot produce reference",()=>assert.throws(()=>handoff({...p,asset_id:"sample-denied"},grants[3],fixtureNow)));
test("synthetic reference never claims booking",()=>{const x=handoff(p,g,fixtureNow);assert.equal(x.synthetic,true);assert.equal(x.booking_created,false);assert.equal(x.authority_effect,"NONE");assert.equal(x.reference_only,true);});
test("exact bytes computed from independent fixture buffers",()=>{const hash=x=>createHash("sha256").update(x).digest("hex");assert.equal(compare({sha256:hash("sample")},{sha256:hash(Buffer.from("sample"))}).match,"DIGEST_MATCH_CANDIDATE");assert.equal(compare({sha256:hash("sample")},{sha256:hash("different")}).match,"UNKNOWN");assert.equal(compare({sha256:"bad"},{sha256:"bad"}).match,"UNKNOWN");});
test("dHash fixture and brightness change",()=>{const px=Array.from({length:72},(_,i)=>100-(i%9)*5);const h=dHash(px);assert.equal(h,"1".repeat(64));assert.equal(compare({dhash:h},{dhash:dHash(px.map(v=>v+15))}).match,"VISUAL_CANDIDATE");assert.equal(compare({dhash:h},{dhash:dHash(px.map(v=>255-v))}).match,"NO_MATCH_OBSERVED");});
test("invalid pixel and threshold inputs",()=>{assert.throws(()=>dHash([]));assert.throws(()=>dHash(Array(72)));assert.throws(()=>dHash(Array(72).fill(300)));assert.throws(()=>compare({}, {},-1));assert.equal(compare({dhash:"bad"},{}).match,"UNKNOWN");});
test("candidate threshold is not an infringement verdict",()=>{for(const x of [compare({dhash:"0".repeat(64)},{dhash:"0".repeat(58)+"1".repeat(6)}),compare({},{}),compare({dhash:"0".repeat(64)},{dhash:"1".repeat(64)})])assert.equal(x.legal_state,"REVIEW_REQUIRED");});

test("caller-supplied equal digests do not prove byte identity or ownership",()=>{const x=compare({sha256:"a".repeat(64)},{sha256:"a".repeat(64)});assert.equal(x.match,"DIGEST_MATCH_CANDIDATE");assert.equal(x.legal_state,"REVIEW_REQUIRED");});
