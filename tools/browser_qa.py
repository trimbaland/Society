"""Actual Chromium screenshots, browser smoke tests and offline regression; not Quest timings."""
import json, pathlib, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True)
PORT=8765
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url=f'http://127.0.0.1:{PORT}/'
report={'runtime':'Chromium software WebGL / desktop proxy only','physical_quest':'NOT RUN','checks':[]}
def check(name,condition):
    report['checks'].append({'name':name,'passed':bool(condition)})
    assert condition,name
try:
    for _ in range(50):
        try:urllib.request.urlopen(url,timeout=1);break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        browser=p.chromium.launch(args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        context=browser.new_context(viewport={'width':1400,'height':1000},device_scale_factor=1,service_workers='block')
        errors=[]
        page=context.new_page()
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
        page.goto(url+'library.html',wait_until='networkidle')
        page.wait_for_function('window.societyQA && societyQA.roomReady()')
        page.wait_for_timeout(500)
        metrics=page.evaluate('societyQA.getMetrics()');report['doorway_metrics']=metrics
        check('Room rendered in actual WebGL',metrics and metrics['calls']>0 and metrics['triangles']>0)
        check('Room stays under provisional desktop geometry ceiling',metrics['calls']<=115 and metrics['triangles']<=100000)
        check('Sealed letter and Thomas at start',page.evaluate('societyQA.getStaging()')=={'envelope':True,'openLetter':False,'thomas':True})
        page.locator('#view canvas').screenshot(path=str(OUT/'library-doorway.jpg'),type='jpeg',quality=92)
        page.screenshot(path=str(OUT/'library-desktop.png'),full_page=True)
        page.evaluate('societyQA.previewPanel(true)');page.wait_for_timeout(250)
        bounds=page.evaluate('societyQA.panelBounds()');report['panel_bounds']=bounds
        check('Conversation panel fully within doorway preview',bounds['left']>=-1 and bounds['right']<=1 and bounds['bottom']>=-1 and bounds['top']<=1)
        page.locator('#view canvas').screenshot(path=str(OUT/'library-panel-preview.jpg'),type='jpeg',quality=92)
        page.evaluate('societyQA.previewPanel(false)')
        page.evaluate("societyQA.qaView('reverse')");page.wait_for_timeout(250)
        page.locator('#view canvas').screenshot(path=str(OUT/'library-reverse.jpg'),type='jpeg',quality=92)
        page.evaluate("societyQA.qaView('window')");page.wait_for_timeout(250)
        page.locator('#view canvas').screenshot(path=str(OUT/'library-window.jpg'),type='jpeg',quality=92)
        page.get_by_role('button',name='Desk view').click();page.wait_for_timeout(250)
        page.locator('#view canvas').screenshot(path=str(OUT/'library-desk.jpg'),type='jpeg',quality=92)
        report['desk_metrics']=page.evaluate('societyQA.getMetrics()')
        letter_point=page.evaluate('societyQA.letterPoint()')
        frame_bounds=page.locator('#view canvas').bounding_box()
        check('Letter projects into the desk preview',frame_bounds['x']<=letter_point['x']<=frame_bounds['x']+frame_bounds['width'] and frame_bounds['y']<=letter_point['y']<=frame_bounds['y']+frame_bounds['height'])
        page.mouse.click(letter_point['x'],letter_point['y'])
        check('Actual canvas pointer on envelope enters shared node',page.evaluate('societyQA.getState().node')=='letter_read')
        check('Open letter replaces sealed envelope',page.evaluate('societyQA.getStaging()')=={'envelope':False,'openLetter':True,'thomas':True})
        check('Accessible readable evidence panel',page.locator('.evidence-paper').is_visible())
        page.locator('#view canvas').screenshot(path=str(OUT/'library-open-letter.jpg'),type='jpeg',quality=92)
        page.screenshot(path=str(OUT/'library-readable-evidence.png'),full_page=True)
        page.get_by_role('button',name='Doorway view').click();page.evaluate('societyQA.previewPanel(true)');page.wait_for_timeout(250)
        page.locator('#view canvas').screenshot(path=str(OUT/'library-letter-panel-preview.jpg'),type='jpeg',quality=92)
        page.evaluate('societyQA.previewPanel(false)')
        page.get_by_role('button',name='Read the underlined sentence again, then look at Thomas.').click()
        page.get_by_role('button',name='I can look into it, if you wish. In confidence.').click()
        page.get_by_role('button',name='I shall return your letter. It belongs with you.').click()
        page.get_by_role('button',name='Compare Thomas’s account with the ledger.').click()
        check('3D page excerpt finishes',page.evaluate('societyQA.getState().node')=='library_payoff')
        check('Returned letter and exited character hidden',page.evaluate('societyQA.getStaging()')=={'envelope':False,'openLetter':False,'thomas':False})
        page.reload(wait_until='networkidle');page.wait_for_function('window.societyQA')
        check('3D page reload retains state',page.evaluate('societyQA.getState().node')=='library_payoff')
        page.goto(url,wait_until='networkidle')
        page.get_by_role('button',name='Continue the library excerpt').click()
        check('Phone and 3D share excerpt save',page.get_by_role('heading',name='The first fracture').is_visible())
        page.get_by_role('button',name='Notebook',exact=True).click()
        check('Notebook displays corroborating evidence',page.get_by_role('heading',name='The account ledger').is_visible())
        page.get_by_role('button',name='Close').click()
        check('No desktop script or resource errors',not errors)
        # Separate visit proves the low-precision menu alternative still works.
        fallback=browser.new_context(viewport={'width':1200,'height':900},service_workers='block')
        fp=fallback.new_page();fp.goto(url+'library.html',wait_until='networkidle');fp.wait_for_function('window.societyQA && societyQA.roomReady()')
        fp.get_by_role('button',name='Inspect letter').click()
        check('Low-precision inspect button enters same node',fp.evaluate('societyQA.getState().node')=='letter_read')
        fallback.close()
        context.close()
        mobile=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
        mp=mobile.new_page();mobile_errors=[]
        mp.on('pageerror',lambda e: mobile_errors.append(str(e)))
        mp.on('console',lambda msg: mobile_errors.append(msg.text) if msg.type=='error' else None)
        mp.goto(url,wait_until='networkidle');mp.screenshot(path=str(OUT/'phone-title.png'),full_page=True)
        mp.get_by_role('button',name='Begin the weekend').click()
        mp.get_by_role('button',name='How kind. Did Lord Ashbourne ask for me particularly?').click()
        mp.get_by_role('button',name='Miss Lang, perhaps you will tell me what I have missed.').click()
        mp.get_by_role('button',name='I shall be there. Thank you, Mrs Hale.').click()
        mp.screenshot(path=str(OUT/'phone-library.png'),full_page=True)
        check('Phone story chapter 2',mp.get_by_role('heading',name='The letter at tea').is_visible())
        check('Phone layout fits viewport',mp.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        mp.get_by_role('button',name='Examine the envelope.').click()
        check('Phone readable evidence card',mp.locator('.evidence-paper').is_visible())
        mp.screenshot(path=str(OUT/'phone-letter.png'),full_page=True)
        mp.get_by_role('button',name='Read the underlined sentence again, then look at Thomas.').click()
        check('Notebook notification does not cover choices',mp.evaluate("""() => {
            const status=document.querySelector('#toast'), choice=document.querySelector('.choice');
            return status.textContent.includes('Notebook updated') &&
                status.getBoundingClientRect().bottom <= choice.getBoundingClientRect().top;
        }"""))
        mp.screenshot(path=str(OUT/'phone-evidence-notification.png'),full_page=True)
        mp.get_by_role('button',name='Notebook',exact=True).click()
        check('Phone notebook shows letter',mp.get_by_role('heading',name='The contested letter').is_visible())
        mp.screenshot(path=str(OUT/'phone-notebook.png'),full_page=True)
        mp.get_by_role('button',name='Close').click()
        mp.evaluate('navigator.serviceWorker.ready')
        mp.wait_for_function('!!navigator.serviceWorker.controller',timeout=15000)
        mobile.set_offline(True)
        mp.reload(wait_until='load')
        mp.get_by_role('button',name='Continue the weekend').click()
        check('Offline reload and resume after cached install',mp.get_by_role('heading',name='What is owed').is_visible())
        mobile.set_offline(False)
        check('No mobile script or resource errors',not mobile_errors)
        mobile.close();browser.close()
finally:
    server.terminate()
    (OUT/'browser-report.json').write_text(json.dumps(report,indent=2))
    print(json.dumps(report,indent=2))
