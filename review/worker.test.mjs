import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {HOST,SCHEMA,handle,verify} from './worker.mjs';
const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',key.publicKey),kid:'test'};
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const issuer='https://test.cloudflareaccess.com',aud='test-app';
const env0={REVIEW_MODE:'synthetic-only',ACCESS_ISSUER:issuer,ACCESS_AUD:aud,REVIEW_EMAILS:JSON.stringify(['one@example.invalid','two@example.invalid'])};
const claims={iss:issuer,aud:[aud],exp:Math.floor(Date.now()/1000)+600,sub:'fixture',email:'one@example.invalid'};
async function token(p=claims,h={alg:'RS256',kid:'test'}){const s=enc(h)+'.'+enc(p);return s+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,new TextEncoder().encode(s))).toString('base64url');}
const certs=async()=>Response.json({keys:[jwk]});
const t1=await token(),t2=await token({...claims,email:'two@example.invalid',sub:'fixture2'});
function setup(){const db=new DatabaseSync(':memory:');db.exec(SCHEMA);let calls=0;const QUOTA={prepare(sql){return {bind(...p){return {async first(){return db.prepare(sql).get(...p)},async run(){return {meta:{changes:Number(db.prepare(sql).run(...p).changes)}}}}}}}};const env={...env0,QUOTA,AI:{async run(){calls++;return {response:{source_id:'synthetic-A',stored_request:'CONFIRMED',inbox_delivery:'UNKNOWN'}}}}};return {env,db,calls:()=>calls};}
function req(path='/',t=t1,opts={}){return new Request('https://'+HOST+path,{...opts,headers:{'cf-access-jwt-assertion':t,...opts.headers}});}
const post=(t=t1,body='consent=yes',origin='https://'+HOST)=>req('/api/drip',t,{method:'POST',body,headers:{origin,'sec-fetch-site':'same-origin','content-type':'application/x-www-form-urlencoded'}});
test('signed identity and all claim failures',async()=>{assert.equal(await verify(t1,env0,certs),1);assert.equal(await verify(t2,env0,certs),2);for(const p of [{...claims,iss:'https://evil.example'},{...claims,aud:['wrong']},{...claims,exp:0},{...claims,nbf:claims.exp},{...claims,nbf:'0'},{...claims,email:'other@example.invalid'},{...claims,sub:''}])assert.equal(await verify(await token(p),env0,certs),0);assert.equal(await verify(await token(claims,{alg:'none',kid:'test'}),env0,certs),0);assert.equal(await verify(t1.split('.').slice(0,2).join('.')+'.AAAA',env0,certs),0);assert.equal(await verify(t1,env0,async()=>{throw Error('offline')}),0);});
test('deny alternate host, unsigned request, closed route, cross origin and absent consent',async()=>{const s=setup();assert.equal((await handle(new Request('https://alternate.example/'),s.env,certs)).status,404);assert.equal((await handle(req('/',''),s.env,certs)).status,403);assert.equal((await handle(req('/artist/signup'),s.env,certs)).status,404);assert.equal((await handle(post(t1,'consent=yes','https://evil.example'),s.env,certs)).status,403);assert.equal((await handle(post(t1,'consent=no'),s.env,certs)).status,400);assert.equal((await handle(post(t1,'consent=yes&extra=x'),s.env,certs)).status,400);assert.equal((await handle(post(t1,'x'.repeat(129)),s.env,certs)).status,400);assert.equal(s.calls(),0);});
test('complete signed synthetic journey, atomic duplicate stop and second tester isolation',async()=>{const s=setup();const first=await handle(req(),s.env,certs);assert.equal(first.status,200);assert.match(await first.text(),/Run DRIP test/);assert.equal(first.headers.get('cache-control'),'no-store');const rs=await Promise.all([handle(post(),s.env,certs),handle(post(),s.env,certs)]);assert.deepEqual(rs.map(x=>x.status).sort(),[200,409]);assert.equal(s.calls(),1);const receipt=await handle(req(),s.env,certs);assert.match(await receipt.text(),/UNKNOWN/);const other=await handle(req('/api/session',t2),s.env,certs);assert.equal((await other.json()).state,'AVAILABLE');assert.equal((await handle(post(t2),s.env,certs)).status,200);assert.equal(s.calls(),2);assert.equal((await handle(post(t2),s.env,certs)).status,409);assert.equal(s.db.prepare('SELECT count(*) AS n FROM attempts').get().n,2);});
test('provider error consumes quota and cannot retry',async()=>{const s=setup();s.env.AI={run:async()=>{throw Error('secret error')}};const r=await handle(post(),s.env,certs);assert.equal(r.status,200);assert.match(await r.text(),/PROVIDER_ERROR/);assert.equal((await handle(post(),s.env,certs)).status,409);});

test('page permits same-origin referrers but null Origin is still rejected',async()=>{
  const s=setup();const page=await handle(req(),s.env,certs);
  assert.equal(page.headers.get('referrer-policy'),'same-origin');
  assert.equal((await handle(post(t1,'consent=yes','null'),s.env,certs)).status,403);
  assert.equal(s.calls(),0);
});
for(const late of ['resolve','reject'])test('timeout persists HOLD, blocks retry and ignores late provider '+late,async()=>{
  const s=setup();let calls=0,expire,finish,fail,started;
  const providerStarted=new Promise(r=>{started=r;});
  const provider=new Promise((r,j)=>{finish=r;fail=j;});
  s.env.AI={run(){calls++;started();return provider;}};
  let cleared=0;
  const timers={set(fn,ms){assert.equal(ms,15000);expire=fn;return 7;},clear(id){assert.equal(id,7);cleared++;}};
  const pending=handle(post(),s.env,certs,timers);await providerStarted;
  assert.equal(typeof expire,'function');assert.equal(s.db.prepare('SELECT state FROM attempts WHERE slot=1').get().state,'RESERVED');
  assert.equal((await handle(post(),s.env,certs,timers)).status,409);
  expire();
  const result=await pending;assert.equal(result.status,200);assert.match(await result.text(),/PROVIDER_TIMEOUT/);
  const before=s.db.prepare('SELECT state,receipt FROM attempts WHERE slot=1').get();
  assert.equal(before.state,'HOLD');const receipt=JSON.parse(before.receipt);
  assert.equal(receipt.reason,'PROVIDER_TIMEOUT');assert.equal(receipt.authority_effect,'NONE');assert.equal(receipt.accepted,false);assert.equal(receipt.dispatch,false);
  assert.equal((await handle(post(),s.env,certs,timers)).status,409);
  if(late==='resolve')finish({response:{source_id:'synthetic-A',stored_request:'CONFIRMED',inbox_delivery:'UNKNOWN'}});else fail(Error('late provider failure'));
  await new Promise(r=>setImmediate(r));
  assert.deepEqual(s.db.prepare('SELECT state,receipt FROM attempts WHERE slot=1').get(),before);
  assert.equal((await handle(post(),s.env,certs,timers)).status,409);
  assert.equal(calls,1);assert.equal(cleared,1);
});

test('issuer with trailing slash fails closed',async()=>{assert.equal(await verify(t1,{...env0,ACCESS_ISSUER:issuer+'/'},certs),0);assert.equal(await verify(t1,env0,certs),1);});

test('diagnostic codes distinguish failures without leaking token or identity',async()=>{
  const cases=[
    [t1,{...env0,ACCESS_ISSUER:issuer+'/'},certs,'CONFIG'],
    [t1,{...env0,REVIEW_EMAILS:'not json'},certs,'ALLOWLIST_FORMAT'],
    ['',env0,certs,'ASSERTION_MISSING'],
    ['bad',env0,certs,'ASSERTION_FORMAT'],
    [await token({...claims,iss:'https://other.example'}),env0,certs,'ISSUER'],
    [await token({...claims,aud:['other']}),env0,certs,'AUDIENCE'],
    [await token({...claims,exp:0}),env0,certs,'LIFETIME'],
    [await token({...claims,email:null}),env0,certs,'IDENTITY'],
    [await token({...claims,email:'unapproved@example.invalid'}),env0,certs,'ALLOWLIST_MISMATCH'],
    [t1,env0,async()=>{throw Error('private fixture marker')},'JWKS_FETCH'],
    [t1,env0,async()=>Response.json({keys:[]}), 'JWKS_KEY'],
    [t1,env0,async()=>Response.json({keys:[{kid:'test',kty:'RSA',e:'AQAB'}]}),'KEY_IMPORT'],
    [t1.split('.').slice(0,2).join('.')+'.AAAA',env0,certs,'SIGNATURE']
  ];
  for(const [jwt,env,fetcher,expected] of cases){const seen=[];assert.equal(await verify(jwt,env,fetcher,Math.floor(Date.now()/1000),code=>seen.push(code)),0);assert.deepEqual(seen,[expected]);}
  const seen=[];assert.equal(await verify(t1,env0,certs,Math.floor(Date.now()/1000),code=>seen.push(code)),1);assert.deepEqual(seen,[]);
  assert.equal(await verify('',env0,certs,Math.floor(Date.now()/1000),()=>{throw Error('diagnostic unavailable')}),0);
});

test('IBI read-only path authenticates both approved tester slots, isolates AI and quota, denies writes and alternate hosts',async()=>{
  const env={...env0}; // deliberately no QUOTA or AI bindings
  for(const t of [t1,t2]){
    const r=await handle(req('/ibi',t),env,certs);assert.equal(r.status,200);
    assert.equal(r.headers.get('cache-control'),'no-store');assert.match(r.headers.get('content-security-policy'),/default-src 'none'/);
    const html=await r.text();assert.match(html,/IBI workflow map/);assert.match(html,/Phoenix · seven/);assert.match(html,/Fort Walton Beach · seven/);
    assert.equal((html.match(/<details id=/g)||[]).length,14);assert.match(html,/UNKNOWN/);
    assert.doesNotMatch(html,/<form|<script|<iframe/i);
  }
  assert.equal((await handle(req('/ibi',''),env,certs)).status,403);
  assert.equal((await handle(req('/ibi',await token({...claims,email:'unapproved@example.invalid'})),env,certs)).status,403);
  assert.equal((await handle(req('/ibi',t1,{method:'POST',body:'x'}),env,certs)).status,405);
  assert.equal((await handle(new Request('https://alternate.example/ibi'),env,certs)).status,404);
  assert.equal((await handle(req('/ibi?test=1'),env,certs)).status,404);
  const s=setup();assert.match(await (await handle(req(),s.env,certs)).text(),/href="\/ibi"/);assert.equal(s.calls(),0);
});

test('field desk links fourteen protected full IBI reports and denies access/writes',async()=>{
 const env={...env0};const r=await handle(req('/ibi/field'),env,certs);assert.equal(r.status,200);
 const html=await r.text();const ids=[...html.matchAll(/href="\/ibi\/report\/([A-Z]{2})"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,14);
 for(const id of ids){for(const t of [t1,t2]){
  const res=await handle(req('/ibi/report/'+id,t),env,certs);assert.equal(res.status,200);
  const body=await res.text();for(const term of ['12-dimension IBI','Intelligence acquisition demonstration','Matched resource candidates','Customer and artist protection','WWNL','UNKNOWN','Back to field desk'])assert.ok(body.includes(term),term);
  assert.doesNotMatch(body,/<form|<script|<iframe/i);
 } assert.equal((await handle(req('/ibi/report/'+id,''),env,certs)).status,403);}
 assert.equal((await handle(req('/ibi/report/XX'),env,certs)).status,404);
 assert.equal((await handle(req('/ibi/report/HH',t1,{method:'POST',body:'x'}),env,certs)).status,405);
 assert.equal((await handle(req('/ibi/field',''),env,certs)).status,403);
 assert.equal((await handle(req('/ibi/field?x=1'),env,certs)).status,404);
 const s=setup();assert.match(await (await handle(req(),s.env,certs)).text(),/href="\/ibi\/field"/);assert.equal(s.calls(),0);
});

test('capability map stays inside two-tester read-only gate, independent of quota',async()=>{
 const env={...env0};for(const t of [t1,t2]){const res=await handle(req('/ibi/gaps',t),env,certs);assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');assert.match(await res.text(),/FLTA-IBI-RESOURCE-E1/);}
 assert.equal((await handle(req('/ibi/gaps',''),env,certs)).status,403);
 assert.equal((await handle(req('/ibi/gaps',t1,{method:'POST',body:'x'}),env,certs)).status,405);
 assert.equal((await handle(req('/ibi/gaps?x=1'),env,certs)).status,404);
 assert.equal((await handle(new Request('https://alternate.example/ibi/gaps'),env,certs)).status,404);
 const desk=await handle(req('/ibi/field'),env,certs);assert.match(await desk.text(),/href="\/ibi\/gaps"/);
});
