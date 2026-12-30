"""Speaks every line of The Valuation with Kokoro-82M, a free, open speech model (Apache 2.0), on this computer.

Usage:  pip install kokoro-onnx soundfile   (and ffmpeg)
        python3 tools/build_voices.py kokoro-v1.0.onnx voices-v1.0.bin
Both model files: github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0. Nothing is sent anywhere and nothing costs
money. Writes assets/audio/Valuation-Voices.mp3 (separate clips, end to end) and story/valuation-voices.js (where each starts).
Clips are kept in .voices/, so after a change of words only the changed lines are spoken again."""
import hashlib,json,pathlib,re,subprocess,sys
R=pathlib.Path(__file__).resolve().parents[1];KEEP=R/'.voices';KEEP.mkdir(exist_ok=True);NAME='Valuation-Voices.mp3'
# voices mixed by weight; speed; pitch (1 is as recorded, lower is older); accent
CAST={'margaret':({'bf_emma':1},.93,.94,'en-gb'),'hale':({'bf_isabella':1},.94,.96,'en-gb'),'vivienne':({'af_bella':.7,'af_nicole':.3},1.0,1.02,'en-us'),
  'lord':({'bm_george':1},.88,.90,'en-gb'),'james':({'bm_fable':.6,'bm_lewis':.4},1.0,1.0,'en-gb'),'thomas':({'bm_daniel':1},.93,1.07,'en-gb'),
  'narrator':({'af_heart':.65,'bf_emma':.35},.95,1.03,'en-gb')}
def lines():
    js="""import('./story/valuation.js').then(({VALUATION:v})=>{const o=[];for(const [id,n] of Object.entries(v.NODES)){const x=v.SCRIPT[id];x.before.forEach((b,i)=>o.push([id+'.b'+i,b.who,b.text]));o.push([id,n.speaker,n.line]);for(const [c,l] of Object.entries(x.replies))l.forEach((b,i)=>o.push([`${id}.${c}.${i}`,b.who,b.text]));}console.log(JSON.stringify(o));})"""
    return json.loads(subprocess.run(['node','-e',js],cwd=R,check=True,capture_output=True,text=True).stdout)
def plain(t):
    # Dates and marks as they are said aloud.
    for a,b in {'“':'"','”':'"','’':"'",'…':'...','1911':'nineteen eleven','1916':'nineteen sixteen','1919':'nineteen nineteen','1909':'nineteen oh nine','1899':'eighteen ninety-nine','E. Hale':'E Hale','N. Farrow':'N Farrow'}.items():t=t.replace(a,b)
    return t
mark=lambda who,text:hashlib.sha256((who+'|'+text).encode()).hexdigest()[:8]
def main(model,styles):
    import numpy as np,soundfile as sf
    from kokoro_onnx import Kokoro
    k=None;tape=b'';at={}
    for key,who,text in lines():
        mix,speed,pitch,accent=CAST[who];f=KEEP/(hashlib.sha256(json.dumps([who,plain(text),CAST[who]]).encode()).hexdigest()[:16]+'.mp3')
        if not f.exists():
            k=k or Kokoro(model,styles);style=sum(k.get_voice_style(v)*w for v,w in mix.items());a,sr=k.create(plain(text),voice=style,speed=speed/pitch,lang=accent)
            loud=np.flatnonzero(np.abs(a)>.01);a=a[max(0,loud[0]-int(.03*sr)):loud[-1]+int(.12*sr)];w=KEEP/'line.wav';sf.write(w,a,sr)
            # Lower or raise the voice, then bring every line to the same loudness.
            subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af',f'asetrate={int(sr*pitch)},aresample=44100,highpass=f=60,loudnorm=I=-18:TP=-2:LRA=9,aresample=24000','-ac','1','-c:a','libmp3lame','-b:a','48k','-write_xing','0','-id3v2_version','0',f],check=True);w.unlink();print(key,flush=True)
        b=f.read_bytes();at[key]=[len(tape),len(b),mark(who,text)];tape+=b
    (R/'assets/audio'/NAME).write_bytes(tape)
    rows=',\n'.join(f'  {json.dumps(n)}:{json.dumps(v,separators=(",",":"))}' for n,v in at.items())
    (R/'story/valuation-voices.js').write_text(f'// Made by tools/build_voices.py. Do not edit: run it again after changing a line.\nexport const VALUATION_VOICES=Object.freeze({{file:{NAME!r},bytes:{len(tape)},lines:{{\n{rows}\n}}}});\n')
    print(len(at),'lines',round(len(tape)/1e6,1),'MB')
if __name__=='__main__':main(*sys.argv[1:3])
