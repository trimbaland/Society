// Compact, fixed near-LOD CC0 meshes from the Places asset pipeline.
import {ARMCHAIR} from '../assets/cc0/armchair.js';
import {CANAPE} from '../assets/cc0/canape.js';
import {CUP} from '../assets/cc0/cup.js';
import {SAUCER} from '../assets/cc0/saucer.js';
import {TEAPOT} from '../assets/cc0/teapot.js';
import {TILTTOP} from '../assets/cc0/tilttop.js';
import {BUST} from '../assets/cc0/bust.js';
import {CANDELABRA} from '../assets/cc0/candelabra.js';
export const MODEL_DATA=Object.freeze({armchair:ARMCHAIR,canape:CANAPE,cup:CUP,saucer:SAUCER,teapot:TEAPOT,tilttop:TILTTOP,bust:BUST,candelabra:CANDELABRA});
export function bytesFrom(s){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;}
export function unpackSlot(s){
  const P=new Uint16Array(bytesFrom(s.pos)),N=new Int8Array(bytesFrom(s.nrm)),U=new Uint16Array(bytesFrom(s.uv)),p=new Float32Array(s.n*3),n=new Float32Array(s.n*3),u=new Float32Array(s.n*2);
  if(P.length!==p.length||N.length!==n.length||U.length!==u.length)throw Error('Bad packed model attributes');
  for(let i=0;i<p.length;i++){const a=i%3;p[i]=s.qp[a*2]+P[i]/65535*s.qp[a*2+1];}
  for(let i=0;i<n.length;i+=3){const len=Math.hypot(N[i],N[i+1],N[i+2])||1;for(let j=0;j<3;j++)n[i+j]=N[i+j]/len;}
  for(let i=0;i<u.length;i++){const a=i%2;u[i]=s.qu[a*2]+U[i]/65535*s.qu[a*2+1];}
  const idx=s.i32?new Uint32Array(bytesFrom(s.idx)):new Uint16Array(bytesFrom(s.idx));
  if(idx.length!==s.tris*3||idx.some(i=>i>=s.n))throw Error('Bad packed model indices');
  return {p,n,u,idx};
}
function loadImage(uri){return new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=uri;});}
export function prepareModels(){
  const T=globalThis.THREE;
  return Promise.all(Object.entries(MODEL_DATA).map(async ([id,d])=>{
    try{
      const materials=await Promise.all(d.mats.map(async m=>{
        if(m.ref)return null;
        const tex=async (uri,srgb)=>{if(!uri)return null;const image=await loadImage(uri);if(!image)throw Error('Texture decode failed');const t=new T.Texture(image);t.encoding=srgb?T.sRGBEncoding:T.LinearEncoding;t.anisotropy=4;t.needsUpdate=true;return t;};
        const [map,normalMap,roughnessMap]=await Promise.all([tex(m.map,true),tex(m.nrm,false),tex(m.orm,false)]);
        return new T.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:roughnessMap?1:m.rough,metalness:Math.min(.7,m.metalMap ? .65 : m.metal),metalnessMap:m.metalMap?roughnessMap:null,envMapIntensity:.65});
      }));
      const slots=d.lods[0]?.slots.map(s=>{
        const {p,n,u,idx}=unpackSlot(s),g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingBox();g.computeBoundingSphere();return {g,s};
      })??[];
      return [id,{id,materials,slots,dim:d.dim}];
    }catch(e){console.warn('Society: procedural fallback for '+id,e);return [id,null];}
  })).then(entries=>{
    const result=Object.fromEntries(entries);
    for(const [id,d] of Object.entries(MODEL_DATA))if(result[id]){
      for(let i=0;i<d.mats.length;i++)if(d.mats[i].ref){const target=result[d.mats[i].ref];if(!target){result[id]=null;break;}result[id].materials[i]=target.materials[0];}
    }
    return result;
  });
}
export function placeModel(models,id,scene,x,y,z,yaw,sx,sy,sz){
  const T=globalThis.THREE,d=models?.[id];if(!d?.slots.length||d.materials.some(m=>!m))return false;
  const group=new T.Group();group.name='CC0 '+id;group.position.set(x,y,z);group.rotation.y=yaw;group.scale.set(sx,sy,sz);
  for(const {s,g} of d.slots){const index=MODEL_DATA[id].mats.findIndex(m=>s.slot===m.name||s.m==='pm_'+(m.ref||id)+'_'+m.name);const m=d.materials[index<0?0:index];if(!m)return false;group.add(new T.Mesh(g,m));}
  scene.add(group);return true;
}
