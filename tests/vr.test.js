import test from 'node:test';import assert from 'node:assert/strict';
import {eyePlace,bearing,cardDrop,flow,ViewportEase} from '../src/vr-layout.js';
import {SHOTS,TITLE} from '../src/staging3d.js';import {NODES} from '../story/content.js';
import {lighten} from '../src/lighter.js';import {readFileSync} from 'node:fs';
const put=(o,p)=>({x:o.x+Math.cos(o.yaw)*p.x+Math.sin(o.yaw)*p.z,y:o.y+p.y,z:o.z-Math.sin(o.yaw)*p.x+Math.cos(o.yaw)*p.z});
test('every scene can be entered in the headset, seated or standing, facing any way',()=>{
  for(const id of [...Object.keys(NODES),'title']){const s=id==='title'?TITLE:SHOTS[id];assert.ok(s,id);
    for(const p of [{x:.4,y:1.15,z:-.3},{x:-1,y:1.7,z:.8}])for(const base of [0,1.2,-2.5]){
      const o=eyePlace(s,p,base),h=put(o,p);assert.ok(Math.hypot(h.x-s.eye[0],h.z-s.eye[2])<1e-9,id);assert.ok(Math.abs(h.y-s.eye[1])<=.12,id);
      const yaw=base+o.yaw,d=[s.look[0]-s.eye[0],s.look[2]-s.eye[2]],l=Math.hypot(...d);assert.ok((-Math.sin(yaw)*d[0]-Math.cos(yaw)*d[1])/l>.999999,id+' faces the scene');}}
});
test('small differences in height leave the floor alone',()=>assert.equal(eyePlace(SHOTS.arrival,{x:0,y:1.58,z:0}).y,0));
test('a speaker outside the view is pointed to on the right side',()=>{const s={eye:[0,1.6,0],look:[0,1.5,-2]};assert.equal(bearing(s,{x:-2,z:0}),'left');assert.equal(bearing(s,{x:2,z:0}),'right');assert.equal(bearing(s,{x:.3,z:-2}),'');});
test('the card hangs below the face of whoever is behind it',()=>{for(const [id,s] of Object.entries(SHOTS))for(const c of s.cast){if(bearing(s,c,.46))continue;const d=Math.hypot(c.x-s.eye[0],c.z-s.eye[2]),top=s.eye[1]-cardDrop(s,.74)*d/.74;assert.ok(top<=(c.pose==='sit'?.97:1.39)+1e-9,id+' '+c.id);}});
test('long lines wrap without losing a word',()=>{const t='one two three four five six seven';assert.equal(flow(t,12,s=>s.length).join(' '),t);assert.ok(flow(t,12,s=>s.length).every(r=>r.length<=12));assert.deepEqual(flow('',10,s=>s.length),[]);});
test('fewer pixels only after softer edges were not enough, and never below the floor',()=>{
  const e=new ViewportEase(),slow={foveationStatus:'reported',requestedFoveation:.35,timing:{lateFraction:.4}};for(let i=0;i<6;i++)e.window(slow);assert.equal(e.scale,1);
  for(let i=0;i<40;i++)e.window({...slow,requestedFoveation:.5});assert.equal(e.scale,.65);for(let i=0;i<200;i++)e.window({...slow,timing:{lateFraction:0}});assert.equal(e.scale,1);
});
test('lighter hands keep seams closed and drop only collapsed triangles',()=>{
  const p=new Float32Array([0,0,0, .001,0,0, .02,0,0, 0,.02,0, .0005,0,0]),j=new Uint16Array(20);j[16]=3;
  const r=lighten(p,null,j,[0,1,2,0,2,3,4,2,3],.006);assert.equal(r.index.length,6);assert.deepEqual([...r.position.slice(12,15)],[0,0,0]);
});
test('single hairs come last in the lash mesh, so a headset can leave them out',()=>{
  for(const f of ['james','margaret','pike','thomas-head']){const t=readFileSync(new URL(`../assets/characters/${f}.js`,import.meta.url),'utf8'),d=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)).parts.lashes,n=Buffer.from(d.idx,'base64').length/6;assert.ok(d.fine>200&&n-d.fine>1200,f);}
});
test('everything the headset needs works offline',()=>{const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');for(const f of ['vr','vr-layout','lighter','xr-hands','aim','tape','quest-quality'])assert.ok(sw.includes(`./src/${f}.js`),f);});
