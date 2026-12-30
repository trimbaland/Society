import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
vm.runInThisContext(fs.readFileSync(new URL('../vendor/three.min.js',import.meta.url),'utf8'));
import {PLACES,open,waysFrom,shotAt} from '../src/walk.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),sets=[...new Set(Object.values(PLACES).flatMap(p=>[p.day,p.night]).filter(Boolean))];
test('every place can be reached on foot, and every place can be left',()=>{
  const key=a=>a.place+':'+a.hour,seen=new Map([['hall:day',{place:'hall',hour:'day',spot:0}]]);for(const at of seen.values())for(const w of waysFrom(at))if(!seen.has(key(w.at)))seen.set(key(w.at),{...w.at,spot:0});
  for(const [id,p] of Object.entries(PLACES))for(const hour of ['day','night'])if(p[hour]){assert.ok(seen.has(id+':'+hour),id+' '+hour);assert.ok(waysFrom({place:id,hour,spot:0}).some(w=>w.id.startsWith('go:')),id+' '+hour+' is a dead end');}
});
test('doors lead both ways',()=>{for(const [id,p] of Object.entries(PLACES))for(const to of p.to)assert.ok(PLACES[to].to.includes(id),id+' to '+to);});
test('waiting changes the hour and nothing else, and is offered only where there is something to see',()=>{
  const w=waysFrom({place:'library',hour:'day',spot:1}).find(w=>w.id==='wait');assert.deepEqual(w.at,{place:'library',hour:'night',spot:1});
  assert.ok(!waysFrom({place:'lake',hour:'day',spot:0}).some(w=>w.id==='wait'));assert.ok(!waysFrom({place:'hall',hour:'night',spot:0}).some(w=>w.id==='go:terrace'));assert.ok(open('dining','night')&&!open('dining','day'));
});
test('every place has a complete light solve and works offline',async()=>{
  const {SETS}=await import('../src/rooms3d.js'),sw=read('sw.js');for(const f of ['walk','places3d'])assert.ok(sw.includes(`./src/${f}.js`),f);
  for(const id of sets){assert.ok(SETS[id],id);assert.ok(sw.includes(`./assets/materials/bakes/${id}.js`),id);const {BAKE}=await import(`../assets/materials/bakes/${id}.js`),[w,h]=BAKE.probe;assert.ok(BAKE.n>1000&&BAKE.light.length>9000&&BAKE.floorLight.length>900,id);assert.equal(Buffer.from(BAKE.cube,'base64').length,w*h*6*3,id);}
});
test('you stand at eye height, looking somewhere else',()=>{for(const [id,p] of Object.entries(PLACES))p.spots.forEach((_,spot)=>{const s=shotAt({place:id,hour:p.day?'day':'night',spot});assert.ok(s.eye[1]>1.5&&s.eye[1]<2.2,id);assert.ok(Math.hypot(s.look[0]-s.eye[0],s.look[2]-s.eye[2])>2,id);});});
