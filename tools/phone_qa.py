"""Drives the real app on an Android emulator: a spoken line goes through Whisper and moves the story on, with nothing tapped."""
import json,pathlib,subprocess,sys,time,urllib.request
import websocket
OUT=pathlib.Path('evidence');OUT.mkdir(exist_ok=True)
def adb(*a,check=True):return subprocess.run(['adb',*a],check=check,capture_output=True,text=True).stdout
def shot(n):(OUT/n).write_bytes(subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True).stdout)
def say(text):
    subprocess.run(f"espeak-ng -v en-gb -s 150 -w /tmp/l.wav '{text.replace(chr(39),chr(8217))}' && ffmpeg -v error -y -i /tmp/l.wav -af 'volume=0.5,aresample=16000,adelay=1000,apad=pad_dur=3' -ac 1 -ar 16000 -f s16le /tmp/say.pcm",shell=True,check=True)
    adb('push','/tmp/say.pcm','/data/local/tmp/say.pcm');adb('shell','chmod 644 /data/local/tmp/say.pcm; run-as app.society sh -c "mkdir -p files; cat /data/local/tmp/say.pcm > files/say.pcm"')
adb('install','-r','-g',sys.argv[1]);adb('shell','settings put secure immersive_mode_confirmations confirmed');adb('logcat','-c');adb('shell','am','start','-n','app.society/.MainActivity')
def attach():
    """Connect to the page of the running app, and say which process it belongs to."""
    last='the app is not running'
    for _ in range(60):
        pid=adb('shell','pidof','app.society',check=False).strip()
        if pid:
            adb('forward','tcp:9333',f'localabstract:webview_devtools_remote_{pid}')
            try:
                page=[t for t in json.load(urllib.request.urlopen('http://127.0.0.1:9333/json',timeout=5)) if 'society.local' in t['url']][0]
                return websocket.create_connection(page['webSocketDebuggerUrl'],timeout=120,suppress_origin=True),pid
            except Exception as e:last=e
        time.sleep(2)
    raise AssertionError(last)
sock,pid=attach()
n=0
def js(code):
    global n;n+=1;sock.send(json.dumps({'id':n,'method':'Runtime.evaluate','params':{'expression':code,'awaitPromise':True,'returnByValue':True}}))
    while True:
        r=json.loads(sock.recv())
        if r.get('id')==n:
            assert 'exceptionDetails' not in r['result'],r;return r['result']['result'].get('value')
try:
    t=time.time()
    # Just after the phone starts, Android may rebuild the app's window once, which replaces the page while it loads.
    # Follow it to the new page, but only within the same process: an app that stopped is a failure.
    moved=0
    while True:
        try:
            if js("document.documentElement?.dataset.ready")=='1':break
            assert time.time()-t<420,js("document.getElementById('load-text')?.textContent")
        except (websocket.WebSocketException,ConnectionError) as e:
            was=pid;moved+=1;assert moved<=2,('the page keeps being replaced',e);time.sleep(2);sock,pid=attach();assert pid==was,('the app stopped while loading',was,pid);print('window rebuilt by Android while loading; following it')
        time.sleep(2)
    print('ready after',round(time.time()-t),'s; Whisper supported:',js('SocietyMic.supported()'),'; WebView',js('navigator.userAgent')[-60:]);shot('phone-title.png')
    assert js('SocietyMic.supported()')
    said=[]
    js("window.lines=[];new MutationObserver(()=>{const e=document.querySelector('.said.mine .words');if(e&&lines.at(-1)!==e.textContent)lines.push(e.textContent);}).observe(document.body,{childList:true,subtree:true});document.getElementById('begin').click()")
    for turn in range(2):
        while js("ashbourne.get().phase")!='choose':
            # Put the next line in place while the characters are still talking.
            if js("ashbourne.get().phase")=='speak':js("ashbourne.skip()")
            time.sleep(.3)
            assert time.time()-t<900,js("JSON.stringify(ashbourne.get())")
        js("document.getElementById('ear').click()") # microphone off while the test recording is placed
        lines=json.loads(js("JSON.stringify([...document.querySelectorAll('.opt')].map(b=>b.textContent))"));want=lines[turn%len(lines)];node=js("ashbourne.get().node")
        fit=js("(()=>{const r=document.getElementById('mic').getBoundingClientRect();return [Math.round(r.bottom),innerHeight,innerWidth,screen.height]})()");print('microphone bottom, page height, width, screen',fit);assert fit[0]<=fit[1]-30,fit
        say(want);js("document.getElementById('ear').click()");s=time.time();shot(f'phone-listening-{turn}.png')
        while js("ashbourne.get().phase")=='choose':
            assert time.time()-s<240,('never recognised',want,js("document.getElementById('mic')?.textContent"),js("document.getElementById('note')?.textContent"));time.sleep(.25)
        got=js("lines.at(-1)");assert got and got.strip()==want.strip(),(want,got);said.append((node,want,round(time.time()-s,1)))
    got=json.loads(js("""(async()=>{const {STAND_INS}=await import('/src/standin.js'),o=[];for(const [w,v] of Object.entries(STAND_INS)){const k=w+'-test';const ok=await new Promise(r=>{const was=globalThis.societyVoice;globalThis.societyVoice=(a,b)=>{was?.(a,b);if(a===k)r(b);};SocietyMic.voice(k,'There is a dead man in clause nine.',v.lang,v.sex,v.want.join(' '),v.pitch,v.rate);setTimeout(r,40000,'late');});let n=0;if(ok===true)n=(await (await fetch('/voice/'+k+'.wav')).arrayBuffer()).byteLength;o.push([w,ok,n]);}return JSON.stringify(o)})()"""))
    print('PLACEHOLDER LINES',got);print('PLACEHOLDER VOICES',js('SocietyMic.voices()'));assert all(ok is True and n>8000 for _,ok,n in got),got
    import re;who=dict(re.findall(r'(\w+)=(en-[\w-]+)',js('SocietyMic.voices()')));print('CAST',who);women={who[k] for k in('margaret','hale','vivienne')};men={who[k] for k in('lord','james','thomas')};assert len(women)==3 and len(men)==3 and not women&men,who
    shot('phone-reply.png');print('SPOKEN, NOT TAPPED',said)
    crash=adb('logcat','-d','-b','crash');assert 'app.society' not in crash,crash[-3000:];print('PHONE TEST PASSED')
except BaseException:
    shot('phone-failed.png');import re
    print('CRASH BUFFER',adb('logcat','-d','-b','crash',check=False)[-3500:]);log=adb('logcat','-d','-b','all',check=False).split('\n')
    print('WHY',*[l[:260] for l in log if re.search(r'app\.society|lmkd|lowmemorykiller|am_kill|am_proc_died|Fatal signal|FATAL EXCEPTION|has died|render_process_gone|tombstone',l)][-60:],sep='\n');raise
