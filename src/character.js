// The original scan of Thomas: below the collar, every man in the house wears it. Built into people by cast3d.js.
import {THOMAS} from '../assets/characters/thomas.js';
import {bytesFrom,unpackSlot} from './models.js';

export function decodeCharacter(data=THOMAS){
  const {p,n,u,idx}=unpackSlot(data.slot);
  const j=new Uint8Array(bytesFrom(data.joints)),w=new Uint8Array(bytesFrom(data.weights));
  if(j.length!==data.slot.n*4||w.length!==j.length||j.some(i=>i>=data.bones.length))throw Error('Invalid character skin arrays');
  for(let i=0;i<w.length;i+=4)if(w[i]+w[i+1]+w[i+2]+w[i+3]!==255)throw Error('Invalid character weight sum');
  return {p,n,u,idx,j:new Uint16Array(j),w:Float32Array.from(w,x=>x/255)};
}
