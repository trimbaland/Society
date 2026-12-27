// Exports genuine runtime geometry with deterministic headless texture stubs.
import fs from 'node:fs';import vm from 'node:vm';
vm.runInThisContext(fs.readFileSync(new URL('../vendor/three.min.js',import.meta.url),'utf8'));
const grad={addColorStop(){}};
const ctx=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,measureText:s=>({width:String(s).length*12}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(t,k)=>k in t?t[k]:(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx,width:512,height:512})};
globalThis.Image=class {width=512;height=512;set src(v){queueMicrotask(()=>this.onload?.());}};
const T=globalThis.THREE;
const {buildRoom}=await import('../src/room.js');const {prepareModels}=await import('../src/models.js');
const {staticLayout,layoutKey}=await import('../src/static-bake.js');
const {prepareSurfaces}=await import('../src/surfaces.js');const {ROOM_LIGHTS,bakeFixtures}=await import('../src/lighting.js');
const models=await prepareModels(),surfaces=await prepareSurfaces(),scene=new T.Scene();
const room=buildRoom(scene,{garden:{width:768,height:260},portrait:{width:512,height:614},landscape:{width:768,height:576},models,surfaces});
if(room.modelSources.chairs!==2||!room.modelSources.sofa||!room.modelSources.tea||!room.modelSources.sideTable||!room.modelSources.bust||room.modelSources.candelabra!==2)throw Error('Missing CC0 mesh in export');
scene.updateMatrixWorld(true);
const excluded=new Set([room.actor,room.letter,room.envelope,room.letterHit,room.letterHover]);
const result=[],m=new T.Matrix4(),v=new T.Vector3(),tri=[];
function walk(o){
 if(excluded.has(o)||!o.visible||o.name==='Garden geometry')return;
 if(o.isMesh&&o.material?.visible!==false&&o.name!=='Distant garden'){
  const g=o.geometry,ps=g.attributes.position,idx=g.index,material=o.material,mc=material.color??new T.Color(.6,.6,.6);
  // Approximate diffuse albedo for one-bounce estimation; the actual surface maps remain untouched.
  let alb=[mc.r,mc.g,mc.b].map(x=>Math.max(.05,Math.min(.85,x*(material.map?.62:1))));
  if(o.name==='Baked rug')alb=[.24,.12,.08];
  else if(o.name==='Baked surface floor')alb=[.34,.19,.09];
  else if(o.name.startsWith('Baked surface')&&material.map)alb=[.36,.40,.25];
  for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
   if(o.isInstancedMesh){o.getMatrixAt(k,m);m.premultiply(o.matrixWorld);}else m.copy(o.matrixWorld);
   for(let j=0;j<(idx?.count??ps.count);j+=3){tri.length=0;for(let h=0;h<3;h++){v.fromBufferAttribute(ps,idx?idx.getX(j+h):j+h).applyMatrix4(m);tri.push(v.x,v.y,v.z);}result.push(...tri,...alb);}
  }
 }
 for(const c of o.children)walk(c);
}
walk(scene);fs.writeFileSync(process.argv[2],Buffer.from(new Float32Array(result).buffer));console.log(JSON.stringify({triangles:result.length/12,models:room.modelSources}));

const groups=staticLayout(scene,room),samples=new Float32Array(groups.reduce((sum,g)=>sum+g.p.length*2,0));let cursor=0;
for(const g of groups)for(let i=0;i<g.p.length;i+=3){samples.set(g.p.slice(i,i+3),cursor);samples.set(g.n.slice(i,i+3),cursor+3);cursor+=6;}
fs.writeFileSync(process.argv[3],Buffer.from(samples.buffer));fs.writeFileSync(process.argv[4],JSON.stringify(groups.map(layoutKey)));
console.log(JSON.stringify({vertexSamples:samples.length/6,groups:groups.length}));

// Shared runtime lamp descriptors: no separately maintained C++ fixture coordinates.
fs.writeFileSync(process.argv[5],Buffer.from(new Float32Array(bakeFixtures().flatMap(l=>[...l.at,...l.color,l.power,l.softening,l.minDistance])).buffer));
console.log(JSON.stringify({fixtureCount:ROOM_LIGHTS.length,bakeSourceCount:bakeFixtures().length}));
