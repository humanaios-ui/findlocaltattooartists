/* E6 synthetic reverse mapping, no network, no storage, no artist outreach. */
import {readFileSync} from 'node:fs';
const fixture = JSON.parse(readFileSync(new URL('./style-development-e6.json',import.meta.url),'utf8'));
export {fixture};
export const permittedEdgeKinds = Object.freeze(['SELF_REPORTED_ARTIST_STYLE','STUDIO_REPORTED_STYLE','THIRD_PARTY_STYLE_MENTION','RELATED_SERVICE_NOT_EXACT_STYLE']);
export function reverseMapBusiness(id){
  const b=fixture.businesses.find(x=>x.id===id);
  if(!b)return {status:'HOLD',reason:'BUSINESS_NOT_IN_COHORT',authority_effect:'NONE',edges:[]};
  const edges=[];
  for(const a of b.artist_claims){
    for(const style of a.styles){edges.push({from:`business:${b.id}:artist:${a.artist}`,to:`style:${style}`,
      edge_type:'SELF_REPORTED_ARTIST_STYLE',evidence:b.sources[0]?.url??null,
      verification:'FIRST_PARTY_PUBLIC_SELF_REPORT_NOT_INDEPENDENTLY_VALIDATED',
      no_apprenticeship_claim:true,rights:'UNKNOWN',publication:'HOLD_FOR_ARTIST_REVIEW'});}
  }
  for(const c of b.reported_style_claims){
    const edge_type=b.status==='THIRD_PARTY_REPORTED_ONLY_AND_LOCATION_HOLD'?'THIRD_PARTY_STYLE_MENTION':
      b.status==='FIRST_PARTY_ADJACENT_CATEGORY_ONLY'?'RELATED_SERVICE_NOT_EXACT_STYLE':'STUDIO_REPORTED_STYLE';
    edges.push({from:`business:${b.id}`,to:`style:${c.style}`,edge_type,evidence:b.sources[0]?.url??null,
      verification:c.level,no_apprenticeship_claim:true,rights:'UNKNOWN',publication:'HOLD_FOR_ARTIST_REVIEW'});
  }
  return {status:b.status, business_id:b.id,city:b.city,
    edges,artist_count:b.artist_claims.length,style_development_timeline:'UNKNOWN',
    verified_teaching_links:0,known_training_gap:'UNKNOWN',
    location_conflict:b.address_dispute??null,
    resource_question:'What dated portfolio, self-described skill, teaching receipt, and permission can this artist supply?',
    resource_status:'CANDIDATE_UNVERIFIED',
    actual_benefit:'UNKNOWN',authority_effect:'NONE',external_actions:[]};
}
export function safeStyleDevelopment(id){
  const r=reverseMapBusiness(id);
  if(r.status==='HOLD')return r;
  return {business_id:id, evidence_edges:r.edges, need:'VERIFY_PERSON_SPECIFIC_STYLE_EVOLUTION_AND_LEARNING_NEEDS',
    present_skill:'SOURCE_CLAIM_NOT_INDEPENDENTLY_VERIFIED',
    past_style_timeline:'UNKNOWN',future_style_adoption:'UNKNOWN',
    resource_eligibility:'UNKNOWN',public_profile_approved:false,
    authority_effect:'NONE'};
}
