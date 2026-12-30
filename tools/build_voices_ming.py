"""Speaks every line of a story with Ming-3.0-tts-0.5B, a free, open speech model (MIT), on this computer.

Usage:  python tools/build_voices_ming.py STORY REPO MODEL [part/of]     STORY is valuation, entertainment or invitation
REPO is a clone of github.com/inclusionAI/Ming-3.0-tts with its requirements installed. MODEL is a folder holding the files of
huggingface.co/inclusionAI/Ming-3.0-tts-0.5B. Nothing is sent anywhere and nothing costs money. It works without a graphics
card, at about two seconds for each second of speech when every core is busy. 1/4 to 4/4 each speak every fourth line, so that four
runs can share the work;
the last run, with no part, joins the clips. Writes assets/audio/<Story>-Voices-2.mp3 and story/<story>-voices.js.

The Invitation has an earlier cast recording, which stays: only the lines it lacks are spoken, by the free voices measured to be
nearest to that cast.

Each part copies a short reference clip in tools/voices/. All of them were made by speech models (Kokoro-82M, or Ming from
a written description), so no real person's voice is copied. Clips are kept in .voices/, so only changed lines are spoken again."""
import hashlib,json,os,pathlib,subprocess,sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from build_voices import KEEP,R,mark,plain
# reference clip; the words in it; how to act, where that helped
CAST={'margaret':('margaret','There. It is astonishing how small it becomes when somebody has said it. I shall tell Mrs Hale that you are to have the good marmalade.',None),
  'hale':('hale','He has told you about Caroline, miss. He tells everybody, one at a time, and asks them not to mention it. There are nine of us now, below stairs.',None),
  'vivienne':('vivienne','Well, this one did. You can see it. He got bored with the sleeves by the third one, but he was always careful of her hands.',None),
  'lord':('lord','Charlotte. Or it may have been Augusta. She threw an inkwell at a bishop. I used to be able to see it in her face.','Speak slowly and wistfully, an old man struggling to remember.'),
  'james':('james','They did not like to tell me. No. I expect that I should have been charming about it, and done nothing. God. He brings me my shaving water.','Speak like a weary, wry British officer hiding his grief, with dry humour and pauses.'),
  'thomas':('thomas','I am certain, miss. I have known those three backs for two years. It is only the fronts that I am not supposed to have an opinion on.',None),
  'nell':('nell','He put a robin on everything. It was on the paper round my sandwiches, every day until I was fifteen. I had thought that it was only for me.',None),
  'olivant':('olivant','I had thought that it was only for me. Well. It is astonishing what a man will agree to, if he is asked nicely, and there is a fire in the room.',None)}
# The Invitation's own voices, chosen by speaker likeness to its cast recording. The narrator is Arthur Vale.
INVITATION={'margaret':('invitation-margaret','You have had a busy day. The library, the study, the terrace. You have seen more of my house since breakfast than Miss Lang will in a year.',None),
  'hale':('invitation-hale','His lordship signs whatever is put in front of him. In March, I put your report beside his egg. By the Friday, inviting you was his own idea.',None),
  'vivienne':('invitation-vivienne','My father makes plumbing. Half of Chicago washes its hands because of him. He wanted a title in the family, and I wanted to see whether I could stand one.',None),
  'lord':('invitation-lord','Forty years I have sat in this chair, and signed what was put in front of me. It is extraordinary how much harm a man can do sitting down.',CAST['lord'][2]),
  'james':('invitation-james','She told you, then. I can see that she did. People come out of that room looking as though they had been thanked for something dreadful.',CAST['james'][2]),
  'thomas':('invitation-thomas','They let him go at Christmas. No character, and no reason given. He went from door to door for two years, and every door had already heard.',None),
  'narrator':('invitation-arthur','When she had gone, I stood at the window for some time. Below, a gardener was straightening a border that was already straight.',None)}
TELLER={'valuation':'nell','entertainment':'olivant'} # whose thoughts the narrator speaks
YEARS={'1917':'nineteen seventeen','1889':'eighteen eighty-nine','1902':'nineteen oh two'}
def lines(story):
    if story=='invitation': # leave out what the cast has recorded
        js="import('./src/voices.js').then(v=>console.log(JSON.stringify(Object.keys(v.CUES))))"
        cast=json.loads(subprocess.run(['node','-e',js],cwd=R,check=True,capture_output=True,text=True).stdout);return [x for x in lines('story') if x[0] not in cast]
    js="import('./story/index.js').then(({PACKS})=>{const v=PACKS[%s],o=[];for(const [id,n] of Object.entries(v.NODES)){const x=v.SCRIPT[id];x.before.forEach((b,i)=>o.push([id+'.b'+i,b.who,b.text]));o.push([id,n.speaker,n.line]);for(const [c,l] of Object.entries(x.replies))l.forEach((b,i)=>o.push([`${id}.${c}.${i}`,b.who,b.text]));}console.log(JSON.stringify(o));})"%json.dumps(story)
    return json.loads(subprocess.run(['node','-e',js],cwd=R,check=True,capture_output=True,text=True).stdout)
def say(t):
    t=plain(t)
    for a,b in YEARS.items():t=t.replace(a,b)
    return t
def clip(story,who,text):
    c=INVITATION[who] if story=='invitation' else CAST[TELLER[story] if who=='narrator' else who];return c,KEEP/('ming-'+hashlib.sha256(json.dumps([say(text),c]).encode()).hexdigest()[:16]+'.mp3')
class Ming:
    def __init__(self,repo,model,share=2):
        sys.path.insert(0,str(pathlib.Path(repo).resolve()));import torch;self.torch=torch;torch.set_num_threads(max(1,(os.cpu_count() or 2)//share));self.gpu=torch.cuda.is_available()
        if not self.gpu: # the model's own code asks for a graphics card by name
            real=torch.autocast;torch.autocast=lambda device_type=None,**k:real(device_type='cpu',**k)
        from ming_tts import MingTTS
        self.m=MingTTS(model,device='cuda:0' if self.gpu else 'cpu',text_normalization=False)
    def speak(self,c,text,f,seeds=(1,2,3)):
        ref,said,act=c;words=len(text.split());best=None;wav=KEEP/f'{f.stem}.wav';src=KEEP/f'ref-{ref}-{os.getpid()}.wav'
        if not src.exists():subprocess.run(['ffmpeg','-v','error','-y','-i',R/'tools/voices'/(ref+'.mp3'),src],check=True)
        for seed in seeds: # a take that is far too fast or slow has usually dropped or repeated words
            self.torch.manual_seed(seed);a=self.m.synthesize(task='FREEFORM' if act else 'TTS',language_id='English',text=text,instruction=act,prompt_wav_path=str(src),prompt_text=said,use_spk_emb=True,raw_text=True,max_decode_steps=60+words*8)
            pace=words/(a.shape[-1]/self.m.sample_rate);off=max(1.7-pace,pace-5.6,0)
            if best is None or off<best[0]:best=(off,a)
            if off==0:break
        import soundfile as sf
        sf.write(wav,best[1].squeeze().float().cpu().numpy(),self.m.sample_rate);tmp=f.with_suffix('.part.mp3')
        quiet='silenceremove=start_periods=1:start_threshold=-45dB'
        subprocess.run(['ffmpeg','-v','error','-y','-i',wav,'-af',f'{quiet},areverse,{quiet},areverse,highpass=f=60,loudnorm=I=-18:TP=-2:LRA=9,aresample=24000,apad=pad_dur=0.1','-ac','1','-c:a','libmp3lame','-b:a','48k','-write_xing','0','-id3v2_version','0',tmp],check=True);wav.unlink();tmp.rename(f)
def main(story,repo,model,part=None):
    n,of=map(int,part.split('/')) if part else (1,1);m=None;all=lines(story)
    for i,(key,who,text) in enumerate(all):
        c,f=clip(story,who,text)
        if i%of==n-1 and not f.exists():m=m or Ming(repo,model,max(2,of));m.speak(c,say(text),f);print(i+1,key,flush=True)
    if part:return
    tape=b'';at={};name=story.capitalize()+'-Voices-2.mp3'
    for key,who,text in all:b=clip(story,who,text)[1].read_bytes();at[key]=[len(tape),len(b),mark(who,text)];tape+=b
    (R/'assets/audio'/name).write_bytes(tape);rows=',\n'.join(f'  {json.dumps(k)}:{json.dumps(v,separators=(",",":"))}' for k,v in at.items())
    (R/f'story/{story}-voices.js').write_text(f'// Made by tools/build_voices_ming.py. Do not edit: run it again after changing a line.\nexport const {story.upper()}_VOICES=Object.freeze({{file:{name!r},bytes:{len(tape)},lines:{{\n{rows}\n}}}});\n')
    print(len(at),'lines',round(len(tape)/1e6,1),'MB')
if __name__=='__main__':main(*sys.argv[1:5])
