// The women, and the heads of the men, both the household and the visitors in story/people.js: real anatomy (CC0
// MakeHuman base) shaped to the owner's commissioned portraits by tools/build_women.py. This file turns the packed data into skinned meshes.
import {bytesFrom} from './models.js';
import {lightFigure} from './figure-light.js';
const T=globalThis.THREE,cache=new Map(),bytes=s=>new Uint8Array(bytesFrom(s));
export const HOUSE=['margaret','vivienne','hale','james','lord','thomas']; // loaded with the game; anyone else when a scene first needs them
const FILE={thomas:'thomas-head'}; // thomas.js is the scan whose body the men share
const SHEETS={house:'fabrics',visitors:'cloth-visitors',more:'cloth-more',day:'cloth-day'},sheets=new Map(),cloths={};
const prepareCloth=k=>{if(!sheets.has(k))sheets.set(k,import(`../assets/characters/${SHEETS[k]}.js`).then(async({FABRICS})=>{const o=await textures(FABRICS);for(const t of Object.values(o))t.wrapS=t.wrapT=T.RepeatWrapping;Object.assign(cloths,o);}).catch(e=>{sheets.delete(k);throw e;}));return sheets.get(k);};
const people=new Map(),person=id=>{if(!people.has(id))people.set(id,import(`../assets/characters/${FILE[id]??id}.js`).then(async({DATA})=>{cache.set(id,{data:DATA,maps:await textures(DATA.maps)});}).catch(e=>{people.delete(id);throw e;}));return people.get(id);};
const MORE=['honoria','clementine','garrick','finch','daisy','rudd'],sheetOf=id=>HOUSE.includes(id)?'house':MORE.includes(id)?'more':'visitors';
export const ready=id=>cache.has(id)&&WEAVE[id][0] in cloths;
export const preparePeople=(ids=HOUSE)=>Promise.all([...new Set(['house','day',...ids.map(sheetOf)])].map(prepareCloth).concat(ids.map(person)));
const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
async function textures(m){const o={};for(const k of Object.keys(m)){const t=new T.Texture(await load(m[k]));t.encoding=k==='relief'?T.LinearEncoding:T.sRGBEncoding;t.anisotropy=8;t.wrapS=T.RepeatWrapping;t.needsUpdate=true;o[k]=t;}return o;}
const canvas=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=srgb?T.sRGBEncoding:T.LinearEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;};
let strandMap=null;
const rnd=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;
function strands(){ // red: strand tone, green: relief, blue: where a strand ends at the hairline
  return strandMap??=canvas(512,512,(g,w,h)=>{const r=rnd(77);g.fillStyle='rgb(120,110,128)';g.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){const x=r()*w,v=r(),b=r(),W=.5+r()*(i<300?7:1.9),y=r()*h,L=h*(.35+r()*.9);g.strokeStyle=`rgba(${40+v*200|0},${30+v*215|0},${b*255|0},${i<300?.30:.62})`;g.lineWidth=W;for(const dy of [0,-h])for(const dx of [0,-w,w]){if(dx&&Math.abs(x+dx-w/2)>w*.52+8)continue;g.beginPath();g.moveTo(x+dx,y+dy);g.bezierCurveTo(x+dx+(v-.5)*5,y+dy+L*.3,x+dx-(v-.5)*5,y+dy+L*.7,x+dx,y+dy+L);g.stroke();}}},false);
}
function unpack(P){
  const g=new T.BufferGeometry(),n=P.n,q=(s,r,d)=>{const b=bytes(s),a=new Uint16Array(b.buffer,b.byteOffset,n*d),o=new Float32Array(n*d);for(let i=0;i<o.length;i++)o[i]=r[i%d]+a[i]/65535*r[d+i%d];return o;},i8=s=>{const b=bytes(s);return new Int8Array(b.buffer,b.byteOffset,b.length);};
  g.setAttribute('position',new T.BufferAttribute(q(P.pos,P.qp,3),3));const nr=i8(P.nrm),N=new Float32Array(n*3);for(let i=0;i<N.length;i++)N[i]=nr[i]/127;g.setAttribute('normal',new T.BufferAttribute(N,3));
  if(P.uv)g.setAttribute('uv',new T.BufferAttribute(q(P.uv,P.qu,2),2));
  if(P.col){const c=bytes(P.col),o=new Float32Array(n*3);for(let i=0;i<o.length;i++)o[i]=c[i]/255;g.setAttribute('color',new T.BufferAttribute(o,3));}
  if(P.edge)g.setAttribute('edge',new T.BufferAttribute(new Uint8Array(bytes(P.edge)),1,true));
  g.setAttribute('skinIndex',new T.BufferAttribute(Uint16Array.from(bytes(P.ji)),4));g.setAttribute('skinWeight',new T.BufferAttribute(Float32Array.from(bytes(P.jw),x=>x/255),4));
  for(const [k,[mx,s,at]] of Object.entries(P.morph??{})){const a=i8(s),b=bytes(at),on=new Uint16Array(b.buffer,b.byteOffset,b.length/2),o=new Float32Array(n*3);for(let i=0;i<a.length;i++)o[on[i/3|0]*3+i%3]=a[i]/127*mx;g.setAttribute('m_'+k,new T.BufferAttribute(o,3));}
  const b=bytes(P.idx);g.setIndex(new T.BufferAttribute(new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),1));if(P.fine)g.userData.fine=P.fine;return g;
}
// Expression shapes are added before skinning; vertex colours were painted in sRGB.
export const SHAPES=['talk','smile','blink','brow','round','wide','press','lift','frown']; // jaw and mood, then lips and brows for speech
function express(m,geometry,state,extra,kind=''){
  const keys=SHAPES.filter(k=>geometry.getAttribute('m_'+k));
  m.onBeforeCompile=s=>{for(const k of keys)s.uniforms['u_'+k]=state[k];lightFigure(s,state.light,kind);
    s.vertexShader=keys.map(k=>`attribute vec3 m_${k};uniform float u_${k};`).join('\n')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+keys.map(k=>`transformed+=m_${k}*u_${k};`).join('\n'));
    if(m.vertexColors)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=pow(max(vColor,vec3(0.0)),vec3(2.2));');
    extra?.(s);};
  m.customProgramCacheKey=()=>'woman-4-'+keys.join('')+kind+(extra?.key??'');return m;
}
// Bare arms, necks and shoulders have no picture of their own: a small tile laid from three sides gives them pores,
// a slight mottle and freckles, so they belong to the painted face above.
let poreMap=null;
const pores=()=>poreMap??=canvas(256,256,(g,w,h)=>{const r=rnd(41);g.fillStyle='rgb(128,128,0)';g.fillRect(0,0,w,h);
  const dot=(x,y,q,c)=>{for(const dx of [-w,0,w])for(const dy of [-h,0,h]){const G=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,q);G.addColorStop(0,c);G.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));g.fillStyle=G;g.fillRect(x+dx-q,y+dy-q,q*2,q*2);}};
  for(let i=0;i<90;i++){const v=r()<.5?70:186;dot(r()*w,r()*h,14+r()*34,`rgba(${v},128,0,.30)`);}for(let i=0;i<2600;i++)dot(r()*w,r()*h,1+r()*1.6,`rgba(128,${r()<.7?60:190},0,.55)`);
  g.globalCompositeOperation='lighter';for(let i=0;i<16;i++)dot(r()*w,r()*h,1.2+r()*2,'rgba(0,0,230,.8)');g.globalCompositeOperation='source-over';},false);
const skinOf=(hair,down)=>{const f=s=>{
  if(hair){s.uniforms.uComb={value:down?1:0};s.vertexShader='uniform float uComb;varying vec3 vFlow;\n'+s.vertexShader.replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvec3 comb=uComb>.5?vec3(0.0,-1.0,-.35):vec3(0.0,mix(-.35,.35,smoothstep(1.64,1.70,position.y)),-1.0);vFlow=normalMatrix*(skinMatrix*vec4(comb,0.0)).xyz;');}
  else{s.uniforms.uPores={value:pores()};s.vertexShader='varying vec3 vRest,vRestN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vRestN=normal;');}
  s.fragmentShader=(hair?'varying vec3 vFlow;\n':'uniform sampler2D uPores;varying vec3 vRest,vRestN;\n')+s.fragmentShader.replace('#include <roughnessmap_fragment>',hair?
    '#include <roughnessmap_fragment>\nfloat hairy=texture2D(roughnessMap,vUv).b;roughnessFactor=mix(roughnessFactor*.80,.72,hairy);':
    `#include <roughnessmap_fragment>
     float hairy=0.0;{vec3 w=pow(abs(normalize(vRestN)),vec3(4.0));w/=w.x+w.y+w.z;vec3 q=vRest*7.0,t=texture2D(uPores,q.zy).rgb*w.x+texture2D(uPores,q.xz).rgb*w.y+texture2D(uPores,q.xy).rgb*w.z;
     diffuseColor.rgb*=1.0+(t.r-.5)*vec3(.10,.24,.26)+(t.g-.5)*.10;diffuseColor.rgb*=1.0-t.b*vec3(.10,.22,.30);roughnessFactor*=1.0+(t.g-.5)*.5;roughnessFactor=mix(.95,roughnessFactor,smoothstep(.012,.07,diffuseColor.r));}`).replace('gl_FragColor = vec4( outgoingLight',SKIN+'gl_FragColor = vec4( outgoingLight');};
  f.key=hair?'skin-hair':'skin';return f;};
const SKIN=`
  {float edge=pow(1.0-saturate(dot(normalize(vViewPosition),normal)),3.0)*.8*(1.0-hairy);outgoingLight*=mix(vec3(1.0),vec3(1.12,.97,.92),edge);} // light through the soft edge of the skin
`;
// An eye sits in a socket: the lids shade its upper part and corners, the white turns away into shadow, and the iris,
// a shallow bowl behind the clear front, is lit on the side away from the light. `uLids` is the opening, about the eye's middle.
const eyeOf=data=>{const [x,y,z,...o]=data.lids,f=s=>{Object.assign(s.uniforms,{uEyeAt:{value:new T.Vector3(x,y,z)},uLids:{value:new T.Vector4(...o.slice(0,4))},uRise:{value:new T.Vector2(o[4],o[5])},uGaze:f.gaze});
  s.vertexShader='uniform vec3 uEyeAt;uniform vec2 uGaze;varying vec3 vEye,vGlobe;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {float sd=position.x>0.0?1.0:-1.0;vec3 e=position-uEyeAt*vec3(sd,1.0,1.0);vGlobe=e;float cp=cos(uGaze.y),sp=sin(uGaze.y),cy=cos(uGaze.x),sy=sin(uGaze.x);e=vec3(e.x,cp*e.y-sp*e.z,sp*e.y+cp*e.z);e=vec3(cy*e.x+sy*e.z,e.y,cy*e.z-sy*e.x);vEye=e*vec3(sd,1.0,1.0);}`);
  s.fragmentShader='uniform vec4 uLids;uniform vec2 uRise;uniform float u_blink;varying vec3 vEye,vGlobe;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    {float u=(vEye.x-uLids.x)/(uLids.y-uLids.x),line=mix(uLids.z,uLids.w,u),arch=4.0*max(0.0,u*(1.0-u)),up=line+uRise.x*arch,lo=line-uRise.y*arch;up=mix(up,lo,u_blink);
     float lid=smoothstep(-.0010,.0040,up-vEye.y),low=smoothstep(-.0012,.0015,vEye.y-lo),ends=smoothstep(-.02,.20,u)*smoothstep(1.02,.84,u),shade=mix(.52,1.0,lid)*mix(.75,1.0,low)*mix(.62,1.0,ends);
     vec3 warm=mix(vec3(1.0,.80,.74),vec3(1.0),min(1.0,shade*1.25));reflectedLight.directDiffuse*=shade*warm;reflectedLight.indirectDiffuse*=shade*warm;reflectedLight.indirectSpecular*=shade*shade;reflectedLight.directSpecular*=lid;
     float r=length(vGlobe.xy);if(vGlobe.z>0.0&&r<.0062){vec3 L=normalize((viewMatrix*vec4(uDom,0.0)).xyz);vec2 at=vGlobe.xy/.0062;float bowl=dot(at,L.xy);reflectedLight.directDiffuse*=1.0-.55*bowl;reflectedLight.indirectDiffuse*=1.06-.30*at.y;}
     float glint=pow(saturate(dot(reflect(-geometry.viewDir,geometry.normal),vec3(-.33,.46,.825))),800.0);reflectedLight.directSpecular+=glint*lid*(uCube[2]+uCube[4]+uCube[5]+uCube[0]+uCube[1])*.65;} // the window or lamp that every living eye catches
    `);};
  f.key='eye';return f;};
// Swatch and repeats per metre, in the evening and, for those who change, by day. Servants keep to one livery.
const WEAVE={thomas:['crepe',7],james:['herringbone',9],lord:['barathea',9],margaret:['velvet',4],vivienne:['fans',5.2],hale:['crepe',7],
  dunmore:['crepe',7],lovell:['peacock',5],varenin:['scarlet',6],marlowe:['beads',5.5],carr:['paisley',4.2],pike:['sprig',4.5],
  honoria:['damask',3.4],clementine:['aqua',4.5],garrick:['camel',5],finch:['stripe',5.5],daisy:['ticking',4.5],rudd:['livery',6]};
const DAY={james:['tweed',5],lord:['flannel',4.5],margaret:['lilac',3.6],vivienne:['jade',4.6]};
export const changes=id=>id in DAY;
export const swatch=(k,n)=>({map:cloths[k],scale:n});
export const weave=(id,day=false)=>{const [k,n]=day&&DAY[id]||WEAVE[id];return {map:cloths[k],scale:n};};
// Cloth without its own map (sleeves, coats) takes the weave from three sides, in the figure's rest pose.
export const WEAVE_GLSL=`uniform sampler2D uWeave;uniform float uWeaveScale;
  vec3 weave(sampler2D cloth,float repeats,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.0));w/=w.x+w.y+w.z;p*=repeats;return pow(texture2D(cloth,p.zy).rgb*w.x+texture2D(cloth,p.xz).rgb*w.y+texture2D(cloth,p.xy).rgb*w.z,vec3(2.2));}\n`;
function dressMap(id,look,d,day){
  const swatch=k=>cloths[k].image,main=(day&&DAY[id]||WEAVE[id])[0];return canvas(2048,2048,(g,W,H)=>{const Y=y=>(d.top-y)/(d.top-d.bottom)*H,mid=W/4,gold=look.trim;
    const lay=(k,w,h,y0=0,y1=H,x0=0)=>{const im=swatch(k);for(let y=y0;y<y1;y+=h)for(let x=x0;x<W;x+=w)g.drawImage(im,x,y,w+.6,h+.6);};
    const even=(k,n)=>{const im=swatch(k),w=W/n,round=1.15;lay(k,w,w*im.height/im.width*(W/H)*round*H/W);}; // whole repeats round the figure, in proportion
    const beads=(pts,q)=>{for(const [x,y] of pts){g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(x+1,y+2,q,0,7);g.fill();g.fillStyle=gold;g.beginPath();g.arc(x,y,q,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x-q*.3,y-q*.35,q*.35,0,7);g.fill();}};
    const line=(a,b,n)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
    if(id==='vivienne'&&!day)lay('fans',W/8,H/9);
    else if(look.cut==='vivienne')even(main,look.round??8);
    else if(id==='margaret'&&day||id==='honoria')even(main,look.round??6);
    else if(look.cut==='margaret'){ // plum velvet, an embroidered panel to the waist and a deep embroidered border
      lay('velvet',W/5,H/6);g.save();g.beginPath();g.moveTo(mid-W*.085,0);g.lineTo(mid+W*.085,0);g.lineTo(mid+W*.026,Y(d.seam));g.lineTo(mid-W*.026,Y(d.seam));g.fill();g.clip();lay('embroidery',W*.25,H*.19,0,Y(d.seam),mid-W*.29);g.restore();
      for(const s of [-1,1])for(const o of [0,12])beads(line([mid+s*(W*.085+o),0],[mid+s*(W*.026+o),Y(d.seam)],110),o?2:3.4);
      const y=Y(.40);g.save();g.beginPath();g.rect(0,y,W,H-y);g.clip();lay('embroidery',W/7,H*.155,y);g.restore();beads(line([0,y],[W,y],230),3.2);
    }else{ // a plain working dress: pin tucks and buttons
      if(id==='hale')lay('crepe',W/8,H/9);else even(main,look.round??8);for(const s of [-1,1])for(let k=0;k<5;k++){const x=mid+s*(34+k*20);g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x,0,1.6,Y(d.seam));g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x+1.6,0,2.4,Y(d.seam));}
      for(let y=Y(1.44);y<Y(d.seam+.03);y+=54){g.save();g.translate(mid,y);g.scale(1,1.45);g.fillStyle='rgba(0,0,0,.7)';g.beginPath();g.arc(1,2,8,0,7);g.fill();g.fillStyle=look.button;g.beginPath();g.arc(0,0,7.2,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(-2,-2.4,1.8,0,7);g.fill();g.restore();}
      if(look.apron){ // white linen: a bib to the breast, and a skirt that goes most of the way round
        const cloth=(x,y,w,h)=>{g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x-5,y,w+10,h+8);g.fillStyle='#ece8de';g.fillRect(x,y,w,h);if(look.apron==='eyelet'){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const im=swatch('eyelet');for(let v=y;v<y+h;v+=170)for(let u=x;u<x+w;u+=150)g.drawImage(im,u,v,150.6,170.6);g.restore();}g.fillStyle='rgba(120,110,95,.10)';for(let k=0;k<h;k+=5)g.fillRect(x,y+k,w,1.4);for(let k=0;k<w;k+=5)g.fillRect(x+k,y,1.2,h);g.strokeStyle='rgba(120,110,95,.45)';g.lineWidth=2;g.strokeRect(x+12,y+12,w-24,h-24);};
        cloth(mid-W*.085,Y(1.33),W*.17,Y(d.seam)-Y(1.33));cloth(mid-W*.17,Y(d.seam),W*.34,Y(d.hem+.09)-Y(d.seam));}
    }
  });
}
export const STYLE={
  margaret:{cut:'margaret',trim:'#b79b67'},vivienne:{cut:'vivienne',trim:'#d7bf84'},hale:{cut:'hale',trim:'#ece7dc',hair:'#33271f',tip:'#6e5d50',sheen:.58,button:'#2c2c33'},
  marlowe:{cut:'vivienne',trim:'#e8c48a',round:9},carr:{cut:'hale',trim:'#efe6d6',hair:'#32140b',tip:'#8c4a2c',sheen:.5,button:'#c9a35c',round:7},pike:{cut:'hale',trim:'#f1ede2',hair:'#4b3020',tip:'#a8784f',sheen:.66,button:'#f1ede2',round:9,apron:true},
  honoria:{cut:'margaret',trim:'#d9d6cf',round:7},clementine:{cut:'vivienne',trim:'#e6e2d6',round:8},daisy:{cut:'hale',trim:'#f3f0e8',hair:'#2f1d10',tip:'#8a6038',sheen:.5,button:'#f3f0e8',round:8,apron:'eyelet'}
};
const putter=(id,data,skeleton,group)=>(name,make)=>{const g=unpack(data.parts[name]),m=new T.SkinnedMesh(g,make(g));m.name=id+'-'+name;m.bind(skeleton,new T.Matrix4());m.frustumCulled=false;group.add(m);return m;};
function headParts(id,put,state,maps){
  const eye=eyeOf(cache.get(id).data);eye.gaze=state.gaze;
  put('face',g=>express(new T.MeshStandardMaterial({map:maps.face,bumpMap:maps.relief,bumpScale:.0013,roughnessMap:maps.relief,roughness:1.0,metalness:0,envMapIntensity:.6,skinning:true}),g,state,skinOf(true,BOB.has(id)),'face'));
  put('skin',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:.50,envMapIntensity:.55,skinning:true}),g,state,skinOf(false),'skin'));
  put('hands',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:.52,envMapIntensity:.55,skinning:true}),g,state,skinOf(false),'skin'));
  put('eyes',g=>express(new T.MeshStandardMaterial({map:maps.eye,roughness:.07,envMapIntensity:1.0,skinning:true}),g,state,eye));
  put('lashes',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide,envMapIntensity:.2,skinning:true}),g,state)); // and single hairs, each in its own colour
}
const BOB=new Set(['vivienne','marlowe','clementine']); // hair that falls; everyone else's is combed back
export const eyesOf=id=>cache.get(id).data.lids; // the middle of the right eye comes first
export const skeletonOf=id=>cache.get(id).data.bones;
export function mountHead(id,skeleton,group,state){const {data,maps}=cache.get(id),put=putter(id,data,skeleton,group);headParts(id,put,state,maps);
  put('cuffs',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:.82,envMapIntensity:.30,skinning:true}),g,state));}
const pearl=state=>{const m=new T.MeshStandardMaterial({color:'#efe7da',roughness:.24,envMapIntensity:.55});m.onBeforeCompile=s=>lightFigure(s,state.light);m.customProgramCacheKey=()=>'pearl-2';return m;};
export function dressWoman(id,_,state){
  const {data,maps}=cache.get(id),st=STYLE[id],group=new T.Group(),bones=data.bones.map(b=>{const o=new T.Bone();o.name=b.name;o.position.fromArray(b.at);if(b.parent>=0)o.position.sub(new T.Vector3().fromArray(data.bones[b.parent].at));return o;});
  data.bones.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});group.add(bones[0]);group.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);
  const put=putter(id,data,skeleton,group,state);headParts(id,put,state,maps);
  const comb=s=>{const c=h=>new T.Color(h).convertSRGBToLinear();s.uniforms.uDeep={value:c(st.hair)};s.uniforms.uTip={value:c(st.tip)};
    s.vertexShader='attribute float edge;varying float vEdge;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvEdge=edge;');
    s.fragmentShader='varying float vEdge;uniform vec3 uDeep,uTip;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>','vec3 vFlow;{vec3 a=dFdx(vViewPosition),b=dFdy(vViewPosition);vec2 u=dFdx(vUv),v=dFdy(vUv);vFlow=normalize((b*u.x-a*v.x)*sign(u.x*v.y-u.y*v.x)+1e-9);}float hairy=1.0;\n#include <lights_fragment_begin>').replace('#include <map_fragment>','vec3 strand=texture2D(map,vUv).rgb;if(vEdge<strand.b*.96-.02)discard;float tone=smoothstep(.12,.92,strand.r);diffuseColor.rgb=mix(uDeep*.62,uTip,tone*tone*.62)*(.72+.45*strand.g);');};comb.key='hair';
  if(data.parts.hair)put('hair',g=>express(new T.MeshStandardMaterial({map:strands(),vertexColors:true,bumpMap:strands(),bumpScale:.0016,roughness:st.sheen,envMapIntensity:.55,side:T.DoubleSide,skinning:true}),g,state,comb,'hair'));
  const cut=st.cut,silk=cut==='vivienne'?.58:cut==='margaret'?.70:.88,gown=new T.MeshStandardMaterial({map:dressMap(id,st,data.dress),bumpScale:cut==='hale'?.0008:.0022,vertexColors:true,roughness:silk,envMapIntensity:.55,side:T.DoubleSide,skinning:true});gown.bumpMap=gown.map;
  // The skirt hangs from the hips: it trails, sways and swings round a little behind the body.
  const hem=data.dress.bottom,from=data.bones[9].at[1]-.06,skirt=s=>{s.uniforms.uSway=state.sway;s.vertexShader='uniform vec3 uSway;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {float k=clamp((${from.toFixed(4)}-position.y)/${(from-hem).toFixed(4)},0.0,1.0);k*=k*(1.6-.6*k);vec2 out2=smoothstep(vec2(-.10),vec2(.10),transformed.xz*sign(uSway.xy)); // cloth leaves the leg on the side it swings to, and rests on it on the other
     transformed.xz*=1.0+k*min(.11,abs(uSway.y)*3.4);transformed.xz+=k*(uSway.xy*out2+uSway.z*vec2(transformed.z,-transformed.x));}`);};skirt.key='skirt'+from.toFixed(3)+hem.toFixed(3);
  put('dress',g=>express(gown,g,state,skirt));
  const w0=weave(id),wm={value:w0.map},ws={value:w0.scale},sleeve=s=>{s.uniforms.uWeave=wm;s.uniforms.uWeaveScale=ws;
    s.vertexShader='attribute float edge;varying float vEdge;varying vec3 vRest,vRestN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEdge=edge;vRest=position;vRestN=normal;');
    s.fragmentShader='varying float vEdge;varying vec3 vRest,vRestN;\n'+WEAVE_GLSL+s.fragmentShader.replace('#include <roughnessmap_fragment>','if(vEdge>.5)diffuseColor.rgb*=weave(uWeave,uWeaveScale,vRest,vRestN);\n#include <roughnessmap_fragment>');};sleeve.key='weave';
  put('plain',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:cut==='hale'?.86:cut==='margaret'?.70:.58,envMapIntensity:.5,side:T.DoubleSide,skinning:true}),g,state,sleeve));
  for(const bone of [1,2]){const list=data.pearls.filter(p=>p[4]===bone);if(!list.length)continue;const o=new T.InstancedMesh(new T.SphereGeometry(1,7,4),pearl(state),list.length),q=new T.Matrix4(),at=data.bones[bone].at;list.forEach(([x,y,z,r],i)=>o.setMatrixAt(i,q.makeScale(r,r,r).setPosition(x-at[0],y-at[1],z-at[2])));o.frustumCulled=false;bones[bone].add(o);}
  const wear=day=>{const old=gown.map,w=weave(id,day);gown.map=gown.bumpMap=dressMap(id,st,data.dress,day);old.dispose();wm.value=w.map;ws.value=w.scale;};
  // Seated, a skirt lies along the thighs and falls from the knees; standing, it hangs from the hips.
  const hip=data.bones[9].at[1],knee=data.bones[10].at[1],soft=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);},skirts=[];
  group.traverse(o=>{if(!o.isSkinnedMesh||!/-(dress|plain)$/.test(o.name))return;const g=o.geometry,p=g.getAttribute('position'),j=g.getAttribute('skinIndex'),w=g.getAttribute('skinWeight'),J=j.array.slice(),W=new Float32Array(p.count*4);
    for(let i=0;i<p.count;i++){const y=p.getY(i);let leg=0,arm=0;for(let k=0;k<4;k++){const b=j.array[i*4+k],v=w.array[i*4+k]/(w.normalized?255:1);W[i*4+k]=v;if(b===10||b===12||b>42)leg+=v;else if(b>2&&b<9||b>12)arm+=v;}if(leg>.02||arm>.02||y>hip+.07)continue;
      const on=soft(hip+.07,hip-.07,y),fall=soft(knee+.05,knee-.05,y),r=soft(-.10,.10,p.getX(i));if(y>knee+.06){J.set([0,9,11,1],i*4);W.set([1-on,on*(1-r),on*r,0],i*4);}else{J.set([9,11,10,12],i*4);W.set([(1-fall)*(1-r),(1-fall)*r,fall*(1-r),fall*r],i*4);}}
    skirts.push([g,[j,w],[new T.BufferAttribute(J,4),new T.BufferAttribute(W,4)]]);});
  let seated=false;const seat=on=>{if(on===seated)return;seated=on;for(const [g,up,down] of skirts){const [j,w]=on?down:up;g.setAttribute('skinIndex',j);g.setAttribute('skinWeight',w);}};
  return {group,bones,skeleton,data,wear,seat};
}
