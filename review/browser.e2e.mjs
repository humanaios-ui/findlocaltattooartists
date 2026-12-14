// Browser contract replay, deliberately local. No real Access cookie, provider, or D1.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {openSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {HOST,SCHEMA,handle} from './worker.mjs';
const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',key.publicKey),kid:'browser-fixture'};
const issuer='https://browser-fixture.cloudflareaccess.com',aud='browser-fixture';
const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const prefix=enc({alg:'RS256',kid:jwk.kid})+'.'+enc({iss:issuer,aud:[aud],exp:Math.floor(Date.now()/1000)+900,sub:'synthetic-browser',email:'one@example.invalid'});
const jwt=prefix+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,new TextEncoder().encode(prefix))).toString('base64url');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,tries=200,why=()=>'browser operation timed out'){for(let i=0;i<tries;i++){try{const x=await fn();if(x)return x;}catch{}await sleep(50);}throw Error(await why());}
function executable(){for(const name of ['google-chrome','google-chrome-stable','chromium','chromium-browser']){try{return execFileSync('which',[name],{encoding:'utf8'}).trim();}catch{}}throw Error('A real Chromium browser is required; no silent skip');}
async function replay(mutate){
 const db=new DatabaseSync(':memory:');db.exec(SCHEMA);let calls=0;let observed;
 const env={REVIEW_MODE:'synthetic-only',ACCESS_ISSUER:issuer,ACCESS_AUD:aud,REVIEW_EMAILS:JSON.stringify(['one@example.invalid','two@example.invalid']),QUOTA:{prepare(sql){return {bind(...p){return {async first(){return db.prepare(sql).get(...p)},async run(){return {meta:{changes:Number(db.prepare(sql).run(...p).changes)}}}}}}}},AI:{async run(){calls++;return {response:{source_id:'synthetic-A',stored_request:'CONFIRMED',inbox_delivery:'UNKNOWN'}}}}};
 let origin;const server=createServer(async(req,res)=>{
  try{
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(typeof v==='string')headers.set(k,v);
   // Browser-origin observation is preserved. Translate ONLY the exact loopback
   // origin to the production-shaped host for this isolated synthetic handler.
   // No production or network auth bypass is introduced.
   headers.set('cf-access-jwt-assertion',jwt);
   if(req.method==='POST'){observed={origin:headers.get('origin'),site:headers.get('sec-fetch-site')};if(observed.origin===origin)headers.set('origin','https://'+HOST);}
   const request=new Request('https://'+HOST+req.url,{method:req.method,headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});
   const response=await handle(request,env,async()=>Response.json({keys:[jwk]}));
   const out=Object.fromEntries(response.headers);
   if(mutate&&req.method==='GET')out['referrer-policy']='no-referrer';
   res.writeHead(response.status,out);res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500);res.end('Harness error');}
 });
 const dir=await mkdtemp(join(tmpdir(),'flta-browser-'));let proc,ws;
 try{
  server.listen(0,'127.0.0.1');await once(server,'listening');origin='http://127.0.0.1:'+server.address().port;
  proc=spawn(executable(),['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:['ignore','ignore',openSync(join(dir,'chrome.stderr'),'w')]});
  // Hosted CI failed here twice (first launch >10 s) while the same image passed elsewhere: allow a cold start and keep Chrome's stderr.
  const port=await until(async()=>Number((await readFile(join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0]),1200,async()=>'Chrome wrote no DevToolsActivePort within 60 s; stderr tail: '+await readFile(join(dir,'chrome.stderr'),'utf8').then(t=>t.slice(-600)).catch(()=>'(none)'));
  const target=await until(async()=>(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page'));
  ws=new WebSocket(target.webSocketDebuggerUrl);await once(ws,'open');
  let next=0;const waiting=new Map();
  ws.addEventListener('message',event=>{const m=JSON.parse(event.data);const job=waiting.get(m.id);if(job){waiting.delete(m.id);m.error?job.reject(Error(m.error.message)):job.resolve(m.result);}});
  const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++next;waiting.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
  const evaluate=async expression=>(await cmd('Runtime.evaluate',{expression,returnByValue:true})).result.value;
  await cmd('Page.navigate',{url:origin+'/'});
  await until(()=>evaluate("Boolean(document.querySelector('form[action=\"/api/drip\"] button'))"));
  await evaluate("document.querySelector('input[name=consent]').click();document.querySelector('button[type=submit]').click();true");
  await until(()=>observed);
  await until(()=>evaluate("location.pathname==='/api/drip' && document.readyState==='complete'"));
  const body=await evaluate('document.body.innerText');
  if(mutate){assert.equal(observed.origin,'null');assert.match(body,/Origin or form rejected/);assert.equal(calls,0);}
  else{assert.equal(observed.origin,origin);assert.equal(observed.site,'same-origin');assert.match(body,/SYNTHETIC_RESPONSE_OBSERVED/);assert.match(body,/UNKNOWN/);assert.equal(calls,1);assert.equal(db.prepare('SELECT state FROM attempts WHERE slot=1').get().state,'COMPLETE');}
 }finally{ws?.close();if(proc){proc.kill();await Promise.race([once(proc,'exit').catch(()=>{}),sleep(1000)]);}server.closeAllConnections();await new Promise(r=>server.close(r));db.close();await rm(dir,{recursive:true,force:true}).catch(()=>{});}
}
test('real browser consent POST succeeds with corrected policy', {timeout:90000},()=>replay(false));
test('old no-referrer policy mutation fails with null Origin', {timeout:90000},()=>replay(true));
