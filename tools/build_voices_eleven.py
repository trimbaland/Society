"""Speaks a story with ElevenLabs v4: The Valuation whole, or the lines of The Invitation that its first recording lacks.
The household has the voices named in src/cast.js.

Usage:  python3 tools/build_voices_eleven.py check              balance and which cast voices this account may use. Costs nothing.
        python3 tools/build_voices_eleven.py sample STORY       one line for each character, to .voices/cast-sample.mp3
        python3 tools/build_voices_eleven.py story STORY        every line, then assets/audio and story/<STORY>-voices.js
STORY is invitation, valuation or entertainment.
Set LIMIT to the most characters one run may buy (default 1500). This costs money. The account key is never read or kept here:
it must be added to requests for api.elevenlabs.io outside this program, as a header named xi-api-key.
Clips are kept in .voices/, so a line is only bought once unless its words or voice change."""
import hashlib,json,os,pathlib,re,subprocess,sys,threading,urllib.error,urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from build_voices import KEEP,R,mark,plain
API='https://api.elevenlabs.io/v1/';MODEL='eleven_v4';LIMIT=int(os.environ.get('LIMIT','1500'));spent=0;TILL=threading.Lock();LOUD=-20
FREE={'entertainment':{'narrator','thomas'}} # parts that keep the voices they already have, cut from the present recording
CAST={k:v for k,v in re.findall(r"(\w+):\{id:'(\w+)'",(R/'src/cast.js').read_text())}
NELL='8XoxFGcVDUidEmTAvZu7' # Emma: her thoughts are the narrator of The Valuation
# pack in story/index.js, file to write, and lines to sample: a key, or a character for their longest line under 170 characters
STORIES={'invitation':('story','Invitation-Voices-3.mp3',['thomas_confides.b0','hale','margaret','lord','james','vivienne','narrator']),
  'valuation':('valuation','Valuation-Voices-3.mp3',['val_charlotte.cleaned.0','val_ladder.three.0','val_candle.hear.0','val_arrival.initial.0','val_charlotte.temper.0','val_dinner.chairs.0','val_dinner.people.0']),
  'entertainment':('entertainment','Entertainment-Voices-3.mp3',[])}
# Lines that came out wrong as written, and what to send instead. These are only for the ear: captions keep the script's words.
AGAIN={'thomas_terms.b1':('It is not that I am timid.','It is not that I am... timid.'),'james_war.now.0':('Vale','Vail'),'end_villain.b2':('Vale','Vail'),'will_entry.b0':('Vale','Vail'),'val_father.silent.1':('Mr Dunmore','Mister Dunmore'),'ent_arrival.b0':('Mr Tremble','Mister Tremble'),'ent_letter.polite.1':('Mr Tremble','Mister Tremble')}
def say(key,text):return plain(text).replace(*AGAIN[key]) if key in AGAIN else plain(text)
def call(path,body=None):
    q=urllib.request.Request(API+path,data=json.dumps(body).encode() if body else None,headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(q,timeout=180) as r:return r.read(),dict((k.lower(),v) for k,v in r.headers.items())
    except urllib.error.HTTPError as e:raise SystemExit(f'ElevenLabs said {e.code}: {e.read()[:400].decode(errors="replace")}')
def lines(story='invitation'):
    js="""Promise.all([import('./story/index.js'),import('./src/voices.js')]).then(([{PACKS},{CUES}])=>{const v=PACKS[%s],o=[];for(const [id,n] of Object.entries(v.NODES)){const x=v.SCRIPT[id];x.before.forEach((b,i)=>o.push([id+'.b'+i,b.who,b.text]));o.push([id,n.speaker,n.line]);for(const [c,l] of Object.entries(x.replies))l.forEach((b,i)=>o.push([`${id}.${c}.${i}`,b.who,b.text]));}console.log(JSON.stringify(o.filter(l=>v!==PACKS.story||!CUES[l[0]])));})"""%json.dumps(STORIES[story][0])
    return json.loads(subprocess.run(['node','-e',js],cwd=R,check=True,capture_output=True,text=True).stdout)
def clip(key,who,text):return KEEP/('eleven-'+hashlib.sha256(json.dumps([say(key,text),CAST[who],MODEL]+([LOUD] if LOUD!=-20 else [])).encode()).hexdigest()[:16]+'.mp3')
def speak(key,who,text):
    global spent
    f=clip(key,who,text)
    if f.exists():return f
    src=f.with_suffix('.raw.mp3');h={'character-cost':'nothing: already bought'}
    if not src.exists():
        with TILL:
            if spent+len(text)>LIMIT:raise SystemExit(f'Stopped at {spent} characters: LIMIT is {LIMIT}')
            spent+=len(text)
        raw,h=call(f'text-to-speech/{CAST[who]}?output_format=mp3_44100_128',{'text':say(key,text),'model_id':MODEL,'language_code':'en'});src.write_bytes(raw)
    tmp=f.with_suffix('.part.mp3');quiet='silenceremove=start_periods=1:start_threshold=-50dB'
    subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-af',f'{quiet},areverse,{quiet},areverse,loudnorm=I={LOUD}:TP=-2:LRA=9,aresample=44100,apad=pad_dur=0.1','-ac','1','-c:a','libmp3lame','-b:a','64k','-write_xing','0','-id3v2_version','0',tmp],check=True)
    tmp.rename(f);print(key,who,len(text),'characters; charged',h.get('character-cost','not stated'),flush=True);return f
def check():
    s=json.loads(call('user/subscription')[0]);print({k:v for k,v in s.items() if isinstance(v,(str,int,float,bool)) and 'invoice' not in k})
    for who,v in CAST.items():
        try:d=json.loads(call('voices/'+v)[0]);print(who,d.get('name'),d.get('category'),d.get('labels'))
        except SystemExit as e:print(who,v,e)
def kept(story,all):
    if story not in FREE:return {}
    js=f"import('./story/{story}-voices.js').then(m=>console.log(JSON.stringify(m.{story.upper()}_VOICES)))"
    now=json.loads(subprocess.run(['node','-e',js],cwd=R,check=True,capture_output=True,text=True).stdout);tape=(R/'assets/audio'/now['file']).read_bytes();o={}
    for key,who,text in all:
        if who not in FREE[story]:continue
        a,n,m=now['lines'][key]
        if m!=mark(who,text):raise SystemExit('The words changed since the free voice spoke them: '+key)
        o[key]=tape[a:a+n]
    return o
def main(mode,story='invitation'):
    global LOUD
    if mode=='check':return check()
    if story=='valuation':CAST['narrator']=NELL
    if story=='entertainment':LOUD=-18 # as loud as the free voices beside them
    all=lines(story);name=STORIES[story][1];old=kept(story,all)
    if mode=='sample':
        pick=[next(l for l in all if l[0]==s) if '.' in s else max((l for l in all if l[1]==s and len(l[2])<170),key=lambda l:len(l[2])) for s in STORIES[story][2]]
        fs=[speak(*l) for l in pick];(KEEP/'cast-sample.mp3').write_bytes(b''.join(f.read_bytes() for f in fs));print(spent,'characters');return
    with ThreadPoolExecutor(3) as ex:list(ex.map(lambda l:speak(*l),[l for l in all if l[0] not in old])) # three at once is this plan's limit
    tape=b'';at={}
    for l in all:b=old[l[0]] if l[0] in old else speak(*l).read_bytes();at[l[0]]=[len(tape),len(b),mark(l[1],l[2])];tape+=b
    (R/'assets/audio'/name).write_bytes(tape);rows=',\n'.join(f'  {json.dumps(k)}:{json.dumps(v,separators=(",",":"))}' for k,v in at.items())
    (R/f'story/{story}-voices.js').write_text(f'// Made by tools/build_voices_eleven.py. Do not edit: run it again after changing a line.\nexport const {story.upper()}_VOICES=Object.freeze({{file:{name!r},bytes:{len(tape)},lines:{{\n{rows}\n}}}});\n')
    print(len(at),'lines',round(len(tape)/1e6,1),'MB;',spent,'characters bought')
if __name__=='__main__':main(*sys.argv[1:3])
