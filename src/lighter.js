// Lighter figures for the headset, which draws everyone twice. Vertices that share a small cell are joined; everything
// else about the mesh is shared with the full figure, so the switch costs little memory. Hands are ten thousand triangles
// a person, seen from two metres off.
export function lighten(position,uv,skinIndex,index,cell){
  const n=position.length/3,home=new Map(),kept=new Map(),to=new Uint32Array(n),moved=new Float32Array(position);
  for(let i=0;i<n;i++){
    const at=[0,1,2].map(k=>Math.round(position[i*3+k]/cell)).join(),same=at+'|'+skinIndex[i*4]+(uv?'|'+Math.round(uv[i*2]*24)+','+Math.round(uv[i*2+1]*24):'');
    if(!home.has(at))home.set(at,i);if(!kept.has(same)){kept.set(same,i);const h=home.get(at);for(let k=0;k<3;k++)moved[i*3+k]=position[h*3+k];}to[i]=kept.get(same); // copies at a seam move together, so no gap opens
  }
  const out=[];for(let i=0;i<index.length;i+=3){const a=to[index[i]],b=to[index[i+1]],c=to[index[i+2]],same=(p,q)=>p===q||moved[p*3]===moved[q*3]&&moved[p*3+1]===moved[q*3+1]&&moved[p*3+2]===moved[q*3+2];if(!same(a,b)&&!same(b,c)&&!same(a,c))out.push(a,b,c);}
  return {position:moved,index:n>65535?new Uint32Array(out):new Uint16Array(out)};
}
const HANDS=/-hands$/,LASHES=/-lashes$/,CELL=.006; // clothes were tried too: they saved little and frayed at cuffs and necklines
// The hanging crystals of a chandelier are balls of some 480 triangles, a centimetre across. The single hairs on a head are
// a fifth of a millimetre wide, too fine for a headset's pixels: they would only flicker.
export function setLighter(root,on){
  const T=globalThis.THREE;root.traverse(o=>{
    if(!o.isMesh)return;const hands=o.isSkinnedMesh&&HANDS.test(o.name),drops=o.name==='crystal',fine=LASHES.test(o.name)?o.geometry.userData.fine:0;if(!hands&&!drops&&!fine)return;
    if(fine){o.geometry.setDrawRange(0,on?fine*3:Infinity);return;}
    o.userData.full??=o.geometry;
    if(on&&!o.userData.light){const f=o.userData.full,a=f.attributes,n=a.position.count,r=lighten(a.position.array,hands?a.uv?.array:null,hands?a.skinIndex.array:new Uint8Array(n*4),f.index?.array??Uint32Array.from({length:n},(_,i)=>i),drops?CELL*1.6:CELL),g=new T.BufferGeometry();for(const k in a)g.setAttribute(k,a[k]);g.setAttribute('position',new T.BufferAttribute(r.position,3));g.setIndex(new T.BufferAttribute(r.index,1));o.userData.light=g;}
    o.geometry=on?o.userData.light:o.userData.full;
  });
}
