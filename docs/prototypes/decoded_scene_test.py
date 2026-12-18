"""Check encoded frame content, separately from draw callbacks. Synthetic offline only."""
import base64, hashlib, json, os, pathlib, subprocess
from playwright.sync_api import sync_playwright, expect
from replay_policy import run_directory

ROOT=pathlib.Path(__file__).resolve().parent
DATA=(ROOT/'flta-studio-e0.html').read_bytes()
LABELS=('disclosure','art','lesson','vision')
SIZE=90*160*3
MAX_ERROR=8.0
MIN_MARGIN=2.0
MIN_FRAMES=3

def decode(path):
    raw=subprocess.check_output(['ffmpeg','-v','error','-threads','1','-i',str(path),'-map','0:v:0','-vf','scale=90:160:flags=area','-pix_fmt','rgb24','-fps_mode','passthrough','-f','rawvideo','-threads','1','pipe:1'])
    if not raw or len(raw)%SIZE: raise AssertionError('empty or partial decoded frame')
    return [raw[i:i+SIZE] for i in range(0,len(raw),SIZE)]

def distance(a,b):
    return sum(abs(x-y) for x,y in zip(a,b))/SIZE

def verify(frames,refs):
    sequence=[]; assignments=[]; errors=[]; margins=[]
    for frame in frames:
        ranked=sorted((distance(frame,ref),name) for name,ref in refs.items())
        error,label=ranked[0]; margin=ranked[1][0]-error
        if error>MAX_ERROR or margin<MIN_MARGIN:
            raise AssertionError(f'unknown/ambiguous decoded frame: {label} error={error:.3f} margin={margin:.3f}')
        assignments.append(label); errors.append(error); margins.append(margin)
        if not sequence or sequence[-1]!=label: sequence.append(label)
    counts={name:assignments.count(name) for name in LABELS}
    if sequence!=list(LABELS) or any(counts[name]<MIN_FRAMES for name in LABELS):
        raise AssertionError(f'incomplete/out-of-order encoded scene coverage: {sequence}, {counts}')
    return {'sequence':sequence,'counts':counts,'decoded_frames':len(frames),'max_mean_absolute_error':round(max(errors),3),'min_margin':round(min(margins),3)}

def main():
    out=run_directory(ROOT,'replay-d1-1')
    receipt={'html_sha256':hashlib.sha256(DATA).hexdigest(),'authority_effect':'NONE','thresholds':{'max_error':MAX_ERROR,'min_margin':MIN_MARGIN,'min_frames':MIN_FRAMES},'tests':[],'status':'FAIL'}
    try:
        with sync_playwright() as pw:
            exe=os.environ.get('CHROMIUM') or ('/usr/bin/chromium' if pathlib.Path('/usr/bin/chromium').exists() else None)
            browser=pw.chromium.launch(executable_path=exe,args=['--no-sandbox','--disable-dev-shm-usage'])
            def page():
                c=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True);p=c.new_page();p.set_content(DATA.decode());expect(p.locator('#workspace')).to_be_visible();return c,p
            # Reference capture is a separate browser context. Abort the reference-only
            # recording at the opening card. Other references use the actual preview buttons.
            c,p=page();p.evaluate("()=>{HTMLCanvasElement.prototype.captureStream=function(){window.openingPNG=this.toDataURL('image/png');throw Error('reference-only capture')}}")
            p.locator('#render').click();expect(p.locator('#status')).to_contain_text('capture/start failure')
            paths={name:out/(name+'.png') for name in LABELS}
            paths['disclosure'].write_bytes(base64.b64decode(p.evaluate('window.openingPNG').split(',',1)[1]))
            for i,name in enumerate(LABELS[1:]):
                p.locator('#scene'+str(i)).click();png=p.locator('#promo').evaluate("el=>el.toDataURL('image/png')");paths[name].write_bytes(base64.b64decode(png.split(',',1)[1]))
            c.close();refs={name:decode(path)[0] for name,path in paths.items()}
            receipt['reference_sha256']={name:hashlib.sha256(path.read_bytes()).hexdigest() for name,path in paths.items()}
            separation=min(distance(a,b) for i,a in enumerate(refs.values()) for b in list(refs.values())[i+1:]);receipt['reference_min_separation']=round(separation,3)
            if separation<2*MIN_MARGIN: raise AssertionError(f'insufficient reference separation: {separation}')
            for delayed in (False,True):
                name='delayed-450ms' if delayed else 'normal';c,p=page();errors=[];requests=[]
                p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url))
                if delayed: p.evaluate("()=>{const original=window.setInterval.bind(window);window.delayedTicks=0;window.setInterval=(fn,ms,...args)=>ms===100?original(()=>{window.delayedTicks++;fn(...args)},450):original(fn,ms,...args)}")
                p.locator('#render').click();expect(p.locator('#videoExport')).to_be_enabled(timeout=18000)
                with p.expect_download(timeout=7000) as dl:p.locator('#videoExport').click()
                video=out/(name+'.webm');dl.value.save_as(video);report=verify(decode(video),refs)
                report.update({'case':name,'status':'PASS','video_sha256':hashlib.sha256(video.read_bytes()).hexdigest(),'bytes':video.stat().st_size})
                if delayed:
                    ticks=p.evaluate('window.delayedTicks');assert 10<=ticks<=30,ticks;report['actual_delayed_callbacks']=ticks
                assert not errors,errors;assert not [r for r in requests if r.startswith(('http://','https://'))],requests
                receipt['tests'].append(report);print(json.dumps(report),flush=True);c.close()
            # Actual valid encoded negative control: omit lesson, not merely a mocked callback.
            negative=out/'missing-lesson.webm';cmd=['ffmpeg','-v','error','-y']
            for name in ('disclosure','art','vision'):cmd+=['-loop','1','-framerate','10','-t','3','-i',str(paths[name])]
            cmd+=['-filter_complex','[0:v][1:v][2:v]concat=n=3:v=1:a=0[v]','-map','[v]','-c:v','libvpx','-pix_fmt','yuv420p','-threads','1',str(negative)]
            subprocess.run(cmd,check=True)
            try:verify(decode(negative),refs)
            except AssertionError as exc:
                if 'incomplete/out-of-order encoded scene coverage' not in str(exc):raise
                receipt['tests'].append({'case':'real encoded missing lesson','status':'PASS','expected':'REJECT','observed':str(exc),'video_sha256':hashlib.sha256(negative.read_bytes()).hexdigest()});print('PASS missing lesson rejected',flush=True)
            else:raise AssertionError('missing lesson video incorrectly accepted')
            browser.close()
        receipt['status']='PASS'
    except Exception as exc:
        receipt['error']=str(exc)[:1000];raise
    finally:
        (out/'decoded-scene-results.json').write_text(json.dumps(receipt,indent=2)+'\n');print('DECODED_SCENE_RECEIPT',json.dumps(receipt),flush=True)

if __name__=='__main__':main()
