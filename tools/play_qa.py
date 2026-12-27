"""Plays the staged 3D game from title to an ending by clicking the live choices, on a phone-sized screen."""
import json,os,pathlib,subprocess,sys,time,urllib.request
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True);PORT=8768
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
ROUTE=['ask_invite','vivienne','accept','inspect','read','promise','return','ledger','next','ask_will','inventory','private','listen','independent','protect','disclose']
try:
    for _ in range(50):
        try:urllib.request.urlopen(f'http://127.0.0.1:{PORT}/',timeout=1);break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('SOCIETY_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True,service_workers='block',reduced_motion='reduce');g=c.new_page();errs=[];warn=[]
        g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:warn.append(m.text) if 'light bake missing' in m.text else errs.append(m.text) if m.type=='error' else None)
        g.goto(f'http://127.0.0.1:{PORT}/',wait_until='load');g.wait_for_function("document.documentElement.dataset.ready==='1'",timeout=90000);g.screenshot(path=str(OUT/'play-title.png'));g.click('#begin')
        seen=[];peak=0
        for i,choice in enumerate(ROUTE):
            for _ in range(400):
                q=g.evaluate('ashbourne.get()')
                if q['phase']=='speak':g.evaluate('ashbourne.skip()')
                if q['phase']=='choose':break
                g.wait_for_timeout(60)
            assert q['phase']=='choose',q;seen.append((q['node'],q['set'],q['present']));peak=max(peak,q['triangles']);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
            box=g.locator('#options').bounding_box();assert box['y']+box['height']<=760,(q['node'],box);assert box['y']>240,('choices cover the scene',q['node'],box)
            if i in(0,1,5,12):g.screenshot(path=str(OUT/f'play-{q["node"]}.png'))
            g.click(f'[data-choice={choice}]')
        for _ in range(400):
            q=g.evaluate('ashbourne.get()')
            if q['phase']=='speak':g.evaluate('ashbourne.skip()')
            if q['phase']=='end':break
            g.wait_for_timeout(60)
        assert q['node']=='end_guest' and q['phase']=='end',q;g.screenshot(path=str(OUT/'play-ending.png'));assert g.get_by_role('heading',name='A Proper Reckoning').is_visible()
        assert not errs,errs;assert not warn,warn;b.close();print(json.dumps({'route':seen,'peak_triangles':peak},indent=0)[:1500]);print('PLAYTHROUGH PASSED')
finally:server.terminate()
