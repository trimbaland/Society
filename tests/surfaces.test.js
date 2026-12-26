import test from 'node:test';
import assert from 'node:assert/strict';
import {surfacePoint,bakeUV,FACE_NAMES,NORMALS,bakeStatus} from '../src/surfaces.js';
import {BAKE} from '../assets/materials/light-bake.js';
test('All architectural lightmap coordinate transforms are inverse and aligned with the rug',()=>{
 for(const face of FACE_NAMES)for(const [u,v] of [[0,0],[.22,.72],[1,1]]){
   const p=surfacePoint(face,u,v),q=bakeUV(face,...p);
   assert.ok(Math.abs(q[0]-u)<1e-8&&Math.abs(q[1]-v)<1e-8);
   assert.equal(Math.hypot(...NORMALS[face]),1);
 }
});
test('Six actual baked RGB maps are embedded; unavailable maps select fallback',()=>{
 assert.match(BAKE.signature,/^[a-f0-9]{64}$/);
 assert.deepEqual(Object.keys(BAKE.maps),FACE_NAMES);
 const images=Object.fromEntries(FACE_NAMES.map(k=>['light_'+k,{}]));
 assert.equal(bakeStatus(images),BAKE.signature);
 delete images.light_east;assert.equal(bakeStatus(images),null);
 for(const uri of Object.values(BAKE.maps))assert.ok(uri.startsWith('data:image/png;base64,'));
});
