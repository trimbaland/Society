// Lady Margaret, Vivienne Lang and Mrs Hale: real anatomy (CC0 MakeHuman base), with skin, hair and
// dress made for this game by tools/build_women.py. This file turns the packed data into skinned meshes.
import {bytesFrom} from './models.js';
import {lightFigure} from './figure-light.js';
const T=globalThis.THREE,cache=new Map(),bytes=s=>new Uint8Array(bytesFrom(s));
export const WOMEN=['margaret','vivienne','hale'];
export const prepareWomen=()=>Promise.all(WOMEN.map(async id=>{if(!cache.has(id)){const {DATA}=await import(`../assets/characters/${id}.js`);cache.set(id,{data:DATA,maps:await textures(DATA.maps)});}return cache.get(id);}));
export const womanData=id=>cache.get(id)??null;
const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
async function textures(m){const o={};for(const k of Object.keys(m)){const t=new T.Texture(await load(m[k]));t.encoding=k==='relief'?T.LinearEncoding:T.sRGBEncoding;t.anisotropy=8;t.needsUpdate=true;o[k]=t;}return o;}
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
function dressMap(id,look,d){
  const c=look.cloth,gold=look.trim;return canvas(2048,1024,(g,W,H)=>{const Y=y=>(d.top-y)/(d.top-d.bottom)*H,mid=W/4,r=rnd(31);
    g.fillStyle=c;g.fillRect(0,0,W,H);for(let x=0;x<W;x+=2){g.fillStyle=`rgba(255,255,255,${.012+.020*r()})`;g.fillRect(x,0,1,H);}for(let y=0;y<H;y+=2){g.fillStyle=`rgba(0,0,0,${.02+.05*r()})`;g.fillRect(0,y,W,1);}
    const beads=(pts,q)=>{for(const [x,y] of pts){g.fillStyle='rgba(0,0,0,.38)';g.beginPath();g.arc(x+1,y+1.4,q,0,7);g.fill();g.fillStyle=gold;g.beginPath();g.arc(x,y,q,0,7);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.arc(x-q*.3,y-q*.35,q*.35,0,7);g.fill();}};
    const line=(a,b,n)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
    if(id==='vivienne'){ // Deco sunbursts in bugle beads, and beaded points at the hem
      for(const cx of [mid,mid+W/2]){for(let k=-9;k<=9;k++){const a=k*.105,x=cx+Math.sin(a)*W*.22,y=Y(d.seam+.05)-Math.cos(a)*(Y(1.02)-Y(1.30));beads(line([cx+Math.sin(a)*24,Y(d.seam+.05)-Math.cos(a)*18],[x,y],k%2?20:27),k%2?1.7:2.3);}
        for(const R of [.30,.52,.74,.96]){const p=[];for(let q=-24;q<=24;q++){const a=q*.0395;p.push([cx+Math.sin(a)*W*.22*R,Y(d.seam+.05)-Math.cos(a)*(Y(1.02)-Y(1.30))*R]);}beads(p,2.2);}}
      for(let i=0;i<20;i++){const x=W/20*i,s=W/20;for(let k=0;k<3;k++){const h=.13-k*.035;beads([...line([x+k*7,Y(d.hem+.018)],[x+s/2,Y(d.hem+.018+h)],13-k*3),...line([x+s/2,Y(d.hem+.018+h)],[x+s-k*7,Y(d.hem+.018)],13-k*3)],1.9);}}
    }else if(id==='margaret'){ // lace panel to the waist, with a line of braid either side
      g.save();g.beginPath();g.moveTo(mid-W*.085,0);g.lineTo(mid+W*.085,0);g.lineTo(mid+W*.022,Y(d.seam));g.lineTo(mid-W*.022,Y(d.seam));g.fill();g.clip();g.fillStyle='#d8c9a9';g.fillRect(0,0,W,H);
      g.strokeStyle='rgba(120,98,62,.75)';g.lineWidth=1.2;for(let y=0;y<Y(d.seam);y+=17)for(let x=mid-W*.1;x<mid+W*.1;x+=22){const ox=x+(y/17%2)*11;for(let k=0;k<6;k++){const a=k*Math.PI/3;g.beginPath();g.ellipse(ox+Math.cos(a)*4.6,y+Math.sin(a)*4.6,3.6,1.7,a,0,7);g.stroke();}g.beginPath();g.arc(ox,y,9.5,0,7);g.stroke();}g.restore();
      for(const s of [-1,1])for(const o of [0,9])beads(line([mid+s*(W*.085+o),0],[mid+s*(W*.022+o),Y(d.seam)],70),o?1.7:2.8);
      g.strokeStyle='rgba(183,155,103,.55)';g.lineWidth=2.2;for(let i=0;i<26;i++){const x=W/26*(i+.5),y=Y(.16);g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-4,y-50,x+10,y-86,x,y-128);g.stroke();for(let k=0;k<5;k++)for(const s of [-1,1]){g.beginPath();g.ellipse(x+s*11,y-22-k*21,9-k,3.6,-s*.7,0,7);g.stroke();}}
    }else{ // a plain working dress: pin tucks and jet buttons
      for(const s of [-1,1])for(let k=0;k<5;k++){const x=mid+s*(34+k*20);g.fillStyle='rgba(255,255,255,.10)';g.fillRect(x,0,1.6,Y(d.seam));g.fillStyle='rgba(0,0,0,.5)';g.fillRect(x+1.6,0,2.4,Y(d.seam));}
      for(let y=Y(1.44);y<Y(d.seam+.03);y+=27){g.fillStyle='rgba(0,0,0,.7)';g.beginPath();g.arc(mid+1,y+2,7,0,7);g.fill();g.fillStyle='#2c2c33';g.beginPath();g.arc(mid,y,6.2,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(mid-2,y-2.2,1.6,0,7);g.fill();}
    }
  });
}
export const STYLE={
  margaret:{cloth:'#3d2447',trim:'#b79b67',hair:'#b9b1a7',tip:'#f3efe8',sheen:.62},
  vivienne:{cloth:'#17605a',trim:'#d7bf84',hair:'#3a2116',tip:'#8a5636',sheen:.52},
  hale:{cloth:'#17181b',trim:'#ece7dc',hair:'#4e4039',tip:'#857468',sheen:.58}
};
export function dressWoman(id,_,state){
  const {data,maps}=cache.get(id),st=STYLE[id],group=new T.Group(),bones=data.bones.map(b=>{const o=new T.Bone();o.name=b.name;o.position.fromArray(b.at);if(b.parent>=0)o.position.sub(new T.Vector3().fromArray(data.bones[b.parent].at));return o;});
  data.bones.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});group.add(bones[0]);group.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);
  const put=(name,make)=>{const g=unpack(data.parts[name]),m=new T.SkinnedMesh(g,make(g));m.name=id+'-'+name;m.bind(skeleton,new T.Matrix4());m.frustumCulled=false;group.add(m);return m;};
  const skin=s=>{s.fragmentShader=s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight',SKIN+'gl_FragColor = vec4( outgoingLight');};skin.key='skin';
  put('face',g=>express(new T.MeshStandardMaterial({map:maps.face,bumpMap:maps.relief,bumpScale:.0011,roughnessMap:maps.relief,roughness:1.0,metalness:0,envMapIntensity:.45,skinning:true}),g,state,skin));
  put('skin',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:.56,envMapIntensity:.40,skinning:true}),g,state,skin));
  put('eyes',g=>express(new T.MeshStandardMaterial({map:maps.eye,roughness:.06,envMapIntensity:1.0,skinning:true}),g,state));
  put('lashes',g=>express(new T.MeshStandardMaterial({color:id==='margaret'?'#241c18':'#0c0806',roughness:.8,side:T.DoubleSide,envMapIntensity:.1,skinning:true}),g,state));
  const comb=s=>{const c=h=>new T.Color(h).convertSRGBToLinear();s.uniforms.uDeep={value:c(st.hair)};s.uniforms.uTip={value:c(st.tip)};
    s.vertexShader='attribute float edge;varying float vEdge;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvEdge=edge;');
    s.fragmentShader='varying float vEdge;uniform vec3 uDeep,uTip;\n'+s.fragmentShader.replace('#include <map_fragment>','vec3 strand=texture2D(map,vUv).rgb;if(vEdge<strand.b*.96-.02)discard;float tone=smoothstep(.12,.92,strand.r);diffuseColor.rgb=mix(uDeep*.62,uTip,tone*tone*.62)*(.72+.45*strand.g);');};comb.key='hair';
  put('hair',g=>express(new T.MeshStandardMaterial({map:strands(),vertexColors:true,bumpMap:strands(),bumpScale:.0016,roughness:st.sheen,envMapIntensity:.55,side:T.DoubleSide,skinning:true}),g,state,comb));
  const silk=id==='vivienne'?.58:id==='margaret'?.70:.88;
  put('dress',g=>express(new T.MeshStandardMaterial({map:dressMap(id,st,data.dress),vertexColors:true,roughness:silk,envMapIntensity:.55,side:T.DoubleSide,skinning:true}),g,state));
  put('plain',g=>express(new T.MeshStandardMaterial({vertexColors:true,roughness:id==='hale'?.86:id==='margaret'?.70:.58,envMapIntensity:.5,side:T.DoubleSide,skinning:true}),g,state));
  for(const bone of [1,2]){const list=data.pearls.filter(p=>p[4]===bone);if(!list.length)continue;const o=new T.InstancedMesh(new T.SphereGeometry(1,7,4),new T.MeshStandardMaterial({color:'#efe7da',roughness:.22,envMapIntensity:.9}),list.length),q=new T.Matrix4(),at=data.bones[bone].at;list.forEach(([x,y,z,r],i)=>o.setMatrixAt(i,q.makeScale(r,r,r).setPosition(x-at[0],y-at[1],z-at[2])));o.frustumCulled=false;bones[bone].add(o);}
  return {group,bones,skeleton,data};
}
