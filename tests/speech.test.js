import test from 'node:test';
import assert from 'node:assert/strict';
import {matchLine,closestLine,once} from '../src/speech.js';
import {NODES,PEOPLE,SCRIPT} from '../story/content.js';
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

import {CUES,RECORDINGS,recordingFor} from '../src/voices.js';
test('every recorded passage belongs to a line in the script, in order and without overlap',()=>{
  const keys=new Set(Object.keys(NODES));for(const [id,x] of Object.entries(SCRIPT)){x.before.forEach((_,i)=>keys.add(`${id}.b${i}`));for(const [c,l] of Object.entries(x.replies))l.forEach((_,i)=>keys.add(`${id}.${c}.${i}`));}
  for(const id of Object.keys(CUES))assert.ok(keys.has(id),id);let end=0;
  for(const [id,[at,len]] of Object.entries(CUES)){assert.ok(at>=end&&len>.4,id);end=at+len;}
});
test('chapter one is recorded in full, and a file is recognised by its length',()=>{
  for(const [id,n] of Object.entries(NODES))if(n.chapter===1){const x=SCRIPT[id];const need=[id,...x.before.map((_,i)=>`${id}.b${i}`),...Object.entries(x.replies).flatMap(([c,l])=>l.map((_,i)=>`${id}.${c}.${i}`))];for(const k of need)assert.ok(CUES[k],k);}
  assert.equal(recordingFor(474.1),RECORDINGS[0]);assert.equal(recordingFor(213.9),RECORDINGS[1]);assert.equal(recordingFor(60),null);
  for(const r of RECORDINGS){const [at,len]=Object.values(r.cues).at(-1);assert.ok(at+len<=r.total);}
});
test('the cast recording ships with the game',async()=>{const {statSync,readFileSync}=await import('node:fs');assert.ok(statSync(new URL('../assets/audio/Society-Voices-2.mp3',import.meta.url)).size>4e6);assert.match(readFileSync(new URL('../src/voices.js',import.meta.url),'utf8'),/BUNDLED=true/);});


test('in the phone app the microphone opens with the lines on offer and reports what it hears',async()=>{
  const calls=[],said=[],states=[];
  globalThis.SocietyMic={supported:()=>true,prepare:()=>calls.push('prepare'),start:x=>calls.push('start:'+x),stop:()=>calls.push('stop')};
  const {createListener}=await import('../src/speech.js');
  const l=createListener({onText:(t,f)=>said.push([t,f]),onState:(on,why)=>states.push([on,why])});
  assert.equal(l.handsFree,true);assert.equal(await l.ready,true);
  l.prepare();l.start(['One.','Two.']);globalThis.societyEar({state:'listening'});globalThis.societyEar({text:'one',last:false});
  l.stop();globalThis.societyEar({state:'off'});globalThis.societyEar({text:'late words',last:true});
  assert.deepEqual(calls,['prepare','start:One. Two.','stop']);assert.deepEqual(said,[['one',false]]);assert.deepEqual(states,[[true,'listening'],[false,'off']]);
  delete globalThis.SocietyMic;delete globalThis.societyEar;
});
test('a repeating transcript is cut to what was said',()=>{
  assert.equal(once('Reputations do travel, Mr Vale. It is slow. Reputations do travel, Mr Vale. It is slow.'),'Reputations do travel, Mr Vale. It is slow.');
  for(const n of Object.values(NODES))for(const c of n.choices)assert.equal(once(c.text),c.text);
});
test('after pressing the microphone, half a line is enough and the nearest one is taken',()=>{
  let right=0,wrong=0,total=0;
  for(const n of Object.values(NODES))for(const c of n.choices){const w=c.text.split(' ');if(w.length<5)continue;for(const part of [w.slice(0,Math.ceil(w.length/2)),w.slice(Math.floor(w.length/2))]){total++;const m=closestLine(part.join(' '),n.choices);if(m.id===c.id)right++;else if(m.id)wrong++;}}
  assert.ok(right/total>=.95&&wrong/total<=.03,`${right} right, ${wrong} wrong of ${total}`);
  for(const n of Object.values(NODES))if(n.choices.length)assert.equal(closestLine('',n.choices).id,null);
});
