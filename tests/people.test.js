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
test('Garrick and Rudd have their own cut of coat, measured from the shared suit',async()=>{
  const {decodeCharacter}=await import('../src/character.js'),{cutCoat}=await import('../src/coats.js'),d=decodeCharacter();
  for(const cut of ['lounge','tunic']){const g=cutCoat(d,i=>d.p[i*3+1]<.95&&d.p[i*3+2]<-.10,{cut,tie:'#4a1f1c'});let tris=0;
    for(const m of [g.cloth,g.trim]){const p=m.getAttribute('position'),n=m.getAttribute('normal'),w=m.getAttribute('skinWeight');tris+=m.index.count/3;
      for(let i=0;i<p.count;i++){assert.ok(Math.hypot(p.getX(i),p.getZ(i))<.30&&p.getY(i)>.78&&p.getY(i)<1.58,cut+' stays on the body');assert.ok(Number.isFinite(n.getX(i)));let s=0;for(let k=0;k<4;k++)s+=w.array[i*4+k];assert.ok(Math.abs(s-1)<1e-4,'weights');}}
    assert.ok(tris<8000,cut+' '+tris);
    const p=g.cloth.getAttribute('position'),n=g.cloth.getAttribute('normal');let out=0,back=0;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<.85||y>1.15)continue;(p.getX(i)*n.getX(i)+(p.getZ(i)+.02)*n.getZ(i)>0)?out++:back++;}assert.ok(out>back*4,`${cut} faces outwards ${out}/${back}`);}
  for(const id of ['james','lord'])assert.match(looks,new RegExp(id+":\\{[^}]*dayCut:'lounge'"));
  assert.match(looks,/garrick:\{[^}]*cut:'lounge'/);assert.match(looks,/rudd:\{[^}]*cut:'tunic'/);
});
