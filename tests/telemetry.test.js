import test from 'node:test';
import assert from 'node:assert/strict';
import {SessionTelemetry,formatTelemetry} from '../src/telemetry.js';
test('XR diagnostic intervals have bounded retention and session-wide counts',()=>{
  const tr=new SessionTelemetry(3);tr.start(100);
  for(const now of [100,113,127,160,176])tr.frame(now,true);
  const r=tr.stop(200);
  assert.equal(r.frames,5);assert.equal(r.recentIntervals,3);assert.equal(r.lateIntervals,1);assert.equal(r.missedIntervals,1);
  assert.equal(r.maxInterval,33);assert.equal(r.intervalMedian,16);assert.equal(r.sessionMs,100);
  assert.equal(tr.snapshot(300),r);assert.match(formatTelemetry(r),/NOT compositor/);
});
test('diagnostics distinguish initial absence from tracking loss and separate hands',()=>{
  const tr=new SessionTelemetry();tr.start(0);tr.frame(0,false);
  tr.hand('left',false);tr.hand('left',true);tr.hand('left',true);tr.release('left',true);tr.hand('left',false);tr.hand('left',true);
  tr.hand('right',true);tr.release('right');tr.hand('right',false);tr.hand('right',false);
  const r=tr.stop(100);
  assert.equal(r.poseMissing,1);assert.equal(r.hands.left.losses,1);assert.equal(r.hands.left.reacquired,1);assert.equal(r.hands.left.releases,1);assert.equal(r.hands.left.letterReleases,1);
  assert.equal(r.hands.right.losses,1);assert.equal(r.hands.right.reacquired,0);assert.equal(r.hands.right.letterReleases,0);
  tr.start(200);assert.equal(tr.snapshot(200).hands.left.releases,0);
});
test('healthy frames with timer jitter are not reported as late, at any supported rate',()=>{
  for(const rate of [72,90,120]){
    const tr=new SessionTelemetry(),period=1000/rate;tr.start(0);
    for(let i=0;i<500;i++)tr.frame(i*period+(i%2?.6:-.6),true,rate);
    assert.equal(tr.snapshot(9000).lateIntervals,0);
    tr.frame(499*period+2*period,true,rate);assert.equal(tr.snapshot(9000).lateIntervals,1);
  }
});
