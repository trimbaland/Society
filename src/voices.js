// The cast recording: one file, one passage per spoken line. Bundled when present; until then the
// player can add the file once and it is kept on the device.
import {audioContext} from './ambience.js';
import {createStandIn} from './standin.js';
import {VALUATION_VOICES} from '../story/valuation-voices.js';
import {ENTERTAINMENT_VOICES} from '../story/entertainment-voices.js';
// Stories whose voices are one file of separate clips: [first byte, bytes, mark of the words spoken]. Only the clips
// about to be heard are decoded, so a long recording takes little memory. THOUGHTS is who stands in for the narrator.
const CLIPS={valuation:VALUATION_VOICES,entertainment:ENTERTAINMENT_VOICES};
const THOUGHTS={valuation:'nell',entertainment:'olivant'};
// Chapter 1 complete, plus the central line of every later scene. Lines with no passage are captioned.
export const CUES=Object.freeze({"arrival.b0":[0,4.049],"arrival.b1":[4.849,7.311],"arrival":[12.96,9.075],"arrival.ask_invite.0":[22.835,8.385],"arrival.polite.0":[32.019,7.68],"margaret_terms.b0":[40.5,11.13],"margaret_terms":[52.43,9.832],"margaret_terms.honest.0":[63.061,5.102],"margaret_terms.honest.1":[68.964,1.96],"margaret_terms.deflect.0":[71.723,4.939],"margaret_terms.travel.0":[77.462,6.263],"dinner.b0":[84.525,4.445],"dinner.b1":[89.769,3.523],"dinner.b2":[94.093,7.38],"dinner":[102.273,7.569],"dinner.james.0":[110.642,9.144],"dinner.vivienne.0":[120.587,8.897],"dinner.vivienne.1":[130.284,2.177],"dinner.vivienne.2":[133.261,3.078],"dinner.listen.0":[137.139,7.208],"dinner_lord.b0":[145.147,4.787],"dinner_lord.b1":[150.734,1.607],"dinner_lord.b2":[153.141,6.425],"dinner_lord":[160.366,4.593],"dinner_lord.small.0":[165.758,5.168],"dinner_lord.small.1":[171.726,1.405],"dinner_lord.large.0":[173.931,5.219],"dinner_lord.large.1":[179.95,4.749],"dinner_lord.soup.0":[185.499,4.795],"dinner_lord.soup.1":[191.094,4.832],"dinner_table.b0":[196.726,5.528],"dinner_table.b1":[203.054,4.044],"dinner_table.b2":[207.898,1.512],"dinner_table.b3":[210.21,2.496],"dinner_table.b4":[213.506,6.739],"dinner_table":[221.045,9.366],"dinner_table.wait.0":[231.212,5.232],"dinner_table.ask.0":[237.244,5.075],"dinner_table.ask.1":[243.119,5.419],"dinner_table.rescue.0":[249.338,5.276],"dinner_table.rescue.1":[255.414,4.662],"after_dinner.b0":[260.876,5.109],"after_dinner.b1":[266.785,5.342],"after_dinner":[272.927,6.662],"after_dinner.accept.0":[280.39,6.66],"after_dinner.neutral.0":[287.849,6.656],"letter_entry":[295.306,7.465],"letter_read":[303.571,10.298],"thomas_confides":[314.668,10.55],"thomas_terms":[326.018,8.629],"letter_refused":[335.447,5.242],"hale_library":[341.489,8.064],"library_payoff":[350.353,8.704],"will_entry":[359.857,7.063],"will_records":[367.72,5.174],"james_private":[373.693,7.574],"vivienne_terrace":[382.067,10.83],"night_entry":[393.697,6.609],"night_private":[401.107,7.557],"sunday":[409.464,6.428],"end_guest":[416.692,14.354],"end_villain":[431.846,12.435],"end_hybrid":[445.081,14.623],"end_unresolved":[460.505,12.764]});
// The first recording (central lines only) still works for anyone who has it.
export const FIRST_CUES=Object.freeze({arrival:[0,9.09],dinner:[10.29,7.647],after_dinner:[19.137,6.847],letter_entry:[27.184,7.524],letter_read:[35.908,10.42],thomas_confides:[47.528,10.606],thomas_terms:[59.334,8.738],letter_refused:[69.273,5.324],hale_library:[75.797,8.286],library_payoff:[85.283,8.738],will_entry:[95.221,7.151],will_records:[103.571,5.29],james_private:[110.062,7.675],vivienne_terrace:[118.937,10.927],night_entry:[131.064,6.671],night_private:[138.936,7.618],sunday:[147.754,6.482],end_guest:[155.436,14.512],end_villain:[171.148,12.533],end_hybrid:[184.881,14.751],end_unresolved:[200.832,12.933]});
export const RECORDINGS=[{total:474.07,cues:CUES,file:'Society-Voices-2.mp3'},{total:213.8,cues:FIRST_CUES,file:'Society-Voices.mp3'}];
export const recordingFor=seconds=>RECORDINGS.find(r=>Math.abs(r.total-seconds)<=4)??null;
const BUNDLED=true; // assets/audio/Society-Voices-2.mp3 ships with the build
const store=(mode,fn)=>new Promise((ok,no)=>{const q=indexedDB.open('society',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onerror=()=>no(q.error);q.onsuccess=()=>{const r=fn(q.result.transaction('files',mode).objectStore('files'));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);};});
export function createVoices(){
  let raw=null,buffer=null,cues={},node=null,meter=null,data=null,muted=false;
  let book=null,thoughts='narrator';const tapes=new Map(),clips=new Map();
  // Fetch a story's clips. A failure is not kept, so the next try asks again; meanwhile the stand-in speaks.
  function open(id){book=CLIPS[id]??null;thoughts=THOUGHTS[id]??'narrator';if(!book)return Promise.resolve(false);const mine=book;if(!tapes.has(mine))tapes.set(mine,fetch(new URL('../assets/audio/'+mine.file,import.meta.url)).then(async r=>{const b=r.ok?await r.arrayBuffer():null;if(b?.byteLength!==mine.bytes)throw Error('clips');return b;}).catch(()=>{tapes.delete(mine);return null;}));return tapes.get(mine).then(Boolean);}
  function clip(key){const c=audioContext(),at=book?.lines[key];if(!at||!c)return null;if(clips.has(key)){const p=clips.get(key);clips.delete(key);clips.set(key,p);return p;}
    const p=(tapes.get(book)??Promise.resolve(null)).then(t=>t?c.decodeAudioData(t.slice(at[0],at[0]+at[1])):null).catch(()=>null).then(b=>{if(!b)clips.delete(key);return b;});clips.set(key,p);while(clips.size>24)clips.delete(clips.keys().next().value);return p;}
  const teller=who=>who==='narrator'?thoughts:who;
  const standIn=createStandIn(async b=>audioContext()?.decodeAudioData(b)??null);
  // In a headset a voice comes from where its speaker stands. `from` is that place, or null for a voice in the player's head.
  let place=null;const put=(o,name,p)=>{if(o[name+'X']){o[name+'X'].value=p.x;o[name+'Y'].value=p.y;o[name+'Z'].value=p.z;}else o[name==='position'?'setPosition':'setOrientation']?.(p.x,p.y,p.z);};
  const outlet=c=>{if(!place)return c.destination;const p=c.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=1.8;p.rolloffFactor=.5;put(p,'position',place);p.connect(c.destination);return p;};
  const cueFor=key=>buffer&&!book?cues[key]:undefined;
  function sound(source,from,length){const c=audioContext();c.resume?.();node=c.createBufferSource();node.buffer=source;meter=c.createAnalyser();meter.fftSize=512;data=new Float32Array(512);node.connect(meter).connect(outlet(c));node.start(0,from,length);const mine=node;node.onended=()=>{if(node===mine){node=null;meter=null;}};return length;}
  async function find(){
    if(BUNDLED)try{const r=await fetch(new URL('../assets/audio/Society-Voices-2.mp3',import.meta.url));if(r.ok&&!/html/.test(r.headers.get('content-type')??'')){raw=await r.arrayBuffer();return true;}}catch{}
    try{raw=await store('readonly',s=>s.get('voices'))??null;}catch{}return Boolean(raw);
  }
  async function decode(){const c=audioContext();if(book)return true;if(!raw||!c)return false;if(!buffer)try{const b=await c.decodeAudioData(raw.slice(0)),rec=recordingFor(b.duration);if(!rec){raw=null;return false;}buffer=b;cues=rec.cues;}catch{return false;}return true;}
  return {
    get from(){return place;},set from(p){place=p;},
    listen(p,f){const l=audioContext()?.listener;if(!l)return;put(l,'position',p);if(l.forwardX){put(l,'forward',f);l.upX.value=0;l.upY.value=1;l.upZ.value=0;}else l.setOrientation?.(f.x,f.y,f.z,0,1,0);},
    find,open,get ready(){return Boolean(raw||book);},get muted(){return muted;},set muted(v){muted=v;if(v)this.stop();},prepare:decode,
    async add(file){const c=audioContext();c?.resume?.();const next=await file.arrayBuffer();let b;try{b=await c.decodeAudioData(next.slice(0));}catch{throw Error('That file could not be read as audio.');}const rec=recordingFor(b.duration);if(!rec)throw Error('That does not look like Society-Voices-2.mp3.');raw=next;buffer=b;cues=rec.cues;try{await store('readwrite',s=>s.put(next,'voices'));}catch{}},
    // Have the placeholder voice ready before the line is needed. Recorded lines need nothing.
    prefetch(lines){if(!muted&&book){for(const n of lines)clip(n.key);return;}if(!muted&&standIn?.kind==='file'&&audioContext())for(const n of lines)if(!cueFor(n.key))standIn.ask(n.who,n.text);},
    // The sound for a line: a cast recording if there is one, else the placeholder. Null means captions only.
    async sound(n){if(muted||!audioContext())return null;const cue=cueFor(n.key);if(cue)return {cast:true,buffer,from:cue[0],length:cue[1]};const own=await clip(n.key);if(own)return {cast:true,buffer:own,from:0,length:own.duration};if(standIn?.kind!=='file')return null;
      const b=await Promise.race([standIn.get(teller(n.who),n.text),new Promise(r=>setTimeout(r,4000,null))]);return b?{cast:false,buffer:b,from:0,length:b.duration}:null;},
    play(s){this.stop();return s&&!muted?sound(s.buffer,s.from,s.length):0;},
    aloud(n,on){if(muted||standIn?.kind!=='aloud'||!standIn.available)return false;return standIn.say(teller(n.who),n.text,on);},
    stop(){try{node?.stop();}catch{}node=null;meter=null;if(standIn?.kind==='aloud')standIn.stop();},
    level(){if(!meter)return null;meter.getFloatTimeDomainData(data);let s=0;for(const v of data)s+=v*v;return Math.min(1,Math.max(0,Math.sqrt(s/data.length)*7.5-.06));}
  };
}
