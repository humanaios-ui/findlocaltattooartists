import {renderResourceSection} from '../research/ibi/resource-market.mjs';
import {renderGaps} from '../research/ibi/gap-map.mjs';
import {renderField,renderReport} from '../research/ibi/field-view.mjs';
import {renderIBI} from '../research/ibi/workflow-map.mjs';
import {runGuideFixture,FIXTURE} from '../release-desk/guide-agent.mjs';
export const HOST='review.findlocaltattooartists.com';
export const SCHEMA="CREATE TABLE IF NOT EXISTS attempts (slot INTEGER PRIMARY KEY CHECK(slot IN (1,2)), state TEXT NOT NULL CHECK(state IN ('RESERVED','COMPLETE','HOLD')), receipt TEXT CHECK(receipt IS NULL OR length(receipt)<=4096))";
const headers={'cache-control':'no-store','x-robots-tag':'noindex, nofollow','referrer-policy':'same-origin','x-content-type-options':'nosniff','x-frame-options':'DENY','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",'permissions-policy':'camera=(), microphone=(), geolocation=()'};
const respond=(body,status=200,type='text/plain; charset=utf-8')=>new Response(body,{status,headers:{...headers,'content-type':type}});
const json=(body,status=200)=>respond(JSON.stringify(body),status,'application/json; charset=utf-8');
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function decode(s){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('encoding');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));}
function object(s){const o=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(s)));if(!o||typeof o!=='object'||Array.isArray(o))throw Error('shape');return o;}
async function bounded(body,max){if(!body)throw Error('missing body');const r=body.getReader();let n=0;const parts=[];try{while(true){const {value,done}=await r.read();if(done)break;n+=value.byteLength;if(n>max){await r.cancel();throw Error('size');}parts.push(value);}}finally{r.releaseLock();}const bytes=new Uint8Array(n);let i=0;for(const p of parts){bytes.set(p,i);i+=p.byteLength;}return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
// Diagnostic codes are fixed literals, never token contents, identities, URLs, or errors.
export async function verify(token,env,fetcher=fetch,now=Math.floor(Date.now()/1000),observe=()=>{}){
  const deny=code=>{try{observe(code);}catch{}return 0;};
  let stage='CONFIG';
  try{
    if(env.REVIEW_MODE!=='synthetic-only'||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_ISSUER||'')||!env.ACCESS_AUD)return deny('CONFIG');
    stage='ALLOWLIST_FORMAT';
    const emails=JSON.parse(env.REVIEW_EMAILS||'[]');if(!Array.isArray(emails)||emails.length!==2||new Set(emails).size!==2||emails.some(e=>typeof e!=='string'||e!==e.toLowerCase()||!e.includes('@')))return deny(stage);
    stage='ASSERTION_MISSING';if(typeof token!=='string'||!token)return deny(stage);
    stage='ASSERTION_FORMAT';if(token.length>8192)return deny(stage);
    const parts=token.split('.');if(parts.length!==3)return deny(stage);const h=object(parts[0]),p=object(parts[1]);
    stage='HEADER';if(h.alg!=='RS256'||typeof h.kid!=='string'||!h.kid)return deny(stage);
    stage='ISSUER';if(p.iss!==env.ACCESS_ISSUER)return deny(stage);
    stage='AUDIENCE';if(!Array.isArray(p.aud)||!p.aud.includes(env.ACCESS_AUD))return deny(stage);
    stage='LIFETIME';if(!Number.isFinite(p.exp)||p.exp<=now||('nbf' in p&&(!Number.isFinite(p.nbf)||p.nbf>now)))return deny(stage);
    stage='IDENTITY';if(typeof p.sub!=='string'||!p.sub||typeof p.email!=='string')return deny(stage);
    stage='ALLOWLIST_MISMATCH';const slot=emails.indexOf(p.email.toLowerCase())+1;if(!slot)return deny(stage);
    stage='JWKS_FETCH';const res=await fetcher(env.ACCESS_ISSUER+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(5000)});if(!res.ok)return deny(stage);
    stage='JWKS_FORMAT';const j=JSON.parse(await bounded(res.body,65536));if(!Array.isArray(j.keys))return deny(stage);
    stage='JWKS_KEY';const keys=j.keys.filter(k=>k.kid===h.kid&&k.kty==='RSA');if(keys.length!==1)return deny(stage);
    stage='KEY_IMPORT';const key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:keys[0].n,e:keys[0].e,alg:'RS256',ext:true},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    stage='SIGNATURE';return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]))?slot:deny(stage);
  }catch{return deny(stage);}
}
const page=(slot,state,receipt)=>respond('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FLTA private review · DRIP</title><style>body{background:#191719;color:#f7e9df;font:17px system-ui;margin:0;padding:24px}main{max-width:650px;margin:auto}section{border:1px solid #8e5960;border-radius:18px;padding:22px;margin:20px 0}button{font:inherit;padding:14px;background:#7a1f2b;color:white;border:1px solid #e1a594;border-radius:9px}a{color:#f4c8b9}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}label{display:block;margin:16px 0}button:focus-visible,a:focus-visible{outline:3px solid white}</style><main><h1>Find Local Tattoo Artists</h1><p><a href="/ibi">IBI · artist and customer workflow research</a> · <a href="/ibi/field">FLTA-SCOPE-E0 site visit desk</a> · <a href="/ibi/gaps">Capability &amp; resource gaps</a></p><p>Private review · Tester '+slot+' · Synthetic E0</p><section><h2>DRIP · Ask the guide</h2><p>Test whether a stored booking request and email provider acceptance establish inbox delivery.</p><p>Only the fixed fictional fixture goes to Workers AI. No real bookings, personal information or marketplace data. One model attempt per tester. Failed attempts are not retried.</p><p>Attempt: '+escape(state)+'</p>'+(receipt?'<pre>'+escape(receipt)+'</pre>':'')+(state==='AVAILABLE'?'<form action="/api/drip" method="post"><label><input name="consent" type="checkbox" value="yes" required> I agree to send the fixed synthetic fixture to Workers AI.</label><button type="submit">Run DRIP test</button></form>':'<p><a href="/">Refresh result</a></p>')+'</section><p>Advice only. No acceptance, dispatch or authority. <a href="/cdn-cgi/access/logout">Sign out</a></p></main></html>',200,'text/html; charset=utf-8');
// Test seam controls the deadline only; the deployed handler always uses real timers.
export async function handle(request,env,fetcher=fetch,timers={set:(fn,ms)=>setTimeout(fn,ms),clear:id=>clearTimeout(id)}){
  const url=new URL(request.url);
  if(url.protocol!=='https:'||url.host!==HOST||url.search)return respond('Not found',404);
  const reportPath=/^\/ibi\/report\/([A-Z]{2})$/.exec(url.pathname);
  if(!['/','/api/session','/api/drip','/ibi','/ibi/field','/ibi/gaps'].includes(url.pathname)&&!reportPath)return respond('Not found',404);
  const slot=await verify(request.headers.get('cf-access-jwt-assertion'),env,fetcher,Math.floor(Date.now()/1000),code=>console.warn(JSON.stringify({event:'FLTA_REVIEW_AUTH_DENIED',code})));
  if(!slot)return respond('Access denied',403);
  // Read-only research projection uses existing signed two-person Access gate; no D1 or AI binding touched.
  if(url.pathname==='/ibi')return request.method==='GET'?respond(renderIBI(),200,'text/html; charset=utf-8'):respond('Method not allowed',405);
  if(url.pathname==='/ibi/gaps')return request.method==='GET'?respond(renderGaps().replace('</main>',renderResourceSection()+'</main>'),200,'text/html; charset=utf-8'):respond('Method not allowed',405);
  if(url.pathname==='/ibi/field'||reportPath){
    if(request.method!=='GET')return respond('Method not allowed',405);
    const html=reportPath?renderReport(reportPath[1]):renderField();
    return html===null?respond('Not found',404):respond(html,200,'text/html; charset=utf-8');
  }
  try{
    if(!env.QUOTA||!env.AI||env.REVIEW_MODE!=='synthetic-only')return respond('Review unavailable',503);
    if(request.method==='GET'&&['/','/api/session'].includes(url.pathname)){
      const row=await env.QUOTA.prepare('SELECT state, receipt FROM attempts WHERE slot=?').bind(slot).first();
      const state=row?.state??'AVAILABLE';
      return url.pathname==='/'?page(slot,state,row?.receipt):json({identity:'ACCESS_JWT_VERIFIED',slot,state,environment:'synthetic-only',authority_effect:'NONE'});
    }
    if(request.method!=='POST'||url.pathname!=='/api/drip')return respond('Method not allowed',405);
    if(request.headers.get('origin')!=='https://'+HOST||request.headers.get('sec-fetch-site')!=='same-origin'||request.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded')return respond('Origin or form rejected',403);
    let body;try{body=await bounded(request.body,128);}catch{return respond('Invalid form',400);}
    const form=new URLSearchParams(body);if([...form].length!==1||form.get('consent')!=='yes')return respond('Explicit consent required',400);
    // Single durable reservation, scoped to one of two fixed slots. No automatic reset or retry.
    const reserved=await env.QUOTA.prepare("INSERT OR IGNORE INTO attempts(slot,state) VALUES (?, 'RESERVED')").bind(slot).run();
    if(reserved?.meta?.changes!==1)return respond('Attempt already reserved. Return to review home.',409);
    let timer;let packet;
    try{packet=await Promise.race([runGuideFixture({surface:'DRIP',fixture_id:FIXTURE.source_id,consent:true},{environment:'synthetic-local',enabled:true,one_call_reserved:true},env.AI),new Promise(resolve=>{timer=timers.set(()=>resolve({state:'HOLD',reason:'PROVIDER_TIMEOUT',authority_effect:'NONE',execution:'DISABLED',accepted:false,dispatch:false}),15000);})]);}finally{timers.clear(timer);}
    const state=packet.state==='SYNTHETIC_RESPONSE_OBSERVED'?'COMPLETE':'HOLD';
    const receipt=JSON.stringify(packet);if(receipt.length>4096)return respond('Attempt consumed; receipt unavailable',503);
    const saved=await env.QUOTA.prepare('UPDATE attempts SET state=?,receipt=? WHERE slot=? AND state=\'RESERVED\'').bind(state,receipt,slot).run();
    if(saved?.meta?.changes!==1)return respond('Attempt consumed; receipt unavailable',503);
    return page(slot,state,receipt);
  }catch{return respond('Review unavailable. No retry was authorized.',503);}
}
export default {fetch(request,env){return handle(request,env);}};
