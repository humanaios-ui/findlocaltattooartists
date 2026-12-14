import {test,expect,vi} from 'vitest';
import {localMarketplace} from './local-runtime';
import {allowedRoute,marketplaceRequestMode,bindMarketplace} from './request-boundary';
import {marketplaceFor} from '../../src/lib/marketplace-request';
import {POST} from '../../src/pages/api/bookings';
import {GET} from '../../src/pages/api/staging/images/[id]';
import {readFileSync} from 'node:fs';
import pg from 'pg';
const origin='https://beta.findlocaltattooartists.com';
const image='00000000-0000-4000-8000-000000000101';
test('actual marketplace request binding and API handlers, local restricted logins',async()=>{
 const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',key.publicKey),kid:'fixture'};
 const issuer='https://test.cloudflareaccess.com',aud='synthetic-beta';
 const env={S1_MODE:'synthetic-only',REVIEW_MODE:'synthetic-only',ACCESS_ISSUER:issuer,ACCESS_AUD:aud,REVIEW_EMAILS:'["one@example.invalid","two@example.invalid"]'};
 const enc=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const claims={iss:issuer,aud:[aud],exp:Math.floor(Date.now()/1000)+600,sub:'fixture',email:'one@example.invalid'};
 async function sign(p=claims){const s=enc({alg:'RS256',kid:'fixture'})+'.'+enc(p);return s+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,new TextEncoder().encode(s))).toString('base64url')}
 const token=await sign();
 const req=(path:string,t=token,method='GET',body?:URLSearchParams)=>new Request(origin+path,{method,body,headers:{'cf-access-jwt-assertion':t,origin,'sec-fetch-site':'same-origin'}});
 const certs=vi.fn(async()=>Response.json({keys:[jwk]}));
 vi.stubGlobal('fetch',certs);
 vi.stubEnv('FLTA_S1_LOCAL','1');vi.stubEnv('FLTA_S1_ACCESS_ISSUER',issuer);vi.stubEnv('FLTA_S1_ACCESS_AUD',aud);vi.stubEnv('FLTA_S1_EMAILS',env.REVIEW_EMAILS);
 let n=0;async function check(name:string,f:()=>Promise<void>|void){await f();console.log('PASS',name);n++}
 try{
  await check('beta host requires explicit staging even with missing flag',()=>{expect(marketplaceRequestMode(req('/search'),undefined,undefined)).toBe('closed');expect(marketplaceRequestMode(new Request('https://public.invalid/search'),undefined,undefined)).toBe('standard')});
  await check('unqualified paths and cross-origin post denied',()=>{for(const path of ['/admin','/api/reports','/artist/signup','/bookings/token'])expect(allowedRoute(req(path))).toBe(false);expect(allowedRoute(new Request(origin+'/api/bookings',{method:'POST',headers:{origin:'https://other.invalid'}}))).toBe(false)});
  await check('missing or invalid assertion cannot bind',async()=>{const never=async()=>{throw Error('unexpected SQL')};expect(await bindMarketplace(req('/search',''),env,never,never,certs)).toBeNull();expect(await bindMarketplace(req('/search',await sign({...claims,exp:0})),env,never,never,certs)).toBeNull()});
  await check('local transport rejects remote or missing socket',async()=>{const good=process.env.FLTA_S1_SOCKET;vi.stubEnv('FLTA_S1_SOCKET','remote.invalid');expect(await localMarketplace(req('/search'))).toBeNull();vi.stubEnv('FLTA_S1_SOCKET',good)});
  const localsFor=async(r:Request)=>{const m=await localMarketplace(r);expect(m).not.toBeNull();return {demo:false,user:null,protectedMarketplace:m!}};
  await check('search and city repository selection',async()=>{const r=await marketplaceFor(await localsFor(req('/search?city=phoenix')));const result=await r.search({city:'phoenix'});expect(result.kind).toBe('results');if(result.kind==='results')expect(result.results.map(x=>x.slug)).toEqual(['fixture-1']);expect((await r.cityListings('phoenix')).map(x=>x.slug)).toEqual(['fixture-1'])});
  await check('profile safe fields and hidden listing denied',async()=>{const r=await marketplaceFor(await localsFor(req('/artists/fixture-1')));expect((await r.publicProfile('fixture-1'))?.listing.phone).toBeNull();expect(await r.publicProfile('fixture-2')).toBeNull()});
  await check('actual image route returns protected bytes',async()=>{const request=req('/api/staging/images/'+image);const r=await GET({locals:await localsFor(request),params:{id:image}} as never);expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toBe('private, no-store');expect((await r.arrayBuffer()).byteLength).toBeGreaterThan(0)});
  await check('image route without bound request closed',async()=>{expect((await GET({locals:{},params:{id:image}} as never)).status).toBe(404)});
  const body=new URLSearchParams({listing_slug:'fixture-1',guest_name:'Synthetic Guest',guest_email:'guest@example.invalid',guest_phone:'5550100000',preferred_city:'phoenix',notes:'Synthetic booking',preferred_dates:'Tomorrow',age:'on'});
  await check('actual booking handler stores only synthetic booking, no mail',async()=>{const request=req('/api/bookings',token,'POST',body);const r=await POST({request,locals:await localsFor(request),cookies:{}} as never);expect(r.status).toBe(201);expect(await r.text()).toMatch(/No notification sent/);const db=new pg.Client({connectionString:process.env.FLTA_S1_E3_ADMIN_URL});await db.connect();try{expect((await db.query("select count(*)::int n from public.booking_requests where guest_email='guest@example.invalid'")).rows[0].n).toBe(1)}finally{await db.end()}});
  await check('normal route source wiring and frozen S2/S3 method present',()=>{for(const f of ['src/pages/search.astro','src/components/CityIndex.astro','src/pages/artists/[slug].astro'])expect(readFileSync(f,'utf8')).toContain('marketplaceFor(Astro.locals');expect(readFileSync('src/middleware.ts','utf8')).toContain('response.headers.set("referrer-policy", "no-referrer")');expect(readFileSync('src/lib/supabase-repository.ts','utf8')).toContain('if (revoked.data !== true)')});
  console.log('S1-E3 CONTROLS',n);
 }finally{vi.unstubAllGlobals();vi.unstubAllEnvs()}
},30000);
