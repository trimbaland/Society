// The cast recordings: one file to a story. A line is fetched by itself just before it is needed, so nobody waits for a
// whole recording, and only a few lines are ever decoded at once.
import {audioContext,wakeAudio} from './ambience.js';
import {createStandIn} from './standin.js';
import {passage,align} from './tape.js';
import {createReel} from './reel.js';
import {INVITATION_VOICES} from '../story/invitation-voices.js';
import {VALUATION_VOICES} from '../story/valuation-voices.js';
import {ENTERTAINMENT_VOICES} from '../story/entertainment-voices.js';
// The Invitation: [start, length] in seconds. Chapter 1 complete, plus the central line of every later scene. The rest are in a second file, `more`, spoken by a free model.
export const CUES=Object.freeze({"arrival.b0":[0,4.049],"arrival.b1":[4.849,7.311],"arrival":[12.96,9.075],"arrival.ask_invite.0":[22.835,8.385],"arrival.polite.0":[32.019,7.68],"margaret_terms.b0":[40.5,11.13],"margaret_terms":[52.43,9.832],"margaret_terms.honest.0":[63.061,5.102],"margaret_terms.honest.1":[68.964,1.96],"margaret_terms.deflect.0":[71.723,4.939],"margaret_terms.travel.0":[77.462,6.263],"dinner.b0":[84.525,4.445],"dinner.b1":[89.769,3.523],"dinner.b2":[94.093,7.38],"dinner":[102.273,7.569],"dinner.james.0":[110.642,9.144],"dinner.vivienne.0":[120.587,8.897],"dinner.vivienne.1":[130.284,2.177],"dinner.vivienne.2":[133.261,3.078],"dinner.listen.0":[137.139,7.208],"dinner_lord.b0":[145.147,4.787],"dinner_lord.b1":[150.734,1.607],"dinner_lord.b2":[153.141,6.425],"dinner_lord":[160.366,4.593],"dinner_lord.small.0":[165.758,5.168],"dinner_lord.small.1":[171.726,1.405],"dinner_lord.large.0":[173.931,5.219],"dinner_lord.large.1":[179.95,4.749],"dinner_lord.soup.0":[185.499,4.795],"dinner_lord.soup.1":[191.094,4.832],"dinner_table.b0":[196.726,5.528],"dinner_table.b1":[203.054,4.044],"dinner_table.b2":[207.898,1.512],"dinner_table.b3":[210.21,2.496],"dinner_table.b4":[213.506,6.739],"dinner_table":[221.045,9.366],"dinner_table.wait.0":[231.212,5.232],"dinner_table.ask.0":[237.244,5.075],"dinner_table.ask.1":[243.119,5.419],"dinner_table.rescue.0":[249.338,5.276],"dinner_table.rescue.1":[255.414,4.662],"after_dinner.b0":[260.876,5.109],"after_dinner.b1":[266.785,5.342],"after_dinner":[272.927,6.662],"after_dinner.accept.0":[280.39,6.66],"after_dinner.neutral.0":[287.849,6.656],"letter_entry":[295.306,7.465],"letter_read":[303.571,10.298],"thomas_confides":[314.668,10.55],"thomas_terms":[326.018,8.629],"letter_refused":[335.447,5.242],"hale_library":[341.489,8.064],"library_payoff":[350.353,8.704],"will_entry":[359.857,7.063],"will_records":[367.72,5.174],"james_private":[373.693,7.574],"vivienne_terrace":[382.067,10.83],"night_entry":[393.697,6.609],"night_private":[401.107,7.557],"sunday":[409.464,6.428],"end_guest":[416.692,14.354],"end_villain":[431.846,12.435],"end_hybrid":[445.081,14.623],"end_unresolved":[460.505,12.764]});
// The other stories are separate clips, end to end: [first byte, bytes, mark of the words spoken].
export const BOOKS={story:{file:'Society-Voices-2.mp3',bytes:7586002,times:CUES,more:INVITATION_VOICES},valuation:VALUATION_VOICES,entertainment:ENTERTAINMENT_VOICES};
const THOUGHTS={valuation:'nell',entertainment:'olivant'}; // who stands in for the narrator
const WAIT=9000,late=ms=>new Promise(r=>setTimeout(r,ms,null));
export function createVoices({onTrouble=()=>{}}={}){
  let node=null,meter=null,data=null,muted=false,book=null,thoughts='narrator',told=false;const waits=[],lates=[];
  const reels=new Map(),clips=new Map(),reel=b=>{if(!reels.has(b))reels.set(b,createReel(new URL('../assets/audio/'+b.file,import.meta.url).href,b.bytes));return reels.get(b);};
  const open=id=>{book=BOOKS[id]??null;thoughts=THOUGHTS[id]??'narrator';};
  const holds=(b,key)=>Boolean((b?.lines??b?.times)?.[key]),file=(b,key)=>holds(b,key)?b:holds(b?.more,key)?b.more:null; // the recording a line is in
  const span=(b,key)=>{const at=b.lines?.[key];return at?[at[0],at[0]+at[1]]:passage(...b.times[key],b.bytes);};
  async function cut(b,key){
    const c=audioContext(),[x,y]=span(b,key),bytes=await reel(b).part(x,y);
    if(b.lines){const s=await c.decodeAudioData(bytes.slice(0));return {buffer:s,from:0,length:s.duration};}
    const [from,length]=b.times[key],f=align(new Uint8Array(bytes),x);if(!f)throw Error('voices cut');
    const s=await c.decodeAudioData(bytes.slice(f.at)),start=Math.max(0,from-f.time);return {buffer:s,from:start,length:Math.min(length,s.duration-start)};
  }
  const has=key=>Boolean(file(book,key));
  function clip(key){
    if(!has(key)||!audioContext())return null;const b=file(book,key),name=b.file+key;if(clips.has(name)){const p=clips.get(name);clips.delete(name);clips.set(name,p);return p;}
    const p=cut(b,key).catch(()=>{clips.delete(name);return null;});clips.set(name,p);while(clips.size>32)clips.delete(clips.keys().next().value);return p;
  }
  const teller=who=>who==='narrator'?thoughts:who;
  const standIn=createStandIn(async b=>audioContext()?.decodeAudioData(b)??null);
  // In a headset a voice comes from where its speaker stands. `from` is that place, or null for a voice in the player's head.
  let place=null;const put=(o,name,p)=>{if(o[name+'X']){o[name+'X'].value=p.x;o[name+'Y'].value=p.y;o[name+'Z'].value=p.z;}else o[name==='position'?'setPosition':'setOrientation']?.(p.x,p.y,p.z);};
  const outlet=c=>{if(!place)return c.destination;const p=c.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=1.8;p.rolloffFactor=.5;put(p,'position',place);p.connect(c.destination);return p;};
  function sound(source,from,length){const c=audioContext();wakeAudio();node=c.createBufferSource();node.buffer=source;meter=c.createAnalyser();meter.fftSize=512;data=new Float32Array(512);node.connect(meter).connect(outlet(c));node.start(0,from,length);const mine=node;node.onended=()=>{if(node===mine){node=null;meter=null;}};return length;}
  return {
    get from(){return place;},set from(p){place=p;},
    listen(p,f){const l=audioContext()?.listener;if(!l)return;put(l,'position',p);if(l.forwardX){put(l,'forward',f);l.upX.value=0;l.upY.value=1;l.upZ.value=0;}else l.setOrientation?.(f.x,f.y,f.z,0,1,0);},
    open,get muted(){return muted;},set muted(v){muted=v;if(v)this.stop();},
    // Keep the whole recording once the story is under way, for the rest of the visit and for playing offline.
    async keep(){for(const b of [book,book?.more])if(b)await reel(b).keep();},
    // Bring the words of lines that may be needed later onto the device, before there is any need to play them.
    fetch(lines){if(muted||!book)return Promise.resolve();return Promise.all(lines.filter(n=>has(n.key)).map(n=>{const b=file(book,n.key);return reel(b).part(...span(b,n.key)).catch(()=>null);}));},
    // Settles once a line can be played at once, or cannot be had in reasonable time. The scene waits for it, so voice and person come together.
    async ready(n){if(muted||!has(n.key)||!audioContext())return;const t=performance.now();await Promise.race([clip(n.key),late(WAIT)]);const ms=Math.round(performance.now()-t);waits.push(ms);if(ms>400)lates.push([n.key,ms]);},
    get waits(){return {lines:waits.length,late:lates.slice(-12)};},
    // Have the coming lines ready before they are needed.
    prefetch(lines){if(muted||!audioContext())return;for(const n of lines)if(has(n.key))clip(n.key);else if(standIn?.kind==='file')standIn.ask(teller(n.who),n.text);},
    // The sound for a line: a cast recording if there is one, else the placeholder. Null means captions only.
    async sound(n){if(muted||!audioContext())return null;
      if(has(n.key)){const own=await Promise.race([clip(n.key),late(1500)]);if(own)return {cast:true,...own};if(!told){told=true;onTrouble();}}
      if(standIn?.kind!=='file')return null;const b=await Promise.race([standIn.get(teller(n.who),n.text),late(4000)]);return b?{cast:false,buffer:b,from:0,length:b.duration}:null;},
    play(s){this.stop();return s&&!muted?sound(s.buffer,s.from,s.length):0;},
    aloud(n,on){if(muted||standIn?.kind!=='aloud'||!standIn.available)return false;return standIn.say(teller(n.who),n.text,on);},
    stop(){try{node?.stop();}catch{}node=null;meter=null;if(standIn?.kind==='aloud')standIn.stop();},
    level(){if(!meter)return null;meter.getFloatTimeDomainData(data);let s=0;for(const v of data)s+=v*v;return Math.min(1,Math.max(0,Math.sqrt(s/data.length)*7.5-.06));}
  };
}
