// The Ashbourne household. The men share Thomas's original scan, reshaped and recoloured; the women are
// built by tools/build_women.py and share the same skeleton layout. Speech, blinking, walking and posture are procedural.
import {THOMAS} from '../assets/characters/thomas.js';
import {decodeCharacter} from './character.js';
import {dressWoman,prepareWomen} from './women3d.js';
import {figureLight,lightFigure} from './figure-light.js';
const T=globalThis.THREE;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const bump=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const rgb=h=>new T.Color(h).convertSRGBToLinear();
// Skeleton: the nine source bones plus two jointed legs.
const BONES=[...THOMAS.bones,{name:'leftThigh',parent:0,at:[-.085,.93,-.01]},{name:'leftShin',parent:9,at:[-.085,.50,-.005]},{name:'rightThigh',parent:0,at:[.085,.93,-.01]},{name:'rightShin',parent:11,at:[.085,.50,-.005]}];
const ROOT=0,SPINE=1,HEAD=2,LU=3,LF=4,LH=5,RU=6,RF=7,RH=8,LT=9,LS=10,RT=11,RS=12;
export const LOOKS={
  thomas:{sex:'m',height:1.77,hair:'#5b4029',coat:'#121315',trousers:'#4a4b50',waistcoat:null,skin:[1,1,1]},
  james:{sex:'m',height:1.83,hair:'#a07a45',coat:'#1f2c44',trousers:'#1f2c44',tie:'#6e2430',skin:[1.05,.97,.9],shape:{jaw:1.07,nose:.98,brow:1,cheek:.97,chin:1.02},moustache:'#8d6a3c'},
  lord:{sex:'m',height:1.75,hair:'#cfccc4',coat:'#4a1f22',trousers:'#2c2a2b',tie:'#2b2b30',skin:[1.02,.93,.88],shape:{jaw:1.05,nose:1.12,brow:1.04,cheek:.93,chin:1.0},moustache:'#d8d5cd',age:1,stoop:.10},
  margaret:{sex:'f',height:1.68},
  vivienne:{sex:'f',height:1.70},
  hale:{sex:'f',height:1.64}
};
let source=null;
function image(uri){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=uri;});}
export async function prepareCast(){
  if(source)return source;
  const [imgs]=await Promise.all([Promise.all([THOMAS.map,THOMAS.normal,THOMAS.orm].map(image)),prepareWomen()]);
  const tex=(im,srgb)=>{const t=new T.Texture(im);t.flipY=false;t.encoding=srgb?T.sRGBEncoding:T.LinearEncoding;t.anisotropy=4;t.needsUpdate=true;return t;};
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.drawImage(imgs[0],0,0,512,512);
  source={mesh:decodeCharacter(),map:tex(imgs[0],true),normal:tex(imgs[1],false),orm:tex(imgs[2],false),pixels:g.getImageData(0,0,512,512).data,strand:strandMap()};
  return source;
}
function canvasMap(draw,w=256,h=256,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;}
function strandMap(){return canvasMap((g,w,h)=>{g.fillStyle='#a8a8a8';g.fillRect(0,0,w,h);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<900;i++){const v=90+Math.floor(r()*165),x=r()*w;g.strokeStyle=`rgba(${v},${v},${v},.35)`;g.lineWidth=.5+r()*1.6;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+(r()-.5)*14,h*.3,x+(r()-.5)*14,h*.7,x+(r()-.5)*8,h);g.stroke();}},256,256,2,1);}
// Reshape the shared head. Coordinates are metres on the 1.77 m source.
function reshape(p,look){
  const s=look.shape??{};
  for(let i=0;i<p.length;i+=3){
    let x=p[i],y=p[i+1],z=p[i+2];if(y<1.46)continue;
    const face=smooth(.0,.05,z),jaw=(1-smooth(1.555,1.625,y))*smooth(1.485,1.52,y);
    x*=1+((s.jaw??1)-1)*jaw;x*=1+((s.cheek??1)-1)*bump(y,1.60,.03)*face;
    if(s.nose){const n=bump(x,0,.021)*bump(y,1.605,.030)*smooth(.078,.092,z);z-=(z-.084)*(1-s.nose)*n;x*=1-(1-s.nose)*.8*n;}
    if(s.brow){z+=(s.brow-1)*.12*bump(y,1.665,.014)*face;}
    if(s.chin){y+=(1.56-y)*(1-s.chin)*jaw*face*1.1;}
    if(look.age){z-=look.age*.0035*bump(Math.abs(x),.040,.012)*bump(y,1.592,.022)*face;}
    p[i]=x;p[i+1]=y;p[i+2]=z;
  }
}
const FACE_VERTEX=`#include <begin_vertex>
  vRest=rest;
  float jawLine=(1.0-smoothstep(1.5715,1.5755,rest.y))*smoothstep(1.488,1.530,rest.y)*smoothstep(-0.01,0.055,rest.z)*(1.0-smoothstep(0.035,0.062,abs(rest.x)));
  transformed.y-=uTalk*0.0105*jawLine;transformed.z-=uTalk*0.0035*jawLine;
  float upper=smoothstep(1.5735,1.577,rest.y)*(1.0-smoothstep(1.580,1.590,rest.y))*smoothstep(0.05,0.08,rest.z)*(1.0-smoothstep(0.015,0.034,abs(rest.x)));
  transformed.y+=uTalk*0.0020*upper;
  float corner=exp(-pow((abs(rest.x)-0.030)/0.010,2.0))*exp(-pow((rest.y-1.5735)/0.011,2.0))*smoothstep(0.04,0.07,rest.z);
  transformed.y+=uSmile*0.0042*corner;`;
const FACE_FRAGMENT=`#include <map_fragment>
  vec3 c0=diffuseColor.rgb;float hi=max(c0.r,max(c0.g,c0.b)),lo=min(c0.r,min(c0.g,c0.b)),sat=(hi-lo)/max(hi,0.001),lum=dot(c0,vec3(0.2126,0.7152,0.0722));
  float head=smoothstep(1.500,1.512,vRest.y);
  float warm=smoothstep(0.22,0.42,sat)*step(c0.b,c0.r);
  vec2 el=(vRest.xy-vec2(-0.0320,1.6465))/vec2(0.0170,0.0085),er=(vRest.xy-vec2(0.0325,1.6465))/vec2(0.0170,0.0085);
  float eyeD=min(dot(el,el),dot(er,er)),front=smoothstep(0.045,0.062,vRest.z),eye=(1.0-smoothstep(0.8,1.4,eyeD))*front;
  float hairMask=head*(1.0-eye)*(1.0-smoothstep(0.17,0.30,lum))*mix(1.0,smoothstep(1.660,1.672,vRest.y)*0.75,front*(1.0-smoothstep(1.700,1.716,vRest.y)));
  hairMask*=max(smoothstep(1.555,1.575,vRest.y),smoothstep(0.16,0.30,sat)*step(0.012,lum));
  vec3 skinTone=vec3(0.56,0.335,0.255)*uSkin;
  vec3 hairCol=uHair*(0.35+lum*7.0);
  c0=mix(c0,hairCol,hairMask);
  float skinMask=head*(1.0-hairMask)*(1.0-eye)*warm;
  c0=mix(c0,c0*uSkin,skinMask);
  float nl=exp(-pow((abs(vRest.x)-0.034-(1.605-vRest.y)*0.28)/0.0030,2.0))*smoothstep(1.565,1.578,vRest.y)*(1.0-smoothstep(1.600,1.612,vRest.y));
  float fh=(exp(-pow((vRest.y-1.692)/0.0016,2.0))+exp(-pow((vRest.y-1.703)/0.0016,2.0)))*(1.0-smoothstep(0.03,0.05,abs(vRest.x)));
  float bag=exp(-pow((sqrt(eyeD)-1.75)/0.20,2.0))*step(vRest.y,1.6435);
  c0*=1.0-uAge*front*(0.26*nl+0.14*fh+0.20*bag);
  float lipShape=(1.0-smoothstep(0.7,1.1,length((vRest.xy-vec2(0.0,1.5722))/vec2(0.0265,0.0098))))*front;
  c0=mix(c0,uLips*(0.65+lum*0.9),lipShape*uLipMix);
  float slit=(1.0-smoothstep(0.0012,0.0026,abs(vRest.y-1.5738)))*(1.0-smoothstep(0.018,0.026,abs(vRest.x)))*front;
  c0=mix(c0,vec3(0.035,0.010,0.010),slit*smoothstep(0.08,0.35,uTalk));
  vec2 lidUv=eyeD==dot(el,el)?el:er;
  float lid=(1.0-smoothstep(0.9,1.25,eyeD))*front*smoothstep(1.0-uBlink*2.1,1.12-uBlink*2.1,lidUv.y);
  c0=mix(c0,skinTone*0.80,lid);c0=mix(c0,vec3(0.05,0.03,0.025),lid*exp(-pow((lidUv.y+0.55)/0.22,2.0))*step(0.85,uBlink));
  // Tailoring: recolour the near-black coat and the grey trousers, leave linen alone.
  float body=1.0-smoothstep(1.50,1.53,vRest.y),dull=max(1.0-smoothstep(0.16,0.30,sat),1.0-smoothstep(0.022,0.040,lum)),coat=body*dull*(1.0-smoothstep(0.030,0.055,lum)),leg=body*dull*smoothstep(0.030,0.055,lum)*(1.0-smoothstep(0.16,0.24,lum))*(1.0-smoothstep(0.93,1.0,vRest.y));
  float shoe=1.0-smoothstep(0.10,0.13,vRest.y);
  c0=mix(c0,uCoat*(0.62+lum*22.0),coat*(1.0-shoe));c0=mix(c0,uTrousers*(0.45+lum*7.5),leg*(1.0-shoe));
  float tie=coat*smoothstep(1.445,1.455,vRest.y)*(1.0-smoothstep(0.045,0.055,abs(vRest.x)))*smoothstep(0.045,0.06,vRest.z);
  c0=mix(c0,uTie*(0.7+lum*20.0),tie*uTieMix);
  diffuseColor.rgb=c0;`;
function headMaterial(src,look,state){
  const m=new T.MeshStandardMaterial({map:src.map,normalMap:src.normal,roughnessMap:src.orm,roughness:1,metalness:0,envMapIntensity:.3,skinning:true});
  m.normalScale.set(.8,.8);
  const u={uTalk:state.talk,uSmile:state.smile,uBlink:state.blink,uAge:{value:look.age??0},uLipMix:{value:look.lips?.72:0},uTieMix:{value:look.tie?1:0},
    uSkin:{value:new T.Vector3(...look.skin)},uHair:{value:rgb(look.hair)},uLips:{value:rgb(look.lips??'#a06058')},uCoat:{value:rgb(look.coat??'#111111')},uTrousers:{value:rgb(look.trousers??'#444444')},uTie:{value:rgb(look.tie??'#111111')}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);lightFigure(s,state.light);
    s.vertexShader='attribute vec3 rest;varying vec3 vRest;uniform float uTalk,uSmile;\n'+s.vertexShader.replace('#include <begin_vertex>',FACE_VERTEX);
    s.fragmentShader='varying vec3 vRest;uniform float uTalk,uBlink,uAge,uLipMix,uTieMix;uniform vec3 uSkin,uHair,uLips,uCoat,uTrousers,uTie;\n'+s.fragmentShader.replace('#include <map_fragment>',FACE_FRAGMENT);};
  m.customProgramCacheKey=()=>'ashbourne-face-2';return m;
}
function legWeights(p,j,w){ // hand the source root weights below the hip to jointed legs
  const J=new Uint16Array(j),W=new Float32Array(w);
  for(let i=0,k=0;i<p.length;i+=3,k+=4){
    const y=p[i+1];if(y>.97)continue;let at=-1;for(let q=0;q<4;q++)if(J[k+q]===ROOT&&W[k+q]>0){at=q;break;}
    if(at<0)continue;const root=W[k+at],leg=(1-smooth(.80,.96,y))*(p[i+2]<-.075&&y>.42?.35:1),shin=1-smooth(.43,.57,y),right=p[i]>0;
    if(root<.98)continue;J[k]=ROOT;W[k]=1-leg;J[k+1]=right?RT:LT;W[k+1]=leg*(1-shin);J[k+2]=right?RS:LS;W[k+2]=leg*shin;J[k+3]=0;W[k+3]=0;
  }
  return [J,W];
}
function build(arr){const g=new T.BufferGeometry();for(const [n,a,s] of arr.attrs)g.setAttribute(n,new T.BufferAttribute(a,s));g.setIndex(arr.index);return g;}
function subset(d,rest,j,w,keep){ // copy only the chosen triangles
  const map=new Map(),idx=[],src=[];for(let i=0;i<d.idx.length;i+=3){const t=[d.idx[i],d.idx[i+1],d.idx[i+2]];if(!keep(t))continue;for(const v of t){if(!map.has(v)){map.set(v,src.length);src.push(v);}idx.push(map.get(v));}}
  const pick=(a,s,C=Float32Array)=>{const o=new C(src.length*s);src.forEach((v,i)=>{for(let k=0;k<s;k++)o[i*s+k]=a[v*s+k];});return o;};
  return build({attrs:[['position',pick(d.p,3),3],['rest',pick(rest,3),3],['normal',pick(d.n,3),3],['uv',pick(d.u,2),2],['skinIndex',pick(j,4,Uint16Array),4],['skinWeight',pick(w,4),4]],index:idx});
}
function facialHair(look,src,head){
  const m=new T.MeshStandardMaterial({map:src.strand,color:rgb(look.moustache).multiplyScalar(1.35),roughness:.75});
  for(const s of [-1,1]){const g=new T.SphereGeometry(1,14,10),o=new T.Mesh(g,m);o.scale.set(look.age?.0215:.0180,look.age?.0072:.0045,.0075);o.position.set(s*(look.age?.0165:.014),1.5845-1.52,.0935+.035);o.rotation.z=-s*(look.age?.34:.20);o.rotation.y=s*.42;head.add(o);}
}
let seedCount=0;
export function createActor(id){
  const look=LOOKS[id],f=look.sex==='f',state={talk:{value:0},smile:{value:0},blink:{value:0},brow:{value:0},light:figureLight()},actor=new T.Group();actor.name=id;
  let bones,inner;
  if(f){const w=dressWoman(id,null,state);bones=w.bones;inner=w.group;actor.add(inner);
    if(id==='hale'){const km=new T.MeshStandardMaterial({color:'#8b7a4e',roughness:.35,metalness:.8}),at=w.data.bones[SPINE].at;for(let i=0;i<5;i++){const o=new T.Mesh(new T.BoxGeometry(.0045,.052+.008*(i%2),.003),km),ring=new T.Mesh(new T.TorusGeometry(.0065,.0016,6,14),km);o.position.set(-.095-i*.006-at[0],1.000-at[1],.088-i*.004-at[2]);o.rotation.set(.08,-.5,(i-2)*.13);ring.position.y=.034;o.add(ring);bones[SPINE].add(o);}}
  }else{
    const src=source,d=src.mesh,p=new Float32Array(d.p),rest=d.p;reshape(p,look);
    bones=BONES.map(b=>{const o=new T.Bone();o.name=b.name;o.position.fromArray(b.at);if(b.parent>=0)o.position.sub(new T.Vector3().fromArray(BONES[b.parent].at));return o;});
    BONES.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});
    inner=new T.Group();actor.add(inner);inner.add(bones[0]);inner.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones),[J,W]=legWeights(d.p,d.j,d.w);
    const body=new T.SkinnedMesh(subset({...d,p},rest,J,W,()=>true),headMaterial(src,look,state));body.bind(skeleton,new T.Matrix4());body.frustumCulled=false;inner.add(body);
    if(look.moustache)facialHair(look,src,bones[HEAD]);
  }
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,31);gr.addColorStop(0,'rgba(15,9,6,.62)');gr.addColorStop(1,'rgba(15,9,6,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  const shadow=new T.Mesh(new T.PlaneGeometry(f?.95:.80,f?.90:.72),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.016;actor.add(shadow);
  inner.scale.setScalar(look.height/1.77);
  const seed=++seedCount*1.7,m={id,actor,bones,look,pose:'stand',lookAt:null,speaking:false,energy:0,path:null,speed:.78,nod:0,away:0,smileTo:0};
  let blinkAt=1+seed%3,stride=0,last=0,talk=0,gesture=0;
  const target={};const to=(b,ax,v,k)=>{const r=bones[b].rotation;r[ax]+=(v-r[ax])*k;};
  const world=new T.Vector3(),local=new T.Vector3();
  m.place=(x,z,face=0,pose='stand')=>{actor.position.set(x,0,z);actor.rotation.y=face;m.pose=pose;m.path=null;last=0;};
  m.walkTo=(x,z,face)=>{m.path={x,z,face};};
  m.update=(t,talkLevel=0)=>{
    const dt=last?clamp(t-last,0,.08):.016,snap=last?1-Math.exp(-dt*7):1;last=t;const slow=1-Math.exp(-dt*3.2);let walking=0;
    if(m.path){const dx=m.path.x-actor.position.x,dz=m.path.z-actor.position.z,dist=Math.hypot(dx,dz);
      if(dist>.03){const heading=Math.atan2(dx,dz);let dA=heading-actor.rotation.y;dA=Math.atan2(Math.sin(dA),Math.cos(dA));actor.rotation.y+=dA*Math.min(1,dt*5);const v=m.speed*smooth(0,.45,dist+.08)*(Math.abs(dA)<.8?1:.2),s=Math.min(dist,v*dt);actor.position.x+=dx/dist*s;actor.position.z+=dz/dist*s;stride+=s*4.5;walking=smooth(.05,.5,v);}
      else{let dA=m.path.face-actor.rotation.y;dA=Math.atan2(Math.sin(dA),Math.cos(dA));actor.rotation.y+=dA*Math.min(1,dt*3.4);if(Math.abs(dA)<.01)m.path=null;}}
    talk+=(talkLevel-talk)*Math.min(1,dt*18);state.talk.value=talk;state.smile.value+=(m.smileTo-state.smile.value)*slow;
    gesture+=((m.speaking?1:0)-gesture)*slow;
    if(t>blinkAt+.17)blinkAt=t+1.7+3.1*Math.abs(Math.sin(t*3.7+seed));const b=(t-blinkAt)/.17;state.blink.value=b>0&&b<1?Math.sin(b*Math.PI):0;
    let yaw=0,pitch=0;if(m.lookAt){world.copy(m.lookAt);local.copy(world).sub(actor.position);const a=Math.atan2(local.x,local.z)-actor.rotation.y;yaw=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.05,1.05);const eye=1.62*look.height/1.77-(m.pose==='sit'?.43:0);pitch=clamp(Math.atan2(eye-world.y,Math.hypot(local.x,local.z)),-.35,.40);}
    yaw+=m.away*.55;m.away*=Math.exp(-dt*.55);m.nod*=Math.exp(-dt*1.1);
    const breathe=Math.sin(t*1.55+seed),sway=Math.sin(t*.43+seed);
    to(HEAD,'y',yaw*.70+.03*Math.sin(t*.7+seed)+gesture*.045*Math.sin(t*2.1+seed),snap);to(HEAD,'x',pitch*.8+gesture*.030*Math.sin(t*3.3)+m.nod*.20*Math.sin(t*7),snap);to(HEAD,'z',gesture*.035*Math.sin(t*1.3+seed)+.014*sway,snap);
    to(SPINE,'y',yaw*.24+.016*sway,slow);to(SPINE,'x',(look.stoop??0)+.007*breathe+(m.pose==='sit'?.05:0),slow);to(SPINE,'z',.012*sway,slow);bones[SPINE].scale.z=1+.006*breathe;
    const sw=Math.sin(stride),cw=Math.cos(stride);
    if(m.pose==='sit'){inner.position.y+=(-.46-inner.position.y)*1;to(LT,'x',-1.45,snap);to(RT,'x',-1.45,snap);to(LS,'x',1.45,snap);to(RS,'x',1.45,snap);}
    else{inner.position.y=walking*.012*Math.abs(cw);to(LT,'x',-.42*sw*walking,snap);to(RT,'x',.42*sw*walking,snap);to(LS,'x',walking*.55*Math.max(0,-cw),snap);to(RS,'x',walking*.55*Math.max(0,cw),snap);}
    const relaxed=[-.31,-.10,-.07],clasp=f?[-.26,-1.02,-.90]:relaxed;const arms=m.pose==='sit'?[-.20,-1.15,-.42]:m.pose==='carry'?[-.26,-1.38,-.22]:m.pose==='relaxed'?relaxed:clasp;
    for(const [s,U,F] of [[-1,LU,LF],[1,RU,RF]]){const g=gesture*(s>0?1:.35),wave=.5+.5*Math.sin(t*1.9+seed+s);
      to(U,'z',s*arms[0]*-1*-1,snap*.6);to(U,'x',(m.pose==='sit'?-.38:arms===clasp&&f?(s>0?-.13:.03):0)+walking*(f?0:.32)*sw*s*-1-g*.10*wave,snap*.6);
      to(F,'x',arms[1]-walking*(f?0:.12)-g*.16*wave,snap*.6);to(F,'z',s*arms[2]*(1-g*.22*wave),snap*.6);}
  };
  m.height=look.height;m.light=state.light;return m;
}
