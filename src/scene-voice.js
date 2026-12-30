// The cast recording for the library excerpt only, played in the headset from where the speaker is.
// Cut from Society-Voices-2.mp3 starting at VOICE_START seconds; tests keep these times in step with voices.js.
import {audioContext,createMeter} from './ambience.js';
export const VOICE_START=295;
export const SCENE_CUES=Object.freeze({letter_entry:[.306,7.465],letter_read:[8.571,10.298],thomas_confides:[19.668,10.55],thomas_terms:[31.018,8.629],letter_refused:[40.447,5.242],hale_library:[46.489,8.064],library_payoff:[55.353,8.704]});
const FILE='./assets/audio/Library-Voices.mp3'; // beside library.html
export function createSceneVoice(){
  let raw=null,buffer=null,node=null,meter=null,playing=null,wanted=null,last=null,began=0;
  const place=(o,name,p)=>{if(o[name+'X']){o[name+'X'].value=p.x;o[name+'Y'].value=p.y;o[name+'Z'].value=p.z;}else o[name==='position'?'setPosition':'setOrientation']?.(p.x,p.y,p.z);};
  function stop(){wanted=null;try{node?.stop();}catch{}node=meter=playing=null;}
  function begin(){
    const c=audioContext();if(!wanted||!buffer||!c)return;const {key,at}=wanted,cue=SCENE_CUES[key];wanted=null;if(!cue)return;
    node=c.createBufferSource();node.buffer=buffer;meter=createMeter(c);let out=node.connect(meter.node); // measured before distance softens it
    if(at){const p=c.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=1.6;p.rolloffFactor=.6;place(p,'position',at);out=node.connect(p);}
    out.connect(c.destination);node.start(0,cue[0],cue[1]);last=playing=key;began=c.currentTime;const mine=node;node.onended=()=>{if(node===mine)node=meter=playing=null;};
  }
  return {
    // Fetch early; decode only after the tap that enters VR, when the browser allows sound.
    load(){raw??=fetch(FILE).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);},
    async unlock(){const c=audioContext();if(!c)return;c.resume?.()?.catch?.(()=>{});this.load();if(!buffer)try{const b=await raw;if(b)buffer=await c.decodeAudioData(b.slice(0));}catch{}begin();},
    // `at` is a world position, or null for the narrator, who is inside the player's head.
    say(key,at=null){stop();wanted={key,at};begin();},
    listen(position,forward){const l=audioContext()?.listener;if(!l)return;place(l,'position',position);
      if(l.forwardX){l.forwardX.value=forward.x;l.forwardY.value=forward.y;l.forwardZ.value=forward.z;l.upX.value=0;l.upY.value=1;l.upZ.value=0;}else l.setOrientation?.(forward.x,forward.y,forward.z,0,1,0);},
    tick(){const c=audioContext();if(!c||c.state!=='running')return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.frequency.value=520;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.07);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.09);},
    stop,get playing(){return playing;},level(){return meter?.level()??0;},
    // The line now playing, for the lips: its samples, and how far into it we are.
    get line(){if(!playing)return null;const [at,length]=SCENE_CUES[playing],rate=buffer.sampleRate;return {key:playing,rate,length,time:audioContext().currentTime-began,samples:()=>buffer.getChannelData(0).subarray(Math.floor(at*rate),Math.ceil((at+length)*rate))};},get status(){return {ready:Boolean(buffer),last,playing};}
  };
}
