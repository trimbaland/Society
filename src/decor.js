// Original, deterministic material studies for the library scale proof.
// Generated at load from small canvas maps; no network assets or shader compilation during choices.
import {sunVisibility} from './lighting.js';
const T=globalThis.THREE;
export function random(seed=1924){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function texture(draw,w=512,h=512){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;
}
function flecks(g,w,h,r,count,alpha=.065){
  for(let i=0;i<count;i++){g.fillStyle=r()<.5?'rgba(0,0,0,'+alpha+')':'rgba(255,244,218,'+alpha+')';g.fillRect(r()*w,r()*h,1+r()*2,1);}
}
export function woodMap(){return texture((g,w,h)=>{
  const r=random(1825);g.fillStyle='#775039';g.fillRect(0,0,w,h);
  const grad=g.createLinearGradient(0,0,w,0);['#533724','#8f6344','#69452f','#946648','#62432e'].forEach((c,i)=>grad.addColorStop(i/4,c));g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let i=0;i<470;i++){
    const x=r()*w,drift=(r()-.5)*8;g.strokeStyle=r()<.63?'rgba(38,20,10,'+(.03+r()*.13)+')':'rgba(234,177,106,'+(.03+r()*.13)+')';g.lineWidth=.25+r()*1.7;g.beginPath();g.moveTo(x,0);
    for(let y=16;y<=h;y+=16)g.lineTo(x+Math.sin(y*.018+i)*2+Math.sin(y*.006+i)*drift,y);g.stroke();
  }
  flecks(g,w,h,r,9000,.045);
},256,512)}
export function wallpaperMap(){return texture((g,w,h)=>{
  const r=random(1901);g.fillStyle='#69735b';g.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){const x=i*w/16;g.fillStyle=i%2?'#737b60':'#626e57';g.fillRect(x,0,w/16, h);g.fillStyle='#a1a48f44';g.fillRect(x,0,1,h);}
  for(let y=0;y<h;y+=64)for(let x=16;x<w;x+=32){g.strokeStyle='#c2b58a25';g.lineWidth=1;g.beginPath();g.moveTo(x,y+15);g.bezierCurveTo(x-12,y+7,x-8,y-4,x,y);g.bezierCurveTo(x+8,y-4,x+12,y+7,x,y+15);g.stroke();g.beginPath();g.moveTo(x,y-3);g.lineTo(x,y+21);g.stroke();}
  flecks(g,w,h,r,4200);
},512,512)}
function ao(g,x,y,w,h,opacity){g.save();g.translate(x,y);g.scale(w,h);const radial=g.createRadialGradient(0,0,.08,0,0,1);radial.addColorStop(0,'rgba(22,12,8,'+opacity+')');radial.addColorStop(.48,'rgba(22,12,8,'+(opacity*.7)+')');radial.addColorStop(1,'rgba(22,12,8,0)');g.fillStyle=radial;g.fillRect(-1,-1,2,2);g.restore();}
function contacts(g,w,h,worldWidth,worldDepth,centerX=0,centerZ=0){
  const p=(x,z,rx,rz,a)=>ao(g,((x-centerX)/worldWidth+.5)*w,((z-centerZ)/worldDepth+.5)*h,rx/worldWidth*w,rz/worldDepth*h,a);
  // Fixed room furniture footprints; cheap world-aligned diffuse contact gradients, not live shadows.
  p(-.35,-.32,.99,.63,.47);p(-.86,-.32,1.15,.57,.17);for(const x of [-1.04,.34])for(const z of [-.66,.02])p(x,z,.21,.23,.47);
  p(-1.61,.91,.56,.52,.54);p(1.82,.56,.56,.53,.54);p(-2.87,-.39,.53,.97,.45);
  p(-2.18,-2.80,1.08,.44,.47);p(2.18,-2.80,1.08,.44,.47);p(0,-2.80,.95,.46,.39);
}

let daylightMask;
function daylightPattern(g,w,h,worldWidth,worldDepth,centerX=0,centerZ=0){
  // Shared map for both surfaces prevents the beam from breaking at the rug edge.
  if(!daylightMask){
    const c=document.createElement('canvas');c.width=192;c.height=192;const ctx=c.getContext('2d'),pixels=ctx.createImageData(c.width,c.height);
    for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
      const x=((i+.5)/c.width-.5)*6.8,z=((j+.5)/c.height-.5)*6.6,k=4*(j*c.width+i);
      pixels.data[k]=255;pixels.data[k+1]=226;pixels.data[k+2]=168;pixels.data[k+3]=Math.round(96*sunVisibility(x,z));
    }
    ctx.putImageData(pixels,0,0);daylightMask=c;
  }
  g.drawImage(daylightMask,((centerX-worldWidth/2)/6.8+.5)*192,((centerZ-worldDepth/2)/6.6+.5)*192,worldWidth/6.8*192,worldDepth/6.6*192,0,0,w,h);
}
export function floorMap(){return texture((g,w,h)=>{
  const r=random(1870),colors=['#5f412e','#80583a','#6f4a31','#936741','#70462e','#503b2b','#83583b'];
  g.fillStyle='#34251b';g.fillRect(0,0,w,h);
  const ph=h/45,pw=w/8.4;
  for(let row=0;row<45;row++)for(let col=-1;col<10;col++){
    const x=col*pw+(row%3)*pw/3,y=row*ph;
    g.fillStyle=colors[Math.floor(r()*colors.length)];g.fillRect(x+.65,y+.65,pw-1.3,ph-1.3);
    const gloss=g.createLinearGradient(0,y,0,y+ph);gloss.addColorStop(0,'#e5bf9433');gloss.addColorStop(.4,'#e5bf9407');gloss.addColorStop(1,'#29201855');g.fillStyle=gloss;g.fillRect(x+1,y+1,pw-2,ph-2);
    for(let i=0;i<8;i++){const yy=y+2+r()*(ph-4);g.strokeStyle='rgba(38,24,15,'+(.04+r()*.12)+')';g.lineWidth=.6;g.beginPath();g.moveTo(x,yy);g.bezierCurveTo(x+pw*.32,yy+(r()-.5)*3,x+pw*.68,yy+(r()-.5)*3,x+pw,yy);g.stroke();}
  }
  daylightPattern(g,w,h,6.8,6.6);
  contacts(g,w,h,6.8,6.6);
  // Broad dull daylight variation across the room, texture-only and stationary.
  const day=g.createLinearGradient(0,0,w,0);day.addColorStop(0,'rgba(27,18,14,.32)');day.addColorStop(.49,'rgba(0,0,0,0)');day.addColorStop(1,'rgba(246,219,168,.14)');g.fillStyle=day;g.fillRect(0,0,w,h);flecks(g,w,h,r,15000,.045);
},1024,1024)}
function flower(g,x,y,s,c,petals=6){
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=c;for(let i=0;i<petals;i++){g.rotate(Math.PI*2/petals);g.beginPath();g.ellipse(0,-7,3.8,6,0,0,Math.PI*2);g.fill();}g.fillStyle='#be9b60';g.beginPath();g.arc(0,0,3,0,Math.PI*2);g.fill();g.restore();
}
export function rugMap(){return texture((g,w,h)=>{
  const r=random(1907);g.fillStyle='#552d2c';g.fillRect(0,0,w,h);
  for(const [i,c,l] of [[6,'#a58455',3],[13,'#232e2e',7],[22,'#bb9560',2],[31,'#362f2b',12],[47,'#945444',20],[66,'#bb9560',3],[74,'#302f2b',8],[84,'#bd9865',2]]){g.strokeStyle=c;g.lineWidth=l;g.strokeRect(i,i,w-2*i,h-2*i);}
  g.fillStyle='#382d2a';g.fillRect(90,90,w-180,h-180);
  for(let y=104;y<h-97;y+=37)for(let x=110;x<w-100;x+=37){g.strokeStyle='#ae885b';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y-12);g.lineTo(x+10,y);g.lineTo(x,y+12);g.lineTo(x-10,y);g.closePath();g.stroke();flower(g,x,y,.53,(x+y)%3?'#8f5a46':'#a8a17d',4);}
  g.save();g.translate(w/2,h/2);for(let n=0;n<3;n++){g.fillStyle=['#a47b52','#782f32','#283936'][n];g.beginPath();for(let i=0;i<64;i++){const a=i/64*Math.PI*2,rr=(1+.09*Math.sin(8*a))*(1-n*.20);const x=Math.cos(a)*w*.22*rr,y=Math.sin(a)*h*.30*rr;i?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();g.fill();}for(let i=0;i<12;i++){const a=i*Math.PI/6;flower(g,Math.cos(a)*w*.13,Math.sin(a)*h*.19,1.05,'#b28b5b');}flower(g,0,0,3,'#9b624c',8);g.restore();
  for(let x=50;x<w-40;x+=26){flower(g,x,48,.65,'#d1ac78');flower(g,x,h-48,.65,'#d1ac78');}for(let y=76;y<h-65;y+=26){flower(g,48,y,.65,'#d1ac78');flower(g,w-48,y,.65,'#d1ac78');}
  // Woven variation and fixed contact under the desk / chairs.
  daylightPattern(g,w,h,3.9,3.4,-.15,0);
  contacts(g,w,h,3.9,3.4,-.15,0);flecks(g,w,h,r,45000,.10);
},1024,896)}
export function leatherMap(){return texture((g,w,h)=>{
  const r=random(1921);g.fillStyle='#b9ada1';g.fillRect(0,0,w,h);
  for(let i=0;i<23000;i++){const x=r()*w,y=r()*h;g.strokeStyle=r()<.5?'#33251b24':'#ffffff21';g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+2+r()*2,y+(r()-.5)*3);g.stroke();}flecks(g,w,h,r,6000,.12);
},256,256)}
export function letterMap(quote){return texture((g,w,h)=>{
  const r=random(1924),grad=g.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#f3e7cb');grad.addColorStop(1,'#cdb68c');g.fillStyle=grad;g.fillRect(0,0,w,h);
  flecks(g,w,h,r,9000,.07);
  g.strokeStyle='#ab9773';g.lineWidth=2;g.strokeRect(23,23,w-46,h-46);
  g.fillStyle='#56402c';g.font='italic 31px Georgia';g.textAlign='center';g.fillText('Private & Confidential',w/2,80);
  g.textAlign='left';g.font='24px Georgia';let l='',y=129;for(const word of quote.split(' ')){if(g.measureText(l+' '+word).width>w-86&&l){g.fillText(l,42,y);y+=36;l=word;}else l+=(l?' ':'')+word;}g.fillText(l,42,y);
  g.strokeStyle='#934f42';g.lineWidth=3;g.beginPath();g.moveTo(40,y+9);g.lineTo(Math.min(w-42,40+g.measureText(l).width),y+9);g.stroke();
},512,300)}
export function envelopeMap(){return texture((g,w,h)=>{
  const r=random(510),gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#e5d0aa');gr.addColorStop(.75,'#f1dfba');gr.addColorStop(1,'#c5ac83');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='#a990696c';g.lineWidth=3;g.beginPath();g.moveTo(0,h);g.lineTo(w/2,h*.44);g.lineTo(w,h);g.stroke();g.fillStyle='#e7d4b0';g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w/2,h*.58);g.closePath();g.fill();g.stroke();
  flecks(g,w,h,r,7000,.07);
  g.fillStyle='#934739';g.beginPath();g.arc(w*.5,h*.57,h*.093,0,Math.PI*2);g.fill();g.strokeStyle='#5e251e';g.lineWidth=3;g.stroke();g.fillStyle='#c78360';g.font='italic 29px Georgia';g.textAlign='center';g.fillText('A',w*.5,h*.605);
},512,300)}
export function gardenMap(){return texture((g,w,h)=>{
  const r=random(1924),sky=g.createLinearGradient(0,0,0,h*.55);sky.addColorStop(0,'#b6c4c8');sky.addColorStop(.60,'#dae1d3');sky.addColorStop(1,'#e8dfc3');g.fillStyle=sky;g.fillRect(0,0,w,h);
  function hill(base,color,seed){g.fillStyle=color;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=10)g.lineTo(x,base+Math.sin(x*.011+seed)*8+Math.sin(x*.004+seed)*12);g.lineTo(w,h);g.closePath();g.fill();}
  hill(h*.42,'#aab29a',1);hill(h*.49,'#939f84',2);
  function tree(x,y,rx,ry,colors){
    g.fillStyle='#655b43';g.fillRect(x-rx*.045,y-ry*.55,rx*.09,ry*.57);
    // Irregular tree silhouette with layered brush-like crowns; no repeated photo per window.
    for(let n=0;n<120;n++){
      const a=r()*Math.PI*2,d=Math.sqrt(r()),px=x+Math.cos(a)*rx*d,py=y-ry*.79+Math.sin(a)*ry*.60*d;
      const sz=rx*(.08+r()*.22);g.fillStyle=colors[Math.floor(r()*colors.length)];g.beginPath();g.ellipse(px,py,sz,sz*(.65+r()*.7),r()*Math.PI,0,Math.PI*2);g.fill();
    }
  }
  for(let i=0;i<35;i++)tree(r()*w,h*(.53+r()*.045),12+r()*25,35+r()*45,['#879578','#929e80','#a6ae92','#778a72']);
  const lawn=g.createLinearGradient(0,h*.53,0,h);lawn.addColorStop(0,'#8d9c78');lawn.addColorStop(.49,'#7d9163');lawn.addColorStop(1,'#677e4e');g.fillStyle=lawn;g.fillRect(0,h*.565,w,h*.435);
  // Distinct foreground groups and distant trees. A single gently curving gravel walk.
  for(const [x,y,rx,ry] of [[.08,.68,.057,.31],[.18,.61,.046,.25],[.82,.65,.055,.29],[.91,.72,.065,.35],[.98,.63,.04,.23]])tree(w*x,h*y,w*rx,h*ry,['#536b4d','#668057','#7c9066','#809473','#476447']);
  const path=g.createLinearGradient(0,h*.53,0,h);path.addColorStop(0,'#b5b09b');path.addColorStop(1,'#c7bba0');g.fillStyle=path;
  g.beginPath();g.moveTo(w*.58,h*.565);g.bezierCurveTo(w*.60,h*.64,w*.61,h*.80,w*.53,h);g.lineTo(w*.70,h);g.bezierCurveTo(w*.68,h*.81,w*.63,h*.66,w*.59,h*.565);g.closePath();g.fill();
  for(let i=0;i<26000;i++){const x=r()*w,y=h*.57+r()*h*.43;g.strokeStyle=r()<.5?'#304d3222':'#c2c69729';g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*2,y-(y/h)*2.7);g.stroke();}
  flecks(g,w,h,r,36000,.085);
},1536,512)}
// One wavy fabric curtain, shaped around a sewn tieback. Shared by the four window panels.
export function curtainMesh(){
  const across=32,vertical=18,positions=[],uv=[],indices=[];
  for(let j=0;j<=vertical;j++){
    const v=j/vertical,waist=Math.exp(-(((v-.52)/.13)**2)),width=.68-.30*waist;
    for(let i=0;i<=across;i++){
      const u=i/across,phase=u*Math.PI*2*5.5+v*.45,fold=Math.cos(phase);
      const depth=-.025+fold*(.065-.035*waist)+.014*Math.cos(v*Math.PI*2);
      // A subtly scalloped hem; fastened top edge is level. Metric height 2.80m.
      const hem=(1-v)**8*.013*Math.cos(phase);
      positions.push(depth,(v-.5)*2.80+hem,(u-.5)*width);uv.push(u*1.35,v*1.65);
      if(i<across&&j<vertical){const n=j*(across+1)+i;indices.push(n,n+1,n+across+1,n+1,n+across+2,n+across+1);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
// Original fictional estate engraving. In-world decorative print, not a clickable clue.
export function estatePlanMap(){return texture((g,w,h)=>{
  const r=random(1821);g.fillStyle='#ded1ac';g.fillRect(0,0,w,h);flecks(g,w,h,r,16000,.045);
  g.strokeStyle='#6b5b3e';g.lineWidth=2;g.strokeRect(18,18,w-36,h-36);g.lineWidth=1;g.strokeRect(24,24,w-48,h-48);
  // Engraved field boundaries and path, all original geometry.
  g.strokeStyle='#8c7c53';g.lineWidth=1.3;
  for(let n=0;n<14;n++){const x=48+(n%7)*74,y=43+Math.floor(n/7)*235;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+12,y+52,x-12,y+100,x+5,y+163);g.stroke();}
  for(const z of [112,178,327,398]){g.beginPath();g.moveTo(40,z);g.bezierCurveTo(170,z-18,380,z+18,600,z-10);g.stroke();}
  g.strokeStyle='#6d7253';g.fillStyle='#b4ad87';g.beginPath();g.ellipse(442,280,71,36,-.4,0,Math.PI*2);g.fill();g.stroke();
  g.strokeStyle='#66583f';g.lineWidth=2;g.beginPath();g.moveTo(56,409);g.bezierCurveTo(130,347,180,254,286,242);g.bezierCurveTo(330,213,343,152,377,88);g.stroke();
  g.lineWidth=1;for(let i=0;i<115;i++){const x=40+r()*(w-80),y=40+r()*(h-80);if(Math.abs(x-280)<91&&Math.abs(y-239)<72)continue;g.beginPath();g.arc(x,y,2+r()*4,0,Math.PI*2);g.stroke();}
  // Classical footprint and parterre engraved with cross-hatching.
  g.fillStyle='#8d7b5d';g.fillRect(252,210,61,44);g.fillRect(228,219,25,25);g.fillRect(312,219,25,25);
  g.strokeStyle='#524730';g.lineWidth=2;g.strokeRect(252,210,61,44);g.strokeRect(228,219,25,25);g.strokeRect(312,219,25,25);
  for(const x of [234,286])for(const y of [267,305]){g.strokeRect(x,y,43,30);g.beginPath();g.ellipse(x+21,y+15,13,9,0,0,Math.PI*2);g.stroke();}
  g.strokeStyle='#65583d';g.beginPath();g.moveTo(560,53);g.lineTo(560,99);g.moveTo(540,76);g.lineTo(580,76);g.stroke();
  g.beginPath();g.moveTo(560,47);g.lineTo(554,62);g.lineTo(566,62);g.closePath();g.fillStyle='#65583d';g.fill();
},640,468);}
// An invented, intentionally illustrative ancestor study; no likeness or external imagery.
export function portraitMap(){return texture((g,w,h)=>{
  const r=random(1854),grad=g.createRadialGradient(w*.52,h*.33,8,w*.50,h*.5,h*.68);grad.addColorStop(0,'#746246');grad.addColorStop(1,'#211d19');g.fillStyle=grad;g.fillRect(0,0,w,h);
  const path=(c,p)=>{g.fillStyle=c;g.beginPath();p(g);g.closePath();g.fill();};
  path('#292b28',q=>{q.moveTo(w*.06,h);q.bezierCurveTo(w*.13,h*.63,w*.25,h*.57,w*.43,h*.58);q.lineTo(w*.60,h*.58);q.bezierCurveTo(w*.77,h*.62,w*.9,h*.67,w*.98,h);});
  path('#4c4a3e',q=>{q.moveTo(w*.12,h);q.lineTo(w*.36,h*.64);q.lineTo(w*.50,h*.91);q.lineTo(w*.38,h);});
  path('#c2b393',q=>{q.moveTo(w*.43,h*.57);q.lineTo(w*.55,h*.57);q.lineTo(w*.67,h*.68);q.lineTo(w*.51,h*.85);q.lineTo(w*.38,h*.68);});
  path('#30312a',q=>{q.moveTo(w*.49,h*.68);q.lineTo(w*.54,h*.68);q.lineTo(w*.56,h*.86);q.lineTo(w*.49,h*.86);});
  const skin=g.createLinearGradient(w*.35,0,w*.7,0);skin.addColorStop(0,'#6c4a37');skin.addColorStop(.42,'#ba9971');skin.addColorStop(.63,'#c1a17b');skin.addColorStop(1,'#73533d');
  path(skin,q=>{q.moveTo(w*.40,h*.56);q.bezierCurveTo(w*.31,h*.46,w*.32,h*.27,w*.47,h*.20);q.bezierCurveTo(w*.58,h*.17,w*.70,h*.27,w*.68,h*.40);q.bezierCurveTo(w*.66,h*.56,w*.55,h*.61,w*.49,h*.61);});
  path('#4a4435',q=>{q.moveTo(w*.35,h*.40);q.bezierCurveTo(w*.29,h*.17,w*.43,h*.12,w*.55,h*.15);q.bezierCurveTo(w*.68,h*.15,w*.72,h*.24,w*.67,h*.36);q.lineTo(w*.61,h*.25);q.bezierCurveTo(w*.48,h*.32,w*.43,h*.23,w*.40,h*.38);});
  g.fillStyle='#4b362b';g.fillRect(w*.415,h*.38,w*.085,h*.012);g.fillRect(w*.56,h*.38,w*.075,h*.012);g.fillRect(w*.525,h*.47,w*.048,h*.012);
  path('#4a3b2e',q=>{q.moveTo(w*.425,h*.495);q.bezierCurveTo(w*.49,h*.46,w*.54,h*.47,w*.59,h*.497);q.lineTo(w*.59,h*.52);q.lineTo(w*.51,h*.505);q.lineTo(w*.43,h*.52);});
  flecks(g,w,h,r,32000,.09);
},384,512)}
// Smooth low-poly rounded geometry, used for the furniture upholstery and actor studies.
export function roundedBox(radiusRatio=.14,segments=5){
  const g=new T.BoxGeometry(1,1,1,segments,segments,segments),a=g.attributes.position;
  const r=radiusRatio,inner=.5-r,v=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);c.set(T.MathUtils.clamp(v.x,-inner,inner),T.MathUtils.clamp(v.y,-inner,inner),T.MathUtils.clamp(v.z,-inner,inner));v.sub(c).normalize().multiplyScalar(r).add(c);a.setXYZ(i,v.x,v.y,v.z);}
  g.computeVertexNormals();return g;
}

// Rendered separately only under the provisional actor. It disappears with him.
export function contactMap(){return texture((g,w,h)=>{
  const p=g.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,w*.49);p.addColorStop(0,'rgba(24,16,10,.70)');p.addColorStop(.36,'rgba(24,16,10,.48)');p.addColorStop(1,'rgba(24,16,10,0)');g.fillStyle=p;g.fillRect(0,0,w,h);
},128,128)}
// One smooth mesh with integrated nose/cheek/jaw proportions, replacing floating feature balls.
export function headShape(){
  const geo=new T.SphereGeometry(1,28,20),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const narrow=1-.16*Math.max(0,-y);
    let zz=z*.085;
    if(z>0){
      const nose=Math.exp(-(x*x/.045+(y+.10)*(y+.10)/.075))*.022;
      const chin=Math.exp(-(x*x/.40+(y+.7)*(y+.7)/.08))*.010;
      const sockets=Math.exp(-((Math.abs(x)-.43)**2/.025+(y-.12)**2/.035))*.006;
      zz+=nose+chin-sockets;
    }
    p.setXYZ(i,x*.087*narrow,y*.126,zz);
  }
  geo.computeVertexNormals();return geo;
}

// Rounded tailored jacket with continuously changing cross-sections, not intersecting boxes.
export function jacketShape(){
  const rings=[[-.285,.162,.100],[-.22,.173,.104],[-.095,.151,.099],[.05,.169,.108],[.17,.184,.105],[.235,.17,.087],[.285,.071,.055]];
  const n=20,positions=[],uv=[],indices=[];
  const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.70);
  for(let j=0;j<rings.length;j++){
    const [y,w,d]=rings[j];
    for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;positions.push(w*curve(Math.cos(a)),y,d*curve(Math.sin(a)));uv.push(i/n,j/(rings.length-1));
      if(j<rings.length-1&&i<n){const k=j*(n+1)+i;indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);}
    }
  }
  for(const j of [0,rings.length-1]){
    const k=positions.length/3;positions.push(0,rings[j][0],0);uv.push(.5,j===0?0:1);
    for(let i=0;i<n;i++){const v=j*(n+1)+i;if(j===0)indices.push(k,v,v+1);else indices.push(k,v+1,v);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
