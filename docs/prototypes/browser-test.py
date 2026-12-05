import hashlib,json,pathlib,threading,subprocess,os
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect,Error as PlaywrightError
from replay_policy import navigation_check, run_directory
ROOT=pathlib.Path(__file__).resolve().parent;HTML=pathlib.Path(os.environ.get('VHS_D1_HTML', ROOT/'flta-studio-e0.html')).resolve();DATA=HTML.read_bytes()
if hashlib.sha256(DATA).hexdigest()!='d583d347629d7d844c6d008df9373df77e24390438bf2690ca457ca63f0a7693':
 raise SystemExit('Historical D1 replay requires exact frozen HTML; set VHS_D1_HTML. Use browser-test-d1-1.py for current source.')
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path in ['/studio','/unprotected']:
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8')
   if self.path=='/studio':self.send_header('Content-Security-Policy',"frame-ancestors 'none'");self.send_header('X-Frame-Options','DENY')
   self.end_headers();self.wfile.write(DATA)
  elif self.path in ['/frame','/guard']:
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(b'<iframe src="/studio"></iframe>' if self.path=='/frame' else b'<iframe src="/unprotected"></iframe>')
  else:self.send_error(404)
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}'
results=[];out=run_directory(ROOT,'replay-output')
def check(name,fn):
 try:fn();results.append((name,'PASS'));print('PASS',name,flush=True)
 except Exception as e:results.append((name,'FAIL'));print('FAIL',name,repr(e),flush=True)
def eq(a,b):assert a==b,(a,b)
def truth(a):assert a
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 def page(init=None):
  ctx=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True);p=ctx.new_page();errors=[];requests=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url))
  if init:p.evaluate("()=>{ "+init+" }")
  p.set_content(DATA.decode());return ctx,p,errors,requests
 def export(p,btn,name):
  with p.expect_download(timeout=7000) as d:p.locator('#'+btn).click()
  d.value.save_as(out/name);return (out/name).read_bytes()
 ctx,p,errors,requests=page()
 check('direct-content exact source / heading',lambda:expect(p.get_by_role('heading',name='Virtual-Home-Studio')).to_be_visible())
 check('mobile no overflow',lambda:truth(p.evaluate('document.documentElement.scrollWidth <= innerWidth')))
 check('no free-text or file inputs; defaults empty',lambda:(eq(p.locator('textarea,input[type=file]').count(),0),eq(p.locator('fieldset input:checked').count(),0)))
 check('art PNG',lambda:truth(export(p,'artExport','art.png').startswith(b'\x89PNG\r\n\x1a\n')))
 check('mock PNG',lambda:truth(export(p,'captureExport','capture.png').startswith(b'\x89PNG\r\n\x1a\n')))
 check('fictional lesson labels',lambda:truth(b'FICTIONAL / UNVERIFIED' in export(p,'lessonExport','lesson.txt')))
 check('sound not autoplay + WAV',lambda:(p.locator('#sound').click(),truth(p.locator('#audio').evaluate('(el)=>el.paused')),truth(export(p,'soundExport','sound.wav').startswith(b'RIFF'))))
 def manifest_check():
  m=json.loads(export(p,'manifest','manifest.json'));eq(m['schema_version'],2);eq(m['non_authoritative'],True);eq(m['publication'],'HOLD');eq(m['license_granted'],False)
  for a in m['artifacts']:
   b=(out/({'art':'art.png','capture':'capture.png','lesson':'lesson.txt','sound':'sound.wav'}[a['kind']])).read_bytes();eq(a['bytes'],len(b));eq(a['sha256'],hashlib.sha256(b).hexdigest() if p.evaluate('!!crypto.subtle') else None);eq(a['digest_status'],'MATCHABLE' if p.evaluate('!!crypto.subtle') else 'UNKNOWN')
  eq(len(m['artifacts']),4)
 check('manifest byte sizes and digest capability match downloaded bytes',manifest_check)
 check('real checkbox change invalidates binding',lambda:(p.locator('input[value=education]').check(),expect(p.locator('#rights')).to_contain_text('1 proposed uses'),eq(json.loads(export(p,'manifest','changed.json'))['artifacts'],[])))
 check('lesson selection exports fixed text',lambda:(p.locator('#lesson').select_option('line'),truth(b'Draw a short line.' in export(p,'lessonExport','line.txt'))))
 check('programmatic changed choice rejected',lambda:(p.locator('#lesson').evaluate("el=>el.value='shape'"),p.locator('#manifest').click(),expect(p.locator('#status')).to_contain_text('Invalid draft inputs')))
 p.locator('#reset').click()
 check('reset restores defaults and no grants',lambda:(eq(p.locator('#lesson').input_value(),'space'),eq(p.locator('fieldset input:checked').count(),0),expect(p.locator('#status')).to_contain_text('Local draft cleared')))
 def cancel():
  p.locator('#render').click();expect(p.locator('#stop')).to_be_enabled();p.locator('#stop').click();expect(p.locator('#render')).to_be_enabled(timeout=5000);expect(p.locator('#videoExport')).to_be_disabled();expect(p.locator('#status')).to_contain_text('cancelled')
 check('cancel then rapid retry no stale output',lambda:(cancel(),cancel()))
 def real_render():
  p.locator('#render').click();expect(p.locator('#videoExport')).to_be_enabled(timeout=15000);b=export(p,'videoExport','video.webm');truth(b.startswith(b'\x1aE\xdf\xa3'));truth(len(b)<4*1024*1024)
  j=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(out/'video.webm')]));s=j['streams'][0];eq((s['width'],s['height']),(360,640));packets=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_packets','-of','json',str(out/'video.webm')]))['packets'];d=float(packets[-1]['pts_time'])-float(packets[0]['pts_time'])+float(packets[-1].get('duration_time') or 0);truth(7.5<=d<=11);subprocess.run(['ffmpeg','-v','error','-i',str(out/'video.webm'),'-f','null','-'],check=True);print('WEBM',s['codec_name'],d,len(b),flush=True)
  m=json.loads(export(p,'manifest','video-manifest.json'));a=next(x for x in m['artifacts'] if x['kind']=='video');eq(a['sha256'],hashlib.sha256(b).hexdigest() if p.evaluate('!!crypto.subtle') else None);eq(a['digest_status'],'MATCHABLE' if p.evaluate('!!crypto.subtle') else 'UNKNOWN')
 check('actual render decode and byte length/digest capability',real_render)
 check('purpose change invalidates retained video',lambda:(p.locator('#purpose').select_option('artist'),expect(p.locator('#videoExport')).to_be_disabled(),eq(json.loads(export(p,'manifest','purpose.json'))['artifacts'],[])))
 check('no unintended network / script errors',lambda:(eq([r for r in requests if r.startswith('http')],[]),eq(errors,[])))
 p.screenshot(path=str(out/'vhs-d1-preview.png'),full_page=True);ctx.close()
 def fault(name,script,action,expected):
  c,q,e,r=page(script)
  def run():
   q.locator('#'+action).click();expect(q.locator('#status')).to_contain_text(expected,timeout=7000);expect(q.locator('#render')).to_be_enabled();expect(q.locator('#videoExport')).to_be_disabled();eq(e,[])
  check(name,run);c.close()
 fault('PNG null encoder explicit error','HTMLCanvasElement.prototype.toBlob=function(cb){cb(null)}','artExport','PNG encoding failed')
 fault('unsupported captureStream fallback','HTMLCanvasElement.prototype.captureStream=undefined','render','Video rendering unavailable')
 fault('unsupported codec fallback','MediaRecorder.isTypeSupported=()=>false','render','WebM unavailable')
 mock="window.stops=0;HTMLCanvasElement.prototype.captureStream=()=>({getTracks:()=>[{stop:()=>window.stops++}]});window.MediaRecorder=class {static isTypeSupported(){return true} constructor(){this.state='inactive'} start(){this.state='recording';%s} stop(){%s}};"
 def mocked(name,start,stop,expected,cancel=False):
  c,q,e,r=page(mock%(start,stop))
  def run():
   q.locator('#render').click()
   if cancel:q.locator('#stop').click()
   expect(q.locator('#status')).to_contain_text(expected,timeout=7000);expect(q.locator('#render')).to_be_enabled();expect(q.locator('#videoExport')).to_be_disabled();eq(q.evaluate('window.stops'),1);eq(e,[])
  check(name,run);c.close()
 mocked('start failure stops tracks',"throw Error('mock start failure')",'', 'capture/start failure')
 mocked('recorder error stops tracks and rejects output',"setTimeout(()=>this.onerror?.(),50)","this.state='inactive';queueMicrotask(()=>this.onstop?.())",'recorder error')
 mocked('byte budget overrun',"setTimeout(()=>this.ondataavailable?.({data:new Blob([new Uint8Array(4194305)])}),50)","this.state='inactive';queueMicrotask(()=>this.onstop?.())",'byte budget exceeded')
 mocked('stop throws and releases track','',"throw Error('stop failure')",'cancelled',True)
 mocked('missing onstop watchdog releases track','',"this.state='inactive'",'cancelled',True)
 c=browser.new_context();q=c.new_page()
 import html
 q.set_content('<iframe srcdoc="'+html.escape(DATA.decode(),quote=True)+'"></iframe>')
 check('local iframe guard refuses controls',lambda:expect(q.frame_locator('iframe').get_by_text('VHS held: open this offline prototype directly, not in a frame.')).to_be_visible());c.close()
 c=browser.new_context();q=c.new_page()
 def verify_headers(res):
  eq(res.headers['content-security-policy'],"frame-ancestors 'none'");eq(res.headers['x-frame-options'],'DENY')
 outcome,detail=navigation_check(lambda:q.goto(url+'/studio',timeout=5000),verify_headers,PlaywrightError)
 if outcome=='PASS':
  outcome,detail=navigation_check(lambda:q.goto(url+'/frame',timeout=5000),lambda _:eq(q.frame_locator('iframe').locator('#render').count(),0),PlaywrightError)
 results.append(('loopback HTTP frame denial',outcome));print(outcome,'loopback HTTP frame denial',detail[:180],flush=True)
 c.close()
 c=browser.new_context();q=c.new_page()
 outcome,detail=navigation_check(lambda:q.goto(HTML.as_uri(),timeout=5000),lambda _:expect(q.get_by_role('heading',name='Virtual-Home-Studio')).to_be_visible(timeout=3000),PlaywrightError)
 results.append(('real file open',outcome));print(outcome,'real file open',detail[:200],flush=True)
 c.close();browser.close()
server.shutdown();summary={'sha256':hashlib.sha256(DATA).hexdigest(),'results':results,'pass':sum(s=='PASS' for _,s in results),'fail':sum(s=='FAIL' for _,s in results),'blocked':sum(s=='BLOCKED' for _,s in results)};print(json.dumps(summary,indent=2));(out/'browser-results.json').write_text(json.dumps(summary,indent=2)+'\n');raise SystemExit(bool(summary['fail']))
