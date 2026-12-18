// FLTA-IBI-THB-E4. Read-only experiment. Never mounted in production.
// THB history is global, IBI business evidence is scoped and unverified,
// actual artist inventory requires a separate moderated FLTA profile.
import { fixture } from './movement.mjs';
import { readFileSync } from 'node:fs';
const E3=JSON.parse(readFileSync(new URL('./transmission-cases-e3.json',import.meta.url),'utf8'));

export const IBI_FROZEN=Object.freeze({
  pr:24,
  commit:'75a7bc07d53bf80dc2610f302f249019daedaa16',
  public_cohort_blob:'ffa55cac6fc287f7b1086e38fd6f4dc254f21498',
  public_gap_map_blob:'601c10aeaeb68237bf57e29b8306a0130ba0235a',
  boundary:'PUBLIC_RESEARCH_SUMMARIES_ONLY',
  sources_by_city:Object.freeze({
    'fort-walton-beach':Object.freeze(['HH','AH','FH','BE','TZ','AP','LB']),
    'phoenix':Object.freeze(['GA','GR','TS','HN','BB','GW','NM'])
  }),
  known_gap_ids:Object.freeze(['G01','G02','G03','G04','G05','G06','G07','G08','G09']),
  restricted_desk:'PRIVATE_UNMOUNTED_NO_CROSS_ACCESS',
  authority_effect:'NONE'
});

const STYLE=new Map(fixture.styles.map(x=>[x.slug,x]));
const REPORT_CITIES=new Map(Object.entries(IBI_FROZEN.sources_by_city).flatMap(([city,ids])=>ids.map(id=>[id,city])));
const modes=new Set(['PUBLIC','RESEARCH']);
const allowedInput=new Set(['styleSlug','city','mode','intent','signals']);
const allowedSignal=new Set(['shopId','styleSlug','city','sourceKind','sourceUri','evidenceState','locationConflict']);
const kinds=new Set(['PUBLIC_REVIEW','FIRST_PARTY_PAGE','SYNTHETIC_FIELD_QUESTION']);
const states=new Set(['REPORTED_UNVERIFIED','DISPUTED','QUESTION_ONLY']);
const intents=new Set(['EXPLORE_HISTORY','FIND_ARTIST','EXPLORE_LEARNING']);

function hold(reason){
 return {status:'HOLD',reason,authority_effect:'NONE',public_artist_listings:[],private_data_exposed:false};
}

/**
 * Bridge only the *public-research* signals. Does not import PR #24, call its
 * private research desk, publish any report, or assert live artist availability.
 * The output is suitable for a supervised comparison, never a product route.
 */
export function mapIbiToHeritage(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!allowedInput.has(k)))
   return hold('UNAPPROVED_OR_PRIVATE_INPUT');
 const {styleSlug,city='global',mode='PUBLIC',intent='EXPLORE_HISTORY',signals=[]}=input;
 if(!STYLE.has(styleSlug))return hold('UNKNOWN_CANONICAL_STYLE');
 if(!modes.has(mode)||!intents.has(intent)||typeof city!=='string'||!Array.isArray(signals)||signals.length>14)
   return hold('INVALID_RESEARCH_INPUT');
 const region=city==='global'?'GLOBAL':Object.hasOwn(IBI_FROZEN.sources_by_city,city)?city:'OUT_OF_MARKET';
 const s=STYLE.get(styleSlug);
 const history=E3.cases.filter(c=>c.style_context.slug===styleSlug).map(c=>({
   id:c.id,
   mechanism:c.mechanism,
   source:c.evidence.url,
   limit:c.unknown_or_limit,
   relation:c.style_context.relation,
   cultural_review_required:c.community_review_required,
   class:'DOCUMENTED_CONTEXT_NOT_LOCAL_ARTIST_EVIDENCE'
 }));
 const signalCandidates=[];
 for(const claim of signals){
   if(!claim||typeof claim!=='object'||Array.isArray(claim)||Object.keys(claim).some(k=>!allowedSignal.has(k)))
     return hold('PRIVATE_OR_UNEXPECTED_SIGNAL_FIELD');
   const {shopId,styleSlug:claimedStyle,city:claimCity,sourceKind,sourceUri,evidenceState,locationConflict=false}=claim;
   if(!REPORT_CITIES.has(shopId)||claimCity!==REPORT_CITIES.get(shopId)||!STYLE.has(claimedStyle)
      ||!kinds.has(sourceKind)||!states.has(evidenceState)
      ||typeof locationConflict!=='boolean'||typeof sourceUri!=='string'||!/^https:\/\//.test(sourceUri)
      ||sourceUri.length>1500)
     return hold('UNSUPPORTED_OR_UNVERIFIED_SOURCE_CLAIM');
   if(claimedStyle!==styleSlug||region!==claimCity)continue;
   // With PUBLIC selected, the private IBI research candidate remains hidden.
   if(mode==='RESEARCH')signalCandidates.push({
     shopId,claimedStyle,sourceUri,sourceKind,evidenceState,
     locationStatus:locationConflict?'CONFLICT_HOLD':'NOT_INDEPENDENTLY_VERIFIED',
     display:'RESEARCH_ONLY_NO_PUBLIC_LISTING',
     confirmedNeed:'UNKNOWN',verifiedArtist:'UNKNOWN'
   });
 }
 const gaps=intent==='EXPLORE_LEARNING'?['G07','G02']:
   intent==='FIND_ARTIST'?['G02','G05','G09']:['G07'];
 const wwnl=mode==='RESEARCH'?{
   question:'Which documented source, if any, connects this studio or consenting artist to the selected style or a training opportunity?',
   reason:'Historical influence and an IBI business signal do not prove current practice, teacher lineage, or training availability.',
   source:'IBI PR #24 public research + THB PR #25 source-linked historical context',
   response:'UNKNOWN',
   next:'Confirm with the independent artist or primary provider with consent; verify rights, location, and training terms before publication.'
 }:null;
 return {
   status:'RESEARCH_PROJECTION',
   room:'Tattoo Heritage Band',
   mode,
   style:{slug:styleSlug,label:s.name,historyRelation:s.relation,sourceId:s.history_ref,exclusiveOriginVerified:false},
   region,
   historicalCases:history,
   historyLinkCount:history.length,
   historicalContexts: s.history_ref?[s.history_ref]:[],
   ibi:{publicCohortSize:14,gaps,reportedSignals:mode==='RESEARCH'?signalCandidates:[],
        needConfirmed:false,educationalOfferAvailability:'UNKNOWN',
        currentArtistAvailability:'UNKNOWN',localBusinessLinkAllowed:false},
   suggestedWWNL:wwnl,
   resourceCandidate:{kind:'EDUCATION_OR_HISTORY_RELEVANCE',relevance:'HYPOTHESIS',
       eligibility:'UNKNOWN',cost:'UNKNOWN',license:'UNKNOWN',actualBenefit:'UNKNOWN'},
   culturalMotifReproduction:'HOLD_PERMISSION_UNKNOWN',
   publication:'BLOCKED_PENDING_SEPARATE_ARTIST_APPROVAL',
   privateDataExposed:false,
   externalActions:[],
   authority_effect:'NONE'
 };
}

export function baselineProjection(styleSlug,city){
 const result=mapIbiToHeritage({styleSlug,city});
 return result.status==='RESEARCH_PROJECTION'?{
   contentSourceIds:result.historicalContexts,
   historicalCaseIds:result.historicalCases.map(c=>c.id),
   publicArtistListings:0,
   sourceTypes:result.historicalCases.map(c=>c.mechanism)
 }:result;
}
