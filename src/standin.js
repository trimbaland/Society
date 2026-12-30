// Placeholder voices: the phone's own speech, standing in until a line has a cast recording. A recording
// always wins, so adding one needs no change here. In the app the phone writes each line to a sound file,
// which then plays exactly like a recording (same lip movement, same timing). In a browser it speaks aloud.
export const STAND_INS={ // want: preferred phone voices, best first: British, then American ones that are still the right sex and unlike each other.
  margaret:{sex:'f',lang:'en-GB',pitch:.86,rate:.90,want:['en-gb-x-gbc','en-gb-x-gba','en-gb-x-gbg','en-us-x-tpc','en-us-x-iog']},
  hale:{sex:'f',lang:'en-GB',pitch:.94,rate:.93,want:['en-gb-x-fis','en-gb-x-gbg','en-gb-x-gba','en-us-x-iog','en-us-x-iob']},
  vivienne:{sex:'f',lang:'en-US',pitch:1.04,rate:1.02,want:['en-us-x-sfg','en-us-x-tpf','en-us-x-iob']},
  lord:{sex:'m',lang:'en-GB',pitch:.78,rate:.84,want:['en-gb-x-gbd','en-gb-x-rjs','en-us-x-iom','en-us-x-tpd']},
  james:{sex:'m',lang:'en-GB',pitch:.98,rate:.98,want:['en-gb-x-rjs','en-gb-x-gbb','en-us-x-tpd','en-us-x-iom']},
  thomas:{sex:'m',lang:'en-GB',pitch:1.10,rate:.97,want:['en-gb-x-gbb','en-gb-x-gbd','en-us-x-iol','en-us-x-tpd']},
  nell:{sex:'f',lang:'en-GB',pitch:1.06,rate:.97,want:['en-gb-x-gba','en-gb-x-gbc','en-us-x-iob','en-us-x-tpf']}, // the thoughts of the second story's guest
  olivant:{sex:'m',lang:'en-GB',pitch:1.04,rate:1.0,want:['en-gb-x-gbb','en-gb-x-rjs','en-us-x-iol','en-us-x-tpd']}, // the thoughts of the third story's guest
  narrator:{sex:'m',lang:'en-GB',pitch:.90,rate:.92,want:['en-gb-x-gbd','en-gb-x-gbb','en-us-x-iom','en-us-x-iol']}
};
const id=(who,text)=>{let h=5381;for(const c of who+'|'+text)h=(h*33^c.codePointAt(0))>>>0;return who+'-'+h.toString(36);};
// The app: ask for a line early, collect it when it is needed.
function phone(mic,decode){
  const jobs=new Map();globalThis.societyVoice=(k,ok)=>jobs.get(k)?.done(ok);
  const ask=(who,text)=>{const k=id(who,text);let j=jobs.get(k);if(j)return j;
    j={};j.clip=new Promise(r=>{j.done=r;}).then(async ok=>{if(!ok)return null;const r=await fetch('/voice/'+k+'.wav');return r.ok?decode(await r.arrayBuffer()):null;}).catch(()=>null);
    jobs.set(k,j);if(jobs.size>40){const old=jobs.keys().next().value;jobs.delete(old);}
    const v=STAND_INS[who];mic.voice(k,text,v.lang,v.sex,v.want.join(' '),v.pitch,v.rate);return j;};
  return {kind:'file',ask,get:(who,text)=>ask(who,text).clip};
}
// A browser: its own speech. Words are reported as they are reached, where the browser can.
function browser(synth){
  let list=[];const load=()=>{list=synth.getVoices();};load();synth.addEventListener?.('voiceschanged',load);
  const FEMALE=/female|sonia|libby|hazel|susan|kate|serena|martha|zira|jenny|aria|samantha|victoria|karen|moira|fiona/i,MALE=/\bmale|ryan|george|daniel|arthur|oliver|thomas|david|guy|mark|alex|fred/i;
  const pick=(who)=>{const v=STAND_INS[who],l=x=>x.lang.replace('_','-'),near=list.filter(x=>l(x)===v.lang),any=near.length?near:list.filter(x=>l(x).startsWith('en'));const fit=any.filter(x=>(v.sex==='f'?FEMALE:MALE).test(x.name));const same=Object.keys(STAND_INS).filter(k=>STAND_INS[k].sex===v.sex&&STAND_INS[k].lang===v.lang);const pool=fit.length?fit:any;return pool.length?pool[same.indexOf(who)%pool.length]:null;};
  return {kind:'aloud',get available(){return list.length>0;},stop(){synth.cancel();},
    say(who,text,{onWord,onEnd}){const v=STAND_INS[who],u=new SpeechSynthesisUtterance(text),voice=pick(who);if(!voice)return false;u.voice=voice;u.lang=voice.lang;u.pitch=v.pitch;u.rate=v.rate;u.onboundary=e=>{if(e.name!=='sentence')onWord(e.charIndex);};u.onend=u.onerror=()=>onEnd();synth.cancel();synth.speak(u);return true;}};
}
export function createStandIn(decode){
  if(globalThis.SocietyMic?.voice)return phone(globalThis.SocietyMic,decode);
  if(globalThis.speechSynthesis&&globalThis.SpeechSynthesisUtterance)return browser(globalThis.speechSynthesis);
  return null;
}
