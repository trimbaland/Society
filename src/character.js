import {THOMAS} from '../assets/characters/thomas.js';
import {bytesFrom,unpackSlot} from './models.js';

export function decodeCharacter(data=THOMAS){
  const {p,n,u,idx}=unpackSlot(data.slot);
  const j=new Uint8Array(bytesFrom(data.joints)),w=new Uint8Array(bytesFrom(data.weights));
  if(j.length!==data.slot.n*4||w.length!==j.length||j.some(i=>i>=data.bones.length))throw Error('Invalid character skin arrays');
  for(let i=0;i<w.length;i+=4)if(w[i]+w[i+1]+w[i+2]+w[i+3]!==255)throw Error('Invalid character weight sum');
  return {p,n,u,idx,j:new Uint16Array(j),w:Float32Array.from(w,x=>x/255)};
}
function texture(uri,srgb){
  const T=globalThis.THREE;
  return new Promise((resolve,reject)=>{
    const im=new Image();im.onload=()=>{const t=new T.Texture(im);t.flipY=false;t.encoding=srgb?T.sRGBEncoding:T.LinearEncoding;t.anisotropy=4;t.needsUpdate=true;resolve(t);};im.onerror=()=>reject(Error('Thomas texture decode failed'));im.src=uri;
  });
}
export function prepareThomas(){
  return Promise.all([texture(THOMAS.map,true),texture(THOMAS.normal,false),texture(THOMAS.orm,false)])
    .then(([map,normalMap,orm])=>({data:THOMAS,mesh:decodeCharacter(),map,normalMap,orm}))
    .catch(e=>{console.warn('Society: Thomas fallback',e);return null;});
}
export function buildThomasRig(prepared,actor){
  if(!prepared)return null;
  const T=globalThis.THREE,{data,mesh:d,map,normalMap,orm}=prepared;
  const geometry=new T.BufferGeometry();
  for(const [name,value,size] of [['position',d.p,3],['normal',d.n,3],['uv',d.u,2],['skinIndex',d.j,4],['skinWeight',d.w,4]])geometry.setAttribute(name,new T.BufferAttribute(value,size));
  geometry.setIndex(new T.BufferAttribute(d.idx,1));geometry.computeBoundingBox();geometry.computeBoundingSphere();
  // glTF PBR textures are linear except base colour. Keep skin and wool dielectric.
  const material=new T.MeshStandardMaterial({map,normalMap,roughnessMap:orm,roughness:1,metalnessMap:orm,metalness:.18,envMapIntensity:.30,skinning:true});
  material.normalScale.set(.82,.82);
  const bones=data.bones.map(b=>{const bone=new T.Bone();bone.name=b.name;bone.position.fromArray(b.at);if(b.parent>=0)bone.position.sub(new T.Vector3().fromArray(data.bones[b.parent].at));return bone;});
  data.bones.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});
  const mesh=new T.SkinnedMesh(geometry,material);mesh.name='Thomas original skinned character';mesh.frustumCulled=false;
  actor.add(mesh);mesh.add(bones[0]);actor.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.normalizeSkinWeights();
  // Rest pose is deliberately restrained; pose from the generated A-pose rather than stretching limbs.
  for(const [i,sign] of [[3,-1],[6,1]]){
    bones[i].rotation.z=-sign*.31;bones[i+1].rotation.x=-.075;bones[i+1].rotation.z=-sign*.07;
  }
  const metrics={source:data.source,vertices:data.slot.n,triangles:data.slot.tris,bones:bones.length};
  function update({yaw,pitch,t,reducedMotion}){
    const head=bones[2],spine=bones[1],turn=Math.max(-.62,Math.min(.62,yaw)),body=turn*.27,y=turn-body,p=Math.max(-.115,Math.min(.115,pitch));
    head.rotation.y=reducedMotion?y:head.rotation.y+(y-head.rotation.y)*.09;
    head.rotation.x=reducedMotion?p:head.rotation.x+(p-head.rotation.x)*.09;
    spine.rotation.y=reducedMotion?body:spine.rotation.y+(body-spine.rotation.y)*.065;
    spine.rotation.z=reducedMotion?0:Math.sin(t*1.6)*.003;
    spine.rotation.x=reducedMotion?0:Math.sin(t*1.6+.7)*.003;
  }
  return {mesh,bones,update,metrics};
}
export function attachThomas(room,prepared){
  if(!prepared)return null;
  const previous=room.actor.children.slice();
  try{
    const rig=buildThomasRig(prepared,room.actor);
    // Keep the existing soft footprint but not the mannequin, nor its draw calls.
    for(const child of previous)if(!(child.isMesh&&child.material?.transparent))child.visible=false;
    room.actor.name='Thomas original character';
    return rig;
  }catch(e){for(const c of room.actor.children.slice())if(!previous.includes(c))room.actor.remove(c);console.warn('Society: Thomas rig fallback',e);return null;}
}
