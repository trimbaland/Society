import test from 'node:test';
import assert from 'node:assert/strict';
import {sounds,mouthAt,wordTimes,moodOf,cueOf} from '../src/lips.js';
const kinds=w=>sounds(w).map(s=>s.k),peak=(w,k)=>Math.max(...Array.from({length:41},(_,i)=>mouthAt(sounds(w),i/40)[k]));
test('lips meet for m, b and p, round for oo and w, and draw back for ee',()=>{
  for(const w of ['mamma','bob','paper'])assert.ok(peak(w,'press')>.8,w);for(const w of ['stone','reason'])assert.ok(peak(w,'press')<.2,w);
  assert.ok(peak('moon','round')>.7);assert.ok(peak('water','round')>.7);assert.ok(peak('see','wide')>.7);assert.ok(peak('father','jaw')>peak('miss','jaw'));
  assert.deepEqual(kinds('moon'),['m','oo','t']);assert.deepEqual(sounds('“—”'),[]);assert.equal(mouthAt([],.5).jaw,0);
});
test('a mouth shape is always within reach and a word is filled from end to end',()=>{
  for(const w of ['Ashbourne','through','eight','Vivienne’s','rhythm','quay']){const s=sounds(w);assert.ok(Math.abs(s.at(-1).to-1)<1e-9);for(let i=0;i<=20;i++)for(const v of Object.values(mouthAt(s,i/20)))assert.ok(v>=0&&v<=1,w);}
});
test('words wait for a pause in the recording',()=>{
  const rate=8000,a=new Float32Array(rate*4);const say=(from,to)=>{for(let i=from*rate;i<to*rate;i++)a[i]=.3*Math.sin(i*.4);};say(.5,1.5);say(2.5,3.5); // one second of voice, one of silence, one of voice
  const t=wordTimes(['alpha','bravo','china','delta'],a,rate,4);assert.equal(t.length,4);assert.ok(Math.abs(t[0]-.45)<.1,t.join());assert.ok(t[1]<1.5);assert.ok(t[2]>2.3,t.join());assert.ok(t[3]>2.8&&t[3]<3.5);assert.ok(t.every((x,i)=>!i||x>=t[i-1]));
  assert.equal(wordTimes(['hush'],new Float32Array(rate),rate,1),null);
});
test('the mood of a line comes from its words',()=>{
  assert.ok(moodOf('Where were you last night?').ask>.9);assert.equal(moodOf('Good evening.').ask,0);assert.ok(moodOf('You lied. The debt will ruin us.').hard>.5);assert.ok(moodOf('Welcome, dear friend.').warm>.5);assert.equal(moodOf('The train leaves at noon.').warm,0);
});
test('some words move the body',()=>{
  assert.equal(cueOf('No,'),'no');assert.equal(cueOf('I’ll'),'me');assert.equal(cueOf('you?'),'you');assert.equal(cueOf('Everyone'),'all');assert.equal(cueOf('murder'),'hard');assert.equal(cueOf('it!'),'hard');assert.equal(cueOf('not'),null);assert.equal(cueOf('table'),null);
});
