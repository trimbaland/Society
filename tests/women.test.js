import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=async id=>(await import(`../assets/characters/${id}.js`)).DATA,raw=s=>Buffer.from(s,'base64');
const ORDER=['root','spine','head','leftUpper','leftLower','leftHand','rightUpper','rightLower','rightHand','leftThigh','leftShin','rightThigh','rightShin',
  ...['left','right'].flatMap(s=>[1,2,3,4,5].flatMap(f=>[1,2,3].map(k=>`${s}Finger${f}${k}`))),'leftFoot','rightFoot','leftEye','rightEye','leftTwist','rightTwist'];
const MEN=['james','lord','thomas-head','lovell','varenin','dunmore','garrick','finch','rudd']; // heads, hands and cuffs: they share one scanned suit
for(const id of ['margaret','vivienne','hale','marlowe','carr','pike','honoria','clementine','daisy',...MEN])test(id+' is complete: skeleton, skin weights, indices and expressions',async()=>{
  const d=await load(id);assert.deepEqual(d.bones.map(b=>b.name),ORDER);let tris=0;
  for(const part of [...['face','skin','hands','eyes','lashes'],...(MEN.includes(id)?['cuffs']:['dress','plain']),...(['hale','carr','pike','daisy'].includes(id)?['hair']:[])]){
    const p=d.parts[part];assert.ok(p,part);const ix=raw(p.idx),w=raw(p.jw),j=raw(p.ji);tris+=ix.length/6;assert.equal(raw(p.pos).length,p.n*6);assert.equal(raw(p.nrm).length,p.n*3);
    let top=0;for(let i=0;i<ix.length;i+=2)top=Math.max(top,ix.readUInt16LE(i));assert.ok(top<p.n,part+' index');
    for(let i=0;i<w.length;i+=4)assert.equal(w[i]+w[i+1]+w[i+2]+w[i+3],255,part+' weights');assert.ok(j.every(b=>b<ORDER.length));
    for(const [k,[mx,m,on]] of Object.entries(p.morph??{})){assert.ok(mx>0&&mx<.05,part+' '+k+' '+mx);const at=raw(on);assert.equal(raw(m).length,at.length/2*3);for(let i=0;i<at.length;i+=2)assert.ok(at.readUInt16LE(i)<p.n,part+' '+k+' point');}
  }
  for(const k of ['talk','smile','blink','brow','round','wide','press','lift','frown'])assert.ok(d.parts.face.morph[k],k);assert.equal(d.lids.length,9);assert.ok(d.lids[3]<0&&d.lids[4]>0&&d.lids[7]>0,'the lids frame the eye');assert.ok(d.parts.eyes.morph.blink,'the wet edge of the lid');assert.ok(d.parts.lashes.morph.blink);assert.ok(tris<60000,'triangles '+tris);
  const [,y,,,h]=d.parts.face.qp;assert.ok(y+h>1.70&&y+h<1.80,'height');
});
test('the open-source base is credited, and its assets are public domain',()=>{const c=readFileSync('docs/CHARACTER_CREDITS.md','utf8');assert.match(c,/MakeHuman/);assert.match(c,/CC0/);assert.match(c,/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/);});
