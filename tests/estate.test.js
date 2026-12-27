import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const at=p=>new URL('../'+p,import.meta.url),read=p=>fs.readFileSync(at(p),'utf8');
test('every estate image the game asks for is shipped and cached offline',()=>{
  const names=read('src/estate.js').match(/TILES='([^']+)'/)[1].split(' '),sw=read('sw.js');
  for(const n of names){assert.ok(fs.existsSync(at(`assets/estate/${n}.webp`)),n);assert.ok(sw.includes(`./assets/estate/${n}.webp`),n);}
  for(const [,n] of read('assets/estate/furniture.js').matchAll(/"map":"([^"]+)"/g))assert.ok(fs.existsSync(at(`assets/estate/${n}.webp`)),n);
});
test('every staged room has a complete light solve',async()=>{
  const {SHOTS}=await import('../src/staging3d.js');
  for(const id of new Set(Object.values(SHOTS).map(s=>s.set))){const {BAKE}=await import(`../assets/materials/bakes/${id}.js`);assert.ok(BAKE.n>1000&&BAKE.key,id);
    const [w,h]=BAKE.probe;assert.equal(Buffer.from(BAKE.cube,'base64').length,w*h*6*3,id);
    for(const end of ['','_floor'])assert.ok(fs.statSync(at(`assets/materials/bakes/${id}${end}.webp`)).size>500,id+end);}
});
