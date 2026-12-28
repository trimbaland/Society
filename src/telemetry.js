// Bounded, local-only XR diagnostic recorder. WebXR rAF intervals are not CPU/GPU timings.
const SIDES=['left','right'];
const newHand=()=>({seen:false,valid:false,validFrames:0,absentFrames:0,losses:0,reacquired:0,releases:0,letterReleases:0});
export class SessionTelemetry{
  constructor(capacity=4096){this.capacity=capacity;this.intervals=new Float32Array(capacity);this.active=false;this.lastReport=null;}
  start(now){
    this.active=true;this.started=now;this.previous=null;this.frames=0;this.poseMissing=0;
    this.lateIntervals=0;this.missedIntervals=0;this.rate=72;this.maxInterval=0;this.count=0;this.cursor=0;
    this.hands=Object.fromEntries(SIDES.map(side=>[side,newHand()]));
  }
  // Same 1.35x tolerance as quest-quality.js: a healthy 72 Hz interval is itself ~13.89 ms.
  frame(now,hasPose,rate){
    if(!this.active||!Number.isFinite(now))return;
    if(Number.isFinite(rate)&&rate>=60&&rate<=144)this.rate=rate;
    this.frames++;if(!hasPose)this.poseMissing++;
    if(this.previous!==null&&now>this.previous){
      const dt=now-this.previous;
      this.intervals[this.cursor]=dt;this.cursor=(this.cursor+1)%this.capacity;this.count=Math.min(this.capacity,this.count+1);
      const period=1000/this.rate;
      if(dt>period*1.35)this.lateIntervals++;
      if(dt>period*2.35)this.missedIntervals++;
      this.maxInterval=Math.max(this.maxInterval,dt);
    }
    this.previous=now;
  }
  hand(side,valid){
    if(!this.active||!SIDES.includes(side))return;
    const h=this.hands[side];if(valid){h.validFrames++;if(h.seen&&!h.valid)h.reacquired++;h.seen=true;}
    else{h.absentFrames++;if(h.valid)h.losses++;}
    h.valid=Boolean(valid);
  }
  release(side,letter=false){
    if(!this.active||!SIDES.includes(side))return;
    this.hands[side].releases++;if(letter)this.hands[side].letterReleases++;
  }
  snapshot(now){
    if(!this.active)return this.lastReport;
    // Sample recent bounded window; totals/counts/max cover the session, not just the retained sample.
    const values=Array.from(this.intervals.subarray(0,this.count)).sort((a,b)=>a-b);
    const q=p=>values.length?Number(values[Math.min(values.length-1,Math.floor((values.length-1)*p))].toFixed(2)):null;
    return {sessionMs:Math.max(0,Math.round(now-this.started)),frames:this.frames,poseMissing:this.poseMissing,
      recentIntervals:this.count,intervalMedian:q(.5),intervalP95:q(.95),intervalP99:q(.99),
      refreshRate:this.rate,lateIntervals:this.lateIntervals,missedIntervals:this.missedIntervals,
      maxInterval:Number(this.maxInterval.toFixed(2)),hands:Object.fromEntries(SIDES.map(side=>[side,{...this.hands[side]}]))};
  }
  stop(now){if(this.active){this.lastReport=this.snapshot(now);this.active=false;}return this.lastReport;}
}
export function formatTelemetry(r){
  if(!r)return 'No physical XR session recorded.';
  const line=side=>{const h=r.hands[side];return side+': '+h.validFrames+' tracked frames; '+h.losses+' losses / '+h.reacquired+' reacquisitions; '+h.releases+' released targets ('+h.letterReleases+' inspect)';};
  return ['XR session: '+(r.sessionMs/1000).toFixed(1)+' s, '+r.frames+' frames; '+r.poseMissing+' missing viewer poses',
    'Recent interval median / p95 / p99: '+[r.intervalMedian,r.intervalP95,r.intervalP99].map(x=>x==null?'—':x+' ms').join(' / ')+' ('+r.recentIntervals+' samples)',
    'Late intervals (over 1.35 periods at '+r.refreshRate+' Hz): '+r.lateIntervals+'; two or more periods late: '+r.missedIntervals+'; max '+r.maxInterval+' ms',
    line('left'),line('right'),'XR rAF deltas only — NOT compositor drops or app CPU/GPU timings.'].join('\n');
}
