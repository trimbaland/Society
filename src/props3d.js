// Small things brought in for one scene only. They are lit by the room's solved light, like the people.
import {figureLight,lightFigure,updateFigure} from './figure-light.js';
const T=globalThis.THREE,made=new Map();
const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t;};
let seed=5;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
const grain=(g,w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${r()<.5?'0,0,0':'255,240,215'},${a*r()})`;g.fillRect(r()*w,r()*h,1+r()*2,1+r()*2);}};
function writing(g,w,h,rows){g.strokeStyle='rgba(38,30,52,.72)';for(let i=0;i<rows;i++){const y=h*(.16+.70*i/rows),e=w*(i%5===4?.48:.84+.06*r());g.lineWidth=1.3;g.beginPath();let x=w*.11;g.moveTo(x,y);while(x<e){const s=5+r()*7;if(r()<.17){x+=8;g.moveTo(x,y);}g.quadraticCurveTo(x+s*.4,y-9*r()-2,x+s,y+(r()-.5)*3);x+=s;}g.stroke();}}
const sheetMap=(rows,tone='#e9dfc6')=>canvas(512,700,(g,w,h)=>{g.fillStyle=tone;g.fillRect(0,0,w,h);grain(g,w,h,5000,.05);writing(g,w,h,rows);const q=g.createLinearGradient(0,h*.49,0,h*.51);q.addColorStop(0,'rgba(70,50,20,0)');q.addColorStop(.5,'rgba(70,50,20,.22)');q.addColorStop(1,'rgba(70,50,20,0)');g.fillStyle=q;g.fillRect(0,0,w,h);});
const mat=(light,o)=>{const m=new T.MeshStandardMaterial({roughness:.8,envMapIntensity:.35,...o});m.onBeforeCompile=s=>lightFigure(s,light);m.customProgramCacheKey=()=>'prop-1';return m;};
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;};
const shadow=(w,d)=>{const t=canvas(64,64,g=>{const q=g.createRadialGradient(32,32,8,32,32,32);q.addColorStop(0,'rgba(12,7,4,.75)');q.addColorStop(1,'rgba(12,7,4,0)');g.fillStyle=q;g.fillRect(0,0,64,64);}),o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.y=.017;return o;};
function curled(w,h,bend,m){const g=new T.PlaneGeometry(w,h,10,12),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/w,v=p.getY(i)/h;p.setZ(i,bend*(u*u*.7+Math.max(0,v)**2*1.6));}g.computeVertexNormals();return new T.Mesh(g,m);}
// A framed canvas on an easel, seen from behind: stretcher, corner wedges, hanging cord, and whatever somebody has put on the back.
function turned(light,w,h,base,mark){
  const o=new T.Group(),wood=mat(light,{color:'#664526',roughness:.9}),frame=mat(light,{color:'#3d2813',roughness:.8}),gilt=mat(light,{color:'#b98c3c',roughness:.42,metalness:.5}),cord=mat(light,{color:'#a08a5c',roughness:.95}),R=.055,B=.045;
  const cloth=mat(light,{roughness:.96,map:canvas(768,Math.round(768*h/w),(g,W,H)=>{g.fillStyle='#8f7a57';g.fillRect(0,0,W,H);g.lineWidth=1;for(let i=0;i<W;i+=3){g.strokeStyle=`rgba(${i%2?'50,36,18':'205,180,135'},.16)`;g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.stroke();}for(let i=0;i<H;i+=3){g.strokeStyle=`rgba(${i%2?'50,36,18':'205,180,135'},.16)`;g.beginPath();g.moveTo(0,i);g.lineTo(W,i);g.stroke();}
    for(let i=0;i<26;i++){g.fillStyle=`rgba(45,30,14,${.05*r()})`;g.beginPath();g.ellipse(r()*W,r()*H,40+r()*120,30+r()*90,r()*3,0,7);g.fill();}grain(g,W,H,9000,.12);mark(g,W,H);})});
  o.add(mesh(new T.PlaneGeometry(w,h),cloth,0,h/2,-.004));
  for(const s of [-1,1]){o.add(mesh(new T.BoxGeometry(R,h,.020),frame,s*(w/2+R/2-.012),h/2,0),mesh(new T.BoxGeometry(w+R*2-.024,R,.020),frame,0,h/2+s*(h/2+R/2-.012),0),mesh(new T.BoxGeometry(B,h-.02,.014),wood,s*(w/2-B/2-.012),h/2,.008),mesh(new T.BoxGeometry(w-.02,B,.013),wood,0,h/2+s*(h/2-B/2-.012),.008));
    o.add(mesh(new T.BoxGeometry(R*.5,h+R*1.6,.034),gilt,s*(w/2+R-.018),h/2,-.018),mesh(new T.BoxGeometry(w+R*2.2,R*.5,.034),gilt,0,h/2+s*(h/2+R-.018),-.018));for(const q of [-1,1]){const k=mesh(new T.BoxGeometry(.030,.012,.010),wood,s*(w/2-B-.020),h/2+q*(h/2-B-.022),.010);k.rotation.z=s*q*.5;o.add(k);}}
  o.add(mesh(new T.BoxGeometry(w-.05,B*.9,.012),wood,0,h*.52,.007));const c=mesh(new T.CylinderGeometry(.0028,.0028,w*.94,6),cord,0,h*.80,.020);c.rotation.z=Math.PI/2;o.add(c);
  // It stands high enough to be seen over the player's card in a headset, and over the captions on a phone.
  const all=new T.Group();o.position.y=base;o.rotation.x=-.06;all.add(o,shadow(.9,.7));const pole=(x0,z0,x1,y1,z1)=>{const a=new T.Vector3(x0,0,z0),b=new T.Vector3(x1,y1,z1),l=mesh(new T.CylinderGeometry(.014,.018,a.distanceTo(b),8),frame);l.position.copy(a).add(b).multiplyScalar(.5);l.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());all.add(l);};
  for(const s of [-1,1])pole(s*.34,-.10,s*.05,base+h+.16,-.075);pole(0,.42,0,base-.05,.0);all.add(mesh(new T.BoxGeometry(w+.16,.03,.10),frame,0,base-.062,-.03));return all;
}
const BUILD={
  // Caroline with her face to the wall. The bird is in the corner of the canvas.
  robin(light){return turned(light,.52,.66,1.36,(g,W,H)=>{g.save();g.translate(W*.60,H*.33);g.scale(1.75,1.75);g.strokeStyle='rgba(28,22,20,.86)';g.lineWidth=2.1;g.lineCap='round';g.fillStyle='rgba(28,22,20,.20)';
    g.beginPath();g.moveTo(-40,8);g.quadraticCurveTo(-24,-26,2,-24);g.quadraticCurveTo(10,-46,28,-38);g.lineTo(39,-33);g.lineTo(29,-28);g.quadraticCurveTo(32,4,8,18);g.quadraticCurveTo(-12,26,-30,12);g.lineTo(-62,22);g.lineTo(-59,14);g.closePath();g.fill();g.stroke();
    g.beginPath();g.moveTo(8,-22);g.quadraticCurveTo(12,-2,27,-8);g.stroke();for(let i=0;i<9;i++){g.beginPath();g.moveTo(12+i*1.6,-20+i);g.lineTo(9+i*2,-7+i*.6);g.stroke();}g.beginPath();g.moveTo(-26,2);g.quadraticCurveTo(-10,14,4,2);g.stroke();g.fillStyle='#1c1614';g.beginPath();g.arc(23,-33,2.4,0,7);g.fill();
    for(const x of [-4,8]){g.beginPath();g.moveTo(x,20);g.lineTo(x+2,38);g.moveTo(x-5,40);g.lineTo(x+2,38);g.lineTo(x+9,41);g.stroke();}g.restore();});},
  // The kitchen-maid, whose owner had it put in writing.
  maid(light){return turned(light,.34,.42,1.50,(g,W,H)=>{g.save();g.translate(W*.5,H*.30);g.rotate(-.03);g.fillStyle='#dccda4';g.fillRect(-215,-92,430,184);g.strokeStyle='rgba(90,60,25,.6)';g.lineWidth=3;g.strokeRect(-205,-82,410,164);g.fillStyle='#2c2118';g.textAlign='center';g.font='italic 62px Georgia,serif';g.fillText('E. Hale',0,-20);g.font='italic 46px Georgia,serif';g.fillText('her property, 1899',0,46);g.restore();});},
  // The eighth part: a sealed envelope with four words on it.
  eighth(light){const o=new T.Group();o.add(curled(.215,.150,.008,mat(light,{side:T.DoubleSide,roughness:.9,map:canvas(720,500,(g,w,h)=>{g.fillStyle='#e6dabd';g.fillRect(0,0,w,h);grain(g,w,h,6000,.06);g.strokeStyle='rgba(80,58,28,.35)';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#231c2c';g.textAlign='center';g.font='italic 64px Georgia,serif';g.fillText('To whoever did it',w/2,h*.54);})})));return o;},
  // The plan from the lid of the box, with the clock marked in red.
  plan(light){const o=new T.Group();o.add(curled(.36,.26,.03,mat(light,{side:T.DoubleSide,roughness:.9,map:canvas(1080,780,(g,w,h)=>{g.fillStyle='#e8dcbf';g.fillRect(0,0,w,h);grain(g,w,h,9000,.06);g.strokeStyle='#2a2430';g.fillStyle='#2a2430';g.lineWidth=9;g.textAlign='center';g.font='italic 34px Georgia,serif';
    for(const [n,x0,y0,a,b] of [['Hall',400,130,290,330],['Library',110,130,290,210],['Study',110,340,290,120],['Dining room',690,130,280,200],['Drawing room',690,330,280,260],['Back stairs',110,460,290,130],['Terrace',400,460,290,130]]){g.strokeRect(x0,y0,a,b);g.fillText(n,x0+a/2,y0+b/2+10);}
    g.strokeStyle='#e8dcbf';g.lineWidth=13;for(const [a,b,c,d] of [[400,210,400,262],[690,210,690,262],[690,370,690,425],[400,380,400,430],[510,460,580,460]]){g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();}
    g.fillStyle='#96271f';g.fillRect(416,300,34,34);g.font='italic 25px Georgia,serif';g.textAlign='left';g.fillText('clock',458,326);g.fillStyle='#2a2430';g.textAlign='center';g.font='46px Georgia,serif';g.fillText('MURDER AT NINE',w/2,86);g.font='italic 26px Georgia,serif';g.fillText('A Parlour Mystery for Seven Players',w/2,670);})})));return o;},
  // A longcase clock, back where it stood in 1889. It does not go.
  clock(light){
    const o=new T.Group(),grained=canvas(256,1024,(g,w,h)=>{g.fillStyle='#4a2712';g.fillRect(0,0,w,h);for(let i=0;i<150;i++){g.strokeStyle=`rgba(${r()<.5?'24,10,4':'150,86,42'},${.05+.16*r()})`;g.lineWidth=1+r()*3;const x=r()*w;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+18*r(),h*.3,x-18*r(),h*.7,x+8*r(),h);g.stroke();}grain(g,w,h,7000,.08);}),
      wood=mat(light,{map:grained,roughness:.38}),edge=mat(light,{color:'#331a0c',roughness:.42}),brass=mat(light,{color:'#c39a4c',roughness:.30,metalness:.75}),black=mat(light,{color:'#17120e',roughness:.6}),
      face=mat(light,{roughness:.5,map:canvas(640,640,(g,w)=>{const q=w/2;g.fillStyle='#b58d45';g.fillRect(0,0,w,w);for(const [x,y] of [[70,70],[570,70],[70,570],[570,570]]){g.strokeStyle='#6d4f1f';g.lineWidth=7;for(const a of [16,32])g.beginPath(),g.arc(x,y,a,0,7),g.stroke();}g.fillStyle='#ece4cd';g.beginPath();g.arc(q,q,292,0,7);g.fill();g.strokeStyle='#4a371a';g.lineWidth=5;g.stroke();
        g.fillStyle='#1c1712';g.textAlign='center';g.textBaseline='middle';g.font='600 58px Georgia,serif';['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'].forEach((n,i)=>{g.save();g.translate(q,q);g.rotate(i*Math.PI/6);g.fillText(n,0,-222);g.restore();});for(let i=0;i<60;i++){g.save();g.translate(q,q);g.rotate(i*Math.PI/30);g.fillRect(-1.5,-284,3,i%5?12:20);g.restore();}
        g.font='italic 25px Georgia,serif';g.fillText('Ashbourne',q,q+92);})});
    const box=(w,h,d,m,y,z=0,x=0)=>o.add(mesh(new T.BoxGeometry(w,h,d),m,x,y,z));
    box(.54,.10,.30,edge,.05);box(.48,.42,.26,wood,.31);box(.53,.035,.29,edge,.535);box(.36,.86,.21,wood,.98);box(.52,.045,.29,edge,1.43);box(.47,.47,.25,wood,1.685);box(.55,.05,.31,edge,1.945);box(.44,.07,.25,wood,2.0);
    box(.27,.70,.012,edge,.98,.108);box(.235,.665,.012,wood,.98,.114);o.add(mesh(new T.CylinderGeometry(.009,.009,.014,14).rotateX(Math.PI/2),brass,.095,.99,.124));
    box(.385,.385,.012,edge,1.685,.127);o.add(mesh(new T.PlaneGeometry(.345,.345),face,0,1.685,.135),mesh(new T.TorusGeometry(.163,.006,8,48),brass,0,1.685,.138));
    // Stopped at six, when the boat went.
    const hand=(len,w,a)=>{const g=new T.BoxGeometry(w,len,.003).translate(0,len*.42,0),q=mesh(g,black,0,1.685,.142);q.rotation.z=-a;o.add(q);};hand(.085,.011,Math.PI);hand(.128,.007,0);o.add(mesh(new T.CylinderGeometry(.009,.009,.010,14).rotateX(Math.PI/2),brass,0,1.685,.144));
    for(const s of [-1,1]){o.add(mesh(new T.CylinderGeometry(.014,.014,.43,14),edge,s*.222,1.685,.122));for(const y of [1.475,1.895])o.add(mesh(new T.CylinderGeometry(.019,.019,.018,14),brass,s*.222,y,.122));o.add(mesh(new T.SphereGeometry(.026,14,10),brass,s*.19,2.06,.06));}o.add(mesh(new T.SphereGeometry(.032,14,10),brass,0,2.07,.06));
    o.add(shadow(.85,.62));return o;},
  paper(light){const o=new T.Group(),m=mat(light,{map:sheetMap(17),side:T.DoubleSide,roughness:.9}),s=curled(.155,.215,.03,m);o.add(s);return o;},
  hatbox(light){ // a striped drum, its lid leaning on it, and the papers she has not burned yet
    const o=new T.Group(),card=canvas(1024,256,(g,w,h)=>{g.fillStyle='#d9cfb6';g.fillRect(0,0,w,h);for(let i=0;i<48;i++){g.fillStyle=i%2?'#5b3a55':'#e2d8c0';g.fillRect(i*w/48,0,w/48,h);}g.fillStyle='rgba(60,35,20,.35)';g.fillRect(0,h-10,w,10);grain(g,w,h,9000,.10);}),
      top=canvas(512,512,(g,w)=>{g.fillStyle='#5b3a55';g.fillRect(0,0,w,w);g.fillStyle='#e6dcc4';g.beginPath();g.ellipse(256,256,120,74,0,0,7);g.fill();g.strokeStyle='#a5834a';g.lineWidth=5;g.stroke();g.fillStyle='#4a3344';g.font='italic 44px Georgia,serif';g.textAlign='center';g.fillText('Bond Street',256,270);grain(g,w,w,9000,.10);});
    const side=mat(light,{map:card,side:T.DoubleSide}),lid=mat(light,{map:top}),inner=mat(light,{color:'#4b3b33'}),cord=mat(light,{color:'#a5834a',roughness:.5});
    o.add(mesh(new T.CylinderGeometry(.19,.185,.21,40,1,true),side,0,.105,0),mesh(new T.CircleGeometry(.185,40).rotateX(-Math.PI/2),inner,0,.02,0));for(const y of [.012,.205])o.add(mesh(new T.TorusGeometry(.19,.004,6,48).rotateX(Math.PI/2),cord,0,y,0));
    const L=new T.Group();L.add(mesh(new T.CylinderGeometry(.198,.198,.045,40,1,true),side,0,0,0),mesh(new T.CircleGeometry(.198,40).rotateX(-Math.PI/2),lid,0,.0225,0));L.position.set(.26,.185,.05);L.rotation.set(.12,.4,-1.22);o.add(L);
    const p=mat(light,{map:sheetMap(17),side:T.DoubleSide,roughness:.9}),q=mat(light,{map:sheetMap(9,'#d8caa6'),side:T.DoubleSide,roughness:.9});
    [[0,.225,.02,-1.25,.2,.1],[.05,.215,-.03,-1.1,-.5,.3],[-.05,.21,.0,-1.35,.9,-.2]].forEach(([x,y,z,a,b,c],i)=>{const s=curled(.155,.215,.035,i%2?q:p);s.position.set(x,y,z);s.rotation.set(a,b,c);o.add(s);});
    [[-.34,.021,.12,.5],[-.24,.024,.30,-.7],[.20,.022,.34,1.9]].forEach(([x,y,z,b],i)=>{const s=curled(.155,.215,.02,i%2?p:q);s.position.set(x,y,z);s.rotation.set(-Math.PI/2,0,b);o.add(s);});
    o.add(shadow(.62,.56));return o;},
  suitcases(light){ // two leather travelling cases, strapped, with a steamer label
    const o=new T.Group(),hide=canvas(512,384,(g,w,h)=>{g.fillStyle='#54311a';g.fillRect(0,0,w,h);for(let i=0;i<220;i++){g.fillStyle=`rgba(${r()<.5?'30,14,5':'190,130,75'},${.05*r()})`;g.beginPath();g.ellipse(r()*w,r()*h,20+r()*60,8+r()*24,r()*3,0,7);g.fill();}grain(g,w,h,12000,.10);g.strokeStyle='rgba(225,190,130,.5)';g.setLineDash([5,4]);g.lineWidth=1.6;g.strokeRect(10,10,w-20,h-20);g.setLineDash([]);
      g.save();g.translate(330,130);g.rotate(-.14);g.fillStyle='#d9c79c';g.fillRect(0,0,120,78);g.fillStyle='#8c2b25';g.fillRect(0,0,120,20);g.fillStyle='#2d3c50';g.font='bold 15px Georgia,serif';g.fillText('NEW YORK',18,46);g.font='11px Georgia,serif';g.fillText('Miss V. Lang',26,64);g.restore();});
    const leather=mat(light,{map:hide,roughness:.52}),strap=mat(light,{color:'#3a2010',roughness:.55}),brass=mat(light,{color:'#c49a4a',roughness:.28,metalness:.75});
    const one=(w,h,d)=>{const c=new T.Group(),b=new T.Shape(),q=.022;b.moveTo(-w/2+q,-h/2);b.lineTo(w/2-q,-h/2);b.quadraticCurveTo(w/2,-h/2,w/2,-h/2+q);b.lineTo(w/2,h/2-q);b.quadraticCurveTo(w/2,h/2,w/2-q,h/2);b.lineTo(-w/2+q,h/2);b.quadraticCurveTo(-w/2,h/2,-w/2,h/2-q);b.lineTo(-w/2,-h/2+q);b.quadraticCurveTo(-w/2,-h/2,-w/2+q,-h/2);
      const g=new T.ExtrudeGeometry(b,{depth:d-.014,bevelSize:.007,bevelThickness:.007,bevelSegments:3,curveSegments:6}).translate(0,h/2,-d/2+.007),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/w+.5,uv.getY(i)/h+.5);c.add(new T.Mesh(g,leather));
      for(const x of [-.27*w,.27*w]){c.add(mesh(new T.BoxGeometry(.030,h+.012,d+.018),strap,x,h/2,0),mesh(new T.BoxGeometry(.042,.034,.006),brass,x,h*.74,d/2+.011));}
      c.add(mesh(new T.BoxGeometry(w+.004,.010,.012),strap,0,h*.86,d/2+.004));for(const x of [-.10*w,.10*w])c.add(mesh(new T.BoxGeometry(.036,.024,.008),brass,x,h*.86,d/2+.010));
      const hd=mesh(new T.TorusGeometry(.055,.010,8,20,Math.PI),strap,0,h+.008,0);hd.scale.set(1,.62,1);c.add(hd);for(const x of [-.055,.055])c.add(mesh(new T.CylinderGeometry(.010,.010,.016,10),brass,x,h+.008,0));
      for(const x of [-1,1])for(const y of [0,1])for(const z of [-1,1])c.add(mesh(new T.SphereGeometry(.020,10,8),brass,x*(w/2-.012),y?h-.012:.012,z*(d/2-.012)));return c;};
    const A=one(.68,.44,.21),B=one(.54,.36,.18);A.rotation.y=.42;B.position.set(.60,0,.24);B.rotation.y=-.30;const s1=shadow(.95,.5),s2=shadow(.8,.45);s2.position.x=.60;s2.position.z=.24;o.add(A,B,s1,s2);return o;}
};
const PLACE={hatbox:[.62,0,-2.45,-.4],suitcases:[.55,0,-2.35,.0],robin:[-.02,0,-1.02,.06],maid:[.08,0,-1.02,.06],clock:[-1.55,0,-.55,.45]};
export function prop(name){if(!made.has(name)){const light=figureLight(),o=BUILD[name](light);o.name=name;o.userData.light=light;o.traverse(q=>{q.userData.actor=true;});const p=PLACE[name];if(p){o.position.set(p[0],p[1],p[2]);o.rotation.y=p[3];}made.set(name,o);}return made.get(name);}
export function lightProp(o,probe,lift){o.getWorldPosition(at);updateFigure(o.userData.light,probe,at.x,at.z,1,lift);}
const at=new T.Vector3();
