// Shared "act the scene" controls for the phone story and the 3D library.
// Recorded cast audio is used when present; until then a preview voice stands in, only if switched on.
import {matchLine,createListener} from './speech.js';
import {CAST} from './cast.js';
export function createPerformance({choices,choose,notify}){
  let on=false,tts=null,audio=null,done=false,bar=null,mic=null,said=null,micReady=false;
  try{on=globalThis.localStorage.getItem('society:voices')==='1';}catch{}
  if(typeof globalThis.claude?.use==='function')Promise.resolve(globalThis.claude.use('tts')).then(t=>{tts=t;refresh();}).catch(()=>{});
  const listener=createListener({
    onText(text,final){
      if(done)return;if(said)said.textContent='“'+text+'”';
      const list=choices(),m=matchLine(text,list);
      if(m.id&&(final||m.complete)){
        done=true;listener.stop();for(const b of document.querySelectorAll('[data-choice]'))if(b.dataset.choice===m.id)b.classList.add('spoken');
        setTimeout(()=>{if(choices().some(c=>c.id===m.id))choose(m.id);},650);
      }else if(final&&said)said.textContent=m.reason==='ambiguous'?'That could be more than one line. Try saying the whole of it.':'I heard “'+text+'”. Try again, or tap a line.';
    },
    onState(active,reason){if(mic){mic.textContent=active?'Listening… tap to stop':'Say your line';mic.setAttribute('aria-pressed',String(active));}
      if(!active&&['not_granted','not-allowed','audio-capture'].includes(reason)){micReady=false;refresh();notify('The microphone is not available here. You can still tap a line.');}}
  });
  listener.ready.then(ok=>{micReady=ok;refresh();});
  function silence(){try{audio?.pause();}catch{}audio=null;try{tts?.stop();}catch{}}
  function canSpeak(){return Boolean(tts)||Object.keys(CAST.recorded).length>0;}
  function refresh(){
    if(!bar)return;bar.replaceChildren();
    if(micReady&&choices().length){
      mic=document.createElement('button');mic.type='button';mic.className='secondary say';mic.textContent='Say your line';mic.setAttribute('aria-pressed','false');
      mic.onclick=()=>{if(listener.active){listener.stop();return;}silence();done=false;listener.start();};bar.append(mic);
    }
    if(canSpeak()){
      const v=document.createElement('button');v.type='button';v.className='secondary voices';v.textContent=on?'Voices: on':'Voices: off';v.setAttribute('aria-pressed',String(on));
      v.onclick=()=>{on=!on;try{globalThis.localStorage.setItem('society:voices',on?'1':'0');}catch{}if(on)play();else silence();refresh();};bar.append(v);
    }
    said=document.createElement('p');said.className='said small';said.setAttribute('role','status');bar.append(said);
  }
  let line=null;
  function play(){
    if(!on||!line)return;silence();
    const file=CAST.recorded[line.node];
    if(file){audio=new Audio(file);audio.play().catch(()=>{});return;}
    tts?.speak(line.text,{voice:CAST.standIn[line.speaker],rate:CAST.pace[line.speaker]??1,language:'en'}).catch(()=>{});
  }
  return {
    // Called after each render with the line on screen; returns the control strip to place by the choices.
    controls(next){const changed=line?.node!==next.node;line=next;done=false;if(listener.active)listener.stop();bar=document.createElement('div');bar.className='perform';refresh();if(changed)play();return bar;},
    leave(){line=null;silence();if(listener.active)listener.stop();}
  };
}
