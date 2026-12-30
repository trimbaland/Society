// Very quiet, purely tonal room sound: garden birds and footfalls. No noise beds, fire or clock loops.
let ctx=null;
export function audioContext(){
  if(ctx)return ctx;const C=globalThis.AudioContext??globalThis.webkitAudioContext;if(!C)return null;
  try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{} // speak even when an iPhone's ring switch is off
  ctx=new C();return ctx;
}
// Browsers start sound asleep, and some put it back to sleep on the way into a headset. Any press, click or pinch wakes it.
export function wakeAudio(){if(ctx&&ctx.state!=='running'&&ctx.state!=='closed')ctx.resume().catch(()=>{});}
export const audioAsleep=()=>Boolean(ctx&&ctx.state!=='running');
for(const e of ['pointerdown','pointerup','keydown'])globalThis.document?.addEventListener(e,wakeAudio,{capture:true,passive:true});
// How loud a voice is now, 0 to 1. This opens the speaker's mouth.
export function createMeter(c){
  const node=c.createAnalyser(),data=new Float32Array(512);node.fftSize=512;
  return {node,level(){node.getFloatTimeDomainData(data);let s=0;for(const v of data)s+=v*v;return Math.min(1,Math.max(0,Math.sqrt(s/data.length)*7.5-.06));}};
}
export function createAmbience(){
  let out=null,mode='',timer=null,on=true;
  function start(){const c=audioContext();if(!c)return;wakeAudio();if(!out){out=c.createGain();out.gain.value=on?.4:0;out.connect(c.destination);const m=mode;mode='';if(m)set(m);}}
  function tone(f0,f1,t,len,gain){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+len*.2);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(out);o.start(t);o.stop(t+len+.02);}
  function chirp(){if(!out)return;const b=2300+Math.random()*1500,n=2+Math.floor(Math.random()*3);for(let i=0;i<n;i++)tone(b,b*(1.15+Math.random()*.3),ctx.currentTime+i*.14,.10,.014);}
  function set(next){if(next===mode)return;mode=next;clearTimeout(timer);if(!out||!/terrace|conservatory|walled|lake/.test(next))return;const go=()=>{timer=setTimeout(()=>{if(!document.hidden)chirp();go();},1800+Math.random()*4200);};go();}
  return {start,set,step(){if(out)tone(105,52,ctx.currentTime,.10,.16);},paper(){},tap(){if(out)tone(520,500,ctx.currentTime,.07,.14);},toggle(){on=!on;if(out)out.gain.value=on?.4:0;return on;},get on(){return on;}};
}
