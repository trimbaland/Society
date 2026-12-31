import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createState,choose,complete,choicesFor,validateContent,endingOf,encodeSave,decodeSave,nodeOf,beatsBefore,beatsReply,leadOf,factList} from '../src/core.js';
import {loadState,saveState} from '../src/save.js';
import {STORIES,INVITATION,packWith} from '../story/index.js';
import {VALUATION} from '../story/valuation.js';
import {VALUATION_VOICES} from '../story/valuation-voices.js';
import {SHOTS} from '../src/staging3d.js';
import {STAND_INS} from '../src/standin.js';
import {matchLine} from '../src/speech.js';
import {eyePlace} from '../src/vr-layout.js';
const {NODES,SCRIPT,PEOPLE}=VALUATION,start=()=>createState('valuation'),go=(s,ids)=>ids.reduce((s,id)=>choose(s,id),s);
const day=['nell','look','chairs','cleaned','hear','over','slept','three','one','why','men'];
const known=[...day,'receipt','van','ask','truth'];
const lines=()=>{const o=[];for(const [id,n] of Object.entries(NODES)){SCRIPT[id].before.forEach((b,i)=>o.push([`${id}.b${i}`,b.who,b.text]));o.push([id,n.speaker,n.line]);for(const [c,l] of Object.entries(SCRIPT[id].replies))l.forEach((b,i)=>o.push([`${id}.${c}.${i}`,b.who,b.text]));}return o;};
test('the second story is well formed and shares no scene with the first',()=>{
  assert.deepEqual(validateContent(VALUATION),[]);for(const id of Object.keys(NODES)){assert.ok(!(id in INVITATION.NODES),id);assert.equal(packWith(id),VALUATION);}
  assert.deepEqual([...new Set(Object.values(NODES).map(n=>n.chapter))].sort(),[1,2,3,4,5]);
});
test('every scene and choice can be reached, nothing is a dead end, and all four endings exist',()=>{
  const key=s=>JSON.stringify([s.node,Object.keys(s.facts).sort(),Object.keys(s.flags).filter(f=>['told_hale','fire_lit','fire_stopped','asked_cleaned','warned_james','told_vivienne'].includes(f)).sort(),s.promises]);
  const seen=new Set(),nodes=new Set(),edges=new Set(),endings=new Set(),beats=new Set(),stack=[start()];
  while(stack.length){const s=stack.pop(),k=key(s);if(seen.has(k))continue;seen.add(k);nodes.add(s.node);for(const b of beatsBefore(s))beats.add(b.key);assert.ok(leadOf(s));
    if(complete(s)){endings.add(nodeOf(s).ending);continue;}const cs=choicesFor(s);assert.ok(cs.length>1&&cs.length<=4,s.node+' offers '+cs.length);for(const c of cs){edges.add(s.node+'/'+c.id);stack.push(choose(s,c.id));}}
  assert.deepEqual([...endings].sort(),Object.keys(VALUATION.ENDINGS).sort());
  for(const [id,n] of Object.entries(NODES)){assert.ok(nodes.has(id),id);for(const c of n.choices)assert.ok(edges.has(id+'/'+c.id),id+'/'+c.id);SCRIPT[id].before.forEach((_,i)=>assert.ok(beats.has(`${id}.b${i}`),`${id}.b${i} is never heard`));}
});
test('breaking a promise to Thomas is what stops the fire',()=>{
  let s=go(start(),[...known,'sleep','promise','leave']);assert.deepEqual(choicesFor(s).map(c=>c.id),['word','policy','dressed','night']);
  s=choose(s,'word');assert.equal(s.node,'val_stopped');assert.equal(s.promises.thomas,'broken');
  s=go(s,['beds','tell','name','aloud','yours','maid']);assert.ok(choicesFor(s).some(c=>c.id==='honest'));assert.ok(!choicesFor(s).some(c=>c.id==='agreed'));
  assert.equal(endingOf(choose(s,'honest')).title,'An Honest Figure');
});
test('someone who missed where Thomas sleeps can still work it out, and otherwise the fire is lit',()=>{
  const s=go(start(),[...known,'sleep','doctor']);assert.equal(choose(choose(s,'cough'),'north').node,'val_stopped');
  const lit=choose(choose(s,'told'),'night');assert.equal(lit.node,'val_fire');assert.ok(!choicesFor(choose(s,'told')).some(c=>c.id==='north'));
  assert.match(beatsBefore(go(lit,['boots','pleasant','blank'])).map(b=>b.text).join(' '),/One window/);
});
test('the agreed figure needs the bargain, and the honest one needs a name for the buyer',()=>{
  const night=['doctor','told','night','boots','pleasant','blank','aloud','ask','chairs'];
  const bought=go(start(),[...known,'accept',...night]);assert.equal(endingOf(choose(bought,'agreed')).subtitle,'The Partner');
  const blind=go(start(),[...day.slice(0,7),'framer','book','why','men','like','never','usual','silent','sleep',...night]);assert.deepEqual(choicesFor(blind).map(c=>c.id),['quiet','blank']);
  assert.match(beatsBefore(choose(blind,'quiet')).at(-1).text,/four pounds/);
});
test('everyone who speaks is on stage, and can be seen from the headset',()=>{
  for(const [id,n] of Object.entries(NODES)){const shot=SHOTS[id];assert.ok(shot,id);const here=new Set(shot.cast.map(c=>c.id));
    for(const b of [{who:n.speaker},...SCRIPT[id].before,...Object.values(SCRIPT[id].replies).flat()])if(b.who!=='narrator')assert.ok(here.has(b.who),b.who+' is absent in '+id);
    for(const c of n.choices)assert.ok(beatsReply(id,c.id).length,'silence after '+id+'/'+c.id);const o=eyePlace(shot,{x:.4,y:1.15,z:-.3},1.2);assert.ok(Number.isFinite(o.x+o.y+o.z+o.yaw));}
});
test('every line has its own clip, spoken from the words now in the script',()=>{
  const tape=readFileSync(new URL('../assets/audio/'+VALUATION_VOICES.file,import.meta.url)),all=lines();assert.equal(tape.length,VALUATION_VOICES.bytes);assert.equal(Object.keys(VALUATION_VOICES.lines).length,all.length);let end=0;
  for(const [key,who,text] of all){const [at,size,mark]=VALUATION_VOICES.lines[key]??[];assert.equal(mark,createHash('sha256').update(who+'|'+text).digest('hex').slice(0,8),'run tools/build_voices_eleven.py story valuation: '+key);assert.equal(at,end,key);end+=size;assert.ok(size>1500,key);assert.ok(tape[at]===0xff&&(tape[at+1]&0xe0)===0xe0,'not the start of a sound frame: '+key);}
  assert.equal(end,tape.length);for(const who of [...Object.keys(PEOPLE)])assert.ok(STAND_INS[who],who);
});
test('spoken choices can be told apart',()=>{for(const [id,n] of Object.entries(NODES))for(const c of n.choices)assert.equal(matchLine(c.text,n.choices).id,c.id,id+'/'+c.id);});
test('each story keeps its own place',()=>{
  const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
  const a=choose(createState(),'polite'),b=go(start(),day);assert.ok(saveState(a,storage)&&saveState(b,storage));assert.deepEqual(loadState('story',storage).state,a);assert.deepEqual(loadState('valuation',storage).state,b);
  assert.throws(()=>decodeSave(encodeSave(b),'story'));assert.throws(()=>decodeSave(encodeSave(b).replace('"valuation"','"story"')));assert.ok(factList(b).every(f=>f.title&&f.body));
});
test('the stories work offline',()=>{const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');for(const f of ['story/index.js','story/valuation.js','story/valuation-voices.js','assets/audio/'+VALUATION_VOICES.file])assert.ok(sw.includes(`'./${f}'`),f);assert.deepEqual(Object.keys(STORIES),['story','valuation','entertainment']);});
