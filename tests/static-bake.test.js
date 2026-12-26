import test from 'node:test';
import assert from 'node:assert/strict';
import {layoutKey,decodeVertexBake} from '../src/static-bake.js';
import {BAKE} from '../assets/materials/light-bake.js';
test('Vertex bake is rejected when a static mesh layout is moved, reordered or truncated',()=>{
 const g={p:[0,0,0,1,0,0,0,1,0],n:[0,0,1,0,0,1,0,0,1],uv:[0,0,1,0,0,1],idx:[0,1,2]};
 const data={keys:[layoutKey(g)],rgb:'QUJDREVGR0hJ'};
 assert.deepEqual([...decodeVertexBake([g],data)[0]],[65,66,67,68,69,70,71,72,73]);
 assert.equal(decodeVertexBake([{...g,p:g.p.map(x=>x+.01)}],data),null);
 assert.equal(decodeVertexBake([{...g,idx:[0,2,1]}],data),null);
 assert.equal(decodeVertexBake([g],{...data,rgb:'QUJD'}),null);
 assert.equal(decodeVertexBake([g],null),null);
});
test('Production static bake contains consistent RGB bytes for every exported vertex',()=>{
 const b=BAKE.furnishings;assert.ok(b.keys.length>=30);
 const count=b.keys.reduce((n,k)=>n+Number(k.split(':')[0]),0);
 assert.ok(count>=50000);assert.equal(atob(b.rgb).length,count*3);
 const color=Uint8Array.from(atob(b.rgb),c=>c.charCodeAt(0));
 assert.ok(color.some(x=>x<50)&&color.some(x=>x>130),'Irradiance has meaningful contrast');
});
