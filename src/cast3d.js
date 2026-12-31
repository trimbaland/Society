// The Ashbourne household. The men share one original scan below the collar; their heads, and
// the women entire, are built by tools/build_women.py and share the same skeleton layout. Speech, blinking, walking and posture are procedural.
import {THOMAS} from '../assets/characters/thomas.js';
import {decodeCharacter} from './character.js';
import {dressWoman,preparePeople,mountHead,skeletonOf,eyesOf,weave,swatch,changes,WEAVE_GLSL} from './women3d.js';
import {figureLight,lightFigure,floorShadow} from './figure-light.js';
import {cutCoat} from './coats.js';
import {createMotion} from './motion3d.js';
const T=globalThis.THREE;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const bump=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
const rgb=h=>new T.Color(h).convertSRGBToLinear();
// Everyone has the same skeleton, written into their data by the builder: see ORDER in tools/women/body.py.
const ROOT=0,SPINE=1,HEAD=2,LU=3,LF=4,LH=5,RU=6,RF=7,RH=8,LT=9,LS=10,RT=11,RS=12,LA=43,RA=44,LW=47,RW=48;
export const LOOKS={
  thomas:{sex:'m',build:[0,-.03,-.02],height:1.77,hair:'#5b4029',coat:'#121315',trousers:'#4a4b50',tie:'#0e0e10',skin:[1,1,1],head:true},
  james:{sex:'m',build:[.05,-.05,.08],height:1.83,hair:'#a07a45',coat:'#1f2c44',trousers:'#1f2c44',tie:'#6e2430',skin:[1.05,.97,.9],head:true,dayCut:'lounge'},
  lord:{sex:'m',build:[-.04,.05,-.08],height:1.75,hair:'#cfccc4',coat:'#4a1f22',trousers:'#2c2a2b',belly:.030,tie:'#2b2b30',skin:[1.02,.93,.88],head:true,stoop:.10,dayCut:'lounge'},
  margaret:{sex:'f',height:1.68},
  vivienne:{sex:'f',height:1.70},
  hale:{sex:'f',height:1.64,keys:true},
  // The visitors: see story/people.js.
  lovell:{sex:'m',build:[.03,-.06,.06],height:1.84,hair:'#17130f',coat:'#0d3350',trousers:'#17181c',tie:'#0e0e10',skin:[1,1,1],head:true},
  varenin:{sex:'m',build:[-.02,-.08,.02],height:1.79,hair:'#7a3d1c',coat:'#a11420',trousers:'#17181c',tie:'#0e0e10',skin:[1,1,1],head:true},
  dunmore:{sex:'m',build:[.06,0,0],height:1.72,hair:'#8a7b68',coat:'#24262b',trousers:'#35363b',tie:'#0e0e10',skin:[1,1,1],head:true,girth:.075,belly:.125,vest:['brocade',7]},
  marlowe:{sex:'f',height:1.66},
  carr:{sex:'f',height:1.69},
  pike:{sex:'f',height:1.61,girth:.07},
  honoria:{sex:'f',height:1.65},
  clementine:{sex:'f',height:1.67},
  daisy:{sex:'f',height:1.60},
  garrick:{sex:'m',build:[.09,.08,.09],height:1.81,hair:'#3a2c22',coat:'#7a5a3a',trousers:'#3b3026',belly:.035,tie:'#4a1f1c',skin:[1,1,1],head:true,cut:'lounge'},
  finch:{sex:'m',build:[-.08,-.08,-.12],height:1.80,hair:'#6a665f',coat:'#1d1f22',trousers:'#2a2b2f',tie:'#0e0e10',skin:[1,1,1],head:true,stoop:.03},
  rudd:{sex:'m',build:[.09,0,.13],height:1.82,hair:'#7a5836',coat:'#123a24',trousers:'#14201a',tie:'#0e0e10',skin:[1,1,1],head:true,cut:'tunic'}
};
let source=null;
function image(uri){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=uri;});}
export async function prepareCast(ids){
  if(source){if(ids)await preparePeople(ids);return source;}
  const [imgs]=await Promise.all([Promise.all([THOMAS.map,THOMAS.normal,THOMAS.orm].map(image)),preparePeople(ids)]);
  const tex=(im,srgb)=>{const t=new T.Texture(im);t.flipY=false;t.encoding=srgb?T.sRGBEncoding:T.LinearEncoding;t.anisotropy=4;t.needsUpdate=true;return t;};
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.drawImage(imgs[0],0,0,512,512);
  source={mesh:decodeCharacter(),map:tex(imgs[0],true),normal:tex(imgs[1],false),orm:tex(imgs[2],false),pixels:g.getImageData(0,0,512,512).data,};
  return source;
}
function canvasMap(draw,w=256,h=256,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;}
const FACE_VERTEX=`#include <begin_vertex>
  vRest=rest;
#ifdef WEAVE
  vRestN=normal;
#endif
  float jawLine=(1.0-smoothstep(1.5715,1.5755,rest.y))*smoothstep(1.488,1.530,rest.y)*smoothstep(-0.01,0.055,rest.z)*(1.0-smoothstep(0.035,0.062,abs(rest.x)));
  transformed.y-=uTalk*0.0105*jawLine;transformed.z-=uTalk*0.0035*jawLine;
  float upper=smoothstep(1.5735,1.577,rest.y)*(1.0-smoothstep(1.580,1.590,rest.y))*smoothstep(0.05,0.08,rest.z)*(1.0-smoothstep(0.015,0.034,abs(rest.x)));
  transformed.y+=uTalk*0.0020*upper;
  float corner=exp(-pow((abs(rest.x)-0.030)/0.010,2.0))*exp(-pow((rest.y-1.5735)/0.011,2.0))*smoothstep(0.04,0.07,rest.z);
  transformed.y+=uSmile*0.0042*corner;`;
const FACE_FRAGMENT=`#include <map_fragment>
  if(abs(vRest.x)>0.30&&vRest.y<0.99&&vRest.y>0.70&&dot(diffuseColor.rgb,vec3(1.0))>0.12)discard; // the scan's cuffs and hands: new ones are fitted
  vec3 c0=diffuseColor.rgb;float hi=max(c0.r,max(c0.g,c0.b)),lo=min(c0.r,min(c0.g,c0.b)),sat=(hi-lo)/max(hi,0.001),lum=dot(c0,vec3(0.2126,0.7152,0.0722));
  if(uSit>0.5&&vRest.y<0.90&&vRest.y>0.50&&vRest.z<0.05&&lum<0.020)discard; // seated: the coat-tails are behind him
  if(uRecut>.5&&vRest.y>1.425&&vRest.z>0.0&&abs(vRest.x)<mix(0.054,0.068,(vRest.y-1.43)/0.07)*smoothstep(1.415,1.437,vRest.y))discard; // the wing collar and bow, where coats.js fits others
  if(uRecut>1.5&&vRest.y>1.44&&lum>.10&&sat<.25)discard; // a tunic closes to the throat: no linen shows
#ifdef WEAVE
  float over=vRest.y-1.497-clamp(0.028-vRest.z,-0.02,0.13)*0.44;
  if(vRest.y>1.47&&(over>(vRest.z>0.02&&abs(vRest.x)<0.060?0.020:-0.012)||(over>0.002&&lum<0.22)||(sat>0.20&&hi>0.05&&c0.r>c0.b)))discard; // his own neck, down to the edge of the linen
#endif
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
  float body=1.0-smoothstep(1.50+min(uRecut,1.0)*0.06,1.53+min(uRecut,1.0)*0.06,vRest.y),dull=max(1.0-smoothstep(0.16,0.30,sat),1.0-smoothstep(0.022,0.040,lum)),coat=body*dull*(1.0-smoothstep(0.030,0.055,lum))*(1.0-(1.0-smoothstep(0.90,0.94,vRest.y))*max(smoothstep(-0.03,0.0,vRest.z),1.0-smoothstep(0.52,0.56,vRest.y))),leg=body*dull*(1.0-smoothstep(0.16,0.24,lum))*max(smoothstep(0.030,0.055,lum)*(1.0-smoothstep(0.93,1.0,vRest.y)),(1.0-smoothstep(0.90,0.94,vRest.y))*max(smoothstep(-0.03,0.0,vRest.z),1.0-smoothstep(0.52,0.56,vRest.y)));
  float shoe=(1.0-smoothstep(0.10,0.13,vRest.y))*(1.0-smoothstep(0.030,0.050,lum)*smoothstep(0.06,0.08,vRest.y));
  // Nothing on the legs is linen: pale flecks and the scan's own turn-up take the trouser cloth too.
  float shin=(1.0-smoothstep(0.76,0.80,vRest.y))*max(smoothstep(-0.03,0.0,vRest.z),1.0-smoothstep(0.52,0.56,vRest.y));leg=max(leg,shin);
  vec3 cloth=uCoat;
#ifdef WEAVE
  cloth=weave(uWeave,uWeaveScale,vRest,normalize(vRestN));
  float opening=vRest.y>1.27?mix(0.036,0.062,(vRest.y-1.27)/0.16):mix(0.036,0.080,(1.27-vRest.y)/0.27);
  float vest=uVest*step(0.0,vRest.z)*(1.0-smoothstep(opening-0.002,opening+0.002,abs(vRest.x)))*smoothstep(0.96,0.97,vRest.y)*(1.0-smoothstep(1.425,1.430,vRest.y));
  if(vest>0.0)cloth=mix(cloth,weave(uVestMap,uVestScale,vRest,normalize(vRestN))*0.62,vest);
#endif
  c0=mix(c0,cloth*(0.95+lum*26.0),coat*(1.0-shoe));c0=mix(c0,mix(uTrousers,cloth*1.25,uSuiting)*(0.45+min(lum,mix(1.0,0.10,shin))*7.5),leg*(1.0-shoe));
  float tie=coat*smoothstep(1.435,1.440,vRest.y)*(1.0-smoothstep(1.495,1.500,vRest.y))*(1.0-smoothstep(0.051,0.056,abs(vRest.x)))*smoothstep(0.018,0.026,vRest.z);
  c0=mix(c0,uTie*(0.7+lum*20.0),tie*uTieMix);
  diffuseColor.rgb=c0;`;
const cutOf=(look,day=false)=>day&&look.dayCut||look.cut; // which coat: none for the scan's own tails
function headMaterial(id,src,look,state){
  const m=new T.MeshStandardMaterial({map:src.map,normalMap:src.normal,roughnessMap:src.orm,roughness:1,metalness:0,envMapIntensity:.3,skinning:true});
  m.normalScale.set(.8,.8);
  const u={uRecut:{value:cutOf(look)==='tunic'?2:cutOf(look)?1:0},uSuiting:{value:cutOf(look)==='lounge'?1:0},uVest:{value:look.vest?1:0},uSit:state.sit,uTalk:state.talk,uSmile:state.smile,uBlink:state.blink,uAge:{value:look.age??0},uLipMix:{value:look.lips?.72:0},uTieMix:{value:look.tie?1:0},
    uSkin:{value:new T.Vector3(...look.skin)},uHair:{value:rgb(look.hair)},uLips:{value:rgb(look.lips??'#a06058')},uCoat:{value:rgb(look.coat??'#111111')},uTrousers:{value:rgb(look.trousers??'#444444')},uTie:{value:rgb(look.tie??'#111111')}};
  if(look.head){m.defines={...m.defines,WEAVE:1};const w=weave(id);u.uWeave={value:w.map};u.uWeaveScale={value:w.scale};const v=look.vest?swatch(...look.vest):w;u.uVestMap={value:v.map};u.uVestScale={value:v.scale};m.cloth=u;m.wear=day=>{const w=weave(id,day);u.uWeave.value=w.map;u.uWeaveScale.value=w.scale;u.uRecut.value=cutOf(look,day)==='tunic'?2:cutOf(look,day)?1:0;u.uSuiting.value=cutOf(look,day)==='lounge'?1:0;};}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);lightFigure(s,state.light);
    s.vertexShader='attribute vec3 rest;varying vec3 vRest;\n#ifdef WEAVE\nvarying vec3 vRestN;\n#endif\nuniform float uTalk,uSmile;\n'+s.vertexShader.replace('#include <begin_vertex>',FACE_VERTEX);
    s.fragmentShader='varying vec3 vRest;\n#ifdef WEAVE\nvarying vec3 vRestN;\n'+WEAVE_GLSL+'#endif\nuniform float uRecut,uSuiting,uSit,uVest,uVestScale,uTalk,uBlink,uAge,uLipMix,uTieMix;uniform vec3 uSkin,uHair,uLips,uCoat,uTrousers,uTie;uniform sampler2D uVestMap;\n'+s.fragmentShader.replace('#include <map_fragment>',FACE_FRAGMENT).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float wool=1.0-max(coat,leg)*(1.0-shoe)*.9;reflectedLight.directSpecular*=wool;reflectedLight.indirectSpecular*=wool;} // wool has no sheen: without this the insides of the sleeves shone white');};
  m.customProgramCacheKey=()=>'ashbourne-face-11b';return m;
}
// Cloth and trimmings of a new cut (coats.js). The cloth is the suit's own, so it matches the sleeves.
function coatMaterial(u,state){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,envMapIntensity:.3,side:T.DoubleSide,skinning:true});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uWeave:u.uWeave,uWeaveScale:u.uWeaveScale,uSit:state.sit});lightFigure(s,state.light);
    s.vertexShader='varying vec3 vRest,vRestN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vRestN=normal;');
    s.fragmentShader='uniform float uSit;varying vec3 vRest,vRestN;\n'+WEAVE_GLSL+s.fragmentShader.replace('#include <map_fragment>','if(uSit>.5&&vRest.y<.93)discard;diffuseColor.rgb=weave(uWeave,uWeaveScale,vRest,normalize(vRestN))*(gl_FrontFacing?1.2:.25)*vColor;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=.1;reflectedLight.indirectSpecular*=.1;');};
  m.customProgramCacheKey=()=>'coat-2b';return m;
}
function trimMaterial(state){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,envMapIntensity:.4,side:T.DoubleSide,skinning:true});m.onBeforeCompile=s=>lightFigure(s,state.light);m.customProgramCacheKey=()=>'trim-1b';return m;}
// The scan came with nine joints. Give its trousers and shoes jointed legs, let the end of each sleeve turn with the
// wrist, and bend the sleeve over a soft elbow. The scan's own hands are not used, so nothing follows the hand joint.
function rigScan(p,j,w,at,tail){
  const n=p.length/3,J=new Uint16Array(n*4),W=new Float32Array(n*4),acc=new Float32Array(16);
  for(let i=0;i<n;i++){const k=i*4,x=p[i*3],y=p[i*3+1],z=p[i*3+2],right=x>0;let root=0,spine=0,head=0,arm=0,upper=0;
    for(let q=0;q<4;q++){const b=j[k+q],v=w[k+q];if(b===0)root+=v;else if(b===1)spine+=v;else if(b===2)head+=v;else{arm+=v;if(b===3||b===6)upper+=v;}}
    const out=[];
    if(arm>.001){ // along the sleeve
      const E=at[right?RF:LF],H=at[right?RH:LH],ex=H[0]-E[0],ey=H[1]-E[1],ez=H[2]-E[2],l=ex*ex+ey*ey+ez*ez,u=((x-E[0])*ex+(y-E[1])*ey+(z-E[2])*ez)/l,fore=smooth(-.20,.20,u),turn=smooth(.25,.85,u);
      out.push([right?RF-1:LF-1,arm*(1-fore)],[right?RF:LF,arm*fore*(1-turn)],[right?RW:LW,arm*fore*turn]);
    }
    if(root>.001){const leg=root>.98&&y<.97?tail(i)?0:1-smooth(.80,.96,y):0,shin=1-smooth(.43,.57,y),foot=1-smooth(.085,.135,y);
      out.push([ROOT,root*(1-leg)],[right?RT:LT,root*leg*(1-shin)],[right?RS:LS,root*leg*shin*(1-foot)],[right?RA:LA,root*leg*shin*foot]);}
    out.push([SPINE,spine],[HEAD,head]);out.sort((a,b)=>b[1]-a[1]);let sum=0;for(let q=0;q<4;q++)sum+=out[q]?.[1]??0;for(let q=0;q<4;q++){J[k+q]=out[q]?.[0]??0;W[k+q]=(out[q]?.[1]??0)/(sum||1);}
  }
  return [J,W];
}
// The men share one scan, and each is given his own build: [chest, waist, shoulders] as fractions more or less, and `belly`
// lets the front out in metres. `rest` keeps the original for the shader.
function letOut(g,[chest,waist],belly){
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),j=g.getAttribute('skinIndex'),w=g.getAttribute('skinWeight'),f=(x,y,z,k)=>{const b=Math.exp(-(((y-1.09)/.19)**2))*k*belly,s=1+k*(chest*Math.exp(-(((y-1.31)/.115)**2))+waist*Math.exp(-(((y-1.06)/.15)**2)));return [x*s*(1+1.5*b),y,(z+.02)*s-.02+b*smooth(-.05,.09,z)*(1-.55*Math.min(1,(x/.20)**2))];};
  const q=new Float32Array(p.count*3),m=new Float32Array(p.count*3),e=.004;
  for(let i=0;i<p.count;i++){let k=0;for(let c=0;c<4;c++)if(w.array[i*4+c]){const b=j.array[i*4+c];if(b===ROOT||b===SPINE||b===LT||b===RT)k+=w.array[i*4+c];}
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=f(x,y,z,k);q.set(a,i*3);const dy=f(x,y+e,z,k),dz=f(x,y,z+e,k),dx=f(x+e,y,z,k),N=new T.Vector3(n.getX(i),n.getY(i),n.getZ(i)),J=new T.Matrix3().set((dx[0]-a[0])/e,(dy[0]-a[0])/e,(dz[0]-a[0])/e,(dx[1]-a[1])/e,(dy[1]-a[1])/e,(dz[1]-a[1])/e,(dx[2]-a[2])/e,(dy[2]-a[2])/e,(dz[2]-a[2])/e);
    N.applyMatrix3(J.invert().transpose()).normalize();N.toArray(m,i*3);}
  g.setAttribute('position',new T.BufferAttribute(q,3));g.setAttribute('normal',new T.BufferAttribute(m,3));return g;
}
function build(arr){const g=new T.BufferGeometry();for(const [n,a,s] of arr.attrs)g.setAttribute(n,new T.BufferAttribute(a,s));g.setIndex(arr.index);return g;}
function subset(d,rest,j,w,keep){ // copy only the chosen triangles
  const map=new Map(),idx=[],src=[];for(let i=0;i<d.idx.length;i+=3){const t=[d.idx[i],d.idx[i+1],d.idx[i+2]];if(!keep(t))continue;for(const v of t){if(!map.has(v)){map.set(v,src.length);src.push(v);}idx.push(map.get(v));}}
  const pick=(a,s,C=Float32Array)=>{const o=new C(src.length*s);src.forEach((v,i)=>{for(let k=0;k<s;k++)o[i*s+k]=a[v*s+k];});return o;};
  return build({attrs:[['position',pick(d.p,3),3],['rest',pick(rest,3),3],['normal',pick(d.n,3),3],['uv',pick(d.u,2),2],['skinIndex',pick(j,4,Uint16Array),4],['skinWeight',pick(w,4),4]],index:idx});
}
const wristPast=(d,t)=>t.every(i=>{const s=Math.sign(d.p[i*3]),x=d.p[i*3]*s-.375,y=d.p[i*3+1]-.9225,z=d.p[i*3+2]-.006;return x*.410-y*.881+z*.235>.040;});
// Everything of the scan below the collar's edge: the linen and coat stay, his neck and head go.
function below(d){return t=>{let y=0,z=0;for(const i of t){y+=d.p[i*3+1]/3;z+=d.p[i*3+2]/3;}
  if(y<1.0){let x=0;for(const i of t)x+=Math.abs(d.p[i*3])/3;if(x>.30&&(y<.90||wristPast(d,t)))return false;return true;} // his scanned hands go too
  if(y<1.47)return true;const h=y-1.497-clamp(.028-z,-.02,.13)*.44;return h<.030;};}
let seedCount=0;
export function createActor(id){
  const look=LOOKS[id],f=look.sex==='f',state={talk:{value:0},smile:{value:0},blink:{value:0},brow:{value:0},round:{value:0},wide:{value:0},press:{value:0},lift:{value:0},frown:{value:0},gaze:{value:new T.Vector2()},sit:{value:0},sway:{value:new T.Vector3()},light:figureLight()},actor=new T.Group();actor.name=id;
  let bones,inner,wear=null,seat=null,day=false;const data=skeletonOf(id);
  if(f){const w=dressWoman(id,null,state);bones=w.bones;inner=w.group;wear=w.wear;seat=w.seat;actor.add(inner);
    if(look.keys){const km=new T.MeshStandardMaterial({color:'#8b7a4e',roughness:.35,metalness:.8}),at=w.data.bones[SPINE].at;for(let i=0;i<5;i++){const o=new T.Mesh(new T.BoxGeometry(.0045,.052+.008*(i%2),.003),km),ring=new T.Mesh(new T.TorusGeometry(.0065,.0016,6,14),km);o.position.set(-.095-i*.006-at[0],1.000-at[1],.088-i*.004-at[2]);o.rotation.set(.08,-.5,(i-2)*.13);ring.position.y=.034;o.add(ring);bones[SPINE].add(o);}}
  }else{
    const src=source,d=src.mesh,rest=d.p;
    bones=data.map(b=>{const o=new T.Bone();o.name=b.name;o.position.fromArray(b.at);if(b.parent>=0)o.position.sub(new T.Vector3().fromArray(data[b.parent].at));return o;});
    data.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});
    const isTail=i=>{const y=d.p[i*3+1],z=d.p[i*3+2];if(y<.56||z>.0)return false;const k=(clamp(Math.floor(d.u[i*2+1]*512),0,511)*512+clamp(Math.floor(d.u[i*2]*512),0,511))*4;return Math.max(src.pixels[k],src.pixels[k+1],src.pixels[k+2])<34;};
    inner=new T.Group();actor.add(inner);inner.add(bones[0]);inner.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones),[J,W]=rigScan(d.p,d.j,d.w,data.map(b=>b.at),isTail);
    const suit=headMaterial(id,src,look,state),tail=i=>d.p[i*3+1]<.95&&Math.abs(d.p[i*3])<.25&&isTail(i),under=below(d),made={};
    const add=(g,mat)=>{const o=new T.SkinnedMesh(g,mat);o.bind(skeleton,new T.Matrix4());o.frustumCulled=false;inner.add(o);return o;};
    const fit=g=>look.build||look.belly?letOut(g,look.build??[0,0],look.belly??0):g;
    const tailor=cut=>{ // the scan's suit, or what a new coat leaves of it with that coat on top
      const g=subset(d,rest,J,W,look.head?t=>under(t)&&!(cut&&t.some(tail)):()=>true),list=[add(fit(g),suit)];
      const {cloth,trim}=cutCoat(d,tail,{cut,tie:look.tie});if(cloth)list.push(add(fit(cloth),coatMaterial(suit.cloth,state)));list.push(add(fit(trim),trimMaterial(state)));return list;};
    const dress=on=>{const cut=cutOf(look,on)??'tails';made[cut]??=tailor(cutOf(look,on));for(const k in made)for(const o of made[k])o.visible=k===cut;suit.wear?.(on);};
    dress(false);wear=dress;
    if(look.head)mountHead(id,skeleton,inner,state);
  }
  const shadow=floorShadow(state.light);shadow.position.y=.016;shadow.frustumCulled=false;actor.add(shadow);
  inner.scale.setScalar(look.height/1.77);
  const jaw=new T.Vector3(),eyes=eyesOf(id),chin=new T.Vector3(0,eyes[1]-.050-data[HEAD].at[1],eyes[2]-.030-data[HEAD].at[2]),seed=++seedCount*1.7,m={id,actor,bones,look,pose:'stand',lookAt:null,speaking:false,energy:0,path:null,speed:f?.62:.78,nod:0,away:0,smileTo:0};
  let last=0,talk=0,speed=0,spin=0;const sway={x:0,xV:0,z:0,zV:0,r:0,rV:0},hang=(k,to,dt)=>{const v=k+'V';sway[v]+=((to-sway[k])*62-sway[v]*6.5)*dt;sway[k]+=sway[v]*dt;}; // cloth follows late, passes its mark and settles
  if(f)for(const i of [3,6]){bones[i].position.y-=.020;bones[i].position.x*=.955;} // shoulders down
  else if(look.build)for(const i of [LU,RU])bones[i].position.x*=1+look.build[2]; // the sleeves go with the joint
  const motion=createMotion(id,bones,data,{height:look.height,girth:look.girth,stoop:look.stoop,seed}),world=new T.Vector3(),local=new T.Vector3();
  // The bars that stand for the body in its own shade and on the floor: from joint to joint, and how thick.
  const body=state.light.uBody.value,shoes=shadow.material.uniforms.uShoes.value,big=look.height/1.77,wide=1+(look.girth??0)*3,joint=(i,v)=>v.setFromMatrixPosition(bones[i].matrixWorld),P0=new T.Vector3(),P1=new T.Vector3(),trunk=[[0,1.03,-.015],[0,1.37,-.02]].map(p=>new T.Vector3(...p).sub(new T.Vector3(...data[SPINE].at)));
  const bar=(k,a,b,r)=>{body[2*k].set(a.x,a.y,a.z,r*big);body[2*k+1].set(b.x,b.y,b.z,0);};
  const bars=()=>{actor.updateMatrixWorld(true);const at=bones[SPINE].matrixWorld;bar(0,P0.copy(trunk[0]).applyMatrix4(at),P1.copy(trunk[1]).applyMatrix4(at),.115*wide);let k=1;
    for(const [u,l,h] of [[LU,LF,LH],[RU,RF,RH]]){bar(k++,joint(u,P0),joint(l,P1),.046);joint(l,P0);joint(h,P1).lerp(P0,-.22);bar(k++,P0,P1,.036);}
    for(const [t,s] of [[LT,LS],[RT,RS]])bar(k++,joint(t,P0),joint(s,P1),.070);
    for(const [s,a] of [[LS,LA],[RS,RA]])bar(k++,joint(s,P0),joint(a,P1),.048);
    [LA,RA].forEach((a,i)=>{const m=bones[a].matrixWorld;joint(a,P0);P1.set(0,-.055,.145).applyMatrix4(m);P0.set(0,-.055,-.035).applyMatrix4(m);shoes[2*i].set(P0.x,P0.y,P0.z,.040*big);shoes[2*i+1].set(P1.x,P1.y,P1.z,0);bar(k++,P0,P1,0);});};
  const around=a=>Math.atan2(Math.sin(a),Math.cos(a));
  m.place=(x,z,face=0,pose='stand')=>{actor.position.set(x,0,z);actor.rotation.y=face;m.pose=pose;m.path=null;last=0;speed=spin=0;for(const k in sway)sway[k]=0;motion.reset();};
  m.cue=kind=>motion.cue(kind,last);
  m.walkTo=(x,z,face)=>{m.path={x,z,face};};
  Object.defineProperty(m,'steps',{get:()=>motion.steps});
  m.update=(t,talkLevel=0,lips=null)=>{
    const dt=last?clamp(t-last,0,.05):.016;last=t;const slow=1-Math.exp(-dt*3.2),facing=actor.rotation.y;let want=0;
    if(m.path){const dx=m.path.x-actor.position.x,dz=m.path.z-actor.position.z,dist=Math.hypot(dx,dz);
      if(dist>.03){const dA=around(Math.atan2(dx,dz)-actor.rotation.y);actor.rotation.y+=clamp(dA*4,-2.6,2.6)*dt;want=m.speed*smooth(0,.45,dist+.08)*(1-smooth(.35,1.1,Math.abs(dA)));speed+=(want-speed)*(1-Math.exp(-dt*5));const s=Math.min(dist,speed*dt);actor.position.x+=dx/dist*s;actor.position.z+=dz/dist*s;}
      else{const dA=around(m.path.face-actor.rotation.y);spin+=(clamp(dA*3.4,-2.2,2.2)-spin)*(1-Math.exp(-dt*11));actor.rotation.y+=spin*dt;if(Math.abs(dA)<.01&&Math.abs(spin)<.05){m.path=null;spin=0;}}}
    if(!want)speed*=Math.exp(-dt*9);
    {const quick=1-Math.exp(-dt*24),shut=1-Math.exp(-dt*34),loud=smooth(.02,.22,talkLevel),want=lips&&m.speaking?talkLevel*(.45+.85*lips.jaw)*(1-lips.press*.85):talkLevel; // the voice opens the jaw, the letters say how far
      talk+=(want-talk)*Math.min(1,dt*22);state.talk.value=talk;for(const [k,v,e] of [['round',.80,quick],['wide',.62,quick],['press',.85,shut]])state[k].value+=((lips&&m.speaking?lips[k]*v*(k==='press'?Math.max(.4,loud):loud):0)-state[k].value)*e;}state.smile.value+=(m.smileTo-state.smile.value)*slow;
    let yaw=0,pitch=0;if(m.lookAt){world.copy(m.lookAt);local.copy(world).sub(actor.position);yaw=clamp(around(Math.atan2(local.x,local.z)-actor.rotation.y),-1.05,1.05);const eye=1.62*look.height/1.77-(m.pose==='sit'?.43:0);pitch=clamp(Math.atan2(eye-world.y,Math.hypot(local.x,local.z)),-.35,.40);
      if(m.path){const far=smooth(.5,1.2,Math.hypot(m.path.x-actor.position.x,m.path.z-actor.position.z));yaw*=1-.88*far;pitch=pitch*(1-far)+.10*far;}} // they watch where they are going, and greet people as they arrive
    yaw+=m.away*.55;m.away*=Math.exp(-dt*.55);m.nod*=Math.exp(-dt*1.1);const sit=m.pose==='sit';inner.position.y=sit?-.43:0;state.sit.value=sit?1:0;seat?.(sit);
    const face=motion.update(t,dt,{level:talkLevel,speaking:m.speaking,pose:m.pose,moving:speed/.78,turned:Math.abs(around(actor.rotation.y-facing))/dt*(speed<.1?1:0),yaw,pitch,nod:m.nod,sit,table:m.table,mood:m.mood,heard:m.heard??0,smiling:state.smile.value});
    if(f&&dt>0){const w=around(actor.rotation.y-facing)/dt,g=motion.gait;hang('x',g.over*.030,dt);hang('z',-speed*.055,dt);hang('r',g.swing*.10-clamp(w,-2,2)*.11,dt);state.sway.value.set(sit?0:sway.x,sit?0:sway.z,sit?0:sway.r);}
    state.blink.value=face.blink;state.brow.value=face.inner;state.lift.value=face.lift;state.frown.value=face.frown;state.smile.value=Math.max(state.smile.value,face.warm);if(m.held)for(const k in m.held)state[k].value=m.held[k];
    state.gaze.value.set(bones[45].rotation.y,bones[45].rotation.x);{const s=look.height/1.77;bones[HEAD].updateWorldMatrix(true,false);jaw.copy(chin).applyMatrix4(bones[HEAD].matrixWorld);state.light.uHead.value.set(jaw.x,jaw.y,jaw.z,.078*s);}
    bars();
  };
  m.hold=o=>{if(m.held3d){m.held3d.parent?.remove(m.held3d);m.held3d=null;}if(o){const p=motion.page();m.held3d=o;o.position.copy(p.position);o.quaternion.copy(p.quaternion);bones[RH].add(o);}};
  // Those who change for dinner have a second set of clothes for daylight.
  m.wear=on=>{if(wear&&changes(id)&&on!==day)wear(day=on);};
  m.height=look.height;m.light=state.light;return m;
}
