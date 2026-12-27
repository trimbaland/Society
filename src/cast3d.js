// The Ashbourne household. Every figure shares Thomas's original head scan and skeleton, then is
// reshaped, recoloured and dressed. Speech, blinking, walking and posture are procedural.
import {THOMAS} from '../assets/characters/thomas.js';
import {decodeCharacter} from './character.js';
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
  margaret:{sex:'f',height:1.68,hair:'#8d8279',skin:[1.05,1,.97],lips:'#a4545a',age:.55,shape:{jaw:.90,nose:.86,brow:.97,cheek:.99,chin:.95},style:'pompadour',dress:'evening',cloth:'#3d2447',trim:'#b79b67',pearls:true},
  vivienne:{sex:'f',height:1.70,hair:'#2a1a14',skin:[1.09,1.02,.98],lips:'#a3222f',age:0,shape:{jaw:.85,nose:.80,brow:.95,cheek:1.01,chin:.92},style:'bob',dress:'flapper',cloth:'#1f5b57',trim:'#d7bf84',pearls:true},
  hale:{sex:'f',height:1.64,hair:'#4b4441',skin:[1,.95,.9],lips:'#96605a',age:.7,shape:{jaw:.95,nose:.94,brow:1,cheek:.94,chin:.97},style:'bun',dress:'service',cloth:'#17181b',trim:'#e9e4d8',keys:true}
};
let source=null;
function image(uri){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=uri;});}
export async function prepareCast(){
  if(source)return source;
  const imgs=await Promise.all([THOMAS.map,THOMAS.normal,THOMAS.orm].map(image));
  const tex=(im,srgb)=>{const t=new T.Texture(im);t.flipY=false;t.encoding=srgb?T.sRGBEncoding:T.LinearEncoding;t.anisotropy=4;t.needsUpdate=true;return t;};
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.drawImage(imgs[0],0,0,512,512);
  source={mesh:decodeCharacter(),map:tex(imgs[0],true),normal:tex(imgs[1],false),orm:tex(imgs[2],false),pixels:g.getImageData(0,0,512,512).data,cloth:clothMap(),strand:strandMap()};
  return source;
}
function canvasMap(draw,w=256,h=256,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;}
function clothMap(){return canvasMap((g,w,h)=>{g.fillStyle='#d8d8d8';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const v=196+((x*7+y*13)%23)+((x+y)%4?0:14);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,2,1);}},256,256,6,6);}
function strandMap(){return canvasMap((g,w,h)=>{g.fillStyle='#a8a8a8';g.fillRect(0,0,w,h);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<900;i++){const v=90+Math.floor(r()*165),x=r()*w;g.strokeStyle=`rgba(${v},${v},${v},.35)`;g.lineWidth=.5+r()*1.6;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+(r()-.5)*14,h*.3,x+(r()-.5)*14,h*.7,x+(r()-.5)*8,h);g.stroke();}},256,256,2,1);}
// Reshape the shared head. Coordinates are metres on the 1.77 m source.
function reshape(p,look){
  const s=look.shape??{},f=look.sex==='f';
  for(let i=0;i<p.length;i+=3){
    let x=p[i],y=p[i+1],z=p[i+2];if(y<1.46)continue;
    const face=smooth(.0,.05,z),jaw=(1-smooth(1.555,1.625,y))*smooth(1.485,1.52,y);
    x*=1+((s.jaw??1)-1)*jaw;x*=1+((s.cheek??1)-1)*bump(y,1.60,.03)*face;
    if(s.nose){const n=bump(x,0,.021)*bump(y,1.605,.030)*smooth(.078,.092,z);z-=(z-.084)*(1-s.nose)*n;x*=1-(1-s.nose)*.8*n;}
    if(s.brow){z+=(s.brow-1)*.12*bump(y,1.665,.014)*face;}
    if(s.chin){y+=(1.56-y)*(1-s.chin)*jaw*face*1.1;}
    if(f){ // larger eyes, softer brow ridge, fuller lips
      for(const e of [-.032,.0325]){const w=bump(x,e,.020)*bump(y,1.6465,.013)*face;x+=(x-e)*.16*w;y+=(y-1.6465)*.22*w;}
      z+=.0024*bump(x,0,.022)*bump(y,1.5735,.009)*face;z-=.003*bump(y,1.668,.012)*face*bump(x,0,.05);
    }
    if(f&&y>1.485){ // a smaller, softer skull: shorter lower face, narrower nose bridge, rounder forehead
      const c=1.6465,low=smooth(1.645,1.50,y);
      if(z>-.01)y+=(c-y)*.115*low*smooth(-.01,.05,z);
      x*=1-.075*smooth(1.50,1.56,y)*(1-.35*bump(y,1.605,.02));
      z-=.0050*bump(x,0,.018)*bump(y,1.640,.020)*face;z+=.0035*bump(x,0,.05)*bump(y,1.69,.025)*face;
      z-=.0045*bump(Math.abs(x),.045,.018)*bump(y,1.545,.022)*face;
      z+=.0030*bump(Math.abs(x),.042,.014)*bump(y,1.618,.014)*face;
      if(Math.abs(x)>.066&&z<.02&&z>-.06&&y>1.58&&y<1.68)x*=.95;
    }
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
  if(uFemale>0.5){ // no sideburns or beard line; hair pieces cover the rest
    float side=(1.0-smoothstep(1.655,1.675,vRest.y))*smoothstep(-0.02,0.01,vRest.z)*(1.0-front);
    c0=mix(c0,skinTone*0.94,side*hairMask);hairMask*=1.0-side;
  }
  vec3 hairCol=uHair*(0.35+lum*7.0);
  c0=mix(c0,hairCol,hairMask);
  float skinMask=head*(1.0-hairMask)*(1.0-eye)*warm;
  c0=mix(c0,c0*uSkin,skinMask);
  if(uFemale>0.5){ // powder: even skin, thin arched brows, darker lashes, a little rouge
    float brow=front*smoothstep(1.6545,1.6575,vRest.y)*(1.0-smoothstep(1.673,1.677,vRest.y))*(1.0-smoothstep(0.052,0.058,abs(vRest.x)));
    vec3 powder=uSkin*vec3(0.665,0.425,0.335);
    c0=mix(c0,powder*(0.72+0.75*clamp(lum,0.0,0.62)),max(skinMask*0.62,brow));
    float ax=abs(vRest.x),arch=1.6655+0.0050*sin(clamp((ax-0.014)/0.036,0.0,1.0)*2.35);
    float line=exp(-pow((vRest.y-arch)/mix(0.0017,0.0009,smoothstep(0.02,0.05,ax)),2.0))*smoothstep(0.013,0.018,ax)*(1.0-smoothstep(0.046,0.053,ax))*front;
    c0=mix(c0,uHair*0.55+vec3(0.02,0.012,0.01),line*0.70);
    float lash=exp(-pow((sqrt(eyeD)-0.92)/0.16,2.0))*front*smoothstep(1.6455,1.6500,vRest.y);
    c0=mix(c0,vec3(0.03,0.018,0.015),lash*0.80);
    float shadow=exp(-pow((sqrt(eyeD)-1.35)/0.30,2.0))*front*smoothstep(1.650,1.654,vRest.y);c0=mix(c0,c0*vec3(0.72,0.62,0.62),shadow*0.5);
    vec2 bl=(vec2(ax,vRest.y)-vec2(0.047,1.612))/vec2(0.017,0.013);c0=mix(c0,c0*vec3(1.05,0.74,0.72),exp(-dot(bl,bl))*0.55*front);
  }
  float nl=exp(-pow((abs(vRest.x)-0.034-(1.605-vRest.y)*0.28)/0.0030,2.0))*smoothstep(1.565,1.578,vRest.y)*(1.0-smoothstep(1.600,1.612,vRest.y));
  float fh=(exp(-pow((vRest.y-1.692)/0.0016,2.0))+exp(-pow((vRest.y-1.703)/0.0016,2.0)))*(1.0-smoothstep(0.03,0.05,abs(vRest.x)));
  float bag=exp(-pow((sqrt(eyeD)-1.75)/0.20,2.0))*step(vRest.y,1.6435);
  c0*=1.0-uAge*front*(0.26*nl+0.14*fh+0.20*bag);
  float lipShape=(1.0-smoothstep(0.7,1.1,length((vRest.xy-vec2(0.0,1.5722))/mix(vec2(0.0265,0.0098),vec2(0.0205,0.0102),uFemale))))*front;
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
  const f=look.sex==='f';m.normalScale.set(f?.22:.8,f?.22:.8);
  const u={uTalk:state.talk,uSmile:state.smile,uBlink:state.blink,uAge:{value:look.age??0},uFemale:{value:f?1:0},uLipMix:{value:look.lips?.72:0},uTieMix:{value:look.tie?1:0},
    uSkin:{value:new T.Vector3(...look.skin)},uHair:{value:rgb(look.hair)},uLips:{value:rgb(look.lips??'#a06058')},uCoat:{value:rgb(look.coat??'#111111')},uTrousers:{value:rgb(look.trousers??'#444444')},uTie:{value:rgb(look.tie??'#111111')}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader='attribute vec3 rest;varying vec3 vRest;uniform float uTalk,uSmile;\n'+s.vertexShader.replace('#include <begin_vertex>',FACE_VERTEX);
    s.fragmentShader='varying vec3 vRest;uniform float uTalk,uBlink,uAge,uFemale,uLipMix,uTieMix;uniform vec3 uSkin,uHair,uLips,uCoat,uTrousers,uTie;\n'+s.fragmentShader.replace('#include <map_fragment>',FACE_FRAGMENT);};
  m.customProgramCacheKey=()=>'ashbourne-face-1';return m;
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
// Parametric cloth, skinned with the same bones.
class Tailor{
  constructor(){this.p=[];this.uv=[];this.c=[];this.j=[];this.w=[];this.i=[];}
  tube(rings,seg,point,colour,weight,capped=false){
    const base=this.p.length/3;
    rings.forEach((r,a)=>{for(let k=0;k<=seg;k++){const u=k/seg,q=point(r,u*Math.PI*2,a);this.p.push(...q);this.uv.push(u*3,1-a/(rings.length-1));const c=colour(r,u*Math.PI*2,a);this.c.push(c.r,c.g,c.b);const ww=weight(q,r);for(let n=0;n<4;n++){this.j.push(ww[n]?.[0]??0);this.w.push(ww[n]?.[1]??0);}}});
    for(let a=0;a<rings.length-1;a++)for(let k=0;k<seg;k++){const v=base+a*(seg+1)+k;this.i.push(v,v+1,v+seg+1,v+1,v+seg+2,v+seg+1);}
  }
  mesh(material,skeleton){const g=build({attrs:[['position',new Float32Array(this.p),3],['uv',new Float32Array(this.uv),2],['color',new Float32Array(this.c),3],['skinIndex',new Uint16Array(this.j),4],['skinWeight',new Float32Array(this.w),4]],index:this.i});g.computeVertexNormals();const m=new T.SkinnedMesh(g,material);m.bind(skeleton,new T.Matrix4());m.frustumCulled=false;return m;}
}
const interp=(t,y)=>{if(y>=t[0][0])return t[0].slice(1);for(let i=1;i<t.length;i++)if(y>=t[i][0]){const a=t[i-1],b=t[i],k=(a[0]-y)/(a[0]-b[0]),e=k*k*(3-2*k);return a.slice(1).map((v,n)=>v+(b[n+1]-v)*e);}return t.at(-1).slice(1);};
// height, half width, half depth, forward offset
const CUT={
  evening:[[1.475,.054,.052,-.022],[1.445,.090,.066,-.022],[1.40,.142,.086,-.018],[1.33,.152,.108,-.002],[1.25,.146,.116,.006],[1.12,.112,.092,.0],[1.02,.140,.108,-.002],[.90,.172,.128,-.008],[.60,.180,.140,-.01],[.25,.215,.175,-.015],[.035,.255,.215,-.02]],
  flapper:[[1.405,.100,.066,-.014],[1.385,.130,.080,-.012],[1.33,.140,.100,.0],[1.25,.134,.106,.004],[1.10,.126,.096,.0],[.94,.156,.112,-.004],[.86,.166,.120,-.006],[.60,.178,.135,-.008],[.36,.198,.158,-.008],[.335,.200,.160,-.008]],
  service:[[1.515,.056,.054,-.018],[1.47,.066,.060,-.020],[1.445,.098,.070,-.022],[1.40,.148,.088,-.018],[1.33,.158,.110,-.002],[1.24,.150,.118,.004],[1.10,.122,.098,.0],[1.02,.150,.116,-.002],[.90,.186,.142,-.008],[.55,.220,.180,-.012],[.10,.262,.225,-.02],[.085,.262,.225,-.02]]
};
function dressBody(look,src,skeleton){
  const t=new Tailor(),cut=CUT[look.dress],cloth=rgb(look.cloth),trim=rgb(look.trim),skin=new T.Color(.60,.375,.292).multiply(new T.Color(...look.skin)),top=cut[0][0],bottom=cut.at(-1)[0];
  const rows=[];for(let i=0;i<=58;i++)rows.push(top+(bottom-top)*(i/58));
  const flapper=look.dress==='flapper',service=look.dress==='service';
  const bodyW=q=>{const y=q[1],s=smooth(.86,1.10,y);return [[SPINE,s],[ROOT,1-s]];};
  t.tube(rows,56,(y,a)=>{const [w,d,o]=interp(cut,y),low=smooth(1.02,.35,y),n=flapper?18:service?13:11,pleat=flapper?(y<.86?1:0):1,fold=1+low*pleat*(flapper?.030:.040)*Math.cos(a*n+Math.sin(a*3)*.8),bust=.020*bump(y,1.29,.050)*Math.max(0,Math.sin(a))*(bump(Math.cos(a),.42,.35)+bump(Math.cos(a),-.42,.35));
    return [Math.cos(a)*w*fold,y,Math.sin(a)*(d*fold+bust)+o];},
  ()=>new T.Color(1,1,1),bodyW);
  const bodyMesh=t.mesh(new T.MeshStandardMaterial({map:dressMap(look,top,bottom),roughness:flapper?.45:look.dress==='evening'?.50:.85,side:T.DoubleSide,skinning:true,envMapIntensity:.4}),skeleton);
  for(const k of ['p','uv','c','j','w','i'])t[k]=[];
  // Sleeves and bare arms follow the source arm bones.
  for(const [side,U,F,H] of [[-1,LU,LF,LH],[1,RU,RF,RH]]){
    const path=[[.100,1.400,-.016],[.158,1.378,-.015],[.225,1.300,-.004],[.285,1.176,.015],[.325,1.075,.022],[.352,.995,.030],[.368,.955,.034]],rings=[];
    for(let i=0;i<=26;i++)rings.push(i/26*(path.length-1));
    const at=k=>{const i=Math.min(path.length-2,Math.floor(k)),f=k-i;return path[i].map((v,n)=>v+(path[i+1][n]-v)*f);};
    const covered=k=>service||(look.dress==='evening'?k<4.2:k<1.15);
    const radius=k=>{const bare=.044-.0030*k-.0022*Math.max(0,k-3);return covered(k)?(look.dress==='evening'&&k>2.6?bare+.012+(k-2.6)*.020:bare+.013):bare*.90;};
    t.tube(rings,14,(k,a)=>{const c=at(k),n=at(Math.min(path.length-1.001,k+.05)),dx=n[0]-c[0],dy=n[1]-c[1],l=Math.hypot(dx,dy)||1,r=radius(k)*Math.min(1,.78+k*.35);return [side*(c[0]+Math.cos(a)*r*(-dy/l)),c[1]+Math.cos(a)*r*(dx/l)*1,c[2]+Math.sin(a)*r*side];},
      k=>covered(k)?(service&&k>5.55||look.dress==='evening'&&k>3.95?trim:cloth):skin,
      (q,k)=>{const fore=smooth(2.65,3.35,k),hand=smooth(5.4,6,k),sh=1-smooth(.1,1.1,k);return [[SPINE,sh],[U,(1-sh)*(1-fore)],[F,fore*(1-hand)],[H,hand]];});
  }
  // Neck and décolletage.
  const neck=[[1.575,.044,.047,-.022],[1.53,.0415,.045,-.024],[1.48,.045,.047,-.026],[1.450,.066,.057,-.024],[1.425,.104,.068,-.020],[1.38,.131,.081,-.013]],nr=[];for(let i=0;i<=16;i++)nr.push(1.575-i/16*(flapper?.185:.125));
  t.tube(nr,28,(y,a)=>{const [w,d,o]=interp(neck,y);return [Math.cos(a)*w,y,Math.sin(a)*d+o];},()=>skin,q=>{const h=smooth(1.49,1.555,q[1]);return [[HEAD,h],[SPINE,1-h]];});
  if(flapper)for(const sx of [-.068,.068]){ // stockings and shoes
    const r=[];for(let i=0;i<=14;i++)r.push(.62-i/14*.57);t.tube(r,12,(y,a)=>{const calf=.044+.012*bump(y,.36,.10)-.012*bump(y,.12,.07);return [sx+Math.cos(a)*calf,y,-.01+Math.sin(a)*calf];},()=>new T.Color(.30,.19,.14),q=>{const s=1-smooth(.43,.57,q[1]);return [[sx>0?RT:LT,1-s],[sx>0?RS:LS,s]];});
    t.tube([0,1,2,3,4,5],14,(k,a)=>{const f=[-.055,-.02,.04,.09,.125,.140][k],w=[.012,.030,.034,.036,.026,.004][k],h=[.060,.066,.055,.040,.030,.018][k];return [sx+Math.cos(a)*w,.022+Math.max(-.018,Math.sin(a)*h*.55),f];},()=>rgb('#1b1512'),()=>[[sx>0?RS:LS,1]]);}
  const m=new T.MeshStandardMaterial({map:src.cloth,vertexColors:true,roughness:flapper?.52:look.dress==='evening'?.58:.88,metalness:0,side:T.DoubleSide,skinning:true,envMapIntensity:.35});
  const g=new T.Group();g.add(bodyMesh,t.mesh(m,skeleton));return g;
}
function dressMap(look,top,bottom){
  const c=document.createElement('canvas');c.width=1536;c.height=1024;const g=c.getContext('2d'),W=c.width,H=c.height,Y=y=>(top-y)/(top-bottom)*H;
  g.fillStyle=look.cloth;g.fillRect(0,0,W,H);
  for(let x=0;x<W;x+=2){g.fillStyle=`rgba(255,255,255,${.018+.022*((x*37)%11)/11})`;g.fillRect(x,0,1,H);}
  for(let y=0;y<H;y+=3){g.fillStyle='rgba(0,0,0,.05)';g.fillRect(0,y,W,1);}
  const gold=look.trim,mid=W/4; // the wearer's front is a quarter turn round
  const beads=(pts,r)=>{for(const [x,y] of pts){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(x+1,y+1.5,r,0,7);g.fill();g.fillStyle=gold;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x-r*.3,y-r*.35,r*.35,0,7);g.fill();}};
  if(look.dress==='flapper'){
    for(const cx of [mid,mid+W/2])for(let fan=0;fan<5;fan++)for(let side=-1;side<=1;side++){const x=cx+side*W*.075+(fan%2?W*.0375:0),y=Y(1.30-fan*.075);for(let k=0;k<4;k++){const R=14+k*13,p=[];for(let q=0;q<=6+k*3;q++){const an=Math.PI*(1.12+.76*q/(6+k*3));p.push([x+Math.cos(an)*R*1.25,y+Math.sin(an)*R]);}beads(p,2.5);}}
    for(const y of [1.395,.955,.865]){const p=[];for(let x=0;x<W;x+=9)p.push([x,Y(y)]);beads(p,3);}
    g.fillStyle=gold;g.globalAlpha=.85;g.fillRect(0,Y(.945),W,Y(.875)-Y(.945));g.globalAlpha=1;g.fillStyle=look.cloth;for(let x=0;x<W;x+=48){g.beginPath();g.moveTo(x,Y(.910));g.lineTo(x+24,Y(.938));g.lineTo(x+48,Y(.910));g.lineTo(x+24,Y(.882));g.fill();}
    const p=[];for(let x=0;x<W;x+=16)for(let k=0;k<3;k++)p.push([x+(k%2)*8,Y(.36+k*.018)]);beads(p,3);
  }else if(look.dress==='evening'){
    g.save();g.beginPath();g.moveTo(mid-W*.075,0);g.lineTo(mid+W*.075,0);g.lineTo(mid,Y(1.11));g.fill();g.clip();g.fillStyle='#cdbb98';g.fillRect(0,0,W,H);g.strokeStyle='#8f7b55';g.lineWidth=1.3;for(let y=0;y<Y(1.1);y+=15)for(let x=mid-W*.09;x<mid+W*.09;x+=20){g.beginPath();g.arc(x+(y/15%2)*10,y,8,0,Math.PI);g.stroke();g.beginPath();g.arc(x+(y/15%2)*10,y+3,3,0,7);g.stroke();}g.restore();
    for(const q of [-1,1]){const p=[];for(let k=0;k<=34;k++)p.push([mid+q*W*.077*(1-k/34),k/34*Y(1.11)]);beads(p,3.2);}
    g.strokeStyle=gold;g.lineWidth=3;for(let x=0;x<W;x+=64){const y=Y(.10);g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+10,y-70,x+54,y-70,x+32,y-26);g.stroke();g.beginPath();g.moveTo(x+32,y-26);g.bezierCurveTo(x+18,y-50,x+46,y-90,x+32,y-112);g.stroke();}
    g.fillStyle=gold;g.fillRect(0,Y(.075),W,5);g.fillRect(0,Y(.055),W,10);g.fillRect(0,0,W,Y(1.462));
  }else{
    g.fillStyle='#ebe6da';g.fillRect(0,0,W,Y(1.474));g.strokeStyle='#bdb5a4';g.lineWidth=2;g.beginPath();g.moveTo(0,Y(1.478));g.lineTo(W,Y(1.478));g.stroke();
    g.strokeStyle='rgba(255,255,255,.10)';g.lineWidth=2;for(const q of [-3,-2,-1,1,2,3]){g.beginPath();g.moveTo(mid+q*22,Y(1.46));g.lineTo(mid+q*10,Y(1.06));g.stroke();}
    const p=[];for(let y=1.44;y>1.06;y-=.045)p.push([mid,Y(y)]);const save=gold;for(const [x,y] of p){g.fillStyle='#0a0a0b';g.beginPath();g.arc(x,y,6.5,0,7);g.fill();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(x-2,y-2,1.7,0,7);g.fill();}
    g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,Y(1.07),W,Y(1.04)-Y(1.07));
  }
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=T.RepeatWrapping;t.repeat.set(1/3,1);t.anisotropy=8;return t;
}
function hairPieces(look,src,head){
  const m=new T.MeshStandardMaterial({map:src.strand,color:rgb(look.hair).multiplyScalar(1.45),roughness:.52,metalness:0,side:T.DoubleSide,envMapIntensity:.5});
  const add=(g,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,mat=m)=>{const o=new T.Mesh(g,mat);o.position.set(x,y-1.52,z+.035);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);head.add(o);return o;};
  // A fitted cap: radius per direction, opened around the face.
  function cap(openAt,bottom,grow,wave){
    const pos=[],uv=[],idx=[],N=64,M=30;
    for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
      const u=i/N,v=j/M,a=(u-.5)*2*(Math.PI-openAt(v))+Math.PI,th=v*bottom; // a=PI is the back
      const sx=Math.sin(th)*Math.sin(a),sz=-Math.sin(th)*Math.cos(a)*-1,cy=Math.cos(th),r=grow(v,a)+wave(v,a);
      const back=sz<0?1.10:1;pos.push(sx*.088*r,cy*.112*r+1.658,sz*.092*r*back-.020);uv.push(u*4,v);
      if(i<N&&j<M){const q=j*(N+1)+i;idx.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  const ball=new T.SphereGeometry(1,20,14);
  const swirl=(x,y,z,rx,ry,rz,R,tube,arc=5.6)=>add(new T.TorusGeometry(R,tube,8,26,arc),x,y,z,1,1,1.25,rx,ry,rz);
  if(look.style==='bob'){ // a sleek waved bob, low on the brow and forward on the cheeks
    add(cap(v=>.10+.58*smooth(.36,.60,v),2.20,(v,a)=>1.085+.10*bump(v,.78,.18)-.035*smooth(.86,1,v),(v,a)=>.018*Math.sin(v*24+Math.cos(a)*1.4)*smooth(.22,.45,v)),0,.004,.004);
    for(const q of [-1,1]){const g=new T.SphereGeometry(1,18,14);add(g,q*.0655,1.625,.036,.016,.054,.034,.10,q*.3,q*.05);add(g,q*.0600,1.588,.056,.012,.026,.022,-.25,q*.4,q*.42);add(g,q*.050,1.706,.066,.040,.017,.024,.35,q*.35,q*-.48);}
    const band=new T.MeshStandardMaterial({color:rgb(look.trim),roughness:.3,metalness:.55});add(new T.TorusGeometry(.0985,.0052,8,56),0,1.704,-.010,.99,1.12,1.7,Math.PI/2-.15,0,0,band);
    add(ball,-.090,1.700,.040,.014,.014,.007,0,-.9,0,band);
  }else if(look.style==='pompadour'){ // full Edwardian roll, softened at the temples
    add(cap(v=>.10+.86*smooth(.30,.52,v),1.98,(v)=>1.15+.15*bump(v,.34,.20),(v,a)=>.016*Math.sin(a*13+v*8)),0,.004,.002);
    for(const q of [-1,1]){add(ball,q*.064,1.672,.046,.021,.042,.034,.15,q*.4,q*.14);add(ball,q*.040,1.728,.062,.047,.024,.030,.45,q*.28,q*-.30);}
    add(ball,0,1.806,-.040,.058,.036,.056);swirl(0,1.812,-.040,Math.PI/2,0,0,.036,.014);add(ball,0,1.60,-.105,.056,.046,.034);
  }else{ // severe centre parting, low knot
    add(cap(v=>.06+.92*smooth(.34,.52,v),2.02,(v,a)=>1.095+.045*bump(v,.52,.16),(v,a)=>.005*Math.sin(a*18)),0,.002,.002);
    for(const q of [-1,1]){add(ball,q*.041,1.712,.060,.044,.021,.028,.42,q*.35,q*-.62);add(ball,q*.068,1.655,.032,.015,.044,.036,.1,q*.3,q*.08);}
    add(ball,0,1.622,-.130,.050,.050,.038);swirl(0,1.622,-.150,0,0,0,.028,.012);
  }
}
function facialHair(look,src,head){
  const m=new T.MeshStandardMaterial({map:src.strand,color:rgb(look.moustache).multiplyScalar(1.35),roughness:.75});
  for(const s of [-1,1]){const g=new T.SphereGeometry(1,14,10),o=new T.Mesh(g,m);o.scale.set(look.age?.0215:.0180,look.age?.0072:.0045,.0075);o.position.set(s*(look.age?.0165:.014),1.5845-1.52,.0935+.035);o.rotation.z=-s*(look.age?.34:.20);o.rotation.y=s*.42;head.add(o);}
}
let seedCount=0;
export function createActor(id){
  const look=LOOKS[id],src=source,d=src.mesh,p=new Float32Array(d.p),rest=d.p,f=look.sex==='f';reshape(p,look);
  const state={talk:{value:0},smile:{value:0},blink:{value:0}},actor=new T.Group();actor.name=id;
  const bones=BONES.map(b=>{const o=new T.Bone();o.name=b.name;o.position.fromArray(b.at);if(b.parent>=0)o.position.sub(new T.Vector3().fromArray(BONES[b.parent].at));return o;});
  BONES.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});
  const inner=new T.Group();actor.add(inner);inner.add(bones[0]);inner.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);
  const [J,W]=legWeights(d.p,d.j,d.w),shaped={...d,p};
  const texel=v=>{const x=Math.min(511,Math.floor(d.u[v*2]*512)),y=Math.min(511,Math.floor(d.u[v*2+1]*512)),o=(y*512+x)*4;return [src.pixels[o],src.pixels[o+1],src.pixels[o+2]];};
  const isSkin=v=>{const [r,g,b]=texel(v);return r-b>18;};
  const keep=f?t=>t.every(v=>rest[v*3+1]>1.575||(rest[v*3+1]>1.512&&isSkin(v)))||t.every(v=>Math.abs(rest[v*3])>.30&&rest[v*3+1]<.985&&rest[v*3+1]>.70&&isSkin(v)):()=>true;
  const body=new T.SkinnedMesh(subset(shaped,rest,J,W,keep),headMaterial(src,look,state));body.bind(skeleton,new T.Matrix4());body.frustumCulled=false;inner.add(body);
  if(f){inner.add(dressBody(look,src,skeleton));hairPieces(look,src,bones[HEAD]);
    if(look.pearls){const pm=new T.MeshStandardMaterial({color:'#efe6d6',roughness:.25,envMapIntensity:.8}),n=look.dress==='flapper'?54:34,g=new T.SphereGeometry(look.dress==='flapper'?.0048:.0055,8,6),o=new T.InstancedMesh(g,pm,n),q=new T.Matrix4();for(let i=0;i<n;i++){const a=i/n*Math.PI*2,front=Math.max(0,Math.sin(a)),long=look.dress==='flapper';q.makeTranslation(Math.cos(a)*(long?.082:.060),(long?1.437-.24*front**1.6:1.487-.012*front),Math.sin(a)*(long?.070:.058)-.020+(long?.094*bump(front,.9,.55):0));o.setMatrixAt(i,q);}o.position.y=-.99;o.position.z=.015;o.frustumCulled=false;bones[SPINE].add(o);}
    if(look.keys){const km=new T.MeshStandardMaterial({color:'#8b7a4e',roughness:.35,metalness:.8});for(let i=0;i<4;i++){const o=new T.Mesh(new T.BoxGeometry(.006,.075,.004),km);o.position.set(.11+i*.012,-.03,.115-i*.008);o.rotation.z=(i-1.5)*.10;bones[SPINE].add(o);}}
  }
  if(look.dress==='flapper'){const o=new T.Mesh(new T.CylinderGeometry(.0445,.0465,.020,26,1,true),new T.MeshStandardMaterial({color:'#101012',roughness:.8,side:T.DoubleSide}));o.position.set(0,1.500-.99,-.024+.015);o.scale.z=1.08;bones[SPINE].add(o);}
  if(look.moustache)facialHair(look,src,bones[HEAD]);
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,31);gr.addColorStop(0,'rgba(15,9,6,.62)');gr.addColorStop(1,'rgba(15,9,6,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  const shadow=new T.Mesh(new T.PlaneGeometry(f?.95:.80,f?.90:.72),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.016;actor.add(shadow);
  inner.scale.setScalar(look.height/1.77);if(f){bones[HEAD].scale.setScalar(.955);bones[HEAD].position.y-=.030;bones[LH].scale.setScalar(.84);bones[RH].scale.setScalar(.84);}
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
    const relaxed=[-.31,-.10,-.07],clasp=f?[-.30,-.98,-1.04]:relaxed;const arms=m.pose==='sit'?[-.20,-1.15,-.42]:m.pose==='carry'?[-.26,-1.38,-.22]:m.pose==='relaxed'?relaxed:clasp;
    for(const [s,U,F] of [[-1,LU,LF],[1,RU,RF]]){const g=gesture*(s>0?1:.35),wave=.5+.5*Math.sin(t*1.9+seed+s);
      to(U,'z',s*arms[0]*-1*-1,snap*.6);to(U,'x',(m.pose==='sit'?-.38:0)+walking*(f?0:.32)*sw*s*-1-g*.10*wave,snap*.6);
      to(F,'x',arms[1]-walking*(f?0:.12)-g*.16*wave,snap*.6);to(F,'z',s*arms[2]*(1-g*.22*wave),snap*.6);}
  };
  m.height=look.height;return m;
}
