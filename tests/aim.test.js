import test from 'node:test';import assert from 'node:assert/strict';
import {Aim} from '../src/aim.js';
const rows=[{id:'a',x:0,y:100,w:1024,h:90},{id:'b',x:0,y:204,w:1024,h:90},{id:'c',x:0,y:308,w:1024,h:90}],tools=[{id:'leave',x:800,y:420,w:200,h:84,quiet:true}];
// The same tremble each run: about a degree and a half, as a hand held out does.
const noise=s=>()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff-.5;};
function pinch(aim,id,{seed=1,shake=70,dip=60,hold=130,list=[...rows,...tools],from=0}={}){
  const r=noise(seed),t=list.find(t=>t.id===id),c={x:t.x+t.w/2,y:t.y+t.h/2};let now=from,got=[];const go=(ms,p,down)=>{for(const end=now+ms;now<end;now+=14){const v=aim.update({now,point:p&&{x:p.x+r()*shake,y:p.y+r()*shake},pressed:down,targets:list});if(v)got.push(v);}};
  go(700,c,false);go(70,{x:c.x,y:c.y+dip},false);go(hold,{x:c.x,y:c.y+dip},true);go(120,{x:c.x,y:c.y+dip/2},false);return got;
}
test('a trembling hand that dips as it pinches still gets the button it meant',()=>{let right=0;for(let s=1;s<=200;s++){const id='abc'[s%3],got=pinch(new Aim(),id,{seed:s*7919});if(got.length===1&&got[0]===id)right++;else assert.ok(got.length<2,'one pinch, one choice');}assert.ok(right>=196,right+' of 200');});
test('a very quick pinch counts',()=>assert.deepEqual(pinch(new Aim(),'b',{hold:14}),['b']));
test('between two buttons the light does not flicker',()=>{const a=new Aim(),r=noise(5);let swaps=0,was=null;for(let i=0;i<300;i++){a.update({now:i*14,point:{x:500,y:197+r()*30},pressed:false,targets:rows});if(was&&a.hover!==was)swaps++;was=a.hover;}assert.ok(swaps<=1,swaps);});
test('losing the hand for a moment does not lose the pinch, losing it for longer does',()=>{for(const [gap,want] of [[200,['a']],[600,[]]]){const a=new Aim(),p={x:500,y:145},got=[];const go=(t0,t1,point,pressed)=>{for(let now=t0;now<t1;now+=14){const v=a.update({now,point,pressed,targets:rows});if(v)got.push(v);}};go(0,600,p,false);go(600,700,p,true);go(700,700+gap,null,false);go(700+gap,760+gap,p,true);go(760+gap,900+gap,p,false);assert.deepEqual(got,want);}});
test('sliding far away calls the choice off',()=>{const a=new Aim(),got=[];for(let now=0;now<1500;now+=14){const v=a.update({now,point:{x:500,y:now<800?145:900},pressed:now>700&&now<1300,targets:rows});if(v)got.push(v);}assert.deepEqual(got,[]);});
test('a button that has only just appeared is not pressed by a pinch meant for the last one',()=>{const a=new Aim(),got=[];for(let now=0;now<1000;now+=14){const v=a.update({now,point:{x:500,y:145},pressed:now>700&&now<800,targets:now<600?[]:rows});if(v)got.push(v);}assert.deepEqual(got,[]);});
test('fingers already together when the card appears choose nothing until they part',()=>{const a=new Aim();let got=null;for(let now=0;now<900;now+=14)got??=a.update({now,point:{x:500,y:145},pressed:now<700,targets:rows});assert.equal(got,null);});
test('small tools need closer aim than story choices',()=>{const a=new Aim(),at=p=>{a.reset();a.update({now:0,point:p,pressed:false,targets:[...rows,...tools]});return a.hover;};assert.equal(at({x:900,y:560}),null);assert.equal(at({x:500,y:40}),'a');});
