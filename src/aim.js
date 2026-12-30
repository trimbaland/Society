// Choosing on the card by hand. A real hand trembles, dips as finger and thumb meet, and is lost for a moment now and
// then; none of that may cost the player their choice. Places are in card pixels. A press yields at most one target.
const off=(t,p)=>Math.hypot(Math.max(t.x-p.x,0,p.x-t.x-t.w),Math.max(t.y-p.y,0,p.y-t.y-t.h));
export class Aim{
  // reach: how far beside a button still counts; hold: how much nearer another must be to take over; look: how far back
  // to ask what was meant when the press began; slip: how far a hand may slide while pressing; lost: how long it may vanish.
  constructor({reach=80,hold=26,look=320,slip=240,lost=350,fresh=300}={}){Object.assign(this,{reach,hold,look,slip,lost,fresh,known:new Map()});this.reset();}
  reset(){this.at=null;this.hover=null;this.target=null;this.pressed=false;this.armed=false;this.past=[];this.seen=0;this.time=0;}
  smooth(p,dt){ // still hands are steadied, quick ones are followed
    if(!this.at||Math.hypot(p.x-this.at.x,p.y-this.at.y)>420){this.at={x:p.x,y:p.y};return;}
    const d=Math.hypot(p.x-this.at.x,p.y-this.at.y),k=1-Math.exp(-dt*(5+d*.22));this.at.x+=(p.x-this.at.x)*k;this.at.y+=(p.y-this.at.y)*k;
  }
  pick(targets){
    let best=null,least=Infinity;for(const t of targets){const d=off(t,this.at)-(t.id===this.hover?this.hold:0);if(off(t,this.at)<=(t.quiet?this.reach/3:this.reach)&&d<least){least=d;best=t.id;}}
    return best;
  }
  // point: where the hand points, or null when it is lost. Returns the id chosen, on release.
  update({now,point,pressed,targets}){
    for(const t of targets)if(!this.known.has(t.id))this.known.set(t.id,now);for(const id of this.known.keys())if(!targets.some(t=>t.id===id))this.known.delete(id);
    if(!point){if(now-this.seen>this.lost)this.reset();return null;}
    this.smooth(point,Math.min(.1,Math.max(.001,(now-this.time)/1000)));this.time=this.seen=now;
    this.hover=this.pick(targets);
    if(!this.pressed){
      if(!pressed)this.armed=true;
      else if(this.armed){ // the button pointed at longest just before the fingers met, not where they ended up
        const sum=new Map();let last=now;for(const q of [...this.past].reverse()){if(now-q.t>this.look)break;if(q.id)sum.set(q.id,(sum.get(q.id)??0)+Math.max(1,last-q.t));last=q.t;}
        let id=this.hover,most=0;for(const [k,v] of sum)if(v>most&&this.known.has(k)){most=v;id=k;}
        this.pressed=true;this.armed=false;this.start={...this.at};this.target=id&&now-(this.known.get(id)??now)>=this.fresh?id:null; // a button that has only just appeared was not meant
      }else return null;
      this.past.push({t:now,id:this.hover});while(this.past.length>1&&now-this.past[0].t>this.look*1.5)this.past.shift();return null;
    }
    const t=targets.find(t=>t.id===this.target);if(!t||off(t,this.at)>this.slip)this.target=null; // sliding right away calls it off
    if(pressed)return null;
    const done=this.target;this.pressed=false;this.armed=true;this.target=null;this.past=[];return done;
  }
}
