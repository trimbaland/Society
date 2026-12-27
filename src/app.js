import {beatsBefore,beatsReply,createState,nodeOf,choicesFor,choose,complete,endingOf,factList,promiseList,leadOf} from './core.js';
import {CHAPTERS,PEOPLE,LETTER_QUOTE} from '../story/content.js';
import {loadState,saveState,clearState} from './save.js';
import {createPerformance} from './performance.js';
const $=id=>document.getElementById(id);
const root=$('root'), journal=$('journal'),settings=$('settings'),confirm=$('confirm-reset');
const portable=document.documentElement.dataset.review==='portable';
let state=null,mode=null,tab='evidence',saveFailed=false;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function add(parent,...children){parent.append(...children);return parent;}
function button(text,cls,fn){const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;}
function notify(text=''){$('toast').textContent=text;}
function focusHeading(){const heading=root.querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}window.scrollTo({top:0,behavior:'instant'});}
function start(which){
  notify();saveFailed=false;const read=loadState(which);state=read.state;mode=which;render();focusHeading();if(read.recovered)notify('Recovered the last valid save, or started a new save.');
}
const performer=createPerformance({choices:()=>state?choicesFor(state):[],choose:id=>action(id),notify:t=>notify(t)});
function home(){
  performer.leave();notify();saveFailed=false;state=null;mode=null;root.replaceChildren();$('journal-button').hidden=true;$('reset-save').hidden=true;
  const hero=el('section','hero'),copy=el('div','hero-copy'),visual=el('figure','hero-visual');
  const story=loadState('story').state,slice=loadState('slice').state;
  add(copy,el('p','eyebrow','Summer 1924'),el('h1',null,'Ashbourne Manor'),el('p','tagline','An invitation is rarely a kindness.'),el('p',null,'A weekend in an English country house. A dying patriarch, an unsettled inheritance, and a guest who has yet to decide where his loyalties lie.'));
  const actions=el('div','start-actions');
  add(actions,button(story.revision?'Continue the weekend':'Begin the weekend','primary',()=>start('story')),button(slice.revision?'Continue the library excerpt':'Play the library excerpt','secondary',()=>start('slice')));
  const xr=el('a','secondary','Explore the 3D library');xr.href='./library.html';actions.append(xr);copy.append(actions);
  const a=el('p','small',portable?'Portable offline review. Keep both HTML files together for the 3D view. File-origin saves vary by browser.':'Short narrative prototype with five abbreviated chapters. The 3D room is an early material-and-form study, not final artwork.');copy.append(a);
  add(visual,el('figcaption',null,'A letter, an invitation and a choice.'));
  add(hero,copy,visual);root.append(hero);
}
function action(id){
  notify();const before=state;
  try{
    state=choose(state,id);const ok=saveState(state);saveFailed=!ok;const added=factList(state).filter(f=>!before.facts[f.id]);render();focusHeading();
    const messages=[];if(!ok)messages.push('Progress could not be saved on this device.');if(added.length)messages.push('Notebook updated: '+added.map(f=>f.title).join(', '));notify(messages.join(' '));
  }catch(e){notify(e.message);}
}
function render(){
  const n=nodeOf(state),ch=CHAPTERS[n.chapter-1],finished=complete(state);
  $('journal-button').hidden=false;$('reset-save').hidden=false;root.replaceChildren();
  const grid=el('div','story-grid'),rail=el('aside','rail'),scene=el('article','scene');
  add(rail,el('p','eyebrow',mode==='slice'?'Library excerpt':'The weekend'),el('p','chapter-title',ch.title));
  if(mode==='story'){
    const progress=el('ol','progress-list');for(const chapter of CHAPTERS){const li=el('li',chapter.id===n.chapter?'current':chapter.id<n.chapter?'past':'');if(chapter.id===n.chapter)li.setAttribute('aria-current','step');add(li,el('span',null,'Chapter '+chapter.id),document.createTextNode(chapter.title));progress.append(li);}rail.append(progress);
  }
  add(rail,el('p','save-status',saveFailed?'Progress is not saved.':state.revision?'Progress saved locally after each choice.':'Progress will save after each choice.'));
  const top=el('div','scene-top');add(top,el('span','location',n.room),el('span','chapter-chip',ch.time));scene.append(top);
  add(scene,el('h1',null,n.title),el('p','description',n.description));
  const last=state.trace.at(-1),talk=(list,c)=>{if(!list.length)return;const d=el('div',c);for(const b of list){const p=el('p','small');if(b.who!=='narrator')p.append(el('strong',null,PEOPLE[b.who].name+': '));p.append(document.createTextNode(b.text));d.append(p);}scene.append(d);};
  talk([...(last?beatsReply(last.node,last.choice):[]),...beatsBefore(state)],'beats');
  const person=PEOPLE[n.speaker],sr=el('div','speaker-row'),initial=el('div','initial',person.name.split(' ').map(x=>x[0]).slice(0,2).join(''));
  initial.setAttribute('aria-hidden','true');const ident=el('div');add(ident,el('div','speaker',person.name),el('div','speaker-role',person.role));add(sr,initial,ident);scene.append(sr);
  if(state.node==='letter_read'){
    const paper=el('blockquote','evidence-paper');add(paper,el('p','eyebrow','Private & confidential'),el('p','paper-quote',LETTER_QUOTE),el('p','small','This copy has no visible signature. It is an allegation, not proof.'));scene.append(paper);
  }else scene.append(el('p','line',n.line));
  if(finished){
    if(endingOf(state))scene.append(el('p','ending-title',endingOf(state).subtitle));
    else scene.append(el('p','ending-title','Library excerpt complete'));
    const controls=el('div','end-actions');add(controls,button('Review your notebook','primary',openJournal),button('Return to title','secondary',home));
    if(mode==='slice'){const link=el('a','secondary','Try the same excerpt in the 3D library');link.href='./library.html';controls.append(link);}
    scene.append(controls);
  }else{
    scene.append(el('p','prompt','What do you do?'));const opts=el('div','choices');
    for(const c of choicesFor(state)){const b=button(c.text,'choice',()=>action(c.id));b.dataset.choice=c.id;opts.append(b);}scene.append(performer.controls({node:state.node,speaker:n.speaker,text:n.line}),opts);
  }
  const lead=el('div','lead-panel');add(lead,el('strong',null,'Next lead'),document.createTextNode(leadOf(state)));scene.append(lead);
  add(grid,rail,scene);root.append(grid);
}
function openJournal(){if(!state)return;tab='evidence';drawJournal();journal.showModal();}
function drawJournal(){
  const out=$('journal-content');out.replaceChildren();for(const b of journal.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
  const entry=(h,body,meta)=>{const e=el('div','journal-entry');add(e,el('h3',null,h),el('p',null,body));if(meta)e.append(el('p','entry-meta',meta));out.append(e);};
  if(tab==='evidence'){
    const facts=factList(state);if(!facts.length)out.append(el('p','muted','Nothing has been recorded yet.'));
    for(const f of facts)entry(f.title,f.body,f.kind+' • Source: '+f.source);
  }else if(tab==='people'){
    // Do not reveal private motives or hidden suspicion.
    const speakers=new Set(state.trace.map(x=>importedNodeSpeaker(x.node)));speakers.add(nodeOf(state).speaker);
    for(const id of speakers){if(id&&id!=='narrator'&&PEOPLE[id]){const v=state.trust[id]??0;entry(PEOPLE[id].name,PEOPLE[id].role,v>0?'Your exchanges have been cordial.':v<0?'Your exchanges have been uneasy.':'You have little sense of their disposition.');}}
    if(!out.children.length)out.append(el('p','muted','No introductions so far.'));
  }else if(tab==='promises'){
    const entries=promiseList(state);if(!entries.length)out.append(el('p','muted','You have made no commitments.'));
    for(const p of entries)entry(p.title,p.body,'Status: '+p.status);
  }else entry('What next?',leadOf(state));
}
import {NODES} from '../story/content.js';
const importedNodeSpeaker=id=>NODES[id]?.speaker;
$('journal-button').addEventListener('click',openJournal);
for(const b of document.querySelectorAll('[data-close]'))b.addEventListener('click',()=>$(b.dataset.close).close());
for(const b of journal.querySelectorAll('[data-tab]'))b.addEventListener('click',()=>{tab=b.dataset.tab;drawJournal();});
$('settings-button').addEventListener('click',()=>settings.showModal());
$('return-home').addEventListener('click',()=>{settings.close();home();focusHeading();});
$('reset-save').addEventListener('click',()=>{settings.close();confirm.showModal();});
$('reset-confirm').addEventListener('click',()=>{let cleared=true;if(mode){cleared=clearState(mode);state=createState(mode);saveFailed=!cleared;render();}confirm.close();focusHeading();notify(cleared?'Progress reset.':'Session reset; saved progress could not be cleared.');});
try{$('large-text').checked=localStorage.getItem('society:large')==='1';}catch{}
document.body.classList.toggle('large',$('large-text').checked);
$('large-text').addEventListener('change',()=>{document.body.classList.toggle('large',$('large-text').checked);try{localStorage.setItem('society:large',$('large-text').checked?'1':'0')}catch{}});
home();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
