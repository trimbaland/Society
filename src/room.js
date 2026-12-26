// Original, lightweight library greybox. No downloaded game meshes or imagery.
const T=globalThis.THREE;
const rng=(()=>{let s=1924;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}})();
const SHADES=['#745139','#805b3b','#654932','#8f6847','#725037','#573e2e'];
function canvasTexture(draw,w=512,h=512){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const texture=new T.CanvasTexture(c);texture.encoding=T.sRGBEncoding;texture.anisotropy=4;return texture;
}
function floorTexture(){
  const tx=canvasTexture((ctx,w,h)=>{
    ctx.fillStyle='#775537';ctx.fillRect(0,0,w,h);
    const ph=h/12,pw=w/3;
    for(let r=0;r<12;r++)for(let c=-1;c<4;c++){
      const x=c*pw+(r%3)*pw/3,y=r*ph;ctx.fillStyle=SHADES[Math.floor(rng()*SHADES.length)];ctx.fillRect(x,y,pw-1,ph-1);
      ctx.strokeStyle='#382c2166';ctx.lineWidth=1.5;ctx.strokeRect(x,y,pw-1,ph-1);
      for(let j=0;j<12;j++){ctx.strokeStyle='rgba(40,25,15,'+(0.04+rng()*.10)+')';ctx.beginPath();const yy=y+rng()*ph;ctx.moveTo(x,yy);ctx.bezierCurveTo(x+pw*.35,yy-3+rng()*6,x+pw*.65,yy-3+rng()*6,x+pw,yy);ctx.stroke();}
    }
  });
  tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(3.4,3.4);return tx;
}
function rugTexture(){return canvasTexture((g,w,h)=>{
  g.fillStyle='#6b3533';g.fillRect(0,0,w,h);
  for(const [i,col] of [[10,'#c7a77b'],[19,'#473a2d'],[31,'#b78562'],[43,'#55302c'],[54,'#c7a77b']]){g.strokeStyle=col;g.lineWidth=4;g.strokeRect(i,i,w-2*i,h-2*i);}
  g.fillStyle='#473e37';g.fillRect(64,64,w-128,h-128);
  for(let y=78;y<h-65;y+=32)for(let x=78;x<w-65;x+=32){
    g.strokeStyle='#aa9770';g.lineWidth=1.8;g.beginPath();g.moveTo(x,y-8);g.lineTo(x+8,y);g.lineTo(x,y+8);g.lineTo(x-8,y);g.closePath();g.stroke();
    g.fillStyle='#9f6650';g.fillRect(x-2,y-2,4,4);
  }
  for(let j=0;j<2000;j++){g.fillStyle='rgba(253,232,185,.08)';g.fillRect(rng()*w,rng()*h,1,1);}
},768,512);}
function letterTexture(){return canvasTexture((g,w,h)=>{
  g.fillStyle='#e7d7b0';g.fillRect(0,0,w,h);
  g.strokeStyle='#a89269';g.lineWidth=4;g.strokeRect(18,18,w-36,h-36);
  g.fillStyle='#48352a';g.font='italic 31px Georgia';g.textAlign='center';g.fillText('Private & Confidential',w/2,80);
  g.textAlign='left';g.font='22px Georgia';['I cannot reconcile the figures','in the relief account with the','statement submitted in my name.'].forEach((line,i)=>g.fillText(line,40,130+40*i));
  g.strokeStyle='#824e3f';g.lineWidth=3;g.beginPath();g.moveTo(40,218);g.lineTo(370,218);g.stroke();
},512,300);}
function windowTexture(){return canvasTexture((g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#cbd6c5');grad.addColorStop(.52,'#dfe2ce');grad.addColorStop(.53,'#8e9b71');grad.addColorStop(1,'#536747');g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let i=0;i<55;i++){const x=rng()*w,y=h*.42+rng()*h*.25,r=15+rng()*45;g.fillStyle=['#687858','#7e906b','#9baa81','#586c4e'][Math.floor(rng()*4)];g.beginPath();g.ellipse(x,y,r*.75,r,0,0,Math.PI*2);g.fill();}
  g.fillStyle='#b9b39a';g.beginPath();g.moveTo(w*.37,h);g.lineTo(w*.48,h*.57);g.lineTo(w*.53,h*.57);g.lineTo(w*.69,h);g.fill();
},512,512);}
export const SPOTS={door:{x:0,z:2.55,label:'Doorway'},desk:{x:-.20,z:1.04,label:'Desk'}};
export function buildRoom(scene){
  scene.background=new T.Color('#17271f');
  scene.add(new T.HemisphereLight('#fff4d5','#4a4536',.72));
  const day=new T.DirectionalLight('#fff0cb',.70);day.position.set(3.5,4,1.2);scene.add(day);
  // One modest local practical; no shadow maps or additional per-frame light changes.
  const lampLight=new T.PointLight('#ffbc68',.40,4.2,2);lampLight.position.set(-1.24,1.34,-.53);scene.add(lampLight);
  const materials={};
  function mat(key,color,opts={}){return materials[key]??(materials[key]=new T.MeshLambertMaterial({color,...opts}));}
  const wood=mat('wood','#5d3b29'),trim=mat('trim','#815839'),dark=mat('dark','#3a2a20'),panel=mat('panel','#72513a'),wall=mat('wall','#74806a'),ceiling=mat('ceiling','#ddd6bd'),cream=mat('cream','#eee0bf'),brass=mat('brass','#b99850'),stone=mat('stone','#9d8b73'),black=mat('black','#202823'),green=mat('green','#48594a'),red=mat('red','#6e4140');
  const boxGeo=new T.BoxGeometry(1,1,1),batches=new Map(),tmp=new T.Object3D();
  function box(x,y,z,w,h,d,m,ry=0){
    tmp.position.set(x,y,z);tmp.rotation.set(0,ry,0);tmp.scale.set(w,h,d);tmp.updateMatrix();
    if(!batches.has(m))batches.set(m,[]);batches.get(m).push(tmp.matrix.clone());
  }
  function mesh(geo,m,x,y,z,rx=0,ry=0,rz=0){const v=new T.Mesh(geo,m);v.position.set(x,y,z);v.rotation.set(rx,ry,rz);scene.add(v);return v;}
  // Exact metres, shell with simple openings and trim. No camera-moving animations.
  const floor=mesh(new T.PlaneGeometry(6.8,6.6),new T.MeshLambertMaterial({map:floorTexture()}),0,0,0,-Math.PI/2);
  mesh(new T.PlaneGeometry(3.9,3.4),new T.MeshLambertMaterial({map:rugTexture()}),-.15,.012,.0,-Math.PI/2);
  box(0,3.55,0,6.8,.12,6.6,ceiling);
  box(0,1.75,-3.3,6.85,3.5,.15,wall);
  box(-3.4,1.75,0,.15,3.5,6.6,wall);
  box(0,1.75,3.3,6.8,3.5,.15,wall);
  // Window wall: solid lower and upper bands; true openings with distant proxy view.
  box(3.4,.51,0,.15,1.02,6.6,wall);box(3.4,3.15,0,.15,.7,6.6,wall);
  for(const z of [-3.02,0,3.02])box(3.4,1.92,z,.15,1.83,.56,wall);
  const windowMat=new T.MeshBasicMaterial({map:windowTexture()});
  for(const z of [-1.52,1.52]){
    mesh(new T.PlaneGeometry(2.45,1.92),windowMat,3.49,1.91,z,0,-Math.PI/2);
    box(3.28,1.00,z,.30,.10,2.5,cream);box(3.28,2.86,z,.17,.10,2.52,cream);
    for(const zz of [z-1.22,z,z+1.22])box(3.28,1.93,zz,.12,1.91,.067,cream);
    box(3.28,1.90,z,.12,.065,2.45,cream);
    for(const zz of [z-.61,z+.61])box(3.28,2.36,zz,.08,.91,.032,cream);
    box(3.10,2.93,z,.12,.12,2.68,wood);
    for(const zz of [z-1.28,z+1.28]){
      for(let j=0;j<5;j++)box(3.15+(j%2)*.04,1.90,zz+(j-2)*.07,.15,1.88,.085,green);
    }
  }
  // Carpentry: panel rails, skirting, cornice; repeated shapes instanced.
  for(const z of [-3.20,3.20]){
    box(0,.15,z,6.7,.30,.10,dark);box(0,1.01,z,6.7,.11,.14,trim);box(0,3.36,z,6.7,.14,.14,cream);
    for(let x=-3.05;x<3.2;x+=.82){box(x,.57,z,.78,.76,.07,wood);box(x,.57,z+(z<0?.06:-.06),.66,.61,.025,panel);}
  }
  for(const x of [-3.31,3.31]){
    box(x,.15,0,.10,.30,6.5,dark);box(x,1.01,0,.14,.11,6.5,trim);box(x,3.36,0,.14,.14,6.5,cream);
    for(let z=-2.85;z<3.2;z+=.82){box(x,.57,z,.07,.76,.78,wood);box(x+(x<0?.06:-.06),.57,z,.025,.61,.66,panel);}
  }
  // Two back-wall bookcases, carefully bounded, each shelf populated with instanced books.
  const books=['#7b4438','#4b5c45','#484742','#a18149','#75513c','#364b50'].map((col,i)=>mat('book'+i,col));
  for(const center of [-2.18,2.18]){
    box(center,1.76,-3.00,1.95,2.83,.40,wood);
    for(const x of [center-.99,center+.99])box(x,1.76,-2.76,.10,2.83,.49,trim);
    for(let y=.45;y<=3.08;y+=.52){
      box(center,y,-2.75,1.95,.075,.49,trim);let x=center-.88;
      while(x<center+.86){
        const bw=.065+rng()*.075,bh=.24+rng()*.18;
        box(x+bw/2,y+.04+bh/2,-2.66,bw-.009,bh,.24,books[Math.floor(rng()*books.length)]);
        if(rng()<.5)box(x+bw/2,y+.07+bh*.66,-2.531,bw-.018,.016,.005,brass);
        x+=bw;
      }
    }
    box(center,3.24,-2.77,2.03,.15,.48,trim);
  }
  // Mantel, fireplace, and portrait above. Simple sculptural placeholders.
  box(0,.41,-3.12,1.08,.82,.16,black);
  box(0,.10,-2.76,1.78,.18,.80,stone);box(0,.95,-2.84,1.70,.22,.46,stone);
  for(const x of [-.68,.68]){box(x,.50,-2.91,.27,.87,.40,stone);box(x,.46,-2.67,.08,.67,.04,cream);}
  box(0,1.08,-2.72,1.94,.09,.62,wood);
  box(0,2.15,-3.18,1.10,1.26,.08,brass);box(0,2.15,-3.125,.96,1.10,.025,dark);
  // Original abstract silhouette, not a finished portrait.
  mesh(new T.SphereGeometry(.18,12,8),mat('portrait','#82785d'),0,2.38,-3.10);
  box(0,2.02,-3.085,.47,.42,.025,mat('portraitcoat','#51483d'));
  // Desk footprint, writing surface, drawers and shaped legs.
  const dx=-.35,dz=-.32;
  box(dx,.76,dz,1.65,.10,.88,trim);
  box(dx,.62,dz,1.55,.18,.77,wood);
  for(const x of [dx-.69,dx+.69])for(const z of [dz-.34,dz+.34]){box(x,.34,z,.12,.68,.12,wood);box(x,.07,z,.17,.10,.17,trim);}
  for(const x of [dx-.48,dx,dx+.48]){
    box(x,.63,dz+.397,.43,.115,.035,panel);box(x,.63,dz+.426,.12,.026,.025,brass);
  }
  // Writing pad, book, tray and porcelain. Letter is a separately selectable mesh.
  box(dx,.82,dz,.85,.025,.48,green);
  const letter=mesh(new T.PlaneGeometry(.31,.19),new T.MeshLambertMaterial({map:letterTexture(),side:T.DoubleSide}),dx+.03,.846,dz+.08,-Math.PI/2,0,-.08);
  letter.name='letter';
  const letterHit=mesh(new T.BoxGeometry(.37,.08,.25),new T.MeshBasicMaterial({visible:false}),dx+.03,.863,dz+.08);letterHit.name='letter-hit';
  box(dx+.56,.843,dz-.11,.28,.085,.36,red);
  box(dx+.56,.886,dz-.11,.255,.012,.33,cream);
  box(dx-.5,.826,dz+.11,.39,.025,.25,brass);
  mesh(new T.CylinderGeometry(.085,.075,.025,16),cream,dx-.47,.865,dz+.11);
  mesh(new T.CylinderGeometry(.056,.045,.080,16,1,true),cream,dx-.47,.919,dz+.11);
  mesh(new T.CylinderGeometry(.051,.051,.003,16),mat('tea','#6b442b'),dx-.47,.955,dz+.11);
  mesh(new T.TorusGeometry(.026,.008,6,12),cream,dx-.413,.92,dz+.11);
  // Table lamp with shade, explicitly low complexity.
  mesh(new T.CylinderGeometry(.13,.15,.045,12),brass,-1.00,.84,-.59);
  mesh(new T.CylinderGeometry(.025,.025,.39,10),brass,-1.00,1.025,-.59);
  mesh(new T.CylinderGeometry(.11,.23,.22,16,1,true),new T.MeshLambertMaterial({color:'#dbc38e',side:T.DoubleSide,emissive:'#442f12'}),-1.00,1.24,-.59);
  // Armchair near desk, sofa left, side table. Forms represent scale, not final upholstery.
  function chair(x,z,m){
    box(x,.34,z,.73,.22,.69,m);box(x,.50,z,.62,.16,.60,m);box(x,.84,z-.32,.73,.66,.17,m);
    for(const xx of [x-.34,x+.34]){box(xx,.66,z,.15,.29,.69,m);for(const zz of [z-.25,z+.25])box(xx,.14,zz,.085,.26,.085,wood);}
  }
  chair(-1.61,.91,green);chair(1.82,.56,red);
  box(-2.87,.37,-.39,.76,.30,1.65,green);box(-2.90,.57,-.39,.69,.15,1.50,green);box(-3.18,.79,-.39,.20,.63,1.65,green);
  for(const z of [-1.12,.34])box(-2.86,.68,z,.82,.29,.19,green);
  // Door and period wall detail.
  box(-1.82,1.22,3.19,1.07,2.45,.12,wood);box(-1.82,1.22,3.11,.86,2.22,.025,panel);
  for(const y of [.60,1.72])box(-1.82,y,3.07,.68,.83,.03,dark);
  box(-1.42,1.04,3.04,.07,.07,.05,brass);
  // Thomas: deliberately faceless, low-poly articulated stand-in.
  const actor=new T.Group();actor.position.set(.99,0,-.84);scene.add(actor);
  function part(geo,m,x,y,z,rz=0){const p=new T.Mesh(geo,m);p.position.set(x,y,z);p.rotation.z=rz;actor.add(p);return p;}
  const suit=mat('suit','#353c37'),skin=mat('skin','#a88868'),shirt=mat('shirt','#e4dfcb');
  part(new T.CylinderGeometry(.19,.17,.55,10),suit,0,1.23,0);
  part(new T.SphereGeometry(.13,12,8),skin,0,1.68,0);
  part(new T.CylinderGeometry(.06,.065,.09,8),shirt,0,1.54,0);
  part(new T.BoxGeometry(.08,.30,.015),shirt,0,1.32,.17);
  for(const k of [-1,1]){
    part(new T.CylinderGeometry(.064,.046,.53,8),suit,k*.245,1.19,.01,k*-.12);
    part(new T.SphereGeometry(.047,8,6),skin,k*.275,.91,.01);
    part(new T.CylinderGeometry(.084,.065,.69,8),suit,k*.095,.60,0);
    part(new T.BoxGeometry(.15,.10,.25),black,k*.095,.09,.04);
  }
  actor.name='Thomas scale stand-in';
  for(const [m,matrices] of batches){const inst=new T.InstancedMesh(boxGeo,m,matrices.length);matrices.forEach((v,i)=>inst.setMatrixAt(i,v));inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere?.();scene.add(inst);}
  return {letter,letterHit,actor,spots:SPOTS,floor};
}
