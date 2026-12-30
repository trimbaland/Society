"""Plays the real VR code path with a simulated headset and hands. NOT evidence of comfort, tracking or speed."""
import json,os,pathlib,subprocess,sys,time,urllib.request
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True);PORT=int(os.environ.get('SOCIETY_PORT',8766))
SITE=pathlib.Path(os.environ.get('SOCIETY_SITE') or ROOT).resolve()  # e.g. the output of build_quest_test.py
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=SITE,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url=f'http://127.0.0.1:{PORT}/library.html'
report={'runtime':'Simulated WebXR session in desktop Chromium','physical_quest':'NOT RUN','checks':[],'measured':{}}
def check(name,ok,detail=None):
    report['checks'].append({'name':name,'passed':bool(ok),**({'detail':detail} if detail is not None else {})})
try:
    for _ in range(50):
        try:urllib.request.urlopen(url,timeout=1);break
        except Exception:time.sleep(.1)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('SOCIETY_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        def visit(head=1.6,x=0,z=0):
            c=b.new_context(viewport={'width':1400,'height':900},service_workers='block');pg=c.new_page();pg.errors=[]
            pg.on('pageerror',lambda e:pg.errors.append(str(e)));pg.on('console',lambda m:pg.errors.append(m.text) if m.type=='error' else None)
            pg.add_init_script(path=str(ROOT/'tools/xr_sim.js'));pg.add_init_script('if(globalThis.xrSim)Object.assign(xrSim,{bare:true,tremor:0,dip:0})');pg.goto(url,wait_until='networkidle')
            pg.wait_for_function('window.societyQA&&societyQA.roomReady()');pg.evaluate(f'Object.assign(xrSim.head,{{y:{head},x:{x},z:{z}}})');enter(pg);return pg
        def enter(pg):
            pg.wait_for_function("document.querySelector('#xr-button').textContent==='Enter hands-only VR'&&!document.querySelector('#xr-button').disabled")
            pg.locator('#xr-button').click();pg.wait_for_function("document.querySelector('#xr-button').textContent==='Exit VR'");pg.evaluate('xrSim.step(3)')
        xr=lambda pg:pg.evaluate('societyQA.getXR()')
        st=lambda pg:pg.evaluate('societyQA.getState()')
        def press(pg,hand,suffix,near=False):
            t=xr(pg);key=next((k for k in t['targets'] if k.endswith(suffix)),None);assert key,(suffix,list(t['targets']))
            return pg.evaluate('([h,p,n])=>xrSim.pinch(h,p,n)',[hand,t['targets'][key],near])
        def shot(pg,name):
            data=pg.evaluate("""()=>{xrSim.draw=true;xrSim.step(1);xrSim.draw=false;return document.querySelector('#view canvas').toDataURL('image/jpeg',.92)}""")
            import base64;(OUT/name).write_bytes(base64.b64decode(data.split(',')[1]))
        # 1. The complete excerpt, each hand alone, standing and seated, off-centre in the real room.
        for hand,head,where in [('right',1.62,(.3,-.2)),('left',1.62,(-.25,.4)),('right',1.15,(0,0)),('left',1.15,(.4,.1))]:
            label=f"{hand} hand, {'standing' if head>1.4 else 'seated'}";pg=visit(head,*where)
            if hand=='right' and head>1.4:
                req=pg.evaluate('xrSim.requested');check('Session asks for hands and floor only, no controllers',req=={'requiredFeatures':['local-floor','hand-tracking']})
                shot(pg,'xr-stereo-doorway.jpg')
            s=xr(pg);check(f'Player starts at the doorway spot ({label})',abs(s['head'][0])<.01 and abs(s['head'][2]-2.55)<.01)
            check(f'Both-hand drawing follows tracking ({label})',xr(pg)['gloves']=={'left':False,'right':False})
            hidden={}
            for choice in [':inspect',':read',':promise',':return',':ledger']:
                h=xr(pg)['hidden'];hidden.update({choice:h} if h else {});press(pg,hand,choice)
            check(f'Whole excerpt completes ({label})',st(pg)['node']=='library_payoff',st(pg)['node'])
            check(f'No button is hidden by furniture at the doorway ({label})',not hidden,hidden)
            check(f'Tracked hand is drawn and the other is not ({label})',xr(pg)['gloves']=={hand:True,('left' if hand=='right' else 'right'):False},xr(pg)['gloves'])
            pg.wait_for_function('societyQA.getXR().voice.ready');check(f'Recorded line follows the story ({label})',xr(pg)['voice']['last']=='library_payoff',xr(pg)['voice'])
            press(pg,hand,'system:journal');check(f'Notebook opens ({label})',xr(pg)['mode']=='journal')
            t=xr(pg)['telemetry'];check(f'Only the intended releases are counted ({label})',t['hands'][hand]['releases']==6 and t['lateIntervals']==0,t)
            check(f'No script errors ({label})',not pg.errors,pg.errors);pg.context.close()
        # 2. Desk: fade travel, reachable letter, near pinch.
        for head,label in [(1.62,'standing'),(1.15,'seated')]:
            pg=visit(head);press(pg,'right','system:move');check(f'Fade travel starts ({label})',xr(pg)['travelling']);pg.evaluate('xrSim.step(40)');s=xr(pg)
            check(f'Arrives at the desk ({label})',s['spot']=='desk' and not s['travelling'] and abs(s['head'][0]+.2)<.01 and abs(s['head'][2]-.69)<.01)
            check(f'No button is hidden by furniture at the desk ({label})',not s['hidden'],s['hidden'])
            shot(pg,f'xr-stereo-desk-{label}.jpg');reach=pg.evaluate('p=>xrSim.pinch("left",p,true)',s['letter']);report['measured'][f'letter_reach_m_{label}']=round(reach,3)
            check(f'Letter opens by near pinch ({label})',st(pg)['node']=='letter_read');check(f'Letter within a relaxed 0.75 m of the head when seated' if label=='seated' else 'Standing reach recorded',reach<.75 or label=='standing',reach)
            pg.evaluate("xrSim.drop('left')");shot(pg,f'xr-stereo-letter-{label}.jpg');check(f'Evidence choices unobstructed at the desk ({label})',not xr(pg)['hidden'],xr(pg)['hidden'])
            pg.context.close()
        # 2b. Thomas: his mouth follows his own recorded lines only, he turns to the player, and his hands move.
        pg=visit();pg.wait_for_function('societyQA.getXR().voice.ready');him=lambda:pg.evaluate('societyQA.getThomas()')
        # The recording plays in real time, so the simulated headset is stepped beside it.
        loudest=lambda:pg.evaluate("async()=>{let m=0;for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,25));xrSim.step(2);m=Math.max(m,societyQA.getThomas().mouth);}return m}")
        m=loudest();check('Mouth opens while his line plays',m>.35,m);door=him()
        press(pg,'right','system:move');pg.evaluate("xrSim.drop('right');xrSim.step(200)");desk=him()
        check('He turns to face the player at the desk',abs(door['facing']+.287)<.02 and abs(desk['facing']+.68)<.06,[door['facing'],desk['facing']])
        press(pg,'right',':ask_first');pg.evaluate("xrSim.drop('right');xrSim.step(200)");after=him()
        check('His hands move when the scene changes',all(sum((a-b)**2 for a,b in zip(p,q))**.5>.1 for p,q in zip(desk['hands'],after['hands'])),[desk['hands'],after['hands']])
        pg.evaluate('xrSim.head.yaw=-.6');shot(pg,'xr-thomas-desk.jpg');check('No script errors with Thomas',not pg.errors,pg.errors)
        pg.context.close();pg=visit();pg.wait_for_function('societyQA.getXR().voice.ready');press(pg,'right',':inspect');pg.evaluate("xrSim.drop('right');xrSim.step(60)")
        m=loudest();check('Mouth stays shut while Arthur reads',xr(pg)['voice']['playing']=='letter_read' and m<.02,m);pg.context.close()
        # 3. Nothing may advance the story by accident.
        pg=visit();t=xr(pg)['targets'];ins=next(v for k,v in t.items() if k.endswith(':inspect'));dec=next(v for k,v in t.items() if k.endswith(':decline'))
        run=lambda js:pg.evaluate(js,[ins,dec])
        run("([a])=>{xrSim.aim('right',a);xrSim.step(16);xrSim.aim('right',a,.015);xrSim.step(4);xrSim.drop('right');xrSim.step(5);xrSim.aim('right',a,.015);xrSim.step(10);xrSim.aim('right',a);xrSim.step(3)}")
        check('Tracking loss mid-pinch does nothing',st(pg)['revision']==0)
        run("([a,b])=>{xrSim.step(16);xrSim.aim('right',a,.015);xrSim.step(5);xrSim.aim('right',b,.015);xrSim.step(5);xrSim.aim('right',b);xrSim.step(3)}")
        check('Sliding to another choice cancels',st(pg)['revision']==0)
        run("([a])=>{xrSim.drop('right');xrSim.step(2);xrSim.aim('right',a);xrSim.step(3);xrSim.aim('right',a,.015);xrSim.step(3);xrSim.aim('right',a);xrSim.step(3)}")
        check('A twitch too quick to be deliberate is ignored',st(pg)['revision']==0)
        run("([a,b])=>{for(const h of ['left','right'])xrSim.drop(h);xrSim.step(2);xrSim.aim('left',a);xrSim.aim('right',a);xrSim.step(16);xrSim.aim('left',a,.015);xrSim.aim('right',a,.015);xrSim.step(5);xrSim.aim('left',a);xrSim.aim('right',a);xrSim.step(3)}")
        check('Both hands pinching together count once',st(pg)['revision']==1,st(pg)['revision'])
        # 4. Reposition, viewer loss, exit and resume.
        before=xr(pg);pg.evaluate("for(const h of ['left','right'])xrSim.drop(h);xrSim.step(2)");press(pg,'right','system:recenter');pg.evaluate('xrSim.head.yaw=.5;xrSim.step(2)');after=xr(pg)
        check('Reposition never moves the player',before['rig']==after['rig'])
        pg.evaluate('xrSim.tracked=false;xrSim.step(10);xrSim.tracked=true;xrSim.step(5)');check('Losing the headset pose is survivable',xr(pg)['telemetry']['poseMissing']==10)
        node=st(pg)['node'];pg.evaluate('xrSim.session.end()');pg.wait_for_function("document.querySelector('#xr-button').textContent==='Enter hands-only VR'")
        pg.evaluate('Object.assign(xrSim.head,{yaw:0})');enter(pg);check('Leaving and re-entering VR keeps the story place',st(pg)['node']==node and xr(pg) is not None)
        press(pg,'left','system:exit');pg.wait_for_function("document.querySelector('#xr-button').textContent==='Enter hands-only VR'");check('Exit VR button works by hand',True)
        # 4b. No hands yet, the system palm gesture, and the headset's own recentre button.
        pg.context.close();pg=visit();check('No warning before the hands have had time to appear',not xr(pg)['handsMissing']);pg.evaluate('xrSim.step(200)')
        check('Panel asks for hands when none are seen',xr(pg)['handsMissing']);shot(pg,'xr-no-hands.jpg')
        t=xr(pg)['targets'];ins=next(v for k,v in t.items() if k.endswith(':inspect'))
        pg.evaluate("p=>{xrSim.palmIn=true;xrSim.pinch('right',p);xrSim.palmIn=false;xrSim.drop('right');xrSim.step(2)}",ins)
        check('Pinching with the palm turned inward selects nothing',st(pg)['revision']==0 and not xr(pg)['handsMissing'])
        pg.evaluate("p=>{xrSim.aim('right',p);xrSim.step(16)}",ins);shot(pg,'xr-hand-pointing.jpg');pg.evaluate("xrSim.drop('right');xrSim.step(2)")
        pg.evaluate("Object.assign(xrSim.head,{x:.8,z:-.6});xrSim.space.dispatchEvent(new Event('reset'));xrSim.step(3)");s=xr(pg)
        check('Recentring returns the player to their place',abs(s['head'][0])<.01 and abs(s['head'][2]-2.55)<.01,s['head'])
        pg.evaluate('xrSim.session.end()');pg.wait_for_function("document.querySelector('#xr-button').textContent==='Enter hands-only VR'")
        # 5. Quality controller responds to sustained slowness and stays inside its cap.
        enter(pg);pg.evaluate('xrSim.step(180);xrSim.step(330,27.8)');q=pg.evaluate('societyQA.getQuestQuality()')
        check('Sustained slow frames raise foveation within its cap',q['requestedFoveation']==.25 and q['reportedFoveation']==.25,q)
        check('No script errors in the recovery run',not pg.errors,pg.errors)
        b.close()
finally:
    server.terminate();(OUT/'xr-report.json').write_text(json.dumps(report,indent=2))
bad=[c for c in report['checks'] if not c['passed']]
print(json.dumps({'passed':len(report['checks'])-len(bad),'failed':bad,'measured':report['measured']},indent=1));sys.exit(bool(bad))
