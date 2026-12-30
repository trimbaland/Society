// Lights a person from the room's own solved light: an ambient cube plus its strongest direction.
const T=globalThis.THREE;
export const figureLight=()=>({uCube:{value:Array.from({length:6},()=>new T.Vector3(.3,.28,.25))},uDom:{value:new T.Vector3(.3,.8,.5)},uDomC:{value:new T.Vector3()},uHead:{value:new T.Vector4(0,-9,0,.08)}});
const HEAD='uniform vec3 uCube[6];uniform vec3 uDom,uDomC;uniform vec4 uHead;\n';
// The head keeps light off the neck, collar and shoulders below it: a ball stands in for it, from which both the soft
// shade and the shadow of the strongest light follow without a shadow map.
const SHADE=`
   vec3 shHead=(viewMatrix*vec4(uHead.xyz,1.0)).xyz+vViewPosition;float shFar=length(shHead),shAt=dot(shHead,fl.direction);
   float under=saturate(dot(geometry.normal,shHead)/shFar)*min(1.0,uHead.w*uHead.w/(shFar*shFar));
   float dim=smoothstep(uHead.w*.45,uHead.w*1.55,sqrt(max(0.0,shFar*shFar-shAt*shAt)));dim=mix(1.0,dim,smoothstep(uHead.w*.5,uHead.w*1.1,shAt));`;
// Skin lets light through: red travels furthest, so it wraps round the turn from light to shade and softens the relief.
// The turn of the form is from the mesh, the pores from the relief map; two highlights, one broad and one tight.
const SKIN_LIGHT=`
   vec3 form=normalize(vNormal),key=fl.color*3.14159;float fN=dot(form,fl.direction),bN=dot(geometry.normal,fl.direction);
   vec3 turn=mix(vec3(fN),vec3(bN),vec3(.35,.70,.90)),wrap=mix(vec3(.38,.17,.10),vec3(.12),hairy);
   reflectedLight.directDiffuse+=saturate((turn+wrap)/((1.0+wrap)*(1.0+wrap)))*dim*key*BRDF_Diffuse_Lambert(material.diffuseColor);
   vec3 shine=(BRDF_Specular_GGX(fl,geometry.viewDir,geometry.normal,vec3(.028),material.specularRoughness)*.75+BRDF_Specular_GGX(fl,geometry.viewDir,geometry.normal,vec3(.028),material.specularRoughness*.55)*.35)*saturate(bN);
   reflectedLight.directSpecular+=shine*key*dim*(1.0-hairy);`;
// Hair shines along its length, not at a point: a pale band, and a second lower down tinted by the hair itself.
export const HAIR_LIGHT=`
   {vec3 along=normalize(vFlow-geometry.normal*dot(vFlow,geometry.normal)),hv=normalize(fl.direction+geometry.viewDir);float strandy=dot(diffuseColor.rgb,vec3(.33))*1.2;
   float t1=dot(normalize(along+geometry.normal*(.10+strandy)),hv),t2=dot(normalize(along-geometry.normal*(.12-strandy)),hv),sh=smoothstep(-.3,.5,dot(geometry.normal,fl.direction));
   vec3 tintH=diffuseColor.rgb/max(.05,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
   reflectedLight.directSpecular+=hairy*sh*dim*fl.color*3.14159*(.020*pow(max(0.0,1.0-t1*t1),60.0)+.045*tintH*pow(max(0.0,1.0-t2*t2),14.0));}`;
const chunk=(skin,hair)=>`#include <lights_fragment_maps>
  {vec3 wn=inverseTransformDirection(geometry.normal,viewMatrix),q=wn*wn;
   #if defined(USE_ENVMAP) && defined(STANDARD) && defined(ENVMAP_TYPE_CUBE_UV)
   iblIrradiance=vec3(0.0);
   #endif
   vec3 lit=(q.x*(wn.x>0.0?uCube[0]:uCube[1])+q.y*(wn.y>0.0?uCube[2]:uCube[3])+q.z*(wn.z>0.0?uCube[4]:uCube[5]))*3.14159;
   IncidentLight fl;fl.color=uDomC*3.14159;fl.direction=normalize((viewMatrix*vec4(uDom,0.0)).xyz);fl.visible=true;${SHADE}
   ${skin?'lit.r=mix(lit.r,(uCube[0].r+uCube[1].r+uCube[2].r+uCube[3].r+uCube[4].r+uCube[5].r)*.5236,.14*(1.0-hairy));':''}
   irradiance+=lit*(1.0-.85*under);${skin?SKIN_LIGHT:'\n   fl.color*=dim;RE_Direct(fl,geometry,material,reflectedLight);'}${hair?HAIR_LIGHT:''}}`;
export function lightFigure(shader,light,kind=''){if(!light)return;Object.assign(shader.uniforms,light);shader.fragmentShader=HEAD+shader.fragmentShader.replace('#include <lights_fragment_maps>',chunk(kind==='skin'||kind==='face',kind==='hair'||kind==='face'));}
const cube=Array.from({length:6},()=>new T.Vector3()),lum=v=>v.x*.3+v.y*.59+v.z*.11;
export function updateFigure(light,probe,x,z,ease=1,lift=1){
  if(!probe)return;probe(x,z,cube);let sum=0,best=0;cube.forEach((c,i)=>{light.uCube.value[i].lerp(c.multiplyScalar(lift*.92),ease);});const C=light.uCube.value,L=C.map(lum);
  const d=new T.Vector3(L[0]-L[1],(L[2]-L[3])*.6+.12*(L[2]+L[3]),L[4]-L[5]);const m=d.length();if(m>1e-4)light.uDom.value.copy(d.divideScalar(m));best=Math.max(...L);sum=L.reduce((a,b)=>a+b)/6;const col=new T.Vector3();for(let i=0;i<6;i++)col.addScaledVector(C[i],L[i]);col.divideScalar(Math.max(1e-4,lum(col)));light.uDomC.value.copy(col).multiplyScalar(Math.max(0,best-sum)*1.15);
}
