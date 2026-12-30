// Simulated WebXR headset with two tracked hands, for driving the game's real VR code in a browser.
// It proves logic, layout, reach and occlusion. It says nothing about comfort, tracking quality or speed.
(()=>{
  const realNow=performance.now.bind(performance);let clock=null;
  performance.now=()=>clock??realNow();
  const sim=globalThis.xrSim={rate:72,hz:[72,90],head:{x:0,y:1.6,z:0,yaw:0,pitch:0},tracked:true,sessions:0,foveation:0,
    hands:{left:null,right:null},session:null};
  // Logic runs need no pixels: skip the draw submissions unless a screenshot is being taken.
  sim.draw=false;
  for(const c of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext])if(c)for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const real=c.prototype[k];if(real)c.prototype[k]=function(...a){if(!sim.session||sim.draw||this.simTarget)return real.apply(this,a);};
  }
  // A room's one-time reflection capture is drawn to its own target and must really happen.
  for(const c of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext])if(c){const real=c.prototype.bindFramebuffer;c.prototype.bindFramebuffer=function(t,f){this.simTarget=Boolean(f);return real.call(this,t,f);};}
  const finger=n=>['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'].map(j=>n+'-finger-'+j);
  const names=['wrist','thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip',...['index','middle','ring','pinky'].flatMap(finger)];
  const quat=(yaw,pitch)=>{const a=Math.sin(yaw/2),b=Math.cos(yaw/2),c=Math.sin(pitch/2),d=Math.cos(pitch/2);return {x:b*c,y:a*d,z:-a*c,w:b*d};};
  function rigid(p,q){
    const {x,y,z,w}=q,m=new Float32Array([1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,p.x,p.y,p.z,1]);
    return {position:{...p,w:1},orientation:q,matrix:m};
  }
  class Layer{constructor(s,gl){this.gl=gl;this.framebuffer=null;}
    get fixedFoveation(){return sim.foveation;}set fixedFoveation(v){sim.foveation=v;}
    get framebufferWidth(){return this.gl.drawingBufferWidth;}get framebufferHeight(){return this.gl.drawingBufferHeight;}
    getViewport(v){const w=this.gl.drawingBufferWidth>>1;return {x:v.eye==='left'?0:w,y:0,width:w,height:this.gl.drawingBufferHeight};}}
  globalThis.XRWebGLLayer=Layer;
  for(const c of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext])if(c)c.prototype.makeXRCompatible=async()=>{};
  class Session extends EventTarget{
    constructor(){super();this.renderState={baseLayer:null,depthNear:.05,depthFar:30};this.visibilityState='visible';this.frameRate=sim.rate;this.supportedFrameRates=sim.hz;this.queue=new Map();this.next=1;this.ended=false;
      this.sources=['left','right'].map(side=>({handedness:side,targetRayMode:'tracked-pointer',profiles:['generic-hand'],targetRaySpace:{side,ray:true},gamepad:sim.bare?undefined:{buttons:[{pressed:false}],hapticActuators:[]},hand:new Map(names.map(n=>[n,{side,name:n}]))}));}
    get inputSources(){return this.sources.filter(s=>sim.hands[s.handedness]);}
    updateRenderState(v){Object.assign(this.renderState,v);}
    async updateTargetFrameRate(v){this.frameRate=v;}
    async requestReferenceSpace(){return sim.space=new EventTarget();}
    requestAnimationFrame(f){const id=this.next++;this.queue.set(id,f);return id;}
    cancelAnimationFrame(id){this.queue.delete(id);}
    async end(){if(this.ended)return;this.ended=true;sim.session=null;clock=null;this.dispatchEvent(Object.assign(new Event('end'),{session:this}));}
  }
  const xr={async isSessionSupported(m){return m==='immersive-vr';},async requestSession(m,o){
    sim.requested=o;sim.sessions++;clock=realNow();return sim.session=new Session();},addEventListener(){},removeEventListener(){}};
  Object.defineProperty(navigator,'xr',{configurable:true,value:xr});
  function frame(s){
    const f={session:s,getViewerPose(){
      if(!sim.tracked)return null;const h=sim.head,q=quat(h.yaw,h.pitch),t=1.05,r=[Math.cos(h.yaw),-Math.sin(h.yaw)];
      const gl=s.renderState.baseLayer.gl,aspect=(gl.drawingBufferWidth/2)/gl.drawingBufferHeight,{depthNear:n,depthFar:z}=s.renderState;
      const proj=new Float32Array([1/(t*aspect),0,0,0,0,1/t,0,0,0,0,-(z+n)/(z-n),-1,0,0,-2*z*n/(z-n),0]);
      return {transform:rigid({x:h.x,y:h.y,z:h.z},q),views:[-1,1].map((e,i)=>({eye:i?'right':'left',projectionMatrix:proj,transform:rigid({x:h.x+e*.032*r[0],y:h.y,z:h.z+e*.032*r[1]},q)}))};
    },getPose(j){const h=sim.hands[j.side];if(!h||sim.palmIn)return null;return {transform:{position:h.ray.from,orientation:h.ray.q}};
    },getJointPose(j){const h=sim.hands[j.side];return h?{transform:{position:h[j.name]},radius:.008}:null;}};
    return f;
  }
  sim.step=(n=1,ms=1000/sim.rate)=>{for(let i=0;i<n&&sim.session;i++){clock+=ms;const s=sim.session,q=[...s.queue.values()];s.queue.clear();for(const f of q)f(clock,frame(s));}};
  // Point a hand from beside the body at a world-space target; gap is thumb-to-index distance.
  sim.aim=(side,target,gap=.06,near=false)=>{
    const x=(globalThis.societyQA?.getXR()??ashbourne.vr()),r=x.rig,w=x.yaw??0,g=target.map((v,i)=>v-r[i]),p=[Math.cos(w)*g[0]-Math.sin(w)*g[2],g[1],Math.sin(w)*g[0]+Math.cos(w)*g[2]],h=sim.head,sx=side==='left'?-.17:.17;
    const c=Math.cos(h.yaw),s=Math.sin(h.yaw),from=near?[p[0],p[1]+.10,p[2]+.05]:[h.x+sx*c-.36*s,h.y-.32,h.z-sx*s-.36*c];
    const d=p.map((v,i)=>v-from[i]),l=Math.hypot(...d),u=d.map(v=>v/l),tip=near?[p[0],p[1]+.03,p[2]]:from.map((v,i)=>v+u[i]*.09);
    const o=(a)=>({x:a[0],y:a[1],z:a[2]});
    const h1=sim.hands[side]={'index-finger-tip':o(tip),'thumb-tip':{x:tip[0]+gap,y:tip[1],z:tip[2]}};
    // A plausible flat hand behind the fingertip, enough to draw. The steadied ray runs from the palm to the target.
    const flat=Math.hypot(u[0],u[2])||1,rx=near?1:-u[2]/flat,rz=near?0:u[0]/flat,k=side==='left'?-1:1;
    const at=(back,across)=>({x:tip[0]-u[0]*back+rx*across*k,y:tip[1]-u[1]*back,z:tip[2]-u[2]*back+rz*across*k});
    ['index','middle','ring','pinky'].forEach((f,i)=>finger(f).forEach((n,j)=>{h1[n]??=at([.16,.09,.045,.02,0][j]+[0,-.006,0,.018][i]*(j>0),i*.021);}));
    h1.wrist=at(.185,.032);h1['thumb-metacarpal']=at(.15,-.012);h1['thumb-phalanx-proximal']=at(.105,-.035);const m=h1['thumb-phalanx-proximal'],t=h1['thumb-tip'];h1['thumb-phalanx-distal']={x:(m.x+t.x)/2,y:(m.y+t.y)/2,z:(m.z+t.z)/2};
    const e=p.map((v,i)=>v-from[i]),el=Math.hypot(...e);const angles=[Math.atan2(-e[0],-e[2]),Math.asin(e[1]/el)];h1.ray={from:o(from),angles,q:quat(...angles)};
    return Math.hypot(tip[0]-h.x,tip[1]-h.y,tip[2]-h.z);
  };
  // The headset's own word for a pinch, as a Quest gives it: a button on the hand, and the select events.
  sim.press=(side,down)=>{const q=sim.session?.sources.find(s=>s.handedness===side);if(!q?.gamepad||q.gamepad.buttons[0].pressed===down)return;q.gamepad.buttons[0].pressed=down;for(const e of down?['selectstart']:['select','selectend'])sim.session?.dispatchEvent(Object.assign(new Event(e),{inputSource:q}));};
  // A held-out hand trembles, and tips down as the fingers meet. Both in radians.
  let seed=7;const chance=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff-.5;};sim.tremor=.035;sim.dip=.05;
  const held=(side,target,gap,near,n,dip)=>{let reach;for(let i=0;i<n&&sim.session;i++){reach=sim.aim(side,target,gap,near);const r=sim.hands[side].ray,e=r.angles;r.q=quat(e[0]+chance()*sim.tremor,e[1]+chance()*sim.tremor-dip);sim.step(1);}return reach;};
  sim.drop=side=>{sim.press(side,false);sim.hands[side]=null;};
  sim.pinch=(side,target,near=false)=>{if(near){const reach=sim.aim(side,target,.06,near);sim.step(16);sim.aim(side,target,.015,near);sim.step(6);sim.aim(side,target,.06,near);sim.step(2);return reach;}
    const reach=held(side,target,.06,near,36,0);held(side,target,.03,near,4,sim.dip);sim.press(side,true);held(side,target,sim.bare?.015:.027,near,7,sim.dip);sim.press(side,false);held(side,target,.06,near,3,sim.dip/2);return reach;};
  // Put a finger to the card and take it away again.
  sim.poke=(side,target,eye)=>{const n=eye.map((v,i)=>v-target[i]),l=Math.hypot(...n);for(const d of [.12,.10,.08,.06,.045,.03,.015,0,-.012,-.012,0,.012,.03,.05,.08,.12]){const t=target.map((v,i)=>v+n[i]/l*d);t[1]-=.03;sim.aim(side,t,.06,true);sim.step(2);}};
})();
