import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createState,choose,complete,choicesFor,validateContent,endingOf,encodeSave,decodeSave,nodeOf,beatsBefore,beatsReply,leadOf,factList} from '../src/core.js';
import {STORIES,packWith} from '../story/index.js';
import {ENTERTAINMENT} from '../story/entertainment.js';
import {ENTERTAINMENT_VOICES} from '../story/entertainment-voices.js';
import {SHOTS} from '../src/staging3d.js';
import {STAND_INS} from '../src/standin.js';
import {matchLine} from '../src/speech.js';
import {eyePlace} from '../src/vr-layout.js';
const {NODES,SCRIPT}=ENTERTAINMENT,start=()=>createState('entertainment'),go=(s,ids)=>ids.reduce((s,id)=>choose(s,id),s);
const ids=s=>choicesFor(s).map(c=>c.id);
// One careless guest, who asks for nothing and looks at nothing.
const idle=['shown','habit','luck','count','draw','say','lines','people','nobody','who','laugh','kind','leave','then','bee','hands','corpse','wait','stop','polite','bed','cannot'];
test('the third story is well formed and shares no scene with the others',()=>{
  assert.deepEqual(validateContent(ENTERTAINMENT),[]);
  for(const id of Object.keys(NODES)){for(const p of Object.values(STORIES))if(p!==ENTERTAINMENT)assert.ok(!(id in p.NODES),id);assert.equal(packWith(id),ENTERTAINMENT);}
  assert.deepEqual([...new Set(Object.values(NODES).map(n=>n.chapter))].sort(),[1,2,3,4,5]);
});
test('every scene, choice and line can be reached, nothing is a dead end, and all four endings exist',()=>{
  // Only what a guard reads can change what follows.
  const read=new Set(),look=g=>{if(g.op==='flag'||g.op==='fact')read.add(g.op+g.id);(g.conditions??[]).forEach(look);if(g.condition)look(g.condition);};
  for(const n of Object.values(NODES))for(const c of n.choices)c.requires.forEach(look);for(const x of Object.values(SCRIPT))for(const b of [...x.before,...Object.values(x.replies).flat()])if(b.when)look(b.when);
  const key=s=>JSON.stringify([s.node,...Object.keys(s.facts).filter(f=>read.has('fact'+f)).sort(),...Object.keys(s.flags).filter(f=>read.has('flag'+f)).sort()]);
  const seen=new Set(),nodes=new Set(),edges=new Set(),endings=new Set(),beats=new Set(),stack=[start()];
  while(stack.length){const s=stack.pop(),k=key(s);if(seen.has(k))continue;seen.add(k);nodes.add(s.node);for(const b of beatsBefore(s))beats.add(b.key);assert.ok(leadOf(s));
    if(complete(s)){endings.add(nodeOf(s).ending);continue;}const cs=choicesFor(s);assert.ok(cs.length>1&&cs.length<=4,s.node+' offers '+cs.length);for(const c of cs){edges.add(s.node+'/'+c.id);stack.push(choose(s,c.id));}}
  assert.deepEqual([...endings].sort(),Object.keys(ENTERTAINMENT.ENDINGS).sort());
  for(const [id,n] of Object.entries(NODES)){assert.ok(nodes.has(id),id);for(const c of n.choices)assert.ok(edges.has(id+'/'+c.id),id+'/'+c.id);SCRIPT[id].before.forEach((_,i)=>assert.ok(beats.has(`${id}.b${i}`),`${id}.b${i} is never heard`));}
});
test('telling the family needs proof and the letter, and breaks the promise to Miss Bell',()=>{
  const bare=go(start(),idle);assert.deepEqual(ids(bare),['book','post','what','chair']);
  const nothing=go(bare,['chair','sorry']);assert.deepEqual(ids(nothing),['accident','envelope']);
  // Each clue missed can still be asked for on the last morning, but only one of them.
  assert.deepEqual(ids(go(bare,['book','sorry'])),['thursday','accident','envelope']);assert.deepEqual(ids(go(bare,['post','sorry'])),['accident','envelope']);
  const tin=idle.with(idle.indexOf('hands'),'sermons');assert.deepEqual(ids(go(start(),[...tin,'post','sorry'])),['solution','thursday','accident','envelope']);
  const told=go(start(),[...tin,'post','sorry','solution']);assert.equal(told.promises.bell,'broken');assert.equal(endingOf(told).title,'The Solution');
  const quiet=go(start(),[...tin,'post','sorry','thursday']);assert.equal(quiet.promises.bell,'kept');assert.equal(endingOf(quiet).subtitle,'The Correspondent');
});
test('he can only be reminded of the hat by somebody who has read the note',()=>{
  const night=idle.slice(0,-2);assert.ok(!ids(go(start(),night)).includes('hat'));assert.ok(ids(go(start(),night.with(night.indexOf('hands'),'sermons'))).includes('hat'));
});
test('everyone who speaks is on stage, and can be seen from the headset',()=>{
  for(const [id,n] of Object.entries(NODES)){const shot=SHOTS[id];assert.ok(shot,id);const here=new Set(shot.cast.map(c=>c.id));
    for(const b of [{who:n.speaker},...SCRIPT[id].before,...Object.values(SCRIPT[id].replies).flat()])if(b.who!=='narrator')assert.ok(here.has(b.who),b.who+' is absent in '+id);
    for(const c of n.choices)assert.ok(beatsReply(id,c.id).length,'silence after '+id+'/'+c.id);const o=eyePlace(shot,{x:.4,y:1.15,z:-.3},1.2);assert.ok(Number.isFinite(o.x+o.y+o.z+o.yaw));}
});
test('every choice can be spoken aloud without being taken for another',()=>{
  for(const [id,n] of Object.entries(NODES))for(const c of n.choices)assert.equal(matchLine(c.text.toUpperCase(),n.choices).id,c.id,id+'/'+c.id);
  for(const who of [...Object.keys(ENTERTAINMENT.PEOPLE)])assert.ok(STAND_INS[who],who);
});
test('every line has its own clip, spoken from the words now in the script',()=>{
  const V=ENTERTAINMENT_VOICES,tape=readFileSync(new URL('../assets/audio/'+V.file,import.meta.url)),all=[];
  for(const [id,n] of Object.entries(NODES)){SCRIPT[id].before.forEach((b,i)=>all.push([`${id}.b${i}`,b.who,b.text]));all.push([id,n.speaker,n.line]);for(const [c,l] of Object.entries(SCRIPT[id].replies))l.forEach((b,i)=>all.push([`${id}.${c}.${i}`,b.who,b.text]));}
  assert.equal(tape.length,V.bytes);assert.deepEqual(Object.keys(V.lines),all.map(x=>x[0]));let end=0;
  for(const [key,who,text] of all){const [at,size,mark]=V.lines[key];assert.equal(mark,createHash('sha256').update(who+'|'+text).digest('hex').slice(0,8),'run tools/build_voices_eleven.py story entertainment: '+key);assert.equal(at,end,key);end+=size;assert.ok(size>1500,key);assert.ok(tape[at]===0xff&&(tape[at+1]&0xe0)===0xe0,'not the start of a sound frame: '+key);}
  assert.equal(end,tape.length);
});
test('a saved place is replayed, and the story works offline',()=>{
  const s=go(start(),idle.slice(0,9));assert.deepEqual(decodeSave(encodeSave(s),'entertainment'),s);assert.ok(factList(s).every(f=>f.title&&f.body));
  const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');for(const f of ['story/entertainment.js','story/entertainment-voices.js','assets/audio/'+ENTERTAINMENT_VOICES.file])assert.ok(sw.includes(`'./${f}'`),f);
});
