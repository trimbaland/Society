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
const BUILD={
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
const PLACE={hatbox:[.62,0,-2.45,-.4],suitcases:[.55,0,-2.35,.0]};
export function prop(name){if(!made.has(name)){const light=figureLight(),o=BUILD[name](light);o.name=name;o.userData.light=light;o.traverse(q=>{q.userData.actor=true;});const p=PLACE[name];if(p){o.position.set(p[0],p[1],p[2]);o.rotation.y=p[3];}made.set(name,o);}return made.get(name);}
export function lightProp(o,probe,lift){o.getWorldPosition(at);updateFigure(o.userData.light,probe,at.x,at.z,1,lift);}
const at=new T.Vector3();
