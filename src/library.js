import {nodeOf,choicesFor,choose,complete,factList,promiseList,leadOf,createState} from './core.js';
import {PEOPLE,LETTER_QUOTE} from '../story/content.js';
import {loadState,saveState,clearState} from './save.js';
import {createPerformance} from './performance.js';
import {buildRoom,SPOTS} from './room.js';
import {PinchGate,spotOffset} from './pinch.js';
import {deriveStaging,isNearLetter,LETTER_POSITION} from './staging.js';
import {SessionTelemetry,formatTelemetry} from './telemetry.js';
import {SessionQuality,qualityMode} from './quest-quality.js';
import {GARDEN_JPEG,PORTRAIT_JPEG,LANDSCAPE_JPEG} from '../assets/library-art.js';
import {prepareModels} from './models.js';
import {prepareSurfaces} from './surfaces.js';
import {applyStaticBake} from './static-bake.js';
import {prepareThomas,attachThomas} from './thomas3d.js';
import {SHOTS} from './staging3d.js';
import {createGloves} from './xr-hands.js';
import {createSceneVoice} from './scene-voice.js';

const T=globalThis.THREE,$=id=>document.getElementById(id);
let state=loadState('slice').state, renderer,scene,camera,room,rig,session=null,activeSpot='door',panelMode='story',panelNeedsAnchor=false,panelRecenter=false,travel=null, panel, panelCanvas, panelCtx, panelTexture, panelTargets=[], xrFrame=null, fade, notes=[], frameSamples=[], lastFrame=0, renderedFrameCount=0, lastMetrics=0;
let pointerHover=false,look={yaw:0,pitch:0},drag=null;const viewerWorld=new T.Vector3();
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const telemetry=new SessionTelemetry(),voice=createSceneVoice(),headForward=new T.Vector3(),headTurn=new T.Quaternion();
let gloves=null,handsSeenAt=null,handsMissing=false,spoken=false;
let xrQuality=null,qualityReadyAt=null;
const qualitySelect=$('xr-quality');
function qualityReport(){return xrQuality?.snapshot()??null;}
function qualityText(){const q=qualityReport();if(!q)return 'Quest quality: no session';const w=q.timing;return 'Quest quality: '+q.mode+' | requested scale '+q.requestedScale+' | foveation '+q.foveationStatus+' '+(q.reportedFoveation??'—')+(w?' | '+w.observedHz.toFixed(1)+' callback Hz, p95 '+w.p95.toFixed(1)+' ms, late intervals '+(100*w.lateFraction).toFixed(1)+'%':' | pacing not yet sampled');}
const gates=new Map(), hands=new Map(), trackerOrigin=new T.Vector3(), trackerTip=new T.Vector3();
const ray=new T.Raycaster(), mouse=new T.Vector2();
const stage=$('view'), status=$('xr-status');
function elem(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
function btn(text,cls,fn){const b=elem('button',cls,text);b.type='button';b.onclick=fn;return b;}
const performer=createPerformance({choices:()=>choicesFor(state),choose:id=>act(id,state.revision,state.node),notify:t=>{status.textContent=t;}});
function updateFlat(){
  const n=nodeOf(state),p=PEOPLE[n.speaker],out=$('story-panel');out.replaceChildren();
  out.append(elem('p','eyebrow','Saturday morning • Library'),elem('h2',null,n.title),elem('p','description',n.description),elem('p','speaker',p.name));
  if(state.node==='letter_read'){
    const paper=elem('blockquote','evidence-paper');paper.append(elem('p','eyebrow','Private & confidential'),elem('p','paper-quote',LETTER_QUOTE),elem('p','small','This copy has no visible signature. It is an allegation, not proof.'));out.append(paper);
  }else out.append(elem('p','line',n.line));
  if(!complete(state)){
    out.append(elem('p','prompt','What do you do?'));const wrap=elem('div','choices');
    for(const c of choicesFor(state)){const b=btn(c.text,'choice',()=>act(c.id,state.revision,state.node));b.dataset.choice=c.id;wrap.append(b);}out.append(performer.controls({node:state.node,speaker:n.speaker,text:n.line}),wrap);
  }else{
    out.append(elem('p','ending-title','Library excerpt complete'),btn('Return to the title screen','primary',()=>location.assign('./text.html')));
  }
  const notebook=elem('details','lead-panel');notebook.append(elem('summary',null,'Notebook • '+factList(state).length+' evidence'));
  notebook.append(elem('p',null,leadOf(state)));
  for(const f of factList(state))notebook.append(elem('h3',null,f.title),elem('p',null,f.body),elem('p','entry-meta','Source: '+f.source));
  for(const p of promiseList(state))notebook.append(elem('h3',null,p.title),elem('p',null,p.body));
  out.append(notebook);
  const reset=btn('Reset library excerpt','secondary danger',()=>{
    // In-page confirmation: native dialogs are unavailable in embedded previews.
    if(reset.dataset.armed!=='1'){reset.dataset.armed='1';reset.textContent='Tap again to delete this progress';return;}
    {const cleared=clearState('slice');state=createState('slice');panelMode='story';updateFlat();applyStaging();drawPanel();status.textContent=cleared?'Library progress reset.':'Session reset; saved progress could not be cleared.';}});
  out.append(reset);
  $('inspect-letter').disabled=!choicesFor(state).some(x=>x.id==='inspect');
}
function applyStaging(){
  if(!room)return;const v=deriveStaging(state);
  pointerHover=false;room.letterHover.visible=false;renderer.domElement.style.cursor='default';room.envelope.visible=v.envelope;room.letter.visible=v.openLetter;room.actor.visible=v.thomas;
  $('scene-caption').textContent=state.node==='hale_library'?'Mrs Hale speaks off-screen in this prototype.':v.canInspect?'Drag to look around • Tap the letter to inspect it':'Drag to look around';
}
function act(id,revision,node){
  if(revision!==state.revision||node!==state.node)return;
  try{
    const before=state;state=choose(state,id);const ok=saveState(state);panelMode='story';updateFlat();applyStaging();drawPanel();if(session)speakLine();
    if(nodeOf(before).speaker==='thomas'){const d=k=>(state[k].thomas??0)-(before[k].thomas??0);room?.characterRig?.answer(d('trust')-d('suspicion'));}
    if(!ok)status.textContent='Progress could not be saved on this device.';
    else if(factList(state).length>factList(before).length)status.textContent='Notebook updated. Progress saved.';
  }catch(e){status.textContent=e.message;}
}
// Only lines with a cast recording are heard. Thomas is heard from where he stands, Mrs Hale (off-screen) from her words.
function speakLine(){
  const who=nodeOf(state).speaker,a=room.actor.position;
  voice.say(state.node,who==='thomas'?{x:a.x,y:1.6,z:a.z}:who==='narrator'?null:panel.position.clone());
}
function setView(which){
  if(!SPOTS[which])return;
  activeSpot=which;pointerHover=false;const s=SPOTS[which];
  if(session||!camera)return;
  camera.position.set(s.x,1.56,s.z);
  if(which==='desk'){camera.fov=72;camera.lookAt(.14,.95,-.72);}else{camera.fov=63;camera.lookAt(-.15,1.20,-1.30);}
  const e=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');look={yaw:e.y,pitch:e.x};
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
// Touch, mouse and arrow-key look for the flat build. The headset always owns its own view.
function turnView(dYaw,dPitch){
  if(session||!camera)return;
  look.yaw+=dYaw;look.pitch=Math.max(-1.1,Math.min(1.1,look.pitch+dPitch));
  camera.rotation.set(look.pitch,look.yaw,0,'YXZ');camera.updateMatrixWorld();
}
function loadArtImage(src){return new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src;});}
async function setup(){
  const [garden,portrait,landscape,models,surfaces,thomas]=await Promise.all([loadArtImage(GARDEN_JPEG),loadArtImage(PORTRAIT_JPEG),loadArtImage(LANDSCAPE_JPEG),prepareModels(),prepareSurfaces(),prepareThomas()]);
  setupRenderer({garden,portrait,landscape,models,surfaces,thomas});await configureXR();
}
function setupRenderer(art){
  renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.NoToneMapping;
  renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');
  scene=new T.Scene();rig=new T.Group();scene.add(rig);
  camera=new T.PerspectiveCamera(63,1,.05,30);rig.add(camera);
  room=buildRoom(scene,art);room.staticBake=applyStaticBake(scene,room);room.characterRig=attachThomas(room,art.thomas,SPOTS.door);
  // One-time scene capture for static specular response, never refreshed per frame.
  // No visible character, UI or interaction state is baked into the environment.
  const capture=new T.WebGLCubeRenderTarget(128,{format:T.RGBAFormat,generateMipmaps:false,minFilter:T.LinearFilter});
  const cube=new T.CubeCamera(.1,20,capture);cube.position.set(.13,1.62,1.85);room.actor.visible=false;
  cube.update(renderer,scene);room.actor.visible=true;
  const pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromCubemap(capture.texture);
  scene.environment=env.texture;pmrem.dispose();capture.dispose();
  panelCanvas=document.createElement('canvas');panelCanvas.width=1024;panelCanvas.height=1024;
  panelCtx=panelCanvas.getContext('2d');panelTexture=new T.CanvasTexture(panelCanvas);
  panelTexture.encoding=T.sRGBEncoding;panelTexture.minFilter=T.LinearMipmapLinearFilter;panelTexture.magFilter=T.LinearFilter;panelTexture.anisotropy=4; // steady small text as the head moves
  panel=new T.Mesh(new T.PlaneGeometry(1.02,1.02),new T.MeshBasicMaterial({map:panelTexture,side:T.DoubleSide}));
  panel.name='Story panel';panel.scale.setScalar(.88);panel.position.set(0,1.45,.8);scene.add(panel);
  const fadeMat=new T.MeshBasicMaterial({color:'#000000',side:T.BackSide,transparent:true,opacity:0,depthTest:false,depthWrite:false});
  fade=new T.Mesh(new T.SphereGeometry(.30,12,8),fadeMat);fade.renderOrder=999;fade.frustumCulled=false;scene.add(fade);
  for(const key of ['left','right']){
    const group=new T.Group(),tip=new T.Mesh(new T.SphereGeometry(.013,8,6),new T.MeshBasicMaterial({color:'#efdb9b'}));
    const points=new Float32Array(6),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(points,3));
    const line=new T.Line(geo,new T.LineBasicMaterial({color:'#efdb9b',transparent:true,opacity:.75,depthTest:false}));group.add(tip,line);scene.add(group);
    hands.set(key,{group,tip,line,points});gates.set(key,new PinchGate());group.visible=false;
  }
  gloves=createGloves(rig);
  drawPanel();setView('door');stage.prepend(renderer.domElement);
  const resize=()=>{if(session)return;const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(stage);resize();
  // Compile all known materials before presenting; a physical device test is still required.
  room.letter.visible=true;room.envelope.visible=true;room.letterHover.visible=true;room.actor.visible=true;for(const h of [...hands.values(),...Object.values(gloves.gloves)])h.group.visible=true;renderer.compile(scene,camera);
  for(const h of [...hands.values(),...Object.values(gloves.gloves)])h.group.visible=false;panel.visible=false;fade.visible=false;applyStaging();
  function pointerHitsLetter(e){
    if(session||state.node!=='letter_entry')return false;
    const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mouse,camera);
    return ray.intersectObject(room.letterHit,false).length>0;
  }
  const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('role','application');
  canvas.setAttribute('aria-label','3D library. Drag or use the arrow keys to look around. The same choices are listed as buttons.');
  canvas.addEventListener('pointerdown',e=>{if(session||!e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};canvas.setPointerCapture?.(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.travel+=Math.hypot(dx,dy);
    if(drag.travel<8)return;
    const perPixel=camera.fov*Math.PI/180/Math.max(1,canvas.clientHeight);turnView(dx*perPixel,dy*perPixel);
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  canvas.addEventListener('keydown',e=>{const step={ArrowLeft:[.09,0],ArrowRight:[-.09,0],ArrowUp:[0,.07],ArrowDown:[0,-.07]}[e.key];if(step&&!session){e.preventDefault();turnView(...step);}});
  renderer.domElement.addEventListener('pointermove',e=>{if(drag?.travel>=8)return;pointerHover=pointerHitsLetter(e);renderer.domElement.style.cursor=pointerHover?'pointer':'default';});
  renderer.domElement.addEventListener('pointerleave',()=>{pointerHover=false;renderer.domElement.style.cursor='default';});
  renderer.domElement.addEventListener('pointerup',e=>{const looked=drag?.id===e.pointerId&&drag.travel>=8;drag=null;if(!looked&&pointerHitsLetter(e))act('inspect',state.revision,state.node);});
  renderer.setAnimationLoop(renderFrame);
}
function wrapText(ctx,text,x,y,maxWidth,lineHeight,maxLines=5){
  const words=text.split(/\s+/);let line='',count=0;
  for(let i=0;i<words.length;i++){
    const test=line?line+' '+words[i]:words[i];
    if(ctx.measureText(test).width>maxWidth&&line){
      ctx.fillText(line,x,y);y+=lineHeight;count++;
      if(count>=maxLines-1){const remaining=words.slice(i).join(' ');let clipped=remaining;while(ctx.measureText(clipped).width>maxWidth-25&&clipped.length)clipped=clipped.slice(0,-1);ctx.fillText(clipped+(clipped!==remaining?'…':''),x,y);return y+lineHeight;}
      line=words[i];
    }else line=test;
  }
  if(line&&count<maxLines){ctx.fillText(line,x,y);y+=lineHeight;}return y;
}
function drawPanel(){
  if(!panelCtx)return;const g=panelCtx,w=1024,h=1024,n=nodeOf(state);panelTargets=[];
  g.fillStyle='#192e29';g.fillRect(0,0,w,h);g.strokeStyle='#b79861';g.lineWidth=5;g.strokeRect(12,12,1000,1000);
  g.fillStyle='#e6d3ac';g.font='600 25px Arial';g.fillText('SOCIETY  /  THE LIBRARY',42,62);
  g.strokeStyle='#a3834e';g.lineWidth=2;g.beginPath();g.moveTo(42,82);g.lineTo(982,82);g.stroke();
  function target(id,label,x,y,width,height,{sub=false}={}){
    const isHover=[...gates.values()].some(p=>p.hover===id||p.target===id);
    g.fillStyle=isHover?'#d9c599':sub?'#304d42':'#f2ead8';g.fillRect(x,y,width,height);
    g.strokeStyle=isHover?'#f8e9ba':'#a3834e';g.lineWidth=isHover?4:2;g.strokeRect(x,y,width,height);
    g.fillStyle=isHover||!sub?'#203c31':'#f6ead1';g.font=sub?'600 27px Arial':'32px Arial';
    const multiline=g.measureText(label).width>width-38;
    wrapText(g,label,x+19,y+(multiline?30:height/2+10),width-38,32,2);
    panelTargets.push({id,x,y,w:width,h:height});
  }
  if(panelMode==='journal'){
    g.font='42px Georgia';g.fillStyle='#f6ead1';g.fillText('Notebook',42,140);
    let y=195;g.font='28px Arial';g.fillStyle='#d9c9a6';y=wrapText(g,leadOf(state),42,y,940,36,3)+20;
    for(const f of factList(state).slice(-3)){g.fillStyle='#f6ead1';g.font='600 29px Arial';g.fillText(f.title,42,y);y+=37;g.fillStyle='#d9c9a6';g.font='27px Arial';y=wrapText(g,f.body,42,y,940,34,3)+16;}
    target('system:back','Back to conversation',42,838,940,75,{sub:true});
  }else{
    g.fillStyle='#f5ecd4';g.font='42px Georgia';wrapText(g,n.title,42,138,940,47,2);
    g.fillStyle='#d0b680';g.font='600 29px Arial';g.fillText(PEOPLE[n.speaker].name,42,197);
    if(state.node==='letter_read'){
      g.fillStyle='#e7d5ad';g.fillRect(42,220,940,221);g.strokeStyle='#b49b69';g.lineWidth=2;g.strokeRect(51,229,922,203);
      g.fillStyle='#624b31';g.font='italic 25px Georgia';g.fillText('Private & confidential',72,263);g.font='34px Georgia';const y=wrapText(g,LETTER_QUOTE,72,304,880,39,3);
      g.fillStyle='#68583f';g.font='25px Arial';g.fillText('No visible signature on this copy; an allegation, not proof.',72,415);
    }else{g.fillStyle='#f5ecd4';g.font='34px Georgia';wrapText(g,n.line,42,242,940,40,5);}
    const opts=choicesFor(state);if(opts.length){
      // Every choice full-width with two lines. Four choices fit without scrolling.
      let y=463;const ht=87;
      for(const c of opts){target('choice:'+state.revision+':'+c.id,c.text,42,y,940,ht);y+=99;}
    }else{
      g.fillStyle='#e4cf9f';g.font='34px Georgia';g.fillText('The library excerpt is complete.',42,475);
      target('system:journal','Review your notebook',42,540,940,100);
    }
    target('system:journal','Notebook',42,870,220,70,{sub:true});
    target('system:move',activeSpot==='door'?'Desk':'Doorway',274,870,210,70,{sub:true});
    target('system:recenter','Reposition',496,870,254,70,{sub:true});
    target('system:exit','Exit VR',762,870,220,70,{sub:true});
  }
  if(handsMissing){
    g.fillStyle='#e9c46f';g.fillRect(24,948,976,54);g.fillStyle='#192e29';g.font='600 29px Arial';g.fillText('Put the controllers down and hold up your hands.',42,985);
  }else{g.fillStyle='#d7c6a5';g.font='24px Arial';g.fillText('Point, pinch finger and thumb, then let go on the same choice',42,989);}
  panelTexture.needsUpdate=true;
}
// `keep` is the target already pointed at: it gets a small margin, so the wobble of a pinch does not lose it.
function targetAt(raycaster,tip,keep=null,margin=0){
  if(!panel?.visible||travel)return null;
  const inspect=choicesFor(state).some(x=>x.id==='inspect');
  if(inspect&&isNearLetter(tip))return {id:'choice:'+state.revision+':inspect',point:new T.Vector3(LETTER_POSITION.x,LETTER_POSITION.y,LETTER_POSITION.z)};
  if(!raycaster)return null;
  const hit=raycaster.intersectObject(panel,false)[0];
  const letterHit=inspect?raycaster.intersectObject(room.letterHit,false)[0]:null;
  if(letterHit&&(!hit||letterHit.distance<hit.distance))return {id:'choice:'+state.revision+':inspect',point:letterHit.point};
  if(hit?.uv){
    const x=hit.uv.x*1024,y=(1-hit.uv.y)*1024;
    const within=(t,m)=>x>=t.x-m&&x<=t.x+t.w+m&&y>=t.y-m&&y<=t.y+t.h+m;
    const target=panelTargets.find(t=>t.id===keep&&within(t,margin))??panelTargets.find(t=>within(t,0));
    return {id:target?.id??null,point:hit.point};
  }
  return null;
}
function select(target){
  if(!target||travel)return;
  if(target.startsWith('choice:')){const [,rev,id]=target.split(':');act(id,Number(rev),state.node);return;}
  if(target==='system:journal'){panelMode='journal';drawPanel();}
  if(target==='system:back'){panelMode='story';drawPanel();}
  if(target==='system:recenter'&&session){panelRecenter=true;for(const g of gates.values())g.reset();}
  if(target==='system:exit'){session?.end().catch(()=>{});}
  if(target==='system:move'&&session){travel={start:performance.now(),to:activeSpot==='door'?'desk':'door',moved:false};fade.visible=true;}
}
function anchorAt(head,direction){
  direction.y=0;if(direction.lengthSq()<.001)direction.set(0,0,-1);direction.normalize();
  const right=new T.Vector3().crossVectors(direction,new T.Vector3(0,1,0)).normalize();
  // Equal angular size at both spots. At the desk it floats nearer, above the blotter and in front
  // of the lamp, so a seated player's lower buttons are never buried in the furniture.
  const atDesk=activeSpot==='desk',k=atDesk?.95/1.40:1;
  panel.scale.setScalar(.88*k);panel.position.copy(head).addScaledVector(direction,1.40*k).addScaledVector(right,-.34*k);
  panel.position.y=Math.max(atDesk?1.18:.82,head.y-.21*k);panel.lookAt(head.x,panel.position.y,head.z);panel.updateMatrixWorld(true);
}
function anchorPanel(viewer){
  if(!viewer)return;const p=viewer.transform.position,q=viewer.transform.orientation;
  const direction=new T.Vector3(0,0,-1).applyQuaternion(new T.Quaternion(q.x,q.y,q.z,q.w));
  const head=new T.Vector3(p.x,p.y,p.z).add(rig.position);
  anchorAt(head,direction);panelNeedsAnchor=false;panelRecenter=false;
}
function updateHands(frame,ref,now){
  const seen=new Set();let shouldRedraw=false;
  for(const source of session.inputSources){
    if(!source.hand||!['left','right'].includes(source.handedness))continue;
    const side=source.handedness,h=hands.get(side),gate=gates.get(side);seen.add(side);
    let a,b,base;
    try{a=frame.getJointPose(source.hand.get('index-finger-tip'),ref);b=frame.getJointPose(source.hand.get('thumb-tip'),ref);base=frame.getJointPose(source.hand.get('index-finger-phalanx-proximal'),ref);}catch{}
    if(!travel)gloves.update(side,source.hand,frame,ref);
    if(!a||!b||!base||travel){telemetry.hand(side,Boolean(a&&b&&base));if(gate.hover)shouldRedraw=true;gate.update({valid:false});h.group.visible=false;continue;}
    const v=a.transform.position,u=b.transform.position,r=base.transform.position;
    trackerTip.set(v.x,v.y,v.z).add(rig.position);trackerOrigin.set(r.x,r.y,r.z).add(rig.position);
    // The headset's own pointing ray is steadied and does not swing as the fingers close. It is absent while the
    // palm faces the player (the system gesture), when only the letter within reach may be touched.
    const aim=source.targetRaySpace?frame.getPose(source.targetRaySpace,ref):undefined;
    const dir=trackerTip.clone().sub(trackerOrigin).normalize();
    if(aim){const o=aim.transform.position,q=aim.transform.orientation;trackerOrigin.set(o.x,o.y,o.z).add(rig.position);dir.set(0,0,-1).applyQuaternion(headTurn.set(q.x,q.y,q.z,q.w));}else trackerOrigin.copy(trackerTip);
    if(dir.lengthSq()<.01){telemetry.hand(side,false);gate.update({valid:false});h.group.visible=false;continue;}
    telemetry.hand(side,true);ray.set(trackerOrigin,dir);const hit=targetAt(aim===null?null:ray,trackerTip,gate.pressed?gate.target:gate.hover,gate.pressed?24:8);
    const prev=gate.hover,result=gate.update({valid:true,distance:Math.hypot(v.x-u.x,v.y-u.y,v.z-u.z),target:hit?.id??null,now});
    if(prev!==gate.hover)shouldRedraw=true;
    h.group.visible=true;h.line.visible=aim!==null;h.tip.position.copy(hit?.point??trackerTip);
    const end=hit?.point??trackerTip.clone().addScaledVector(dir,.65);h.points.set([trackerTip.x,trackerTip.y,trackerTip.z,end.x,end.y,end.z]);h.line.geometry.attributes.position.needsUpdate=true;h.line.geometry.computeBoundingSphere();
    if(result){telemetry.release(side,result.endsWith(':inspect'));voice.tick();select(result);shouldRedraw=true;}
  }
  for(const [side,h] of hands)if(!seen.has(side)){telemetry.hand(side,false);const g=gates.get(side);if(g.hover)shouldRedraw=true;g.update({valid:false});h.group.visible=false;gloves.hide(side);}
  if(handsSeenAt===null||seen.size)handsSeenAt=now;
  const missing=now-handsSeenAt>2500;if(missing!==handsMissing){handsMissing=missing;shouldRedraw=true;}
  if(shouldRedraw)drawPanel();
}
function renderFrame(now,frame){
  renderedFrameCount++;
  if(!session)camera.getWorldPosition(viewerWorld);
  if(lastFrame>0&&now>lastFrame&&now-lastFrame<2000){frameSamples.push(now-lastFrame);if(frameSamples.length>600)frameSamples.shift();}lastFrame=now;
  if(session&&frame){
    const ref=renderer.xr.getReferenceSpace(),viewer=ref&&frame.getViewerPose(ref);
    telemetry.frame(now,Boolean(viewer),session.frameRate);
    if(xrQuality){if(qualityReadyAt===null)qualityReadyAt=now+2000;xrQuality.tick(session,now,Boolean(viewer)&&!travel&&!panelNeedsAnchor&&now>=qualityReadyAt&&session.visibilityState==='visible');}
    if(viewer){
      const p=viewer.transform.position;
      if(panelNeedsAnchor){const offset=spotOffset(p,SPOTS[activeSpot]);rig.position.set(offset.x,0,offset.z);rig.updateMatrixWorld(true);const fresh=!spoken;anchorPanel(viewer);if(fresh){spoken=true;speakLine();}}
      if(panelRecenter)anchorPanel(viewer);
      if(travel){
        const dt=now-travel.start;fade.visible=true;fade.material.opacity=Math.max(0,Math.min(1,dt<180?dt/180:1-(dt-180)/180));
        if(dt>=180&&!travel.moved){const off=spotOffset(p,SPOTS[travel.to]);rig.position.set(off.x,0,off.z);rig.updateMatrixWorld(true);activeSpot=travel.to;travel.moved=true;anchorPanel(viewer);drawPanel();for(const g of gates.values())g.reset();}
        fade.position.set(p.x+rig.position.x,p.y,p.z+rig.position.z);
        if(dt>=360){travel=null;fade.visible=false;}
      }
      viewerWorld.set(p.x,p.y,p.z).add(rig.position);
      {const q=viewer.transform.orientation;voice.listen(viewerWorld,headForward.set(0,0,-1).applyQuaternion(headTurn.set(q.x,q.y,q.z,q.w)));}
      if(ref)updateHands(frame,ref,now);
    }else for(const [side,g] of gates){telemetry.hand(side,false);g.reset();hands.get(side).group.visible=false;gloves.hide(side);}
  }
  room.letterHover.visible=state.node==='letter_entry'&&!travel&&(session?[...gates.values()].some(g=>g.hover==='choice:'+state.revision+':inspect'||g.target==='choice:'+state.revision+':inspect'):pointerHover);
  if(room?.actor.visible){
    const t=now*.001,dx=viewerWorld.x-room.actor.position.x,dz=viewerWorld.z-room.actor.position.z;
    const yaw=Math.max(-.66,Math.min(.66,Math.atan2(dx,dz)));
    const pitch=state.node==='letter_read'?.13:Math.max(-.14,Math.min(.14,Math.atan2(1.65-viewerWorld.y,Math.hypot(dx,dz))));
    if(room.characterRig)room.characterRig.update({viewer:viewerWorld,t,voice,text:voice.playing===state.node&&nodeOf(state).speaker==='thomas'?nodeOf(state).line:null,pose:SHOTS[state.node].cast.find(c=>c.id==='thomas')?.pose??'stand',lowered:state.node==='letter_read',reducedMotion});
    else{
    const fallbackYaw=Math.max(-.42,Math.min(.42,yaw));room.head.rotation.y=reducedMotion?fallbackYaw:room.head.rotation.y+(fallbackYaw-room.head.rotation.y)*.09;
    room.head.rotation.x=reducedMotion?pitch:room.head.rotation.x+(pitch-room.head.rotation.x)*.09;
    if(!reducedMotion){room.torso.position.y=1.22+Math.sin(t*1.6)*.003;room.head.position.y=1.65+Math.sin(t*1.6)*.002;}
    }
  }
  renderer.render(scene,camera);
  if(now-lastMetrics>1000){
    lastMetrics=now;const sorted=frameSamples.slice().sort((a,b)=>a-b),mid=sorted[Math.floor(sorted.length*.5)],p95=sorted[Math.floor(sorted.length*.95)];
    const info=renderer.info.render;
    $('metrics').textContent=['Build 0.20.3 • '+(session?'WebXR session':'Desktop/phone preview (not Quest timing)'), 'Draw calls: '+info.calls+' | Triangles: '+info.triangles,'Animation interval median: '+(mid?.toFixed(2)??'—')+' ms; p95 '+(p95?.toFixed(2)??'—')+' ms','Programs: '+(renderer.info.programs?.length??'—'),'Frames: '+renderedFrameCount,'Spot: '+activeSpot+' | Story: '+state.node+' #'+state.revision,'XR intervals are not GPU timing. Device comfort/performance not validated.',formatTelemetry(telemetry.snapshot(now)),qualityText()].join('\n');
  }
}
async function configureXR(){
  const b=$('xr-button');
  if(location.protocol==='file:'){b.textContent='VR requires trusted HTTPS';b.disabled=true;status.textContent='Portable offline 3D preview. Immersive VR requires the repository build on trusted HTTPS. File-origin saves vary by browser.';return;}
  if(!renderer||!navigator.xr){b.textContent='VR unavailable here';b.disabled=true;return;}
  try{
    if(!await navigator.xr.isSessionSupported('immersive-vr')){b.textContent='VR unavailable here';return;}
    voice.load();b.disabled=false;b.textContent='Enter hands-only VR';
    b.onclick=async()=>{
      if(session){await session.end();return;}
      b.disabled=true;qualitySelect.disabled=true;
      try{
        voice.unlock();handsSeenAt=null;handsMissing=false;spoken=false;
        const selectedMode=qualitySelect.value;
        // Only before presenting; Three r128 does not support its setter mid-session.
        renderer.xr.setFramebufferScaleFactor(qualityMode(selectedMode).scale);
        session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor','hand-tracking']});
        session.addEventListener('end',()=>{telemetry.stop(performance.now());voice.stop();xrQuality?.stop();qualityReadyAt=null;qualitySelect.disabled=false;b.disabled=false;session=null;panel.visible=false;fade.visible=false;travel=null;rig.position.set(0,0,0);setView(activeSpot);b.textContent='Enter hands-only VR';for(const [side,g] of gates){g.reset();hands.get(side).group.visible=false;gloves.hide(side);}frameSamples=[];lastFrame=0;status.textContent='VR session ended.';},{once:true});
        const entering=session;
        await renderer.xr.setSession(entering);if(session!==entering)return;
        // Holding the headset's recentre button moves the origin: bring the player back to their place in the room.
        renderer.xr.getReferenceSpace()?.addEventListener('reset',()=>{if(session===entering)panelNeedsAnchor=true;});
        telemetry.start(performance.now());
        if(entering.supportedFrameRates?.includes(72)&&entering.updateTargetFrameRate)try{await entering.updateTargetFrameRate(72);}catch{}
        if(session!==entering)return;
        xrQuality=new SessionQuality(selectedMode);xrQuality.begin(entering);qualityReadyAt=null;b.disabled=false;
        panel.visible=true;panelNeedsAnchor=true;frameSamples=[];lastFrame=0;b.textContent='Exit VR';drawPanel();
        status.textContent='In VR: point at a choice or bring one index finger near the envelope. Hover, pinch, then release on the same target. Reposition moves the panel, not you.';
      }catch(e){if(session)try{await session.end();}catch{}session=null;xrQuality?.stop();qualitySelect.disabled=false;b.disabled=false;status.textContent='Unable to enter hands-only VR: '+e.message+' Check that hand tracking is switched on in the headset’s settings.';b.textContent='Enter hands-only VR';}
    };
  }catch(e){b.textContent='VR availability unknown';status.textContent=e.message;}
}
$('door-view').onclick=()=>setView('door');$('desk-view').onclick=()=>setView('desk');
$('inspect-letter').onclick=()=>{if(choicesFor(state).some(x=>x.id==='inspect'))act('inspect',state.revision,state.node);};
$('copy-diagnostics').onclick=async()=>{try{await navigator.clipboard.writeText($('metrics').textContent);status.textContent='Diagnostics copied.';}catch{status.textContent='Select the diagnostics text to copy it.';}};
updateFlat();
setup().catch(e=>{status.textContent='3D preview unavailable: '+e.message+' The narrative options remain playable.';$('xr-button').textContent='3D unavailable';$('xr-button').disabled=true;console.error(e);});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
// Read-only test hook for deterministic, actual-runtime camera capture.
globalThis.societyQA={
  getState:()=>JSON.parse(JSON.stringify(state)),
  getQuestQuality:qualityReport,
  getCharacterSource:()=>room?.characterRig?.metrics??{source:'procedural fallback'},
  getThomas:()=>{const r=room?.characterRig;return r?{mouth:r.mouth,facing:r.man.actor.rotation.y,hands:[5,8].map(i=>r.man.bones[i].getWorldPosition(new T.Vector3()).toArray()),speaking:r.man.speaking}:null;},
  getFixtureCount:()=>scene?.children.filter(o=>o.isPointLight&&o.name.startsWith('Fixture: ')).length,
  getArtSources:()=>room?.artSources,
  getModelSources:()=>room?.modelSources,
  getMaterialSources:()=>room?.materialSources,
  getBakeStatus:()=>room?.baked,
  getStaticBake:()=>room?.staticBake,
  getGardenDepth:()=>{const near=scene?.getObjectByName('Garden geometry'),far=scene?.getObjectByName('Distant garden');return near&&far?{meshes:near.children.filter(o=>o.isMesh&&o.visible).length,hedgeX:near.children[2]?.position.x,farX:far.position.x}:null;},
  hasLetterHover:()=>Boolean(room?.letterHover.visible),
  getLook:()=>({...look}),
  // World positions of the live VR targets and whether furniture hides any of them from the head.
  getXR:()=>{
    if(!session||!panel)return null;panel.updateMatrixWorld(true);
    const hidden=[],eye=viewerWorld.clone(),targets={};
    for(const t of panelTargets){
      const p=panel.localToWorld(new T.Vector3(((t.x+t.w/2)/1024-.5)*1.02,(.5-(t.y+t.h/2)/1024)*1.02,0));targets[t.id]=p.toArray();
      const r=new T.Raycaster(eye,p.clone().sub(eye).normalize(),.05,eye.distanceTo(p)-.01);
      if(r.intersectObjects(scene.children.filter(o=>o.isMesh&&o!==panel&&o!==fade&&o.visible&&o.material.visible!==false),false).length)hidden.push(t.id);
    }
    return {targets,hidden,letter:[LETTER_POSITION.x,LETTER_POSITION.y,LETTER_POSITION.z],rig:rig.position.toArray(),head:eye.toArray(),panel:panel.position.toArray(),spot:activeSpot,mode:panelMode,handsMissing,voice:voice.status,gloves:Object.fromEntries(Object.entries(gloves.gloves).map(([k,g])=>[k,g.group.visible])),travelling:Boolean(travel),telemetry:telemetry.snapshot(performance.now())};
  },
  getMetrics:()=>renderer?{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,programs:renderer.info.programs?.length}:null,
  getStaging:()=>room?{envelope:room.envelope.visible,openLetter:room.letter.visible,thomas:room.actor.visible}:null,
  letterPoint:()=>{if(!room||!renderer)return null;const p=room.letterHit.getWorldPosition(new T.Vector3()).project(camera),rect=renderer.domElement.getBoundingClientRect();return {x:rect.left+(p.x+1)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2};},
  setView,roomReady:()=>Boolean(room),
  // Desktop mock-up of the actual XR canvas, for visual QA only. No XR claims.
  previewPanel:(show)=>{if(session||!panel)return;panel.visible=Boolean(show);if(show){anchorAt(camera.position.clone(),camera.getWorldDirection(new T.Vector3()));drawPanel();}},
  qaView:(which)=>{
    if(session||!camera)return;camera.fov=68;
    if(which==='reverse'){camera.position.set(1.4,1.56,-2.06);camera.lookAt(-1.45,1.22,2.75);}
    else if(which==='window'){camera.position.set(-1.4,1.56,1.75);camera.lookAt(3.4,1.65,-.65);}
    else if(which==='rear-wall'){camera.fov=65;camera.position.set(-.05,1.56,-1.80);camera.lookAt(.55,1.86,3.10);}
    else if(which==='ceiling'){camera.fov=72;camera.position.set(-.10,1.56,2.25);camera.lookAt(-.35,3.08,-.32);}
    else if(which==='character-close'){camera.fov=52;camera.position.set(.56,1.53,.81);camera.lookAt(.98,1.22,-.77);}
    else if(which==='garden-close'){camera.position.set(1.95,1.58,.22);camera.lookAt(5.3,1.1,-.60);}
    else return;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  },
  panelBounds:()=>{if(!panel||!panel.visible)return null;panel.updateMatrixWorld(true);const points=[];for(const x of [-.51,.51])for(const y of [-.51,.51]){const p=panel.localToWorld(new T.Vector3(x,y,0)).project(camera);points.push({x:p.x,y:p.y});}return {left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),bottom:Math.min(...points.map(p=>p.y)),top:Math.max(...points.map(p=>p.y))};},
};
