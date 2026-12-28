// Society library, v0.2 material-and-form study. Original metric geometry and procedural maps.
// Static instancing, no shadow maps, no final production art. The physical Quest gate is still open.
import {random,texture,woodMap,wallpaperMap,floorMap,rugMap,leatherMap,letterMap,envelopeMap,gardenMap,portraitMap,roundedBox,contactMap,headShape,curtainMesh,jacketShape,estatePlanMap} from './decor.js';
import {placeModel,MODEL_DATA} from './models.js';
import {surfaceGeometry,surfaceMaterial,mapFrom,croppedMap,bakeStatus} from './surfaces.js';
import {LETTER_QUOTE} from '../story/content.js';
import {LETTER_POSITION} from './staging.js';
import {ROOM_LIGHTS,CHANDELIER,chandelierBulbs} from './lighting.js';
const T=globalThis.THREE;
export const SPOTS={door:{x:0,z:2.55,label:'Doorway'},desk:{x:-.20,z:.69,label:'Desk'}};
export function buildRoom(scene,art={}){
  const rng=random(1924);
  scene.background=new T.Color('#253228');
  const sky=new T.HemisphereLight('#fff0d9','#6e6251',.47);scene.add(sky);
  const day=new T.DirectionalLight('#fff4da',.84);day.position.set(6.6,4,-.20);scene.add(day);
  const bounce=new T.DirectionalLight('#b7c8ce',.14);bounce.position.set(-2,2,-2);scene.add(bounce);
  const lamps=ROOM_LIGHTS.map(d=>{const light=new T.PointLight(d.hex,d.live,d.range,2);light.position.fromArray(d.at);light.name='Fixture: '+d.id;scene.add(light);return light;});
  const materials={},batches=new Map(),tmp=new T.Object3D(),modelSources={chairs:0,sofa:false,tea:false,sideTable:false,bust:false,candelabra:0};
  const period=art.surfaces??{},woodTex=mapFrom(period.mahog)??woodMap(),leatherTex=leatherMap(),baked=Object.keys(MODEL_DATA).every(k=>art.models?.[k])?bakeStatus(period):null;
  function mat(key,color,opts={}){
    if(!materials[key]){
      const polish={wood:.42,trim:.37,dark:.50,panel:.43,deskTop:.33,brass:.32,brassDark:.52,stone:.60,cream:.78,fpHead:.60,fpSide:.60,giltRelief:.42,firebrick:.88};
      const m=key in polish?new T.MeshStandardMaterial({color,...opts,roughness:polish[key],metalness:key.startsWith('brass') ? .55 : 0,envMapIntensity:.46}):new T.MeshLambertMaterial({color,...opts});
      m.color.convertSRGBToLinear();materials[key]=m;
    }return materials[key];
  }
  const wood=mat('wood',period.mahog?'#f5eee5':'#e0c3aa',{map:woodTex}),trim=mat('trim',period.mahog?'#f5e4ce':'#ffdfb6',{map:woodTex}),dark=mat('dark',period.mahog?'#9e8d80':'#a17e64',{map:woodTex}),panel=mat('panel',period.burl?'#d8c7b7':'#e7c7a6',{map:mapFrom(period.burl)??woodTex});
  const deskTop=mat('deskTop','#e8d9c6',{map:mapFrom(period.burl)??woodTex});
  // Separate polished veneer, dark mouldings, marble and aged brass.
  for(const m of [wood,trim,dark,panel,deskTop]){m.bumpMap=m.map;m.bumpScale=.0018;}
  // Shared mahogany tile is red-heavy. Calibrate linear channels (not baked colour)
  // to a more aged brown/walnut finish, keeping the original photographed grain.
  if(period.mahog){wood.color.setRGB(.90,2.35,4.0);trim.color.setRGB(.97,2.5,4.4);dark.color.setRGB(.64,1.52,2.6);}
  if(period.burl){panel.color.setRGB(.78,1.07,1.44);deskTop.color.setRGB(.86,1.18,1.58);}
  deskTop.envMapIntensity=.8;
  const wall=mat('wall','#ffffff',{map:wallpaperMap()}),ceiling=mat('ceiling','#ddd6bf'),cream=mat('cream','#eee0bf'),brass=mat('brass','#e0c89d',{map:mapFrom(period.brass)}),brassDark=mat('brassDark','#a38b67',{map:mapFrom(period.brass)}),stone=mat('stone','#e1d8c9',{map:mapFrom(period.marble)}),black=mat('black','#252b28');
  const plaster=mat('plaster','#eae0cb'),plasterShadow=mat('plasterShadow','#c9bea7');
  const candle=mat('electricalCandle','#ead5ad');
  const bulb=new T.MeshStandardMaterial({color:'#fff1d2',emissive:'#ffbe66',emissiveIntensity:1.55,roughness:.65,metalness:0});bulb.color.convertSRGBToLinear();bulb.emissive.convertSRGBToLinear();
  const green=mat('green','#6b7b63',{map:leatherTex}),red=mat('red','#c5a494',{map:mapFrom(period.leather)??leatherTex}),greenDark=mat('greenDark','#404e41',{map:leatherTex}),redDark=mat('redDark','#633a35',{map:leatherTex});
  const boxGeo=new T.BoxGeometry(1,1,1),boxVariants=new Map(),roundGeo=roundedBox(.18,4),sphereGeo=new T.SphereGeometry(1,12,8),cylGeo=new T.CylinderGeometry(1,1,1,14),torusGeo=new T.TorusGeometry(1,.12,6,16),smallRingGeo=new T.TorusGeometry(1,.12,5,10),smallSphereGeo=new T.SphereGeometry(1,8,5);
  function batch(geo,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
    if(!batches.has(geo))batches.set(geo,new Map());const group=batches.get(geo);if(!group.has(m))group.set(m,[]);group.get(m).push(tmp.matrix.clone());
  }
  function box(x,y,z,w,h,d,m,ry=0){
    // Enough samples for long planar surfaces without subdividing every book and handle.
    const dims=[w,h,d].map(v=>Math.max(1,Math.min(18,Math.ceil(v/.38))));
    const key=dims.join(':');let geo=boxGeo;
    if(dims.some(v=>v>1)){if(!boxVariants.has(key))boxVariants.set(key,new T.BoxGeometry(1,1,1,...dims));geo=boxVariants.get(key);}
    batch(geo,m,x,y,z,w,h,d,0,ry);
  }
  function round(x,y,z,w,h,d,m,ry=0){batch(roundGeo,m,x,y,z,w,h,d,0,ry);}
  function oval(x,y,z,w,h,d,m,rx=0,ry=0,rz=0){batch(sphereGeo,m,x,y,z,w,h,d,rx,ry,rz);}
  function smallOval(x,y,z,w,h,d,m,rx=0,ry=0,rz=0){batch(smallSphereGeo,m,x,y,z,w,h,d,rx,ry,rz);}
  function cyl(x,y,z,r,h,m,rx=0,ry=0,rz=0){batch(cylGeo,m,x,y,z,r,h,r,rx,ry,rz);}
  function ring(x,y,z,w,h,d,m,rx=0,ry=0,rz=0){batch(torusGeo,m,x,y,z,w,h,d,rx,ry,rz);}
  function smallRing(x,y,z,w,h,d,m,rx=0,ry=0,rz=0){batch(smallRingGeo,m,x,y,z,w,h,d,rx,ry,rz);}
  function mesh(geo,m,x,y,z,rx=0,ry=0,rz=0){const v=new T.Mesh(geo,m);v.position.set(x,y,z);v.rotation.set(rx,ry,rz);scene.add(v);return v;}
  // Architecture is real metric planar geometry; the baked and albedo UVs are separate.
  function surface(face,albedo,base,tileW,tileH,u0=0,v0=0,u1=1,v1=1,offset=0,whole=false,fallback=null){
    const g=surfaceGeometry(face,u0,v0,u1,v1,tileW,tileH,offset,whole);
    const m=surfaceMaterial(period[albedo],baked?period['light_'+face]:null,base,!whole);
    if(!period[albedo]&&fallback){m.map=fallback;m.color.set('#ffffff');}
    const o=new T.Mesh(g,m);o.name='Baked surface '+face;scene.add(o);return o;
  }
  const floor=surface('floor','parquet','#d9c5ae',1.45,1.45,0,0,1,1,-.016,false,period.parquet?null:floorMap());
  // SurfacePoint floor is sampled at 16mm; the rug top is 12mm. Same world-space light UV.
  surface('floor','rug','#ffffff',3.9,3.4,(-.15-1.95)/6.8+.5,-1.7/6.6+.5,(-.15+1.95)/6.8+.5,1.7/6.6+.5,-.004,true,period.rug?null:rugMap()).name='Baked rug';
  for(const face of ['north','south','west'])surface(face,'damask','#ffffff',.82,.82,0,0,1,1,0,false,period.damask?null:wallpaperMap());
  surface('ceiling','none','#ded6c2',1,1);
  surface('east','damask','#ffffff',.82,.82,0,0,1,1.02/3.49,0,false,period.damask?null:wallpaperMap());
  surface('east','damask','#ffffff',.82,.82,0,2.85/3.49,1,1,0,false,period.damask?null:wallpaperMap());
  for(const [a,b] of [[-3.3,-2.74],[-.28,.28],[2.74,3.3]])surface('east','damask','#ffffff',.82,.82,-b/6.6+.5,1.02/3.49,-a/6.6+.5,2.85/3.49,0,false,period.damask?null:wallpaperMap());
  function artMap(image,fallback){if(!image)return fallback();const t=new T.Texture(image);t.encoding=T.sRGBEncoding;t.anisotropy=4;t.needsUpdate=true;return t;}
  const windowMat=new T.MeshBasicMaterial({map:artMap(art.garden,gardenMap)});
  // Move the far photograph well beyond the glass. The immediate terrace and hedge are real 3D.
  mesh(new T.PlaneGeometry(20,7.2),windowMat,8.35,2.35,0,0,-Math.PI/2).name='Distant garden';
  const exterior=new T.Group();exterior.name='Garden geometry';scene.add(exterior);
  function gardenMesh(geo,material,x,y,z,sx=1,sy=1,sz=1,rx=0){
    const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.x=rx;exterior.add(o);return o;
  }
  function outdoorTex(key,rx,ry){const m=mapFrom(period[key],false,true);if(m)m.repeat.set(rx,ry);return m;}
  const flags=new T.MeshLambertMaterial({map:outdoorTex('flags',2,9),color:0xffffff});
  const gravel=new T.MeshLambertMaterial({map:outdoorTex('gravel',4,13),color:0xbcae94});
  const hedgeMat=new T.MeshLambertMaterial({map:outdoorTex('yew',1,1),color:0xd9e4b7});
  gardenMesh(new T.PlaneGeometry(1.65,7.6),flags,4.16,-.06,0,1,1,1,-Math.PI/2);
  gardenMesh(new T.PlaneGeometry(3.1,13),gravel,6.54,-.068,0,1,1,1,-Math.PI/2);
  const clipped=roundedBox(.16,9),hedgePos=clipped.attributes.position;
  for(let i=0;i<hedgePos.count;i++){
    const x=hedgePos.getX(i),y=hedgePos.getY(i),z=hedgePos.getZ(i),n=.012*Math.sin(29*x+17*z)*Math.cos(22*y-13*z)+.008*Math.sin(47*z+19*x);
    hedgePos.setXYZ(i,x+x*n*2,y+2*y*n,z+z*n*1.4);
  }
  clipped.computeVertexNormals();
  // Metric UVs: one yew tile every 0.8 m on every face, instead of one stretched per side.
  function hedge(x,y,z,sx,sy,sz){
    const g=clipped.clone(),a=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,tile=.8;
    for(let i=0;i<a.count;i++){
      const px=a.getX(i)*sx,py=a.getY(i)*sy,pz=a.getZ(i)*sz,nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
      if(ny>=nx&&ny>=nz)uv.setXY(i,px/tile,pz/tile);else if(nx>=nz)uv.setXY(i,pz/tile,py/tile);else uv.setXY(i,px/tile,py/tile);
    }
    return gardenMesh(g,hedgeMat,x,y,z,sx,sy,sz);
  }
  for(const z of [-2.64,2.64])hedge(5.08,.46,z,.72,.95,3.60);
  // A gap along the central gravel walk preserves the garden view. Low return hedges add stereo depth.
  for(const z of [-4.47,4.47])hedge(6.26,.43,z,2.1,.88,.62);
  
  const drape=mat('drape','#a39882',{map:mapFrom(period.brocade,false,true)??leatherTex,side:T.DoubleSide}),curtain=curtainMesh();
  for(const z of [-1.52,1.52]){
    box(3.25,1.00,z,.37,.11,2.56,cream);box(3.28,2.86,z,.17,.13,2.54,cream);
    for(const zz of [z-1.22,z,z+1.22])box(3.28,1.93,zz,.12,1.91,.067,cream);
    box(3.28,1.90,z,.12,.065,2.45,cream);
    for(const zz of [z-.61,z+.61]){box(3.28,2.36,zz,.08,.91,.032,cream);box(3.28,1.45,zz,.08,.91,.032,cream);}
    // The north window meets the projecting bookcase: stop the rod short and stack that drape narrower.
    const rodFrom=z<0?-2.385:z-1.45,rodTo=z+1.45;
    cyl(3.05,2.99,(rodFrom+rodTo)/2,.035,rodTo-rodFrom,brass,Math.PI/2);for(const zz of [rodFrom,rodTo])oval(3.05,2.99,zz,.052,.052,.052,brass);
    for(const sign of [-1,1]){
      const tight=z<0&&sign<0,zz=tight?-2.155:z+sign*1.22,gather=tight?.60:1;
      batch(curtain,drape,2.975,1.53,zz,1,1,gather);
      // Real looped cord and tassel, not a bar passing through the fabric.
      ring(2.945,1.585,zz,.085,.200*gather,.28,brassDark,Math.PI/2-sign*.16);
      cyl(2.852,1.50,zz+sign*.07*gather,.012,.13,brassDark);
      smallOval(2.852,1.425,zz+sign*.07*gather,.026,.057,.026,brass);
      for(let i=0;i<5;i++){const q=zz+(i-2)*.122*gather;smallRing(3.05,2.99,q,.047,.047,.047,brassDark,0,Math.PI/2);}
    }
  }
  // Multilayer panelling and cornice; window/door trim in cream and stained oak.
  for(const z of [-3.20,3.20]){
    const f=z<0?1:-1;
    box(0,.15,z,6.7,.30,.10,dark);box(0,.31,z+f*.045,6.7,.035,.15,trim);box(0,1.01,z,6.7,.11,.14,trim);box(0,1.09,z+f*.027,6.7,.04,.16,dark);
    // Continuous stile behind the raised panels, so no wallpaper shows between them.
    box(0,.66,f*-3.205,6.7,.72,.05,dark);
    box(0,3.36,z,6.7,.14,.14,cream);box(0,3.28,z+f*.04,6.7,.05,.18,cream);box(0,3.42,z+f*.06,6.7,.05,.25,cream);
    for(let x=-3.05;x<3.2;x+=.82){
      box(x,.57,z,.78,.76,.07,wood);box(x,.57,z+f*.057,.66,.61,.025,dark);box(x,.57,z+f*.073,.56,.51,.025,panel);
      for(const q of [-1,1]){box(x+q*.31,.57,z+f*.09,.024,.60,.028,trim);box(x,.57+q*.29,z+f*.09,.64,.024,.028,trim);}
    }
  }
  for(const x of [-3.31,3.31]){
    const f=x<0?1:-1;
    box(x,.15,0,.10,.30,6.5,dark);box(x+f*.045,.31,0,.15,.035,6.5,trim);box(x,1.01,0,.14,.11,6.5,trim);
    box(f*-3.305,.66,0,.05,.72,6.5,dark);
    box(x,3.36,0,.14,.14,6.5,cream);box(x+f*.04,3.28,0,.18,.05,6.5,cream);
    for(let z=-2.85;z<3.2;z+=.82){box(x,.57,z,.07,.76,.78,wood);box(x+f*.06,.57,z,.025,.61,.66,dark);box(x+f*.075,.57,z,.03,.51,.56,panel);}
  }
  if(period.cornice)for(const face of ['north','south','east','west'])surface(face,'cornice','#ffffff',.8,.22,0,3.12/3.49,1,3.34/3.49,.045,false,null);
  // Shallow Georgian plaster ceiling panels and an inset picture rail. All are real
  // geometry, clear of the player's head and the two approved navigation spots.
  for(const z of [-2.84,2.84]){
    box(0,3.453,z,6.12,.046,.16,plaster);
    box(0,3.416,z,6.10,.028,.065,plasterShadow);
    box(0,2.92,z<0?-3.15:3.15,6.54,.032,.040,trim);
  }
  for(const x of [-3.02,3.02]){
    box(x,3.453,0,.16,.046,5.75,plaster);
    box(x,3.416,0,.065,.028,5.68,plasterShadow);
  }
  for(const side of [-1,1]){
    box(side*1.99,3.462,0,.065,.036,4.96,plaster);
    box(0,3.462,side*2.47,4.00,.036,.065,plaster);
  }
  const fixtureX=CHANDELIER.x,fixtureZ=CHANDELIER.z;
  // Concentric ceiling rose, fluted fan petals and hanging spindle.
  cyl(fixtureX,3.455,fixtureZ,.49,.055,plaster);
  ring(fixtureX,3.412,fixtureZ,.455,.455,.105,plasterShadow,Math.PI/2);
  ring(fixtureX,3.401,fixtureZ,.405,.405,.115,plaster,Math.PI/2);
  ring(fixtureX,3.389,fixtureZ,.217,.217,.11,plaster,Math.PI/2);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;smallOval(fixtureX+.315*Math.cos(a),3.397,fixtureZ+.315*Math.sin(a),.101,.031,.047,plaster,0,-a);
  }
  const stemProfile=[[.10,3.38],[.13,3.345],[.095,3.30],[.045,3.245],[.031,3.07],[.066,3.02],[.094,2.955],[.12,2.93],[.086,2.885],[.033,2.84]];
  mesh(new T.LatheGeometry(stemProfile.slice().reverse().map(([r,y])=>new T.Vector2(r,y)),20),brass,fixtureX,0,fixtureZ);
  oval(fixtureX,2.825,fixtureZ,.065,.073,.065,brassDark);oval(fixtureX,2.75,fixtureZ,.024,.044,.024,brass);
  // Six curved cast arms and individual electric candle sleeves.
  const armCurve=new T.CatmullRomCurve3([new T.Vector3(.07,2.90,0),new T.Vector3(.18,2.79,0),new T.Vector3(.37,2.79,0),new T.Vector3(.49,2.85,0),new T.Vector3(.51,2.94,0)]);
  const armGeo=new T.TubeGeometry(armCurve,16,.017,7,false);
  for(const {a,x:px,z:pz,y:bulbY} of chandelierBulbs()){
    batch(armGeo,brass,fixtureX,0,fixtureZ,1,1,1,0,a);
    cyl(px,2.947,pz,.069,.021,brassDark);cyl(px,2.967,pz,.049,.024,brass);
    cyl(px,3.022,pz,.021,.10,candle);smallOval(px,bulbY,pz,.018,.036,.018,bulb);
  }
    // Tall bookcases with cornices, recessed backs and individually varied cloth/leather spines.
  const books=['#ffffff','#decbae','#e4d9c7','#ffffff','#e4cbb9','#c8d3c4','#d0bfa5'].map((col,i)=>mat('book'+i,period.books?col:['#784238','#455d4a','#48443c','#a08046','#76503c','#3e5660','#464949'][i],{map:croppedMap(period.books,(i%6)/6,0,1/6,1)??leatherTex}));
  for(const center of [-2.18,2.18]){
    box(center,1.78,-3.08,1.98,2.90,.30,dark);
    for(const x of [center-1,center+1]){box(x,1.77,-2.76,.11,2.90,.49,wood);box(x,1.77,-2.50,.055,2.78,.036,trim);}
    for(let level=0;level<5;level++){
      const y=.42+level*.55;
      box(center,y,-2.75,1.98,.081,.49,wood);box(center,y+.008,-2.494,1.98,.038,.032,trim);let x=center-.90;
      while(x<center+.87){
        const bw=.055+rng()*.085,bh=.25+rng()*.23;
        if(x+bw>center+.92)break;
        const b=books[Math.floor(rng()*books.length)],bh0=y+.042+bh/2;
        box(x+bw/2,bh0,-2.66,bw-.007,bh,.24,b);
        for(const offset of [.038,bh-.045])box(x+bw/2,y+.043+offset,-2.537,bw-.016,.008,.007,brassDark);
        if(rng()<.72){box(x+bw/2,y+.043+bh*.63,-2.537,bw-.021,.036,.008,dark);box(x+bw/2,y+.043+bh*.63,-2.532,bw-.032,.005,.006,brass);}
        x+=bw;
        if(rng()<.07)x+=.025;
      }
    }
    for(const [yy,width,depth,thick] of [[3.17,2.03,.49,.10],[3.25,2.12,.54,.07],[3.31,2.18,.59,.04]])box(center,yy,-2.76,width,thick,depth,trim);
    box(center,.21,-2.77,2.08,.16,.52,dark);
    for(const side of [-1,1]){
      const x=center+side*.985;
      box(x,1.79,-2.45,.106,2.74,.048,trim);
      for(const q of [-1,0,1])box(x+q*.029,1.79,-2.416,.012,2.46,.014,dark);
      box(x,.38,-2.427,.16,.12,.08,trim);box(x,3.105,-2.427,.17,.12,.085,trim);
      smallOval(x,3.03,-2.403,.044,.056,.015,brassDark);
    }
    for(let x=center-.91;x<center+.94;x+=.128)box(x,3.15,-2.45,.071,.034,.045,trim);
  }
  // Carved marble aspect: photographed relief on the real separately modelled surround.
  const fpHead=mat('fpHead','#ffffff',{map:croppedMap(period.fireplace,.08,.04,.84,.19)});
  const fpSide=mat('fpSide','#ffffff',{map:croppedMap(period.fireplace,.036,.25,.19,.68)});
  const firebrick=mat('firebrick','#6b5650',{map:mapFrom(period.brick)});
  const giltRelief=mat('giltRelief','#ffffff',{map:mapFrom(period.gilt)});
  for(const m of [fpHead,fpSide])if(m.map){m.bumpMap=m.map;m.bumpScale=.009;}
  // Fireplace: inset firebox, moulded surround, grate, hearth, mantel clock and candlesticks.
  box(0,.42,-3.11,1.08,.85,.16,firebrick);
  box(0,.09,-2.76,1.82,.15,.82,stone);box(0,.94,-2.86,1.72,.23,.47,stone);box(0,.94,-2.612,1.71,.19,.026,period.fireplace?fpHead:stone);
  for(const x of [-.68,.68]){
    box(x,.48,-2.91,.28,.84,.40,stone);box(x,.47,-2.677,.18,.67,.045,period.fireplace?fpSide:cream);box(x,.13,-2.68,.31,.11,.12,stone);
    for(const xx of [x-.06,x,x+.06])box(xx,.48,-2.635,.021,.56,.02,stone);
  }
  // Layered marble shelf, carved cornice, projecting corbels and deeper opening trim.
  box(0,1.045,-2.73,1.84,.045,.55,stone);box(0,1.088,-2.72,1.94,.041,.62,stone);box(0,1.128,-2.72,1.99,.039,.66,stone);
  for(let x=-.77;x<.80;x+=.14)box(x,1.013,-2.584,.072,.054,.047,stone);
  for(const x of [-.68,.68]){
    box(x,.88,-2.634,.31,.061,.095,stone);
    box(x,.831,-2.624,.236,.038,.071,stone);
    box(x,.14,-2.625,.30,.065,.09,stone);
  }
  // Small real rosette and relief leaf fan in the carved central frieze.
  oval(0,.944,-2.584,.071,.065,.019,stone);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;smallOval(.10*Math.cos(a),.944+.061*Math.sin(a),-2.583,.044,.018,.017,stone,0,0,a);}
  for(const sgn of [-1,1])for(let i=0;i<4;i++){const x=sgn*(.22+i*.07);smallOval(x,.947-.009*i,-2.583,.043,.018,.016,stone,0,0,sgn*(.55-i*.11));}
  for(const x of [-.527,.527])box(x,.49,-2.707,.035,.72,.038,stone);
  box(0,.84,-2.704,1.055,.046,.048,stone);
  for(const x of [-.39,-.26,-.13,0,.13,.26,.39])box(x,.23,-2.801,.026,.28,.027,black);
  box(0,.34,-2.80,.89,.035,.042,black);box(0,.13,-2.80,.89,.04,.045,black);
  const log=mat('log','#71645a',{map:mapFrom(period.charlog)}),endgrain=mat('logEnd','#8e765a');
  for(const [x,y,z,rz,ry,len,r] of [[-.20,.22,-3.00,1.47,.10,.46,.085],[.14,.20,-2.96,1.64,.2,.39,.066],[-.045,.30,-3.00,1.58,-.16,.35,.072]]){
    batch(cylGeo,log,x,y,z,r,len,r,0,ry,rz);
    oval(x+len*.49,y,z,.014,r*.90,r*.90,endgrain);
  }
  // Brass rail and wrought-iron fender stand above the real hearth, not painted into it.
  for(const x of [-.84,.84]){
    box(x,.18,-2.55,.026,.038,.44,black);
    box(x,.28,-2.55,.030,.024,.44,brass);
    for(const z of [-2.73,-2.55,-2.37])cyl(x,.225,z,.014,.10,black);
    cyl(x,.239,-2.37,.024,.16,brass);oval(x,.328,-2.37,.032,.031,.032,brass);
  }
  box(0,.18,-2.37,1.68,.038,.034,black);box(0,.28,-2.37,1.68,.025,.032,brass);
  for(let x=-.75;x<.80;x+=.115)cyl(x,.23,-2.37,.012,.102,black);
  // Framed ancestor portrait, an original illustrative canvas.
  box(0,2.14,-3.17,1.15,1.32,.08,dark);box(0,2.14,-3.12,1.10,1.27,.065,brassDark);
  for(const x of [-.51,.51]){box(x,2.14,-3.067,.073,1.22,.055,period.gilt?giltRelief:brass);box(x*.89,2.14,-3.041,.018,1.15,.023,brassDark);}
  for(const y of [1.53,2.75]){box(0,y,-3.067,1.10,.066,.055,period.gilt?giltRelief:brass);box(0,2.14+(y-2.14)*.9,-3.041,.94,.018,.026,brassDark);}
  mesh(new T.PlaneGeometry(.91,1.09),new T.MeshBasicMaterial({map:artMap(art.portrait,portraitMap)}),0,2.14,-3.04);
  const clockFace=texture((g,w,h)=>{g.fillStyle='#e2d5b1';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#433b32';g.font='24px Georgia';for(let i=1;i<=12;i++){const a=i/12*Math.PI*2;g.fillText(String(i),w/2+Math.sin(a)*w*.36,h/2-Math.cos(a)*h*.36);}g.strokeStyle='#49382b';g.lineWidth=4;g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w*.37,h*.33);g.moveTo(w/2,h/2);g.lineTo(w*.70,h*.37);g.stroke();},128,128);
  round(0,1.24,-2.70,.34,.27,.15,dark);ring(0,1.27,-2.615,.118,.118,.095,brass);mesh(new T.CircleGeometry(.107,24),new T.MeshBasicMaterial({map:clockFace}),0,1.27,-2.603);
  for(const x of [-.65,.65]){
    if(placeModel(art.models,'candelabra',scene,x,1.149,-2.73,0,.53,.53,.53))modelSources.candelabra++;
    else {cyl(x,1.16,-2.68,.075,.035,brass);cyl(x,1.27,-2.68,.025,.20,brass);cyl(x,1.385,-2.68,.047,.035,brass);cyl(x,1.455,-2.68,.022,.12,cream);}
  }
  // Polished writing table; shaped feet and drawer fronts.
  const dx=-.35,dz=-.32;
  round(dx,.77,dz,1.67,.09,.90,deskTop);box(dx,.714,dz,1.63,.045,.86,dark);box(dx,.62,dz,1.53,.17,.76,wood);
  const turned=new T.LatheGeometry([new T.Vector2(.055,0),new T.Vector2(.07,.035),new T.Vector2(.05,.085),new T.Vector2(.042,.18),new T.Vector2(.065,.30),new T.Vector2(.052,.37),new T.Vector2(.07,.46),new T.Vector2(.08,.51),new T.Vector2(.08,.59)],14);
  for(const x of [dx-.69,dx+.69])for(const z of [dz-.34,dz+.34]){batch(turned,wood,x,.045,z,1,1,1);box(x,.58,z,.15,.12,.15,trim);}
  for(const x of [dx-.48,dx,dx+.48]){box(x,.63,dz+.397,.43,.115,.035,panel);box(x,.63,dz+.421,.39,.082,.022,dark);box(x,.63,dz+.438,.35,.059,.013,wood);box(x,.63,dz+.452,.085,.027,.014,brassDark);ring(x,.619,dz+.468,.045,.026,.040,brass);}
  // Leather-topped blotter and real separate closed/open letter meshes.
  round(dx,.826,dz+.17,.91,.022,.56,greenDark);
  for(const x of [dx-.429,dx+.429])box(x,.841,dz+.17,.013,.006,.525,brassDark);
  for(const z of [dz-.095,dz+.435])box(dx,.841,z,.85,.006,.013,brassDark);
  const letter=mesh(new T.PlaneGeometry(.31,.19),new T.MeshLambertMaterial({map:letterMap(LETTER_QUOTE),side:T.DoubleSide}),LETTER_POSITION.x,LETTER_POSITION.y,LETTER_POSITION.z,-Math.PI/2,0,-.08);
  const envelope=mesh(new T.PlaneGeometry(.30,.18),new T.MeshLambertMaterial({map:envelopeMap(),side:T.DoubleSide}),LETTER_POSITION.x,LETTER_POSITION.y,LETTER_POSITION.z,-Math.PI/2,0,-.08);
  letter.name='Open letter';envelope.name='Sealed envelope';letter.visible=false;
  const letterHit=mesh(new T.BoxGeometry(.37,.10,.25),new T.MeshBasicMaterial({visible:false}),LETTER_POSITION.x,LETTER_POSITION.y,LETTER_POSITION.z);letterHit.name='Letter hit area';
  const brackets=new T.BufferGeometry(),marks=[];
  for(const x of [-1,1])for(const z of [-1,1]){
    marks.push(x*.186,.003,z*.121,x*.139,.003,z*.121,x*.186,.003,z*.121,x*.186,.003,z*.08);
  }
  brackets.setAttribute('position',new T.Float32BufferAttribute(marks,3));
  const letterHover=new T.LineSegments(brackets,new T.LineBasicMaterial({color:'#f6dfa4'}));
  letterHover.position.set(LETTER_POSITION.x,LETTER_POSITION.y+.015,LETTER_POSITION.z);letterHover.visible=false;scene.add(letterHover);
  round(dx+.55,.839,dz-.11,.28,.066,.36,redDark);box(dx+.55,.875,dz-.11,.249,.042,.330,cream);box(dx+.55,.901,dz-.11,.282,.015,.362,red);
  box(dx+.55,.875,dz-.279,.28,.057,.024,redDark);
  // Porcelain, saucer, teaspoon, tray and brass-shaded lamp.
  round(dx-.50,.825,dz+.12,.40,.026,.28,brassDark);
  const hasTea=art.models?.cup&&art.models?.saucer;
  if(hasTea){
    const a=placeModel(art.models,'saucer',scene,dx-.47,.839,dz+.13,0,1,1,1);
    const b=placeModel(art.models,'cup',scene,dx-.47,.844,dz+.13,-.55,1,1,1);
    modelSources.tea=a&&b;
    if(modelSources.tea)cyl(dx-.47,.900,dz+.13,.0455,.0018,mat('tea','#6b442b'));
  }
  if(!modelSources.tea){
  cyl(dx-.47,.852,dz+.13,.092,.019,cream);ring(dx-.47,.864,dz+.13,.075,.075,.065,brassDark,Math.PI/2);
  mesh(new T.CylinderGeometry(.056,.041,.070,24,1,true),new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,map:leatherTex}),dx-.47,.903,dz+.13);
  cyl(dx-.47,.934,dz+.13,.052,.003,mat('tea','#6b442b'));ring(dx-.47,.938,dz+.13,.054,.054,.024,brass,Math.PI/2);
  ring(dx-.405,.91,dz+.13,.024,.028,.018,cream);}
  oval(dx-.35,.852,dz+.198,.023,.006,.035,brass);box(dx-.35,.854,dz+.245,.010,.008,.085,brass);
  cyl(-1.04,.843,-.56,.14,.032,brassDark);cyl(-1.04,.87,-.56,.105,.038,brass);cyl(-1.04,1.045,-.56,.023,.33,brass);
  oval(-1.04,1.04,-.56,.044,.096,.044,brassDark);
  const linen=mapFrom(period.linen);const shade=new T.MeshLambertMaterial({map:linen,emissiveMap:linen,color:'#f6deb3',side:T.DoubleSide,emissive:'#e4b879',emissiveIntensity:.94});shade.color.convertSRGBToLinear();shade.emissive.convertSRGBToLinear();
  mesh(new T.CylinderGeometry(.11,.228,.23,24,1,true),shade,-1.04,1.238,-.56);
  ring(-1.04,1.125,-.56,.226,.226,.014,brassDark,Math.PI/2);ring(-1.04,1.35,-.56,.11,.11,.016,brassDark,Math.PI/2);
  // Rounded upholstered chairs with rolled arms, piping, buttoned backs and turned feet.
  function chair(x,z,m,deep){
    round(x,.35,z,.76,.21,.73,deep);round(x,.50,z+.035,.60,.19,.59,m);
    round(x,.87,z-.31,.76,.73,.23,deep);
    round(x,.85,z-.19,.64,.60,.135,m);
    for(const xx of [x-.345,x+.345]){
      round(xx,.66,z,.19,.31,.72,m);oval(xx,.74,z+.285,.108,.103,.119,m);
      for(const zz of [z-.25,z+.25]){cyl(xx,.16,zz,.039,.19,wood);oval(xx,.07,zz,.055,.055,.055,dark);}
      for(const yy of [.40,.70])oval(xx+Math.sign(xx-x)*.094,yy,z+.20,.009,.009,.009,brass);
    }
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)oval(x+(i-1)*.18,.74+j*.13,z-.105,.016,.016,.009,deep);
    for(let i=0;i<6;i++)oval(x-.28+i*.112,.40,z+.371,.010,.010,.008,brass);
  }
  for(const [x,z,m,deep,yaw] of [[-1.61,.91,green,greenDark,.12],[1.82,.56,red,redDark,-.18]]){
    if(placeModel(art.models,'armchair',scene,x,0,z,yaw,.91,1.12,.96))modelSources.chairs++;
    else chair(x,z,m,deep);
  }
  // Sofa on the west wall, visible when turning; shaped cushions and separate arms.
  modelSources.sofa=placeModel(art.models,'canape',scene,-2.87,0,-.39,Math.PI/2,1.07,1.36,1.13);
  if(!modelSources.sofa){
  round(-2.87,.36,-.39,.77,.30,1.67,greenDark);round(-3.17,.82,-.39,.24,.70,1.65,greenDark);
  for(const z of [-.77,-.01]){round(-2.83,.57,z,.64,.20,.72,green);round(-3.04,.83,z,.13,.56,.72,green);}
  for(const z of [-1.17,.39]){round(-2.86,.68,z,.82,.32,.22,green);oval(-2.52,.72,z,.12,.11,.125,green);}
  }
  // A small period reading table and marble bust occupy the otherwise bare west corner.
  // Keep the 0.9m route between the chairs and the active viewpoint clear.
  modelSources.sideTable=placeModel(art.models,'tilttop',scene,-2.85,0,1.86,.12,.49,.72,.49);
  if(modelSources.sideTable)modelSources.bust=placeModel(art.models,'bust',scene,-2.85,.724,1.86,.8,.83,.83,.83);
  // Door clearly closed, not a navigation target in this excerpt.
  box(-1.82,1.23,3.12,1.23,2.48,.11,trim);box(-1.82,1.23,3.057,1.04,2.27,.065,wood);
  for(const y of [.60,1.72]){box(-1.82,y,3.012,.81,.90,.029,dark);box(-1.82,y,2.991,.72,.81,.026,panel);}
  oval(-1.42,1.04,2.95,.044,.044,.041,brass);
  // Solid layered door architrave: the letter excerpt still has no exit interaction.
  for(const x of [-2.46,-1.18]){
    box(x,1.265,3.072,.125,2.53,.145,trim);box(x,1.265,2.989,.043,2.40,.035,dark);
    box(x,.125,3.025,.171,.22,.11,trim);
  }
  box(-1.82,2.545,3.062,1.48,.14,.16,trim);box(-1.82,2.635,3.041,1.57,.055,.21,dark);
  for(const y of [.35,1.94])cyl(-2.31,y,2.965,.022,.13,brassDark);
  box(-1.42,.97,2.967,.052,.17,.018,brassDark);
  function wallFrame(x,y,z,w,h,yaw,artTexture){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    function piece(px,py,pz,ww,hh,dd,m){box(x+c*px+s*pz,y+py,z-s*px+c*pz,ww,hh,dd,m,yaw);}
    piece(0,0,0,w+.17,h+.17,.050,dark);
    for(const sign of [-1,1]){
      piece(sign*(w/2+.065),0,.035,.112,h+.19,.065,trim);
      piece(0,sign*(h/2+.065),.035,w+.20,.112,.065,trim);
      piece(sign*(w/2+.032),0,.071,.044,h+.072,.035,giltRelief);
      piece(0,sign*(h/2+.032),.071,w+.075,.044,.035,giltRelief);
      piece(sign*(w/2+.014),0,.097,.016,h+.031,.018,brass);
      piece(0,sign*(h/2+.014),.097,w+.031,.016,.018,brass);
    }
    mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:artTexture}),x+s*.070,y,z+c*.070,0,yaw);
  }
  wallFrame(1.05,2.13,3.172,1.50,1.125,Math.PI,artMap(art.landscape,gardenMap));
  wallFrame(-3.273,2.16,-.39,1.37,1.00,Math.PI/2,estatePlanMap());
  // Early electric wall sconces flank the landscape and light the rear wall.
  const sconceArm=new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0,2.105,3.09),new T.Vector3(0,2.02,2.98),new T.Vector3(0,2.052,2.837),new T.Vector3(0,2.165,2.837)]),14,.016,7,false);
  for(const x of [-.05,2.15]){
    oval(x,2.15,3.125,.074,.164,.035,brassDark);oval(x,2.15,3.09,.043,.112,.019,brass);
    batch(sconceArm,brass,x,0,0,1,1,1);
    cyl(x,2.166,2.837,.067,.025,brassDark);cyl(x,2.193,2.837,.046,.025,brass);
    cyl(x,2.246,2.837,.020,.10,candle);smallOval(x,2.31,2.837,.017,.031,.017,bulb);
  }
  // Thomas: provisional original, clothed scale/pose study; not a production face or rig.
  const actor=new T.Group();actor.position.set(.98,0,-.77);scene.add(actor);
  // A single diffuse footprint follows visibility; no realtime shadow pass.
  const contact=new T.Mesh(new T.PlaneGeometry(.78,.70),new T.MeshBasicMaterial({map:contactMap(),transparent:true,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.position.set(-.08,.016,.025);actor.add(contact);
  function part(geo,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,parent=actor){const p=new T.Mesh(geo,m);p.position.set(x,y,z);p.scale.set(sx,sy,sz);p.rotation.set(rx,ry,rz);parent.add(p);return p;}

  const suit=mat('suit','#353d37',{map:leatherTex}),suitShade=mat('suitShade','#232b27'),shirt=mat('shirt','#ede6d6'),skin=mat('skin','#bc997c'),skinShade=mat('skinShade','#a78268'),hair=mat('hair','#45362b'),eye=mat('eye','#4d3b32');
  const shoe=mat('shoe','#202522'),sole=mat('sole','#111915');
  const torso=new T.Group();torso.position.y=1.22;actor.add(torso);
  part(jacketShape(),suit,0,0,0,1,1,1,0,0,0,torso);
  // White bib, turned collar and dark bow tie, with a closed dark waistcoat below.
  part(roundGeo,shirt,0,.154,.117,.085,.168,.013,0,0,0,torso);
  for(const sign of [-1,1]){
    part(roundGeo,suitShade,sign*.080,.07,.119,.042,.30,.022,0,0,sign*.23,torso);
    part(roundGeo,shirt,sign*.035,.244,.125,.052,.042,.022,0,0,sign*.35,torso);
    part(roundGeo,suitShade,sign*.027,.202,.137,.05,.029,.021,0,0,-sign*.20,torso);
    // Sleeves and narrowed cuffs meet naturally angled hands at the waist.
    part(sphereGeo,suit,sign*.183,.066,0,.061,.199,.063,0,0,sign*-.10,torso);
    part(sphereGeo,suit,sign*.165,-.17,.09,.057,.147,.061,-.72,0,sign*-.42,torso);
    part(roundGeo,shirt,sign*.106,-.25,.174,.056,.046,.052,-.3,0,0,torso);
    part(sphereGeo,skin,sign*.061,-.269,.201,.058,.026,.030,0,0,sign*.12,torso);
    // Connect shoes and trouser hems. Sole starts at the floor, leg ends inside shoe upper.
    part(new T.CylinderGeometry(.077,.053,.825,12),suit,sign*.092,.548,0,1,1,1,0,0,sign*.014);
    part(roundGeo,sole,sign*.096,.032,.055,.142,.054,.255);
    part(roundGeo,shoe,sign*.096,.079,.048,.119,.122,.238);
    part(sphereGeo,shoe,sign*.096,.066,.131,.060,.045,.092);
  }
  part(roundGeo,suitShade,0,.203,.145,.031,.032,.020,0,0,0,torso);
  for(const y of [.012,-.088,-.188])part(sphereGeo,brassDark,0,y,.127,.008,.008,.005,0,0,0,torso);
  part(new T.CylinderGeometry(.043,.05,.116,12),skin,0,1.51,0);
  const head=new T.Group();head.position.set(0,1.65,.015);actor.add(head);
  part(headShape(),skin,0,0,0,1,1,1,0,0,0,head);
  // Hair follows a cap rather than a sphere entirely covering the face.
  const hairCap=new T.SphereGeometry(1,20,12,0,Math.PI*2,0,1.24);
  part(hairCap,hair,0,.013,-.006,.093,.126,.093,0,0,0,head);
  part(sphereGeo,hair,-.021,.103,.038,.067,.029,.050,0,0,-.24,head);
  for(const sign of [-1,1]){
    part(sphereGeo,skin,sign*.085,-.006,-.001,.013,.028,.022,0,0,0,head);
    part(sphereGeo,eye,sign*.035,.015,.079,.012,.0047,.004,0,0,sign*.02,head);
    part(roundGeo,hair,sign*.035,.030,.079,.028,.005,.005,0,0,sign*.06,head);
  }
  part(roundGeo,skinShade,0,-.055,.083,.038,.004,.005,0,0,0,head);
  actor.name='Thomas provisional character study';
  // Static instances are allocated once, with conservative bounds. Three r128 does not cull instance meshes.
  for(const [geo,group] of batches)for(const [m,matrices] of group){const inst=new T.InstancedMesh(geo,m,matrices.length);matrices.forEach((v,i)=>inst.setMatrixAt(i,v));inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere?.();scene.add(inst);}
  return {letter,envelope,letterHit,letterHover,actor,torso,head,spots:SPOTS,floor,modelSources,baked,materialSources:Object.keys(period).filter(k=>period[k]&&!k.startsWith('light_')),artSources:{garden:Boolean(art.garden),portrait:Boolean(art.portrait),landscape:Boolean(art.landscape)},fixtureCount:lamps.length};
}
