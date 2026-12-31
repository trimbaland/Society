// How the household moves. Arms and legs are solved every frame from where the hands and feet should be, so hands
// travel through space instead of joints being blended, and feet stay where they are put. Hands have three joints
// to a finger. Gestures come from the speech: raise, stroke, hold, return, rest.
const T=globalThis.THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);},jerk=u=>u*u*u*(u*(6*u-15)+10);
export const B={ROOT:0,SPINE:1,HEAD:2,LFINGERS:13,RFINGERS:28,LFOOT:43,RFOOT:44,LEYE:45,REYE:46};
const SIDE={[-1]:{U:3,L:4,H:5,F:13,W:47,T:9,S:10,A:43},[1]:{U:6,L:7,H:8,F:28,W:48,T:11,S:12,A:44}};

// ---- Poses: metres on the 1.77 m figure, x towards the figure's own side -------------------------------------
// at: wrist, pole: where the elbow points, dir: fingers, palm: the way the palm faces, f: fold of thumb..little, s: spread.
const P=(at,pole,dir,palm,f,s=0)=>Float64Array.of(...at,...pole,...dir,...palm,...f,s);
const same=p=>({1:p,[-1]:p});
export const POSES={
  clasp:{1:P([.078,1.022,.212],[.42,-.35,-1],[-.93,-.36,.05],[-.05,-.14,-1],[.42,.44,.50,.56,.64],-.055),[-1]:P([.072,.992,.172],[.42,-.35,-1],[-.95,-.28,.10],[-.02,.10,-1],[.30,.50,.52,.54,.56],-.055)},
  behind:{1:P([.066,1.000,-.250],[.80,-.15,-.25],[-.88,-.46,-.06],[.05,.10,-1],[.30,.55,.60,.65,.70],-.03),[-1]:P([.088,.935,-.170],[.80,-.15,-.25],[-.86,-.50,-.02],[.05,.10,-1],[.30,.45,.50,.55,.60],-.03)},
  lap:{1:P([.120,1.060,.250],[.55,-.30,-.8],[-.42,-.16,.90],[-.15,-1,-.15],[.25,.34,.40,.46,.52]),[-1]:P([.120,1.060,.250],[.55,-.30,-.8],[-.42,-.16,.90],[-.15,-1,-.15],[.25,.30,.38,.46,.54])},
  table:{1:P([.112,1.243,.300],[.75,-.5,-.45],[-.93,-.12,.24],[-.06,-1,-.02],[.26,.20,.25,.30,.36],-.04),[-1]:P([.108,1.215,.318],[.75,-.5,-.45],[-.95,-.03,.16],[-.02,-1,-.02],[.22,.16,.20,.24,.30],-.04)}, // laid one over the other on the cloth
  easy:{1:P([.250,.925,.040],[.35,.05,-1],[.00,-.98,.18],[-.93,-.05,-.37],[.20,.26,.36,.46,.54]),[-1]:P([.252,.932,.062],[.35,.05,-1],[-.04,-.96,.26],[-.90,-.05,-.43],[.24,.34,.42,.48,.52])},
  sides:same(P([.232,.925,.060],[.35,.05,-1],[-.06,-.97,.24],[-.90,-.05,-.43],[.16,.20,.28,.36,.44])),
  lapel:{1:P([.250,.925,.040],[.35,.05,-1],[.00,-.98,.18],[-.93,-.05,-.37],[.20,.26,.36,.46,.54]),[-1]:P([.128,1.206,.176],[.80,-.7,-.35],[-.66,.70,.05],[-.25,-.20,-.95],[.30,.62,.70,.76,.80])},
  think:{1:P([.070,1.392,.150],[.22,-1,.12],[-.30,.93,-.22],[-.50,-.10,-.86],[.34,.46,.66,.78,.86]),[-1]:P([-.050,1.120,.170],[.45,-.6,-.6],[-.98,.10,-.10],[.02,.55,-.83],[.20,.30,.34,.38,.42])}, // a hand up by the chin, the other arm across
  hold:same(P([.140,1.062,.238],[.62,-.7,-.45],[-.50,.66,.56],[-.52,.36,-.78],[.62,.30,.36,.44,.52],-.02))
};
const G={
  offer:[P([.185,1.105,.245],[.45,-.8,-.55],[-.10,.10,.98],[-.62,.76,-.15],[.18,.26,.32,.38,.44],.03),P([.235,1.120,.300],[.45,-.8,-.55],[.10,.16,.97],[-.42,.90,-.16],[.10,.14,.20,.28,.34],.07)],
  turn:[P([.165,1.075,.240],[.45,-.8,-.55],[-.35,.05,.93],[-.86,.30,-.36],[.24,.38,.46,.54,.60]),P([.205,1.065,.265],[.45,-.8,-.55],[-.08,.02,.98],[-.66,.72,-.05],[.16,.22,.30,.40,.46],.04)],
  dismiss:[P([.150,1.150,.250],[.50,-.7,-.55],[-.45,.20,.87],[-.35,-.86,-.10],[.20,.36,.44,.50,.55]),P([.275,1.105,.265],[.50,-.7,-.55],[.35,-.05,.93],[-.05,-.99,-.05],[.14,.16,.22,.28,.32],.05)],
  pinch:[P([.170,1.160,.235],[.45,-.8,-.55],[-.22,.52,.82],[-.62,-.45,.62],[.42,.62,.60,.62,.66]),P([.170,1.125,.285],[.45,-.8,-.55],[-.16,.28,.95],[-.66,-.66,.30],[.46,.66,.46,.44,.46])],
  firm:[P([.150,1.215,.235],[.45,-.8,-.55],[-.28,.42,.86],[-.80,-.52,.10],[.22,.20,.22,.26,.30]),P([.168,1.080,.300],[.45,-.8,-.55],[-.16,-.10,.98],[-.88,-.46,-.08],[.22,.16,.18,.22,.26])], // the edge of the hand comes down on the word
  chest:[P([.120,1.200,.225],[.75,-.6,-.35],[-.80,.40,.20],[-.15,-.10,-1],[.20,.30,.34,.38,.42]),P([.105,1.225,.180],[.75,-.6,-.35],[-.88,.44,.02],[-.02,-.05,-1],[.18,.24,.28,.32,.36])]
};
// What hands do while nobody is speaking: up, hold, and back.
export const IDLE={
  cuff:{1:P([.150,1.085,.262],[.55,-.7,-.5],[-.93,-.02,-.12],[-.10,-.30,-.95],[.44,.52,.50,.52,.56]),[-1]:P([.050,1.070,.235],[.55,-.7,-.5],[-.93,.00,.32],[-.05,-1,-.10],[.20,.24,.28,.34,.40])},
  pearls:{1:P([.098,1.232,.190],[.60,-.8,-.35],[-.76,.62,.08],[-.10,-.12,-.98],[.44,.52,.50,.46,.42])},
  smooth:{1:P([.178,.945,.150],[.45,-.1,-1],[-.12,-.93,.34],[-.55,.10,-.83],[.14,.14,.16,.18,.22]),[-1]:P([.178,.945,.150],[.45,-.1,-1],[-.12,-.93,.34],[-.55,.10,-.83],[.14,.14,.16,.18,.22])}
};
// stance, gestures, seconds between them, size, how often the other hand is used, how far the head joins in, how much they ease their weight, other ways they stand, and what their hands do in a quiet moment
export const MANNER={
  margaret:{idle:['smooth'],ease:0.7,stance:'clasp',does:['turn','offer','turn'],every:[2.4,4.6],size:.80,left:0,head:.8,stride:.60},
  vivienne:{ways:['think','sides'],idle:['pearls','smooth'],ease:1.15,stance:'clasp',does:['offer','dismiss','turn','pinch'],every:[1.4,3.2],size:1.0,left:0,head:1.25,stride:.78},
  hale:{ease:0.45,stance:'clasp',does:['turn'],every:[3.6,6.6],size:.62,left:0,head:.8,walks:'clasp',stride:.60},
  thomas:{ease:0.3,stance:'behind',does:[],every:[9,12],size:.7,left:0,head:.6},
  lord:{ways:['lapel','think'],idle:['cuff'],ease:0.8,stance:'behind',does:['pinch','offer','dismiss'],every:[2.2,4.4],size:.92,left:0,head:.9},
  james:{ways:['lapel'],idle:['cuff'],ease:1.1,stance:'easy',does:['offer','dismiss','both','turn'],every:[1.5,3.6],size:1.0,left:.25,head:1.15},
  dunmore:{ways:['lapel'],idle:['cuff'],stance:'clasp',does:['pinch','offer','turn'],every:[1.8,3.8],size:.85,left:0,head:.9},
  lovell:{idle:['cuff'],stance:'easy',does:['turn','offer','pinch'],every:[2.2,4.4],size:.95,left:0,head:.9},
  varenin:{ways:['easy','think'],idle:['cuff'],ease:1.1,stance:'behind',does:['both','offer','chest','dismiss'],every:[1.2,2.8],size:1.1,left:.3,head:1.25},
  carr:{ways:['think'],idle:['smooth'],stance:'clasp',does:['turn','offer'],every:[2.8,5.2],size:.75,left:0,head:.75,stride:.72},
  marlowe:{ways:['think','sides'],idle:['pearls'],ease:1.2,stance:'clasp',does:['dismiss','offer','pinch','both'],every:[1.2,2.8],size:1.05,left:.3,head:1.3,stride:.78},
  pike:{idle:['smooth'],ease:0.8,stance:'clasp',does:['both','turn','chest'],every:[2.0,4.2],size:.85,left:.3,head:1.1,walks:'clasp',stride:.58},
  honoria:{ease:0.6,stance:'clasp',does:['dismiss','pinch','turn'],every:[2.4,5.0],size:.80,left:0,head:.95,stride:.52},
  clementine:{ways:['sides'],idle:['pearls','smooth'],stance:'clasp',does:['offer','both','turn'],every:[1.6,3.4],size:.90,left:.2,head:1.2,stride:.76},
  daisy:{idle:['smooth'],ease:0.8,stance:'clasp',does:['turn','chest'],every:[2.6,5.0],size:.65,left:0,head:1.1,walks:'clasp',stride:.66},
  garrick:{ways:['think'],idle:['cuff'],ease:0.9,stance:'behind',does:['pinch','turn','offer'],every:[2.8,5.4],size:.80,left:0,head:.8},
  finch:{ease:0.3,stance:'behind',does:['turn'],every:[5,9],size:.55,left:0,head:.5},
  rudd:{idle:['cuff'],ease:1.1,stance:'easy',does:['offer','turn','dismiss'],every:[2.0,4.2],size:.95,left:.2,head:1.05}
};
// A sheet of paper held before the chest, tilted up to be read: its middle, and the way it faces.
const PAGE=[0,1.160,.306],TILT=-.80;
export const stanceOf=(id,pose,table)=>pose==='sit'?table?'table':'lap':pose==='hold'?'hold':pose==='relaxed'&&id==='thomas'?'easy':MANNER[id].stance;

// ---- One arm: a wrist path and the joints that follow it -----------------------------------------------------
const M1=new T.Matrix4(),M2=new T.Matrix4(),ax=V(),ay=V(),az=V();
const frame=(m,a,b)=>{ax.copy(a).normalize();az.copy(ax).cross(b).normalize();ay.copy(az).cross(ax);return m.makeBasis(ax,ay,az);};
const turnTo=(q,a0,b0,a1,b1)=>{frame(M1,a1,b1);frame(M2,a0,b0).transpose();return q.setFromRotationMatrix(M1.multiply(M2));};
class Arm{
  constructor(s,bones,data,rest){
    this.s=s;this.i=SIDE[s];this.bones=bones;const at=i=>rest[i].clone(),{U,L,H,F}=this.i;
    this.u=at(U);this.l0=at(L).sub(this.u);this.f0=at(H).sub(at(L));this.a=this.l0.length();this.b=this.f0.length();
    this.aim=V(...data[H].aim);this.palm=V(...data[H].palm);this.hinge0=V(-s*.25,0,-1);this.flex=Array.from({length:15},(_,k)=>V(...data[F+k].flex));this.axis=this.f0.clone().normalize();
    this.cur=new Float64Array(18);this.from=new Float64Array(18);this.to=null;this.t0=0;this.dur=1;this.arc=V();this.kick=0;this.kickV=0;this.off=V();
  }
  go(p,t,dur){if(this.to===p)return;const c=this.cur;if(!this.to)c.set(p);this.from.set(c);this.to=p;this.t0=t;this.dur=dur;
    const dx=p[0]-c[0],dy=p[1]-c[1],dz=p[2]-c[2],d=Math.hypot(dx,dy,dz),round=c[2]*p[2]<0&&d>.12; // round the hip, never through it
    this.arc.set(round?.26-.5*(c[0]+p[0])+.02:.10*d,round?-.05:.03*d,round?0:.16*d);}
  step(t){const u=clamp((t-this.t0)/this.dur),e=jerk(u),w=jerk(clamp(u*1.12-.12)),f=jerk(clamp(u*1.25-.25)),{cur,from,to}=this; // wrist and fingers trail the arm
    for(let i=0;i<18;i++)cur[i]=from[i]+(to[i]-from[i])*(i<6?e:i<12?w:f);const k=4*e*(1-e);cur[0]+=this.arc.x*k;cur[1]+=this.arc.y*k;cur[2]+=this.arc.z*k;return u>=1;}
  // Solve shoulder, elbow, forearm turn, wrist and fingers for the current wrist.
  solve(t,seed,girth){
    const {s,cur:c,bones,i,u,a,b}=this,W=S.W.set(c[0]*s,c[1],c[2]+(c[2]>0?girth:0)).add(this.off);W.y-=this.kick;
    const d=S.d.copy(W).sub(u),D=Math.min(d.length(),(a+b)*.996);d.normalize();const q=(a*a+D*D-b*b)/(2*a*D),pole=S.pole.set(c[3]*s,c[4],c[5]);pole.addScaledVector(d,-pole.dot(d)).normalize();
    const E=S.E.copy(u).addScaledVector(d,a*q).addScaledVector(pole,a*Math.sqrt(Math.max(0,1-q*q))),h=S.h.copy(u).addScaledVector(d,D),U1=S.U1.copy(E).sub(u),L1=S.L1.copy(h).sub(E);
    turnTo(S.q1,this.l0,this.hinge0,U1,pole);const QU=S.QU.setFromUnitVectors(S.n0.copy(this.l0).normalize(),S.n1.copy(U1).normalize()).slerp(S.q1,.15);
    const QH=turnTo(S.QH,this.aim,this.palm,S.v.set(c[6]*s,c[7],c[8]),S.v2.set(c[9]*s,c[10],c[11]));
    // The forearm bends in the plane of the elbow with as little turn as it can; the wrist's turn is shared along it.
    const QL=S.QL.setFromUnitVectors(S.n0.copy(this.f0).applyQuaternion(QU).normalize(),S.n1.copy(L1).normalize()).multiply(QU),n=S.n1,r=S.q1.copy(QH).multiply(S.q2.copy(QL).invert()),k=2*Math.atan2(r.x*n.x+r.y*n.y+r.z*n.z,r.w),tw=Math.atan2(Math.sin(k),Math.cos(k));
    QL.premultiply(S.q2.setFromAxisAngle(n,tw*.22));bones[i.W].quaternion.setFromAxisAngle(this.axis,tw*.60);
    bones[i.U].quaternion.copy(QU);bones[i.L].quaternion.copy(QU).invert().multiply(QL);bones[i.H].quaternion.copy(QL).invert().multiply(QH);
    for(let g=0;g<5;g++){const live=.035*Math.sin(t*(.53+.07*g)+seed+g*1.3),v=c[12+g]+live,spread=c[17]*(2-g)*(g?1:0);
      for(let j=0;j<3;j++){const bend=v*(g?[1.0,1.15,.72][j]:[.55,.8,.9][j]),o=bones[i.F+g*3+j].quaternion;o.setFromAxisAngle(this.flex[g*3+j],bend);if(!j&&spread)o.premultiply(S.q1.setFromAxisAngle(this.palm,-s*spread));}}
  }
}
const S=new Proxy({},{get:(o,k)=>o[k]??=(/^[qQ]/.test(k)?new T.Quaternion():V())});

// ---- One leg: the ankle is placed and the knee follows -------------------------------------------------------
class Leg{
  constructor(s,bones,rest){this.i=SIDE[s];this.s=s;this.bones=bones;const {T:h,S:k,A:a}=this.i;this.h=rest[h].clone();this.k0=rest[k].clone().sub(this.h);this.a0=rest[a].clone();this.s0=rest[a].clone().sub(rest[k]);this.a=this.k0.length();this.b=this.s0.length();}
  solve(root,x,y,z,pitch,yaw=0,back=null){ // ankle target relative to the figure; root: how far the hips have moved; back: undoes their tilt
    const {a,b,bones,i}=this,A=S.W.set(x,y,z).sub(root);if(back)A.applyQuaternion(back);const d=S.d.copy(A).sub(this.h),D=Math.min(d.length(),(a+b)*.9985);d.normalize();const q=clamp((a*a+D*D-b*b)/(2*a*D),-1,1),pole=S.pole.set(this.s*.10,0,1);pole.addScaledVector(d,-pole.dot(d)).normalize();
    const U1=S.U1.copy(d).multiplyScalar(a*q).addScaledVector(pole,a*Math.sqrt(1-q*q)),L1=S.L1.copy(d).multiplyScalar(D).sub(U1);
    const QU=S.QU.setFromUnitVectors(S.n0.copy(this.k0).normalize(),S.n1.copy(U1).normalize()),QL=S.QL.setFromUnitVectors(S.n0.copy(this.s0).normalize(),S.n1.copy(L1).normalize());
    bones[i.T].quaternion.copy(QU);bones[i.S].quaternion.copy(QU).invert().multiply(QL);bones[i.A].quaternion.copy(QL).invert().multiply(S.q1.setFromEuler(S_E.set(pitch,yaw,0,'YXZ')));if(back)bones[i.A].quaternion.copy(QL).invert().multiply(back).multiply(S.q1);
  }
}
const S_E=new T.Euler();
const spring=(o,k,target,w,dt)=>{const v=k+'V',x=o[k]-target,e=Math.exp(-w*dt),j=((o[v]??=0)+w*x)*dt;o[v]=(o[v]-w*j)*e;o[k]=target+(x+j)*e;return o[k];}; // critically damped

const CALM={ask:0,hard:0,warm:0};
export function createMotion(id,bones,data,{height,girth=0,stoop=0,seed=1}){
  const rest=bones.map(b=>{const v=V();for(let o=b;o?.isBone;o=o.parent)v.add(o.position);return v;}),man=MANNER[id],arm={1:new Arm(1,bones,data,rest),[-1]:new Arm(-1,bones,data,rest)},leg={1:new Leg(1,bones,rest),[-1]:new Leg(-1,bones,rest)};
  let r=Math.floor(seed*7919)%2147483647;const rnd=(a=0,b=1)=>a+(b-a)*((r=(r*16807)%2147483647)/2147483647),scale=height/1.77;
  const h={yaw:0,pitch:0,roll:0,body:0,eyeY:0,eyeP:0,lean:0,ask:0,hard:0,warm:0,beat:0,beatV:0,free:0,twist:0,tip:0,bank:0,shrug:0};const gait={swing:0,over:0};const base_={1:bones[6].position.y,[-1]:bones[3].position.y};let chain=0,way=null,wayAt=0,idleAt=0,cueing=null,shakeAt=-9,shakeK=0;
  let gaze={y:0,p:0},fix={y:0,p:0,at:0},away={y:0,p:0,until:0,next:2},headAt=0,seenY=0,seenP=0,shift=0,settled=0,settleAt=0,shiftAt=0,steps=0,phase=0,span=0,nodAt=-9,nodWas=0,nodSize=0,avg=0,rise=0,lastBeat=0,since=0,stance=null,play=null,next=0,last=-1,blinkAt=rnd(1,4),browAt=-9,browTo=0,heardAt=0,agreeAt=0,was=false;
  // Nobody stands square for long: the weight is on one leg, the other foot rests a little ahead with its knee loose.
  const ease=man.ease??1,gown=man.stride<.9,feet={1:{v:0,from:0,to:0,t0:0},[-1]:{v:0,from:0,to:0,t0:0}},tilt=new T.Quaternion(),back=new T.Quaternion(),PIVOT=V(0,(rest[9].y+rest[11].y)/2,0),post=V(),base=Math.min(Math.abs(rest[43].x),Math.max(.085,Math.abs(rest[9].x)*.98));
  const settle=(t,to,now)=>{shift=to;settleAt=now?t:t+.45;for(const s of [1,-1]){const f=feet[s],want=Math.max(0,-s*to);f.from=now?want:f.v;f.to=want;f.t0=now?-9:want>f.v?t+1.0:t;if(now)f.v=want;}if(now){settled=to;h.lean=to;h.leanV=0;}};
  const root=V(),steer=(g,t,s,dur)=>arm[s].go(g,t,dur);
  const sized=(p,k)=>{const o=Float64Array.from(p);for(let i=0;i<3;i++)o[i]=ANCHOR[i]+(p[i]-ANCHOR[i])*k;return o;},above=p=>{const o=Float64Array.from(p);o[1]=Math.max(1.285,p[1]+.16);o[2]=p[2]+.02;return o;},ANCHOR=[.17,1.08,.235],MADE=Object.fromEntries(Object.entries(G).map(([k,v])=>[k,v.map(p=>sized(p,man.size*1.2))]));
  const OVER=Object.fromEntries(Object.entries(MADE).map(([k,v])=>[k,v.map(above)]));
  function begin(t,asked){ // choose a gesture, or make the one the words ask for
    let i=Math.floor(rnd(0,man.does.length));if(i===last&&man.does.length>1)i=(i+1)%man.does.length;if(!asked)last=i;const name=asked??man.does[i],free=stance==='lapel',s=!free&&rnd()<man.left?-1:1,sides=name==='both'&&!free?[1,-1]:[s],[up,out]=(stance==='table'?OVER:MADE)[name==='both'?'offer':name],far=arm[s].cur[2]<0?.35:0;
    play={sides,out,stage:0,at:t+.52+far};for(const q of sides)steer(up,t,q,.52+far+(q<0?.06:0));
  }
  function rest_(t,dur=.95){play=null;for(const s of [1,-1])steer(POSES[stance][s],t,s,dur+(s<0?.12:0));}
  return {
    get steps(){return steps;},gait,rest,arm,
    // A word that calls for a movement: no, yes, me, you, all, or one said hard. It is made if the hands are free in time.
    cue(kind,t){if(kind==='no'){if(t-shakeAt>1.6){shakeAt=t;shakeK=.6+.4*rnd();}}else if(kind==='yes'){if(t-nodAt>1.4){nodAt=t;nodSize=.55;}}
      if((kind==='me'||kind==='you')&&rnd()<.45)return;const name={no:'dismiss',me:'chest',you:'offer',all:'both',hard:'firm'}[kind];if(name&&man.does.length&&man.size>.7)cueing={name,till:t+.5};},
    page(){const A=arm[1],p=POSES.hold[1],q=turnTo(new T.Quaternion(),A.aim,A.palm,V(p[6],p[7],p[8]),V(p[9],p[10],p[11])).invert(),face=new T.Quaternion().setFromEuler(new T.Euler(TILT,Math.PI,0,'YXZ'));return {position:V(PAGE[0]-p[0],PAGE[1]-p[1],PAGE[2]-p[2]-girth).applyQuaternion(q),quaternion:q.multiply(face)};},
    reset(){stance=way=cueing=null;idleAt=wayAt=0;shakeAt=-9;play=null;for(const s of [1,-1])arm[s].to=null;h.yaw=h.pitch=h.body=h.roll=0;span=0;shiftAt=0;},
    update(t,dt,{level,speaking,pose,moving,turned,yaw,pitch,nod,sit,table,mood,heard=0,smiling=0}){
      // Speech: the loud syllables lead the hands and the head.
      rise+=(level-rise)*(1-Math.exp(-dt*22));avg+=(level-avg)*(1-Math.exp(-dt*1.6));let stress=false;if(speaking&&rise>avg+.10&&rise>.22&&t-lastBeat>.42){lastBeat=t;stress=true;}
      if(speaking&&!was){next=t+rnd(.25,1.0);since=t;if(rnd()<.6)away.next=Math.min(away.next,t+rnd(.1,.5));}if(!speaking&&was)blinkAt=t+rnd(.05,.3); // people glance off as they begin, and blink as they finish
      if(!speaking&&was&&play){rest_(t,1.05);}if(speaking&&!was&&play?.quiet)rest_(t,.8);was=speaking;
      // Stance and gestures.
      const want=moving>.15&&pose!=='sit'?(pose==='hold'?'hold':man.walks??(gown?'sides':'easy')):way&&pose==='stand'&&!sit?way:stanceOf(id,pose,table);
      if(!wayAt)wayAt=t+rnd(6,16);if(!idleAt)idleAt=t+rnd(5,14);
      if(man.ways&&pose==='stand'&&!sit&&(speaking?way==='think':t>wayAt&&!play)){way=speaking||way||rnd()<.25?null:man.ways[Math.floor(rnd(0,man.ways.length))];wayAt=t+rnd(9,20);}
      if(want!==stance){const first=stance===null;stance=want;rest_(t,first?.001:1.0);}
      const busy=stance==='hold'||moving>.15;
      if(play){if(t>=play.at){if(play.stage===0){play.stage=1;for(const s of play.sides)steer(play.out,t,s,.30+(s<0?.05:0));play.at=t+.30+rnd(.45,1.15);}else if(speaking&&!play.quiet&&chain<2&&rnd()<.5*man.size){chain++;const held=play.sides;begin(t);for(const s of held)if(!play.sides.includes(s))steer(POSES[stance][s],t,s,.9);} // one thought runs into the next
        else{rest_(t);chain=0;next=t+.6+rnd(...man.every)*.55;}}}
      else if(speaking&&!busy&&cueing&&t<cueing.till&&t>next-1.4&&arm[1].step(t)){begin(t,cueing.name);cueing=null;}
      else if(speaking&&!busy&&man.does.length&&t>next&&(stress||t>next+1.2)&&arm[1].step(t))begin(t);
      else if(!speaking&&!busy&&!sit&&man.idle&&t>idleAt&&stance!=='think'&&stance!=='lapel'&&arm[1].step(t)){idleAt=t+rnd(14,32);const name=man.idle[Math.floor(rnd(0,man.idle.length))],q=IDLE[name],sides=[1,-1].filter(s=>q[s]);play={sides,quiet:name,stage:1,at:t+1.0+rnd(.9,1.7)};for(const s of sides)steer(q[s],t,s,.95);}
      if(stress){browAt=t-.06;browTo=rnd()<.62?rnd(.35,1)*man.head:0;const k=man.head*(play?1:.8);h.beatV=h.beatV+.95*k*rnd(.6,1);if(play?.stage===1||stance==='hold')for(const s of play?.sides??[1,-1])arm[s].kickV+=.34;}
      const breathe=Math.sin(t*1.45+seed*3),calm=k=>Math.sin(t*.31*k+seed*5)+.6*Math.sin(t*.47*k+seed*2.1)+.4*Math.sin(t*.83*k+seed*7);
      // Walking: each foot is down for 62% of its cycle and does not slide while it is.
      const long=man.stride??1.04,tread=long<.7?.45:1,C0=long*Math.sqrt(clamp(moving,0,1.4)),live=smooth(0,.35,moving);span+=(C0-span)*(1-Math.exp(-dt*9));const was_=Math.floor(phase*2);if(moving>.01)phase+=moving*.78*dt/scale/Math.max(.30,span);else if(turned>.12)phase+=dt*1.05;if(Math.floor(phase*2)!==was_&&(moving>.05||turned>.12))steps++;
      const swingLift=Math.max(live,smooth(.12,.7,turned)*.55),up=sit?.43/scale:0;h.sit=sit?1:0;
      if(!shiftAt){shiftAt=t+rnd(3,11);settle(t,(rnd()<.5?-1:1)*rnd(.65,1),true);}else if(t>shiftAt&&!sit&&moving<.05){shiftAt=t+rnd(7,17);settle(t,shift>0?-rnd(.6,1):rnd(.6,1));}
      if(t>=settleAt)settled=shift;spring(h,'lean',(sit||moving>.05)?0:settled,3.2,dt);const still=sit?0:1-live,c=h.lean*ease*still,big=Math.abs(c);
      // Feet are furthest apart at `apart`: the hips are lowest there, and rise and lean over each leg as it is passed.
      const apart=(phase-.06)*2*Math.PI,swing=live*Math.cos(apart),over=live*Math.sin(apart);gait.swing=swing;gait.over=over;const bob=-live*.013*Math.cos(2*apart),drop=live*.022;root.set(c*.034-over*(gown?.013:.018),sit?0:bob-drop-.004-.007*big,sit?0:.012*live);
      // The hip over the standing leg rises and goes out; the back curves the other way above it.
      tilt.setFromEuler(S_E.set(0,c*.075+swing*(gown?.055:.085),c*.062-over*.036,'YXZ'));back.copy(tilt).invert();post.copy(PIVOT).applyQuaternion(tilt).sub(PIVOT).negate().add(root);bones[0].position.copy(post);bones[0].quaternion.copy(tilt);
      for(const s of [1,-1]){const L=leg[s],u=((phase+(s>0?.5:0))%1+1)%1,a=span*.31,D=.62;let z=0,y=0,p=0;const F=feet[s],e=jerk(clamp((t-F.t0)/.62));F.v=F.from+(F.to-F.from)*e;const f=F.v*ease*still;
        if(sit){L.solve(post,L.a0.x+s*.02,L.a0.y+up,L.h.z+L.a*.985+(s>0?.035:-.015),0);continue;}
        if(u<D){z=a-span*u;p=u<.10?-.24*(1-u/.10):.50*smooth(.40,D,u);}else{const w=(u-D)/(1-D);z=-a+2*a*(w*w*(3-2*w));y=.040*Math.sin(Math.PI*w);p=.50*(1-smooth(0,.55,w))-.24*smooth(.55,1,w);}
        p*=live*tread;y=y*swingLift*tread+Math.max(0,Math.sin(p))*.135+Math.max(0,-Math.sin(p))*.05;y+=.075*Math.abs(F.to-F.from)*ease*still*e*(1-e);
        L.solve(post,s*(base+(Math.abs(L.a0.x)-base)*Math.max(live,1-ease)*.9+f*(gown?.006:.030))*(1-.12*live),L.a0.y+y,L.a0.z+z*live+f*(gown?.060:.085)-(1-F.v)*.012*ease*still,p,s*(gown?.06+.05*ease*still+f*.22:.06*live+f*.10),back);}
      // Eyes go first, the head follows, the shoulders last.
      if(t>fix.at){fix.at=t+rnd(.5,2.2);fix.y=rnd(-.028,.028);fix.p=rnd(-.012,.030);}
      if(t>away.next){if(t>away.until&&away.y){away.y=away.p=0;away.next=t+(speaking?rnd(1.6,4.2):rnd(4,9));}else if(stance==='hold'){away.y=.001;away.p=.44;away.until=away.next=t+rnd(1.2,2.6);}else{away.y=rnd(.16,.34)*(rnd()<.5?-1:1);away.p=rnd(-.06,.14);away.until=away.next=t+(speaking?rnd(.7,1.7):rnd(.4,.9));}}
      const gy=clamp(yaw+fix.y+away.y,-1.25,1.25),gp=clamp(pitch+fix.p+away.p,-.4,.6);if(Math.hypot(gy-gaze.y,gp-gaze.p)>.22){headAt=t+.11;if(t>blinkAt+.3&&rnd()<.6)blinkAt=t;}gaze.y=gy;gaze.p=gp;if(t>headAt){seenY=yaw+away.y*.45;seenP=pitch+away.p*.5;}
      // Someone listening nods a little when the speaker pauses.
      if(heard>.12)heardAt=t;if(!speaking&&heardAt>0&&t-heardAt>.22&&t>agreeAt){heardAt=0;agreeAt=t+rnd(3.5,8);if(rnd()<.65){nodAt=t+.1;nodSize=rnd(.25,.5);}}
      if(nod>nodWas+.08){nodAt=t;nodSize=nod;}nodWas=nod;const n=t-nodAt,nodding=n>0&&n<1.15?nodSize*.13*(1-Math.cos(n/1.15*4*Math.PI))*.5*(1-n/1.5):0;
      {const k=170,c=17;h.beatV=h.beatV+(-k*h.beat-c*h.beatV)*dt;h.beat+=h.beatV*dt;}
      const Y=spring(h,'yaw',seenY*.72+.022*calm(1),6.2,dt),X=spring(h,'pitch',seenP*.74+.012*calm(.8),6.2,dt),Z=spring(h,'roll',.018*calm(.6)*man.head+(speaking?.022*man.head*Math.sin(t*.9+seed*4):.012)+c*.030,3,dt),Q=spring(h,'body',seenY*.22+.012*calm(.5),2.6,dt);
      const sh=t-shakeAt,shake=sh>0&&sh<1.0?shakeK*.115*man.head*Math.sin(sh*2*Math.PI*2.1)*Math.sin(Math.PI*sh):0;
      bones[2].rotation.set(X+h.beat+nodding-stoop*.7-h.tip*.8,Y-h.twist*.8+swing*.06+shake,Z-h.bank*.7,'YXZ');
      // The back joins in: it turns with the hand that speaks, comes forward on a firm line and gives ground on a question.
      const up_=play&&!play.quiet,one=up_&&play.sides.length===1?play.sides[0]:0,M_=speaking&&mood||CALM;
      spring(h,'twist',up_?-one*.135*man.size*(play.stage?1:.6):0,4.5,dt);spring(h,'tip',(speaking?.018:.0)+(up_&&play.stage?.040*man.size:0)+M_.hard*.045-M_.ask*.020+(heard>.1?.022*man.head:0),3.2,dt);spring(h,'bank',one*.034*man.size,4,dt);spring(h,'shrug',up_&&play.sides.length>1&&play.stage?.013:0,7,dt);
      for(const s of [1,-1])bones[SIDE[s].U].position.y=base_[s]+.0022*breathe+h.shrug;
      bones[1].rotation.set(stoop+.007*breathe+(sit?.05:0)+live*.030+h.beat*.16+h.tip,Q+h.twist-swing*(gown?.095:.150)-c*.085,-c*.098+over*.044+h.bank,'YXZ');
      h.eyeY+=(clamp(gaze.y-Y-Q,-.40,.40)-h.eyeY)*(1-Math.exp(-dt*45));h.eyeP+=(clamp(gaze.p-X-h.beat-nodding,-.20,.26)-h.eyeP)*(1-Math.exp(-dt*45));for(const i of [45,46])bones[i].rotation.set(h.eyeP,h.eyeY,0,'YXZ');
      h.free+=((stance==='easy'||stance==='sides'?1:0)-h.free)*(1-Math.exp(-dt*7)); // arms swing only when they hang
      for(const s of [1,-1]){const A=arm[s];A.step(t);{const k=210,c=20;A.kickV+=(-k*A.kick-c*A.kickV)*dt;A.kick+=A.kickV*dt;}
        const sw=s*swing*h.free; // against the legs
        A.off.set(s*.0016*calm(1.3+.2*s),.0022*breathe+.0014*calm(1.7),.0020*calm(1.1-.3*s));if(stance==='table')A.off.y+=(table-.753)/scale;else if(gown&&stance==='lap')A.off.y+=.082; // on the skirt, not under it
        if(sw)A.off.add(S.v.set(-s*.012*Math.abs(sw),Math.max(0,sw)*.050+Math.max(0,-sw)*.018,sw*(sw>0?(gown?.120:.190):(gown?.095:.140))));
        A.solve(t,seed*9+s,girth);}
      // Blinks: quick to close, slower to open.
      if(t>blinkAt+.24){blinkAt=t+(rnd()<.14?.32:rnd(1.8,5.6));}const b=t-blinkAt,lid=b>0&&b<.24?(b<.075?smooth(0,.075,b):1-smooth(.095,.24,b)):0;
      // Brows go up just before a stressed word and settle over the next half second; under them runs the mood of the line, and never quite nothing.
      const b0=t-browAt,flash=b0>0&&b0<.75?browTo*(b0<.20?smooth(0,.20,b0):1-smooth(.26,.75,b0)):0,M=speaking&&mood||CALM,idle=.05+.05*Math.sin(t*.23+seed*3)+.04*Math.sin(t*.61+seed);
      spring(h,'ask',M.ask*.55,4,dt);spring(h,'hard',M.hard*.60,4,dt);spring(h,'warm',M.warm*.45,3,dt);
      const lift=clamp(idle+flash*(.62-.4*h.hard)+h.ask*.6+clamp(-gaze.p,0,.3)*.8),frown=clamp(.04+h.hard*(.75+.35*flash)+(speaking&&away.y?.14:0));
      return {blink:Math.max(lid,clamp(h.eyeP*1.3,0,.30),smiling*.10+h.hard*.10),lift,inner:clamp(flash*.35+h.ask*.5),frown,warm:h.warm};
    }
  };
}
