import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {THOMAS} from '../assets/characters/thomas.js';
import {decodeCharacter,buildThomasRig,attachThomas} from '../src/character.js';
const sandbox={console};runInNewContext(readFileSync(new URL('../vendor/three.min.js',import.meta.url),'utf8'),sandbox);
const T=sandbox.THREE;globalThis.THREE=T;
test('original Thomas source matches deterministic packed asset and valid skin',()=>{
  assert.equal(THOMAS.sourceHash,createHash('sha256').update(readFileSync(new URL('../assets/characters/source/Thomas-raw.glb',import.meta.url))).digest('hex'));
  const d=decodeCharacter();assert.equal(d.idx.length,60000);assert.equal(d.p.length,16935*3);
  assert.ok(d.p.every(Number.isFinite)&&d.n.every(Number.isFinite)&&d.u.every(Number.isFinite));
  const ys=d.p.filter((_,i)=>i%3===1);assert.ok(Math.min(...ys)>=-.001);assert.ok(Math.abs(Math.max(...ys)-1.77)<.001);
  assert.equal(THOMAS.bones.length,9);assert.ok(d.j.every(i=>i<9));
  for(let i=0;i<d.w.length;i+=4)assert.ok(Math.abs(d.w[i]+d.w[i+1]+d.w[i+2]+d.w[i+3]-1)<1e-6);
  for(const key of ['map','normal','orm'])assert.ok(THOMAS[key].startsWith('data:image/jpeg;base64,'));
});
test('actual Three skin bends only bounded amounts and maintains grounded shoes',()=>{
  const actor=new T.Group();actor.position.set(.98,0,-.77);
  const d=decodeCharacter(),rig=buildThomasRig({data:THOMAS,mesh:d,map:null,normalMap:null,orm:null},actor);
  const metrics=rig.metrics;assert.equal(metrics.bones,9);assert.equal(rig.mesh.material.skinning,true);
  rig.update({yaw:.42,pitch:.14,t:12,reducedMotion:true});
  assert.ok(Math.abs(rig.bones[2].rotation.y+rig.bones[1].rotation.y-.42)<1e-6);assert.equal(rig.bones[2].rotation.x,.115);
  actor.updateMatrixWorld(true);rig.mesh.skeleton.update();
  let max=0,shoe=0;
  for(let i=0;i<THOMAS.slot.n;i++){
    const v=new T.Vector3().fromBufferAttribute(rig.mesh.geometry.attributes.position,i),p=v.clone();
    rig.mesh.boneTransform(i,v);assert.ok(v.toArray().every(Number.isFinite));max=Math.max(max,v.distanceTo(p));
    if(p.y<.15)shoe=Math.max(shoe,v.distanceTo(p));
  }
  assert.ok(max>.05&&max<.32,`maximum displacement ${max}`);assert.ok(shoe<.001,`shoe displacement ${shoe}`);
});
test('replacement retains contact and fallback remains visible on absence',()=>{
  const actor=new T.Group(),contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true})),mannequin=new T.Group();actor.add(contact,mannequin);
  assert.equal(attachThomas({actor},null),null);assert.ok(mannequin.visible);
  const rig=attachThomas({actor},{data:THOMAS,mesh:decodeCharacter(),map:null,normalMap:null,orm:null});
  assert.ok(rig&&contact.visible&&!mannequin.visible&&rig.mesh.visible);
});
