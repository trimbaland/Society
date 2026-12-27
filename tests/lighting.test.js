import test from 'node:test';
import assert from 'node:assert/strict';
import {windowOpen,rayHitsBox,sunVisibility,SUN,ROOM_LIGHTS,CHANDELIER,chandelierBulbs,bakeFixtures} from '../src/lighting.js';
test('window projection respects openings, bars and wall',()=>{
  assert.equal(windowOpen(1.8,0,-1.20),true);
  assert.equal(windowOpen(1.8,0,-1.52),false);
  assert.equal(windowOpen(0,0,-1.20),false);
  assert.equal(windowOpen(1.8,0,0),false);
});
test('floor light intersects static blocking volumes, not objects beyond the window',()=>{
  const box=[1,.4,-.3,2,1.4,.3];
  assert.equal(rayHitsBox(0,0,0,SUN,box),true);
  assert.equal(rayHitsBox(0,0,1,SUN,box),false);
  assert.equal(rayHitsBox(0,0,0,SUN,box,.5),false);
  assert.equal(sunVisibility(1.8,-1.20),1);
  assert.equal(sunVisibility(-2.8,0),0);
});

test('all live fixture positions and bake coefficients are shared, finite and inside the room',()=>{
  assert.equal(ROOM_LIGHTS.length,4);assert.equal(new Set(ROOM_LIGHTS.map(x=>x.id)).size,4);
  for(const l of ROOM_LIGHTS){assert.ok(l.at.every(Number.isFinite)&&l.color.every(c=>c>0&&c<=1));assert.ok(l.at[0]>-3.3&&l.at[0]<3.3&&l.at[1]>0&&l.at[1]<3.49&&Math.abs(l.at[2])<3.22);assert.ok(l.power>0&&l.softening>0&&l.live>0&&l.range>0&&l.minDistance>0);}
});

test('six chandelier sources follow actual arms without adding six runtime point lights',()=>{
 const b=chandelierBulbs(),fixtures=bakeFixtures(),live=ROOM_LIGHTS.find(x=>x.id==='chandelier');
 assert.equal(b.length,6);assert.equal(fixtures.length,9);assert.equal(ROOM_LIGHTS.length,4);
 const sources=fixtures.filter(x=>x.id==='chandelier');assert.equal(sources.length,6);
 assert.ok(Math.abs(sources.reduce((s,x)=>s+x.power,0)-live.power)<1e-8);
 for(let i=0;i<b.length;i++){assert.ok(Math.abs(Math.hypot(sources[i].at[0]-b[i].x,sources[i].at[2]-b[i].z)-.048)<1e-8);assert.ok(Math.abs(Math.hypot(b[i].x-CHANDELIER.x,b[i].z-CHANDELIER.z)-CHANDELIER.radius)<1e-8);}
});
