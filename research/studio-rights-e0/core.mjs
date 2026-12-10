// Synthetic research contract only. No network, storage or rights adjudication.
export const model = "flat-mannequin-v1";
export const zones = Object.freeze(["torso","left-arm","right-arm","left-leg","right-leg"]);
export const assets = Object.freeze([
  Object.freeze({id:"sample-a",revision:1,label:"Compass study",permission:"allow"}),
  Object.freeze({id:"sample-b",revision:1,label:"Arc study",permission:"allow"}),
  Object.freeze({id:"sample-c",revision:1,label:"Leaf study",permission:"allow"}),
  Object.freeze({id:"sample-denied",revision:1,label:"Denied control",permission:"deny"})
]);
export const fixtureNow=Date.parse("2026-12-09T00:00:00Z");
export const grants=Object.freeze(assets.map(a=>Object.freeze({asset_id:a.id,revision:a.revision,scope:"virtual_preview",subject:"synthetic-local",state:a.permission,expires_at:"2027-01-01T00:00:00Z"})));
export function permit(asset,grant,now){
  if(!asset || !grant || !Number.isFinite(now)) return false;
  const expires=typeof grant.expires_at==="string"?Date.parse(grant.expires_at):NaN;
  return asset.permission==="allow" && grant.state==="allow" && grant.asset_id===asset.id && grant.revision===asset.revision &&
    grant.scope==="virtual_preview" && grant.subject==="synthetic-local" && Number.isFinite(expires) && expires>now;
}
const bounded=(v,min,max)=>typeof v==="number" && Number.isFinite(v) && v>=min && v<=max;
export function placement(input,grant,now){
  if(!input || typeof input!=="object") throw Error("INVALID_INPUT");
  const a=assets.find(x=>x.id===input.asset_id && x.revision===input.revision);
  if(!permit(a,grant,now)) throw Error("PREVIEW_NOT_PERMITTED");
  if(input.body_model_version!==model || !zones.includes(input.zone) ||
    !bounded(input.x,0,1)||!bounded(input.y,0,1)||!bounded(input.scale,0.2,1)||!bounded(input.angle,-180,180)) throw Error("INVALID_PLACEMENT");
  return Object.freeze({schema:"flta-placement-v1",asset_id:a.id,revision:a.revision,body_model_version:model,zone:input.zone,x:input.x,y:input.y,scale:input.scale,angle:input.angle});
}
export function handoff(input,grant,now){
  return {schema:"flta-synthetic-consultation-v1",synthetic:true,booking_created:false,authority_effect:"NONE",reference_only:true,placement:placement(input,grant,now)};
}
// 9x8 grayscale fixture, row-major. Not a decoder or web search.
export function dHash(pixels){
  if(!Array.isArray(pixels)||pixels.length!==72||!Array.from(pixels).every(x=>Number.isInteger(x)&&x>=0&&x<=255)) throw Error("INVALID_PIXELS");
  let bits="";
  for(let y=0;y<8;y++) for(let x=0;x<8;x++) bits+=pixels[y*9+x]>pixels[y*9+x+1]?"1":"0";
  return bits;
}
export function compare(a,b,threshold=6){
  if(!Number.isInteger(threshold)||threshold<0||threshold>64) throw Error("INVALID_THRESHOLD");
  const digest=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
  const hash=x=>typeof x==="string"&&/^[01]{64}$/.test(x);
  if(digest(a?.sha256)&&digest(b?.sha256)&&a.sha256===b.sha256) return {match:"DIGEST_MATCH_CANDIDATE",distance:null,legal_state:"REVIEW_REQUIRED"};
  if(!hash(a?.dhash)||!hash(b?.dhash)) return {match:"UNKNOWN",distance:null,legal_state:"REVIEW_REQUIRED"};
  const distance=[...a.dhash].reduce((n,c,i)=>n+Number(c!==b.dhash[i]),0);
  return {match:distance<=threshold?"VISUAL_CANDIDATE":"NO_MATCH_OBSERVED",distance,legal_state:"REVIEW_REQUIRED"};
}
