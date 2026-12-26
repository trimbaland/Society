import test from 'node:test';
import assert from 'node:assert/strict';
import {MODEL_DATA,unpackSlot} from '../src/models.js';
test('licensed Places imports contain only CC0 Poly Haven selected LOD meshes with valid bounded geometry',()=>{
  let tris=0;
  for(const [id,d] of Object.entries(MODEL_DATA)){
    assert.equal(d.licence,'CC0');assert.equal(d.credit,'Poly Haven');assert.equal(d.id,id);
    assert.ok(d.lods.length<=1);
    for(const s of d.lods[0]?.slots??[]){
      const {p,n,u,idx}=unpackSlot(s);assert.equal(idx.length,s.tris*3);assert.ok(p.every(Number.isFinite));assert.ok(n.every(Number.isFinite));assert.ok(u.every(Number.isFinite));assert.ok(p.filter((_,i)=>i%3===1).every(y=>y>=-.001&&y<=d.dim[1]+.001));tris+=s.tris;
    }
  }
  assert.equal(tris,18096);
});
