// Candidate only: not mounted in the public or private review Worker.
export const FIELDS = Object.freeze(["Identity","Location","People","Capabilities","Rights","Demand","Operations","Resources","Economics","Compliance","Relationships","Outcomes"]);
export const SHOPS = Object.freeze({
 HH:["Hollow Hill Tattoo Studio","Published hours conflict","https://hollowhilltattoo.com/contact/"],
 AH:["Art from the Heart","Entity and education scope unresolved","https://thebeachsideresident.com/place/art-from-the-heart-tattoos-gallery-fort-walton-beach"],
 FH:["Full Hearts Tattoo Collective","Address and artist arrangement unresolved","https://joeslist.org/venues/full-hearts-tattoo-collective-fort-walton-beach"],
 BE:["Black Eye Tattoo","Street direction conflict","https://www.blackeyetattoofwb.com/"],
 TZ:["Tattoo Zoo","Current roster and hours unresolved","https://tattoozoo.wixsite.com/tattoozoofwb/about"],
 AP:["Alien Phone Tattoo","Affiliation and consultation workflow to confirm","https://www.alienphonetattoo.com/services/"],
 LB:["Creating Beauty By Lana","Address conflict","https://mysite.vagaro.com/creatingbeautybylana/q--a-minor-consent-form"]
});
export const WWNL = Object.freeze(["question","reason","source","response","next"]);
const HEADERS={"cache-control":"private, no-store","content-type":"text/html; charset=utf-8","x-robots-tag":"noindex, nofollow","x-content-type-options":"nosniff","referrer-policy":"same-origin","x-frame-options":"DENY","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'","permissions-policy":"camera=(), microphone=(), geolocation=()"};
const reply=(s,status=200,extra={})=>new Response(s,{status,headers:{...HEADERS,...extra}});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const hasShop=id=>Object.hasOwn(SHOPS,id);
export function authorized(request,ctx){
 try {
  const u=new URL(request.url), o=new URL(ctx.origin), db=new URL(ctx.dataUrl);
  return ctx.enabled==="synthetic-only" && ctx.mode==="supabase" && ctx.demo===false &&
    o.protocol==="https:" && o.origin===ctx.origin && u.origin===ctx.origin &&
    !["findlocaltattooartists.com","www.findlocaltattooartists.com","localtattooartists.com","www.localtattooartists.com","review.findlocaltattooartists.com"].includes(o.hostname) &&
    db.protocol==="https:" && db.origin===ctx.dataUrl && ctx.dataUrl===ctx.stagingUrl &&
    ctx.role==="admin" && typeof ctx.userId==="string" && /^[0-9a-f-]{36}$/i.test(ctx.userId);
 } catch {return false;}
}
export function parseForm(raw){
 const f=new URLSearchParams(raw);
 const names=["revision","consent",...FIELDS,...WWNL];
 if([...f].length!==names.length || names.some(k=>f.getAll(k).length!==1) || f.get("consent")!=="yes") throw Error("form");
 const v=f.get("revision");
 if(!/^(0|[1-9][0-9]{0,2})$/.test(v)) throw Error("revision");
 const read=k=>{const s=f.get(k).trim();if(s.length>1000||s.includes("\u0000"))throw Error("text");return s;};
 const answers=Object.fromEntries(FIELDS.map(k=>[k,read(k)]));
 const wwnl=Object.fromEntries(WWNL.map(k=>[k,read(k)]));
 if(!wwnl.question||!wwnl.reason||!wwnl.source||!wwnl.next)throw Error("WWNL");
 return {expected:Number(v),answers,wwnl};
}
// 17 text fields × 1,000 UTF-16 code units × up to 9 encoded bytes,
// plus fixed form keys, consent and revision. Keep the streaming hard cap.
const MAX_FORM_BYTES=160*1024;
async function bounded(body,max=MAX_FORM_BYTES){
 if(!body)throw Error("body");const reader=body.getReader();let n=0;const parts=[];
 try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>max){await reader.cancel();throw Error("size");}parts.push(value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(n);let i=0;for(const p of parts){bytes.set(p,i);i+=p.byteLength;}
 return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
}
function page(id,latest,history){
 const s=SHOPS[id], field=(k,v,required=false)=>'<label>'+esc(k)+'<textarea name="'+esc(k)+'" maxlength="1000" '+(required?'required':'')+'>'+esc(v)+'</textarea></label>';
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FLTA IBI private research candidate</title><style>body{font:16px system-ui;background:#191719;color:#f7e9df;margin:0;padding:20px}main{max-width:760px;margin:auto}a{color:#f4c8b9}nav{display:flex;gap:12px;flex-wrap:wrap}label{display:block;margin:14px 0}textarea{display:block;box-sizing:border-box;width:100%;min-height:68px;font:inherit}button{font:inherit;padding:14px}section{margin:20px 0;border:1px solid #8e5960;padding:16px;border-radius:12px}</style><main><h1>FLTA · Individual Business Intelligence</h1><p>Private synthetic-only research. No real interview details. Publication HOLD. All responses UNREVIEWED; benefit UNKNOWN.</p><nav>'+Object.entries(SHOPS).map(([k,x])=>'<a href="/admin/ibi/'+k+'">'+esc(x[0])+'</a>').join('')+'</nav><section><h2>'+esc(s[0])+'</h2><p>'+esc(s[1])+'</p><p><a href="'+esc(s[2])+'" rel="noreferrer">Public source locator</a> · License, social counts, coordinates and reuse permission UNKNOWN.</p><p>DRIP: Record unexpected questions in WWNL. No live AI or external dispatch.</p></section><form method="post" action="/admin/ibi/'+id+'"><input type="hidden" name="revision" value="'+(latest?.revision??0)+'"><h2>Twelve dimensions</h2>'+FIELDS.map(k=>field(k,latest?.answers?.[k])).join('')+'<h2>What We Need to Learn</h2>'+WWNL.map(k=>field(k,latest?.wwnl?.[k],k!=="response")).join('')+'<label><input type="checkbox" name="consent" value="yes" required> I confirm this is fictional test input.</label><button type="submit">Save new private revision</button></form><section><h2>Revision history (latest 10)</h2><p>Revision '+(latest?.revision??0)+'</p>'+history.map(r=>'<p>Revision '+esc(r.revision)+' · '+esc(r.created_at)+' · '+esc(r.wwnl?.question)+'</p>').join('')+'</section></main></html>';
}
export async function handleDesk(request,ctx,store){
 if(!authorized(request,ctx))return reply("Not found",404);
 const url=new URL(request.url), match=/^\/admin\/ibi\/([A-Z]{2})$/.exec(url.pathname);
 if(url.search||!match||!hasShop(match[1]))return reply("Not found",404);
 const id=match[1], owner=ctx.userId;
 try{
  if(!store||!await store.member(owner))return reply("Access denied",403);
  if(request.method==="GET"){
   const history=await store.history(owner,id);
   return reply(page(id,history[0],history));
  }
  if(request.method!=="POST")return reply("Method not allowed",405);
  if(request.headers.get("origin")!==ctx.origin||request.headers.get("sec-fetch-site")!=="same-origin"||request.headers.get("content-type")?.split(";")[0]!=="application/x-www-form-urlencoded")return reply("Origin or form rejected",403);
  let input;try{input=parseForm(await bounded(request.body));}catch{return reply("Invalid form or missing WWNL",400);}
  const result=await store.append(owner,id,input);
  if(result==="CONFLICT")return reply('Revision conflict. Return to <a href="/admin/ibi/'+id+'">the report</a> and reconcile before saving.',409);
  if(result!=="SAVED")return reply("Save not established",503);
  return reply(null,303,{location:"/admin/ibi/"+id});
 }catch{return reply("Research desk unavailable",503);}
}
