// A deterministic static floor-light approximation using the actual windows and blocking boxes.
// All dimensions are metres; no runtime shadow passes and no claim of a solved lightmap.
export const SUN=Object.freeze([1.125,1,0]);
// One source of truth for geometry, live warm fixtures and offline ray-traced direct light.
// The bake source may be just outside a shade/bulb, so rays do not self-occlude.
export const CHANDELIER=Object.freeze({x:-.35,z:-.32,radius:.51,bulbY:3.092,arms:6});
export function chandelierBulbs(){
  const c=CHANDELIER;
  return Array.from({length:c.arms},(_,i)=>{const a=i*2*Math.PI/c.arms;return {a,x:c.x+c.radius*Math.cos(a),y:c.bulbY,z:c.z-c.radius*Math.sin(a)};});
}

export const ROOM_LIGHTS=Object.freeze([
  {id:'desk',at:[-1.04,1.27,-.56],color:[1,.65,.30],power:.34,softening:.22,minDistance:.13,hex:'#ffbb78',live:.46,range:2.4},
  {id:'chandelier',at:[CHANDELIER.x,2.675,CHANDELIER.z],color:[1,.78,.46],power:.54,softening:.32,minDistance:.20,hex:'#ffcf91',live:.30,range:5.0},
  {id:'south-left',at:[-.05,2.30,2.79],color:[1,.70,.38],power:.21,softening:.15,minDistance:.09,hex:'#ffc283',live:.19,range:2.9},
  {id:'south-right',at:[2.15,2.30,2.79],color:[1,.70,.38],power:.21,softening:.15,minDistance:.09,hex:'#ffc283',live:.19,range:2.9},
].map(light=>Object.freeze({...light,at:Object.freeze(light.at),color:Object.freeze(light.color)})));
// Use each physical flame location for static light transport; keep just one
// equivalent live light on the dynamic actor, to avoid six extra GPU lights.
export function bakeFixtures(){
  return ROOM_LIGHTS.flatMap(l=>l.id!=='chandelier'?[l]:chandelierBulbs().map(b=>({
    ...l,at:[b.x+.048*Math.cos(b.a),b.y+.012,b.z-.048*Math.sin(b.a)],
    power:l.power/CHANDELIER.arms,softening:.21,minDistance:.045
  })));
}
export const STATIC_BLOCKERS=Object.freeze([
  [-1.185,.725,-.77,.485,.815,.13],[-1.115,.535,-.70,.415,.725,.06],
  ...[-1.04,.34].flatMap(x=>[-.66,.02].map(z=>[x-.077,.05,z-.077,x+.077,.59,z+.077])),
  ...[[-1.61,.91],[1.82,.56]].flatMap(([x,z])=>[
    [x-.38,.24,z-.365,x+.38,.595,z+.365],
    [x-.38,.50,z-.425,x+.38,1.235,z-.195],
    ...[-1,1].map(s=>[x+s*.345-.095,.50,z-.36,x+s*.345+.095,.815,z+.36])
  ]),
  [-3.255,.21,-1.225,-2.485,.67,.445],[-3.29,.47,-1.215,-3.05,1.17,.435]
]);
export function windowOpen(x,y,z,dir=SUN){
  const t=(3.28-x)/dir[0],wy=y+t*dir[1],wz=z+t*dir[2];
  if(t<=0||wy<1.065||wy>2.795||Math.abs(wy-1.90)<.033)return false;
  const local=wz-(wz<0?-1.52:1.52);
  if(Math.abs(local)>1.04)return false; // draped fabric / inner jamb
  return Math.min(...[-.61,0,.61].map(v=>Math.abs(local-v)))>(Math.abs(local)<.04?.034:.019);
}
export function rayHitsBox(x,y,z,dir,b,maxT=Infinity){
  let lo=0,hi=maxT;
  for(let i=0;i<3;i++){
    const p=i===0?x:i===1?y:z,d=dir[i];
    if(Math.abs(d)<1e-9){if(p<b[i]||p>b[i+3])return false;continue;}
    const a=(b[i]-p)/d,c=(b[i+3]-p)/d;
    lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(hi<lo)return false;
  }
  return hi>0;
}
const SAMPLES=[[1.125,1,0],[1.095,1,-.025],[1.155,1,.025],[1.095,1,.025],[1.155,1,-.025]];
export function sunVisibility(x,z,y=.012){
  let open=0;
  for(const d of SAMPLES){
    if(!windowOpen(x,y,z,d))continue;
    const maxT=(3.28-x)/d[0];
    if(!STATIC_BLOCKERS.some(b=>rayHitsBox(x,y,z,d,b,maxT)))open++;
  }
  return open/SAMPLES.length;
}
