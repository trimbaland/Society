"""Walks through every place from the title by pressing the live buttons, on a phone-sized screen, then returns and begins a story.

With --part 2/2 it takes that share of the places; with --vr it walks a short way with a simulated headset and hands. NOT evidence of speed on a phone."""
import json,os,pathlib,subprocess,sys,time,urllib.request
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True)
PART,PARTS=map(int,(sys.argv[sys.argv.index('--part')+1] if '--part' in sys.argv else '1/1').split('/'));PORT=int(os.environ.get('SOCIETY_PORT',8774))+PART-1
VR='--vr' in sys.argv;PORT+=20*VR
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:urllib.request.urlopen(f'http://127.0.0.1:{PORT}/',timeout=1);break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('SOCIETY_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        if VR:
            import base64
            g=b.new_context(viewport={'width':1400,'height':700},service_workers='block').new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.add_init_script(path=str(ROOT/'tools/xr_sim.js'));g.goto(f'http://127.0.0.1:{PORT}/',wait_until='load')
            g.wait_for_function("document.documentElement.dataset.ready==='1'&&!document.querySelector('#enter-vr').hidden",timeout=120000);g.evaluate('Object.assign(xrSim.head,{y:1.15,x:.3,z:-.2,yaw:.6})');vr=lambda:g.evaluate('ashbourne.vr()');step=lambda n=4:g.evaluate(f'xrSim.step({n})')
            def press(t):
                for _ in range(400):
                    s=vr()
                    if t in s['targets'] and s['shade']<.01 and not s['blinking']:break
                    step(3);g.wait_for_timeout(15)
                assert t in s['targets'],(t,s);g.evaluate('([h,p])=>{xrSim.pinch(h,p);xrSim.drop(h);xrSim.step(2)}',['right',s['targets'][t]])
            g.click('#enter-vr');g.wait_for_function('ashbourne.vr()');step(80);weights={}
            for t,kind in [('page:wander','hall_day'),('opt:go:kitchen','kitchen_day'),('opt:go:walled','walled_day'),('opt:go:lake','lake_day'),('opt:spot:2','lake_day'),('opt:go:terrace','terrace_day'),('opt:go:conservatory','conservatory_day'),('opt:go:drawing','drawing_day'),('opt:go:hall','hall_day'),('opt:go:bedroom','bedroom_day'),('opt:wait','bedroom_night'),('opt:go:hall','hall_night'),('opt:go:library','library_night'),('opt:go:billiard','billiard_night')]:
                press(t)
                for _ in range(600):
                    step(4);q=g.evaluate('ashbourne.get()');s=vr()
                    if q['set']==kind and q['phase']=='wander' and s['shade']<.01 and not s['blinking'] and 'opt:title' in s['targets']:break
                    g.wait_for_timeout(15)
                assert q['set']==kind and 'opt:title' in s['targets'],(t,q,s);step(8);s=vr();assert not s['hidden'],(kind,s['hidden']);assert 'tool:leave' in s['targets'],s;q=g.evaluate('ashbourne.get()');weights[kind+('+' if kind in weights else '')]=[q['calls'],q['triangles']]
                data=g.evaluate("()=>{xrSim.draw=true;xrSim.step(2);xrSim.draw=false;return document.querySelector('#stage canvas').toDataURL('image/jpeg',.9)}");(OUT/f'xr-walk-{kind}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
            press('opt:title')
            for _ in range(400):
                step(4)
                if 'page:begin' in vr()['targets']:break
                g.wait_for_timeout(15)
            assert 'page:begin' in vr()['targets'];assert not errs,errs;print(json.dumps(weights));print('VR WALK PASSED');sys.exit()
        g=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True,service_workers='block',reduced_motion='reduce').new_page();errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' or 'Society:' in m.text else None)
        g.goto(f'http://127.0.0.1:{PORT}/',wait_until='load');g.wait_for_function("document.documentElement.dataset.ready==='1'",timeout=90000)
        # The shortest way on foot to each place and hour, worked out from the same doors the player uses.
        ways=g.evaluate("""async()=>{const {PLACES,waysFrom}=await import('./src/walk.js'),from={'hall:day':[]},todo=[{place:'hall',hour:'day',spot:0}];while(todo.length){const a=todo.shift();for(const w of waysFrom(a)){const k=w.at.place+':'+w.at.hour;if(!(k in from)){from[k]=[...from[a.place+':'+a.hour],[w.id,PLACES[w.at.place][w.at.hour]]];todo.push({...w.at,spot:0});}}}return from;}""")
        want=sorted(ways);want=want[len(want)*(PART-1)//PARTS:len(want)*PART//PARTS];saw={};peak=0
        def arrive(kind):
            g.wait_for_function("k=>{const q=ashbourne.get();return q.phase==='wander'&&q.set===k&&!document.querySelector('#options').hidden&&!document.querySelector('#fade').classList.contains('on')}",arg=kind,timeout=60000)
        def press(id):g.click(f'#options [data-choice="{id}"]')
        for place in want:
            g.click('#wander');arrive('hall_day')
            for id,kind in ways[place]:press(id);arrive(kind)
            g.wait_for_timeout(250);q=g.evaluate('ashbourne.get()');box=g.locator('#options').bounding_box();cap=g.locator('#caption').bounding_box()
            assert box['y']+box['height']<=760 and cap['y']>330,('the choices cover the place',place,cap,box);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert all(h>=44 for h in g.evaluate("[...document.querySelectorAll('#options .opt')].map(b=>b.getBoundingClientRect().height)")),place
            name=place.replace(':','-');g.screenshot(path=str(OUT/f'walk-{name}.png'));press('spot:1');g.wait_for_function("document.querySelector('#options [data-choice=\"spot:0\"]')");g.wait_for_timeout(250);r=g.evaluate('ashbourne.get()')
            saw[place]=[q['calls'],q['triangles'],r['calls'],r['triangles']];peak=max(peak,q['triangles'],r['triangles']);assert peak<350000,(place,peak);assert q['textures']<200,(place,q['textures'])
            press('title');g.wait_for_function("ashbourne.get().phase==='title'&&!document.querySelector('#title').inert",timeout=60000)
        assert g.evaluate("localStorage.getItem('society:save:story')===null"),'looking round must not touch a saved story'
        g.click('#begin');g.wait_for_function("['move','speak','choose'].includes(ashbourne.get().phase)&&ashbourne.get().node==='arrival'",timeout=60000);assert g.locator('#open-book').is_visible()
        assert not errs,errs;b.close();print(json.dumps(saw));print('WALK PASSED')
finally:server.terminate()
