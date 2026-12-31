// The estate's materials, paintings, cut-outs and furniture, loaded once and shared by every room.
// Sources: the owner's Places project and Poly Haven (CC0); see docs/MATERIAL_CREDITS.md and MODEL_CREDITS.md.
import {FURNITURE} from '../assets/estate/furniture.js';
import {ART as BASE} from '../assets/estate/art.js';
import {COMMISSION} from '../assets/estate/commission.js';
import {HALL} from '../assets/estate/hall.js';
const ART={...BASE,...COMMISSION,...HALL};
import {MODEL_DATA,bytesFrom,unpackSlot} from './models.js';
const T=globalThis.THREE;
export const TILES=Object.keys(ART).filter(n=>!n.startsWith('m_'));
const load=src=>new Promise(r=>{const i=new Image();if(!src.startsWith('data:'))i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=()=>{console.warn('Society: missing '+src.slice(0,80));r(null);};i.src=src;});
const at=n=>ART[n];
function grandSlot(s){const f=(k,n)=>new Float32Array(bytesFrom(s[k]).slice(0,s.n*n*4)),g=new T.BufferGeometry(),raw=bytesFrom(s.nrm),N=new Float32Array(s.n*3);if(raw.byteLength===s.n*12)N.set(new Float32Array(raw));else{const b=new Int8Array(raw),q=b.length/s.n;for(let i=0;i<s.n;i++)for(let k=0;k<3;k++)N[i*3+k]=b[i*q+k]/127;}
  g.setAttribute('position',new T.BufferAttribute(f('pos',3),3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(f('uv',2),2));g.setIndex(new T.BufferAttribute(s.i32?new Uint32Array(bytesFrom(s.idx)):new Uint16Array(bytesFrom(s.idx)),1));return g;}
function photoSlot(s){const {p,n,u,idx}=unpackSlot(s),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setIndex(new T.BufferAttribute(idx,1));return g;}
export async function prepareEstate(){
  const img={},models={},maps={},jobs=TILES.map(async n=>{img[n]=await load(at(n));});
  const add=(id,data,uri)=>{models[id]={dim:data.dim,flames:data.flames,grand:data.grand,slots:data.slots.map(s=>{let i=data.mats.findIndex(m=>s.slot===m.name||s.m==='pm_'+(m.ref||id)+'_'+m.name);i=i<0?0:i;const m=data.mats[i];return {g:data.grand?grandSlot(s):photoSlot(s),mat:data.grand?m.name:(m.ref?m.ref+':opaque':id+':'+m.name),cut:m.name==='cut',glass:/glass/i.test(m.name)};})};for(const m of data.mats){const src=uri(m);if(src)jobs.push(load(src).then(i=>{maps[id+':'+m.name]=i;}));}};
  for(const [id,d] of Object.entries(FURNITURE))add(id,d,m=>m.map?at(m.map):null);
  for(const [id,d] of Object.entries(MODEL_DATA))add(id,{...d,slots:d.lods[0]?.slots??[]},m=>m.map??null);
  await Promise.all(jobs);return {img,models,maps};
}
