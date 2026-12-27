// Ashbourne Manor: five further locations, built to metric scale from one kit.
// All static light is solved offline per lighting setup (tools/bake_scenes.py) into vertex colours.
import {random,texture,curtainMesh,roundedBox} from './decor.js';
import {MODEL_DATA} from './models.js';
const T=globalThis.THREE,PI=Math.PI;
const lin=h=>new T.Color(h).convertSRGBToLinear();
function tone(im,dark,light,size=256){ // re-dye a photographed textile, keeping its weave and pattern
  if(!im)return null;return texture((g,w,h)=>{g.drawImage(im,0,0,w,h);const d=g.getImageData(0,0,w,h),a=[parseInt(dark.slice(1,3),16),parseInt(dark.slice(3,5),16),parseInt(dark.slice(5,7),16)],b=[parseInt(light.slice(1,3),16),parseInt(light.slice(3,5),16),parseInt(light.slice(5,7),16)];
    let lo=255,hi=0;for(let i=0;i<d.data.length;i+=64){const l=d.data[i]*.3+d.data[i+1]*.59+d.data[i+2]*.11;lo=Math.min(lo,l);hi=Math.max(hi,l);}
    for(let i=0;i<d.data.length;i+=4){const l=((d.data[i]*.3+d.data[i+1]*.59+d.data[i+2]*.11)-lo)/Math.max(1,hi-lo);for(let c=0;c<3;c++)d.data[i+c]=a[c]+(b[c]-a[c])*l;}g.putImageData(d,0,0);},size,size);
}
const plain=im=>{if(!im)return null;const t=new T.Texture(im);t.encoding=T.sRGBEncoding;t.anisotropy=4;t.needsUpdate=true;return t;};
const checker=()=>texture((g,w,h)=>{const r=random(77);for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.fillStyle=(x+y)%2?'#39352f':'#d9d0bd';g.fillRect(x*w/2,y*h/2,w/2,h/2);g.save();g.beginPath();g.rect(x*w/2+2,y*h/2+2,w/2-4,h/2-4);g.clip();for(let i=0;i<14;i++){g.strokeStyle=(x+y)%2?'rgba(210,200,180,.16)':'rgba(90,80,66,.20)';g.lineWidth=.6+r()*2;g.beginPath();let px=x*w/2+r()*w/2,py=y*h/2;g.moveTo(px,py);for(let k=0;k<7;k++){px+=(r()-.5)*60;py+=h/12;g.lineTo(px,py);}g.stroke();}g.restore();}},512,512);
export class Kit{
  constructor(art){this.art=art;this.period=art.surfaces??{};this.groups=new Map();this.mats=new Map();this.windows=[];this.lamps=[];this.live=new T.Group();this.rng=random(1924);
    this.unit={cyl:new T.CylinderGeometry(1,1,1,16),ball:new T.SphereGeometry(1,14,9),round:roundedBox(.18,4),ring:new T.TorusGeometry(1,.10,6,20)};this.boxes=new Map();
    const p=this.period;
    this.def('wood',plain(p.mahog),[.95,2.2,3.7],.22);this.def('dark',plain(p.mahog),[.52,1.15,1.9],.12);this.def('burl',plain(p.burl),[.80,1.05,1.35],.25);
    this.def('oak',tone(p.burl,'#53361f','#b88a55'),[1,1,1],.2);this.def('oakDark',tone(p.mahog,'#3a2414','#80583a'),[1,1,1],.12);
    this.def('plaster',null,lin('#e9e1cf').toArray(),.72);this.def('plasterShade',null,lin('#cfc5ae').toArray(),.6);this.def('brass',plain(p.brass),[1.15,1.05,.9],.4);
    this.def('marble',plain(p.marble),[1,1,1],.7);this.def('white',null,lin('#f2ede0').toArray(),.8);this.def('black',null,lin('#22221f').toArray(),.05);this.def('china',null,lin('#f6f2e8').toArray(),.85);
    this.def('stone',tone(p.marble,'#8f8570','#cfc6b0'),[1,1,1],.6);this.def('parquet',plain(p.parquet),lin('#dcc8b0').toArray(),.28);this.def('rug',plain(p.rug),[1,1,1],.16);
    this.def('leather',plain(p.leather),[1,1,1],.12);this.def('greenLeather',tone(p.leather,'#0f241b','#31574a'),[1,1,1],.1);this.def('fire',plain(p.fireplace),[1,1,1],.6);this.def('brick',plain(p.brick),[.5,.42,.38],.15);this.def('books',plain(p.books),[1,1,1],.2);this.def('gilt',plain(p.gilt),[1.05,1,.9],.35);this.def('linen',plain(p.linen),lin('#f4efe2').toArray(),.8);
    this.def('checker',checker(),[1,1,1],.42);this.def('gravel',plain(p.gravel),lin('#d8ccb0').toArray(),.45);this.def('flags',plain(p.flags),lin('#e8dfca').toArray(),.45);this.def('yew',plain(p.yew),lin('#dfe8bf').toArray(),.12);this.def('lawn',tone(p.yew,'#38521f','#84a04a'),[1,1,1],.2);
    for(const k of ['wood','dark','oak','oakDark','parquet','checker','stone','marble','gravel','flags','yew','lawn','linen','brass','leather','greenLeather'])this.repeat(k);
  }
  repeat(k){const t=this.mats.get(k)?.map;if(t){t.wrapS=t.wrapT=T.RepeatWrapping;}}
  def(key,map,color=[1,1,1],albedo=.4,opts={}){this.mats.set(key,{map,color,albedo,...opts});return key;}
  cloth(key,source,dark,light,albedo=.3){this.def(key,tone(this.period[source],dark,light),[1,1,1],albedo);this.repeat(key);return key;}
  glow(key,color,power=1){const c=lin(color).multiplyScalar(power);this.def(key,null,[c.r,c.g,c.b],0,{glow:true});return key;}
  add(geo,key,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,uvScale=null){
    if(!this.groups.has(key))this.groups.set(key,{p:[],n:[],uv:[],i:[]});const g=this.groups.get(key),m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)),nm=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3(),base=g.p.length/3,a=geo.attributes;
    for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(m);g.p.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();g.n.push(v.x,v.y,v.z);g.uv.push((a.uv?.getX(i)??0)*(uvScale?.[0]??1),(a.uv?.getY(i)??0)*(uvScale?.[1]??1));}
    const flip=sx*sy*sz<0,n=geo.index?.count??a.position.count;for(let i=0;i<n;i+=3){const q=[0,1,2].map(k=>base+(geo.index?geo.index.getX(i+k):i+k));g.i.push(q[0],flip?q[2]:q[1],flip?q[1]:q[2]);}
  }
  box(x,y,z,w,h,d,key,ry=0,tile=0){const s=[w,h,d].map(v=>Math.max(1,Math.min(16,Math.ceil(v/.42)))),k=s.join()+(tile?`:${w}:${h}:${d}`:'');if(!this.boxes.has(k)){const g=new T.BoxGeometry(1,1,1,...s);if(tile){const uv=g.attributes.uv,n=g.attributes.normal,p=g.attributes.position;for(let i=0;i<uv.count;i++){const X=p.getX(i)*w,Y=p.getY(i)*h,Z=p.getZ(i)*d;if(Math.abs(n.getX(i))>.5)uv.setXY(i,Z/tile,Y/tile);else if(Math.abs(n.getY(i))>.5)uv.setXY(i,X/tile,Z/tile);else uv.setXY(i,X/tile,Y/tile);}}this.boxes.set(k,g);}this.add(this.boxes.get(k),key,x,y,z,w,h,d,0,ry);}
  soft(x,y,z,w,h,d,key,ry=0){this.add(this.unit.round,key,x,y,z,w,h,d,0,ry);}
  cyl(x,y,z,r,h,key,rx=0,ry=0,rz=0){this.add(this.unit.cyl,key,x,y,z,r,h,r,rx,ry,rz);}
  ball(x,y,z,w,h,d,key){this.add(this.unit.ball,key,x,y,z,w,h,d);}
  ring(x,y,z,r,key,rx=PI/2,ry=0,sz=1){this.add(this.unit.ring,key,x,y,z,r,r,r*sz,rx,ry);}
  lathe(x,y,z,profile,key,seg=16,s=1){this.add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),seg),key,x,y,z,s,s,s);}
  // A tiled rectangle facing dir, subdivided finely enough to carry soft light.
  sheet(face,at,a0,a1,b0,b1,key,tile=1,step=.30,whole=false){
    const w=Math.abs(a1-a0),h=Math.abs(b1-b0),nx=Math.max(1,Math.ceil(w/step)),ny=Math.max(1,Math.ceil(h/step)),p=[],n=[],uv=[],ix=[],N={floor:[0,1,0],ceiling:[0,-1,0],north:[0,0,1],south:[0,0,-1],west:[1,0,0],east:[-1,0,0]}[face];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const a=a0+(a1-a0)*i/nx,b=b0+(b1-b0)*j/ny;p.push(...(face==='floor'||face==='ceiling'?[a,at,b]:face==='north'||face==='south'?[a,b,at]:[at,b,a]));n.push(...N);uv.push(whole?i/nx:a/tile,whole?1-j/ny:(face==='floor'||face==='ceiling'?-b:b)/tile);
      if(i<nx&&j<ny){const q=j*(nx+1)+i,r=q+nx+1;ix.push(...(face==='floor'||face==='west'||face==='south'?[q,r,q+1,q+1,r,r+1]:[q,q+1,r,q+1,r+1,r]));}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);this.add(g,key);
  }
  wall(face,at,a0,a1,h,key,tile,holes=[]){ // holes: {c,w,y0,y1}
    const cuts=holes.slice().sort((a,b)=>a.c-b.c);let from=a0;for(const o of cuts){this.sheet(face,at,from,o.c-o.w/2,0,h,key,tile);if(o.y0>0)this.sheet(face,at,o.c-o.w/2,o.c+o.w/2,0,o.y0,key,tile);this.sheet(face,at,o.c-o.w/2,o.c+o.w/2,o.y1,h,key,tile);from=o.c+o.w/2;}this.sheet(face,at,from,a1,0,h,key,tile);
  }
  // On an x=const wall when alongZ, else on z=const. out points outdoors.
  window(at,c,w,y0,y1,alongZ,out,drape,rod=true){
    const P=(a,y,o,la,ly,lo,key)=>alongZ?this.box(at+out*o,y,c+a,lo,ly,la,key):this.box(c+a,y,at+out*o,la,ly,lo,key),h=y1-y0,m=(y0+y1)/2;
    for(const s of [-1,1])P(s*(w/2-.03),m,.09,.07,h,.20,'white');P(0,y1-.03,.09,w,.07,.20,'white');P(0,y0+.02,.05,w+.16,.06,.32,'white');P(0,y0+h*.56,.10,w,.055,.07,'white');
    const n=Math.max(2,Math.round(w/.55));for(let i=1;i<n;i++)P(-w/2+w*i/n,m,.10,.030,h,.045,'white');for(const f of [.28,.80])P(0,y0+h*f,.10,w,.026,.040,'white');
    for(const s of [-1,1])P(s*(w/2+.07),m,-.02,.12,h+.22,.05,'white');P(0,y1+.10,-.02,w+.30,.13,.07,'white');
    this.windows.push({p:alongZ?[at+out*.16,m,c]:[c,m,at+out*.16],u:alongZ?[0,0,w/2]:[w/2,0,0],v:[0,h/2,0],n:alongZ?[-out,0,0]:[0,0,-out]});
    if(drape){const top=y1+.26,H=top-.03,g=curtainMesh();for(const s of [-1,1]){const cc=c+s*(w/2+.16);this.add(g,drape,alongZ?at-out*.17:cc,H/2+.02,alongZ?cc:at-out*.17,1,H/2.8,1.05,0,alongZ?0:PI/2);const ry=.03+H*.52;this.add(this.unit.ring,'brass',alongZ?at-out*.18:cc,ry,alongZ?cc:at-out*.18,alongZ?.085:.21,alongZ?.21:.085,.30,PI/2);}
      if(rod){const L=w+1.1;alongZ?this.cyl(at-out*.13,top,c,.022,L,'brass',PI/2):this.cyl(c,top,at-out*.13,.022,L,'brass',0,0,PI/2);}}
  }
  panelling(face,at,a0,a1,h,base='wood',field='burl'){
    const f={north:1,south:-1,west:1,east:-1}[face],X=face==='north'||face==='south',B=(a,y,o,la,ly,lo,k)=>X?this.box(a,y,at+f*o,la,ly,lo,k):this.box(at+f*o,y,a,lo,ly,la,k),L=a1-a0,m=(a0+a1)/2,n=Math.max(1,Math.round(L/.80)),w=L/n;
    B(m,h/2,.012,L,h,.024,base);B(m,.09,.035,L,.18,.05,'dark');B(m,h,.045,L,.05,.09,base);B(m,h-.05,.03,L,.03,.05,'dark');
    const rows=h>1.6?[[.55,.58],[(h+1.0)/2,h-1.25]]:[[h/2+.05,h-.40]];
    for(let i=0;i<n;i++)for(const [y,ph] of rows){const c=a0+w*(i+.5);B(c,y,.030,w-.14,ph,.012,'dark');B(c,y,.040,w-.24,ph-.10,.016,field);for(const s of [-1,1]){B(c+s*(w-.17)/2,y,.040,.022,ph-.02,.022,base);B(c,y+s*(ph-.03)/2,.040,w-.15,.022,.022,base);}}
  }
  cornice(W,D,H,key='plaster'){for(const z of [-D/2,D/2]){const f=z<0?1:-1;this.box(0,H-.09,z+f*.05,W,.18,.10,key);this.box(0,H-.04,z+f*.12,W,.08,.16,key);this.box(0,H-.21,z+f*.03,W,.04,.06,'plasterShade');}for(const x of [-W/2,W/2]){const f=x<0?1:-1;this.box(x+f*.05,H-.09,0,.10,.18,D,key);this.box(x+f*.12,H-.04,0,.16,.08,D,key);this.box(x+f*.03,H-.21,0,.06,.04,D,'plasterShade');}}
  ceiling(W,D,H,bays=2){this.sheet('ceiling',H,-W/2,W/2,-D/2,D/2,'plaster',2,.35);for(let i=0;i<bays;i++){const w=W/bays-.7,c=-W/2+W*(i+.5)/bays,d=D-1.2;for(const s of [-1,1]){this.box(c,H-.02,s*d/2,w+.08,.045,.07,'plaster');this.box(c+s*w/2,H-.02,0,.07,.045,d,'plaster');}}}
  door(face,at,c,key='wood'){const X=face==='north'||face==='south',f={north:1,south:-1,west:1,east:-1}[face],B=(a,y,o,la,ly,lo,k)=>X?this.box(c+a,y,at+f*o,la,ly,lo,k):this.box(at+f*o,y,c+a,lo,ly,la,k);
    B(0,1.13,.04,1.04,2.26,.07,key);for(const [y,h] of [[.52,.66],[1.62,1.02]])for(const s of [-1,1]){B(s*.23,y,.078,.37,h,.012,'dark');B(s*.23,y,.088,.29,h-.08,.014,'burl');}for(const s of [-1,1])B(s*.60,1.18,.05,.15,2.36,.11,key);B(0,2.42,.06,1.40,.16,.13,key);B(0,2.52,.08,1.50,.05,.18,'dark');X?this.ball(c+.44,1.02,at+f*.13,.032,.032,.032,'brass'):this.ball(at+f*.13,1.02,c+.44,.032,.032,.032,'brass');}
  picture(face,at,c,y,w,h,key){const X=face==='north'||face==='south',f={north:1,south:-1,west:1,east:-1}[face],B=(a,yy,o,la,ly,lo,k)=>X?this.box(c+a,y+yy,at+f*o,la,ly,lo,k):this.box(at+f*o,y+yy,c+a,lo,ly,la,k);
    B(0,0,.025,w+.16,h+.16,.04,'dark');for(const s of [-1,1]){B(s*(w/2+.05),0,.055,.10,h+.20,.05,'gilt');B(0,s*(h/2+.05),.055,w+.20,.10,.05,'gilt');B(s*(w/2+.008),0,.075,.018,h+.02,.03,'brass');B(0,s*(h/2+.008),.075,w+.02,.018,.03,'brass');}
    const flip=face==='south'||face==='west';this.sheet(face,at+f*.062,flip?c+w/2:c-w/2,flip?c-w/2:c+w/2,y+h/2,y-h/2,key,1,.4,true);}
  model(id,x,z,yaw,sx,sy,sz,y=0){const d=this.art.models?.[id];if(!d)return;const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,yaw,0)),new T.Vector3(sx,sy,sz));for(const {s,g} of d.slots){let i=MODEL_DATA[id].mats.findIndex(q=>s.slot===q.name||s.m==='pm_'+(q.ref||id)+'_'+q.name);i=i<0?0:i;const key=`cc0:${id}:${i}`;if(!this.mats.has(key))this.def(key,d.materials[i]?.map??null,[1.12,1.12,1.12],.45);this.add(g,key,x,y,z,sx,sy,sz,0,yaw);}}
  seat(x,z,yaw,key='leather'){const c=Math.cos(yaw),s=Math.sin(yaw),P=(a,b)=>[x+a*c+b*s,z-a*s+b*c];
    for(const [a,b] of [[-.21,.20],[.21,.20],[-.19,-.21],[.19,-.21]]){const [X,Z]=P(a,b);this.lathe(X,0,Z,[[.018,0],[.024,.05],[.018,.16],[.028,.34],[.030,.43]],'wood',8);}
    let q=P(0,0);this.box(q[0],.43,q[1],.50,.06,.47,'wood',yaw);this.soft(q[0],.485,q[1],.48,.085,.45,key,yaw);for(const a of [-.21,.21]){q=P(a,-.225);this.box(q[0],.76,q[1],.042,.66,.035,'wood',yaw);}q=P(0,-.23);this.box(q[0],1.07,q[1],.50,.075,.042,'wood',yaw);this.soft(q[0],.83,q[1],.35,.36,.05,key,yaw);q=P(0,-.23);this.ball(q[0],1.12,q[1],.05,.028,.018,'brass');}
  candle(x,y,z,h=.20,lit=true){this.cyl(x,y+h/2,z,.011,h,'white');if(lit)this.ball(x,y+h+.018,z,.007,.019,.007,'flame');}
  lamp(x,y,z,power,color=[1,.68,.34],o={}){this.lamps.push({at:[x,y,z],color,power,softening:o.soft??.18,min:o.min??.10});}
  tableLamp(x,y,z,power=.34,s=1){this.lathe(x,y,z,[[.085,0],[.085,.015],[.03,.035],[.022,.10],[.055,.17],[.035,.25],[.012,.29],[.012,.36]].map(([r,h])=>[r*s,h*s]),'brass',16);this.add(new T.CylinderGeometry(.09*s,.185*s,.20*s,24,1,true),'shade',x,y+.42*s,z);this.lamp(x,y+.44*s,z,power,[1,.68,.34],{min:.20});}
  chandelier(x,y,z,r,arms,power,drop){this.cyl(x,y+drop/2+.1,z,.014,drop,'brass');this.lathe(x,y-.18,z,[[.004,0],[.05,.03],[.03,.08],[.075,.15],[.10,.22],[.05,.30],[.03,.40]],'brass',16);const arm=new T.TubeGeometry(new T.CatmullRomCurve3([[.05,0],[.35,-.16],[.75,-.10],[1,.05]].map(([a,b])=>new T.Vector3(a*r,b*r*.8,0))),12,.013,6);
    for(let i=0;i<arms;i++){const a=i/arms*PI*2,X=x+r*Math.cos(a),Z=z-r*Math.sin(a);this.add(arm,'brass',x,y,z,1,1,1,0,a);this.lathe(X,y+.04*r+.0,Z,[[.004,0],[.05,.018],[.052,.026],[.018,.030]],'brass',12);this.candle(X,y+.04*r+.025,Z,.10);}
    for(let i=0;i<4;i++){const a=(i+.5)/4*PI*2;this.lamp(x+r*.8*Math.cos(a),y+.30,z+r*.8*Math.sin(a),power/4,[1,.76,.46],{soft:.3,min:.05});}}
  fireplace(face,at,c,lit){const X=face==='north'||face==='south',f={north:1,south:-1,west:1,east:-1}[face],B=(a,y,o,la,ly,lo,k,t)=>X?this.box(c+a,y,at+f*o,la,ly,lo,k,0,t):this.box(at+f*o,y,c+a,lo,ly,la,k,0,t);
    B(0,.44,.05,1.0,.88,.10,'black');B(0,.05,.45,1.9,.10,.90,'marble',.9);for(const s of [-1,1]){B(s*.66,.56,.14,.30,1.02,.28,'marble',.9);B(s*.66,.60,.29,.18,.74,.03,'plaster');B(s*.66,.15,.30,.34,.12,.10,'marble',.9);B(s*.66,1.02,.29,.34,.07,.10,'marble',.9);B(s*.495,.50,.10,.04,.84,.20,'brass');}
    B(0,.98,.14,1.62,.24,.28,'marble',.9);B(0,.98,.285,.80,.14,.03,'plaster');B(0,1.12,.20,1.80,.05,.42,'marble',.9);B(0,1.165,.21,1.94,.045,.48,'marble',.9);
    for(const [a,y,r] of [[-.18,.20,.06],[.12,.19,.055],[-.02,.29,.05]])X?this.cyl(c+a,y,at+f*.16,r,.44,'dark',0,0,PI/2+a*.6):this.cyl(at+f*.16,y,c+a,r,.44,'dark',PI/2+a*.6);
    for(let i=-4;i<=4;i++)B(i*.10,.20,.30,.014,.24,.014,'black');B(0,.31,.30,.90,.018,.02,'brass');
    if(lit){for(let i=0;i<9;i++){const a=(i-4)*.075,h=.07+.10*Math.abs(Math.sin(i*2.3));X?this.ball(c+a,.26+h*.6,at+f*.17,.028,h,.022,'flame'):this.ball(at+f*.17,.26+h*.6,c+a,.022,h,.028,'flame');}const q=o=>X?[c+o,.34,at+f*.38]:[at+f*.38,.34,c+o];for(const o of [-.2,.2])this.lamp(...q(o),lit,[1,.46,.16],{soft:.12,min:.05});}}
  bookcase(face,at,c,w,h){const X=face==='north'||face==='south',f={north:1,south:-1,west:1,east:-1}[face],B=(a,y,o,la,ly,lo,k)=>X?this.box(c+a,y,at+f*o,la,ly,lo,k):this.box(at+f*o,y,c+a,lo,ly,la,k);
    B(0,h/2,.02,w,h,.04,'dark');for(const s of [-1,1]){B(s*(w/2-.03),h/2,.19,.06,h,.38,'wood');B(s*(w/2-.03),h/2,.385,.10,h-.1,.02,'dark');}B(0,h+.03,.21,w+.14,.08,.46,'wood');B(0,h+.09,.23,w+.22,.05,.52,'dark');B(0,.10,.20,w,.20,.42,'wood');
    const n=Math.round((h-.3)/.36);for(let r=0;r<n;r++){const y=.22+r*(h-.24)/n,H=(h-.24)/n;B(0,y,.19,w-.1,.032,.36,'wood');let a=-w/2+.075;while(a<w/2-.13){const bw=.034+this.rng()*.034,bh=H*(.62+this.rng()*.22),u=Math.floor(this.rng()*6)/6,g=new T.BoxGeometry(1,1,1),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,u+uv.getX(i)/6,uv.getY(i));if(this.rng()>.05)X?this.add(g,'books',c+a+bw/2,y+.016+bh/2,at+f*.22,bw-.003,bh,.22):this.add(g,'books',at+f*.22,y+.016+bh/2,c+a+bw/2,.22,bh,bw-.003);a+=bw;}}}
  plant(x,y,z,s=1){this.lathe(x,y,z,[[.10,0],[.13,.03],[.17,.22],[.19,.25],[.17,.27]].map(([a,b])=>[a*s,b*s]),'china',16);const leaf=new T.PlaneGeometry(.09,.95,1,6),p=leaf.attributes.position;for(let i=0;i<p.count;i++){const v=(p.getY(i)+.475)/.95;p.setZ(i,v*v*.42);p.setX(i,p.getX(i)*(1-.75*Math.abs(v-.35)));p.setY(i,v*.80-.32*v*v);}leaf.computeVertexNormals();for(let i=0;i<13;i++)this.add(leaf,'leaf',x,y+.24*s,z,s,s*(.75+.4*this.rng()),s*(.6+.7*this.rng()),0,i*2.4,0);}
  backdrop(im,x,y,z,w,h,ry,dim=1){const span=3,map=plain(im);if(map){map.wrapS=T.MirroredRepeatWrapping;map.repeat.set(span,1);map.offset.x=-1;}const m=new T.Mesh(new T.PlaneGeometry(w*span,h),new T.MeshBasicMaterial({map,color:im?new T.Color(dim,dim,dim*1.04):lin('#96a890')}));m.position.set(x,y,z);m.rotation.y=ry;m.name='backdrop';this.live.add(m);return m;}
  shell(W,D,H,wallKey,tile,holes={},floor='parquet',ftile=1.45,panel=1.0){this.sheet('floor',0,-W/2,W/2,-D/2,D/2,floor,ftile,.24);this.ceiling(W,D,H);for(const [f,at,L] of [['north',-D/2,W],['south',D/2,W],['west',-W/2,D],['east',W/2,D]]){this.wall(f,at,-L/2,L/2,H,wallKey,tile,holes[f]??[]);if(panel)for(const [a,b] of this.runs(-L/2,L/2,(holes[f]??[]).filter(o=>o.y0<panel)))this.panelling(f,at,a,b,panel);}this.cornice(W,D,H);}
  runs(a,b,holes){const out=[];let f=a;for(const o of holes.slice().sort((p,q)=>p.c-q.c)){if(o.c-o.w/2-f>.1)out.push([f,o.c-o.w/2]);f=o.c+o.w/2;}if(b-f>.1)out.push([f,b]);return out;}
  rug(x,z,w,d,key='rug'){const y=.012;this.sheet('floor',y,x-w/2,x+w/2,z-d/2,z+d/2,key,1,.22,true);}
}
function common(k,night){k.glow('flame',night?'#ffd98f':'#ffe7b4',night?1.5:1.0);k.glow('shade','#f3cf93',night?1.0:.72);k.def('leaf',null,lin('#3f6030').toArray(),.15);k.def('portrait',plain(k.art.portrait),[1.25,1.2,1.1],.15);k.def('landscape',plain(k.art.landscape),[1.15,1.1,1],.2);k.cloth('sepia','rug','#2a1b12','#8c6a48');}
function hall(k,night){
  common(k,night);const W=9.4,D=10.4,H=5.2;k.cloth('wallpaper','damask','#7c4735','#c4866a',.32);k.cloth('drape','brocade','#451d1d','#a4684a');k.cloth('runner','rug','#4a1516','#c59a62');
  const win=[{c:-2.4,w:1.5,y0:1.1,y1:4.0},{c:1.7,w:1.5,y0:1.1,y1:4.0}];
  k.sheet('floor',0,-W/2,W/2,-D/2,D/2,'checker',1.3,.26);k.ceiling(W,D,H,2);k.wall('north',-D/2,-W/2,W/2,H,'wallpaper',.9);k.wall('south',D/2,-W/2,W/2,H,'wallpaper',.9);k.wall('west',-W/2,-D/2,D/2,H,'wallpaper',.9);k.wall('east',W/2,-D/2,D/2,H,'wallpaper',.9,win);
  k.panelling('north',-D/2,-W/2,W/2,2.5,'oakDark','oak');k.panelling('south',D/2,-W/2,W/2,2.5,'oakDark','oak');k.panelling('west',-W/2,-D/2,D/2,2.5,'oakDark','oak');for(const [a,b] of k.runs(-D/2,D/2,win))k.panelling('east',W/2,a,b,2.5,'oakDark','oak');k.cornice(W,D,H);
  for(const o of win)k.window(W/2,o.c,o.w,o.y0,o.y1,true,1,'drape');
  // Staircase rising along the north wall to a gallery, with turned balusters and a runner.
  const steps=15,rise=.185,go=.285,x0=4.0,sz=-4.35,sw=1.5;
  for(let i=0;i<steps;i++){const x=x0-i*go,y=(i+1)*rise;k.box(x,y/2,sz,go+.02,y,sw,'oakDark');k.box(x+.01,y+.012,sz,go+.05,.034,sw+.06,'oak');k.box(x,y+.034,sz,go+.045,.012,.84,'runner');
    for(const q of [.25,.75]){const bx=x+go/2-q*go;k.lathe(bx,y+.02,sz+sw/2-.03,[[.020,0],[.026,.05],[.014,.12],[.028,.28],[.014,.46],[.022,.60],[.016,.80]],'white',8);}}
  const len=Math.hypot(steps*go,steps*rise),ang=Math.atan2(steps*rise,-steps*go);k.add(k.unit.round,'oakDark',x0-steps*go/2+.14,steps*rise/2+.93,sz+sw/2-.03,len+.1,.075,.085,0,0,ang);
  for(const [x,y] of [[x0+.26,0],[x0-steps*go-.02,steps*rise]]){k.box(x,y+.58,sz+sw/2-.03,.15,1.16,.15,'oakDark');k.ball(x,y+1.24,sz+sw/2-.03,.095,.095,.095,'oakDark');}
  const gy=steps*rise;k.box(-W/2+2.35-1.15,gy-.09,sz,2.6,.20,sw+.1,'oakDark');for(let x=-W/2+.12;x<x0-steps*go-.1;x+=.145)k.lathe(x,gy+.02,sz+sw/2-.03,[[.020,0],[.026,.05],[.014,.12],[.028,.28],[.014,.46],[.022,.60],[.016,.86]],'white',8);k.box((-W/2+x0-steps*go)/2,gy+.92,sz+sw/2-.03,x0-steps*go+W/2,.07,.09,'oakDark');
  k.door('north',-D/2+.0,-3.2,'oakDark');
  k.fireplace('west',-W/2,.4,night?.62:.18);k.picture('west',-W/2,.4,2.55,1.15,1.40,'portrait');k.model('candelabra',-W/2+.22,-.25,PI/2,.7,.7,.7,1.19);k.model('candelabra',-W/2+.22,1.05,PI/2,.7,.7,.7,1.19);
  k.picture('west',-W/2,-2.5,2.9,1.5,1.1,'landscape');k.picture('west',-W/2,3.2,2.9,1.5,1.1,'landscape');k.picture('south',D/2,2.9,2.9,1.0,1.2,'portrait');
  // Front door with fanlight.
  k.door('south',D/2,-.62,'oak');k.door('south',D/2,.62,'oak');k.box(0,2.72,D/2-.07,2.7,.16,.14,'oakDark');k.sheet('south',D/2-.03,-1.15,1.15,2.80,3.35,night?'night':'fan',1,.4);
  // Long-case clock, hall table, umbrella stand, chairs, rug.
  const cx=3.95,cz=4.25;k.box(cx,.25,cz,.52,.50,.32,'burl');k.box(cx,1.12,cz,.36,1.26,.24,'wood');k.box(cx,1.12,cz-.125,.20,.98,.01,'dark');k.box(cx,2.02,cz,.52,.56,.32,'burl');k.box(cx,2.35,cz,.60,.07,.38,'wood');k.ball(cx,2.44,cz,.05,.06,.05,'brass');k.cyl(cx,2.03,cz-.165,.19,.012,'white',PI/2);k.ring(cx,2.03,cz-.172,.195,'brass',0);for(const [a,l] of [[.7,.11],[2.4,.16]])k.box(cx+Math.sin(a)*l/2,2.03+Math.cos(a)*l/2,cz-.176,.010,l,.004,'black');
  k.box(3.95,.78,-.35,.55,.05,1.5,'burl');for(const z of [-1,.3])for(const x of [3.75,4.15])k.lathe(x,0,z,[[.03,0],[.04,.05],[.025,.3],[.045,.62],[.05,.76]],'wood',10);k.box(3.95,.70,-.35,.50,.10,1.42,'wood');k.model('bust',4.0,-.35,-PI/2,.9,.9,.9,.805);k.plant(4.0,.80,.22,.62);
  k.seat(-3.9,4.2,2.4,'runner');k.seat(-2.7,4.65,PI,'runner');k.rug(-.2,1.0,4.2,5.6,'runner');k.chandelier(-.2,3.35,.8,.78,8,night?3.4:.7,1.6);
  if(!night){k.box(1.55,.24,3.9,.70,.46,.32,'leather',.35);k.box(1.55,.24,3.9,.715,.05,.335,'brass',.35);k.box(1.15,.17,4.25,.48,.34,.24,'greenLeather',-.2);}
  return {W,D,H,back:[W/2+4.6,2.6,0,16,6.6,-PI/2]};
}
function dining(k,night){
  common(k,night);const W=7.4,D=9.0,H=3.9;k.cloth('wallpaper','damask','#4d1216','#9a3a35',.16);k.cloth('drape','brocade','#3d0f14','#a2604a');k.cloth('chairRed','velvetO','#3a0c10','#8e2e30');
  const win=[{c:-2.1,w:1.35,y0:.95,y1:3.1},{c:2.1,w:1.35,y0:.95,y1:3.1}];k.shell(W,D,H,'wallpaper',.8,{east:win});for(const o of win)k.window(W/2,o.c,o.w,o.y0,o.y1,true,1,'drape');
  k.rug(0,0,4.6,7.0);k.box(0,.735,0,1.32,.035,5.0,'white');const drop=.36;for(const s of [-1,1]){k.box(s*.665,.735-drop/2,0,.014,drop,5.02,'linen',0,.5);k.box(0,.735-drop/2,s*2.505,1.33,drop,.014,'linen',0,.5);}for(const z of [-1.7,1.7])for(const x of [-.42,.42])k.lathe(x,0,z,[[.05,0],[.07,.06],[.045,.2],[.07,.5],[.07,.72]],'wood',12);
  const place=(x,z,r)=>{const c=Math.cos(r),s=Math.sin(r),P=(a,b)=>[x+a*c+b*s,z-a*s+b*c];k.lathe(x,.753,z,[[0,.004],[.085,.004],[.13,.016],[.132,.019],[.085,.009],[0,.009]],'china',24);k.ring(x,.7705,z,.122,'giltPlate',PI/2,0,.10);k.lathe(x,.762,z,[[0,.004],[.06,.004],[.095,.013],[.096,.016],[0,.008]],'china',20);for(const [a,w] of [[-.17,.014],[-.195,.012],[.165,.013],[.19,.011]]){const [X,Z]=P(a,0);k.box(X,.756,Z,w,.004,.19,'silver',r);}
    for(const [a,b,q] of [[.15,-.17,1],[.23,-.14,.82]]){const [X,Z]=P(a,b);k.lathe(X,.753,Z,[[.032,0],[.030,.004],[.004,.010],[.004,.075],[.022,.095],[.034,.13],[.031,.165],[.029,.165],[.031,.13],[.018,.10]].map(([u,v])=>[u*q,v*q]),'glass',14);}k.lathe(x,.772,z,[[.045,0],[.03,.05],[.004,.095]],'linen',6);};
  k.def('silver',null,lin('#d9d6cc').toArray(),.6);k.def('glass',null,lin('#e9efe9').toArray(),.6);k.def('giltPlate',null,lin('#c9a050').toArray(),.4);
  for(const s of [-1,1])for(const z of [-1.55,-.52,.52,1.55]){place(s*.44,z,s>0?PI/2:-PI/2);if(!(s>0&&z===.52))k.seat(s*1.02,z,s>0?-PI/2:PI/2,'chairRed');}place(0,-2.24,PI);place(0,2.24,0);k.seat(0,-2.86,0,'chairRed');k.seat(0,2.86,PI,'chairRed');
  for(const z of [-1.05,1.05]){k.model('candelabra',0,z,PI/2,1.15,1.15,1.15,.753);for(const o of [-.16,0,.16])k.lamp(o*.7,1.42,z+o,.22,[1,.70,.36],{soft:.10,min:.06});}
  k.lathe(0,.753,0,[[.06,0],[.075,.01],[.03,.04],[.045,.09],[.17,.15],[.20,.19],[.19,.19],[.04,.12]],'silver',24);for(let i=0;i<26;i++){const a=i*2.4,r=.17*Math.sqrt(i/26);k.ball(Math.cos(a)*r,.93+.10*(1-r/.17)+.02*Math.sin(i*5),Math.sin(a)*r,.042,.038,.042,['rose','rosePale','leaf'][i%3]);}k.def('rose',null,lin('#8e2636').toArray(),.2);k.def('rosePale',null,lin('#e7b9a8').toArray(),.5);
  k.fireplace('west',-W/2,0,.62);k.picture('west',-W/2,0,2.20,1.0,1.22,'portrait');k.model('candelabra',-W/2+.22,-.62,PI/2,.6,.6,.6,1.19);k.model('candelabra',-W/2+.22,.62,PI/2,.6,.6,.6,1.19);
  k.box(0,.48,-D/2+.32,2.3,.82,.52,'wood');k.box(0,.91,-D/2+.33,2.4,.045,.58,'burl');for(const x of [-.76,0,.76]){k.box(x,.50,-D/2+.585,.68,.62,.012,'burl');k.ball(x+.24,.55,-D/2+.60,.016,.016,.016,'brass');}
  k.model('teapot',-.75,-D/2+.32,.4,1.3,1.3,1.3,.933);for(const x of [-.35,.35]){k.lathe(x,.933,-D/2+.30,[[.05,0],[.075,.03],[.08,.12],[.03,.20],[.026,.27],[.036,.285]],'glass',16);}k.lathe(.8,.933,-D/2+.32,[[.05,0],[.16,.02],[.19,.05],[.18,.05],[.05,.02]],'silver',24);k.tableLamp(1.05,.933,-D/2+.30,.16,.8);k.picture('north',-D/2,0,2.25,1.7,1.25,'landscape');k.door('south',D/2,-1.6);k.picture('south',D/2,1.3,2.2,.9,1.08,'portrait');k.door('west',-W/2,-3.4);
  k.chandelier(0,2.55,0,.62,8,.95,1.0);return {W,D,H,back:[W/2+4.2,2.2,0,15,6,-PI/2]};
}
function study(k,night){
  common(k,night);const W=6.2,D=6.4,H=3.5;k.cloth('wallpaper','damask','#1f3038','#4a6470',.15);k.cloth('drape','brocade','#2b2a24','#8d7a52');k.cloth('rugBlue','rug','#182230','#a88a62');
  const win=[{c:-.9,w:1.9,y0:.85,y1:2.85}];k.shell(W,D,H,'wallpaper',.8,{east:win});k.window(W/2,-.9,1.9,.85,2.85,true,1,'drape');k.rug(.1,-.2,3.6,3.2,'rugBlue');
  k.bookcase('north',-D/2,-1.75,2.3,2.75);k.bookcase('north',-D/2,1.75,2.3,2.75);k.picture('north',-D/2,0,2.05,.82,1.0,'portrait');k.box(0,.46,-D/2+.24,1.05,.92,.42,'burl');k.model('bust',0,-D/2+.26,0,.8,.8,.8,.93);
  // Partners' desk with tooled leather top, turned at an angle to the window.
  const x=.55,z=-1.05;k.box(x,.755,z,1.95,.05,.98,'burl');k.soft(x,.785,z,1.55,.012,.66,'greenLeather');for(const s of [-1,1]){k.box(x+s*.68,.37,z,.52,.74,.88,'wood');for(let i=0;i<3;i++){k.box(x+s*.68,.17+i*.21,z+.445,.44,.17,.016,'burl');for(const q of [-.1,.1])k.ball(x+s*.68+q,.17+i*.21,z+.462,.013,.013,.013,'brass');}}k.box(x,.66,z,.86,.12,.86,'wood');
  k.soft(x-.05,.795,z+.12,.36,.012,.26,'white');k.box(x+.38,.80,z+.10,.24,.035,.32,'parcel',.2);k.def('parcel',null,lin('#cdbb93').toArray(),.5);k.cyl(x+.38,.822,z+.10,.022,.008,'wax');k.def('wax',null,lin('#8c1f1f').toArray(),.2);k.tableLamp(x-.72,.79,z-.18,.30);k.lathe(x+.70,.79,z-.22,[[.05,0],[.055,.02],[.035,.05],[.035,.06]],'brass',12);k.box(x+.18,.80,z-.26,.30,.035,.05,'brass');for(let i=0;i<4;i++)k.box(x-.42,.80+i*.028,z+.27,.25-.01*i,.026,.19,i%2?'leather':'greenLeather',i*.12);
  k.model('armchair',x,z-.80,0,.95,1.10,.95);k.seat(-.9,.75,2.5,'leather');k.model('armchair',2.15,1.9,-2.4,.91,1.1,.95);
  k.fireplace('west',-W/2,-.3,.34);k.picture('west',-W/2,-.3,2.1,1.35,1.0,'landscape');k.model('candelabra',-W/2+.22,-.92,PI/2,.55,.55,.55,1.19);k.lathe(-W/2+.22,1.19,.25,[[.09,0],[.10,.03],[.06,.10],[.12,.22],[.10,.30],[.04,.36]],'china',18);
  // Terrestrial globe.
  k.lathe(-2.2,0,2.1,[[.24,0],[.05,.06],[.04,.30],[.09,.42],[.03,.50],[.03,.58]],'wood',16);k.ball(-2.2,.86,2.1,.27,.27,.27,'globe');k.ring(-2.2,.86,2.1,.31,'brass',PI/2);k.ring(-2.2,.86,2.1,.30,'brass',0);k.def('globe',texture((g,w,h)=>{const r=random(5);g.fillStyle='#8fa79a';g.fillRect(0,0,w,h);for(let i=0;i<9;i++){let X=r()*w,Y=h*(.2+r()*.6);g.fillStyle=['#c9b384','#b99b6a','#c7a57c'][i%3];g.beginPath();for(let q=0;q<14;q++){const a=q/14*7,R=22+r()*34;g.lineTo(X+Math.cos(a)*R*1.4,Y+Math.sin(a)*R);}g.fill();g.strokeStyle='#5d4a30';g.stroke();}g.strokeStyle='#50605a88';for(let i=0;i<12;i++){g.beginPath();g.moveTo(i*w/12,0);g.lineTo(i*w/12,h);g.stroke();}},512,256),[1,1,1],.35);
  k.door('south',D/2,-1.5);k.picture('south',D/2,.9,2.05,1.35,1.0,'landscape');k.chandelier(0,2.60,0,.42,6,.42,.6);return {W,D,H,back:[W/2+4.2,2.1,-.9,14,5.6,-PI/2]};
}
function drawing(k,night){
  common(k,night);const W=8.6,D=7.8,H=3.8;k.cloth('wallpaper','damask','#8f8a66','#cdc6a0',.45);k.cloth('drape','brocade','#7a5b3a','#d6bb86');k.cloth('rugPale','rug','#4d5d58','#d9c49c');k.cloth('silk','brocade','#6b7f77','#b9c7b6');
  const win=[{c:-2.3,w:1.5,y0:.55,y1:3.05},{c:0,w:1.5,y0:.55,y1:3.05},{c:2.3,w:1.5,y0:.55,y1:3.05}];k.shell(W,D,H,'wallpaper',.85,{east:win},'parquet',1.45,.9);for(const o of win)k.window(W/2,o.c,o.w,o.y0,o.y1,true,1,'drape');k.rug(-.2,0,4.8,4.4,'rugPale');
  k.fireplace('north',-D/2,0,night?.66:.12);k.box(0,2.18,-D/2+.04,1.56,1.52,.05,'gilt');k.box(0,2.18,-D/2+.075,1.36,1.32,.02,'mirror');k.def('mirror',null,lin(night?'#5a4a34':'#a9aa98').toArray(),.6);for(const x of [-.72,.72])k.model('candelabra',x,-D/2+.22,0,.62,.62,.62,1.19);k.box(0,1.33,-D/2+.22,.24,.26,.13,'marble',0,.9);k.cyl(0,1.35,-D/2+.29,.08,.01,'white',PI/2);
  k.model('canape',-2.15,.15,PI/2,1.05,1.25,1.1);k.model('armchair',-.95,-1.75,.65,.92,1.1,.95);k.model('armchair',.95,-1.75,-.65,.92,1.1,.95);k.model('tilttop',-.55,.15,.2,.55,.70,.55);k.model('saucer',-.45,.10,0,1,1,1,.70);k.model('cup',-.45,.10,.5,1,1,1,.705);k.model('teapot',-.66,.22,2.1,1,1,1,.70);
  if(!night)for(const [x,z,r] of [[-.62,-.02,.3],[-.50,.30,-.2],[-.38,.24,.7]])k.box(x,.703,z,.20,.004,.28,'white',r);
  // Grand piano by the garden windows.
  const s=new T.Shape();s.moveTo(-.75,0);s.lineTo(.75,0);s.lineTo(.75,.55);s.bezierCurveTo(.75,1.05,.30,1.0,.22,1.45);s.bezierCurveTo(.14,1.95,-.75,2.05,-.75,1.35);s.lineTo(-.75,0);const body=new T.ExtrudeGeometry(s,{depth:.28,bevelEnabled:false,curveSegments:14});k.add(body,'ebony',2.55,.98,-2.15,1,1,1,PI/2,-.35);k.def('ebony',null,lin('#1b1613').toArray(),.05);
  {const c=Math.cos(-.35),q=Math.sin(-.35),P=(a,b)=>[2.55+a*c+b*q,-2.15-a*q+b*c];for(const [a,b] of [[-.6,.15],[.6,.15],[-.35,1.6]]){const [X,Z]=P(a,b);k.lathe(X,0,Z,[[.03,0],[.04,.08],[.055,.6],[.07,.70]],'ebony',10);}let p=P(0,-.10);k.box(p[0],.80,p[1],1.42,.06,.22,'ebony',-.35);p=P(0,-.11);k.box(p[0],.838,p[1],1.24,.018,.15,'china',-.35);for(let i=0;i<30;i++)if(![2,6].includes(i%7)){p=P(-.60+i*.041,-.085);k.box(p[0],.853,p[1],.016,.018,.09,'black',-.35);}p=P(0,.12);k.box(p[0],1.16,p[1],.70,.32,.02,'ebony',-.35);p=P(0,.10);k.box(p[0],1.14,p[1],.42,.26,.006,'white',-.35);p=P(0,-.62);k.box(p[0],.50,p[1],.66,.08,.34,'ebony',-.35);k.soft(p[0],.555,p[1],.64,.07,.33,'silk',-.35);for(const a of [-.27,.27]){p=P(a,-.62);k.cyl(p[0],.24,p[1],.03,.48,'ebony');}}
  k.tableLamp(-3.75,.72,-1.75,night?.55:.12,1.15);k.cyl(-3.75,.70,-1.75,.30,.035,'burl');k.lathe(-3.75,0,-1.75,[[.20,0],[.04,.05],[.035,.4],[.06,.55],[.03,.69]],'wood',14);k.tableLamp(3.55,.72,3.05,night?.45:.08,1.1);k.cyl(3.55,.70,3.05,.30,.035,'burl');k.lathe(3.55,0,3.05,[[.20,0],[.04,.05],[.035,.4],[.06,.55],[.03,.69]],'wood',14);
  k.picture('west',-W/2,.15,2.25,1.8,1.3,'landscape');k.picture('west',-W/2,-2.6,2.2,.85,1.0,'portrait');k.picture('west',-W/2,2.75,2.2,.85,1.0,'portrait');k.door('south',D/2,-2.4);k.picture('south',D/2,.9,2.2,1.6,1.15,'landscape');k.plant(-3.7,.0,3.2,1.3);k.plant(3.75,0,-3.25,1.2);k.seat(1.9,3.35,PI+.2,'silk');k.seat(.4,3.45,PI-.1,'silk');
  k.chandelier(-.2,2.75,.1,.55,8,night?.75:.22,.8);return {W,D,H,back:[W/2+4.4,2.0,0,16,6,-PI/2]};
}
function terrace(k){
  common(k,false);k.sheet('floor',0,-9,9,-3.2,3.2,'flags',1.6,.35);k.sheet('floor',-.55,-14,14,-16,-3.2,'lawn',.9,.7);k.sheet('floor',-.54,-1.6,1.6,-16,-3.2,'gravel',1.4,.5);
  // Balustrade with a central flight down to the garden.
  for(const [a,b] of [[-9,-1.7],[1.7,9]]){const m=(a+b)/2,L=b-a;k.box(m,.08,-3.05,L,.16,.36,'stone',0,.9);k.box(m,.86,-3.05,L,.12,.38,'stone',0,.9);k.box(m,-.28,-3.25,L,.56,.10,'stone',0,.9);for(let x=a+.35;x<b-.2;x+=.30)k.lathe(x,.15,-3.05,[[.07,0],[.075,.04],[.04,.10],[.085,.27],[.05,.46],[.07,.60],[.075,.65]],'stone',10);for(let x=a;x<=b+.01;x+=L/3){k.box(x,.47,-3.05,.42,.94,.46,'stone',0,.9);k.box(x,.96,-3.05,.52,.08,.56,'stone',0,.9);}}
  for(const x of [-1.7,1.7]){k.lathe(x,1.0,-3.05,[[.13,0],[.15,.04],[.05,.10],[.07,.15],[.24,.32],[.27,.48],[.31,.52],[.27,.54],[.10,.50]],'stone',22);for(let i=0;i<46;i++){const a=i*2.4,r=.30*Math.sqrt(i/46);k.ball(x+Math.cos(a)*r,1.60+.17*(1-r/.3)+.03*Math.sin(i*7),-3.05+Math.sin(a)*r,.065,.055,.065,['leafy','leafy','bloom'][i%3]);}}
  k.def('leafy',null,lin('#5b7a3a').toArray(),.18);k.def('bloom',null,lin('#d9808a').toArray(),.4);
  for(let i=0;i<3;i++)k.box(0,-.09-i*.18,-3.30-i*.30,3.0,.18,.34,'stone',0,.9);
  // Clipped parterre and yews.
  const hedge=(x,y,z,w,h,d)=>k.box(x,y,z,w,h,d,'yew',0,.8);for(const s of [-1,1]){hedge(s*3.4,-.25,-5.2,2.6,.55,.35);hedge(s*3.4,-.25,-8.6,2.6,.55,.35);hedge(s*2.2,-.25,-6.9,.35,.55,3.7);hedge(s*4.6,-.25,-6.9,.35,.55,3.7);for(const z of [-5.2,-8.6,-12]){k.add(new T.ConeGeometry(.52,2.1,18,8),'yew',s*2.15,.55,z,1,1,1,0,0,0,[4,3]);}hedge(s*8.3,.35,-9,.8,1.8,11);for(let i=0;i<26;i++)k.ball(s*(2.7+(i*.618%1)*1.5),-.30+.10*Math.sin(i*3),-5.6-(i*.377%1)*2.6,.13,.12,.13,i%4?'bloom':'leafy');}
  k.lathe(0,-.55,-9.2,[[1.1,0],[1.1,.35],[1.0,.35],[1.0,.12],[.2,.12],[.16,.75],[.55,.95],[.6,1.02],[.1,.98],[.08,1.35],[.28,1.45],[.02,1.46]],'stone',30);
  // The house behind: ashlar, quoins, French windows, wisteria.
  k.wall('south',3.2,-9,9,6.4,'ashlar',1.5,[-5,-2.5,0,2.5,5].map(c=>({c,w:1.25,y0:0,y1:2.75})));k.def('ashlar',texture((g,w,h)=>{const r=random(9);g.fillStyle='#c9b48c';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=-1;x<3;x++){const c=188+r()*26;g.fillStyle=`rgb(${c},${c*.90},${c*.70})`;g.fillRect(x*w/2+(y%2)*w/4+1.5,y*h/4+1.5,w/2-3,h/4-3);}for(let i=0;i<9000;i++){g.fillStyle=r()<.5?'rgba(60,44,20,.07)':'rgba(255,248,224,.08)';g.fillRect(r()*w,r()*h,2,2);}},512,512),[1,1,1],.5);k.repeat('ashlar');
  for(const c of [-5,-2.5,0,2.5,5]){k.sheet('south',3.42,c-.62,c+.62,0,2.75,'pane',1,.5);for(const x of [-.6,-.03,.03,.6])k.box(c+x,1.37,3.36,.055,2.74,.05,'white');for(const y of [.06,.55,1.1,1.65,2.2,2.70])k.box(c,y,3.36,1.22,.035,.04,'white');for(const s of [-1,1])k.box(c+s*.74,1.45,3.17,.20,2.9,.10,'stone',0,.9);k.box(c,2.95,3.15,1.75,.22,.16,'stone',0,.9);k.box(c,3.09,3.10,1.95,.07,.26,'stone',0,.9);}k.def('pane',null,lin('#3b423e').toArray(),.1);
  k.box(0,.12,3.14,18,.24,.10,'stone',0,.9);for(let i=0;i<240;i++){const x=-9+18*((i*.618)%1),d=((i*.377)%1);k.ball(x,3.35+.35*Math.sin(x*1.3)-d*.55,3.08-.08*((i*.21)%1),.07,.13+.05*d,.06,i%3?'wist':'leafy');}k.def('wist',null,lin('#9a88b8').toArray(),.3);
  // Garden bench and table.
  for(const x of [-3.7,-2.3])k.box(x,.24,1.9,.10,.48,.50,'stone',0,.9);k.box(-3,.50,1.9,1.7,.07,.52,'stone',0,.9);k.cyl(3.0,.72,1.3,.42,.03,'white');k.lathe(3.0,0,1.3,[[.22,0],[.03,.05],[.03,.70]],'white',14);k.model('teapot',3.05,1.25,1,1,1,1,.735);k.model('cup',2.85,1.45,1,1,1,1,.74);k.seat(3.75,1.5,-1.4,'silkT');k.seat(2.3,1.0,1.2,'silkT');k.cloth('silkT','brocade','#73827a','#c9d2c0');
  return {W:18,D:6.4,H:20,outdoor:true,back:[0,3.1,-17,42,14.2,0]};
}
export const SETS={
  hall_day:{build:hall,night:false,sun:[1.25,.92,.30],sunPower:1.3,window:2.9,live:{hemi:['#efe3cd','#5e5142',.62],key:['#fff0d2',.95,[5,3.6,1.4]],fill:['#ffc78c',.30,[-3,2.4,2]]}},
  hall_night:{build:hall,night:true,sun:null,window:.05,live:{hemi:['#8f7a64','#33261c',.42],key:['#ffc98a',.85,[-2.2,3.2,3]],fill:['#ff9a55',.42,[-4,1.0,.4]]}},
  dining_night:{build:dining,night:true,sun:null,window:.04,live:{hemi:['#94765c','#3a241c',.46],key:['#ffcf92',.80,[.4,2.8,2.4]],fill:['#ffa862',.40,[-3,1.2,0]]}},
  study_day:{build:study,night:false,sun:[1.5,.86,-.10],sunPower:1.2,window:2.3,live:{hemi:['#dfe2dc','#5a5044',.58],key:['#fff0d4',1.0,[4,2.6,-.4]],fill:['#ffbf80',.30,[-2.6,1.6,.6]]}},
  drawing_day:{build:drawing,night:false,sun:[1.5,.95,.22],sunPower:1.15,window:1.5,live:{hemi:['#ece9da','#6b6048',.56],key:['#fff3da',.92,[5,3,1.2]],fill:['#ffe0b4',.26,[-3,2,2.4]]}},
  drawing_night:{build:drawing,night:true,sun:null,window:.04,live:{hemi:['#8a745a','#33261b',.42],key:['#ffc98a',.82,[-2.6,2.2,1.8]],fill:['#ff9450',.46,[0,.8,-3.4]]}},
  terrace_day:{build:terrace,night:false,sun:[-.75,1.15,.62],sunPower:1.35,sky:[.50,.58,.68],window:0,live:{hemi:['#dfeaf2','#a5a077',.78],key:['#fff2d8',1.05,[-3,4.6,2.5]],fill:['#e8eef0',.22,[3,2,2]]}}
};
export function buildSet(id,art){const s=SETS[id],k=new Kit(art);k.glow('fan','#dfe8e6',1.0);k.glow('night','#0c1420',1);const info=s.build(k,s.night);return {kit:k,info,set:s};}
const key=k=>[...k.groups].filter(([n])=>!k.mats.get(n).glow).map(([n,g])=>n+':'+g.p.length/3+':'+g.i.length).join('|');
export const setKey=key;
// Assemble a renderable scene; falls back to plain live light if the bake does not match exactly.
export function assembleSet(id,art,bakes){
  const {kit,info,set}=buildSet(id,art),scene=new T.Scene(),b=bakes?.[id],ok=b&&b.key===key(kit);let bin=null,at=0;if(ok){const s=atob(b.rgb);bin=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bin[i]=s.charCodeAt(i);}else console.warn('Society: light bake missing for '+id);
  for(const [name,g] of kit.groups){const m=kit.mats.get(name),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));geo.setIndex(g.i);
    let mat;const c=new T.Color(...m.color);if(m.glow)mat=new T.MeshBasicMaterial({color:c});else if(ok){geo.setAttribute('color',new T.BufferAttribute(bin.subarray(at,at+g.p.length),3,true));at+=g.p.length;mat=new T.MeshBasicMaterial({map:m.map??null,color:c.multiplyScalar(1.7),vertexColors:true,side:/leaf|drape/.test(name)?T.DoubleSide:T.FrontSide});}else mat=new T.MeshLambertMaterial({map:m.map??null,color:c,side:/leaf|drape/.test(name)?T.DoubleSide:T.FrontSide});
    const o=new T.Mesh(geo,mat);o.name=name;scene.add(o);}
  kit.live.traverse(()=>{});scene.add(kit.live);
  if(info.back){const [x,y,z,w,h,ry]=info.back;kit.backdrop(art.garden,x,y,z,w,h,ry,set.night?.05:1.0);if(info.outdoor){const sky=new T.Mesh(new T.SphereGeometry(60,24,12),new T.MeshBasicMaterial({side:T.BackSide,map:texture((g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#7fa3c4');q.addColorStop(.47,'#c9d8de');q.addColorStop(.52,'#dfe2d6');q.addColorStop(1,'#8fa06c');g.fillStyle=q;g.fillRect(0,0,w,h);},64,256)}));scene.add(sky);}}
  scene.background=lin(set.night?'#060a10':'#b9c8c4');
  const L=set.live,h=new T.HemisphereLight(L.hemi[0],L.hemi[1],L.hemi[2]);scene.add(h);for(const [col,power,p] of [L.key,L.fill]){const d=new T.DirectionalLight(col,power);d.position.set(...p);scene.add(d);}
  return {scene,info,baked:Boolean(ok)};
}
