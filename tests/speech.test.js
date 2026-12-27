import test from 'node:test';
import assert from 'node:assert/strict';
import {matchLine} from '../src/speech.js';
import {NODES,PEOPLE} from '../story/content.js';
import {CAST} from '../src/cast.js';
test('every authored line is recognised from its own words, never as a different choice',()=>{
  for(const [id,n] of Object.entries(NODES))for(const c of n.choices){const m=matchLine(c.text.toUpperCase(),n.choices);assert.equal(m.id,c.id,id+'/'+c.id);}
});
test('a stumbled or partial delivery still finds its line',()=>{
  let hit=0,wrong=0,total=0;
  for(const n of Object.values(NODES))for(const c of n.choices){
    const w=c.text.split(' ');if(w.length<5)continue;total++;
    const m=matchLine('um '+w.filter((_,i)=>i%4!==2).join(' '),n.choices);if(m.id===c.id)hit++;else if(m.id)wrong++;
  }
  assert.equal(wrong,0);assert.ok(hit/total>=.9,hit+'/'+total);
});
test('unrelated talk, silence and shared words choose nothing',()=>{
  for(const n of Object.values(NODES)){if(!n.choices.length)continue;
    for(const t of ['','what time is lunch tomorrow','can you pass me the headset please'])assert.equal(matchLine(t,n.choices).id,null,t);}
  const two=[{id:'a',text:'I shall return your letter.'},{id:'b',text:'I shall keep your letter.'}];
  assert.equal(matchLine('I shall your letter',two).id,null);assert.equal(matchLine('I shall keep your letter',two).id,'b');
});
test('every speaking character is cast',()=>{for(const p of Object.keys(PEOPLE))if(p!=='arthur')assert.ok(CAST.voices[p]?.id,p);});

import {CUES} from '../src/voices.js';
test('the cast recording has one passage for every story node, in order and without overlap',()=>{
  assert.deepEqual(Object.keys(CUES).sort(),Object.keys(NODES).sort());let end=0;
  for(const [id,[at,len]] of Object.entries(CUES)){assert.ok(at>=end&&len>3,id);end=at+len;}
});
