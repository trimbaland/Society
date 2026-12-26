// Merge opaque static geometry by material; preserve real UVs and world normals.
// The very same layout is exported to the offline baker. No actor, paper or distant backdrop.
import {BAKE} from '../assets/materials/light-bake.js';
const T=globalThis.THREE;
function excluded(o,room){return o===room.actor||o===room.letter||o===room.envelope||o===room.letterHit||o===room.letterHover||(o.name==='Distant garden'||o.name==='Garden geometry');}
export function staticLayout(scene,room){
  scene.updateMatrixWorld(true);
  const groups=new Map(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3(),p=new T.Vector3(),n=new T.Vector3();
  function visit(o){
    if(excluded(o,room)||!o.visible)return;
    const source=o.material,g=o.geometry;
    if(o.isMesh&&source?.visible!==false&&!source?.transparent&&!Array.isArray(source)&&!o.name.startsWith('Baked ')&&g?.attributes.position&&g.attributes.normal&&g.attributes.uv){
      if(!groups.has(source))groups.set(source,{material:source,objects:[],p:[],n:[],uv:[],idx:[]});
      const dst=groups.get(source),a=g.attributes.position,b=g.attributes.normal,u=g.attributes.uv;
      dst.objects.push(o);
      for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
        if(o.isInstancedMesh){o.getMatrixAt(k,matrix);matrix.premultiply(o.matrixWorld);}else matrix.copy(o.matrixWorld);
        normalMatrix.getNormalMatrix(matrix);
        const offset=dst.p.length/3;
        for(let i=0;i<a.count;i++){
          p.fromBufferAttribute(a,i).applyMatrix4(matrix);n.fromBufferAttribute(b,i).applyNormalMatrix(normalMatrix);
          dst.p.push(p.x,p.y,p.z);dst.n.push(n.x,n.y,n.z);dst.uv.push(u.getX(i),u.getY(i));
        }
        for(let i=0;i<(g.index?.count??a.count);i++)dst.idx.push(offset+(g.index?.getX(i)??i));
      }
    }
    for(const c of o.children)visit(c);
  }
  visit(scene);
  return [...groups.values()];
}
// Quantization makes tiny native math differences irrelevant, but detects reordered/moved geometry.
export function layoutKey(group){
  let h=2166136261;
  for(const a of [group.p,group.n,group.uv,group.idx])for(const x of a)h=Math.imul(h^Math.round(x*10000),16777619)>>>0;
  return group.p.length/3+':'+group.idx.length+':'+h.toString(16);
}
export function decodeVertexBake(groups,data){
  if(!data||typeof data.rgb!=='string'||!Array.isArray(data.keys)||data.keys.length!==groups.length||groups.some((g,i)=>layoutKey(g)!==data.keys[i]))return null;
  try{
    const bin=atob(data.rgb),count=groups.reduce((a,g)=>a+g.p.length,0);
    if(bin.length!==count)return null;
    const all=new Uint8Array(count);for(let i=0;i<count;i++)all[i]=bin.charCodeAt(i);
    let at=0;return groups.map(g=>{const b=all.subarray(at,at+g.p.length);at+=g.p.length;return b;});
  }catch{return null;}
}
function bakedMaterial(src){
  // Use captured specular response and the source normal/roughness maps. Diffuse response
  // is the solved vertex irradiance, not a second application of unshadowed room lights.
  const m=src.isMeshStandardMaterial?src.clone():new T.MeshStandardMaterial({
    color:src.color,map:src.map,side:src.side,roughness:.80,metalness:0,
    emissive:src.emissive??0x000000,emissiveMap:src.emissiveMap??null,emissiveIntensity:src.emissiveIntensity??1,envMapIntensity:.35
  });
  m.vertexColors=true;
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <color_fragment>','// color is linear baked irradiance, not diffuse albedo')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        reflectedLight.directDiffuse = vec3(0.0);
        reflectedLight.indirectDiffuse = diffuseColor.rgb * vColor * 1.55 * (1.0 - metalnessFactor);
        reflectedLight.directSpecular *= 0.16;
        reflectedLight.indirectSpecular *= clamp(dot(vColor, vec3(0.33333)) * 2.2, 0.15, 0.95);
      `);
  };
  m.customProgramCacheKey=()=> 'society-static-irradiance-v1';
  return m;
}
export function applyStaticBake(scene,room){
  if(!room.baked||!BAKE.furnishings)return null;
  const groups=staticLayout(scene,room),colors=decodeVertexBake(groups,BAKE.furnishings);
  if(!colors){console.warn('Society: static bake layout mismatch; preserving live-lit furniture');return null;}
  let vertices=0,triangles=0,originalDraws=0;
  for(let i=0;i<groups.length;i++){
    const g=groups[i],geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));
    geo.setAttribute('color',new T.BufferAttribute(colors[i],3,true));
    geo.setIndex(g.idx);geo.computeBoundingBox();geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,bakedMaterial(g.material));mesh.name='Baked furniture '+i;scene.add(mesh);
    for(const o of g.objects){o.parent.remove(o);originalDraws++;}
    vertices+=g.p.length/3;triangles+=g.idx.length/3;
  }
  return {groups:groups.length,vertices,triangles,originalDraws};
}
