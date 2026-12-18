/** Bounded FLTA DRIP study. Pure functions. Never installed in production, no I/O or mutation. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
export const fixture = JSON.parse(readFileSync(resolve(here, 'fixture.json'), 'utf8'));
const styles = new Set(fixture.styles.map(x => x.slug));
const cities = new Set(fixture.scope.local);
const states = new Set(fixture.motion_states);

// Existing public guide accepts a small allowlisted context. Do not put user names,
// geography coordinates, ancestry, booking tokens or private notes into that field.
export function navigate({state, action, city=null, style=null, artist=null, reducedMotion=false, hasAlbumConsent=false, approvedProfile=false, culturalPermission=false}) {
  if (!states.has(state)) return {state:'HOLD',reason:'UNKNOWN_STATE',authority_effect:'NONE'};
  if (style && !styles.has(style)) return {state:'HOLD',reason:'UNKNOWN_STYLE',authority_effect:'NONE'};
  if (action === 'enter-heritage-band') return state==='HOME_IDLE'
    ? {state:'HERITAGE_BAND',room:'Tattoo Heritage Band',map_scope:'GLOBAL',animation:reducedMotion?'NONE':'DRIP_REVEALS_HERITAGE_BAND',destination:'RESEARCH_ONLY_NO_LIVE_ROUTE',authority_effect:'NONE'}
    : {state:'HOLD',reason:'RETURN_HOME_BEFORE_ENTERING_BAND',authority_effect:'NONE'};
  if (action === 'browse-global-history') return {state:'STYLE_HISTORY',map_scope:'GLOBAL',animation:reducedMotion?'NONE':'DRIP_TURNS_TO_HISTORY',authority_effect:'NONE'};
  if (action === 'choose-region') return cities.has(city)
    ? {state:'REGION_FOCUS',map_scope:'LOCAL',city,animation:reducedMotion?'NONE':'MAP_BACK_ZOOM_IN',authority_effect:'NONE'}
    : {state:'HOLD',reason:'NO_LOCAL_ARTIST_SERVICE',history_available:true,authority_effect:'NONE'};
  if (action === 'choose-style') {
    if (!style) return {state:'HOLD',reason:'MISSING_STYLE',authority_effect:'NONE'};
    return {state:'STYLE_GRAPH',style,history_source:fixture.styles.find(s=>s.slug===style)?.history_ref??null,
      history_state:fixture.styles.find(s=>s.slug===style)?.relation??'UNKNOWN',
      animation:reducedMotion?'NONE':'DRIP_OPENS_STYLE_BOOK',authority_effect:'NONE'};
  }
  if (action === 'choose-artist') {
    if (!cities.has(city)) return {state:'HOLD',reason:'NO_LOCAL_ARTIST_SERVICE',authority_effect:'NONE'};
    if (!artist || !artist.styles?.includes(style) || artist.city!==city || !approvedProfile || !artist.public_profile_confirmed)
      return {state:'HOLD',reason:'NO_VERIFIED_LOCAL_ARTIST',authority_effect:'NONE'};
    return {state:'ARTIST_SELECTION',artist_public_id:artist.id,style,city,animation:reducedMotion?'NONE':'MAP_BACK_ZOOM_OUT',authority_effect:'NONE'};
  }
  if (action === 'open-virtual-studio') return state==='ARTIST_SELECTION'
    ? {state:'VIRTUAL_STUDIO',animation:reducedMotion?'NONE':'DRIP_OPENS_SELECTED_SHOP_DOOR',authority_effect:'NONE'}
    : {state:'HOLD',reason:'NO_SELECTED_VERIFIED_ARTIST',authority_effect:'NONE'};
  if (action === 'resource-center') return {state:'RESOURCE_CENTER',global_history:true,local_supply:cities.has(city)?'QUERY_VERIFIED_PROFILES':'NONE',animation:reducedMotion?'NONE':'DRIP_OPENS_HAND',authority_effect:'NONE'};
  if (action === 'open-private-album') return hasAlbumConsent
    ? {state:'PRIVATE_ALBUM',no_publication:true,animation:reducedMotion?'NONE':'DRIP_OPENS_ALBUM',authority_effect:'NONE'}
    : {state:'HOLD',reason:'MISSING_OWNER_CONSENT',authority_effect:'NONE'};
  if (action === 'reproduce-cultural-design') return culturalPermission
    ? {state:'HOLD',reason:'INDEPENDENT_RIGHTS_REVIEW_REQUIRED',authority_effect:'NONE'}
    : {state:'HOLD',reason:'CULTURAL_PERMISSION_NOT_ESTABLISHED',authority_effect:'NONE'};
  if (action === 'return') return {state:'HOME_IDLE',restored_context:true,animation:reducedMotion?'NONE':'DRIP_RETURNS',authority_effect:'NONE'};
  return {state:'HOLD',reason:'UNKNOWN_ACTION',authority_effect:'NONE'};
}

export function artistLineage(edges) {
  // "Influence" and "similarity" are not teacher/student proof. Only explicit,
  // source-linked and consented teaching receipts qualify as artist lineage.
  return edges.filter(e => e.type==='TAUGHT' && e.status==='SYNTHETIC_SUPPORTED' && !!e.source);
}

export function resourceProjection(candidates, selectedCity) {
  return candidates.map(c=>({id:c.id,scope:c.scope,
    discoverable:c.scope==='GLOBAL'||(c.scope==='LOCAL'&&cities.has(selectedCity)&&c.geography?.includes(selectedCity)),
    availability:c.scope==='LOCAL'?'NOT_VERIFIED':c.scope==='GLOBAL'?'PUBLIC_INFORMATION':'PRIVATE_OPT_IN',
    authority_effect:'NONE'}));
}

export function allowedAlbumLink(record) {
  if(!record?.opt_in||!record.private||record.public_by_default||!record.artwork_license||record.family_genealogy_attachment)return false;
  return Array.isArray(record.shares)&&record.shares.length===0;
}
