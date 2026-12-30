"""Speaks a line into a pretend microphone and lets the game's own recogniser hear it, on the page and in a simulated headset.

The recording (tools/ear/room.wav, made with Kokoro) has household talk first, which must choose nothing, then the line.
NOT evidence of how well a Quest's microphone hears, or how fast a Quest recognises."""
import os,pathlib,subprocess,sys,time,urllib.request
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True);PORT=int(os.environ.get('SOCIETY_PORT',8783));SITE=os.environ.get('SOCIETY_URL') or f'http://127.0.0.1:{PORT}/'
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:urllib.request.urlopen(SITE,timeout=1);break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('SOCIETY_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',f'--use-file-for-fake-audio-capture={ROOT}/tools/ear/room.wav'])
        vr='--vr' in sys.argv
        c=b.new_context(viewport={'width':500,'height':400},service_workers='block',reduced_motion='reduce',permissions=['microphone']);g=c.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        g.add_init_script('delete window.SpeechRecognition;delete window.webkitSpeechRecognition;') # as in the Quest's browser
        if vr:g.add_init_script(path=str(ROOT/'tools/xr_sim.js'))
        g.goto(SITE,wait_until='load');g.wait_for_function("document.documentElement.dataset.ready==='1'&&!document.querySelector('#speak').hidden",timeout=90000);assert not g.evaluate("performance.getEntriesByType('resource').some(r=>/vosk|english-small/.test(r.name))"),'the recogniser was fetched before anyone asked'
        if not vr:g.screenshot(path=str(OUT/'ear-title.png'))
        t=time.time();g.evaluate("document.querySelector('#speak').click()");g.wait_for_function("document.querySelector('#speak').hidden",timeout=60000);took=time.time()-t
        if vr:g.evaluate("document.querySelector('#enter-vr').click()");g.wait_for_function('ashbourne.vr()')
        g.evaluate("document.querySelector('#begin').click()");seen=set();shot=False
        for _ in range(2500):
            if vr:g.evaluate('xrSim.step(4)')
            q=g.evaluate("({...ashbourne.get(),mic:document.querySelector('#mic')?.textContent??'',trace:ashbourne.state().trace.length})")
            if q['phase']=='speak' and q['node']=='arrival' and not q['trace']:g.evaluate('ashbourne.skip()')
            if q['phase']=='choose':
                seen.add(q['mic'])
                if vr and not shot and q['mic']:
                    g.evaluate("()=>{xrSim.draw=true;xrSim.step(2);xrSim.draw=false}");(OUT/'ear-vr.jpg').write_bytes(__import__('base64').b64decode(g.evaluate("()=>{xrSim.draw=true;xrSim.step(2);xrSim.draw=false;return document.querySelector('#stage canvas').toDataURL('image/jpeg',.9)}").split(',')[1]))
                    s=g.evaluate('ashbourne.vr()');assert ('Listening' in s['strip'] or 'hear you' in s['strip'] or s['strip'].startswith('Listening is on')) and 'tool:ear' in s['targets'],('the headset does not show that it listens',s['strip'],list(s['targets']));shot=s['strip']
            if q['node']!='arrival' or q['trace']:break
            g.wait_for_timeout(30)
        trace=g.evaluate('ashbourne.state().trace');assert trace and 'ask_invite' in str(trace[0]),(trace,q,seen,errs);assert 'I can hear you…' in seen,seen;assert not errs,errs
        print(f'EAR PASSED {"in the headset" if vr else "on the page"}: heard the line, ignored the talk before it; ready in {took:.1f} s; {shot or ""}');c.close()
        b.close()
finally:server.terminate()
