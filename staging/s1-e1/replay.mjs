import {handleCatalogue} from './catalogue.mjs';
import pg from 'pg';
import assert from 'node:assert/strict';
const c=new pg.Client({connectionString:process.env.DATABASE_URL}); await c.connect();
const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',key.publicKey),kid:'fixture'};
const env={S1_MODE:'synthetic-only',REVIEW_MODE:'synthetic-only',ACCESS_ISSUER:'https://test.cloudflareaccess.com',ACCESS_AUD:'synthetic-beta',REVIEW_EMAILS:'["one@example.invalid","two@example.invalid"]'};
const claims={iss:env.ACCESS_ISSUER,aud:[env.ACCESS_AUD],exp:Math.floor(Date.now()/1000)+600,sub:'fixture',email:'one@example.invalid'};
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
async function sign(p=claims){const s=enc({alg:'RS256',kid:'fixture'})+'.'+enc(p);return s+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,new TextEncoder().encode(s))).toString('base64url')}
const certs=async()=>Response.json({keys:[jwk]});
const req=(t,origin='https://beta.findlocaltattooartists.com')=>new Request(origin+'/api/staging/catalogue',{headers:{'cf-access-jwt-assertion':t}});
const results=[];let calls=0;
async function asRole(role,sql,uid){
 await c.query('begin');
 try{await c.query('set local role '+role);if(uid)await c.query("select set_config('request.jwt.claim.sub',$1,true)",[uid]);return (await c.query(sql)).rows}
 finally{await c.query('rollback')}
}
const query=async sql=>{calls++;return asRole('flta_beta_catalogue',sql)};
async function test(name,fn){try{await fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)});}console.log(JSON.stringify(results.at(-1)))}
const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
try{
 const token=await sign();
 await test('approved signed guest sees only permitted fields',async()=>{const r=await handleCatalogue(req(token),env,query,certs);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.deepEqual(await r.json(),{items:[{slug:'fixture-1',displayName:'Synthetic',city:'phoenix'}]})});
 await test('missing assertion denied before data access',async()=>{const before=calls;assert.equal((await handleCatalogue(req(''),env,query,certs)).status,403);assert.equal(calls,before)});
 await test('expired assertion denied',async()=>{assert.equal((await handleCatalogue(req(await sign({...claims,exp:0})),env,query,certs)).status,403)});
 await test('unapproved tester denied',async()=>{assert.equal((await handleCatalogue(req(await sign({...claims,email:'third@example.invalid'})),env,query,certs)).status,403)});
 await test('wrong audience denied',async()=>{assert.equal((await handleCatalogue(req(await sign({...claims,aud:['other']})),env,query,certs)).status,403)});
 await test('wrong host denied',async()=>{assert.equal((await handleCatalogue(req(token,'https://other.invalid'),env,query,certs)).status,404)});
 await test('wrong environment denied',async()=>{assert.equal((await handleCatalogue(req(token),{...env,S1_MODE:'production'},query,certs)).status,404)});
 await test('anon catalogue denied by database',async()=>{await assert.rejects(asRole('anon','select slug from public.listings'),/permission denied/)});
 await test('anon child tables denied',async()=>{for(const t of ['listing_styles','portfolio_images'])await assert.rejects(asRole('anon','select id from public.'+t).catch(e=>{if(e.code==='42703')return asRole('anon','select * from public.'+t);throw e}),/permission denied/)});
 await test('catalogue role cannot read private fields',async()=>{await assert.rejects(asRole('flta_beta_catalogue','select phone from public.listings'),/permission denied/)});
 await test('catalogue role cannot read bookings',async()=>{await assert.rejects(asRole('flta_beta_catalogue','select * from public.booking_requests'),/permission denied/)});
 await test('catalogue role cannot update listings',async()=>{await assert.rejects(asRole('flta_beta_catalogue',"update public.listings set display_name='changed'"),/permission denied/)});
 await test('artist A owns own listing',async()=>{assert.equal((await asRole('authenticated',"select slug from public.listings where slug='fixture-1'",uid(1))).length,1)});
 await test('artist B cannot read A even when published',async()=>{assert.equal((await asRole('authenticated',"select slug from public.listings where slug='fixture-1'",uid(2))).length,0)});
 await test('S3 administrator protected',async()=>{assert.equal((await asRole('service_role',"select public.revoke_artist_access('"+uid(3)+"') as r"))[0].r,false)});
 await test('S3 dual-role protected',async()=>{assert.equal((await asRole('service_role',"select public.revoke_artist_access('"+uid(4)+"') as r"))[0].r,false)});
 await test('S3 committed revoke removes catalogue and owner read',async()=>{await c.query('begin');await c.query('set local role service_role');const r=await c.query('select public.revoke_artist_access($1) as r',[uid(1)]);assert.equal(r.rows[0].r,true);await c.query('commit');assert.equal((await asRole('authenticated',"select slug from public.listings where slug='fixture-1'",uid(1))).length,0);assert.deepEqual(await (await handleCatalogue(req(token),env,query,certs)).json(),{items:[]})});
 await test('S3 other artist retains own access',async()=>{assert.equal((await asRole('authenticated',"select slug from public.listings where slug='fixture-2'",uid(2))).length,1)});
}finally{await c.end()}
console.log('RESULTS',results.filter(r=>r.pass).length,results.length);if(results.some(r=>!r.pass))process.exitCode=1;
