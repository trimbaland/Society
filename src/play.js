// The game: every story node staged as a live 3D scene, with the choices laid over it.
import {createState,nodeOf,choicesFor,choose,beatsBefore,beatsReply,complete,endingOf,factList,promiseList,leadOf,packOf} from './core.js';
import {STORIES,packWith} from '../story/index.js';
import {loadState,saveState,clearState} from './save.js';
import {prepareEstate} from './estate.js';
import {createPicture} from './shine.js';
import {updateFigure} from './figure-light.js';
import {sounds,mouthAt,wordTimes,moodOf,lengthOf,pauseAfter,cueOf} from './lips.js';
import {assembleSet,captureSet} from './rooms3d.js';
import {textures} from './kit3d.js';
import {prepareCast,createActor} from './cast3d.js';
import {SHOTS,TITLE} from './staging3d.js';
import {PLACES,HOURS,waysFrom,shotAt} from './walk.js';
import {prop,lightProp} from './props3d.js';
import {createAmbience,audioAsleep,audioAwake} from './ambience.js';
import {createListener,matchLine,closestLine,hasRecogniser} from './speech.js';
import {createEar,earPossible} from './ear.js';
import {letterMap} from './decor.js';
import {createVoices} from './voices.js';
import {createHeadset} from './vr.js';
import {setLighter} from './lighter.js';
const T=globalThis.THREE,$=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;};
const ambience=createAmbience(),voices=createVoices({onTrouble:()=>note('A voice could not be loaded. The captions carry on.')}),wait=ms=>new Promise(r=>setTimeout(r,ms));
let vr=null;const inVR=()=>Boolean(vr?.active);
let brought=[];const FACES={hall_day:.90,hall_night:.88,dining_night:.50,library_day:.66,library_night:.62,study_day:.50,drawing_day:.78,drawing_night:.80,terrace_day:1.08}; // how much of the solved light a face takes, where the room's own level flatters it less
let tale='story',state=createState(),picture,drawn={},art,renderer,camera,current=null,shot=null,actors=new Map(),sets=new Map(),present=[],token=0,phase='loading',line=null,sheet=null,steps=0;
const view={eye:new T.Vector3(),look:new T.Vector3(),fromEye:new T.Vector3(),fromLook:new T.Vector3(),toEye:new T.Vector3(),toLook:new T.Vector3(),t0:0,dur:1},look={yaw:0,pitch:0,ty:0,tp:0};
const pack=()=>packOf(state),letters=new Map(),letterFor=p=>{if(!letters.has(p.id)){const m=letterMap(p.letter.quote);if(p.letter.heading)retitle(m,p.letter.heading);letters.set(p.id,m);}return letters.get(p.id);};
// Another heading on the same paper: the paper's own colour goes over the old one. (decor.js is an input of the solved light, so it is left alone.)
const retitle=(m,heading)=>{const c=m.image,g=c.getContext('2d');const q=g.createLinearGradient(0,0,c.width,c.height);q.addColorStop(0,'#f3e7cb');q.addColorStop(1,'#cdb68c');g.fillStyle=q;g.fillRect(110,52,c.width-220,40);g.fillStyle='#56402c';g.font='italic 31px Georgia';g.textAlign='center';g.fillText(heading,c.width/2,80);m.needsUpdate=true;};
const image=src=>new Promise(r=>{const i=new Image();if(!src.startsWith('data:'))i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src;});
const bakes=new Map(),ensure=async id=>{if(!bakes.has(id))try{const m=await import(`../assets/materials/bakes/${id}.js`),[light,floorLight]=await Promise.all([image(m.BAKE.light),image(m.BAKE.floorLight)]);bakes.set(id,light&&floorLight?{...m.BAKE,light,floorLight}:null);}catch(e){console.warn(e);bakes.set(id,null);}};
const household=s=>prepareCast([...s.cast,...(s.arrive?[s.arrive]:[])].map(c=>c.id)); // a visitor's face and clothes load with their first scene
function getSet(id){
  if(sets.has(id)){const s=sets.get(id);sets.delete(id);sets.set(id,s);return s;}
  const s=assembleSet(id,art,bakes.get(id));captureSet(s,renderer);if(inVR())setLighter(s.scene,true);sets.set(id,s);
  while(sets.size>2){const [k,old]=sets.entries().next().value;if(old===current)break;sets.delete(k);for(const o of old.owned)o.dispose();const shared=new Set(textures.values());old.scene.traverse(o=>{if(o.userData.actor)return;o.geometry?.dispose();o.userData.full?.dispose();o.userData.light?.dispose();for(const m of [o.material].flat()){const x=m?.uniforms?.map?.value??m?.map;if(x&&!shared.has(x))x.dispose();m?.dispose();}});
    const used=new Set();for(const q of sets.values())q.scene.traverse(o=>{const m=o.material;const x=m?.uniforms?.map?.value??m?.map;if(x)used.add(x);});for(const x of textures.values())if(x&&!used.has(x))x.dispose();}
  return s;
}
const actor=id=>{if(!actors.has(id)){const a=createActor(id);actors.set(id,a);if(inVR())setLighter(a.actor,true);}return actors.get(id);};
function resize(){
  if(inVR())return;
  const w=innerWidth,h=innerHeight;renderer.setSize(w,h);const asp=w/h;camera.aspect=asp;camera.fov=asp>=1.2?53:Math.min(72,2*Math.atan(Math.tan(25*Math.PI/180)/asp)*180/Math.PI);
  // Lift the subject clear of the captions on a tall screen.
  const lift=asp<.8?.15:asp<1.2?.12:.10;camera.setViewOffset(w,h,0,h*lift,w,h);camera.updateProjectionMatrix();
}
function aim(s,cut,ms=2100){vr?.go(s,cut);view.toEye.set(...s.eye);view.toLook.set(...s.look);if(cut){view.eye.copy(view.toEye);view.look.copy(view.toLook);}view.fromEye.copy(view.eye);view.fromLook.copy(view.look);view.t0=performance.now();view.dur=cut||reduced?1:ms;look.ty=look.tp=0;}
function stage(s){
  const next=getSet(s.set),cut=next!==current,before=new Set(present.map(a=>a.id));
  if(cut){for(const a of present)a.actor.parent?.remove(a.actor);current=next;ambience.set(s.set);}
  const wanted=new Set(s.cast.map(c=>c.id));for(const a of present)if(!wanted.has(a.id))a.actor.parent?.remove(a.actor);
  present=s.cast.map(c=>{const a=actor(c.id);a.wear(s.set.endsWith('_day'));a.actor.traverse(o=>{o.userData.actor=true;});if(a.actor.parent!==current.scene)current.scene.add(a.actor);
    const stay=!cut&&before.has(c.id);a.away=0;a.smileTo=0;a.speaking=false;
    if(c.from&&!reduced){if(!stay)a.place(c.from[0],c.from[1],Math.atan2(c.x-c.from[0],c.z-c.from[1]),c.pose);a.walkTo(c.x,c.z,c.face);}
    else if(c.turn!==undefined&&!reduced){a.place(c.x,c.z,c.turn,c.pose);a.turnTo=c.face;}
    else if(stay){a.pose=c.pose??'stand';a.walkTo(c.x,c.z,c.face);}else a.place(c.x,c.z,c.face,c.pose);
    return a;});
  for(const o of brought)o.parent?.remove(o);brought=(s.props??[]).map(n=>{const o=prop(n);current.scene.add(o);lightProp(o,current.probe,FACES[s.set]??current.set.lift??1);return o;});
  for(const a of present)a.hold(null);for(const c of s.cast)if(c.holds){const o=prop(c.holds);present.find(a=>a.id===c.id).hold(o);lightProp({userData:o.userData,getWorldPosition:v=>v.set(c.x,0,c.z)},current.probe,FACES[s.set]??current.set.lift??1);}
  if(current.room?.envelope)current.room.envelope.visible=Boolean(s.envelope);
  sheet.visible=Boolean(s.letter);if(s.letter){sheet.material.map=letterFor(pack());ambience.paper();sheet.userData.t=performance.now();}
  aim(s,cut);shot=s;focusState=state;facing=nodeOf(state).speaker;return cut;
}
// ---- Interface -----------------------------------------------------------------------------
const hud=$('hud'),caption=$('caption'),options=$('options'),fade=$('fade'),card=$('card');
function clearHud(){caption.replaceChildren();options.replaceChildren();options.hidden=true;hud.classList.remove('choosing','walk');}
// A long wait says so, on the page and in the headset, instead of looking broken.
let waits=[];function waiting(on){for(const w of waits)clearTimeout(w);waits=[];fade.dataset.wait='';if(on)waits=[[3500,'Setting the scene…'],[14000,'Still setting the scene. The first visit takes longest.']].map(([ms,t])=>setTimeout(()=>{fade.dataset.wait=t;},ms));}
async function fadeOut(){waiting(true);fade.classList.add('on');await wait(reduced&&!inVR()?60:620);}
async function fadeIn(){await wait(90);if(inVR())await vr.settle();waiting(false);fade.classList.remove('on');}
// Turn to whoever has the line; someone not yet in the room walks in to say it.
let facing='';
function focus(id){
  const home=nodeOf(focusState).speaker;if(id==='narrator'){return 0;}
  let a=present.find(q=>q.id===id),c=shot.cast.find(q=>q.id===id),walked=0;
  if(!a&&shot.arrive?.id===id){c=shot.arrive;a=actor(id);a.wear(shot.set.endsWith('_day'));a.actor.traverse(o=>{o.userData.actor=true;});current.scene.add(a.actor);if(reduced)a.place(c.x,c.z,c.face,c.pose);else{a.place(c.from[0],c.from[1],Math.atan2(c.x-c.from[0],c.z-c.from[1]),c.pose);a.walkTo(c.x,c.z,c.face);}present=[...present,a];walked=1100;}
  if(!a||!c||facing===id)return walked;facing=id;
  if(id===home&&!walked){aim(shot,false,1300);return 0;}
  const [ex,,ez]=shot.eye,d=Math.hypot(c.x-ex,c.z-ez);aim({eye:shot.eye,look:[c.x,(c.pose==='sit'?1.10:1.46)-.03*Math.min(4,d),c.z]},false,1300);return Math.max(walked,reduced?0:380);
}
let focusState=state;
// What happened on this device, kept here for the player to read out if something went wrong. Nothing is sent anywhere.
const run={lines:0,voiced:0,asleep:0};let waited=false; // waited: sound would not wake once, so do not hold up every line for it
function keepRun(){if(!run.lines)return;const v=voices.waits,q=vr?.speed();if(q?.timing)run.vr=q;try{localStorage.setItem('society-run',JSON.stringify({...run,tale,late:v.late}));}catch{}}
function showRun(){
  let r=null;try{r=JSON.parse(localStorage.getItem('society-run'));}catch{}const b=$('book-body');$('book-title').textContent='How it ran';if(!r){b.replaceChildren(el('p',null,'Nothing yet. Play a scene first.'));$('book').showModal();return;}
  const t=r.vr?.timing,rows=[`${STORIES[r.tale]?.name??r.tale}: ${r.lines} lines, ${r.voiced} with a voice.`,r.late.length?'Voices that came late: '+r.late.map(([k,ms])=>`${k} ${(ms/1000).toFixed(1)} s`).join(', ')+'.':'No voice came late.',`Sound was asleep ${r.asleep} times.`];
  if(t)rows.push(`In the headset: ${Math.round(t.lateFraction*100)}% of pictures late, picture size ${Math.round(r.vr.scale*100)}%.`);b.replaceChildren(...rows.map(x=>el('p',null,x)),el('p','src','Kept on this device only.'));$('book').showModal();
}
async function speak(n){
  const mine=token;if(inVR()&&audioAsleep()&&!waited){run.asleep++;waited=!await audioAwake(6000);if(mine!==token)return;}
  const clip=await voices.sound(n);if(mine!==token)return;run.lines++;if(clip)run.voiced++;const from=present.find(a=>a.id===n.who)?.actor.position;voices.from=inVR()&&from?{x:from.x,y:shot?.cast.find(c=>c.id===n.who)?.pose==='sit'?1.17:1.55,z:from.z}:null;
  const thought=n.who==='narrator',box=el('div',thought?'said thought':'said');
  if(!thought)box.append(el('p','who',pack().PEOPLE[n.who].name));const p=el('p','words'),tokens=n.text.split(/(\s+)/);for(const t of tokens)p.append(/\s/.test(t)?t:el('span','w',t));box.append(p);caption.replaceChildren(box);
  const who=present.find(a=>a.id===n.who);for(const a of present)a.speaking=a===who;
  const spans=[...p.querySelectorAll('.w')],times=[];let t=thought?.2:.55;for(const s of spans){times.push(t);const x=s.textContent;t+=lengthOf(x)+pauseAfter(x);}
  if(who)who.mood=moodOf(n.text);const words=spans.map(s=>s.textContent),said=words.map(sounds);
  return new Promise(done=>{line={spans,words,said,times,end:t,start:performance.now(),who,done:()=>{if(!line)return;voices.stop();for(const s of spans)s.classList.add('on');if(who)who.speaking=false;line=null;keepRun();done();}};
    const len=voices.play(clip);if(len){const k=(len-.35)/t,r=clip.buffer.sampleRate,heard=wordTimes(words,clip.buffer.getChannelData(0).subarray(Math.floor(clip.from*r),Math.ceil((clip.from+clip.length)*r)),r,clip.length);line.times=heard??times.map(v=>v*k);line.end=len;line.voiced=true;return;}
    // A browser's own speech: follow the words it reports, and finish when it does.
    const own=line,at=[];{let c=0;for(const x of tokens){if(!/\s/.test(x)&&x)at.push(c);c+=x.length;}}
    if(voices.aloud(n,{onWord(c){if(line!==own)return;let i=at.length-1;while(i>0&&at[i]>c)i--;const now=(performance.now()-own.start)/1000,by=now-own.times[i];own.times=own.times.map((v,j)=>j<i?Math.min(v,now):v+by);own.end=Math.max(own.end,own.times.at(-1)+6);},onEnd(){if(line===own)own.done();}}))own.end=t*1.5+4;});
}
function talkLevel(now){ // syllable-like opening driven by the word being revealed
  if(!line?.who)return 0;if(line.voiced){const v=voices.level();if(v!==null)return v;return 0;}const t=(now-line.start)/1000;let i=-1;while(i+1<line.times.length&&line.times[i+1]<=t)i++;if(i<0||t>line.end-.1)return 0;
  const word=line.spans[i].textContent,local=t-line.times[i],len=.10+.045*word.length;if(local>len)return 0;const syl=Math.max(1,(word.match(/[aeiouy]+/gi)??[]).length),wide=/[ao]/i.test(word)?1:.62;return Math.abs(Math.sin(local/len*Math.PI*syl))*(.45+.55*wide)*.9;
}
// The shape of the speaker's mouth now. Lips run a little ahead of the sound.
const REST={jaw:0,round:0,wide:0,press:0};
const lips=now=>line?.who?shapeAt(line,(now-line.start)/1000):REST;
function shapeAt({words,said,times,end},t){
  t+=.05;let i=-1;while(i+1<times.length&&times[i+1]<=t)i++;if(i<0)return REST;
  const long=Math.min((times[i+1]??end)-times[i],lengthOf(words[i])*1.5),u=(t-times[i])/Math.max(.08,long);return u>1.1?REST:mouthAt(said[i],Math.min(1,u));
}
function offer(){
  phase='choose';pressed=false;options.replaceChildren();options.hidden=false;hud.classList.add('choosing');
  const list=choicesFor(state);voices.prefetch(list.flatMap(c=>beatsReply(state.node,c.id)));lookAhead();for(const c of list){const b=el('button','opt',c.text);b.type='button';b.dataset.choice=c.id;b.onclick=()=>pick(c.id);options.append(b);}
  if(listener.handsFree&&micReady){handsFree();return;}
  if(!micReady&&canHear){const b=el('button','mic',$('speak').textContent);b.type='button';b.id='speak-here';b.onclick=()=>$('speak').click();options.append(b);return;}
  if(!micReady){if(saidWhy||!micKnown)return;options.append(el('p','why','To speak your lines aloud, play in the Society app. Here, tap one.'));return;}
  const m=el('button','mic');m.type='button';m.id='mic';m.onclick=()=>{if(listener.active){listener.stop();return;}heardOnce=false;pressed=true;listener.start();};options.append(m);showEar('idle');
}
// In the phone app the microphone opens whenever it is the player's turn: just say the line. Pressing the
// button as well means "I am speaking now", and the closest line on screen is taken.
const EAR={idle:'Speak your line',off:'Speak your line',listening:'Listening. Say your line',ready:'Speak now',hearing:'I can hear you…',thinking:'One moment…'};
let pressed=false,saidWhy=false,earOn=(()=>{try{return localStorage.getItem('society-ear')!=='off';}catch{return true;}})();
function showEar(s){if(s==='listening'&&pressed)s='ready';const m=$('mic');if(!m)return;m.textContent=EAR[s]??EAR.listening;m.classList.toggle('live',s==='ready'||s==='hearing'||s==='thinking');m.classList.toggle('open',s!=='off'&&s!=='idle');m.setAttribute('aria-pressed',String(s!=='off'&&s!=='idle'));}
function showEarTool(){const b=$('ear');b.hidden=!(listener.handsFree&&micReady);b.textContent=earOn?'Mic on':'Mic off';b.setAttribute('aria-pressed',String(earOn));}
$('ear').onclick=()=>{earOn=!earOn;try{localStorage.setItem('society-ear',earOn?'on':'off');}catch{}showEarTool();pressed=false;if(phase==='choose'&&!complete(state)){if(earOn)listen();else{listener.stop();showEar('off');}}if(!earOn)listener.rest?.();};
function handsFree(){
  const m=el('button','mic');m.type='button';m.id='mic';options.append(m);showEarTool();
  m.onclick=()=>{pressed=true;listen();};
  showEar(earOn?'listening':'off');if(earOn)listen();
}
function listen(){heardOnce=false;showEar('listening');listener.start(choicesFor(state).map(c=>c.text));}
function heard(text,final,noise=0){
  if(phase!=='choose'||heardOnce)return true;const list=choicesFor(state),m=(pressed&&final?closestLine:matchLine)(text,list,{noise});
  if(m.id&&(final||m.complete)){heardOnce=true;pressed=false;listener.stop();pick(m.id,true);return true;}
  if(final&&(!noise||pressed))note(m.reason==='ambiguous'?'That could be more than one line. Say a little more of it.':'I heard “'+text+'”. Try again, or tap a line.');return false;
}
let micReady=false,heardOnce=false;
let listener=createListener({onText(text,final){heard(text,final);},
  onState:earState});
function earState(on,reason){
  if(listener.handsFree){if(on)showEar(reason);else if(reason==='denied'||reason==='failed'){micReady=false;listener.stop();note(reason==='denied'?'The microphone is not allowed. You can switch it on in this device’s settings for Society, or tap your lines.':'The microphone could not start. Tap your lines instead.');if(phase==='choose')offer();}return;}
    showEar(on?'listening':'idle');if(!on)pressed=false;if(!on&&['not_granted','not-allowed','audio-capture','network','service-not-allowed','language-not-supported','failed'].includes(reason)){micReady=false;if(phase==='choose')offer();}}
let micKnown=false;listener.ready.then(ok=>{micReady=ok;micKnown=true;showEarTool();if(phase==='choose')offer();});
let noteTimer;function note(text){const n=$('note');n.textContent=text;n.classList.add('on');clearTimeout(noteTimer);noteTimer=setTimeout(()=>n.classList.remove('on'),4200);}
async function pick(id){
  if(phase!=='choose')return;if(!micReady&&micKnown&&state.trace.length>1)saidWhy=true;phase='reply';const my=++token;const c=choicesFor(state).find(x=>x.id===id);if(!c)return;if(listener.active)listener.stop();
  const before=state;state=choose(state,id);if(!saveState(state))note('Progress could not be saved on this device.');
  voices.prefetch([...beatsReply(before.node,id),...beatsBefore(state),mainLine()]);
  const mine=el('div','said mine');mine.append(el('p','who','You'),el('p','words',c.text));for(const w of mine.querySelectorAll('.words'))w.classList.add('all');caption.replaceChildren(mine);options.hidden=true;hud.classList.remove('choosing');
  // The other person reacts to what was actually said.
  const speaker=present.find(a=>a.id===nodeOf(before).speaker);if(speaker){const d=(state.trust[speaker.id]??0)-(before.trust[speaker.id]??0)-((state.suspicion[speaker.id]??0)-(before.suspicion[speaker.id]??0));if(d>0){speaker.nod=1;speaker.smileTo=1;}else if(d<0){speaker.away=speaker.id.length%2?1:-1;}else speaker.nod=.45;}
  const gained=factList(state).filter(f=>!before.facts[f.id]);if(gained.length)note('Notebook: '+gained.map(f=>f.title).join(', '));
  await wait(Math.min(3200,900+c.text.length*32));if(my!==token)return;
  for(const b of beatsReply(before.node,id)){await voices.ready(b);if(my!==token)return;const w=focus(b.who);if(w)await wait(w);if(my!==token)return;phase='speak';await speak(b);if(my!==token)return;await wait(reduced?0:220);}
  if(my===token)enter(before);
}
const lineOf=s=>({who:nodeOf(s).speaker,text:nodeOf(s).line,key:s.node}),mainLine=()=>lineOf(state);
// Every line that could come next, whichever choice is made.
function lookAhead(){const out=[];for(const c of choicesFor(state)){out.push(...beatsReply(state.node,c.id));const s=choose(state,c.id);out.push(...beatsBefore(s),lineOf(s));}voices.fetch(out);}
async function enter(before){
  const my=++token,n=nodeOf(state),s=SHOTS[state.node],newChapter=!before||nodeOf(before).chapter!==n.chapter,change=!current||getSetId(s)!==currentId||newChapter,opening=[...beatsBefore(state),mainLine()][0];phase='move';voices.prefetch([...beatsBefore(state),mainLine()]);
  if(change){await fadeOut();clearHud();if(my!==token)return;const mustCard=newChapter&&!n.ending;card.replaceChildren();if(mustCard){const c=pack().CHAPTERS.find(c=>c.id===n.chapter);card.append(el('p',null,c.time),el('h2',null,c.title));card.classList.add('on');}
    await Promise.all([ensure(s.set),household(s),voices.ready(opening)]);stage(s);currentId=s.set;warm();if(mustCard)await wait(reduced?500:1900);card.classList.remove('on');await fadeIn();}
  else{await household(s);if(my!==token)return;clearHud();stage(s);}
  if(my!==token)return;if(s.place)place(s.place);
  if(s.cast.some(c=>c.turn!==undefined))await wait(900);if(my!==token)return;for(const a of present)if(a.turnTo!==undefined){a.walkTo(a.actor.position.x,a.actor.position.z,a.turnTo);delete a.turnTo;}
  if(s.cast.some(c=>c.from))await wait(change?1500:1000);else await wait(change?700:450);if(my!==token)return;
  for(const b of [...beatsBefore(state),mainLine()]){await voices.ready(b);if(my!==token)return;const w=focus(b.who);if(w)await wait(w);if(my!==token)return;phase='speak';await speak(b);if(my!==token)return;await wait(reduced?0:220);if(my!==token)return;}
  if(complete(state)){phase='end';const e=endingOf(state),box=el('div','ending');box.append(el('p','who',e.subtitle),el('h2',null,e.title));caption.prepend(box);options.hidden=false;hud.classList.add('choosing');
    const again=el('button','opt','Play again');again.type='button';again.onclick=()=>{clearState(tale);state=createState(tale);enter(null);};const next=otherTale(),more=el('button','opt','Play '+STORIES[next].name);more.type='button';more.onclick=async()=>{more.disabled=true;chooseTale(next);setTimeout(()=>voices.keep(),30000);enter(null);};const book=el('button','opt','Review your notebook');book.type='button';book.onclick=openBook;options.replaceChildren(book,again,more);}
  else offer();
}
// ---- Looking round the house: no story, only doors ------------------------------------------
async function visit(at){
  const my=++token,s=shotAt(at),p=PLACES[at.place],same=s.set===currentId;phase='wander';
  if(!same){await fadeOut();if(my!==token)return;clearHud();await ensure(s.set);if(my!==token)return;}
  stage(s);currentId=s.set;if(!same)await fadeIn();if(my!==token)return;
  const box=el('div','said');box.append(el('p','who',p.name+', '+HOURS[at.hour]),el('p','words',p.about));caption.replaceChildren(box);
  options.replaceChildren();for(const w of [...waysFrom(at),{id:'title',text:'Back to the title'}]){const b=el('button','opt',w.text);b.type='button';b.dataset.choice=w.id;b.onclick=()=>{if(phase!=='wander'||my!==token)return;if(w.at)visit(w.at);else leaveWalk();};options.append(b);}
  options.hidden=false;hud.classList.add('choosing','walk');
}
let leaveWalk=()=>{};
let currentId='';const getSetId=s=>s.set;
function place(t){const p=$('place');p.textContent=t;p.classList.add('on');setTimeout(()=>p.classList.remove('on'),3600);}
function warm(){ // build the likely next room while the player is reading
  const ids=[...new Set(nodeOf(state).choices.map(c=>SHOTS[c.next]?.set).filter(Boolean))].filter(i=>!sets.has(i));setTimeout(async()=>{for(const i of ids.slice(0,1)){await ensure(i);if(phase==='move'||inVR())return;/* building a room stalls the picture: in a headset only behind the black */const s=getSet(i);renderer.compile(s.scene,camera);const k=sets.get(currentId);if(k){sets.delete(currentId);sets.set(currentId,k);}}},1600);
}
function openBook(){$('book-title').textContent='Notebook';if(listener.handsFree&&listener.active)listener.stop();const b=$('book-body');b.replaceChildren(el('p','lead',leadOf(state)));const f=factList(state);if(!f.length)b.append(el('p',null,'Nothing recorded yet.'));for(const x of f)b.append(el('h3',null,x.title),el('p',null,x.body),el('p','src',x.kind+' • '+x.source));for(const x of promiseList(state))b.append(el('h3',null,x.title),el('p',null,x.body));if(inVR())vr.openBook();else $('book').showModal();}
// ---- Frame ---------------------------------------------------------------------------------
const tmp=new T.Vector3(),dir=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ');
const TABLES={dining_night:.753,study_day:.797}; // seated here, hands lie on the table: its height
// Each person is a large share of the picture's cost, and dinner has them all: draw only those the camera can see.
// Everyone is drawn for a moment on entering, so that nothing has to be loaded when the view turns to them.
const sight=new T.Frustum(),sightM=new T.Matrix4(),around=new T.Sphere(new T.Vector3(),1.25);
function inView(){const c=inVR()?renderer.xr.getCamera(camera):camera;sight.setFromProjectionMatrix(sightM.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));for(const a of present){around.center.copy(a.actor.position).setY(.95);a.fresh=Math.max(0,(a.fresh??3)-1);a.actor.visible=a.fresh>0||sight.intersectsSphere(around);}}
let review=null; // stepped time for looking at movement frame by frame
function people(t,level,speaker,shape=REST){
  const said=review?review.said:line;if(speaker&&said){const q=review?t-said.from:(performance.now()-said.start)/1000;let i=said.cued??-1;while(i+1<said.times.length&&said.times[i+1]<=q+.18){const kind=cueOf(said.words[++i]);if(kind)speaker.cue?.(kind);}said.cued=i;} // hands start a little before the word
  for(const a of present){a.table=TABLES[shot?.set];a.lookAt??=new T.Vector3();updateFigure(a.light,current.probe,a.actor.position.x,a.actor.position.z,a.lit===current?.08:1,FACES[shot?.set]??current.set.lift??1);a.lit=current;if(!speaker||a===speaker||a.id===nodeOf(state).speaker)a.lookAt.copy(inVR()?vr.viewer:camera.position);else a.lookAt.copy(speaker.actor.position).setY(1.5);const walking=Boolean(a.path);a.heard=speaker&&a!==speaker?level:0;a.update(t,a===speaker?level:0,a===speaker?shape:REST);if(walking&&a.path){const s=a.steps;if(s!==steps&&a.path&&Math.hypot(a.path.x-a.actor.position.x,a.path.z-a.actor.position.z)>.15){steps=s;ambience.step();}}}
}
function frame(now,xrFrame){
  const t=review?review.t:now/1000;if(!current)return;
  if(line){const q=(now-line.start)/1000;line.spans.forEach((s,i)=>{if(line.times[i]<=q)s.classList.add('on');});if(q>line.end+.25)line.done();}
  if(inVR()){frameVR(now,t,xrFrame);return;}
  const k=Math.min(1,(now-view.t0)/view.dur),e=k*k*k*(k*(6*k-15)+10);view.eye.lerpVectors(view.fromEye,view.toEye,e);view.look.lerpVectors(view.fromLook,view.toLook,e);
  const live=reduced?0:1,drift=shot?.drift?live:0;tmp.copy(view.eye);tmp.x+=live*.010*Math.sin(t*.47)+drift*.30*Math.sin(t*.10);tmp.y+=live*.007*Math.sin(t*.93);tmp.z+=drift*.18*Math.sin(t*.07);camera.position.copy(tmp);camera.lookAt(view.look);
  euler.setFromQuaternion(camera.quaternion,'YXZ');look.yaw+=(look.ty-look.yaw)*.14;look.pitch+=(look.tp-look.pitch)*.14;euler.y+=look.yaw;euler.x+=look.pitch;camera.quaternion.setFromEuler(euler);camera.updateMatrixWorld();
  if(current.fires)for(const c of current.fires)c.value=t;
  if(!review)people(t,talkLevel(now),line?.who,lips(now));inView();
  if(sheet.visible){const u=Math.min(1,(now-sheet.userData.t)/900),q=1-(1-u)**3;dir.set(0,-.02-.20*(1-q)+(camera.aspect<.8?.035:.02),-.46).applyMatrix4(camera.matrixWorld);sheet.position.copy(dir);sheet.quaternion.copy(camera.quaternion);sheet.rotateX(-.22-.5*(1-q));sheet.rotateZ(.03+.01*Math.sin(t*.8));if(sheet.parent!==current.scene)current.scene.add(sheet);}
  drawn=picture.ok?picture.render(current.scene,camera,t):(renderer.render(current.scene,camera),{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
}
// In a headset the head is the camera. Nothing sways, and the film look is part of each surface instead of a later pass.
function frameVR(now,t,xrFrame){
  vr.update(now,xrFrame,current.scene);if(!inVR())return;voices.listen(vr.viewer,vr.forward);if(filmed!==current){filmed=current;film(current.scene);}
  if(current.fires)for(const c of current.fires)c.value=t;people(t,talkLevel(now),line?.who,lips(now));inView();
  if(sheet.visible){const [ex,ey,ez]=shot.eye,a=Math.atan2(ex-shot.look[0],ez-shot.look[2]);sheet.position.set(ex-Math.sin(a)*.64,ey+.045,ez-Math.cos(a)*.64);sheet.rotation.set(-.06,a,0,'YXZ');sheet.scale.setScalar(1.15);if(sheet.parent!==current.scene)current.scene.add(sheet);}
  renderer.render(current.scene,camera);drawn={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
}
let filmed=null;const film=scene=>scene.traverse(o=>{for(const m of [o.material].flat())if(m&&m.blending!==T.AdditiveBlending&&o!==sheet&&!inHeadset(o))m.toneMapped=true;}),inHeadset=o=>{for(let p=o;p;p=p.parent)if(p===vr.root)return true;return false;};
async function offerVR(){
  let flat=null;vr=createHeadset({renderer,camera,skip:()=>line?.done(),speaker:()=>line?{at:line.who?.actor.position??null}:null,tap:()=>ambience.tap(),
    onStart(){flat={map:renderer.toneMapping,near:camera.near};renderer.toneMapping=T.CustomToneMapping;camera.near=.08;filmed=null;for(const a of [...actors.values()].map(a=>a.actor).concat([...sets.values()].map(q=>q.scene)))setLighter(a,true);if(!listener.handsFree)listener.stop();if($('book').open){$('book').close();}},
    onEnd(){renderer.xr.enabled=false;renderer.toneMapping=flat.map;camera.near=flat.near;for(const a of [...actors.values()].map(a=>a.actor).concat([...sets.values()].map(q=>q.scene)))setLighter(a,false);voices.from=null;sheet.scale.setScalar(1);sheet.rotation.order='XYZ';resize();aim(shot,true);showVR();}});vr.go(shot,true);
  const buttons=[$('enter-vr'),$('vr')],showVR=()=>{for(const b of buttons)b.hidden=false;},able=await vr.supported();offerEar(able);if(!able)return;showVR();
  for(const b of buttons)b.onclick=async()=>{if(inVR())return;ambience.start();try{await vr.start();}catch(e){note('VR could not start: '+e.message);}};
}
// Speaking the lines where the browser cannot listen by itself, or where it could not in a headset. The player asks for it once,
// on the page, since a headset may not be able to show the question about the microphone during play.
let canHear=false;
async function offerEar(headset){
  if(globalThis.SocietyMic||!earPossible()||hasRecogniser()&&!headset)return;const b=$('speak'),say=t=>{b.textContent=t;const h=$('speak-here');if(h)h.textContent=t;};canHear=true;b.hidden=false;let busy=false;
  const on=async again=>{if(busy)return;busy=true;say('Getting ready to listen…');
    const ear=createEar({onText:(...a)=>heard(...a),onState:earState,onProgress:k=>say(`Getting ready to listen… ${k}%`)});
    try{await Promise.race([firstLines(),wait(8000)]);await ear.setup();if(listener.active)listener.stop();listener=ear;canHear=false;micReady=micKnown=true;b.hidden=true;if(!again){earOn=true;try{localStorage.setItem('society-speak','on');localStorage.setItem('society-ear','on');}catch{}note('Listening is on. When it is your turn, say one of the lines.');}else if(!earOn)ear.rest();showEarTool();if(phase==='choose'&&!complete(state))offer();}
    catch(e){busy=false;ear.rest();say('Speak your lines aloud');note(e?.name==='NotAllowedError'?'The microphone is not allowed. You can allow it for this page in the browser, or choose your lines by hand.':'Listening could not start. Choose your lines by hand.');}};
  b.onclick=()=>{ambience.start();note('What you say stays on this device. The first time downloads 28 MB.');on();};
  let asked=false;try{asked=localStorage.getItem('society-speak')==='on'&&(await navigator.permissions.query({name:'microphone'})).state==='granted';}catch{}if(asked)on(true);
}
function controls(cv){let d=null;cv.addEventListener('pointerdown',e=>{d={x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture?.(e.pointerId);});
  cv.addEventListener('pointermove',e=>{if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.x=e.clientX;d.y=e.clientY;d.m+=Math.hypot(dx,dy);if(d.m<8)return;const s=camera.fov*Math.PI/180/innerHeight*1.15;look.ty=Math.max(-2.4,Math.min(2.4,look.ty+dx*s));look.tp=Math.max(-.8,Math.min(.8,look.tp+dy*s));});
  const up=()=>{if(d&&d.m<8&&line)line.done();d=null;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{d=null;});
  addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;const v={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.09],ArrowDown:[0,-.09]}[e.key];if(v){look.ty+=v[0];look.tp=Math.max(-.8,Math.min(.8,look.tp+v[1]));e.preventDefault();}if((e.key===' '||e.key==='Enter')&&line&&e.target===document.body)line.done();if(phase==='choose'&&/^[1-4]$/.test(e.key))options.querySelectorAll('.opt')[e.key-1]?.click();});}
// Which story the title offers. Its saved place, if any, is picked up again.
const otherTale=()=>{const k=Object.keys(STORIES);return k[(k.indexOf(tale)+1)%k.length];};
function showTale(){
  const p=STORIES[tale],going=state.revision>0;$('season').textContent=p.season;$('tagline').textContent=p.tagline;$('begin').textContent=going?p.resume:'Begin';$('fresh').hidden=!going;
  for(const b of $('tales').children)b.setAttribute('aria-pressed',String(b.dataset.tale===tale));
}
function chooseTale(id){tale=id;const saved=loadState(id).state;state=complete(saved)?createState(id):saved;voices.open(id);firstLines();try{localStorage.setItem('society-tale',id);}catch{}showTale();}
const firstLines=()=>voices.fetch([...beatsBefore(state),mainLine()]);
async function boot(){
  const bar=$('bar'),tick=(p,t)=>{bar.style.width=p+'%';$('load-text').textContent=t;};tick(8,'Opening the house');
  art=await prepareEstate();tick(45,'Dressing the household');await wait(20);await prepareCast();
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.outputEncoding=T.sRGBEncoding;$('stage').append(renderer.domElement);picture=createPicture(renderer);if(!picture.ok){renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;}camera=new T.PerspectiveCamera(44,1,.06,420);resize();addEventListener('resize',resize);controls(renderer.domElement);
  sheet=new T.Mesh(new T.PlaneGeometry(.31,.19),new T.MeshBasicMaterial({map:letterFor(pack()),side:T.DoubleSide}));sheet.visible=false;tick(70,'Lighting the lamps');await wait(20);
  await ensure(TITLE.set);stage(TITLE);currentId=TITLE.set;renderer.compile(current.scene,camera);renderer.setAnimationLoop(frame);
  let last='story';try{last=localStorage.getItem('society-tale')??last;}catch{}chooseTale(STORIES[last]?last:'story');phase='title';
  // Have the story's own first room standing before the title is shown, so that Begin begins.
  tick(88,'Preparing the first room');await wait(20);{const s=SHOTS[state.node];try{await Promise.all([ensure(s.set),household(s),Promise.race([firstLines(),wait(6000)])]);renderer.compile(getSet(s.set).scene,camera);}catch(e){console.warn(e);}}tick(100,'');$('loader').classList.add('gone');
  for(const [id,p] of Object.entries(STORIES)){const b=el('button','tale',p.name);b.type='button';b.dataset.tale=id;b.onclick=()=>chooseTale(id);$('tales').append(b);}showTale();$('title').classList.add('on');
  let starting=false;
  const go=s=>{if(starting)return;starting=true;ambience.start();listener.prepare?.();setTimeout(()=>voices.keep(),30000);ambience.set(currentId);state=s;$('title').classList.remove('on');$('title').inert=true;$('tools').hidden=false;enter(null);};
  $('begin').onclick=()=>go(state);$('fresh').onclick=()=>{clearState(tale);go(createState(tale));};
  $('wander').onclick=()=>{if(starting)return;starting=true;ambience.start();$('title').classList.remove('on');$('title').inert=true;$('open-book').hidden=true;$('tools').hidden=false;visit({place:'hall',hour:'day',spot:0});};
  leaveWalk=async()=>{const my=++token;phase='move';await fadeOut();clearHud();await ensure(TITLE.set);if(my!==token)return;stage(TITLE);currentId=TITLE.set;$('open-book').hidden=false;$('tools').hidden=true;$('title').inert=false;$('title').classList.add('on');phase='title';starting=false;showTale();await fadeIn();};
  $('open-book').onclick=openBook;$('ran').onclick=showRun;$('close-book').onclick=()=>$('book').close();$('book').addEventListener('close',()=>{if(listener.handsFree&&micReady&&earOn&&phase==='choose'&&!complete(state))listen();});
  offerVR();
  $('sound').onclick=()=>{const on=ambience.toggle();voices.muted=!on;$('sound').textContent=on?'Sound on':'Sound off';};
  document.documentElement.dataset.ready='1';
}
boot().catch(e=>{console.error(e);$('load-text').textContent='The 3D scene could not start on this device: '+e.message+' ';const a=el('a',null,'Play the text version instead');a.href='./text.html';$('load-text').append(a);});
if('serviceWorker' in navigator&&!globalThis.SocietyMic&&location.protocol!=='file:')setTimeout(()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}),8000); // the copy for offline play waits its turn
if(globalThis.SocietyMic)document.documentElement.classList.add('app');
globalThis.ashbourne={async jump(node){const p=packWith(node);if(p.id!==tale)chooseTale(p.id);token++;line=null;for(const a of present)a.speaking=false;state={...state,node};const s=SHOTS[node];await Promise.all([ensure(s.set),household(s)]);stage(s);currentId=s.set;$('title').classList.remove('on');fade.classList.remove('on');clearHud();for(const a of present){const c=s.cast.find(q=>q.id===a.id);a.place(c.x,c.z,c.face,c.pose);delete a.turnTo;}},say(){speak(mainLine());if(line)line.start-=3000;},offer,get:()=>({phase,node:state.node,set:currentId,present:present.map(a=>a.id),drawn:present.filter(a=>a.actor.visible).map(a=>a.id),calls:drawn.calls,triangles:drawn.triangles,textures:renderer.info.memory.textures}),skip:()=>line?.done(),
  // Review view: one person, seen from an angle around them.
  portrait(id,angle=0,dist=.62,y=1.6,drop=0){const q=present.find(a=>a.id===id);if(!q)return;const p=q.actor.position,f=q.actor.rotation.y+angle,h=q.height/1.77;hud.style.display='none';aim({eye:[p.x+Math.sin(f)*dist,y*h,p.z+Math.cos(f)*dist],look:[p.x,(y-drop)*h,p.z]},true);},
  // Review view: hold an expression, e.g. {talk:1}.
  hold(id,face){const q=present.find(a=>a.id===id);if(q)q.held=face;},
  // Review view: stop the clock and move it on by hand, with one person speaking or silent.
  clock({who,say,by=0,words}){review??={t:performance.now()/1000,who:null};if(who!==undefined){review.who=say?present.find(a=>a.id===who):null;for(const a of present)a.speaking=a===review.who;}
    if(words){const list=words.split(/\s+/),times=[];let at=.2;for(const w of list){times.push(at);at+=lengthOf(w)+pauseAfter(w);}review.said={words:list,said:list.map(sounds),times,end:at,from:review.t};review.who.mood=moodOf(words);}
    for(let left=by/1000;left>1e-6;left-=1/60){const d=Math.min(left,1/60);review.t+=d;const q=review.t,syl=Math.max(0,Math.sin(q*13+1.5*Math.sin(q*2.3)))*(.35+.65*Math.max(0,Math.sin(q*1.9))**.5);const m=review.said&&shapeAt(review.said,q-review.said.from),open=m&&m!==REST;people(q,review.who?(m?(open?.25+.5*m.jaw:0):syl):0,review.who,m||REST);}
    renderer.setAnimationLoop(null);frame(performance.now());},visit,vr:()=>vr?.report()??null,state:()=>JSON.parse(JSON.stringify(state)),
  put(id,x,z,face=0,pose){const a=present.find(a=>a.id===id);a?.place(x,z,face,pose??a.pose);},
  walk(id,x,z,face){present.find(a=>a.id===id)?.walkTo(x,z,face);},
  near(n){camera.near=n;camera.updateProjectionMatrix();},
  // Review view: any room from any point.
  async view(set,eye,at,cast=[]){hud.style.display='none';$('title').classList.remove('on');fade.classList.remove('on');await Promise.all([ensure(set),household({cast})]);stage({set,eye,look:at,cast});aim({eye,look:at},true);},look:()=>picture.look,
  voice:()=>line?.voiced?voices.level():0,setLook(y,p){look.ty=look.yaw=y;look.tp=look.pitch=p;}};
