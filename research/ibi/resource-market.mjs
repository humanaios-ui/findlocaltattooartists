// Public-source discovery projection, no live acquisition or actual ResourceCandidate ingestion.
import {aggregate} from './gap-map.mjs';
export const AS_OF='2026-12-05';
export const STUDY='https://github.com/humanaios-ui/operations/issues/1519#issuecomment-7440352403';
export const MODEL='https://github.com/humanaios-ui/operations/blob/d540f0c8b2776e56c72c1eff3d2b0bb61d08664d/humanaios-funding-pipeline/resource-miner/resource_miner/models.py';
export const OFFERS=[
 ['R01','Setmore Free','https://www.setmore.com/pricing','G01,G02,G03','US','0 USD subscription; processing, support, feature limits and migration cost unknown','Commercial free tier; no source-code permission implied. Up to four staff profiles per FAQ.'],
 ['R02','Square Appointments','https://squareup.com/us/en/appointments/pricing','G01,G03','US','0 USD subscription; processing fees and advanced features extra','Deposit support documented; confirm account/feature eligibility and independent terms.'],
 ['R03','Florida SBDC UWF','https://sbdc.uwf.edu/services/consulting/','G01,G02,G03','Fort Walton Beach','No-cost consulting; time and travel unknown','Confirm appointment and eligibility; no application or contact.'],
 ['R04','Maricopa SBDC','https://www.maricopa-sbdc.com/services/counseling-and-training/','G01,G02,G03','Phoenix','No-cost counseling; time and travel unknown','Confirm appointment and eligibility.'],
 ['R05','Florida approved initial tattoo training','https://www.floridahealth.gov/licensing-regulations/regulated-professions/tattooing/bloodborne-pathogens-and-communicable-diseases-training/','INDUSTRY_DISCOVERY','Fort Walton Beach','Listed examples USD 43,45,49.50,55; may vary','Initial licensing; separate employer annual exposure training duty; not evidence of a shop deficiency.'],
 ['R06','Tork RB800 ordinary hand towels','https://www.webstaurantstore.com/tork-advanced-embossed-white-1-ply-paper-towel-roll-h21-800-feet-roll-case/5001RTRB800.html','INDUSTRY_DISCOVERY','US','USD 52.49/case single; 49.49/case 2+','Item 5001RTRB800, 6 x 800 ft, H21 compatible dispenser required, 25 lb shipping weight; not tattoo procedure material. Stock/delivered costs unknown.'],
 ['R07','Saferly MED-413 dental bibs','https://www.painfulpleasures.com/products/saferly-medical-black-dental-bibs-13-x-18-case-of-500','INDUSTRY_DISCOVERY','US','Displayed pro sale 24.37 USD/500, reference 34.49','13x18 in, 3-ply; no verified quantity discount, pro eligibility and expiry unknown. No substitution or clinical suitability claim.'],
 ['R08','OSHA bloodborne pathogen guidance','https://www.osha.gov/laws-regs/standardinterpretations/2002-07-29','INDUSTRY_DISCOVERY','US','Public guidance; compliance cost unknown','Relevant to employee exposure; annual training/controls as applicable. Legal/occupational review before employment conversion.'],
 ['R09','USFWC worker cooperative resources','https://www.usworker.coop/resources/','INDUSTRY_DISCOVERY','US','Program-specific cost unknown','Education and technical assistance, not a legal decision or confirmed shared demand.'],
 ['R10','Easy!Appointments','https://github.com/alextselegidis/easyappointments','G01,G02','US','GPL-3.0 software; hosting, security, training, support unknown','Open-source precedent; exact release/license/security review before integration.']
];
// Match public candidates, not eligibility. Aggregate is a manually coded frozen input.
export function candidateProjection(offers=OFFERS){
 const gaps=new Map(aggregate().map(x=>[x.id,x]));
 const ids=new Set();
 return offers.map(([id,title,url,keys,geo,cost,limits])=>{
  if(ids.has(id)||!/^https:\/\//.test(url))throw Error('bad candidate');ids.add(id);
  const industry=keys==='INDUSTRY_DISCOVERY';
  const matches=industry?[]:keys.split(',').flatMap(k=>{if(!gaps.has(k))throw Error('unknown requirement');return gaps.get(k).evidence.filter(e=>geo==='US'||e.city===geo).map(e=>e.shop);});
  return {id,title,url,keys,geo,cost,limits,asOf:AS_OF,reportIds:[...new Set(matches)].sort(),resource_state:'CANDIDATE',eligibility_status:'UNASSESSED',confirmedDemand:'UNKNOWN',authorization:'NONE',benefit:'UNKNOWN'};
 });
}
// Scenario only: identical SKU and single-case baseline. No pooled money, orders or inferred demand.
export function compareTowels(cases,extraCents=null,baseline='UNKNOWN'){
 if(!Number.isSafeInteger(cases)||cases<2||cases>10000||!(extraCents===null||Number.isSafeInteger(extraCents))||!['UNKNOWN','SINGLE_CASE','ALREADY_DISCOUNTED'].includes(baseline))throw Error('invalid scenario');
 const gross=cases*(baseline==='ALREADY_DISCOUNTED'?0:300);
 return {cases,singleCaseCents:cases*5249,discountCents:cases*4949,conditionalGrossCents:gross,netCents:baseline==='UNKNOWN'||extraCents===null?null:gross-extraCents,actualBenefit:'UNKNOWN',authority:'NONE'};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderResourceSection(){
 const rows=candidateProjection();
 return '<section id="resource-market"><h2>Resource acquisition &amp; cooperative Path B</h2><p>Public-source observations '+AS_OF+'; no live Resource Miner ingestion, eligibility, acquisition or demand established. Existing <a href="'+STUDY+'">cooperative E0–E1d studies</a>: 108 reported synthetic checks; independent review pending. <a href="'+MODEL+'">ResourceCandidate contract</a> is the target adapter, not connected here.</p><p>Discover → verify fit/cost/permission → human authorization → acquire → allocate → measure actual outcome. No forced enrollment, purchasing, pricing coordination or employment conversion.</p>'+rows.map(r=>'<article><h3>'+esc(r.title)+'</h3><p>'+esc(r.geo)+' · '+esc(r.cost)+'</p><p>'+esc(r.limits)+'</p><p>Origin: '+esc(r.keys)+' · '+(r.reportIds.length?r.reportIds.map(id=>'<a href="/ibi/report/'+id+'">'+esc(id)+'</a>').join(' '):'Industry discovery, no inferred shop demand')+'</p><p>Eligibility UNASSESSED · Authorization NONE · Actual benefit UNKNOWN</p><a href="'+esc(r.url)+'" rel="noreferrer noopener">Source</a></article>').join('')+'<h3>Like-for-like purchasing scenario</h3><p>Ten cases RB800: separate USD 524.90 vs volume USD 494.90; gross USD 30.00 conditional on single-case baseline. Shipping, taxes, dispenser fit, handling, storage, labor, prior purchasing tier, demand and consent unknown. Net benefit UNKNOWN. Compare per-person allocation; opt-outs excluded; no purchase.</p><h3>Path B resource inventory</h3><p>Shared research/support first; artist-owned accounts, independent prices, ability to exit. Measure incremental hosting, support, compliance and individual costs. E1d workload calibration still required. No pooling of funds, supplier contact, hiring or license grants.</p></section>';
}
