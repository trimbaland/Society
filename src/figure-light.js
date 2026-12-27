// Lights a person from the room's own solved light: an ambient cube plus its strongest direction.
const T=globalThis.THREE;
export const figureLight=()=>({uCube:{value:Array.from({length:6},()=>new T.Vector3(.3,.28,.25))},uDom:{value:new T.Vector3(.3,.8,.5)},uDomC:{value:new T.Vector3()}});
const HEAD='uniform vec3 uCube[6];uniform vec3 uDom,uDomC;\n';
const LIGHT=`#include <lights_fragment_maps>
  {vec3 wn=inverseTransformDirection(geometry.normal,viewMatrix),q=wn*wn;
   #if defined(USE_ENVMAP) && defined(STANDARD) && defined(ENVMAP_TYPE_CUBE_UV)
   iblIrradiance=vec3(0.0);
   #endif
   irradiance+=(q.x*(wn.x>0.0?uCube[0]:uCube[1])+q.y*(wn.y>0.0?uCube[2]:uCube[3])+q.z*(wn.z>0.0?uCube[4]:uCube[5]))*3.14159;
   IncidentLight fl;fl.color=uDomC*3.14159;fl.direction=normalize((viewMatrix*vec4(uDom,0.0)).xyz);fl.visible=true;RE_Direct(fl,geometry,material,reflectedLight);}`;
export function lightFigure(shader,light){if(!light)return;Object.assign(shader.uniforms,light);shader.fragmentShader=HEAD+shader.fragmentShader.replace('#include <lights_fragment_maps>',LIGHT);}
const cube=Array.from({length:6},()=>new T.Vector3()),lum=v=>v.x*.3+v.y*.59+v.z*.11;
export function updateFigure(light,probe,x,z,ease=1,lift=1){
  if(!probe)return;probe(x,z,cube);let sum=0,best=0;cube.forEach((c,i)=>{light.uCube.value[i].lerp(c.multiplyScalar(lift),ease);});const C=light.uCube.value,L=C.map(lum);
  const d=new T.Vector3(L[0]-L[1],(L[2]-L[3])*.6+.12*(L[2]+L[3]),L[4]-L[5]);const m=d.length();if(m>1e-4)light.uDom.value.copy(d.divideScalar(m));best=Math.max(...L);sum=L.reduce((a,b)=>a+b)/6;const col=new T.Vector3();for(let i=0;i<6;i++)col.addScaledVector(C[i],L[i]);col.divideScalar(Math.max(1e-4,lum(col)));light.uDomC.value.copy(col).multiplyScalar(Math.max(0,best-sum)*.75);
}
