"""Plays the staged 3D game from title to an ending by clicking the live choices, on a phone-sized screen."""
import json,os,pathlib,subprocess,sys,time,urllib.request
from playwright.sync_api import TimeoutError as PictureLate,sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True);PORT=int(os.environ.get('SOCIETY_PORT',8768))
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
from play_qa_route import story
STORY,ROUTE,LAST,HEADING=story(sys.argv);TAG='' if STORY=='story' else STORY+'-'
try:
    for _ in range(50):
        try:urllib.request.urlopen(f'http://127.0.0.1:{PORT}/',timeout=1);break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('SOCIETY_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True,service_workers='block',reduced_motion='reduce');g=c.new_page();errs=[];warn=[]
        g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:warn.append(m.text) if 'light bake missing' in m.text else errs.append(m.text) if m.type=='error' else None)
        # The software renderer is always a frame or two behind. A picture taken while the scene still draws can queue for longer than Playwright waits, so the scene holds still for it.
        g.add_init_script('{const R=requestAnimationFrame.bind(window);let held=null;window.requestAnimationFrame=f=>held?(held.push(f),0):R(f);window.holdStill=on=>{const q=held;held=on?[]:null;if(!on)q?.forEach(f=>R(f))}}')
        g.add_init_script('delete window.SpeechRecognition;window.webkitSpeechRecognition=class{start(){window.hearing=this}stop(){this.onend?.()}};window.sayAloud=t=>hearing.onresult({results:[Object.assign([{transcript:t}],{isFinal:true})]})');g.goto(f'http://127.0.0.1:{PORT}/',wait_until='load');g.wait_for_function("document.documentElement.dataset.ready==='1'",timeout=90000);g.screenshot(path=str(OUT/'play-title.png'));g.click(f'[data-tale={STORY}]');g.click('#begin')
        frames=lambda n:g.evaluate('n=>new Promise(r=>{const f=()=>--n?requestAnimationFrame(f):r();requestAnimationFrame(f)})',n)
        def shot(name):
            # Now and then the browser on the build machines does not hand a picture over in time; why is not known, so the wait is written down. The scene is let run, and the picture is asked for again. Every check on the game itself stays as strict.
            for go in (1,2,3):
                g.evaluate('holdStill(true)');t=time.time()
                try:g.screenshot(path=str(OUT/name),timeout=20000);return
                except PictureLate:
                    if go==3:raise
                    late=time.time();g.evaluate("(()=>{const x=document.querySelector('canvas').getContext('webgl2');x.readPixels(0,0,1,1,x.RGBA,x.UNSIGNED_BYTE,new Uint8Array(4))})()");print(f'{name}: no picture after {late-t:.0f} s; the scene itself was drawn {time.time()-late:.1f} s later',flush=True)
                finally:g.evaluate('holdStill(false)')
                frames(3)
        seen=[];peak=0;spoke=0;heard=0;textures=0
        for i,choice in enumerate(ROUTE):
            for _ in range(1200):
                q=g.evaluate('ashbourne.get()')
                if q['phase']=='speak':
                    # A line opens with a breath of silence: hear one out, for up to two seconds each, before skipping the rest.
                    while not spoke and heard<120 and g.evaluate('ashbourne.get().phase')=='speak':
                        spoke=g.evaluate('ashbourne.voice()') or 0;heard+=1
                        if heard%40==0:break
                        g.wait_for_timeout(50)
                    g.evaluate('ashbourne.skip()')
                if q['phase']=='choose':break
                g.wait_for_timeout(60)
            assert q['phase']=='choose',q;seen.append((q['node'],q['set'],q['present']));peak=max(peak,q['triangles']);textures=max(textures,q['textures']);
            if q['node']=='dinner': # the camera has just turned from Margaret to James: let the picture catch up before looking
                q=g.evaluate("()=>new Promise(r=>{let n=3;const f=()=>--n?requestAnimationFrame(f):r(ashbourne.get());requestAnimationFrame(f)})")
                assert 'margaret' in q['present'] and 'margaret' not in q['drawn'],('someone behind the camera is still drawn',q)
            assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
            box=g.locator('#options').bounding_box();assert box['y']+box['height']<=760,(q['node'],box);assert box['y']>210,('choices cover the scene',q['node'],box)
            if i in(0,2,7,19,20,24):shot(f'play-{TAG}{q["node"]}.png')
            if i in (0,2): # press the microphone and speak, not quite word for word
                g.click('#mic');line=g.evaluate(f"document.querySelector('[data-choice={choice}]').textContent");assert 'Speak now' in g.locator('#mic').inner_text();g.evaluate('t=>sayAloud(t)',' '.join(w for j,w in enumerate(line.lower().split()) if j%3!=1))
            else:g.click(f'[data-choice={choice}]')
        for _ in range(1200):
            q=g.evaluate('ashbourne.get()')
            if q['phase']=='speak':g.evaluate('ashbourne.skip()')
            if q['phase']=='end':break
            g.wait_for_timeout(60)
        assert q['node']==LAST and q['phase']=='end',q;shot(f'play-{TAG}ending.png');assert g.get_by_role('heading',name=HEADING).is_visible()
        assert textures<190,('rooms left behind are not freed',textures)
        assert spoke>0,'no voice level reached the lips'
        assert not errs,errs;assert not warn,warn;b.close();print(json.dumps({'route':seen,'peak_triangles':peak,'peak_textures':textures},indent=0)[:1500]);print('PLAYTHROUGH PASSED')
finally:server.terminate()
