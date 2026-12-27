// Exports each set's real triangles, vertex samples, windows and lamps for the offline light solver.
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';
vm.runInThisContext(fs.readFileSync(new URL('../vendor/three.min.js',import.meta.url),'utf8'));
const grad={addColorStop(){}};const ctx=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,measureText:s=>({width:String(s).length*12}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(t,k)=>k in t?t[k]:(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx,width:512,height:512})};globalThis.Image=class{width=512;height=512;set src(v){queueMicrotask(()=>this.onload?.());}};
const {prepareModels}=await import('../src/models.js'),{prepareSurfaces}=await import('../src/surfaces.js'),{SETS,buildSet,setKey}=await import('../src/rooms3d.js');
const art={models:await prepareModels(),surfaces:await prepareSurfaces(),garden:{width:768,height:260},portrait:{width:512,height:614},landscape:{width:768,height:576}},out=process.argv[2],keys={};
for(const id of Object.keys(SETS)){const {kit,set,info}=buildSet(id,art),tris=[],samples=[];
  for(const [n,g] of kit.groups){const m=kit.mats.get(n);const c=m.map?[m.albedo,m.albedo*.88,m.albedo*.72]:m.color.map(v=>Math.max(.02,Math.min(.85,v)));if(!m.glow){for(let i=0;i<g.i.length;i+=3){for(let q=0;q<3;q++)for(let a=0;a<3;a++)tris.push(g.p[g.i[i+q]*3+a]);tris.push(...c);}for(let i=0;i<g.p.length;i+=3)samples.push(g.p[i],g.p[i+1],g.p[i+2],g.n[i],g.n[i+1],g.n[i+2]);}}
  const f=n=>path.join(out,id+n);fs.writeFileSync(f('.tri'),Buffer.from(new Float32Array(tris).buffer));fs.writeFileSync(f('.smp'),Buffer.from(new Float32Array(samples).buffer));
  const sun=set.sun??[0,1,0];fs.writeFileSync(f('.cfg'),[...sun,set.sun?set.sunPower:0,set.window,...(set.sky??[0,0,0]),set.night?.35:1,kit.windows.length,...kit.windows.flatMap(w=>[...w.p,...w.u,...w.v,...w.n]),kit.lamps.length,...kit.lamps.flatMap(l=>[...l.at,...l.color,l.power,l.softening,l.min])].join(' '));
  keys[id]=setKey(kit);console.log(id,'triangles',tris.length/12,'vertices',samples.length/6,'lamps',kit.lamps.length,'materials',kit.groups.size);}
fs.writeFileSync(path.join(out,'keys.json'),JSON.stringify(keys));
