"""Plays the staged 3D game from title to an ending by clicking the live choices, on a phone-sized screen."""
import json,os,pathlib,subprocess,sys,time,urllib.request
from playwright.sync_api import sync_playwright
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
        g.add_init_script('delete window.SpeechRecognition;window.webkitSpeechRecognition=class{start(){window.hearing=this}stop(){this.onend?.()}};window.sayAloud=t=>hearing.onresult({results:[Object.assign([{transcript:t}],{isFinal:true})]})');g.goto(f'http://127.0.0.1:{PORT}/',wait_until='load');g.wait_for_function("document.documentElement.dataset.ready==='1'",timeout=90000);g.screenshot(path=str(OUT/'play-title.png'));import wave,tempfile,math,struct;w=tempfile.NamedTemporaryFile(suffix='.wav');q=wave.open(w.name,'wb');q.setparams((1,2,8000,0,'NONE',''));q.writeframes(b''.join(struct.pack('<h',int(9000*math.sin(i*.2))) for i in range(int(474.07*8000))));q.close();g.set_input_files('#voice-file',w.name);g.wait_for_function("document.querySelector('#add-voices').hidden",timeout=20000);g.click(f'[data-tale={STORY}]');g.click('#begin')
        silent=g.evaluate("s=>import('./src/voices.js').then(m=>!m.HAS_RECORDING(s))",STORY) # spoken by the device's own voice, which a test browser lacks
        seen=[];peak=0;spoke=0;heard=0;textures=0
        for i,choice in enumerate(ROUTE):
            for _ in range(1200):
                q=g.evaluate('ashbourne.get()')
                if q['phase']=='speak':
                    # Hear a line out before skipping any: a recording opens on a breath of silence, so one glance can miss it.
                    for _ in range(80 if not silent and spoke==0 and heard<5 else 1):
                        spoke=max(spoke,g.evaluate('ashbourne.voice()') or 0)
                        if spoke>0 or silent or heard>=5:break
                        g.wait_for_timeout(50)
                    heard+=1;g.evaluate('ashbourne.skip()')
                if q['phase']=='choose':break
                g.wait_for_timeout(60)
            assert q['phase']=='choose',q;seen.append((q['node'],q['set'],q['present']));peak=max(peak,q['triangles']);textures=max(textures,q['textures']);
            if q['node']=='dinner': # the camera has just turned from Margaret to James: let the picture catch up before looking
                q=g.evaluate("()=>new Promise(r=>{let n=3;const f=()=>--n?requestAnimationFrame(f):r(ashbourne.get());requestAnimationFrame(f)})")
                assert 'margaret' in q['present'] and 'margaret' not in q['drawn'],('someone behind the camera is still drawn',q)
            assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
            box=g.locator('#options').bounding_box();assert box['y']+box['height']<=760,(q['node'],box);assert box['y']>210,('choices cover the scene',q['node'],box)
            if i in(0,2,7,19,20,24):g.screenshot(path=str(OUT/f'play-{TAG}{q["node"]}.png'))
            if i in (0,2): # press the microphone and speak, not quite word for word
                g.click('#mic');line=g.evaluate(f"document.querySelector('[data-choice={choice}]').textContent");assert 'Speak now' in g.locator('#mic').inner_text();g.evaluate('t=>sayAloud(t)',' '.join(w for j,w in enumerate(line.lower().split()) if j%3!=1))
            else:g.click(f'[data-choice={choice}]')
        for _ in range(1200):
            q=g.evaluate('ashbourne.get()')
            if q['phase']=='speak':g.evaluate('ashbourne.skip()')
            if q['phase']=='end':break
            g.wait_for_timeout(60)
        assert q['node']==LAST and q['phase']=='end',q;g.screenshot(path=str(OUT/f'play-{TAG}ending.png'));assert g.get_by_role('heading',name=HEADING).is_visible()
        assert textures<190,('rooms left behind are not freed',textures)
        assert silent or spoke>0,'no voice level reached the lips'
        assert not errs,errs;assert not warn,warn;b.close();print('voice level',round(spoke,3),'after',heard,'lines');print(json.dumps({'route':seen,'peak_triangles':peak,'peak_textures':textures},indent=0)[:1500]);print('PLAYTHROUGH PASSED')
finally:server.terminate()
