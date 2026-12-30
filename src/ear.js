// Hands-free listening for browsers with no speech recognition of their own, such as the Quest's, and for playing in a headset.
// Vosk, a small free recogniser, runs in a worker on this device: nothing that is said leaves it. It is told which lines are
// on offer and hears everything else as noise, so talk in the room is not taken for a choice.
import {audioContext,wakeAudio} from './ambience.js';
export const EAR_MODEL='../assets/ear/english-small-1.tar.gz';
export const earPossible=()=>Boolean(globalThis.isSecureContext&&globalThis.navigator?.mediaDevices?.getUserMedia&&globalThis.AudioWorkletNode&&globalThis.WebAssembly&&globalThis.Worker);
const YEARS={1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',0:'oh'},TENS=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'],TEENS=['ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const pair=n=>n<10?YEARS[n]:n<20?TEENS[n-10]:TENS[Math.floor(n/10)]+(n%10?' '+YEARS[n%10]:'');
// A written line as the recogniser knows words: small letters, apostrophes kept, years as they are said.
export const spoken=text=>String(text).toLowerCase().replace(/[’‘]/g,"'").replace(/\b(1\d)(\d\d)\b/g,(_,a,b)=>pair(+a)+' '+(b==='00'?'hundred':(+b<10?'oh ':'')+pair(+b))).replace(/[^a-z']+/g,' ').replace(/(^|\s)'+|'+(?=\s|$)/g,'$1').replace(/\s+/g,' ').trim();
// What was heard: the known words, and how many sounds were none of them.
export function sift(text){const all=String(text??'').split(/\s+/).filter(Boolean),words=all.filter(w=>w!=='[unk]');return {text:words.join(' '),noise:all.length-words.length};}

export function createEar({onText,onState,onProgress=()=>{}}){
  let worker=null,loading=null,stream=null,tap=null,source=null,opening=null,active=false,id=0,wanted=null,hearing=false;
  const send=(m,t)=>worker.postMessage(m,t);
  function message({data:m}){
    if(!m||!active||m.recognizerId!=='r'+id)return;
    if(m.event==='partialresult'){const s=sift(m.result.partial);if((s.text||s.noise)&&!hearing){hearing=true;onState(true,'hearing');}if(s.text)onText(s.text,false,s.noise);}
    else if(m.event==='result'){hearing=false;const s=sift(m.result.text);if(active)onState(true,'listening');if(s.text&&s.text.split(' ').length>=s.noise)onText(s.text,true,s.noise);}
  }
  const load=()=>loading??=new Promise((ok,no)=>{
    worker=new Worker(new URL('./ear-worker.js',import.meta.url),{type:'module'});worker.onerror=e=>no(Error(e.message||'worker'));
    worker.onmessage=({data:m})=>{if(!m)return;
      if(m.event==='awake'){send({action:'set',key:'logLevel',value:-2});send({action:'load',modelUrl:new URL(EAR_MODEL,import.meta.url).href,wasmUrl:new URL('../vendor/vosk/vosk.wasm',import.meta.url).href});}
      else if(m.event==='progress')onProgress(m.percent);else if(m.event==='load'){worker.onmessage=message;ok();}else if(m.event==='error')no(Error(m.error));};
  }).catch(e=>{worker?.terminate();worker=loading=null;throw e;});
  // Echo cancelling is left off: asking for it can move a headset or phone to its quieter call sound. Nobody else speaks while it is the player's turn.
  const open=()=>stream?.getAudioTracks()[0]?.readyState==='live'?Promise.resolve():opening??=(async()=>{
    const s=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:true,autoGainControl:true}}),c=audioContext();wakeAudio();
    if(!tap){await c.audioWorklet.addModule(new URL('./ear-tap.js',import.meta.url));tap=new AudioWorkletNode(c,'ear-tap',{numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'});const mute=c.createGain();mute.gain.value=0;tap.connect(mute).connect(c.destination);
      tap.port.onmessage=({data})=>{if(active&&ear.made===id)send({action:'audioChunk',recognizerId:'r'+id,data,sampleRate:c.sampleRate},[data.buffer]);};}
    source?.disconnect();stream=s;source=c.createMediaStreamSource(s);source.connect(tap);s.getAudioTracks()[0].onended=()=>{if(stream===s){stream=null;if(active){active=false;onState(false,'failed');}}};
  })().finally(()=>{opening=null;});
  const ear={
    handsFree:true,get active(){return active;},
    // Ask for the microphone and fetch the recogniser. The first time downloads it; after that the device has it.
    async setup(){await open();await load();return true;},
    start(lines=[]){
      ear.stop();wanted=JSON.stringify([...new Set(lines.map(spoken).filter(Boolean)),'[unk]']);active=true;hearing=false;const mine=++id;
      open().then(()=>{if(!active||mine!==id)return;send({action:'create',recognizerId:'r'+mine,sampleRate:audioContext().sampleRate,grammar:wanted});ear.made=mine;onState(true,'listening');},e=>{if(mine===id){active=false;onState(false,e?.name==='NotAllowedError'?'denied':'failed');}});
    },
    stop(){if(ear.made===id&&ear.made)send({action:'remove',recognizerId:'r'+id});ear.made=0;active=false;wanted=null;},
    rest(){ear.stop();for(const t of stream?.getTracks()??[])t.stop();stream=null;} // the player turned the microphone off: let go of it
  };
  return ear;
}
