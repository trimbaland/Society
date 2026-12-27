import {CONTENT_VERSION, PEOPLE, FACTS, PROMISES, NODES, ENDINGS, SLICE_STOP, SCRIPT} from '../story/content.js';
export const SCHEMA_VERSION=1;
export class StoryError extends Error {constructor(message){super(message);this.name='StoryError';}}
const clone=x=>JSON.parse(JSON.stringify(x));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const own=(o,k)=>Object.hasOwn(o,k);
export function createState(mode='story'){
  if(!['story','slice'].includes(mode))throw new StoryError('Unknown mode');
  const npc=Object.keys(PEOPLE).filter(x=>!['narrator','arthur'].includes(x));
  return {schemaVersion:SCHEMA_VERSION,contentVersion:CONTENT_VERSION,mode,node:mode==='slice'?'letter_entry':'arrival',revision:0,trust:Object.fromEntries(npc.map(x=>[x,0])),suspicion:Object.fromEntries(npc.map(x=>[x,0])),facts:{},flags:{},promises:{},custody:{letter:'tray'},trace:[]};
}
export function nodeOf(state){const n=NODES[state.node];if(!n)throw new StoryError('Unknown node');return n;}
export function complete(state){return Boolean(nodeOf(state).ending)||(state.mode==='slice'&&state.node===SLICE_STOP);}
export function check(state,cond){
  switch(cond.op){
    case 'fact':return own(state.facts,cond.id);
    case 'flag':return state.flags[cond.id]===true;
    case 'trustAtLeast':return (state.trust[cond.npc]??-Infinity)>=cond.min;
    case 'promiseIs':return state.promises[cond.id]===cond.status;
    case 'not':return !check(state,cond.condition);
    case 'all':return cond.conditions.every(v=>check(state,v));
    case 'any':return cond.conditions.some(v=>check(state,v));
    default:throw new StoryError('Unknown guard: '+cond.op);
  }
}
export function choicesFor(state){return complete(state)?[]:nodeOf(state).choices.filter(c=>c.requires.every(g=>check(state,g)));}
// Lines performed around a scene. Keys are stable names for recorded audio.
export const beatsBefore=state=>(SCRIPT[state.node]?.before??[]).map((b,i)=>({...b,key:`${state.node}.b${i}`})).filter(b=>!b.when||check(state,b.when));
export const beatsReply=(node,choice)=>(SCRIPT[node]?.replies?.[choice]??[]).map((b,i)=>({...b,key:`${node}.${choice}.${i}`}));
function effect(state,e){
  switch(e.op){
    case 'fact': if(!own(FACTS,e.id))throw new StoryError('Unknown fact');if(!own(state.facts,e.id))state.facts[e.id]={source:e.source,node:state.node,revision:state.revision+1};break;
    case 'flag':state.flags[e.id]=true;break;
    case 'trust':if(!own(state.trust,e.npc))throw new StoryError('Unknown NPC');state.trust[e.npc]=clamp(state.trust[e.npc]+e.value,-2,2);break;
    case 'suspicion':if(!own(state.suspicion,e.npc))throw new StoryError('Unknown NPC');state.suspicion[e.npc]=clamp(state.suspicion[e.npc]+e.value,0,3);break;
    case 'promise':if(!own(PROMISES,e.id))throw new StoryError('Unknown promise');state.promises[e.id]=e.status;break;
    case 'custody':state.custody[e.id]=e.owner;break;
    default:throw new StoryError('Unknown effect: '+e.op);
  }
}
export function dispatch(state,action){
  if(!action||action.type!=='choice')throw new StoryError('Unknown action');
  if(action.expectedRevision!==state.revision||action.node!==state.node)throw new StoryError('Stale action; no state changed');
  if(complete(state))throw new StoryError('Story completed');
  const chosen=choicesFor(state).find(c=>c.id===action.id);
  if(!chosen)throw new StoryError('Unavailable choice');
  const next=clone(state);
  chosen.effects.forEach(e=>effect(next,e));
  next.trace.push({node:state.node,choice:chosen.id,revision:state.revision+1});
  next.node=chosen.next;next.revision++;
  nodeOf(next);return next;
}
export function choose(state,id){return dispatch(state,{type:'choice',id,node:state.node,expectedRevision:state.revision});}
export function endingOf(state){const e=nodeOf(state).ending;return e?ENDINGS[e]:null;}
export function factList(state){return Object.entries(state.facts).map(([id,f])=>({id,...FACTS[id],...f}));}
export function promiseList(state){return Object.entries(state.promises).map(([id,status])=>({id,...PROMISES[id],status}));}
export function leadOf(state){
  if(complete(state))return state.mode==='slice'?'The library encounter is complete.':'The weekend is over.';
  const chapter=nodeOf(state).chapter;
  if(chapter===1)return 'Learn why you were invited.';
  if(chapter===2)return own(state.facts,'E02_LETTER')?'Find a record that can corroborate the letter.':'Listen and look for the disputed correspondence.';
  if(chapter===3)return 'Understand the testament and the account.';
  if(chapter===4)return 'Choose whose confidence you are willing to keep.';
  return 'Make a decision based on what you actually know.';
}
// The save is a replayable event log. Never trust raw mutable flags from storage.
export function encodeSave(state){return JSON.stringify({schemaVersion:SCHEMA_VERSION,contentVersion:CONTENT_VERSION,mode:state.mode,trace:state.trace});}
export function decodeSave(raw,expectedMode){
  const save=typeof raw==='string'?JSON.parse(raw):raw;
  if(!save||save.schemaVersion!==SCHEMA_VERSION||save.contentVersion!==CONTENT_VERSION||!Array.isArray(save.trace)||save.trace.length>100)throw new StoryError('Unsupported or damaged save');
  if(expectedMode&&save.mode!==expectedMode)throw new StoryError('Wrong save mode');
  let state=createState(save.mode);
  for(const entry of save.trace){
    if(entry.node!==state.node||entry.revision!==state.revision+1)throw new StoryError('Invalid event trace');
    state=choose(state,entry.choice);
  }
  return state;
}
export function validateContent(){
  const errors=[];const validOps=new Set(['fact','flag','trust','suspicion','promise','custody']);
  function guard(g,label){
    if(['all','any'].includes(g.op)){if(!Array.isArray(g.conditions)||!g.conditions.length)errors.push(label+' empty condition');else g.conditions.forEach(x=>guard(x,label));}
    else if(g.op==='not')guard(g.condition,label);
    else if(g.op==='fact'&&!own(FACTS,g.id))errors.push(label+' unknown fact guard');
    else if(g.op==='trustAtLeast'&&(!own(PEOPLE,g.npc)||!Number.isInteger(g.min)))errors.push(label+' invalid trust guard');
    else if(g.op==='promiseIs'&&(!own(PROMISES,g.id)||!['kept','broken','offered'].includes(g.status)))errors.push(label+' invalid promise guard');
    else if(!['fact','flag','trustAtLeast','promiseIs'].includes(g.op))errors.push(label+' unknown guard');
  }
  for(const [id,x] of Object.entries(SCRIPT)){
    if(!own(NODES,id)){errors.push('script for unknown node '+id);continue;}
    for(const b of [...x.before,...Object.values(x.replies).flat()]){if(!own(PEOPLE,b.who)||b.who==='arthur'||!b.text)errors.push(id+' bad beat');if(b.when)guard(b.when,id+' beat');}
    for(const k of Object.keys(x.replies))if(!NODES[id].choices.some(c=>c.id===k))errors.push(id+' reply to unknown choice '+k);
    for(const c of NODES[id].choices)if(!own(x.replies,c.id))errors.push(id+'/'+c.id+' has no reply');
  }
  for(const id of Object.keys(NODES))if(!own(SCRIPT,id))errors.push(id+' has no script');
  for(const [id,n] of Object.entries(NODES)){
    if(!own(PEOPLE,n.speaker)||!Number.isInteger(n.chapter)||n.chapter<1||n.chapter>5)errors.push(id+' invalid speaker/chapter');
    if(n.ending&&!own(ENDINGS,n.ending))errors.push(id+' invalid ending');
    if(!n.ending&&!n.choices.length)errors.push(id+' empty nonending node');
    if(n.ending&&n.choices.length)errors.push(id+' ending has choices');
    const ids=new Set();
    for(const c of n.choices){
      const label=id+'/'+c.id;
      if(ids.has(c.id)||!own(NODES,c.next)||!c.text)errors.push(label+' bad choice');ids.add(c.id);
      if(own(NODES,c.next)&&NODES[c.next].chapter<n.chapter)errors.push(label+' chapter regression');
      c.requires.forEach(x=>guard(x,label));
      for(const e of c.effects){
        if(!validOps.has(e.op))errors.push(label+' unknown effect');
        if(e.op==='fact'&&(!own(FACTS,e.id)||!e.source))errors.push(label+' invalid fact');
        if(['trust','suspicion'].includes(e.op)&&(!own(PEOPLE,e.npc)||!Number.isInteger(e.value)))errors.push(label+' invalid relationship effect');
        if(e.op==='promise'&&(!own(PROMISES,e.id)||!['kept','offered','broken'].includes(e.status)))errors.push(label+' invalid promise');
      }
    }
  }
  return errors;
}
