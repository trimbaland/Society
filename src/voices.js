// The cast recording: one file, one passage per story node. Bundled when present; until then the
// player can add the file once and it is kept on the device.
import {audioContext} from './ambience.js';
export const CUES=Object.freeze({arrival:[0,9.09],dinner:[10.29,7.647],after_dinner:[19.137,6.847],letter_entry:[27.184,7.524],letter_read:[35.908,10.42],thomas_confides:[47.528,10.606],thomas_terms:[59.334,8.738],letter_refused:[69.273,5.324],hale_library:[75.797,8.286],library_payoff:[85.283,8.738],will_entry:[95.221,7.151],will_records:[103.571,5.29],james_private:[110.062,7.675],vivienne_terrace:[118.937,10.927],night_entry:[131.064,6.671],night_private:[138.936,7.618],sunday:[147.754,6.482],end_guest:[155.436,14.512],end_villain:[171.148,12.533],end_hybrid:[184.881,14.751],end_unresolved:[200.832,12.933]});
const BUNDLED=false; // true once assets/audio/Society-Voices.mp3 ships with the build
const TOTAL=213.8,store=(mode,fn)=>new Promise((ok,no)=>{const q=indexedDB.open('society',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onerror=()=>no(q.error);q.onsuccess=()=>{const r=fn(q.result.transaction('files',mode).objectStore('files'));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);};});
export function createVoices(){
  let raw=null,buffer=null,node=null,meter=null,data=null,muted=false;
  async function find(){
    if(BUNDLED)try{const r=await fetch('./assets/audio/Society-Voices.mp3');if(r.ok&&!/html/.test(r.headers.get('content-type')??'')){raw=await r.arrayBuffer();return true;}}catch{}
    try{raw=await store('readonly',s=>s.get('voices'))??null;}catch{}return Boolean(raw);
  }
  async function decode(){const c=audioContext();if(!raw||!c)return false;if(!buffer)try{buffer=await c.decodeAudioData(raw.slice(0));}catch{return false;}return true;}
  return {
    find,get ready(){return Boolean(raw);},get muted(){return muted;},set muted(v){muted=v;if(v)this.stop();},prepare:decode,
    async add(file){const c=audioContext();c?.resume?.();const next=await file.arrayBuffer();let b;try{b=await c.decodeAudioData(next.slice(0));}catch{throw Error('That file could not be read as audio.');}if(Math.abs(b.duration-TOTAL)>4)throw Error('That does not look like Society-Voices.mp3.');raw=next;buffer=b;try{await store('readwrite',s=>s.put(next,'voices'));}catch{}},
    // Returns the passage length in seconds, or 0 if nothing can play.
    play(id){this.stop();const c=audioContext(),cue=CUES[id];if(!buffer||muted||!c||!cue)return 0;c.resume?.();node=c.createBufferSource();node.buffer=buffer;meter=c.createAnalyser();meter.fftSize=512;data=new Float32Array(512);node.connect(meter).connect(c.destination);node.start(0,cue[0],cue[1]);const mine=node;node.onended=()=>{if(node===mine){node=null;meter=null;}};return cue[1];},
    stop(){try{node?.stop();}catch{}node=null;meter=null;},
    level(){if(!meter)return null;meter.getFloatTimeDomainData(data);let s=0;for(const v of data)s+=v*v;return Math.min(1,Math.max(0,Math.sqrt(s/data.length)*7.5-.06));}
  };
}
