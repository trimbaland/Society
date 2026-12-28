import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,choose,dispatch,complete,choicesFor,validateContent,endingOf,encodeSave,decodeSave,nodeOf,check,beatsBefore,beatsReply} from '../src/core.js';
import {loadState,saveState} from '../src/save.js';
import {NODES,SCRIPT} from '../story/content.js';
import {SHOTS} from '../src/staging3d.js';
import {PinchGate,spotOffset} from '../src/pinch.js';
const go=(state,ids)=>ids.reduce((s,id)=>choose(s,id),state);
const base=['ask_invite','honest','vivienne','small','wait','accept','plain','inspect','read','promise','return','ledger','next','why','ask_will','mercy','inventory','private','now'];
const extra=([terrace,night,library,fire='why'])=>[terrace,'truth','who',night,'unsure','fair',library,'name',fire,'book','want','go','say'];
const full=(last,end)=>go(createState(),[...base,...extra(last),end]);
test('content schema is valid',()=>assert.deepEqual(validateContent(),[]));
test('guest ending requires corroboration and testimony',()=>{
  const state=full(['listen','independent','protect'],'disclose');
  assert.equal(endingOf(state).title,'A Proper Reckoning');assert.ok(complete(state));assert.ok(state.facts.E04_SIGNATURE);assert.ok(state.facts.E06_CUSTODY);
});
test('opportunist ending with alliance',()=>assert.equal(endingOf(full(['ally','bargain','refuse'],'ally')).title,'A Seat at the Table'));
test('hybrid ending reachable',()=>assert.equal(endingOf(full(['listen','bargain','protect'],'mixed')).title,'A Useful Truth'));
test('unresolved ending with every lead refused',()=>{
  const state=go(createState(),['polite','travel','listen','soup','rescue','neutral','ease','decline','hale','decline','next','kind','leave','mercy','continue','silence','cost','no','dodge','debt','abstain','repay','tired','leave','careful','why','thomas','asked','james','quiet','leave']);
  assert.equal(endingOf(state).title,'The Unfinished Invitation');assert.deepEqual(Object.keys(state.facts).sort(),['E01_INVITE','E10_WITNESS','E11_FORTUNE','E12_DESIGN']);
});
test('refusal opens alternate documented copy; slice completes',()=>{
  const state=go(createState('slice'),['decline','hale','read_copy']);
  assert.equal(state.node,'library_payoff');assert.ok(complete(state));assert.equal(state.facts.E02_LETTER.source,'Mrs Hale’s documented copy');
});
test('alternate evidence route and custody are explicit',()=>{
  const state=go(createState('slice'),['inspect','read','promise','return','ledger']);
  assert.equal(state.custody.letter,'thomas');assert.equal(state.promises.discretion,'kept');assert.ok(complete(state));assert.ok(state.facts.E03_LEDGER);
});
test('no duplicated trust/facts on stale gesture',()=>{
  const s=createState('slice'),action={type:'choice',id:'ask_first',node:s.node,expectedRevision:s.revision},s2=dispatch(s,action);
  assert.throws(()=>dispatch(s2,action),/Stale/);assert.equal(s2.trust.thomas,1);assert.equal(s.trust.thomas,0);
});
test('unavailable choices and end state reject input',()=>{
  const s=go(createState('slice'),['decline','hale']);
  assert.throws(()=>choose(s,'ledger'),/Unavailable/);
  const end=choose(s,'read_copy');assert.throws(()=>choose(end,'next'),/completed/);
});
test('save replay rejects corrupt traces, wrong mode and schema',()=>{
  const state=full(['listen','independent','protect'],'disclose'),raw=encodeSave(state);
  assert.deepEqual(decodeSave(raw,'story'),state);assert.throws(()=>decodeSave(raw,'slice'));
  const bad=JSON.parse(raw);bad.trace[1].revision=97;assert.throws(()=>decodeSave(bad));
  const b=JSON.parse(raw);b.schemaVersion=42;assert.throws(()=>decodeSave(b));
});
test('save recovery uses prior valid backup',()=>{
  const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
  let state=createState('slice');state=choose(state,'inspect');assert.equal(saveState(state,storage),true);
  state=choose(state,'read');assert.equal(saveState(state,storage),true);
  m.set('society:save:slice','broken');
  const read=loadState('slice',storage);assert.equal(read.recovered,true);assert.equal(read.state.node,'letter_read');
});
test('all guard-equivalent reachable states terminate and all authored nodes/choices are reachable',()=>{
  // Projection includes every field used by guards, not irrelevant flavour state.
  const key=s=>JSON.stringify([s.mode,s.node,Object.keys(s.facts).sort(),!!s.flags.hale_copy_route,!!s.flags.lord_confirmation,!!s.flags.thomas_exposed,!!s.flags.witness_burned,s.trust.vivienne,s.promises.vivienne??null]);
  const seen=new Set(),nodes=new Set(),endings=new Set(),edges=new Set(),stack=[createState(),createState('slice')];let steps=0;
  while(stack.length){const s=stack.pop();const k=key(s);if(seen.has(k))continue;seen.add(k);nodes.add(s.node);steps++;
    assert.ok(steps<100000,'bounded state graph');
    if(complete(s)){if(nodeOf(s).ending)endings.add(nodeOf(s).ending);continue;}
    const cs=choicesFor(s);assert.ok(cs.length,'dead end at '+s.node);
    for(const c of cs){edges.add(s.node+'/'+c.id);const next=choose(s,c.id);assert.ok(next.revision<40,'cycle');stack.push(next);}
  }
  assert.deepEqual([...endings].sort(),['guest','hybrid','unresolved','villain']);
  for(const [id,n] of Object.entries(NODES)){assert.ok(nodes.has(id),'unreachable node '+id);for(const c of n.choices)assert.ok(edges.has(id+'/'+c.id),'unreachable choice '+id+'/'+c.id);}
  console.log('Guard-equivalent states:',steps,'nodes:',nodes.size,'edges:',edges.size);
});
test('pinch only commits once on stable hover and release',()=>{
  const g=new PinchGate();const u=(distance,now,target='a',valid=true)=>g.update({valid,distance,target,now});
  assert.equal(u(.05,0),null);assert.equal(u(.05,10),null);assert.equal(u(.020,200),null);assert.equal(u(.019,250),null);assert.equal(u(.05,300),'a');assert.equal(u(.05,400),null);
});
test('tracking loss, quick tap, or target drift cancels and reacquisition disarms',()=>{
  const g=new PinchGate();const u=(d,now,target='a',valid=true)=>g.update({valid,distance:d,target,now});
  u(.05,0);u(.05,10);u(.02,55);assert.equal(u(.05,80),null);
  u(.05,100);u(.02,300);u(.02,320,'b');assert.equal(u(.05,350,'b'),null);
  u(.05,400);u(.02,700);u(.02,750,'b',false);assert.equal(u(.02,800),null);assert.equal(u(.05,900),null);
});
test('teleport offset preserves viewer-relative horizontal position',()=>assert.deepEqual(spotOffset({x:.25,z:-.2,y:1.55},{x:1,z:2}),{x:.75,z:2.2}));

test('everyone who speaks is staged where Arthur can see them, and every beat can be heard',()=>{
  const heard=new Set();
  for(const [id,n] of Object.entries(NODES)){
    const shot=SHOTS[id];assert.ok(shot,'unstaged '+id);const here=new Set([...shot.cast.map(c=>c.id),shot.arrive?.id]);
    for(const b of [{who:n.speaker},...SCRIPT[id].before,...Object.values(SCRIPT[id].replies).flat()])if(b.who!=='narrator')assert.ok(here.has(b.who),b.who+' speaks but is absent in '+id);
    for(const c of n.choices){assert.ok(id==='library_payoff'||SCRIPT[id].replies[c.id].length,'silence after '+id+'/'+c.id);for(const b of beatsReply(id,c.id))heard.add(b.key);}
  }
  assert.ok(heard.size>90);
});
test('Thomas knows whether the Captain has spoken to him',()=>{
  const run=war=>go(createState(),[...base.slice(0,-1),war,'listen','truth','who','independent','unsure','fair']);
  const told=beatsBefore(run('thomas')),not=beatsBefore(run('now'));assert.equal(told.length,1);assert.equal(not.length,1);assert.notEqual(told[0].key,not[0].key);
});

test('burning the receipt closes the honest ending, and the house notices',()=>{
  const before=[...base,...extra(['listen','independent','protect','burn'])],s=go(createState(),before);
  assert.ok(!choicesFor(s).some(c=>c.id==='disclose'));assert.ok(choicesFor(s).some(c=>c.id==='mixed'));
  assert.match(beatsBefore(s).at(-1).text,/burned/);assert.match(beatsBefore(choose(s,'leave')).at(-1).text,/grate/);
  const kept=go(createState(),[...base,...extra(['listen','independent','protect','keep'])]);assert.match(beatsBefore(kept).at(-1).text,/two names/);
});
test('the receipt can still be saved at the fire by someone who missed it earlier',()=>{
  const s=go(createState(),['polite','travel','listen','soup','rescue','neutral','ease','inspect','read','promise','return','ledger','next','why','ask_will','mercy','inventory','silence','now','no','dodge','who','abstain','unsure','fair','protect','name','keep','initials','want','go','say','disclose']);
  assert.equal(endingOf(s).title,'A Proper Reckoning');
});
test('every line has a recording or a placeholder voice to speak it',async()=>{
  const {CUES}=await import('../src/voices.js'),{STAND_INS}=await import('../src/standin.js'),{PEOPLE}=await import('../story/content.js');
  for(const who of Object.keys(PEOPLE))if(who!=='arthur')assert.ok(STAND_INS[who],who);
  const keys=new Set();for(const [id,n] of Object.entries(NODES)){keys.add(id);SCRIPT[id].before.forEach((_,i)=>keys.add(`${id}.b${i}`));for(const c of n.choices)for(const b of beatsReply(id,c.id))keys.add(b.key);}
  for(const k of Object.keys(CUES))assert.ok(keys.has(k),'recording with no line: '+k);
});
