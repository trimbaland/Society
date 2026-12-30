// Other cuts for the men's shared suit. The scan is an evening tailcoat; a lounge jacket and a chauffeur's tunic keep its
// sleeves, shoulders and trousers, and lay a new front, skirt and collar over it, measured from the scan itself.
const T=globalThis.THREE,TAU=Math.PI*2,ZC=-.02,ROOT=0,SPINE=1,LT=9,RT=11;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
const curve=(k,y)=>{if(y>=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(y>=k[i][0])return mix(k[i][1],k[i-1][1],smooth(k[i][0],k[i-1][0],y));return k[k.length-1][1];}; // [height, value], from the top down
const A=72,Y0=.76,DY=.02,ROWS=38;
let shape=null;
// How far the body and coat reach from the middle, by angle (0 is the front) and height; below the hips cloth hangs straight.
function measure(d,isTail){
  if(shape)return shape;const n=d.p.length/3,R=Array.from({length:ROWS},()=>new Float32Array(A)),spine=new Float32Array(ROWS),count=new Float32Array(ROWS);
  for(let i=0;i<n;i++){const x=d.p[i*3],y=d.p[i*3+1],z=d.p[i*3+2]-ZC;let arm=0,s=0;for(let q=0;q<4;q++){const b=d.j[i*4+q],w=d.w[i*4+q];if(b>2)arm+=w;if(b===1||b===2)s+=w;}
    if(arm>(y>1.36&&Math.abs(x)<.15?.9:.35)||isTail(i)||(y>1.425&&Math.abs(x)<.062&&z>.02))continue;const r=Math.hypot(x,z),a=(Math.atan2(x,z)/TAU+1)%1*A,row=(y-Y0)/DY;
    for(let k=Math.ceil(row-1);k<=row+1;k++){if(k<0||k>=ROWS)continue;count[k]++;spine[k]+=s;for(const c of [Math.floor(a),Math.floor(a)+1])R[k][c%A]=Math.max(R[k][c%A],r);}}
  for(const row of R){const from=Float32Array.from(row);for(let a=0;a<A;a++)if(!from[a]){let l=1,r=1;while(!from[(a-l+A)%A]&&l<A)l++;while(!from[(a+r)%A]&&r<A)r++;row[a]=mix(from[(a-l+A)%A],from[(a+r)%A],l/(l+r));}}
  for(let k=ROWS-1;k>=0;k--){const y=Y0+k*DY,t=1-smooth(1.0,1.10,y);if(t<=0)continue; // the hull: cloth spans the hollows
    const p=Array.from(R[k],(r,a)=>[r*Math.sin(a/A*TAU),r*Math.cos(a/A*TAU)]),h=new Float32Array(A).fill(0);
    for(let a=0;a<A;a++){let best=9;const dx=Math.sin(a/A*TAU),dz=Math.cos(a/A*TAU);for(let m=-17;m<=17;m++){const u=(a+m)/A*TAU,nx=Math.sin(u),nz=Math.cos(u);let s=0;for(const [x,z] of p)s=Math.max(s,x*nx+z*nz);best=Math.min(best,s/(dx*nx+dz*nz));}h[a]=best;}
    for(let a=0;a<A;a++)R[k][a]=mix(R[k][a],h[a],t);if(y<.95)for(let a=0;a<A;a++)R[k][a]=Math.max(R[k][a],R[k+1][a]);}
  for(let pass=0;pass<3;pass++){const S=R.map(r=>Float32Array.from(r));for(let k=0;k<ROWS;k++)for(let a=0;a<A;a++)R[k][a]=(S[k][a]*2+S[k][(a+1)%A]+S[k][(a+A-1)%A]+S[Math.max(0,k-1)][a]+S[Math.min(ROWS-1,k+1)][a])/6;}
  const reach=(a,y)=>{a=((a/TAU)%1+1)%1*A;const k=clamp((y-Y0)/DY,0,ROWS-1.001),i=Math.floor(k),j=Math.floor(a),u=a-j,v=k-i,r=q=>mix(R[q][j%A],R[q][(j+1)%A],u);return mix(r(i),r(i+1),v);};
  const trunk=y=>{const k=clamp((y-Y0)/DY,0,ROWS-1.001),i=Math.floor(k),f=q=>spine[q]/(count[q]||1);return mix(f(i),f(i+1),k-i);};
  return shape={reach,trunk};
}
// The first turn from the front at which the body is x to the side. Taking the first keeps neighbouring points in order, so a sheet never folds over itself.
const angleAt=(S,x,y)=>{const q=x<0?-1:1,w=Math.abs(x);let was=0;for(let a=.03;a<1.3;a+=.03){const at=Math.sin(a)*S.reach(q*a,y);if(at>=w)return q*(a-.03*(at-w)/Math.max(1e-6,at-was));was=at;}return q*1.3;};
class Cloth{
  constructor(S){this.S=S;this.p=[];this.c=[];this.i=[];this.j=[];this.w=[];this.n=0;}
  add([x,y,z],c,bone){const S=this.S,sp=bone===undefined?clamp(S.trunk(y)):1,leg=(1-sp)*(1-smooth(.80,.97,y))*.6,side=smooth(-.07,.07,x);
    this.p.push(x,y,z);this.c.push(...c);if(bone!==undefined){this.j.push(bone,0,0,0);this.w.push(1,0,0,0);}else{this.j.push(SPINE,ROOT,LT,RT);this.w.push(sp,1-sp-leg,leg*(1-side),leg*side);}return this.n++;}
  // A sheet of points, row by row from the top. Turned-in edges give the cloth its thickness.
  grid(P,c=[1,1,1],bone){const tint=typeof c==='function'?c:()=>c,at=P.map((r,i)=>r.map((q,k)=>this.add(q,tint(i,k,P.length,r.length),bone))),w=P[0].length;for(let r=0;r+1<P.length;r++)for(let k=0;k+1<w;k++){const a=at[r][k],b=at[r][k+1],e=at[r+1][k],f=at[r+1][k+1];this.i.push(a,e,b,b,e,f);}}
  mesh(g,m,bone){const v=new T.Vector3(),q=g.getAttribute('position'),base=this.n;for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i).applyMatrix4(m);this.add([v.x,v.y,v.z],g.tint,bone);}for(const i of g.index.array)this.i.push(base+i);}
  geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.j,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.w,4));g.setIndex(this.i);g.computeVertexNormals();return g;}
}
const rim=(i,k,h,w)=>k===0||k===w-1||i===h-1?[.3,.3,.3]:[1,1,1]; // the turned edge lies in its own shade, which draws the line of a hem
const out=(S,a,y,o)=>{const r=S.reach(a,y)+o;return [r*Math.sin(a),y,ZC+r*Math.cos(a)];};
const span=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
// A sheet that follows the body: `edge(y)` gives its two ends as angles, `off` how far it stands out.
function sheet(C,ys,cols,edge,off,turn=.005){
  const P=ys.map(y=>{const [a,b]=edge(y);return cols.map(t=>{const u=mix(a,b,t);return out(C.S,u,y,off(u,y,t));});});
  const inward=(q,k)=>{const l=Math.hypot(q[0],q[2]-ZC);return [q[0]*(1-k/l),q[1],ZC+(q[2]-ZC)*(1-k/l)];};
  if(turn){for(const r of P){r.unshift(inward(r[0],turn));r.push(inward(r[r.length-1],turn));}P.push(P[P.length-1].map(q=>inward(q,turn)));}
  C.grid(P,turn?rim:undefined);
}
function flap(C,x,y,w,h,o){ // a pocket flap, or the welt of a breast pocket
  const a=angleAt(C.S,x,y),r=C.S.reach(a,y),P=[];for(let k=0;k<=4;k++)P.push(span(-1,1,8).map(t=>{const u=a+t*w/2/r;return out(C.S,u,y-h*Math.min(1,k/3)-(1-t*t)*.003*Math.min(1,k/3),k===0?o-.003:k===4?o-.004:o+.0035);}));
  for(const row of P){const l=row[0],q=row[8],s=.985;row.unshift([l[0]*s,l[1],ZC+(l[2]-ZC)*s]);row.push([q[0]*s,q[1],ZC+(q[2]-ZC)*s]);}C.grid(P);
}
function button(D,x,y,o,r,tint){const a=angleAt(D.S,x,y),g=new T.SphereGeometry(r,10,6);g.tint=tint;const p=out(D.S,a,y,o),m=new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeScale(1,1,.42));m.setPosition(...p);D.mesh(g,m);}
// A band round the neck. Heights and distances are given for the front, the side and the back.
const round=(k,c)=>c>0?mix(k[1],k[0],c*c):mix(k[1],k[2],c*c);
function band(C,rows,tint,gap,sides=48){C.grid(rows.map(([y,r])=>span(gap,TAU-gap,sides).map(a=>{const c=Math.cos(a),R=round(r,c);return [R*Math.sin(a),round(y,c),-.03+R*c];})),tint,SPINE);}
const LINEN=[.92,.90,.85],HORN=[.055,.035,.022],BRASS=[.62,.43,.16];
function lounge(C,D,tie){
  const S=C.S,ys=span(1.265,.805,30),edge=y=>curve([[1.265,.046],[1.20,-.018],[.95,-.018],[.86,.004],[.805,.060]],y),cols=[...span(0,.08,5),...span(.1,.9,44),...span(.92,1,5)];
  const off=(s,under)=>(a,y)=>{const x=Math.abs(Math.sin(a))*S.reach(a,y),front=Math.cos(a)>0?(1-smooth(.06,.13,x))*smooth(1.262,1.225,y):0;return Math.max(mix(-.005,.005,smooth(1.23,1.12,y)),mix(-.005,.0045,front))+.004*smooth(1.0,.82,y)-(under&&x<.05&&Math.cos(a)>0?.0035:0);};
  sheet(C,ys,span(0,1,30),y=>[angleAt(S,edge(y),y),Math.PI],off(1,false));
  sheet(C,ys,span(0,1,30),y=>[Math.PI,TAU-angleAt(S,edge(y),y)],off(-1,true)); // buttons left over right
  for(const s of [-1,1])flap(C,s*.125,.985,.125,.045,.0075);
  for(const y of [1.165,1.065])button(D,.002,y,.007,.0088,HORN);
  // Lapels rolled back from the opening, and the coat's own collar above the notch, running round the neck.
  const open=y=>curve([[1.475,.074],[1.43,.050],[1.36,.0275],[1.30,.0085],[1.262,.000]],y),wide=y=>curve([[1.475,.036],[1.437,.041],[1.4365,.058],[1.40,.062],[1.33,.040],[1.262,.006]],y);
  for(const q of [-1,1]){const rows=[...span(1.436,1.262,18)].map(y=>{const x0=Math.max(.0005,open(y)-.004),x1=x0+wide(y),lift=t=>.0045+.0065*Math.sin(Math.min(1,t*1.25+.1)*Math.PI);
      const r=span(0,1,8).map(t=>{const x=mix(x0,x1,t),a=angleAt(S,q*x,y);return out(S,a,y,lift(t)*(y<1.30?smooth(1.255,1.30,y):1));});r.unshift(out(S,angleAt(S,q*(x0+.002),y),y,-.004));return q>0?r:r.reverse();});
    C.grid(rows,(i,k,h,w)=>k===(q>0?w-1:0)?[.6,.6,.6]:[1,1,1]);}
  const neckline=[1.446,1.515,1.536],stand=[[neckline,[.086,.082,.086]],[neckline.map(v=>v+.004),[.090,.087,.091]],[[1.426,1.497,1.512],[.104,.102,.104]],[[1.404,1.478,1.488],[.111,.116,.112]],[[1.403,1.477,1.487],[.105,.111,.107]]];
  C.grid(stand.map(([y,r])=>[.50,.505,...span(.56,TAU-.56,56),TAU-.505,TAU-.50].map(a=>{const c=Math.cos(a),R=round(r,c);return [R*Math.sin(a),round(y,c),-.03+R*c];})),(i,k,h,w)=>i===h-1?[.75,.75,.75]:k===0||k===w-1?[.4,.4,.4]:[1,1,1]);
  // The shirt: a front, and a soft collar in one piece that folds over and falls to a point each side of the tie.
  const bib=span(1.52,1.385,12).map(y=>span(-1,1,16).map(t=>t*mix(.072,.060,smooth(1.44,1.50,y))).map(x=>[x,y,curve([[1.52,.014],[1.47,.032],[1.435,.049],[1.385,.040]],y)-x*x*4]));D.grid(bib,[.90,.88,.84]);
  const gap=.10,point=a=>{const f=Math.min(a,TAU-a);return Math.exp(-(((f-.52)/.26)**2));},leaf=[];
  for(const [k,[y,r]] of [[[1.500,1.520,1.545],[.050,.066,.074]],[[1.512,1.533,1.556],[.052,.068,.076]],[[1.513,1.534,1.557],[.0545,.0705,.0785]],[[1.508,1.529,1.552],[.0575,.0735,.0815]],[[1.498,1.519,1.541],[.062,.077,.085]],[[1.488,1.510,1.532],[.066,.080,.088]],[[1.487,1.509,1.531],[.064,.078,.086]],[[1.452,1.470,1.490],[.066,.090,.096]]].entries())
    leaf.push(span(gap,TAU-gap,72).map(a=>{const c=Math.cos(a),fall=k<4||k===7?0:(k-3)/2.6,p=point(a)*Math.min(1,fall),R=round(r,c)+p*.006;return [R*Math.sin(a)*(1+p*.03),round(y,c)-p*.036,-.03+R*c+p*.002];}));
  D.grid(leaf,(i,k,h)=>{const v=i>=h-2?.5:i<1?.7:1;return LINEN.map(c=>c*v);},SPINE);
  const blade=[[1.500,.012,.040],[1.494,.018,.050],[1.480,.017,.056],[1.466,.012,.056],[1.461,.0125,.052],[1.42,.019,.057],[1.36,.025,.079],[1.315,.028,.093],[1.275,.030,.092]];
  D.grid(blade.map(([y,w,z])=>[-1,-.8,0,.8,1].map(t=>[t*w,y,z-(Math.abs(t)===1?.006:Math.abs(t)*.002)])),(i,k,h,w)=>{const v=(i===3||i===4?.5:1)*(k===0||k===w-1?.55:1)*(i<4&&k===2?1.15:1);return tie.map(c=>c*v);}); // darker under the knot and along the edges
}
function tunic(C,D){
  const S=C.S,w=y=>curve([[1.47,.128],[1.38,.140],[1.10,.105],[.80,.112]],y),ys=[...span(1.472,1.20,16),...span(1.185,.80,18)];
  const half=(s)=>{ // the body, then the buttoned front lying on it
    sheet(C,span(1.24,.80,24),span(0,1,32),y=>s>0?[0,Math.PI]:[Math.PI,TAU],(a,y)=>mix(-.005,.003,smooth(1.22,1.10,y))+.005*smooth(1.0,.82,y),0);};
  half(1);half(-1);
  sheet(C,ys,span(0,1,20),y=>[angleAt(S,-w(y),y),angleAt(S,w(y),y)],(a,y)=>.0075+.005*smooth(1.0,.82,y)-.004*smooth(1.42,1.47,y),.010);
  for(const s of [-1,1]){flap(C,s*.150,.985,.10,.045,.0065);for(let k=0;k<5;k++){const y=1.40-k*.085;button(D,s*(w(y)-.028),y,.0095,.0095,BRASS);}}
  band(C,[[[1.500,1.527,1.546],[.050,.068,.080]],[[1.507,1.533,1.552],[.054,.071,.083]],[[1.506,1.531,1.550],[.058,.075,.087]],[[1.478,1.510,1.522],[.074,.086,.094]],[[1.447,1.488,1.494],[.088,.096,.100]]],[1,1,1],0,56);
}
// The scan's own linen ends in a torn edge at the neck. A stiff band covers it: the evening collar.
function evening(D){D.grid([[[1.487,1.506,1.530],[.0495,.0650,.0735]],[[1.503,1.523,1.550],[.0510,.0665,.0750]],[[1.5045,1.5245,1.5515],[.0525,.0680,.0765]],[[1.503,1.523,1.550],[.0545,.0700,.0785]],[[1.478,1.497,1.522],[.0560,.0715,.0800]]].map(([y,r])=>span(.03,TAU-.03,58).map(a=>{const c=Math.cos(a),R=round(r,c);return [R*Math.sin(a),round(y,c),-.03+R*c];})),(i)=>i<1?LINEN.map(v=>v*.6):LINEN,SPINE);}
// `isTail` says which points of the scan are its tails: the caller leaves those out.
export function cutCoat(d,isTail,look){
  const S=measure(d,isTail),C=new Cloth(S),D=new Cloth(S),c=new T.Color(look.tie).convertSRGBToLinear();({tunic,lounge}[look.cut]??((_,D)=>evening(D)))(C,D,[c.r,c.g,c.b]);return {cloth:C.n?C.geometry():null,trim:D.geometry()};
}
