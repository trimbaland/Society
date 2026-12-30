import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {VISITORS} from '../story/people.js';
import {STORIES} from '../story/index.js';
import '../vendor/three.min.js';
const {MANNER}=await import('../src/motion3d.js');
const read=f=>readFileSync(f,'utf8'),cast=read('src/cast3d.js'),looks=cast.slice(cast.indexOf('LOOKS={'),cast.indexOf('let source')),women=read('src/women3d.js'),sw=read('sw.js');
for(const [id,p] of Object.entries(VISITORS))test(id+' can be staged in any story: words, face, looks, cloth and manner',()=>{
  for(const k of ['name','role','colour','habit','want'])assert.ok(p[k],k);
  assert.ok(existsSync(`assets/characters/${id}.js`));assert.ok(existsSync(`assets/art-source/commission/${id}.jpg`));assert.ok(MANNER[id]);
  assert.match(looks,new RegExp(`\\b${id}:\\{sex`));assert.match(women.match(/WEAVE=\{[^;]*/)[0],new RegExp(`\\b${id}:`));
});
test('a visitor in a story keeps their name and has no second identity',()=>{for(const [k,s] of Object.entries(STORIES))for(const [id,p] of Object.entries(s.PEOPLE))if(VISITORS[id])assert.equal(p.name,VISITORS[id].name,k);});
test('the household and its day clothes work offline; visitors wait until a scene needs them',()=>{
  for(const f of ['cloth-day','fabrics','margaret','vivienne','hale','james','lord','thomas-head'])assert.ok(sw.includes(`/${f}.js`),f);
  for(const id of [...Object.keys(VISITORS),'cloth-visitors','cloth-more'])assert.ok(!sw.includes(`/${id}.js`),id);assert.match(sw,/assets\/characters\//);
});
