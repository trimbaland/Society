import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,choose} from '../src/core.js';
import {deriveStaging,isNearLetter,LETTER_POSITION} from '../src/staging.js';
import {LETTER_QUOTE,NODES} from '../story/content.js';
import {PinchGate} from '../src/pinch.js';
test('the sealed letter, opened letter and actor follow the narrative without changing story rules',()=>{
  let s=createState('slice');assert.deepEqual(deriveStaging(s),{envelope:true,openLetter:false,thomas:true,canInspect:true});
  s=choose(s,'inspect');assert.equal(deriveStaging(s).openLetter,true);assert.equal(deriveStaging(s).envelope,false);assert.equal(deriveStaging(s).canInspect,false);
  assert.ok(NODES.letter_read.line.includes(LETTER_QUOTE));
  s=choose(s,'read');assert.equal(deriveStaging(s).openLetter,false);
  s=choose(s,'promise');s=choose(s,'return');assert.equal(s.custody.letter,'thomas');assert.equal(deriveStaging(s).thomas,false);assert.equal(deriveStaging(s).envelope,false);
});
test('alternate refusal and conversation paths do not leave a conflicting prop in the room',()=>{
  const entry=createState('slice');let s=choose(entry,'decline');assert.equal(deriveStaging(s).thomas,false);assert.equal(deriveStaging(s).envelope,false);
  s=choose(s,'hale');assert.equal(deriveStaging(s).thomas,false);
  s=choose(entry,'ask_first');assert.equal(deriveStaging(s).envelope,true);assert.equal(deriveStaging(s).canInspect,false);
});
test('near-letter hit tolerance accepts only finite nearby points',()=>{
  const p={...LETTER_POSITION};assert.ok(isNearLetter(p));
  assert.ok(isNearLetter({...p,y:p.y+.10}));assert.ok(isNearLetter({...p,x:p.x+.20}));
  assert.equal(isNearLetter({...p,z:p.z+.18}),false);assert.equal(isNearLetter({...p,y:p.y+.12}),false);
  assert.equal(isNearLetter({...p,x:NaN}),false);assert.equal(isNearLetter(null),false);
});
test('near letter gesture shares the release gate and invalidates on a tracking dropout',()=>{
  const gate=new PinchGate();const p={...LETTER_POSITION};const target='choice:0:inspect';
  const event=(point,distance,now,valid=true)=>gate.update({valid,distance,now,target:isNearLetter(point)?target:null});
  assert.equal(event(p,.05,0),null);assert.equal(event(p,.05,20),null);assert.equal(event(p,.02,200),null);assert.equal(event(p,.05,250),target);
  assert.equal(event(p,.05,300),null);assert.equal(event(p,.02,500),null);assert.equal(event(p,.02,510,false),null);assert.equal(event(p,.05,550),null);
});
