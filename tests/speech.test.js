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

import {CUES,BOOKS} from '../src/voices.js';import {passage,align,HEAD} from '../src/tape.js';
test('every recorded passage belongs to a line in the script, in order and without overlap',()=>{
  const keys=new Set(Object.keys(NODES));for(const [id,x] of Object.entries(SCRIPT)){x.before.forEach((_,i)=>keys.add(`${id}.b${i}`));for(const [c,l] of Object.entries(x.replies))l.forEach((_,i)=>keys.add(`${id}.${c}.${i}`));}
  for(const id of Object.keys(CUES))assert.ok(keys.has(id),id);let end=0;
  for(const [id,[at,len]] of Object.entries(CUES)){assert.ok(at>=end&&len>.4,id);end=at+len;}
});
test('chapter one is recorded in full',()=>{
  for(const [id,n] of Object.entries(NODES))if(n.chapter===1){const x=SCRIPT[id];const need=[id,...x.before.map((_,i)=>`${id}.b${i}`),...Object.entries(x.replies).flatMap(([c,l])=>l.map((_,i)=>`${id}.${c}.${i}`))];for(const k of need)assert.ok(CUES[k],k);}
});
test('every line of The Invitation is recorded once, by the cast or by the free voices, and works offline',async()=>{
  const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto'),V=BOOKS.story.more,tape=readFileSync(new URL('../assets/audio/'+V.file,import.meta.url)),all=[];
  for(const [id,n] of Object.entries(NODES)){const x=SCRIPT[id];x.before.forEach((b,i)=>all.push([`${id}.b${i}`,b.who,b.text]));all.push([id,n.speaker,n.line]);for(const [c,l] of Object.entries(x.replies))l.forEach((b,i)=>all.push([`${id}.${c}.${i}`,b.who,b.text]));}
  const rest=all.filter(x=>!CUES[x[0]]);assert.equal(tape.length,V.bytes);assert.deepEqual(Object.keys(V.lines),rest.map(x=>x[0]));let end=0;
  for(const [key,who,text] of rest){const [at,size,mark]=V.lines[key];assert.equal(mark,createHash('sha256').update(who+'|'+text).digest('hex').slice(0,8),'run tools/build_voices_ming.py invitation: '+key);assert.equal(at,end,key);end+=size;assert.ok(size>1500,key);assert.ok(tape[at]===0xff&&(tape[at+1]&0xe0)===0xe0,'not the start of a sound frame: '+key);}
  assert.equal(end,tape.length);const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');for(const f of ['story/invitation-voices.js','assets/audio/'+V.file])assert.ok(sw.includes(`'./${f}'`),f);
});
test('every line of the long recording can be cut out by itself',async()=>{const {readFileSync}=await import('node:fs'),b=BOOKS.story,all=readFileSync(new URL('../assets/audio/'+b.file,import.meta.url));assert.equal(all.length,b.bytes);
  for(const [id,[at,len]] of Object.entries(CUES)){const [x,y]=passage(at,len,b.bytes),f=align(new Uint8Array(all.subarray(x,y)),x);assert.ok(f&&x>=HEAD&&f.time<=Math.max(0,at-.05)&&at-f.time<.2,id);assert.ok(y-x<len*16000+4000&&y-x>=Math.min(len*16000,all.length-x),id);}
});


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
import {spoken,sift} from '../src/ear.js';import {readFileSync as readEar} from 'node:fs';
test('lines are put to the listener as they are said',()=>{assert.equal(spoken('You needn’t say ‘1911’, Mr Vale; or 1905.'),"you needn't say nineteen eleven mr vale or nineteen oh five");assert.equal(spoken('In 1889.'),'in eighteen eighty nine');});
test('talk that is mostly not words of any line chooses nothing',()=>{const c=[{id:'a',text:'What the devil is it?'},{id:'b',text:'Say nothing.'}],h=sift('[unk] what the [unk] [unk]');assert.deepEqual(h,{text:'what the',noise:3});assert.equal(matchLine(h.text,c,{noise:h.noise}).id,null);
  for(const n of Object.values(NODES))for(const x of n.choices)assert.equal(matchLine(x.text,n.choices,{noise:1}).id,x.id,'one stray sound does no harm: '+x.id);});
test('the listener is only fetched when asked for',()=>{const sw=readEar(new URL('../sw.js',import.meta.url),'utf8'),list=sw.slice(sw.indexOf('FILES='),sw.indexOf('];',sw.indexOf('FILES=')));assert.ok(list.includes('./src/ear.js'));assert.ok(!/vosk|assets\/ear/.test(list));});
