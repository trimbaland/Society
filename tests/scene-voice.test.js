import test from 'node:test';
import assert from 'node:assert/strict';
import {CUES} from '../src/voices.js';
import {SCENE_CUES,VOICE_START} from '../src/scene-voice.js';
import {NODES,SLICE_STOP} from '../story/content.js';
import {JOINTS,LINKS} from '../src/xr-hands.js';
test('library recording keeps the times of the full cast recording',()=>{
  for(const [k,[from,length]] of Object.entries(SCENE_CUES)){assert.ok(Math.abs(CUES[k][0]-VOICE_START-from)<1e-6,k);assert.equal(length,CUES[k][1]);}
});
test('every scene the library excerpt can reach has a recorded line',()=>{
  const seen=new Set(),todo=['letter_entry'];
  while(todo.length){const n=todo.pop();if(seen.has(n))continue;seen.add(n);if(n!==SLICE_STOP)for(const c of NODES[n].choices)todo.push(c.next);}
  assert.deepEqual([...seen].sort(),Object.keys(SCENE_CUES).sort());
});
test('hand drawing uses all 25 WebXR joints',()=>{assert.equal(new Set(JOINTS).size,25);assert.ok(LINKS.flat().every(i=>i>=0));assert.equal(new Set(LINKS.flat()).size,25);});
