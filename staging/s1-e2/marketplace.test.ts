import {test,expect} from 'vitest';
import pg from 'pg';
import {createProtectedMarketplace} from './marketplace';
import {createSupabaseRepository} from '../../src/lib/supabase-repository';
import type {BookingInput} from '../../src/lib/types';
const uid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const origin='https://beta.findlocaltattooartists.com';
test.skipIf(!process.env.FLTA_S1_E2_DATABASE_URL)('S1-E2 existing repository pathways and protected image delivery on local PG',async()=>{
 const url=process.env.FLTA_S1_E2_DATABASE_URL!;
 const client=new pg.Client({connectionString:url});await client.connect();
 const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',key.publicKey),kid:'fixture'};
 const env={S1_MODE:'synthetic-only',REVIEW_MODE:'synthetic-only',ACCESS_ISSUER:'https://test.cloudflareaccess.com',ACCESS_AUD:'synthetic-beta',REVIEW_EMAILS:'["one@example.invalid","two@example.invalid"]'};
 const claims={iss:env.ACCESS_ISSUER,aud:[env.ACCESS_AUD],exp:Math.floor(Date.now()/1000)+600,sub:'fixture',email:'one@example.invalid'};
 const enc=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString('base64url');
 async function sign(p=claims){const s=enc({alg:'RS256',kid:'fixture'})+'.'+enc(p);return s+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,new TextEncoder().encode(s))).toString('base64url')}
 const token=await sign(),expired=await sign({...claims,exp:0});
 const certs=async()=>Response.json({keys:[jwk]});
 let sqlCalls=0, mediaCalls=0, providerCalls=0;
 const sql=async(role:'flta_beta_catalogue'|'flta_beta_booking',statement:string,params:unknown[]=[])=>{sqlCalls++;await client.query('begin');try{await client.query('set local role '+role);const result=await client.query(statement,params);await client.query('commit');return result.rows}catch(e){await client.query('rollback');throw e}};
 const fixture=Buffer.from('UklGRiIAAABXRUJQVlA4TAYAAAAvAAAAAAfQ//73v/+BiOh/AAA=','base64');
 const media=async(id:string)=>{mediaCalls++;return id===uid(101)?fixture:null};
 const request=(path:string,t=token,method='GET',o=origin)=>new Request(origin+path,{method,headers:{'cf-access-jwt-assertion':t,origin:o}});
 const protectedRepo=(r:Request)=>createProtectedMarketplace(r,env,sql,media,certs);
 const repo=(r:Request)=>createSupabaseRepository({url:'https://fixture.invalid',anonKey:'fixture',serviceRoleKey:'fixture'},null,{createClient:(()=>new Proxy({}, {get(){providerCalls++;throw Error('provider access forbidden')}})) as never,protectedMarketplace:protectedRepo(r)});
 const booking:BookingInput={listingSlug:'fixture-1',guestName:'Synthetic Guest',guestEmail:'guest@example.invalid',guestPhone:'5550100000',preferredCity:'phoenix',notes:'Synthetic request',preferredDates:'Tomorrow',age:true};
 let count=0;
 async function check(name:string,fn:()=>Promise<void>){await fn();count++;console.log('PASS',name)}
 try{
 await check('search uses existing repository method and filter',async()=>{const result=await repo(request('/search?city=phoenix')).search({city:'phoenix'});expect(result.kind).toBe('results');if(result.kind==='results'){expect(result.results.map(x=>x.slug)).toEqual(['fixture-1']);expect(result.results[0].photoUrl).toBe('/api/staging/images/'+uid(101))}});
 await check('city listing uses existing repository method',async()=>expect((await repo(request('/phoenix')).cityListings('phoenix')).map(x=>x.slug)).toEqual(['fixture-1']));
 await check('profile approved only, no phone or storage path',async()=>{const r=await repo(request('/artists/fixture-1')).publicProfile('fixture-1');expect(r?.listing.phone).toBeNull();expect(r?.images.map(x=>x.id)).toEqual([uid(101)]);expect(JSON.stringify(r)).not.toContain('private-marker')});
 await check('hidden profile excluded',async()=>expect(await repo(request('/artists/fixture-2')).publicProfile('fixture-2')).toBeNull());
 await check('unsigned search denied before SQL',async()=>{const n=sqlCalls;await expect(repo(request('/search','')).search({city:'phoenix'})).rejects.toThrow('forbidden');expect(sqlCalls).toBe(n)});
 await check('expired profile denied',async()=>await expect(repo(request('/artists/fixture-1',expired)).publicProfile('fixture-1')).rejects.toThrow('forbidden'));
 await check('approved image bytes, private no-store, no redirect',async()=>{const r=await protectedRepo(request('/api/staging/images/'+uid(101))).image(uid(101));expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toBe('private, no-store');expect(r.headers.get('location')).toBeNull();expect(Buffer.from(await r.arrayBuffer())).toEqual(fixture)});
 await check('unauthorized image never reads media',async()=>{const n=mediaCalls;expect((await protectedRepo(request('/api/staging/images/'+uid(101),'')).image(uid(101))).status).toBe(403);expect(mediaCalls).toBe(n)});
 await check('pending and hidden-parent images excluded',async()=>{const n=mediaCalls;for(const i of [102,103])expect((await protectedRepo(request('/api/staging/images/'+uid(i))).image(uid(i))).status).toBe(404);expect(mediaCalls).toBe(n)});
 await check('mismatched image path denied',async()=>expect((await protectedRepo(request('/api/staging/images/'+uid(102))).image(uid(101))).status).toBe(404));
 await check('approved booking stored with restricted role',async()=>{const r=await repo(request('/api/bookings',token,'POST')).createBooking(booking);expect(r.booking.status).toBe('requested');const saved=await client.query('select count(*)::int n from public.booking_requests where id=$1',[r.booking.id]);expect(saved.rows[0].n).toBe(1)});
 await check('unsigned booking denied',async()=>await expect(repo(request('/api/bookings','','POST')).createBooking(booking)).rejects.toThrow('forbidden'));
 await check('cross-origin booking denied',async()=>await expect(repo(request('/api/bookings',token,'POST','https://other.invalid')).createBooking(booking)).rejects.toThrow('origin'));
 await check('hidden listing booking denied',async()=>await expect(repo(request('/api/bookings',token,'POST')).createBooking({...booking,listingSlug:'fixture-2'})).rejects.toThrow('booking'));
 await check('non-fixture email denied',async()=>await expect(repo(request('/api/bookings',token,'POST')).createBooking({...booking,guestEmail:'real@example.com'})).rejects.toThrow('booking'));
 await check('booking role cannot read private bookings',async()=>await expect(sql('flta_beta_booking','select * from public.booking_requests')).rejects.toThrow(/permission denied/));
 await check('catalogue role cannot write bookings',async()=>await expect(sql('flta_beta_catalogue','insert into public.booking_requests default values')).rejects.toThrow(/permission denied/));
 await check('revoke removes search, profile, media and booking access',async()=>{await client.query('begin');await client.query('set local role service_role');const r=await client.query('select public.revoke_artist_access($1) r',[uid(1)]);expect(r.rows[0].r).toBe(true);await client.query('commit');expect(await repo(request('/artists/fixture-1')).publicProfile('fixture-1')).toBeNull();expect((await protectedRepo(request('/api/staging/images/'+uid(101))).image(uid(101))).status).toBe(404);await expect(repo(request('/api/bookings',token,'POST')).createBooking(booking)).rejects.toThrow('booking')});
 await check('no provider calls or notification',async()=>expect(providerCalls).toBe(0));
 console.log('S1-E2 CONTROLS',count);
 }finally{await client.end()}
},30000);
