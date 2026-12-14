// Synthetic-only isolated catalogue adapter. No service role, no storage URLs, no writes.
import {verify} from '../../review/worker.mjs';
export async function handleCatalogue(request,env,query,fetcher=fetch){
 const headers={'cache-control':'no-store','content-type':'application/json','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
 const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
 const url=new URL(request.url);
 if(env.S1_MODE!=='synthetic-only'||url.origin!=='https://beta.findlocaltattooartists.com'||url.pathname!=='/api/staging/catalogue'||url.search||request.method!=='GET')return reply(404,{error:'unavailable'});
 const slot=await verify(request.headers.get('cf-access-jwt-assertion'),env,fetcher);
 if(!slot)return reply(403,{error:'denied'});
 try{
  const rows=await query('select slug, display_name, city_slug from public.listings where published and moderation_status=\'approved\' order by slug');
  return reply(200,{items:rows.map(r=>({slug:r.slug,displayName:r.display_name,city:r.city_slug}))});
 }catch{return reply(503,{error:'unavailable'});}
}
