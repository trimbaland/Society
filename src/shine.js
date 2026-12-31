// Surfaces lit by the offline solve, and the picture they make: relief, sheen, glow and grade.
const T=globalThis.THREE;
// The headset draws straight to the eyes, so the film curve and grade of createPicture() are applied inside each surface there.
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping(vec3 color){vec3 c=ACESFilmicToneMapping(color);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.05),0.0);return mix(c*vec3(.96,.98,1.06),c*vec3(1.04,1.0,.93),smoothstep(.05,.75,l));}');
// Eyes open up in the shade and close down in the sun. `uEven` does a little of that for each surface: 0 is a camera's view.
const EVEN='uniform float uEven;vec3 even(vec3 i){return i*pow(max(dot(i,vec3(.3,.59,.11)),.004)/.6,-uEven);}\n';
// For the six directions round a person it is done once for all, so that a face keeps its light and shade.
export const evenly=(six,by,gain)=>{const l=six.reduce((a,v)=>a+v.x*.3+v.y*.59+v.z*.11,0)/6,k=gain*Math.pow(Math.max(l,.004)/.6,-by);for(const v of six)v.multiplyScalar(k);};
const VERT=EVEN+`attribute vec3 irr;attribute vec3 dir;varying vec2 vUv;varying vec3 vP,vN,vI,vD;
void main(){vUv=uv;vP=position;vN=normal;vI=even(irr*irr*8.0);vD=dir*2.0-1.0;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);}`;
const FRAG=`precision highp float;
varying vec2 vUv;varying vec3 vP,vN,vI,vD;uniform vec3 uColor,uSheen;uniform vec4 uSurf,uFloorRect;uniform float uRelief,uCut,uGain;uniform vec3 uBox0,uBox1,uFrom;uniform samplerCube uEnv;
#ifdef GRAIN
uniform sampler2D uGrain;
#endif
#ifdef MAP
uniform sampler2D map;uniform vec2 uTexel;
float height(vec2 p){vec3 c=texture2D(map,p).rgb;return dot(c,vec3(.3,.59,.11));}
#endif
#if defined(PILE)||defined(WALK)||defined(MOWN)
float knot(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float tuft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(knot(i),knot(i+vec2(1,0)),f.x),mix(knot(i+vec2(0,1)),knot(i+vec2(1,1)),f.x),f.y);}
#endif
#ifdef FLOOR
uniform sampler2D uFloor;
${EVEN}#endif
void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
  #ifndef LEAFY
  if(!gl_FrontFacing)N=-N;
  #endif
  vec3 G=N,albedo=uColor;float h=.5;
  #ifdef MAP
  vec4 t=texture2D(map,vUv);if(t.a<uCut)discard;albedo*=pow(t.rgb,vec3(2.2));
  if(uRelief>0.0){vec2 e=max(uTexel*1.1,fwidth(vUv)*.75);h=dot(t.rgb,vec3(.3,.59,.11));
    #ifdef TONE_MAPPING
    float hx=2.0*(height(vUv+vec2(e.x,0.0))-h),hy=2.0*(height(vUv+vec2(0.0,e.y))-h); // headset: two reads fewer for every pixel of both eyes
    #else
    float hx=height(vUv+vec2(e.x,0.0))-height(vUv-vec2(e.x,0.0)),hy=height(vUv+vec2(0.0,e.y))-height(vUv-vec2(0.0,e.y));
    #endif

    vec3 px=dFdx(vP),py=dFdy(vP);vec2 ux=dFdx(vUv),uy=dFdy(vUv);float det=ux.x*uy.y-ux.y*uy.x;if(abs(det)>1e-14){vec3 tu=normalize((px*uy.y-py*ux.y)*sign(det)),tv=normalize((py*ux.x-px*uy.x)*sign(det));vec2 foot=fwidth(vUv)/uTexel;vec3 s=(tu*hx+tv*hy)*uRelief/(1.0+.42*max(foot.x,foot.y));float l=length(s);s*=min(1.0,1.6/max(l,1e-4));N=normalize(N-s);}}
  #endif
  vec4 S=uSurf;
  #ifdef GILDED
  // Gold leaf in a painted or stone wall: pick it out by colour and let it shine.
  {float r=max(t.r,.02),leaf=smoothstep(.40,.62,(t.r-t.b)/r)*smoothstep(.56,.70,t.g/r)*smoothstep(.22,.42,t.r);S=mix(S,vec4(.55,.34,.85,0.0),leaf);albedo*=mix(vec3(1.0),vec3(1.18,1.08,.92),leaf);}
  #endif
  #ifdef PILE
  // A carpet seen from close to: firmer edges to the pattern, then knots of wool, each fading out before it can shimmer.
  {vec3 soft=texture2D(map,vUv,3.0).rgb;albedo=uColor*pow(clamp(t.rgb+(t.rgb-soft)*1.0,0.0,1.0),vec3(2.2));
   vec2 k=vP.xz/vec2(.0075,.0095),c=fract(k)-.5,w=fwidth(k);float near=1.0-smoothstep(.22,.62,max(w.x,w.y));
   vec2 m=vP.xz/.045;float far=1.0-smoothstep(.25,.8,max(fwidth(m.x),fwidth(m.y)));
   albedo*=1.0+near*((knot(floor(k))-.5)*.34+.16-1.15*dot(c,c))+far*(tuft(m)-.5)*.36;}
  #endif
  #ifdef GRAIN
  {vec2 q=(abs(N.y)>.7?vP.xz:vec2(vP.x+vP.z,vP.y))*.9;float a=dot(texture2D(uGrain,q).rgb,vec3(.333)),b=dot(texture2D(uGrain,q*.23+.37).rgb,vec3(.333));albedo*=clamp(1.0+(a-.70)*1.5+(b-.70)*.6,.55,1.35);}
  #endif
  #ifdef WALK
  // A gravel walk: trodden pale along the middle, damp and mossy where nobody steps, raked, with single stones close to.
  {vec2 q=vP.xz,r=q-vec2(0.0,WALK_Z);float ax=abs(q.x),in_=max(WALK_W-ax,max(WALK_R-length(r),min(WALK_C-abs(r.y),WALK_L-ax))),n=tuft(q*2.3),m=tuft(q*.55+7.0);
   float f=tuft(q*9.0),edge=smoothstep(.0,.34,in_+(n-.5)*.34+(f-.5)*.16),trod=smoothstep(.3,1.3,in_+(m-.5)*.9);
   albedo*=mix(vec3(.58,.60,.45),vec3(1.0),edge)*mix(.88,1.06,trod)*(.84+.32*m)*(.90+.20*n)*(.88+.24*f);
   vec2 k=q/.021,w=fwidth(k);float near=1.0-smoothstep(.25,.75,max(w.x,w.y));vec2 c=fract(k)-.5;float s=knot(floor(k));albedo*=1.0+near*((s-.5)*.75+.10-.9*dot(c,c));
   albedo=mix(albedo,albedo*vec3(1.18,.92,.72),smoothstep(.62,.9,tuft(q*1.1+21.0))*.5);}
  #endif
  #ifdef MOWN
  // A lawn mown in stripes, with drier and lusher patches so no repeat shows.
  {vec2 q=vP.xz;float m=tuft(q*.23),n=tuft(q*1.7+3.0),b=sin(q.x*MOWN),w=fwidth(q.x*MOWN),s=clamp(b/max(.25,w),-1.0,1.0)*(1.0-smoothstep(1.2,2.8,w));
   albedo*=1.0+s*.13*sign(V.z+.001)*min(1.0,abs(V.z)*1.6);albedo*=mix(vec3(.84,.92,.80),vec3(1.20,1.08,.96),m)*(.86+.28*n);}
  #endif
  vec3 I=vI;
  #ifdef FLOOR
  vec3 f=texture2D(uFloor,(vP.xz-uFloorRect.xy)/(uFloorRect.zw-uFloorRect.xy)).rgb;I=even(f*f*8.0);
  #endif
  float len=clamp(length(vD),0.0,1.0);vec3 D=vD/max(length(vD),1e-3);
  float g=max(dot(G,D),.22),k=clamp(max(dot(N,D),0.0)/g,0.0,2.6);k=mix(1.0,k,min(len*1.12,.94));
  #ifdef LEAFY
  k=mix(1.0,k,.22);
  #endif
  k*=mix(1.0,.72+.56*h,min(1.0,uRelief*.22)); // hollows of a carving hold shade
  {vec3 a=dFdx(N),b=dFdy(N);S.y=min(1.0,sqrt(S.y*S.y+min(.30,.6*(dot(a,a)+dot(b,b)))));} // highlights smaller than a pixel would sparkle
  float nv=clamp(dot(N,V),0.0,1.0),F=S.x+(1.0-S.x)*pow(1.0-nv,5.0)*(1.0-.75*S.y),li=dot(I,vec3(.3,.59,.11));
  vec3 tint=mix(vec3(1.0),albedo/max(max(albedo.r,max(albedo.g,albedo.b)),.05),S.z);
  vec3 lit=albedo*I*k*(1.0-.62*S.z);
  {float b=max(lit.r,max(lit.g,lit.b))*uGain,over=max(0.0,b-1.4);lit*=(b-over+over/(1.0+over*.8))/max(b,1e-3);} // white paper under a lamp stays paper, not a light
  vec3 c=lit+uSheen*I*pow(1.0-nv,3.0)*k;
  vec3 H=D+V;H/=max(length(H),1e-3);float gl=exp2(9.6-8.0*max(S.y,.32)),sp=pow(max(dot(N,H),0.0),gl)*(gl+4.0)*.05;c+=I*tint*F*sp*len*step(0.0,dot(G,D))*(1.0-S.w);
  vec3 R=reflect(-V,N);
  // Mirrors and glass see the room from where they hang, not from its middle.
  if(S.w>.5){vec3 q=max((uBox0-vP)/(R+sign(R)*1e-5),(uBox1-vP)/(R+sign(R)*1e-5));float far=max(.05,min(q.x,min(q.y,q.z)));R=vP+R*far-uFrom;}
 vec3 env=textureCube(uEnv,vec3(-R.x,R.yz),9.0*pow(S.y,.62)*(1.0-S.w)).rgb;c+=min(env,vec3(6.0))*tint*F*mix(clamp(li*1.7,.10,1.0),1.0,S.w)*1.05;
  c*=uGain;gl_FragColor=vec4(c.r+c.g+c.b<1e4?clamp(c,0.0,40.0):vec3(0.0),1.0);
  #ifdef GLASS
  gl_FragColor=vec4((env*F*1.6+I*F*sp*len*.6)*uGain,.05+.35*F);
  #else
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  #endif
}`;
const BLACK=(()=>{let t=null;return ()=>t??=(()=>{const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,2,2);const q=new T.CubeTexture([c,c,c,c,c,c]);q.needsUpdate=true;return q;})();})();
export function surface(m,shared){
  const im=m.map?.image,defines={};if(m.map)defines.MAP=1;if(m.floor)defines.FLOOR=1;if(m.glass)defines.GLASS=1;if(m.cut&&m.double)defines.LEAFY=1;if(m.gild)defines.GILDED=1;if(m.grain)defines.GRAIN=1;if(m.pile&&m.map)defines.PILE=1;const f=v=>Number(v).toFixed(3);if(m.walk)Object.assign(defines,{WALK:1,WALK_W:f(m.walk.half),WALK_Z:`(${f(m.walk.z)})`,WALK_R:f(m.walk.ring),WALK_C:f(m.walk.arm),WALK_L:f(m.walk.reach)});if(m.mown)defines.MOWN=f(Math.PI/m.mown);
  return new T.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,defines,extensions:{derivatives:true},...(m.glass?{transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}:{}),side:m.double?T.DoubleSide:T.FrontSide,uniforms:{uGrain:{value:m.grain??null},map:{value:m.map??null},uTexel:{value:new T.Vector2(1/(im?.width||512),1/(im?.height||512))},uColor:{value:new T.Vector3(...m.color)},uSheen:{value:new T.Vector3(...(m.sheen??[0,0,0]))},uSurf:{value:new T.Vector4(m.f0??.04,m.rough??.6,m.metal??0,m.mirror?1:0)},uRelief:{value:m.map?(m.relief??0):0},uCut:{value:m.cut??-1},uGain:shared.gain,uEven:shared.even,uEnv:shared.env,uFloor:shared.floor,uFloorRect:shared.rect,uBox0:shared.box0,uBox1:shared.box1,uFrom:shared.from}});
}
export const blackCube=BLACK;
// ---- Picture: linear scene -> glow -> film curve, grade and vignette -----------------------------
const QUAD='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
export function createPicture(renderer){
  const gl=renderer.getContext(),ok=renderer.capabilities.isWebGL2&&(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
  const type=T.HalfFloatType,make=(w,h)=>new T.WebGLRenderTarget(w,h,{type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false});
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),null);quad.frustumCulled=false;scene.add(quad);
  const mat=(frag,u)=>new T.ShaderMaterial({vertexShader:QUAD,fragmentShader:'precision highp float;varying vec2 u;'+frag,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
  const down=mat(`uniform sampler2D a;uniform vec2 px;uniform float first;vec3 s(vec2 o){vec3 c=texture2D(a,u+o*px).rgb;return c.r+c.g+c.b<1e4?clamp(c,0.0,24.0):vec3(0.0);}
    void main(){vec3 c=s(vec2(0))*.25+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625;if(first>.5){float l=max(c.r,max(c.g,c.b)),k=smoothstep(1.5,5.0,l);c*=k/(1.0+l*.12);}gl_FragColor=vec4(c,1.0);}`,{a:{value:null},px:{value:new T.Vector2()},first:{value:0}});
  const up=mat(`uniform sampler2D a,b;uniform vec2 px;void main(){vec3 c=vec3(0);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.0:1.0)*(j==0?2.0:1.0);c+=texture2D(a,u+vec2(i,j)*px).rgb*w;}gl_FragColor=vec4(texture2D(b,u).rgb+c/16.0*.92,1.0);}`,{a:{value:null},b:{value:null},px:{value:new T.Vector2()}});
  const out=mat(`uniform sampler2D a,g;uniform float uExp,uGlow,uSat,uVig,uCon,uT;uniform vec3 uLow,uHigh;
    vec3 film(vec3 v){mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=A*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(B*v,0.0,1.0);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec3 c=texture2D(a,u).rgb;if(!(c.r+c.g+c.b<1e4))c=vec3(0.0);c+=texture2D(g,u).rgb*uGlow;vec2 q=u-.5;c*=1.0-uVig*smoothstep(.12,.78,dot(q,q)*2.2);c=film(c*uExp/.6);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=mix(c*uLow,c*uHigh,smoothstep(.05,.75,l));c=mix(vec3(.5),pow(max(c,0.0),vec3(1.0/2.2)),uCon);gl_FragColor=vec4(c+(h(gl_FragCoord.xy+uT)-.5)/170.0,1.0);}`,
    {a:{value:null},g:{value:null},uExp:{value:1},uGlow:{value:.40},uSat:{value:1.05},uVig:{value:.42},uCon:{value:1.04},uT:{value:0},uLow:{value:new T.Vector3(.98,.99,1.03)},uHigh:{value:new T.Vector3(1.02,1,.965)}});
  let main=null,chain=[],W=0,H=0;
  function size(w,h){if(w===W&&h===H)return;W=w;H=h;main?.dispose();for(const [d,u] of chain){d.dispose();u.dispose();}const o={type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:true};/* not for a stencil: it is how this three.js gives a 24-bit depth buffer in place of 16 */main=new T.WebGLMultisampleRenderTarget(w,h,o);main.samples=4;chain=[];let a=w,b=h;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);chain.push([make(a,b),make(a,b)]);}}
  const pass=(m,t)=>{quad.material=m;renderer.setRenderTarget(t);renderer.render(scene,cam);};
  return {ok:Boolean(ok),look:out.uniforms,render(world,camera,t=0){
    const v=renderer.getDrawingBufferSize(new T.Vector2());size(v.x,v.y);const auto=renderer.autoClear;renderer.setRenderTarget(main);renderer.clear();renderer.render(world,camera);const info={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
    let src=main.texture,w=W,h=H;chain.forEach(([d],i)=>{down.uniforms.a.value=src;down.uniforms.px.value.set(1/w,1/h);down.uniforms.first.value=i?0:1;pass(down,d);src=d.texture;w=d.width;h=d.height;});
    let low=chain[5][0];for(let i=4;i>=0;i--){up.uniforms.a.value=low.texture;up.uniforms.b.value=chain[i][0].texture;up.uniforms.px.value.set(1/low.width,1/low.height);pass(up,chain[i][1]);low=chain[i][1];}
    out.uniforms.a.value=main.texture;out.uniforms.g.value=low.texture;out.uniforms.uT.value=(t*60)%97;renderer.setRenderTarget(null);quad.material=out;renderer.render(scene,cam);renderer.autoClear=auto;return info;}};
}
