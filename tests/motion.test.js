import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/three.min.js';
const T=globalThis.THREE,{createMotion,MANNER,stanceOf,POSES}=await import('../src/motion3d.js');
const FILE={thomas:'thomas-head'},TALL={thomas:1.77,james:1.83,lord:1.75,margaret:1.68,vivienne:1.70,hale:1.64,lovell:1.84,varenin:1.79,dunmore:1.72,marlowe:1.66,carr:1.69,pike:1.61,honoria:1.65,clementine:1.67,daisy:1.60,garrick:1.81,finch:1.80,rudd:1.82},IDS=Object.keys(TALL);
async function figure(id){
  const {DATA}=await import(`../assets/characters/${FILE[id]??id}.js`),data=DATA.bones,bones=data.map(b=>{const o=new T.Bone();o.position.fromArray(b.at);if(b.parent>=0)o.position.sub(new T.Vector3().fromArray(data[b.parent].at));return o;});
  data.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});const motion=createMotion(id,bones,data,{height:TALL[id],seed:2.3}),at=i=>{bones[0].updateMatrixWorld(true);return new T.Vector3().setFromMatrixPosition(bones[i].matrixWorld);};
  let t=10;const step=(o={},dt=1/60)=>{t+=dt;return motion.update(t,dt,{level:0,speaking:false,pose:'stand',moving:0,turned:0,yaw:0,pitch:0,nod:0,sit:false,...o});};
  return {bones,data,at,step,motion,time:()=>t,name:n=>data.findIndex(b=>b.name===n)};
}
const talk=t=>Math.max(0,Math.sin(t*13))*(.4+.6*Math.max(0,Math.sin(t*1.9)));
for(const id of IDS)test(id+' moves smoothly: speaking, listening, walking, sitting, holding a paper',async()=>{
  const f=await figure(id),L=f.name('leftHand'),R=f.name('rightHand');let last=null,settle=0,fast=0,moved=0;
  for(let i=0;i<60*70;i++){const s=i/60,phase=Math.floor(s/10),o=[{speaking:true,level:talk(s)},{yaw:Math.sin(s)*.8},{moving:Math.min(1,s-20,30-s)},{pose:'sit',sit:true,speaking:true,level:talk(s)},{pose:'sit',sit:true,table:.753,speaking:true,level:talk(s)},{pose:'hold',speaking:true,level:talk(s)},{speaking:s%4<2.5,level:s%4<2.5?talk(s):0}][phase];
    if(i%600===0&&[3,4,5].includes(phase))f.motion.reset();if(i%600===0)settle=i+(phase===3||phase===4||phase===5||phase===6?2:0);
    const face=f.step(o);assert.ok(face.blink>=0&&face.blink<=1);for(const b of f.bones)assert.ok(Number.isFinite(b.quaternion.x+b.quaternion.w+b.position.y),'finite');
    const now=[f.at(L),f.at(R),f.at(2)];if(last&&i>settle+1)now.forEach((v,k)=>{const d=v.distanceTo(last[k])*60;fast=Math.max(fast,d);if(k<2&&phase===0)moved=Math.max(moved,d);});last=now;}
  assert.ok(fast<3.2,'fastest joint '+fast.toFixed(2)+' m/s');if(MANNER[id].does.length)assert.ok(moved>.25,'gestures while speaking');
});
for(const id of IDS)test(id+' keeps each foot planted while it carries weight',async()=>{
  const f=await figure(id),k=TALL[id]/1.77,v=['margaret','vivienne','hale','marlowe','carr','pike','honoria','clementine','daisy'].includes(id)?.62:.78;let x=0,worst=0;const prev={},down={};
  for(let i=0;i<600;i++){f.step({moving:v/.78});x+=v/60/k;if(i<120)continue;
    for(const n of ['leftFoot','rightFoot']){const p=f.at(f.name(n)),g=[p.x,p.y,p.z+x],q=prev[n];const flat=p.y<f.data[f.name(n)].at[1]+.004;if(q&&flat&&down[n])worst=Math.max(worst,Math.abs(g[2]-q[2])*60);prev[n]=g;down[n]=flat;}}
  assert.ok(worst<.12,'slide '+worst.toFixed(3)+' m/s against a walk of '+v);
});
for(const id of IDS)test(id+' has fingers that fold into the palm, never backwards',async()=>{
  const f=await figure(id);for(const [side,s] of [['left',-1],['right',1]])for(let g=2;g<=5;g++){const H=f.data[f.name(side+'Hand')],a=new T.Vector3().fromArray(f.data[f.name(`${side}Finger${g}1`)].at),tip=new T.Vector3().fromArray(f.data[f.name(`${side}Finger${g}3`)].at),palm=new T.Vector3(...H.palm),flex=new T.Vector3(...f.data[f.name(`${side}Finger${g}1`)].flex);
    const d=tip.sub(a),open=d.dot(palm);d.applyAxisAngle(flex,.6);assert.ok(d.dot(palm)>open+.009,side+g);assert.ok(palm.x*s<0,'palms face the body at rest');}
});
test('stances are complete',()=>{for(const id of IDS)for(const p of ['stand','sit','hold','relaxed'])for(const s of [1,-1])assert.equal(POSES[stanceOf(id,p)][s].length,18);});
for(const id of IDS)test(id+' stands with the weight on one leg and changes legs without sliding',async()=>{
  const f=await figure(id),L=f.name('leftFoot'),R=f.name('rightFoot'),floor=f.data[L].at[1];let last=null,slide=0,least=9,most=-9,high=0;
  for(let i=0;i<60*60;i++){f.step();const now=[f.at(L),f.at(R)],hip=f.at(0).x+f.bones[0].quaternion.z*2*.9;least=Math.min(least,hip);most=Math.max(most,hip);
    for(const [k,p] of now.entries()){high=Math.max(high,p.y-floor);assert.ok(p.y>floor-.006&&p.y<floor+.06,'foot height '+(p.y-floor).toFixed(3));if(last&&p.y<floor+.0015&&last[k].y<floor+.0015)slide=Math.max(slide,Math.hypot(p.x-last[k].x,p.z-last[k].z)*60);}last=now;}
  assert.ok(high>.003,'a foot is lifted to move it');assert.ok(slide<.09,'slide '+slide.toFixed(3));
});
