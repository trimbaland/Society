// The whole game inside a headset. The page stays the single source of truth: this module draws the page's caption,
// choices and buttons on a floating card and presses the real buttons, so phone and headset always play the same story.
import {Aim} from './aim.js';
import {wakeAudio,audioAsleep} from './ambience.js';
import {createGloves} from './xr-hands.js';
import {SessionQuality} from './quest-quality.js';
import {eyePlace,bearing,cardDrop,flow,ViewportEase} from './vr-layout.js';
const T=globalThis.THREE,$=id=>document.getElementById(id);
const SIZE=1024,CARD=.58,AWAY=.68; // the card: pixels, metres across, metres off
const INK='#f7f0e0',GOLD='#f0cf86',DEEP='rgba(12,22,18,.93)',SERIF='Baskerville,"Libre Baskerville",Georgia,serif',SANS='system-ui,Arial,sans-serif';

// What the page is showing now, as plain text and buttons.
function readPage(book,page){
  const text=e=>e?.textContent.trim()??'',on=id=>$(id).classList.contains('on');
  const strip=on('note')?text($('note')):$('mic')&&!$('options').hidden?text($('mic')):on('place')?text($('place')):'';
  if($('title').classList.contains('on')){const tales=[...$('tales').children],on=tales.find(b=>b.getAttribute('aria-pressed')==='true');return {who:text($('season')),title:text(on)||'Ashbourne Manor',words:text($('tagline'))+' '+text($('credit'))+'.',strip:strip||($('speak').hidden?'':'To speak your lines: leave VR and press Speak your lines aloud.'),options:[...[$('begin'),$('fresh')].filter(b=>!b.hidden).map(b=>({id:'page:'+b.id,label:text(b),press:()=>b.click()})),...tales.filter(b=>b!==on).map(b=>({id:'tale:'+b.dataset.tale,label:'Play '+text(b)+' instead',press:()=>b.click()})),{id:'page:wander',label:text($('wander')),press:()=>$('wander').click()}]};}
  if(book){
    const entries=[];for(const e of $('book-body').children){if(e.tagName==='H3'||!entries.length||!entries.at(-1).head)entries.push({head:e.tagName==='H3',lines:[]});entries.at(-1).lines.push({kind:e.tagName==='H3'?'head':e.className==='src'?'src':'body',text:text(e)});}
    const pages=[];for(let i=0;i<entries.length;i+=3)pages.push(entries.slice(i,i+3));const at=Math.min(page,pages.length-1);
    return {who:'Notebook'+(pages.length>1?`, page ${at+1} of ${pages.length}`:''),entries:pages[at].flatMap(e=>e.lines),strip:'',options:[],book:true,page:at,pages:pages.length};
  }
  const said=$('caption').querySelector('.said'),end=$('caption').querySelector('.ending'),shown=!$('options').hidden;
  return {pairs:$('hud').classList.contains('walk'),who:text(end?.querySelector('.who'))||text(said?.querySelector('.who')),title:text(end?.querySelector('h2')),words:text(said?.querySelector('.words')),thought:said?.classList.contains('thought'),mine:said?.classList.contains('mine'),strip,
    options:shown?[...$('options').querySelectorAll('.opt')].map(b=>({id:'opt:'+(b.dataset.choice??text(b)),label:text(b),press:()=>b.click()})):[]};
}

export function createHeadset({renderer,camera,skip,speaker,onStart,onEnd,tap}){
  const root=new T.Group(),rig=new T.Group(),viewer=new T.Vector3(),forward=new T.Vector3(0,0,-1),turn=new T.Quaternion(),rigTurn=new T.Quaternion();
  root.name='Headset';root.add(rig);
  let session=null,shot=null,baseYaw=0,anchor='',seen=false,frames=0,dirty=true,drawnAs='',targets=[],book=false,page=0,cardYaw=null,cardAt=null;
  let shade=1,blink=null,handsSeen=null,missing=false,quality=null,ready=0,main='right',leaving=0,deaf=0,mute=false;const ease=new ViewportEase();
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return {g:c.getContext('2d'),t};};
  const face=canvas(SIZE,SIZE),black=canvas(1024,512);
  const panel=new T.Mesh(new T.PlaneGeometry(CARD,CARD),new T.MeshBasicMaterial({map:face.t,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-180000}));panel.renderOrder=20;panel.name='Card';
  // The offset lets a napkin or a glass up to 5 cm in front of the card leave it readable; a hand further out still covers it.
  // Black between places, with the chapter or a waiting line written on it.
  const cover=new T.Mesh(new T.SphereGeometry(.3,12,8),new T.MeshBasicMaterial({color:'#050706',side:T.BackSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));cover.renderOrder=900;cover.frustumCulled=false;
  const words=new T.Mesh(new T.PlaneGeometry(1.2,.6),new T.MeshBasicMaterial({map:black.t,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));words.renderOrder=901;words.frustumCulled=false;
  root.add(panel,cover,words);
  const gloves=createGloves(rig),hands={};
  for(const side of ['left','right']){
    const dot=new T.Mesh(new T.SphereGeometry(.008,12,10),new T.MeshBasicMaterial({color:GOLD,toneMapped:false,depthTest:false,transparent:true})),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));
    const line=new T.Line(geo,new T.LineBasicMaterial({color:GOLD,transparent:true,opacity:.55,toneMapped:false}));line.frustumCulled=false;dot.renderOrder=30;line.renderOrder=29;dot.visible=line.visible=false;root.add(dot,line);
    hands[side]={dot,line,aim:new Aim(),events:new Set(),native:false,tapped:false,touching:false,spot:new T.Vector3()};
  }
  const mark=()=>{dirty=true;};
  const watcher=new MutationObserver(mark);for(const id of ['caption','options','title','note','place','card','fade','sound','ear','speak'])watcher.observe($(id),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','hidden','data-wait']});

  // ---- Drawing the card -------------------------------------------------------------------
  const lines=(g,text,width)=>flow(text,width,s=>g.measureText(s).width);
  function model(){
    const m=readPage(book,page);m.tools=m.book?[...(m.pages>1?[{id:'book:back',label:'Back',press:()=>{page=(m.page+m.pages-1)%m.pages;dirty=true;}},{id:'book:next',label:'Next',press:()=>{page=(m.page+1)%m.pages;dirty=true;}}]:[]),{id:'book:close',label:'Close',press:()=>{book=false;dirty=true;}}]
      :[...(speaker()?[{id:'tool:on',label:'Go on',press:skip}]:[]),...($('tools').hidden?[]:[{id:'tool:book',label:'Notebook',press:()=>$('open-book').click()},{id:'tool:sound',label:$('sound').textContent,press:()=>$('sound').click()},...($('ear').hidden?[]:[{id:'tool:ear',label:$('ear').textContent,press:()=>$('ear').click()}])]),{id:'tool:move',label:'Move card',press:()=>{anchor='card';}},{id:'tool:leave',label:leaving?'Sure? Leave':'Leave VR',press:()=>{if(leaving)session?.end().catch(()=>{});else{leaving=performance.now();dirty=true;}}}];
    const at=m.book?null:speaker()?.at;m.side=at&&shot?bearing(shot,at):'';if(missing&&($('ear').hidden||$('ear').textContent!=='Mic on'))m.strip='Hold up your hands, or pick up a controller.';else if(mute)m.strip='The sound is asleep. Pinch once to wake it.';return m;
  }
  function draw(){
    dirty=false;const m=model(),hot=new Set([hands[main].aim.pressed?hands[main].aim.target:hands[main].aim.hover]);
    const sign=JSON.stringify([m,[...hot]]);if(sign===drawnAs)return;drawnAs=sign;
    const g=face.g,W=SIZE,pad=34;g.clearRect(0,0,W,SIZE);targets=[];g.textBaseline='alphabetic';
    // Shrink long speeches until card, choices and tools all fit.
    let size=36,body,optSize=31,opts,least=104,gap=14;
    for(;;){g.font=(m.thought?'italic ':'')+size+'px '+SERIF;body=m.words?lines(g,m.words,W-pad*2):[];g.font=optSize+'px '+SANS;opts=m.options.map(o=>({...o,rows:lines(g,o.label,(m.pairs?W/2-5:W)-pad*2-16)}));
      const tall=54+(m.who?44:0)+(m.title?76:0)+body.length*size*1.28+(m.entries?0:36)+opts.reduce((s,o,i)=>s+(m.pairs&&i%2?0:Math.max(least,o.rows.length*optSize*1.2+34)+gap),0)+102;if(tall<=SIZE||size<=24)break;if(least>78){least=Math.max(78,least-9);gap=Math.max(10,gap-1);continue;}size-=2;optSize=Math.max(26,optSize-1);}
    let y=0;const slab=(h,fill)=>{g.fillStyle=fill;g.fillRect(0,y,W,h);};
    if(m.strip){slab(46,'#f1e6cd');g.fillStyle='#2a2115';g.font='26px '+SANS;g.fillText(lines(g,m.strip,W-pad*2)[0],pad,y+32);}y=54; // its place is always kept, so nothing moves under the hand when it comes or goes
    let entryRows=null;if(m.entries){g.font='26px '+SANS;entryRows=m.entries.flatMap(e=>{g.font=(e.kind==='head'?'600 29px ':e.kind==='src'?'22px ':'26px ')+SANS;return lines(g,e.text,W-pad*2).map((t,i)=>({t,kind:e.kind,first:!i}));});}
    const top=(m.who?44:0)+(m.title?76:0)+(entryRows?entryRows.reduce((s,r)=>s+34+(r.kind==='head'&&r.first?16:0),0):body.length*size*1.28)+28;
    if(m.who||m.title||body.length||entryRows){slab(top,DEEP);let t=y+14;
      if(m.who){g.font='600 27px '+SANS;g.fillStyle=m.mine?'#a9d3c2':GOLD;g.fillText((m.side==='left'?'◀  ':'')+m.who+(m.side==='right'?'  ▶':''),pad,t+28);t+=44;}
      if(m.title){g.font='58px '+SERIF;g.fillStyle=INK;g.fillText(m.title,pad,t+54);t+=76;}
      g.fillStyle=INK;g.font=(m.thought?'italic ':'')+size+'px '+SERIF;for(const r of body){g.fillText(r,pad,t+size);t+=size*1.28;}
      for(const r of entryRows??[]){if(r.kind==='head'&&r.first)t+=16;g.font=(r.kind==='head'?'600 29px ':r.kind==='src'?'22px ':'26px ')+SANS;g.fillStyle=r.kind==='head'?GOLD:r.kind==='src'?'#b9ad92':INK;g.fillText(r.t,pad,t+27);t+=34;}
      y+=top+8;}
    const button=(o,x,w,h,rows,font,quiet)=>{const lit=hot.has(o.id);g.fillStyle=lit?GOLD:quiet?DEEP:'rgba(30,56,46,.96)';g.fillRect(x,y,w,h);g.strokeStyle=lit?'#fff3cf':'rgba(240,207,134,.55)';g.lineWidth=lit?5:2;g.strokeRect(x+2,y+2,w-4,h-4);
      g.font=font+'px '+SANS;g.fillStyle=lit?'#1b150a':INK;const lead=font*1.2,start=y+(h-rows.length*lead)/2+font*.95;rows.forEach((r,i)=>g.fillText(r,quiet?x+(w-g.measureText(r).width)/2:x+24,start+i*lead));targets.push({id:o.id,press:o.press,x,y,w,h,quiet});};
    const high=o=>o?Math.max(least,o.rows.length*optSize*1.2+34):0;
    if(m.pairs)for(let i=0;i<opts.length;i+=2){const h=Math.max(high(opts[i]),high(opts[i+1]));for(const [o,x] of [[opts[i],0],[opts[i+1],W/2+5]])if(o)button(o,x,W/2-5,h,o.rows,optSize,false);y+=h+gap;} // doors of a house, two abreast
    else for(const o of opts){const h=high(o);button(o,0,W,h,o.rows,optSize,false);y+=h+gap;}
    const n=m.tools.length,w=(W-10*(n-1))/n;y+=4;m.tools.forEach((o,i)=>button(o,i*(w+10),w,84,[o.label],25,true));
    face.t.needsUpdate=true;
  }
  let coverAs='';function drawCover(){
    const c=$('card'),rows=c.classList.contains('on')?[...c.children].map(e=>e.textContent):[$('fade').dataset.wait||'One moment…'],wait=rows.length>1?$('fade').dataset.wait||'':'',sign=[...rows,wait].join('|');if(sign===coverAs)return;coverAs=sign;
    const g=black.g;g.clearRect(0,0,1024,512);g.textAlign='center';if(rows.length>1){g.fillStyle=GOLD;g.font='italic 40px '+SERIF;g.fillText(rows[0],512,200);g.fillStyle=INK;g.font='104px '+SERIF;g.fillText(rows[1],512,310);g.fillStyle='#b9ad92';g.font='italic 34px '+SERIF;g.fillText(wait,512,420);}else{g.fillStyle='#b9ad92';g.font='italic 40px '+SERIF;g.fillText(rows[0],512,260);}black.t.needsUpdate=true;
  }
  // ---- Placing the player and the card ----------------------------------------------------
  function seat(p){ // stand the player's eyes where the scene is meant to be seen from; the horizon stays level
    const o=eyePlace(shot,p,baseYaw);rig.rotation.y=o.yaw;rig.position.set(o.x,o.y,o.z);rig.updateMatrixWorld(true);cardYaw=null;
  }
  function hang(){
    const e=cardAt,f=shot.look,yaw=cardYaw??Math.atan2(e.x-f[0],e.z-f[2]),x=-Math.sin(yaw),z=-Math.cos(yaw),mid=cardDrop(shot,AWAY)+CARD*.47;
    panel.position.set(e.x+x*AWAY,e.y-mid,e.z+z*AWAY);panel.lookAt(e.x,e.y-.05,e.z);panel.updateMatrixWorld(true);
  }
  // ---- Hands and controllers --------------------------------------------------------------
  const from=new T.Vector3(),dir=new T.Vector3(),tip=new T.Vector3(),spot=new T.Vector3(),inverse=new T.Matrix4();
  const live=()=>shade<.35&&!blink,onCard=v=>({x:(v.x/CARD+.5)*SIZE,y:(.5-v.y/CARD)*SIZE});
  // Where the ray meets the card's plane, in card pixels, or null if it points elsewhere.
  function meet(){
    const o=spot.copy(from).applyMatrix4(inverse),d=dir.clone().transformDirection(inverse);if(o.z<=0||d.z>-.05)return null;
    const p=onCard(o.addScaledVector(d,-o.z/d.z));return p.x<-200||p.x>SIZE+200||p.y<-200||p.y>SIZE+200?null:p;
  }
  // The headset's own word for a pinch comes first: it has far better judgement than two fingertip positions.
  function pressing(h,source,gap){
    const b=source.gamepad?.buttons[0],tapped=h.tapped;h.tapped=false;if(b||tapped)h.native=true;if(h.events.size||tapped||b?.pressed)return true;
    if(!source.hand||h.native)return false;h.near=gap!==null&&gap<(h.near?.034:.02);return h.near;
  }
  function hide(h){h.dot.visible=h.line.visible=false;}
  function pointers(frame,ref,now){
    const found=new Set();rigTurn.setFromRotationMatrix(rig.matrixWorld);inverse.copy(panel.matrixWorld).invert();const before=hands[main].aim,was=before.pressed?before.target:before.hover,list=live()?targets:[];
    if(leaving&&now-leaving>4000){leaving=0;dirty=true;}
    for(const source of session.inputSources){
      const side=source.handedness,h=hands[side];if(!h||found.has(side)||source.targetRayMode!=='tracked-pointer')continue;
      const aim=source.targetRaySpace&&frame.getPose(source.targetRaySpace,ref);let gap=null,point=null,touch=null;
      if(source.hand){gloves.update(side,source.hand,frame,ref);const a=frame.getJointPose(source.hand.get('index-finger-tip'),ref),b=frame.getJointPose(source.hand.get('thumb-tip'),ref);
        if(a&&b){const v=a.transform.position,u=b.transform.position;gap=Math.hypot(v.x-u.x,v.y-u.y,v.z-u.z);tip.set(v.x,v.y,v.z).applyMatrix4(rig.matrixWorld);found.add(side);
          const l=spot.copy(tip).applyMatrix4(inverse);if(Math.abs(l.x)<CARD*.55&&Math.abs(l.y)<CARD*.55&&l.z<.05&&l.z>-.09)touch={...onCard(l),z:l.z};}
      }else{gloves.hide(side);if(aim){const o=aim.transform.position;tip.set(o.x,o.y,o.z).applyMatrix4(rig.matrixWorld);found.add(side);}}
      let down=pressing(h,source,gap);
      if(aim){const o=aim.transform.position,q=aim.transform.orientation;from.set(o.x,o.y,o.z).applyMatrix4(rig.matrixWorld);dir.set(0,0,-1).applyQuaternion(turn.set(q.x,q.y,q.z,q.w)).applyQuaternion(rigTurn);point=meet();}
      // A finger put to the card presses it like a real one, going in and coming out again.
      if(touch&&!(h.aim.pressed&&!h.touching)){if(!h.touching)h.aim.reset();h.touching=true;point=touch;down=touch.z<(h.aim.pressed?.016:.004);}else if(h.touching){h.touching=false;h.aim.reset();}
      const chosen=h.aim.update({now,point,pressed:down,targets:list}),on=h.aim.at&&point;
      if(on&&h.aim.pressed&&main!==side)main=side;else if(on&&!hands[main].aim.at)main=side;
      h.dot.visible=Boolean(on)&&side===main;h.line.visible=live()&&Boolean(aim)&&!h.touching&&side===main;
      if(on){panel.localToWorld(h.spot.set((h.aim.at.x/SIZE-.5)*CARD,(.5-h.aim.at.y/SIZE)*CARD,.004));h.dot.position.copy(h.spot);h.dot.scale.setScalar(h.aim.pressed?.7:1);}else h.spot.copy(dir).multiplyScalar(.35).add(tip);
      const a=h.line.geometry.attributes.position;a.setXYZ(0,tip.x,tip.y,tip.z);a.setXYZ(1,h.spot.x,h.spot.y,h.spot.z);a.needsUpdate=true;
      if(chosen){const t=targets.find(t=>t.id===chosen);if(t){tap();try{source.gamepad?.hapticActuators?.[0]?.pulse?.(.5,40);}catch{}dirty=true;for(const k in hands)if(k!==side)hands[k].aim.reset();t.press();if(!session)return;}}
    }
    for(const side in hands)if(!found.has(side)){const h=hands[side];h.touching=false;h.aim.update({now,point:null,pressed:false,targets:list});hide(h);gloves.hide(side);}
    const next=hands[main].aim;if(was!==(next.pressed?next.target:next.hover))dirty=true;
    if(handsSeen===null||found.size)handsSeen=now;const gone=now-handsSeen>2500;if(gone!==missing){missing=gone;dirty=true;}
    if(audioAsleep()){deaf||=now;}else deaf=0;const silent=Boolean(deaf&&now-deaf>400);if(silent!==mute){mute=silent;dirty=true;}
  }
  // ---- Session ----------------------------------------------------------------------------
  // Some phones offer cardboard-viewer VR, which has nothing to point with: the game stays on their screen.
  async function supported(){const ua=navigator.userAgent;if(/Android|iPhone/.test(ua)&&!/Quest|OculusBrowser|\bVR\b/.test(ua))return false;try{return Boolean(await navigator.xr?.isSessionSupported('immersive-vr'));}catch{return false;}}
  async function start(){
    if(session)return;quality=new SessionQuality('comfort');renderer.xr.setFramebufferScaleFactor(quality.profile.scale);
    const s=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking']});session=s;
    s.addEventListener('end',()=>{session=null;quality.stop();root.parent?.remove(root);rig.remove(camera);book=false;leaving=0;for(const h of Object.values(hands)){h.aim.reset();h.events.clear();}onEnd();},{once:true});
    // A pinch or trigger is also what a browser accepts as leave to play sound.
    for(const [e,on] of [['selectstart',true],['selectend',false],['select',null],['squeezestart',null]])s.addEventListener(e,ev=>{wakeAudio();const h=hands[ev.inputSource?.handedness];if(h&&on===true){h.events.add(ev.inputSource);h.tapped=true;}else if(h&&on===false)h.events.delete(ev.inputSource);});
    s.addEventListener('inputsourceschange',()=>{for(const h of Object.values(hands))for(const q of h.events)if(![...s.inputSources].includes(q))h.events.delete(q);});s.addEventListener('visibilitychange',wakeAudio);
    try{
      anchor='all';seen=false;shade=1;blink=null;frames=0;handsSeen=null;missing=false;drawnAs='';dirty=true;ready=0;ease.reset();rig.add(camera);onStart();
      renderer.xr.enabled=true;await renderer.xr.setSession(s);if(session!==s)return;
      renderer.xr.getReferenceSpace()?.addEventListener('reset',()=>{if(session===s)anchor='all';}); // the headset's own recentre button
      if(s.supportedFrameRates?.includes(72))try{await s.updateTargetFrameRate(72);}catch{}
      wakeAudio();if(session===s)quality.begin(s);
    }catch(e){try{await s.end();}catch{}throw e;}
  }
  // Before the picture is drawn: where the head is, what the hands point at, how dark it is.
  function update(now,frame,scene){
    if(root.parent!==scene)scene.add(root);frames++;const ref=renderer.xr.getReferenceSpace(),pose=frame&&ref&&frame.getViewerPose(ref);
    const want=$('fade').classList.contains('on')||!seen||frames<4?1:0,step=1/18;shade=want>shade?Math.min(want,shade+step):Math.max(want,shade-step);
    let dark=shade;if(blink){const k=(now-blink.t)/180;if(k>=1&&!blink.moved&&pose){blink.moved=true;shot=blink.shot;anchor=anchor||'place';}dark=Math.max(dark,k<1?k:Math.max(0,2-k));if(k>=2)blink=null;}
    if(pose&&shot){
      const p=pose.transform.position,q=pose.transform.orientation;seen=true;
      if(anchor==='all'){forward.set(0,0,-1).applyQuaternion(turn.set(q.x,q.y,q.z,q.w));baseYaw=Math.atan2(-forward.x,-forward.z);}
      if(anchor==='all'||anchor==='place')seat(p);
      viewer.set(p.x,p.y,p.z).applyMatrix4(rig.matrixWorld);forward.set(0,0,-1).applyQuaternion(turn.set(q.x,q.y,q.z,q.w)).applyQuaternion(rigTurn.setFromRotationMatrix(rig.matrixWorld));
      if(anchor==='card')cardYaw=Math.atan2(-forward.x,-forward.z);
      if(anchor){anchor='';cardAt=viewer.clone();hang();dirty=true;}
      pointers(frame,ref,now);if(!session)return; // Leave VR was pressed
      if(!ready)ready=now+2000;const steady=now>=ready&&dark<.05&&session.visibilityState==='visible',w=quality.tick(session,now,steady);if(w)ease.window(w);for(const v of pose.views)v.requestViewportScale?.(ease.scale);
      cover.position.copy(viewer);words.position.copy(viewer).addScaledVector(forward,1.3);words.lookAt(viewer);
    }else for(const side in hands){const h=hands[side];h.aim.reset();hide(h);gloves.hide(side);}
    panel.visible=seen;cover.visible=dark>.002;cover.material.opacity=dark;words.visible=shade>.6;words.material.opacity=(shade-.6)/.4;
    if(dirty){draw();drawCover();}
  }
  return {
    supported,start,update,viewer,forward,root,get active(){return Boolean(session);},get frames(){return frames;},
    // Go to a scene's viewpoint: at once under a black screen, otherwise through a short blink, and not at all for a step or
    // less. Turning to a speaker (a view with no set of its own) is left to the player's own head.
    go(next,cut){if(!shot||cut){shot=next;anchor=anchor||'place';blink=null;return;}if(!next.set||next===shot||Math.hypot(next.eye[0]-shot.eye[0],next.eye[2]-shot.eye[2])<.35&&!bearing(shot,{x:next.look[0],z:next.look[2]},.4))return;blink={shot:next,t:performance.now(),moved:false};},
    openBook(){book=true;page=0;dirty=true;},closeBook(){book=false;dirty=true;},
    // Wait until the headset has really drawn the new room, so its first, slow frames stay behind the black.
    async settle(n=4){const goal=frames+n,limit=performance.now()+6000;while(session&&frames<goal&&performance.now()<limit)await new Promise(r=>setTimeout(r,16));},
    speed(){return session?{timing:quality.snapshot().timing,scale:ease.scale}:null;},
    report(){if(!session)return null;panel.updateMatrixWorld(true);const spots={},hidden=[],eye=viewer.clone(),blocks=[];root.parent?.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.visible&&!o.material?.transparent)blocks.push(o);});
      for(const t of targets){const p=panel.localToWorld(new T.Vector3(((t.x+t.w/2)/SIZE-.5)*CARD,(.5-(t.y+t.h/2)/SIZE)*CARD,0));spots[t.id]=p.toArray();const l=eye.distanceTo(p),r=new T.Raycaster(eye,p.clone().sub(eye).normalize(),.05,l-.05);if(r.intersectObjects(blocks.filter(o=>o.parent!==rig&&!rig.getObjectById(o.id)),false).length)hidden.push(t.id);}
      return {targets:spots,hidden,who:model().who,words:model().words,side:model().side,strip:model().strip,book,rig:rig.position.toArray(),yaw:rig.rotation.y,head:eye.toArray(),forward:forward.toArray(),shade,blinking:Boolean(blink),missing,scale:ease.scale,quality:quality.snapshot(),gloves:Object.fromEntries(Object.entries(gloves.gloves).map(([k,g])=>[k,g.group.visible]))};}
  };
}
