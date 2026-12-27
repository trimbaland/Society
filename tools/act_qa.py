"""Drag-to-look, spoken lines and voice playback, with a stand-in microphone and speaker."""
import os,pathlib,subprocess,sys,time,urllib.request
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True);PORT=8767
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
HOST="""(()=>{const l={};const h=globalThis.mock={spoken:[],say(t){l.p({text:t});l.f({text:t});}};
const d={onPartial:f=>l.p=f,onFinal:f=>l.f=f,onState:f=>l.s=f,start:async()=>{l.s({state:'listening'});},stop:async()=>{l.s({state:'idle',reason:'stopped'});}};
const t={speak:async(x,o)=>{h.spoken.push([x,o.voice]);},stop(){}};globalThis.claude={use:async n=>n==='dictation'?d:n==='tts'?t:null};})()"""
try:
    for _ in range(50):
        try:urllib.request.urlopen(f'http://127.0.0.1:{PORT}/',timeout=1);break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('SOCIETY_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block');pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.add_init_script(HOST);pg.goto(f'http://127.0.0.1:{PORT}/',wait_until='networkidle')
        pg.get_by_role('button',name='Begin the weekend').click();pg.get_by_role('button',name='Voices: off').click()
        assert pg.evaluate('mock.spoken[0][0]').startswith('Mr Vale. How good of you to come');pg.get_by_role('button',name='Say your line').click()
        pg.evaluate("mock.say('lovely weather we are having')");pg.wait_for_timeout(900);assert pg.get_by_role('heading',name='An invitation').is_visible(),'unrelated speech advanced the story'
        pg.evaluate("mock.say('not at all its a privilege to be here')")
        pg.screenshot(path=str(OUT/'phone-say-line.png'),full_page=True)
        if not pg.get_by_role('heading',name='A place at dinner').is_visible():pg.wait_for_timeout(1500)
        print('after noise then line:',pg.locator('h1').inner_text());first=pg.locator('h1').inner_text()
        if first!='A place at dinner':
            pg.get_by_role('button',name='Listening… tap to stop').click();pg.get_by_role('button',name='Say your line').click();pg.evaluate("mock.say('not at all its a privilege to be here')")
        pg.get_by_role('heading',name='A place at dinner').wait_for(timeout=4000)
        assert len(pg.evaluate('mock.spoken'))==2,'next character did not speak once'
        pg.goto(f'http://127.0.0.1:{PORT}/library.html',wait_until='networkidle');pg.wait_for_function('window.societyQA&&societyQA.roomReady()')
        box=pg.locator('#view canvas').bounding_box();before=pg.evaluate('societyQA.getLook()');x,y=box['x']+box['width']/2,box['y']+box['height']/2
        pg.mouse.move(x,y);pg.mouse.down();pg.mouse.move(x-90,y+20,steps=6);pg.mouse.up();after=pg.evaluate('societyQA.getLook()')
        assert abs(after['yaw']-before['yaw'])>.2 and pg.evaluate('societyQA.getState().revision')==0;assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
        order=pg.evaluate("[...document.querySelectorAll('#view,#story-panel,.library-tools')].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).map(e=>e.id||e.className)");assert order==['view','story-panel','library-tools'],order
        pg.screenshot(path=str(OUT/'phone-library-3d.png'));assert not errs,errs;b.close();print('acting checks passed')
finally:server.terminate()
