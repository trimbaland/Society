"""Begins a story on a connection that swallows every third request for a voice. Every recorded line must still be heard as it appears."""
import os,pathlib,re,sys,threading,time
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'evidence';OUT.mkdir(exist_ok=True);asked=[0]
class Line(SimpleHTTPRequestHandler):
    def __init__(self,*a):super().__init__(*a,directory=str(ROOT))
    def log_message(self,*a):pass
    def do_GET(self):
        m=re.match(r'bytes=(\d+)-(\d+)',self.headers.get('Range',''))
        if not m:return super().do_GET()
        asked[0]+=1
        if asked[0]%3==1:time.sleep(30);return
        d=pathlib.Path(self.translate_path(self.path)).read_bytes();a,b=int(m[1]),int(m[2]);part=d[a:b+1]
        self.send_response(206);self.send_header('Content-Type','audio/mpeg');self.send_header('Content-Range',f'bytes {a}-{a+len(part)-1}/{len(d)}');self.send_header('Content-Length',str(len(part)));self.end_headers();self.wfile.write(part)
server=ThreadingHTTPServer(('127.0.0.1',0),Line);server.daemon_threads=True;threading.Thread(target=server.serve_forever,daemon=True).start()
# Notes when each caption appears and when its recording is truly started, as both happen: a slow test machine can stall for a second and miss a short line.
WATCH="""window.seen=[];window.starts=[];
 const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(when,from,length){
  if(length){const d=this.buffer.getChannelData(0),r=this.buffer.sampleRate;let peak=0;for(let i=Math.floor(from*r),n=Math.min(d.length,i+length*r);i<n;i++)peak=Math.max(peak,Math.abs(d[i]));if(peak>.03&&this.context.state==='running')starts.push(performance.now());}
  return start.apply(this,arguments);};
 new MutationObserver(()=>{if(document.documentElement.dataset.ready!=='1'||ashbourne.get().phase!=='speak')return;const p=document.querySelector('.said:not(.mine) .words')?.textContent;if(p&&seen.at(-1)?.text!==p)seen.push({text:p,at:performance.now(),heard:null});}).observe(document,{subtree:true,childList:true,characterData:true});
 setInterval(()=>{const s=seen.at(-1);if(!s||s.heard!==null||!starts.length)return;s.heard=Math.max(0,starts.shift()-s.at);starts.length=0;setTimeout(()=>ashbourne.skip(),300);},30);"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('SOCIETY_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for story in ([sys.argv[sys.argv.index('--story')+1]] if '--story' in sys.argv else ('story','valuation','entertainment')):
        g=b.new_context(viewport={'width':390,'height':700},service_workers='block',reduced_motion='reduce').new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.add_init_script(WATCH)
        g.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='load');g.wait_for_function("document.documentElement.dataset.ready==='1'",timeout=90000);g.evaluate("t=>document.querySelector(`[data-tale=${t}]`).click()",story);g.wait_for_timeout(300);g.click('#begin')
        for _ in range(2):
            g.wait_for_function("ashbourne.get().phase==='choose'",timeout=60000);g.evaluate("document.querySelector('.opt').click()");g.wait_for_function("ashbourne.get().phase!=='choose'")
        g.wait_for_function("ashbourne.get().phase==='choose'",timeout=60000);seen=g.evaluate('seen');slow=[s for s in seen if s['heard'] is None or s['heard']>1500]
        assert len(seen)>4 and not slow,(story,slow,errs);assert not errs,errs;print(f'{story}: {len(seen)} lines, each heard within {max(s["heard"] for s in seen)/1000:.1f} s of appearing')
        if story=='story':
            g.reload(wait_until='load');g.wait_for_function("document.documentElement.dataset.ready==='1'",timeout=90000);g.click('#ran');g.wait_for_timeout(300);t=g.locator('#book').inner_text();assert 'How it ran' in t and 'with a voice' in t,t;g.screenshot(path=str(OUT/'how-it-ran.png'));g.click('#close-book');g.wait_for_timeout(200);g.screenshot(path=str(OUT/'title-phone.png'))
        g.context.close()
    b.close();print('VOICES IN TIME PASSED,',asked[0],'requests, one in three swallowed')
