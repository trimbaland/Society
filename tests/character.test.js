import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {THOMAS} from '../assets/characters/thomas.js';
import {decodeCharacter} from '../src/character.js';
const sandbox={console};runInNewContext(readFileSync(new URL('../vendor/three.min.js',import.meta.url),'utf8'),sandbox);
const T=sandbox.THREE;globalThis.THREE=T;
const {attachThomas}=await import('../src/thomas3d.js'),{createMeter}=await import('../src/ambience.js');
test('original Thomas source matches deterministic packed asset and valid skin',()=>{
  assert.equal(THOMAS.sourceHash,createHash('sha256').update(readFileSync(new URL('../assets/characters/source/Thomas-raw.glb',import.meta.url))).digest('hex'));
  const d=decodeCharacter();assert.equal(d.idx.length,60000);assert.equal(d.p.length,16935*3);
  assert.ok(d.p.every(Number.isFinite)&&d.n.every(Number.isFinite)&&d.u.every(Number.isFinite));
  const ys=d.p.filter((_,i)=>i%3===1);assert.ok(Math.min(...ys)>=-.001);assert.ok(Math.abs(Math.max(...ys)-1.77)<.001);
  assert.equal(THOMAS.bones.length,9);assert.ok(d.j.every(i=>i<9));
  for(let i=0;i<d.w.length;i+=4)assert.ok(Math.abs(d.w[i]+d.w[i+1]+d.w[i+2]+d.w[i+3]-1)<1e-6);
  for(const key of ['map','normal','orm'])assert.ok(THOMAS[key].startsWith('data:image/jpeg;base64,'));
});
test('the plain figure stays if Thomas could not be loaded',()=>{
  const scene=new T.Group(),actor=new T.Group();scene.add(actor);const room={actor};
  assert.equal(attachThomas(room,false,{x:0,z:2.55}),null);assert.equal(room.actor,actor);assert.equal(actor.parent,scene);
});
test('the mouth follows the recording: shut in silence, open on a loud syllable, never past 1',()=>{
  let wave=0;const meter=createMeter({createAnalyser:()=>({getFloatTimeDomainData(a){a.fill(wave);}})});
  assert.equal(meter.level(),0);wave=.004;assert.equal(meter.level(),0);wave=.08;assert.ok(meter.level()>.4&&meter.level()<.7);wave=.9;assert.equal(meter.level(),1);
});
