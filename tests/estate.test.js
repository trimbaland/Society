import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const at=p=>new URL('../'+p,import.meta.url),read=p=>fs.readFileSync(at(p),'utf8');
test('every estate image the game asks for is shipped and cached offline',()=>{
  const art=read('assets/estate/art.js')+read('assets/estate/commission.js'),sw=read('sw.js');for(const f of ['art','furniture','commission'])assert.ok(sw.includes(`./assets/estate/${f}.js`),f);
  const code=read('src/kit3d.js');for(const [,n] of code.matchAll(/ P\('\w+','(\w+)'/g))assert.ok(art.includes(`"${n}":"data:image/webp`),n);
  for(const [,n] of read('assets/estate/furniture.js').matchAll(/"map":"([^"]+)"/g))assert.ok(art.includes(`"${n}":"data:image/webp`),n);
});
test('every staged room has a complete light solve',async()=>{
  const {SHOTS}=await import('../src/staging3d.js');
  for(const id of new Set(Object.values(SHOTS).map(s=>s.set))){const {BAKE}=await import(`../assets/materials/bakes/${id}.js`);assert.ok(BAKE.n>1000&&BAKE.key,id);
    const [w,h]=BAKE.probe;assert.equal(Buffer.from(BAKE.cube,'base64').length,w*h*6*3,id);
    assert.ok(BAKE.light.length>9000&&BAKE.floorLight.length>900,id);}
});
