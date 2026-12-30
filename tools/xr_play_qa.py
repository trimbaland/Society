"""Plays the whole game, title to ending, with a simulated headset and hands. NOT evidence of comfort, tracking or speed.

With --part 2/3 it plays only that third, continuing from a save, so that the parts can run side by side."""
import base64,json,os,pathlib,subprocess,sys,time,urllib.request
from playwright.sync_api import sync_playwright
from play_qa_route import story
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True);PORT=int(os.environ.get('SOCIETY_PORT',8769))
STORY,ROUTE,LAST,_=story(sys.argv);PART,PARTS=map(int,(sys.argv[sys.argv.index('--part')+1] if '--part' in sys.argv else '1/1').split('/'));PORT+=PART-1;FROM,TO=len(ROUTE)*(PART-1)//PARTS,len(ROUTE)*PART//PARTS
SITE=os.environ.get('SOCIETY_URL') or f'http://127.0.0.1:{PORT}/'
SHOTS=os.environ.get('SOCIETY_SHOTS','arrival,dinner,letter_read,sunday,vivienne_terrace,james_night,night_fire,will_entry,val_dinner,val_ladder,val_envelope,val_maid,val_gather').split(',')
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
checks=[];weights={}
def check(name,ok,detail=None):
    checks.append({'name':name,'passed':bool(ok),'detail':detail})
    if not ok:print('FAILED',name,detail,flush=True)
try:
    for _ in range(50):
        try:urllib.request.urlopen(SITE,timeout=1);break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('SOCIETY_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        g=b.new_context(viewport={'width':1400,'height':700},service_workers='block').new_page();errs=[]
        g.add_init_script(path=str(ROOT/'tools/xr_sim.js'));g.add_init_script(f"if(globalThis.xrSim)xrSim.bare={'true' if PART%2==0 else 'false'}") # half the parts have only fingertips to go by
        g.goto(SITE+'manifest.webmanifest')
        g.evaluate("""async ([r,story])=>{const c=await import('./src/core.js'),s=await import('./src/save.js');let x=c.createState(story);for(const id of r)x=c.choose(x,id);if(r.length)s.saveState(x);}""",[ROUTE[:FROM],STORY])
        g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        g.goto(SITE,wait_until='load')
        g.wait_for_function("document.documentElement.dataset.ready==='1'&&!document.querySelector('#enter-vr').hidden",timeout=120000)
        head=float(os.environ.get('SOCIETY_HEAD','1.15'));g.evaluate(f'Object.assign(xrSim.head,{{y:{head},x:.3,z:-.2,yaw:.6}})') # seated, off-centre, not facing forward
        vr=lambda:g.evaluate('ashbourne.vr()');get=lambda:g.evaluate('ashbourne.get()');step=lambda n=4:g.evaluate(f'xrSim.step({n})')
        def until(test,what,tries=1500,skip=True):
            for _ in range(tries):
                step(6);q=get()
                if test(q):return q
                if skip and q['phase']=='speak':g.evaluate('ashbourne.skip()')
                g.wait_for_timeout(15)
            raise AssertionError((what,q,vr(),errs))
        def press(target,hand='right'):
            for _ in range(200):
                s=vr()
                if target in s['targets'] and s['shade']<.01 and not s['blinking']:break
                step(3);g.wait_for_timeout(10)
            assert target in s['targets'],(target,s)
            g.evaluate('([h,p])=>{xrSim.pinch(h,p);xrSim.drop(h);xrSim.step(2)}',[hand,s['targets'][target]])
        def picture(name):
            data=g.evaluate("()=>{xrSim.draw=true;xrSim.step(2);xrSim.draw=false;return document.querySelector('#stage canvas').toDataURL('image/jpeg',.9)}");(OUT/f'xr-play-{name}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
        g.click('#enter-vr');g.wait_for_function('ashbourne.vr()');step(60);g.wait_for_timeout(100);step(20)
        s=vr();check('Title is offered in the headset','page:begin' in s['targets'],s);picture('title')
        if STORY!='story':press('tale:'+STORY);step(6);check('The other story can be chosen in the headset',vr()['who']!=s['who'],vr())
        press('page:begin','left')
        ending=None
        for i,choice in list(enumerate(ROUTE))[FROM:TO]:
            until(lambda q:q['phase']=='speak','a line is spoken',skip=False);s=vr();check('The speaker is named on the card',bool(s['who'] or s['words']),s)
            if i==FROM:press('tool:on');check('Go on finishes the line',True)
            q=until(lambda q:q['phase']=='choose','choices appear');step(12)
            for _ in range(80):
                s=vr()
                if s['shade']<.01 and not s['blinking']:break
                step(3);g.wait_for_timeout(10)
            n=q['node'];at=g.evaluate('n=>import("./src/staging3d.js").then(m=>m.SHOTS[n])',n);e=at['eye'];h=s['head']
            check('Eyes are at the scene\'s viewpoint: '+n,abs(h[0]-e[0])<.36 and abs(h[2]-e[2])<.36 and abs(h[1]-e[1])<.13,(h,e))
            d=[at['look'][0]-e[0],at['look'][2]-e[2]];l=(d[0]**2+d[1]**2)**.5;check('The player faces the scene: '+n,(s['forward'][0]*d[0]+s['forward'][2]*d[1])/l>.9,s['forward'])
            check('The sound is awake: '+n,'asleep' not in s['strip'],s['strip']);check('Nothing in the room hides the card: '+n,not s['hidden'],s['hidden']);q=get();weights[n]={'set':q['set'],'calls':q['calls'],'triangles':q['triangles'],'drawn':q['drawn']}
            if n in SHOTS:picture(n)
            if i==4:
                s=vr();g.evaluate('([p,e])=>{xrSim.poke("right",p,e);xrSim.drop("right");xrSim.step(2)}',[s['targets']['tool:book'],s['head']]);step(4);check('A finger put to the card opens the notebook',vr()['book']);picture('notebook');press('book:close');step(3);check('Notebook closes',not vr()['book'])
            if i==6: # leave and come back in the middle of the story
                press('tool:leave');step(3);check('Leaving asks first',vr() is not None);press('tool:leave');g.wait_for_timeout(300);check('Leaving VR returns to the flat game',vr() is None and get()['node']==n);g.click('#vr');g.wait_for_function('ashbourne.vr()');step(80);check('Coming back keeps the place',get()['node']==n)
            press('opt:'+choice,'left' if i%2 else 'right');check('Choice accepted by hand: '+n,get()['phase']!='choose',get())
        if PART==PARTS:
          q=until(lambda q:q['phase']=='end','the ending');step(10);s=vr();check('An ending is reached',q['node']==LAST,q);check('The ending offers another play','opt:Play again' in s['targets'],s['targets']);picture('ending')
        check('No script errors',not errs,errs);b.close()
finally:
    server.terminate();(OUT/f'xr-play-report-{STORY}{PART if PARTS>1 else ""}.json').write_text(json.dumps({'runtime':'Simulated WebXR session in desktop Chromium','physical_quest':'NOT RUN','checks':checks,'weights':weights},indent=1))
bad=[c for c in checks if not c['passed']]
print(json.dumps({'passed':len(checks)-len(bad),'failed':len(bad),'heaviest':sorted(((v['triangles'],v['calls'],k) for k,v in weights.items()),reverse=True)[:12]},indent=1));sys.exit(bool(bad))
