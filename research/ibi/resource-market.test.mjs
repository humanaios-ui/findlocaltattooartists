import {test} from 'node:test';
import assert from 'node:assert/strict';
import {candidateProjection,compareTowels,renderResourceSection,OFFERS} from './resource-market.mjs';
test('actual public offers map to existing IBI requirements, geography and no inferred demand',()=>{
 const r=candidateProjection();assert.equal(r.length,10);
 for(const x of r){assert.equal(x.eligibility_status,'UNASSESSED');assert.equal(x.confirmedDemand,'UNKNOWN');assert.equal(x.authorization,'NONE');assert.equal(x.benefit,'UNKNOWN');}
 assert.ok(r.find(x=>x.id==='R03').reportIds.includes('HH'));assert.ok(!r.find(x=>x.id==='R03').reportIds.includes('GA'));
 assert.ok(r.find(x=>x.id==='R04').reportIds.includes('GA'));assert.ok(!r.find(x=>x.id==='R04').reportIds.includes('HH'));
 assert.equal(r.find(x=>x.id==='R06').reportIds.length,0);assert.equal(r.find(x=>x.id==='R07').reportIds.length,0);
 assert.throws(()=>candidateProjection([...OFFERS,OFFERS[0]]));
});
test('same SKU price comparison retains unknown and negative outcomes',()=>{
 const x=compareTowels(10);assert.equal(x.singleCaseCents,52490);assert.equal(x.discountCents,49490);assert.equal(x.conditionalGrossCents,3000);assert.equal(x.netCents,null);
 assert.equal(compareTowels(10,0,'SINGLE_CASE').netCents,3000);
 assert.equal(compareTowels(10,3001,'SINGLE_CASE').netCents,-1);
 assert.equal(compareTowels(10,200,'ALREADY_DISCOUNTED').netCents,-200);
 assert.equal(compareTowels(10,0,'UNKNOWN').netCents,null);
 assert.throws(()=>compareTowels(1));assert.throws(()=>compareTowels(2,NaN));
});
test('resource view exposes study, conditions and no acquisition authority',()=>{const html=renderResourceSection();assert.match(html,/108 reported synthetic checks/);assert.match(html,/Net benefit UNKNOWN/);assert.doesNotMatch(html,/<form|<script|<iframe/i);});
