import hashlib,json,pathlib,subprocess,os,html
from playwright.sync_api import sync_playwright,expect,Error as PlaywrightError
from replay_policy import navigation_error_state,run_directory
ROOT=pathlib.Path(__file__).resolve().parent;DATA=(ROOT/'flta-studio-e0.html').read_bytes();out=run_directory(ROOT,'replay-d1-1');results=[];secure_navigation=[]
def check(n,f):
 try:f();results.append((n,'PASS'));print('PASS',n,flush=True)
 except Exception as e:results.append((n,'FAIL'));print('FAIL',n,str(e)[:300],flush=True)
def eq(a,b):assert a==b,(a,b)
def truth(a):assert a
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 def page(init=None,secure=False,js=True,content=None):
  ctx=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True,java_script_enabled=js);p=ctx.new_page();errors=[];requests=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url))
  if secure:
   p.route('https://vhs.invalid/studio',lambda route:route.fulfill(status=200,content_type='text/html',body='<html></html>'))
   try:p.goto('https://vhs.invalid/studio',timeout=3000);secure_navigation.append('PASS')
   except Exception as e:
    if navigation_error_state(e,PlaywrightError)!='BLOCKED':raise
    secure_navigation.append('BLOCKED')
    print('secure navigation blocked by browser policy; falling back to new about:blank page',flush=True);p.close();p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url))
  if init:p.evaluate('()=>{'+init+'}')
  p.set_content(content if content is not None else DATA.decode());return ctx,p,errors,requests
 def export(p,btn,name):
  with p.expect_download(timeout=5000) as d:p.locator('#'+btn).click()
  d.value.save_as(out/name);return (out/name).read_bytes()
 def status(p,s):expect(p.locator('#status')).to_contain_text(s,timeout=3500)
 def assert_hold(p):p.locator('#manifest').click();status(p,'Unknown hashes held');p.locator('#sidecar').click();status(p,'Unknown hashes held')
 c,p,e,r=page(secure=True);secure=secure_navigation==['PASS'] and p.url=='https://vhs.invalid/studio' and p.evaluate('globalThis.isSecureContext && !!globalThis.crypto?.subtle');print('actual browser WebCrypto available',secure,flush=True)
 check('startup visible only if unavailable',lambda:(expect(p.locator('#workspace')).to_be_visible(),expect(p.locator('#startup')).to_be_hidden()))
 check('mobile no overflow and defaults empty',lambda:(truth(p.evaluate('document.documentElement.scrollWidth <= innerWidth')),eq(p.locator('fieldset input:checked').count(),0),eq(p.locator('textarea,input[type=file]').count(),0)))
 check('sound manual and WAV metadata',lambda:(p.locator('#sound').click(),truth(p.locator('#audio').evaluate('(el)=>el.paused')),truth(b'FICTIONAL / UNVERIFIED' in export(p,'soundExport','sound.wav'))))
 check('art PNG',lambda:truth(export(p,'artExport','art.png').startswith(b'\x89PNG\r\n\x1a\n')))
 check('mock PNG',lambda:truth(export(p,'captureExport','capture.png').startswith(b'\x89PNG\r\n\x1a\n')))
 check('lesson fixed and labeled',lambda:truth(b'FICTIONAL / UNVERIFIED' in export(p,'lessonExport','lesson.txt')))
 if secure:
  def registry():
   m=json.loads(export(p,'manifest','manifest.json'));eq(m['schema_version'],3);eq(m['self_attested'],True);eq(m['signature'],'NONE');eq(m['retrieval_guaranteed'],False);eq(m['export_request_only'],True);eq(len(m['artifacts']),4)
   for a in m['artifacts']:
    b=(out/({'art':'art.png','capture':'capture.png','lesson':'lesson.txt','sound':'sound.wav'}[a['kind']])).read_bytes();eq(a['bytes'],len(b));eq(a['sha256'],hashlib.sha256(b).hexdigest())
  check('register binds actual downloaded bytes',registry)
  def sidecar():
   m=json.loads(export(p,'sidecar','art-sidecar.json'));eq(m['schema'],'flta-studio-artifact');eq(m['signature'],'NONE');eq(len(m['artifacts']),1);eq(m['artifacts'][0]['sha256'],hashlib.sha256((out/'art.png').read_bytes()).hexdigest())
  check('single-artifact sidecar exact hash',sidecar)
 else:
  outcome='BLOCKED' if secure_navigation==['BLOCKED'] else 'FAIL'
  results.append(('actual native secure browser WebCrypto',outcome));print(outcome,'actual native secure browser WebCrypto',flush=True);check('insecure register and sidecar held',lambda:assert_hold(p))
 check('real checkbox invalidates',lambda:(p.locator('input[value=education]').check(),expect(p.locator('#rights')).to_contain_text('1 proposed uses'),assert_hold(p)))
 check('sound regeneration invalidates all binding',lambda:(p.locator('#sound').click(),assert_hold(p)))
 check('programmatic state tamper rejects export',lambda:(p.locator('#lesson').evaluate("el=>el.value='shape'"),p.locator('#manifest').click(),status(p,'Invalid draft inputs')))
 p.locator('#reset').click()
 check('reset clears state',lambda:(eq(p.locator('#lesson').input_value(),'space'),eq(p.locator('fieldset input:checked').count(),0),status(p,'Local draft cleared')))
 def cancel():
  p.locator('#render').click();expect(p.locator('#stop')).to_be_enabled();p.locator('#stop').click();expect(p.locator('#render')).to_be_enabled(timeout=5000);expect(p.locator('#videoExport')).to_be_disabled();status(p,'cancelled')
 check('cancel and retry no stale output',lambda:(cancel(),cancel()))
 def render():
  p.locator('#render').click();expect(p.locator('#videoExport')).to_be_enabled(timeout=15000);b=export(p,'videoExport','video.webm');truth(b.startswith(b'\x1aE\xdf\xa3'));truth(len(b)<4194304)
  j=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_packets','-show_streams','-of','json',str(out/'video.webm')]));s=j['streams'][0];eq((s['width'],s['height']),(360,640));ps=j['packets'];d=float(ps[-1]['pts_time'])-float(ps[0]['pts_time'])+float(ps[-1].get('duration_time') or 0);truth(7.5<=d<=11);subprocess.run(['ffmpeg','-v','error','-i',str(out/'video.webm'),'-f','null','-'],check=True);print('WEBM',s['codec_name'],d,len(b),flush=True)
 check('actual video decodes',render)
 check('purpose change invalidates video',lambda:(p.locator('#purpose').select_option('artist'),expect(p.locator('#videoExport')).to_be_disabled(),assert_hold(p)))
 check('persisted restore clears media and bindings',lambda:(p.locator('#sound').click(),p.evaluate("()=>{dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))}"),expect(p.locator('#soundExport')).to_be_disabled(),status(p,'cleared on browser restore')))
 check('no unexpected network or script errors',lambda:(eq([x for x in r if x.startswith('http') and x!='https://vhs.invalid/studio'],[]),eq(e,[])));c.close()
 c,p,e,r=page(secure=False)
 # Test-only adapter for the actual UI export path. Native secure-context WebCrypto remains blocked.
 p.expose_function('testHashBytes',lambda b:list(hashlib.sha256(bytes(b)).digest()))
 p.evaluate("()=>Object.defineProperty(globalThis.crypto,'subtle',{configurable:true,value:{digest:async(alg,b)=>new Uint8Array(await window.testHashBytes(Array.from(new Uint8Array(b)))).buffer}})")
 def mock_sidecar():
  b=export(p,'artExport','adapter-art.png');m=json.loads(export(p,'sidecar','adapter-sidecar.json'));g=json.loads(export(p,'manifest','adapter-register.json'));eq(m['schema_version'],3);eq(m['signature'],'NONE');eq(m['self_attested'],True);eq(m['export_request_only'],True);eq(m['retrieval_guaranteed'],False);eq(m['artifacts'][0]['sha256'],hashlib.sha256(b).hexdigest());eq(m['artifacts'],g['artifacts']);eq(m['artifacts'][0]['bytes'],len(b))
 check('test digest adapter: real downloaded sidecar and register match bytes',mock_sidecar);c.close()
 c,p,e,r=page(secure=False);check('digest unavailable visible and held',lambda:(export(p,'artExport','nohash.png'),expect(p.locator('#hashState')).to_contain_text('SHA-256 unavailable'),assert_hold(p)));c.close()
 for n,js,content in [('scripts disabled',False,DATA.decode()),('script hash drift',True,DATA.decode().replace("'use strict';","'use strict'; /* drift */")),('missing required element',True,DATA.decode().replace('id="manifest"','id="missingManifest"'))]:
  c,p,e,r=page(js=js,content=content);check(n+' workspace hidden',lambda:(expect(p.locator('#startup')).to_be_visible(),expect(p.locator('#workspace')).to_be_hidden()));c.close()
 for scripts in [True,False]:
  c=browser.new_context();p=c.new_page();p.set_content('<iframe '+('' if scripts else 'sandbox')+' srcdoc="'+html.escape(DATA.decode(),quote=True)+'"></iframe>');check('frame workspace hidden scripts='+str(scripts),lambda:expect(p.frame_locator('iframe').locator('#workspace')).to_be_hidden());c.close()
 for n,init,action,expected in [('PNG null', 'HTMLCanvasElement.prototype.toBlob=cb=>cb(null)','artExport','PNG encoding failed'),('capture unavailable','HTMLCanvasElement.prototype.captureStream=undefined','render','Video rendering unavailable'),('codec unavailable','MediaRecorder.isTypeSupported=()=>false','render','WebM unavailable')]:
  c,p,e,r=page(init=init);check(n,lambda:(p.locator('#'+action).click(),status(p,expected),expect(p.locator('#render')).to_be_enabled()));c.close()
 # Explicit URL accounting and page-exit invalidation; injected faults are test-only.
 c,p,e,r=page(init="window.owned=new Set();window.doubleRevokes=0;const make=URL.createObjectURL.bind(URL),drop=URL.revokeObjectURL.bind(URL);URL.createObjectURL=b=>{const u=make(b);owned.add(u);return u};URL.revokeObjectURL=u=>{if(!owned.delete(u))doubleRevokes++;drop(u)};")
 def url_cleanup():
  p.locator('#sound').click();eq(p.evaluate('owned.size'),1);p.locator('#sound').click();eq(p.evaluate('owned.size'),1);export(p,'soundExport','owned.wav');eq(p.evaluate('owned.size'),2);p.locator('#reset').click();eq(p.evaluate('owned.size'),0);eq(p.evaluate('doubleRevokes'),0);p.locator('#reset').click();eq(p.evaluate('doubleRevokes'),0)
 check('unified playback/download ownership and idempotent reset',url_cleanup);c.close()
 c,p,e,r=page()
 p.evaluate("()=>{Object.defineProperty(crypto,'subtle',{configurable:true,value:{digest:()=>new Promise(resolve=>window.finishHash=()=>resolve(new Uint8Array(32).buffer))}})}")
 def stale_export():
  p.locator('#artExport').click()
  for _ in range(20):
   if p.evaluate("typeof window.finishHash==='function'"):break
   p.wait_for_timeout(50)
  truth(p.evaluate("typeof window.finishHash==='function'"));p.evaluate("()=>{dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));window.finishHash()}");expect(p.locator('#artExport')).to_be_enabled(timeout=5000);status(p,'draft changed');assert_hold(p)
 check('pending digest invalidated by page exit',stale_export);c.close()
 c,p,e,r=page(init="Object.defineProperty(crypto,'subtle',{configurable:true,value:{digest:()=>Promise.reject(Error('fixture'))}})")
 check('digest rejection fails loud and holds register',lambda:(export(p,'artExport','rejecthash.png'),expect(p.locator('#hashState')).to_contain_text('SHA-256 unavailable'),assert_hold(p)));c.close()
 mock="window.stops=0;HTMLCanvasElement.prototype.captureStream=()=>({getTracks:()=>[{stop:()=>window.stops++}]});window.MediaRecorder=class {static isTypeSupported(){return true} constructor(){this.state='inactive'} start(){this.state='recording';%s} stop(){%s}};"
 for n,start,stop,msg,cancelled in [('start failure',"throw Error('mock start failure')",'', 'capture/start failure',False),('recorder error',"setTimeout(()=>this.onerror?.(),50)","this.state='inactive';queueMicrotask(()=>this.onstop?.())",'recorder error',False),('byte budget',"setTimeout(()=>this.ondataavailable?.({data:new Blob([new Uint8Array(4194305)])}),50)","this.state='inactive';queueMicrotask(()=>this.onstop?.())",'byte budget exceeded',False),('stop throws','',"throw Error('stop failure')",'cancelled',True),('missing stop callback','',"this.state='inactive'",'cancelled',True)]:
  c,p,e,r=page(init=mock%(start,stop))
  def fault():
   p.locator('#render').click()
   if cancelled:p.locator('#stop').click()
   expect(p.locator('#status')).to_contain_text(msg,timeout=7000);expect(p.locator('#render')).to_be_enabled();expect(p.locator('#videoExport')).to_be_disabled();eq(p.evaluate('window.stops'),1);eq(e,[])
  check(n+' releases tracks',fault);c.close()
 # Clock jump fixture: skip lesson scene while preserving nonempty fake chunks.
 for n,times,expected in [('complete draw coverage',[0,200,1500,4000,7200,9000],True),('skipped lesson scene',[0,200,1500,7200,9000],False),('skipped disclosure',[0,1500,4000,7200,9000],False)]:
  clock="const stamps="+json.dumps(times)+";let i=0;Object.defineProperty(performance,'now',{configurable:true,value:()=>stamps[Math.min(i++,stamps.length-1)]});"
  setup=mock%('',"this.state='inactive';this.ondataavailable?.({data:new Blob(['fixture not actual video'])});queueMicrotask(()=>this.onstop?.())")
  c,p,e,r=page(init=clock+setup)
  def coverage():
   p.locator('#render').click();expect(p.locator('#render')).to_be_enabled(timeout=4000)
   if expected:expect(p.locator('#videoExport')).to_be_enabled();status(p,'Silent draft rendered locally')
   else:expect(p.locator('#videoExport')).to_be_disabled();status(p,'incomplete scene coverage')
   eq(p.evaluate('window.stops'),1);eq(e,[])
  check(n+' (mock recorder)',coverage);c.close()
 browser.close()
summary={'sha256':hashlib.sha256(DATA).hexdigest(),'results':results,'pass':sum(s=='PASS' for _,s in results),'fail':sum(s=='FAIL' for _,s in results),'blocked':sum(s=='BLOCKED' for _,s in results),'not_tested':['real file navigation','actual HTTP host framing/auth','native bfcache navigation','Safari/iOS','independent reviewer']};print(json.dumps(summary));(out/'browser-results-d1-1.json').write_text(json.dumps(summary,indent=2)+'\n');raise SystemExit(bool(summary['fail']))
