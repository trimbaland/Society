"""Plays the whole story by voice alone, with the phone app's microphone stood in for. No choice is ever tapped."""
import os,pathlib,subprocess,sys,time,urllib.request
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True);PORT=8771
from play_qa_route import ROUTE
MIC="""window.fake={log:[],lines:null};window.SocietyMic={supported:()=>true,prepare(){fake.log.push('prepare')},
 start(l){fake.log.push('start');fake.lines=l;setTimeout(()=>window.societyEar&&societyEar({state:'listening'}),5)},stop(){fake.log.push('stop');fake.lines=null}};"""
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:urllib.request.urlopen(f'http://127.0.0.1:{PORT}/',timeout=1);break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('SOCIETY_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        g=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True,service_workers='block',reduced_motion='reduce').new_page();errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)));g.add_init_script(MIC)
        g.goto(f'http://127.0.0.1:{PORT}/',wait_until='load');g.wait_for_function("document.documentElement.dataset.ready==='1'",timeout=90000);g.click('#begin')
        def until(phase):
            for _ in range(1500):
                q=g.evaluate('({...ashbourne.get(),open:fake.lines})') # both in one look: the turn can pass between two
                if q['phase']=='speak':
                    assert q['open']is None,'the microphone was open while a character spoke';g.evaluate('ashbourne.skip()')
                if q['phase']==phase:return q
                g.wait_for_timeout(50)
            raise AssertionError((phase,q))
        say=lambda text,last=True:g.evaluate('([t,l])=>societyEar({text:t,last:l})',[text,last])
        for i,choice in enumerate(ROUTE):
            q=until('choose');g.wait_for_function('fake.lines');line=g.evaluate(f"document.querySelector('[data-choice={choice}]').textContent");assert line in g.evaluate('fake.lines')
            if i==0:
                g.wait_for_timeout(300);assert 'Say your line' in g.locator('#mic').inner_text();g.screenshot(path=str(OUT/'voice-listening.png'))
                say('what time is the train tomorrow');g.wait_for_timeout(100);assert g.evaluate('ashbourne.get()')['phase']=='choose' and g.evaluate('fake.lines'),'kept listening after a miss'
                g.click('#ear');assert g.evaluate('fake.lines')is None;g.click('#ear');g.wait_for_function('fake.lines')
                g.click('#mic');assert 'Speak now' in g.locator('#mic').inner_text() and g.evaluate('fake.lines')
                g.click('#open-book');assert g.evaluate('fake.lines')is None;g.click('#close-book');g.wait_for_function('fake.lines')
            say(line,last=bool(i%2))
            g.wait_for_function("ashbourne.get().phase!=='choose'",timeout=3000)
        q=until('end');assert q['node']=='end_guest',q;assert g.evaluate('fake.lines')is None;assert not errs,errs;b.close();print(f'VOICE PLAYTHROUGH PASSED: {len(ROUTE)} spoken choices, none tapped')
finally:server.terminate()
