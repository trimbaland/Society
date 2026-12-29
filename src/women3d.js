// Lady Margaret, Vivienne Lang and Mrs Hale, and the heads of James and Lord Ashbourne: real anatomy (CC0
// MakeHuman base) shaped to the owner's commissioned portraits by tools/build_women.py. This file turns the packed data into skinned meshes.
import {bytesFrom} from './models.js';
import {lightFigure} from './figure-light.js';
const T=globalThis.THREE,cache=new Map(),bytes=s=>new Uint8Array(bytesFrom(s));
const PEOPLE=['margaret','vivienne','hale','james','lord','thomas'],FILE={thomas:'thomas-head'}; // thomas.js is the scan whose body the men share
let cloths=null;
async function prepareCloth(given){if(cloths)return;const FABRICS=given??(await import('../assets/characters/fabrics.js')).FABRICS,o=await textures(FABRICS);for(const t of Object.values(o))t.wrapS=t.wrapT=T.RepeatWrapping;cloths=o;}
export const preparePeople=({people,cloth}={})=>Promise.all([prepareCloth(cloth),...(people?Object.keys(people):PEOPLE).map(async id=>{if(!cache.has(id)){const DATA=people?.[id]??(await import(`../assets/characters/${FILE[id]??id}.js`)).DATA;cache.set(id,{data:DATA,maps:await textures(DATA.maps)});}return cache.get(id);})]);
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
  for(const [k,[mx,s]] of Object.entries(P.morph??{})){const a=i8(s),o=new Float32Array(n*3);for(let i=0;i<o.length;i++)o[i]=a[i]/127*mx;g.setAttribute('m_'+k,new T.BufferAttribute(o,3));}
  const b=bytes(P.idx);g.setIndex(new T.BufferAttribute(new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),1));return g;
}
// Expression shapes are added before skinning; vertex colours were painted in sRGB.
function express(m,geometry,state,extra){
  const keys=['talk','smile','blink','brow'].filter(k=>geometry.getAttribute('m_'+k));
  m.onBeforeCompile=s=>{for(const k of keys)s.uniforms['u_'+k]=state[k];lightFigure(s,state.light);
    s.vertexShader=keys.map(k=>`attribute vec3 m_${k};uniform float u_${k};`).join('\n')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+keys.map(k=>`transformed+=m_${k}*u_${k};`).join('\n'));
    if(m.vertexColors)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=pow(max(vColor,vec3(0.0)),vec3(2.2));');
    extra?.(s);};
  m.customProgramCacheKey=()=>'woman-2-'+keys.join('')+(extra?.key??'');return m;
}
const SKIN=`
  float graze=pow(1.0-saturate(dot(normalize(vViewPosition),normal)),3.0); // light through the soft edge of the skin
  outgoingLight*=mix(vec3(1.0),vec3(1.16,.96,.90),graze*.8);
`;
const WEAVE={thomas:['crepe',7],james:['herringbone',9],lord:['barathea',9],margaret:['velvet',4],vivienne:['fans',5.2],hale:['crepe',7]}; // swatch, repeats per metre
export const weave=id=>{const [k,n]=WEAVE[id];return {map:cloths[k],scale:n};};
// Cloth without its own map (sleeves, coats) takes the weave from three sides, in the figure's rest pose.
export const WEAVE_GLSL=`uniform sampler2D uWeave;uniform float uWeaveScale;
  vec3 weave(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.0));w/=w.x+w.y+w.z;p*=uWeaveScale;return pow(texture2D(uWeave,p.zy).rgb*w.x+texture2D(uWeave,p.xz).rgb*w.y+texture2D(uWeave,p.xy).rgb*w.z,vec3(2.2));}\n`;
function dressMap(id,look,d){
  const swatch=k=>cloths[k].image;return canvas(2048,2048,(g,W,H)=>{const Y=y=>(d.top-y)/(d.top-d.bottom)*H,mid=W/4,gold=look.trim;
    const lay=(k,w,h,y0=0,y1=H,x0=0)=>{const im=swatch(k);for(let y=y0;y<y1;y+=h)for(let x=x0;x<W;x+=w)g.drawImage(im,x,y,w+.6,h+.6);};
    const beads=(pts,q)=>{for(const [x,y] of pts){g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(x+1,y+2,q,0,7);g.fill();g.fillStyle=gold;g.beginPath();g.arc(x,y,q,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x-q*.3,y-q*.35,q*.35,0,7);g.fill();}};
    const line=(a,b,n)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
    if(id==='vivienne')lay('fans',W/8,H/9);
    else if(id==='margaret'){ // plum velvet, an embroidered panel to the waist and a deep embroidered border
      lay('velvet',W/5,H/6);g.save();g.beginPath();g.moveTo(mid-W*.085,0);g.lineTo(mid+W*.085,0);g.lineTo(mid+W*.026,Y(d.seam));g.lineTo(mid-W*.026,Y(d.seam));g.fill();g.clip();lay('embroidery',W*.25,H*.19,0,Y(d.seam),mid-W*.29);g.restore();
      for(const s of [-1,1])for(const o of [0,12])beads(line([mid+s*(W*.085+o),0],[mid+s*(W*.026+o),Y(d.seam)],110),o?2:3.4);
      const y=Y(.40);g.save();g.beginPath();g.rect(0,y,W,H-y);g.clip();lay('embroidery',W/7,H*.155,y);g.restore();beads(line([0,y],[W,y],230),3.2);
    }else{ // a plain working dress: pin tucks and jet buttons
      lay('crepe',W/8,H/9);for(const s of [-1,1])for(let k=0;k<5;k++){const x=mid+s*(34+k*20);g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x,0,1.6,Y(d.seam));g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x+1.6,0,2.4,Y(d.seam));}
      for(let y=Y(1.44);y<Y(d.seam+.03);y+=54){g.save();g.translate(mid,y);g.scale(1,1.45);g.fillStyle='rgba(0,0,0,.7)';g.beginPath();g.arc(1,2,8,0,7);g.fill();g.fillStyle='#2c2c33';g.beginPath();g.arc(0,0,7.2,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(-2,-2.4,1.8,0,7);g.fill();g.restore();}
    }
  });
}
export const STYLE={
  margaret:{trim:'#b79b67'},vivienne:{trim:'#d7bf84'},hale:{trim:'#ece7dc',hair:'#33271f',tip:'#6e5d50',sheen:.58}
};
const putter=(id,data,skeleton,group)=>(name,make)=>{const g=unpack(data.parts[name]),m=new T.SkinnedMesh(g,make(g));m.name=id+'-'+name;m.bind(skeleton,new T.Matrix4());m.frustumCulled=false;group.add(m);return m;};
const skin=s=>{s.fragmentShader=s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight',SKIN+'gl_FragColor = vec4( outgoingLight');};skin.key='skin';
function headParts(id,put,state,maps){
  put('face',g=>express(new T.MeshStandardMaterial({map:maps.face,bumpMap:maps.relief,bumpScale:.0011,roughnessMap:maps.relief,roughness:1.0,metalness:0,envMapIntensity:.45,skinning:true}),g,state,skin));
  put('skin',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:.56,envMapIntensity:.40,skinning:true}),g,state,skin));
  put('hands',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:.58,envMapIntensity:.40,skinning:true}),g,state,skin));
  put('eyes',g=>express(new T.MeshStandardMaterial({map:maps.eye,roughness:.06,envMapIntensity:1.0,skinning:true}),g,state));
  put('lashes',g=>express(new T.MeshStandardMaterial({color:id==='vivienne'?'#0c0806':'#241c18',roughness:.8,side:T.DoubleSide,envMapIntensity:.1,skinning:true}),g,state));
}
export const skeletonOf=id=>cache.get(id).data.bones;
export function mountHead(id,skeleton,group,state){const {data,maps}=cache.get(id),put=putter(id,data,skeleton,group);headParts(id,put,state,maps);
  put('cuffs',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:.82,envMapIntensity:.30,skinning:true}),g,state));}
const pearl=state=>{const m=new T.MeshStandardMaterial({color:'#efe7da',roughness:.24,envMapIntensity:.55});m.onBeforeCompile=s=>lightFigure(s,state.light);m.customProgramCacheKey=()=>'pearl';return m;};
export function dressWoman(id,_,state){
  const {data,maps}=cache.get(id),st=STYLE[id],group=new T.Group(),bones=data.bones.map(b=>{const o=new T.Bone();o.name=b.name;o.position.fromArray(b.at);if(b.parent>=0)o.position.sub(new T.Vector3().fromArray(data.bones[b.parent].at));return o;});
  data.bones.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});group.add(bones[0]);group.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);
  const put=putter(id,data,skeleton,group,state);headParts(id,put,state,maps);
  const comb=s=>{const c=h=>new T.Color(h).convertSRGBToLinear();s.uniforms.uDeep={value:c(st.hair)};s.uniforms.uTip={value:c(st.tip)};
    s.vertexShader='attribute float edge;varying float vEdge;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvEdge=edge;');
    s.fragmentShader='varying float vEdge;uniform vec3 uDeep,uTip;\n'+s.fragmentShader.replace('#include <map_fragment>','vec3 strand=texture2D(map,vUv).rgb;if(vEdge<strand.b*.96-.02)discard;float tone=smoothstep(.12,.92,strand.r);diffuseColor.rgb=mix(uDeep*.62,uTip,tone*tone*.62)*(.72+.45*strand.g);');};comb.key='hair';
  if(data.parts.hair)put('hair',g=>express(new T.MeshStandardMaterial({map:strands(),vertexColors:true,bumpMap:strands(),bumpScale:.0016,roughness:st.sheen,envMapIntensity:.55,side:T.DoubleSide,skinning:true}),g,state,comb));
  const dress=dressMap(id,st,data.dress),silk=id==='vivienne'?.58:id==='margaret'?.70:.88;
  put('dress',g=>express(new T.MeshStandardMaterial({map:dress,bumpMap:dress,bumpScale:id==='hale'?.0008:.0022,vertexColors:true,roughness:silk,envMapIntensity:.55,side:T.DoubleSide,skinning:true}),g,state));
  const {map:wm,scale:ws}=weave(id),sleeve=s=>{s.uniforms.uWeave={value:wm};s.uniforms.uWeaveScale={value:ws};
    s.vertexShader='attribute float edge;varying float vEdge;varying vec3 vRest,vRestN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEdge=edge;vRest=position;vRestN=normal;');
    s.fragmentShader='varying float vEdge;varying vec3 vRest,vRestN;\n'+WEAVE_GLSL+s.fragmentShader.replace('#include <roughnessmap_fragment>','if(vEdge>.5)diffuseColor.rgb*=weave(vRest,vRestN);\n#include <roughnessmap_fragment>');};sleeve.key='weave';
  put('plain',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:id==='hale'?.86:id==='margaret'?.70:.58,envMapIntensity:.5,side:T.DoubleSide,skinning:true}),g,state,sleeve));
  for(const bone of [1,2]){const list=data.pearls.filter(p=>p[4]===bone);if(!list.length)continue;const o=new T.InstancedMesh(new T.SphereGeometry(1,7,4),pearl(state),list.length),q=new T.Matrix4(),at=data.bones[bone].at;list.forEach(([x,y,z,r],i)=>o.setMatrixAt(i,q.makeScale(r,r,r).setPosition(x-at[0],y-at[1],z-at[2])));o.frustumCulled=false;bones[bone].add(o);}
  return {group,bones,skeleton,data};
}
