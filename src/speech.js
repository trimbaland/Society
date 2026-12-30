// "Say your line": match what the player spoke to one of the choices on offer.
// The matcher only ever returns a currently listed choice id; tapping always works too.
const FILL=new Set('a an the and or to of is it i in on that you your my me for be as at with'.split(' '));
export function words(text){
  return String(text).toLowerCase().normalize('NFKD').replace(/[’‘']/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean);
}
function near(a,b){ // One slip in longer words covers most mis-hearings ("honor"/"honour").
  if(a===b)return true;
  if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;
  let i=0,j=0,slips=0;
  while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++slips>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}
  return slips+(a.length-i)+(b.length-j)<=1;
}
// Order-aware overlap, weighting words that are distinctive among the choices on screen.
function overlap(heard,line,weight,noise=0){ // noise: sounds that were no word of any line
  const n=heard.length,m=line.length,d=Array.from({length:n+1},()=>new Float64Array(m+1));
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)d[i][j]=near(heard[i-1],line[j-1])?d[i-1][j-1]+weight(line[j-1]):Math.max(d[i-1][j],d[i][j-1]);
  const hit=d[n][m],said=heard.reduce((s,w)=>s+weight(w),0)+noise,need=line.reduce((s,w)=>s+weight(w),0);
  return {recall:need?hit/need:0,precision:said?hit/said:0};
}
export function matchLine(heardText,choices,{accept=.5,margin=.12,noise=0}={}){
  const heard=words(heardText);if(!heard.length||!choices.length)return {id:null,score:0,reason:'silence'};
  const lines=choices.map(c=>words(c.text)),count=new Map();
  for(const l of lines)for(const w of new Set(l))count.set(w,(count.get(w)??0)+1);
  const weight=w=>(FILL.has(w)?.25:1)/(count.get(w)??1);
  const ranked=choices.map((c,i)=>{const {recall,precision}=overlap(heard,lines[i],weight,noise);return {id:c.id,recall,score:recall+precision?2*recall*precision/(recall+precision):0};}).sort((a,b)=>b.score-a.score);
  const [best,next]=ranked;
  if(best.score<accept)return {id:null,score:best.score,reason:'unclear'};
  if(next&&best.score-next.score<margin)return {id:null,score:best.score,reason:'ambiguous'};
  return {id:best.id,score:best.score,complete:best.recall>=.85};
}
// The player pressed the microphone and spoke: they mean one of these lines, so take the nearest.
export const closestLine=(text,choices,{noise=0}={})=>matchLine(text,choices,{accept:.16,margin:.02,noise});
// Whisper sometimes says the same sentence over and over. Keep the first time.
export function once(text){
  const w=text.split(/\s+/),k=w.map(x=>words(x).join(''));
  for(let i=6;i+3<k.length;i++)if(k[i]===k[0]&&k[i+1]===k[1]&&k[i+2]===k[2]&&k[i+3]===k[3])return w.slice(0,i).join(' ');
  return text;
}
// The Android app: Whisper on the phone, told which lines are on screen. The microphone opens by itself.
function phoneListener(mic,{onText,onState}){
  let active=false;
  globalThis.societyEar=m=>{
    if(m.text!==undefined){if(active)onText(once(m.text),Boolean(m.last));return;}
    if(m.state==='permission')return;
    active=['listening','hearing','thinking'].includes(m.state);onState(active,m.state);
  };
  return {
    handsFree:true,ready:Promise.resolve(mic.supported()),get active(){return active;},
    prepare(){mic.prepare();},
    start(lines=[]){active=true;mic.start(lines.join(' '));},
    stop(){active=false;mic.stop();}
  };
}
// Uses the phone app's own listening, then the preview host's dictation, then the browser's recogniser.
export const hasRecogniser=()=>Boolean(globalThis.SocietyMic?.supported()||typeof globalThis.claude?.use==='function'||globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition);
export function createListener({onText,onState}){
  if(globalThis.SocietyMic?.supported())return phoneListener(globalThis.SocietyMic,{onText,onState});
  let host=null,browser=null,heard='',active=false;
  const set=(on,reason)=>{active=on;onState(on,reason);};
  const Recogniser=globalThis.SpeechRecognition??globalThis.webkitSpeechRecognition;
  const inHost=typeof globalThis.claude?.use==='function';
  const ready=inHost?Promise.resolve(globalThis.claude.use('dictation')).then(d=>{
    if(!d)return false;host=d;
    d.onPartial(({text})=>onText((heard+' '+text).trim(),false));
    d.onFinal(({text})=>{heard=(heard+' '+text).trim();onText(heard,true);});
    d.onState(({state,reason})=>set(state==='listening',reason));return true;
  }).catch(()=>false):Promise.resolve(Boolean(Recogniser));
  return {
    ready,get active(){return active;},
    start(){
      heard='';
      if(host){host.start().catch(e=>set(false,e?.code??'failed'));return;}
      if(!Recogniser||inHost)return;
      browser=new Recogniser();browser.lang='en-GB';browser.interimResults=true;browser.continuous=false;
      browser.onresult=e=>{const r=[...e.results];onText(r.map(x=>x[0].transcript).join(' '),r.at(-1).isFinal);};
      browser.onerror=e=>set(false,e.error);browser.onend=()=>{if(active)set(false,'ended');};
      try{browser.start();set(true);}catch{set(false,'failed');}
    },
    stop(){if(host)Promise.resolve(host.stop()).catch(()=>{});else try{browser?.stop();}catch{}}
  };
}
