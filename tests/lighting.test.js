import test from 'node:test';
import assert from 'node:assert/strict';
import {windowOpen,rayHitsBox,sunVisibility,SUN} from '../src/lighting.js';
test('window projection respects openings, bars and wall',()=>{
  assert.equal(windowOpen(1.8,0,-1.20),true);
  assert.equal(windowOpen(1.8,0,-1.52),false);
  assert.equal(windowOpen(0,0,-1.20),false);
  assert.equal(windowOpen(1.8,0,0),false);
});
test('floor light intersects static blocking volumes, not objects beyond the window',()=>{
  const box=[1,.4,-.3,2,1.4,.3];
  assert.equal(rayHitsBox(0,0,0,SUN,box),true);
  assert.equal(rayHitsBox(0,0,1,SUN,box),false);
  assert.equal(rayHitsBox(0,0,0,SUN,box,.5),false);
  assert.equal(sunVisibility(1.8,-1.20),1);
  assert.equal(sunVisibility(-2.8,0),0);
});
