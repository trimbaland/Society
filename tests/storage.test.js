import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,choose} from '../src/core.js';
import {loadState,saveState,clearState} from '../src/save.js';
test('blocked storage does not prevent portable play or claim successful persistence',()=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('Storage denied')}});
  try{
    const start=loadState('slice');assert.equal(start.state.node,'letter_entry');assert.equal(start.recovered,true);
    const state=choose(start.state,'inspect');assert.equal(state.node,'letter_read');
    assert.equal(saveState(state),false);assert.equal(clearState('slice'),false);
  }finally{
    if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);
    else delete globalThis.localStorage;
  }
});
