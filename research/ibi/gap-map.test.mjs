import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COHORT} from './workflow-map.mjs';
import {resources} from './field-view.mjs';
import {aggregate,CONTROLS,renderGaps} from './gap-map.mjs';
test('all fourteen reports trace to nine requirements without inventing confirmed need or benefit',()=>{
 const rows=aggregate();
 assert.deepEqual(rows.map(g=>[g.id,g.counts.FWB,g.counts.PHX]),[['G01',5,4],['G02',2,4],['G03',4,3],['G04',2,1],['G05',3,0],['G06',0,3],['G07',1,1],['G08',1,0],['G09',0,1]]);
 assert.equal(new Set(rows.flatMap(g=>g.evidence.map(e=>e.shop))).size,14);
 for(const g of rows){assert.equal(g.confirmedDemand,'UNKNOWN');assert.equal(g.benefit,'UNKNOWN');for(const e of g.evidence){assert.equal(e.confirmedNeed,'UNKNOWN');const r=COHORT.find(x=>x[0]===e.shop);assert.deepEqual(e.sourceLocators,[r[8],r[9]]);assert.ok(r.includes(e.summary));}for(const id of g.resourceIds)assert.ok(Object.hasOwn(resources,id));}
});
test('separate cross-city, local and individual candidates',()=>{const r=aggregate();assert.equal(r.filter(g=>g.scope==='CROSS_CITY_CANDIDATE').length,5);assert.equal(r.filter(g=>g.scope==='WITHIN_CITY_CANDIDATE').length,2);assert.equal(r.filter(g=>g.scope==='INDIVIDUAL').length,2);});
test('reject missing or duplicate report evidence, invalid source field/type and unknown resource',()=>{
 const base=['X','Test','FIELD_COMPARISON','Requirement',['BK'],[['HH',4,'W']],'Test'];
 for(const refs of [[['XX',4,'W']],[['HH',4,'W'],['HH',5,'T']],[['HH',0,'W']],[['HH',4,'VERIFIED']]]){const d=[...base];d[5]=refs;assert.throws(()=>aggregate(COHORT,[d]));}
 const d=[...base];d[4]=['INVALID'];assert.throws(()=>aggregate(COHORT,[d]));assert.throws(()=>aggregate([...COHORT,COHORT[0]]));assert.throws(()=>aggregate(COHORT,[base,base]));
});
test('accounts, settlement and cooperative commerce remain gated independently of evidence counts',()=>{
 assert.equal(CONTROLS.find(c=>c[0]==='C01')[2],'COMPARE_ONLY');assert.equal(CONTROLS.find(c=>c[0]==='C02')[2],'SANDBOX_ONLY');assert.equal(CONTROLS.find(c=>c[0]==='C05')[2],'RESEARCH_ONLY');
 const html=renderGaps();assert.match(html,/not population estimates or confirmed needs/);assert.doesNotMatch(html,/<script|<form|<iframe/i);assert.equal(new Set([...html.matchAll(/href="\/ibi\/report\/([A-Z]{2})"/g)].map(x=>x[1])).size,14);
});
