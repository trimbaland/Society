// Planar mapped architectural finish. Static irradiance tiles are linear, separate from albedo.
import {PERIOD} from '../assets/materials/period.js';
import {BAKE} from '../assets/materials/light-bake.js';
const T=globalThis.THREE;
export const FACE_NAMES=['floor','north','south','west','east','ceiling'];
export function surfacePoint(face,u,v){
  const x=(u-.5)*6.8,z=(u-.5)*6.6,y=v*3.49;
  switch(face){case 'floor':return [x,0.016,(v-.5)*6.6];case 'north':return [x,y,-3.225];case 'south':return [-x,y,3.225];case 'west':return [-3.325,y,z];case 'east':return [3.325,y,-z];case 'ceiling':return [x,3.489,(.5-v)*6.6];}
}
export const NORMALS={floor:[0,1,0],north:[0,0,1],south:[0,0,-1],west:[1,0,0],east:[-1,0,0],ceiling:[0,-1,0]};
function load(uri){return new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=uri;});}
export function prepareSurfaces(){
  const data={...PERIOD,...Object.fromEntries(Object.entries(BAKE.maps??{}).map(([k,v])=>['light_'+k,v]))};
  return Promise.all(Object.entries(data).map(async ([k,v])=>[k,await load(v)])).then(Object.fromEntries);
}
export function mapFrom(im,linear=false,repeat=false){
  if(!im)return null;const t=new T.Texture(im);t.encoding=linear?T.LinearEncoding:T.sRGBEncoding;t.anisotropy=4;t.needsUpdate=true;
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}
export function croppedMap(im,x,y,w,h){
  const t=mapFrom(im);if(!t)return null;t.repeat.set(w,h);t.offset.set(x,1-y-h);return t;
}
// Determine baked-UV from world point, so the floor and rug share the same light field.
export function bakeUV(face,x,y,z){
  switch(face){case 'floor':return [x/6.8+.5,z/6.6+.5];case 'north':return [x/6.8+.5,y/3.49];case 'south':return [-x/6.8+.5,y/3.49];case 'west':return [z/6.6+.5,y/3.49];case 'east':return [-z/6.6+.5,y/3.49];case 'ceiling':return [x/6.8+.5,-z/6.6+.5];}
}
export function surfaceGeometry(face,u0,v0,u1,v1,tileW,tileH,offset=0,whole=false){
  const p=[],n=[],uv=[],uv2=[],normal=NORMALS[face];
  for(const [u,v] of [[u0,v0],[u1,v0],[u1,v1],[u0,v1]]){
    const xyz=surfacePoint(face,u,v);p.push(...xyz.map((q,i)=>q+normal[i]*offset));n.push(...normal);
    const horizontal=face==='east'||face==='west'?6.6:6.8,vertical=face==='floor'||face==='ceiling'?6.6:3.49;
    uv.push(whole?(u-u0)/(u1-u0):u*horizontal/tileW,whole?(v-v0)/(v1-v0):v*vertical/tileH);
    uv2.push(u,v);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('uv2',new T.Float32BufferAttribute(uv2,2));
  // Face order accounts for clockwise floor/ceiling mapping.
  geo.setIndex(['floor','ceiling','west','east'].includes(face)?[0,2,1,0,3,2]:[0,1,2,0,2,3]);return geo;
}
export function surfaceMaterial(im,light,base='#ffffff',repeat=true){
  const map=mapFrom(im,false,repeat),lightMap=mapFrom(light,true,false);
  const m=lightMap?new T.MeshBasicMaterial({map,lightMap,color:base,lightMapIntensity:1.55}):new T.MeshLambertMaterial({map,color:base});
  m.color.convertSRGBToLinear();return m;
}
export function bakeStatus(images){return BAKE.signature&&FACE_NAMES.every(k=>images?.['light_'+k])?BAKE.signature:null;}
