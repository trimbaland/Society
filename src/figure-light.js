// Lights a person from the room's own solved light: an ambient cube plus its strongest direction.
const T=globalThis.THREE;
// Trunk, upper arms, forearms and thighs: each a rounded bar from one point to another, whose thickness is in `w` of the
// first. They shade each other and the floor. It is worked out at the corners of the mesh, not in every pixel.
export const LIMBS=7,LEGS=11; // the floor also takes the shins and shoes
const BARS=n=>`uniform vec4 uBody[${2*n}];
vec2 barShade(vec3 p,vec3 n,vec3 sun){float open=1.0,lit=1.0;
  for(int i=0;i<${n};i++){vec4 A=uBody[2*i];float r=A.w;if(r<=0.0)continue;vec3 a=A.xyz,ba=uBody[2*i+1].xyz-a,pa=p-a;float bb=max(1e-5,dot(ba,ba)),along=dot(pa,ba);
    vec3 d=ba*clamp(along/bb,0.0,1.0)-pa;float l=max(1e-4,length(d));open*=1.0-.80*saturate(dot(n,d)/l)*min(1.0,r*r/(l*l)+.35*r/l*smoothstep(.5,.1,l));
    float slant=dot(ba,sun),s=clamp((along-slant*dot(sun,pa))/max(1e-5,bb-slant*slant),0.0,1.0);vec3 q=a+ba*s-p;float t=dot(q,sun),off=length(q-sun*t),soft=r*.55+.10*max(0.0,t);
    lit*=1.0-smoothstep(r*.7,r*1.5,t)*(1.0-smoothstep(max(0.0,r-soft),r+soft,off))*min(1.0,r/soft);}
  return vec2(1.0-open,lit);}\n`;
export const figureLight=()=>({uCube:{value:Array.from({length:6},()=>new T.Vector3(.3,.28,.25))},uDom:{value:new T.Vector3(.3,.8,.5)},uDomC:{value:new T.Vector3()},uHead:{value:new T.Vector4(0,-9,0,.08)},uBody:{value:Array.from({length:2*LEGS},()=>new T.Vector4(0,-9,0,0))}});
const HEAD='uniform vec3 uCube[6];uniform vec3 uDom,uDomC;uniform vec4 uHead;varying vec2 vBody;\n';
// The head keeps light off the neck, collar and shoulders below it: a ball stands in for it, from which both the soft
// shade and the shadow of the strongest light follow without a shadow map.
const SHADE=`
   vec3 shHead=(viewMatrix*vec4(uHead.xyz,1.0)).xyz+vViewPosition;float shFar=length(shHead),shAt=dot(shHead,fl.direction);
   float under=saturate(dot(geometry.normal,shHead)/shFar)*min(1.0,uHead.w*uHead.w/(shFar*shFar));
   float dim=smoothstep(uHead.w*.45,uHead.w*1.55,sqrt(max(0.0,shFar*shFar-shAt*shAt)));dim=mix(1.0,dim,smoothstep(uHead.w*.5,uHead.w*1.1,shAt))*vBody.y;under=1.0-(1.0-under)*(1.0-vBody.x);`;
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
export function lightFigure(shader,light,kind=''){if(!light)return;Object.assign(shader.uniforms,light);
  shader.vertexShader='uniform vec3 uDom;varying vec2 vBody;\n'+shader.vertexShader.replace('#include <common>','#include <common>\n'+BARS(LIMBS)).replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 at=vec4(transformed,1.0);
   #ifdef USE_INSTANCING
   at=instanceMatrix*at;
   #endif
   vBody=barShade((modelMatrix*at).xyz,inverseTransformDirection(normalize(transformedNormal),viewMatrix),uDom);}`);
  shader.fragmentShader=HEAD+shader.fragmentShader.replace('#include <lights_fragment_maps>',chunk(kind==='skin'||kind==='face',kind==='hair'||kind==='face'));}
const cube=Array.from({length:6},()=>new T.Vector3()),lum=v=>v.x*.3+v.y*.59+v.z*.11;
export function updateFigure(light,probe,x,z,ease=1,lift=1){
  if(!probe)return;probe(x,z,cube);let sum=0,best=0;cube.forEach((c,i)=>{light.uCube.value[i].lerp(c.multiplyScalar(lift*.92),ease);});const C=light.uCube.value,L=C.map(lum);
  const d=new T.Vector3(L[0]-L[1],(L[2]-L[3])*.6+.12*(L[2]+L[3]),L[4]-L[5]);const m=d.length();if(m>1e-4)light.uDom.value.copy(d.divideScalar(m));best=Math.max(...L);sum=L.reduce((a,b)=>a+b)/6;const col=new T.Vector3();for(let i=0;i<6;i++)col.addScaledVector(C[i],L[i]);col.divideScalar(Math.max(1e-4,lum(col)));light.uDomC.value.copy(col).multiplyScalar(Math.max(0,best-sum)*1.15);
}

// What a person does to the floor: dark where the shoes touch, soft under the body, and a shadow away from the strongest light.
export function floorShadow(light,size=2.6){
  const N=20,bend=k=>{const u=k/N*2-1;return Math.sign(u)*(.55*Math.abs(u)+.45*u*u)*size/2;},p=[],idx=[];for(let i=0;i<=N;i++)for(let k=0;k<=N;k++)p.push(bend(k),0,bend(i));for(let i=0;i<N;i++)for(let k=0;k<N;k++){const a=i*(N+1)+k;idx.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{...light,uShoes:{value:Array.from({length:4},()=>new T.Vector4())}},
    vertexShader:'#include <common>\nuniform vec3 uDom,uDomC,uCube[6];varying float vDark;varying vec3 vAt;varying vec2 vEdge;\n'+BARS(LEGS)+`void main(){vec4 w=modelMatrix*vec4(position,1.0);vAt=w.xyz;vEdge=position.xz/${(size/2).toFixed(3)};
      vec3 sun=normalize(vec3(uDom.x,max(uDom.y,.85*length(uDom.xz)),uDom.z));vec2 s=barShade(w.xyz,vec3(0.0,1.0,0.0),sun);float key=dot(uDomC,vec3(.33))*sun.y,all=key+dot(uCube[2],vec3(.33))+1e-4;
      vDark=1.0-pow(1.0-s.x,3.2)*(1.0-(1.0-s.y)*clamp(key/all*1.25,.12,.62));gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform vec4 uShoes[4];varying float vDark;varying vec3 vAt;varying vec2 vEdge;
      float shoe(vec4 a,vec4 b){vec2 p=vAt.xz-a.xz,d=b.xz-a.xz;float h=clamp(dot(p,d)/max(1e-5,dot(d,d)),0.0,1.0),up=max(0.0,mix(a.y,b.y,h)-vAt.y-a.w),l=length(p-d*h);return (1.0-smoothstep(a.w*.8,a.w*2.3+up*1.5,l))*.80*exp(-up*14.0);}
      void main(){float k=1.0-(1.0-vDark)*(1.0-shoe(uShoes[0],uShoes[1]))*(1.0-shoe(uShoes[2],uShoes[3]));k*=1.0-smoothstep(.72,1.0,length(vEdge));if(k<.01)discard;gl_FragColor=vec4(.018,.011,.008,k);}`});
  const o=new T.Mesh(g,m);o.name='shadow';o.renderOrder=-1;return o;
}
