// The garden front of Ashbourne: a great Jacobethan house of golden Bath stone, its terrace, walks and lawn.
// The front is one commissioned photograph, but not a flat one: elevation() cuts it into stones, each standing at its own
// depth, so windows sit back in their openings and cornices, pilasters and sills stand out and cast shade.
import {texture,random} from './decor.js';
import {common,rect} from './rooms3d.js';
const T=globalThis.THREE,PI=Math.PI;
// Loose quads and triangles, each turned to face its own normal, gathered by material. `at` moves the point where the
// offline light is measured, for a corner that lies hidden behind the next stone.
function mason(k){const G=new Map(),of=key=>{if(!G.has(key))G.set(key,{p:[],n:[],uv:[],i:[],at:[]});return G.get(key);};
  const quad=(key,P,N,UV,at=P)=>{const g=of(key),b=g.p.length/3,[A,B,C]=P,u=[0,1,2].map(i=>B[i]-A[i]),v=[0,1,2].map(i=>C[i]-A[i]),c=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],f=c[0]*N[0]+c[1]*N[1]+c[2]*N[2]>=0;for(let j=0;j<P.length;j++){g.p.push(...P[j]);g.n.push(...N);g.uv.push(...UV[j]);g.at.push(...at[j]);}for(let j=1;j<P.length-1;j++)g.i.push(b,...(f?[b+j,b+j+1]:[b+j+1,b+j]));};
  return {quad,lay(){for(const [key,g] of G){const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(g.p,3));q.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));q.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));q.setIndex(g.i);const from=k.groups.get(key)?.p.length??0;k.add(q,key);const to=k.groups.get(key);(to.at??=[]).push([from,g.at]);}G.clear();}};}
// ---- The photographed front ------------------------------------------------------------------
const M=.02548,PW=1304,PH=994,BASE=992,Y=p=>(BASE-p)*M,X=p=>(652-p)*M; // metres to a pixel; heights and distances from its axis
// Where a wall stands: `at` is the place of pixel column `from`, `along` the way columns run, `out` the way it faces.
// Stones are [x0,x1,y0,y1,depth,bend?] in pixels and metres; a later one lies over an earlier. `ends`: what closes each
// side: 'mitre' to turn a corner, a number for the depth it returns to, or null for nothing.
function elevation(m,{at,from,along,out},[x0,x1,y0,y1],stones,ends=[null,null],top=null){
  const cut=(a,b,q)=>{const s=[...new Set([a,b,...q.filter(v=>v>a&&v<b)])].sort((u,v)=>u-v),r=[];for(let i=0;i<s.length-1;i++){const n=Math.ceil((s[i+1]-s[i])/19);for(let j=0;j<n;j++)r.push(s[i]+(s[i+1]-s[i])*j/n);}return [...r,b];};
  const xs=cut(x0,x1,stones.flatMap(s=>[s[0],s[1],...(s[5]?.at??[])])),ys=cut(y0,y1,stones.flatMap(s=>[s[2],s[3]])),nx=xs.length-1,ny=ys.length-1;
  const cell=(i,j)=>{if(i<0||j<0||i>=nx||j>=ny)return null;const x=(xs[i]+xs[i+1])/2,y=(ys[j]+ys[j+1])/2;let s=null;for(const q of stones)if(x>q[0]&&x<q[1]&&y>q[2]&&y<q[3])s=q;return s;},depth=(s,p)=>s[4]+(s[5]?.by?.(p)??0);
  const grid=xs.slice(1).map((_,i)=>ys.slice(1).map((_,j)=>cell(i,j))),C=(i,j)=>grid[i]?.[j]??null;
  const P=(p,y,d)=>{const e=(p===x0&&ends[0]==='mitre'?-d:p===x1&&ends[1]==='mitre'?d:0)+(p-from)*M;return [at[0]+along[0]*e+out[0]*d,Y(y),at[1]+along[1]*e+out[1]*d];},uv=(p,y)=>[p/PW,1-y/PH];
  const side=[along[0],0,along[1]],face=[out[0],0,out[1]];
  // Neighbouring pieces at one depth are laid as one stone, up to about a metre by half; each laps the next by a hair, so no gap shows.
  const same=(s,t)=>s&&t&&s[6]!=='open'&&(s===t||!s[5]&&!t[5]&&!s[6]&&!t[6]&&s[4]===t[4]),bent=s=>s[5]&&s[5].by,laid=new Set(),L=.06;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const s=C(i,j);if(!s||s[6]==='open'||laid.has(i*4096+j))continue;let I=i,J=j;const wide=s[6]?1e3:bent(s)?0:42,high=s[6]?1e3:24;
    while(I+1<nx&&xs[I+2]-xs[i]<=wide&&same(s,C(I+1,j))&&!laid.has((I+1)*4096+j)&&(!s[6]||s===C(I+1,j)))I++;while(J+1<ny&&ys[J+2]-ys[j]<=high&&Array.from({length:I-i+1},(_,q)=>i+q).every(q=>same(s,C(q,J+1))&&!laid.has(q*4096+J+1)))J++;
    for(let q=i;q<=I;q++)for(let r=j;r<=J;r++)laid.add(q*4096+r);
    const [a,b,c,d]=[xs[i],xs[I+1],ys[j],ys[J+1]],e=(p,o)=>p===x0||p===x1?p:p+o,da=depth(s,a),db=depth(s,b),t=Math.hypot((b-a)*M,db-da),N=face.map((v,q)=>v*(b-a)*M/t-side[q]*(db-da)/t),[a1,b1,c1,d1]=[e(a,-L),e(b,L),c-L,d+L];
    m.quad(s[6]??'houseFront',[P(a1,d1,da),P(b1,d1,db),P(b1,c1,db),P(a1,c1,da)],N,s[6]?[[a,d],[b,d],[b,c],[a,c]].map(([p,y])=>[(p-s[0])/(s[1]-s[0]),(s[3]-y)*M/.36]):[uv(a1,d1),uv(b1,d1),uv(b1,c1),uv(a1,c1)],[[a,d,-1,1],[b,d,1,1],[b,c,1,-1],[a,c,-1,-1]].map(([p,y,u,v])=>{
      const ci=u<0?i:I,cj=v<0?j:J,over=t=>t&&t!==s&&depth(t,p)>depth(s,p)+.02,h=over(C(ci+u,cj)),w=over(C(ci,cj+v)),q=over(C(ci+u,cj+v)),dx=h||q?Math.min(.3*(b-a),5):0,dy=w||q?Math.min(.3*(d-c),6):0;return P(p-u*dx,y-v*dy,depth(s,p-u*dx));}));}
  const edges=new Map(),all=[];let put=null; // returns waiting to be joined with the next along the same arris
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const s=C(i,j);if(!s)continue;const [a,b,c,d]=[xs[i],xs[i+1],ys[j],ys[j+1]],da=depth(s,a),db=depth(s,b);
    // Returns: the edge of whichever stone stands forward, its photograph carried round the arris.
    const right=C(i+1,j),down=C(i,j+1),ret=(hi,p,q,d0,d1,N,vert)=>{const flat=vert||d0[0]===d1[0]&&d0[1]===d1[1],k=flat&&[hi,vert,vert?p[0]:q,d0,N].join(),w=k&&edges.get(k),[f,g]=vert?q:p;if(w&&w.to===f&&g-w.from<=26){w.to=g;return;}const n={hi,at:vert?p[0]:q,d0,d1,N,vert,from:f,to:g};edges.set(k||'b'+edges.size,n);all.push(n);},lay=({hi,at,d0,d1,N,vert,from,to})=>{const p=vert?[at]:[from,to],q=vert?[from,to]:at;if(Math.abs(d0[0]-d0[1])+Math.abs(d1[0]-d1[1])<.004)return;const w=v=>vert?uv(p[0]+hi*v/M*.7,0)[0]:0;
      if(vert)m.quad('houseFront',[P(p[0],q[0],d0[0]),P(p[0],q[1],d0[0]),P(p[0],q[1],d0[1]),P(p[0],q[0],d0[1])],N,[[w(0),1-q[0]/PH],[w(0),1-q[1]/PH],[w(d0[0]-d0[1]),1-q[1]/PH],[w(d0[0]-d0[1]),1-q[0]/PH]]);
      else m.quad('houseFront',[P(p[0],q,d0[0]),P(p[1],q,d1[0]),P(p[1],q,d1[1]),P(p[0],q,d0[1])],N,[uv(p[0],q+hi),uv(p[1],q+hi),uv(p[1],q+hi+hi*(d1[0]-d1[1])/M*.7),uv(p[0],q+hi+hi*(d0[0]-d0[1])/M*.7)]);};
    put=lay;const beside=(o,p,sign)=>{const u=depth(s,p),v=typeof o==='number'?o:depth(o,p);if(u>v)ret(-sign,[p],[c,d],[u,v],[u,v],side.map(q=>q*sign),true);else if(typeof o!=='number')ret(sign,[p],[c,d],[v,u],[v,u],side.map(q=>-q*sign),true);};
    if(right)beside(right,b,1);else if(i===nx-1&&typeof ends[1]==='number')beside(ends[1],b,1);if(i===0&&typeof ends[0]==='number')beside(ends[0],a,-1);
    if(down){const u=[da,db],v=[depth(down,a),depth(down,b)],f=u[0]+u[1]>v[0]+v[1];ret(f?-1:1,[a,b],d,f?[u[0],v[0]]:[v[0],u[0]],f?[u[1],v[1]]:[v[1],u[1]],[0,f?-1:1,0],false);}
    if(j===0&&top!==null)ret(1,[a,b],c,[da,top],[db,top],[0,1,0],false);}
  for(const e of all)put(e);
}
const run=(x0,x1,y0,y1,d,...more)=>[x0,x1,y0,y1,d,...more];
// A mullioned window: a moulded surround, a stone grid set back inside it, and leaded glass behind that.
function lights(cols,rows,b=0,bend,margin=10,deep=.24){const x0=cols[0][0],x1=cols.at(-1)[1],y0=rows[0][0],y1=rows.at(-1)[1];
  return [run(x0-margin,x1+margin,y0-10,y1+2,b+.05,bend),run(x0-margin+1,x1+margin-1,y0-10,y0-6,b+.13,bend),run(x0-3,x1+3,y0-3,y1+1,b-.02,bend),run(x0,x1,y0,y1,b-.10,bend),...rows.flatMap(([c,d])=>cols.map(([p,q],i)=>run(p,q,c,d,b-deep,bend,cols.length>2&&(i===0||i===cols.length-1)?'leadsPale':'leads'))),run(x0-margin-1,x1+margin+1,y1+2,y1+6,b+.15,bend)];}
const course=(x0,x1,y,b,bend)=>[run(x0,x1,y,y+4,b+.25,bend),run(x0,x1,y+4,y+7,b+.17,bend),run(x0,x1,y+7,y+9,b+.09,bend)];
const pier=(x0,x1,cap,foot,end,b=0)=>[run(x0,x1,cap,end,b+.12),run(x0-2,x1+2,cap,cap+11,b+.18),run(x0-2,x1+2,foot,foot+7,b+.19),run(x0-1,x1+1,foot+7,end,b+.15)];
const WING=[run(212,542,480,992,0),
  ...[[254,267],[371,385],[491,504]].flatMap(([a],i)=>{const cols=[[[254,267],[273,286],[292,305]],[[371,385],[390,404],[409,423]],[[491,504],[510,524]]][i];return [...lights(cols,[[528,553],[560,605]]),...lights(cols,[[673,701],[707,757]]),...lights(cols,[[832,861],[868,930]])];}),
  run(212,542,965,969,.12),run(212,542,969,992,.08),run(269,290,970,983,-.10),run(386,408,970,983,-.10),run(497,517,970,983,-.10),
  ...[[329,345],[448,463]].flatMap(([a,b])=>[...pier(a,b,520,602,641),...pier(a,b,668,755,797),...pier(a,b,824,929,965),run(a,b,503,520,.06),run(a,b,650,668,.06),run(a,b,806,824,.06),run(a-6,b+6,965,970,.24),run(a-5,b+5,970,992,.20)]),
  ...course(212,542,495,0),...course(212,542,641,0),...course(212,542,797,0)];
const TOWER=[run(14,212,323,992,0),
  ...[[[356,384],[389,437]],[[510,538],[544,591]],[[661,690],[695,748]],[[826,857],[862,928]]].flatMap(r=>lights([[83,98],[104,121],[126,142]],r,0,undefined,9)),
  run(14,212,962,969,.17),run(14,212,969,992,.13),run(102,122,970,983,-.08),
  ...[[349,437,476],[501,588,628],[655,746,788],[819,927,962]].flatMap(([cap,foot,end])=>[[14,48],[176,212]].flatMap(([a,b])=>[run(a,b,cap-16,end,.05),...(a<100?[[15,28],[32,47]]:[[178,191],[197,211]]).flatMap(([p,q])=>[run(p,q,cap,end,.13),run(p,q,cap,cap+9,.20),run(p,q,foot,foot+8,.20),run(p,q,foot+8,end,.16)])])),
  ...course(14,212,323,0),...course(14,212,476,0),...course(14,212,628,0),...course(14,212,788,0)];
const ramp=(a,b,h)=>({at:[a,a+20,b-20,b],by:p=>h*Math.max(0,Math.min(1,(p-a)/20,(b-p)/20))}),ORIEL=ramp(594,708,.50);
const DOOR={c:651,r:30,spring:868,sill:972,box:[606,696,826,972],deep:.46};
const CENTRE=(()=>{const B=.75,Q=B+.34;return [run(542,762,497,992,B),
  ...[[554,572],[731,748]].flatMap(([a,b])=>[...pier(a,b,518,602,641,B),...pier(a,b,665,744,755,B)]),...course(542,762,495,B),...course(542,762,641,B),
  run(594,708,500,790,B,ORIEL),...[[[521,548],[554,598]],[[668,697],[703,752]]].flatMap(r=>[...lights([[625,639],[643,658],[663,677]],r,B,ORIEL,9,.20),...[[604,611],[691,698]].flatMap(([a,b])=>r.map(([c,d])=>run(a,b,c+3,d,B-.14,ORIEL,'leads')))]),...course(594,708,495,B,ORIEL),...course(594,708,637,B,ORIEL),
  // The porch, and the balcony over it.
  run(544,758,755,992,Q),run(544,758,753,758,Q+.10),...course(542,760,788,Q),run(544,758,816,820,Q+.05),run(544,758,962,969,Q+.05),
  ...[[549,564],[591,604],[697,711],[737,752]].flatMap(([a,b])=>[run(a,b,758,788,Q+.09),run(a,b,797,824,Q+.09),run(a,b,832,930,Q+.12),run(a-1,b+1,822,832,Q+.19),run(a-2,b+2,926,939,Q+.18),run(a-1,b+1,939,965,Q+.15),run(a-4,b+4,965,992,Q+.22)]),
  ...[[571,584],[717,730]].map(([a,b])=>run(a,b,869,918,Q-.16,undefined,'leads')),run(DOOR.box[0],DOOR.box[1],DOOR.box[2],992,Q,undefined,'open')];})();
function house(k,z){
  const m=mason(k),PQ=.75+.34;
  k.mats.set('leads',{map:leading(),color:[.62,.68,.74],bounce:[.05,.06,.07],rough:.05,f0:.13,relief:.10,mirror:true});k.mats.set('leadsPale',{map:leading(),color:[2.5,2.4,2.1],bounce:[.12,.12,.11],rough:.06,f0:.12,relief:.10,mirror:true});
  for(const s of [1,-1]){ // the photograph's better half serves both, mirrored
    elevation(m,{at:[0,z],from:652,along:[-s,0],out:[0,-1]},[212,542,480,992],WING);
    const f=z-1.5,outer=s*X(14),inner=s*X(212);elevation(m,{at:[outer,f],from:14,along:[-s,0],out:[0,-1]},[14,212,323,992],TOWER,['mitre','mitre'],0);
    elevation(m,{at:[outer,f],from:14,along:[0,1],out:[s,0]},[14,212,323,992],TOWER,['mitre',null],0);elevation(m,{at:[inner,f],from:14,along:[0,1],out:[-s,0]},[14,212,323,480],TOWER,['mitre',null],0);elevation(m,{at:[inner,f],from:14,along:[0,1],out:[-s,0]},[14,73,480,992],TOWER,['mitre',null]);}
  elevation(m,{at:[0,z],from:652,along:[-1,0],out:[0,-1]},[542,762,497,992],CENTRE,[0,0]);
  // The doorway: an arch cut through the porch, with the door set back in it.
  {const {c,r,spring,sill,box:[x0,x1,y0,y1],deep}=DOOR,W=p=>X(p),d=z-PQ,arc=Array.from({length:25},(_,i)=>{const a=PI*i/24;return [c-r*Math.cos(a),spring-r*Math.sin(a)];}),y0_=Y(sill),line=[[c-r,sill],...arc,[c+r,sill]],U=([p,y])=>[p/PW,1-y/PH],at=([p,y],e=0)=>[W(p),Y(y),d+e],rim=([p,y])=>y>=spring?[p<c?x0:x1,y]:(()=>{const a=p-c,b=y-spring,t=Math.min(Math.abs(a)>1e-6?(x1-c)/Math.abs(a):1e9,(spring-y0)/Math.max(1e-6,-b));return [c+a*t,spring+b*t];})();
    for(let i=0;i<line.length-1;i++){const [a,b]=[line[i],line[i+1]],[p,q]=[rim(a),rim(b)],n=[(a[0]+b[0])/2-c,Math.min(0,(a[1]+b[1])/2-spring)],l=Math.hypot(...n);
      for(const [t,o] of [[0,.4],[.4,1]]){const mix=(u,v,s)=>[u[0]+(v[0]-u[0])*s,u[1]+(v[1]-u[1])*s],Q=[mix(a,p,t),mix(b,q,t),mix(b,q,o),mix(a,p,o)];m.quad('houseFront',Q.map(v=>at(v)),[0,0,-1],Q.map(U));}
      const corner=i<line.length-2&&p[0]!==q[0]&&p[1]!==q[1];if(corner){const e=[p[1]===y0?q[0]:p[0],y0];m.quad('houseFront',[at(p),at(q),at(e)],[0,0,-1],[p,q,e].map(U));}
      const steps=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])*M/.5));for(let j=0;j<steps;j++){const g=v=>[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v],A=g(j/steps),B=g((j+1)/steps);m.quad('ashlar',[at(A),at(B),at(B,deep),at(A,deep)],[n[0]/l,n[1]/l,0],[[i*.4+j,0],[i*.4+j+.6,0],[i*.4+j+.6,.5],[i*.4+j,.5]]);}}
    for(const [p,q] of [[x0-.1,c-r],[c+r,x1+.1]])m.quad('houseFront',[[p,sill],[q,sill],[q,992],[p,992]].map(v=>at(v)),[0,0,-1],[[p,sill],[q,sill],[q,992],[p,992]].map(U));m.lay();
    for(const s of [-1,1])k.box(W(c+s*35.5),y0_+.11,d-.04,.27,.22,.12,'ashlar');
    const curve=(R,o)=>new T.CatmullRomCurve3([[c-R,sill-5],...Array.from({length:17},(_,i)=>{const a=PI*i/16;return [c-R*Math.cos(a),spring-R*Math.sin(a)];}),[c+R,sill-5]].map(([p,y])=>new T.Vector3(W(p),Y(y),d-o)),false,'catmullrom',.1);
    for(const [R,o,t] of [[r+1.6,.012,.036],[r+4.6,.022,.028],[r+7.4,.006,.020]])k.add(new T.TubeGeometry(curve(R,o),54,t,7),'ashlar');k.box(W(c),Y(833),d-.03,.24,.30,.14,'ashlar');
    // Two leaves of old oak, glazed above.
    const e=d+deep,cx=W(c),y=Y(sill),R=r*M,sh=new T.Shape();sh.moveTo(-R,0);sh.lineTo(R,0);sh.lineTo(R,Y(spring)-y);sh.absarc(0,Y(spring)-y,R,0,PI,false);sh.lineTo(-R,0);k.add(new T.ShapeGeometry(sh,20),'oakDark',cx,y,e-.02,1,1,1,0,PI);
    for(const s of [-1,1]){const B=(a,h,o,w,H,t,key='oakDark')=>k.box(cx+s*a,y+h,e-.02-o,w,H,t,key,0,.9);B(.045,1.55,.03,.07,3.05,.07);B(R-.05,1.35,.03,.10,2.7,.07);for(const [h,H] of [[.12,.24],[1.02,.16],[2.48,.12]])B(R/2,h,.025,R-.1,H,.06);B(R/2,.57,.02,R-.26,.60,.045,'oak');k.add(new T.PlaneGeometry(R-.2,1.32),'leads',cx+s*R/2,y+1.76,e-.035,1,1,1,0,PI,0,[2,3.6]);for(let i=0;i<4;i++)k.box(cx+s*R/2,y+1.25+i*.33,e-.05,R-.2,.022,.03,'oakDark');
      k.ball(cx+s*.09,y+1.06,e-.12,.034,.034,.034,'brass');k.box(cx+s*.09,y+1.06,e-.062,.05,.20,.012,'brass');k.add(k.unit.ring,'brass',cx+s*.30,y+1.02,e-.075,.055,.055,.055);
      // A lantern on an iron bracket either side.
      const lx=W(c+s*53),lz=d-.50,ly=2.95;k.box(lx,ly+.42,d-.32,.022,.022,.46,'iron');k.box(lx,ly+.24,d-.135,.05,.42,.03,'iron');k.lathe(lx,ly-.06,lz,[[.004,-.05],[.03,0],[.085,.02],[.09,.04]],'iron',6);k.lathe(lx,ly-.02,lz,[[.075,0],[.115,.30]],'glass',6,1,false);for(let i=0;i<6;i++){const a=i/6*PI*2;k.box(lx+Math.sin(a)*.096,ly+.13,lz+Math.cos(a)*.096,.012,.31,.012,'iron');}k.lathe(lx,ly+.28,lz,[[.13,0],[.12,.02],[.05,.11],[.03,.13],[.045,.16],[.004,.20]],'iron',6);k.cyl(lx,ly+.06,lz,.02,.14,'wax');}
    k.box(cx,y-.01,d+deep/2,R*2+.02,.04,deep+.1,'dressed',0,1);for(let i=0;i<3;i++)k.soft(cx,y-(i+.5)*y/3-.02,d+.10-i*.17,1.72+i*.62,y/3+.04,.62+i*.34,'dressed',0,.018);}
  // Balustrades and turrets cut out against the sky, each doubled so that it has a thickness.
  const card=(x0,x1,y0,y1,at,ry,flip=1)=>{const w=(x1-x0)*M,h=(y1-y0)*M,g=new T.PlaneGeometry(w,h,Math.ceil(w/.9),Math.ceil(h/.9)),q=g.attributes.uv;for(let i=0;i<q.count;i++){const u=flip>0?q.getX(i):1-q.getX(i);q.setXY(i,(x0+(x1-x0)*u)/PW,1-(y1+(y0-y1)*q.getY(i))/PH);}k.add(g,'houseTop',...at,1,1,1,0,ry);};
  for(const s of [1,-1])for(const [d,e] of [[0,0],[.26,0]])card(212,542,365,496,[s*(X(212)+X(542))/2,(Y(365)+Y(496))/2,z-.04+d],PI,s);
  for(const d of [0,.26])card(542,762,430,497,[0,(Y(430)+Y(497))/2,z-.80+d],PI);
  const w=198*M,h=(Y(170)+Y(325))/2;for(const s of [1,-1]){const cx=s*X(113),cz=z-1.5+w/2;for(const t of [w/2+.02,w/2-.26]){card(14,212,170,325,[cx,h,cz-t],PI,s);card(14,212,170,325,[cx,h,cz+t],0,s);for(const e of [-1,1])card(14,212,170,325,[cx+e*t,h,cz],e*PI/2,s);}k.box(cx,Y(325)-.45,cz,w-.1,.3,w-.1,'stone',0,2);}
  // The great tower behind.
  {const W=218*M,cz=z+7+W/2,rows=[[2,240],[240,470]];for(const [ry,dx,dz] of [[PI,0,-1],[-PI/2,-1,0],[PI/2,1,0],[0,0,1]])for(const [a,b] of rows)card(542,760,a,b,[X(651)+dx*W/2,(Y(a)+Y(b))/2,cz+dz*W/2],ry);for(const y of [242,360])for(const [a,b] of [[.30,0],[.18,.16]])k.box(X(651),Y(y)-b,cz,W+a,.16,W+a,'ashlar',0,1.4);}
  // Chimney stacks: clustered octagonal shafts on a common base, as the Tudors built them.
  for(const s of [-1,1])for(const [x,d] of [[4.6,3.6],[8.6,4.4]]){const y=12.7;k.box(s*x,y+.7,z+d,1.9,1.8,.9,'stone',0,1.7);k.box(s*x,y+1.66,z+d,2.05,.14,1.05,'dressed',0,1);for(const q of [-.56,0,.56])k.lathe(s*x+q,y+1.7,z+d,[[.27,0],[.27,.16],[.20,.24],[.20,2.0],[.24,2.06],[.24,2.14],[.29,2.20],[.29,2.36],[.22,2.38],[.17,2.36],[.17,2.2]],'stone',8,1,false,[2,2]);}
  // Lead downpipes in the angles, with their hopper heads.
  for(const s of [-1,1]){const x=s*(X(212)-.32);for(const [a,b] of [[.1,Y(804)],[Y(796),Y(648)],[Y(640),Y(503)]]){k.add(k.unit.rod,'leadpipe',x,(a+b)/2,z-.16,.055,b-a,.055);for(const y of [a+.5,b-.35])k.box(x,y,z-.10,.17,.07,.16,'leadpipe');}k.box(x,Y(509),z-.17,.34,.32,.24,'leadpipe');}
  k.box(0,12.6,z+9.2,25.6,.4,18,'stone',0,2.4);k.box(0,6.3,z+17.6,26,12.6,.4,'stone',0,2.4);
}
const leading=()=>{const t=texture((g,w,h)=>{const q=[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]],c=w/3;q.forEach(([x,y],i)=>{const v=[52,44,58,40,54,47,56,43,50][i];g.fillStyle=`rgb(${v},${v+5},${v+8})`;g.fillRect(x*c,y*c,c,c);});g.strokeStyle='#15171a';g.lineWidth=w*.035;for(let i=0;i<=3;i++){g.beginPath();g.moveTo(i*c,0);g.lineTo(i*c,h);g.moveTo(0,i*c);g.lineTo(w,i*c);g.stroke();}},192,192);t.encoding=T.LinearEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;};
// A spray of creeper: three-lobed leaves, the lower ones in the shade of those above.
const creeper=()=>{const t=texture((g,w,h)=>{const R=random(1660);g.fillStyle='rgba(46,66,28,.02)';g.fillRect(0,0,w,h);for(let i=0;i<190;i++){const d=i/190,a=R()*PI*2,q=Math.sqrt(R())*w*.40,l=w*(.050+.026*R()),v=.42+.75*d;g.save();g.translate(w/2+Math.cos(a)*q,h/2+Math.sin(a)*q);g.rotate((R()-.5)*1.5);g.shadowColor='rgba(8,14,4,.7)';g.shadowBlur=w*.008;g.shadowOffsetY=w*.006;const warm=R()<.035?1.5:1;g.fillStyle=`rgb(${(74+R()*26)*v*warm|0},${(104+R()*24)*v/Math.sqrt(warm)|0},${(42+R()*14)*v|0})`;
    g.beginPath();g.moveTo(0,-l*.55);g.quadraticCurveTo(l*.45,-l*1.0,l*1.0,-l*.35);g.quadraticCurveTo(l*.62,-l*.02,l*.46,l*.22);g.quadraticCurveTo(l*.30,l*.75,0,l*1.25);g.quadraticCurveTo(-l*.30,l*.75,-l*.46,l*.22);g.quadraticCurveTo(-l*.62,-l*.02,-l*1.0,-l*.35);g.quadraticCurveTo(-l*.45,-l*1.0,0,-l*.55);g.fill();g.shadowColor='transparent';g.strokeStyle=`rgba(190,205,130,${.20+.2*d})`;g.lineWidth=w*.002;g.beginPath();g.moveTo(0,-l*.5);g.lineTo(0,l*1.0);g.moveTo(0,-l*.45);g.lineTo(l*.75,-l*.3);g.moveTo(0,-l*.45);g.lineTo(-l*.75,-l*.3);g.stroke();g.restore();}},512,512);t.encoding=T.LinearEncoding;return t;};
// ---- Walks and lawn --------------------------------------------------------------------------
// One broad gravel walk from the terrace steps, opening into a round about the fountain, with arms to the two statues.
export const WALK={half:1.8,z:-13,ring:3.5,arm:.9,reach:7.1};
const GRASS=-.52,GRAVEL=-.565;
// How far the gravel reaches from the axis at each z. The arms make it jump, so those rows are given twice.
function reach(z,inArm){const {half,ring,arm,reach:R}=WALK,d=z-WALK.z,round=Math.sqrt(Math.max(0,ring*ring-d*d));return inArm&&Math.abs(d)<=arm+1e-6?R:Math.max(half,round);}
function rows(z0,z1,step){const {z,arm,ring}=WALK,far=z1,q=[];const span=(a,b,s,inArm)=>{const n=Math.max(1,Math.ceil((a-b)/s));for(let i=0;i<=n;i++){const v=a+(b-a)*i/n;q.push([v,reach(v,inArm)]);}};const e=Math.sqrt(ring*ring-WALK.half**2),bend=(a,b)=>{const u=Math.asin(a/ring),v=Math.asin(b/ring),n=9;for(let i=0;i<=n;i++){const d=ring*Math.sin(u+(v-u)*i/n);q.push([z+d,Math.max(WALK.half,Math.sqrt(ring*ring-d*d))]);}};span(z0,z+e,step,false);bend(e,arm);span(z+arm,z-arm,.45,true);bend(-arm,-e);span(z-e,-34,step,false);span(-34,far,2.2,false);return q;}
function grounds(k){
  const m=mason(k),R=rows(-3.95,-60,.85);
  for(const s of [-1,1]){
    // Lawn: rows of quads that begin exactly at the edge of the gravel and open out towards the trees.
    const at=t=>t**2.1,n=15;for(let i=0;i<R.length-1;i++){const [z0,e0]=R[i],[z1,e1]=R[i+1];if(z0-z1<1e-4)continue;for(let j=0;j<n;j++){const x=(e,t)=>s*(e+.11+(46-e-.11)*at(t)),P=[[x(e0,j/n),GRASS,z0],[x(e0,(j+1)/n),GRASS,z0],[x(e1,(j+1)/n),GRASS,z1],[x(e1,j/n),GRASS,z1]];m.quad('lawn',P,[0,1,0],P.map(p=>[p[0]/1.6,-p[2]/1.6]));}
      for(let j=0;j<3;j++){const x=(e,t)=>s*(e+.06)*t,P=[[x(e0,j/3),GRAVEL,z0],[x(e0,(j+1)/3),GRAVEL,z0],[x(e1,(j+1)/3),GRAVEL,z1],[x(e1,j/3),GRAVEL,z1]];m.quad('gravelW',P,[0,1,0],P.map(p=>[p[0]/1.3,-p[2]/1.3]));}}
    for(const [x0,x1,z0,z1,q] of [[1.8,46,-3.95,-3.2,4],[17,46,-3.2,24,3]])k.sheet('floor',GRASS,Math.min(s*x0,s*x1),Math.max(s*x0,s*x1),z0,z1,'lawn',1.6,q);
    // Kerb: long stones set on edge along the walk, none quite level with the next.
    const line=[];for(const [z,e] of R)if(z>-52)line.push([s*(e+.055),z]);
    for(let i=0;i<line.length-1;i++){const [a,b]=[line[i],line[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.02)continue;const c=Math.max(1,Math.round(L/.85));for(let j=0;j<c;j++){const t=(j+.5)/c,w=L/c-.012,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;k.box(x,-.555+(k.rng()-.5)*.010,z,.11,.11,w,'kerb',Math.atan2(b[0]-a[0],b[1]-a[1])+(k.rng()-.5)*.012,.8);}}
    // Grass leaning over the kerb, thickest where one stands.
    const blades=(x,z,h)=>{const a=k.rng()*PI*2,c=Math.cos(a)*.007,q=Math.sin(a)*.007,l=(k.rng()-.6)*.06,u=(k.rng()-.5)*.04;m.quad('blade',[[x-c,GRASS-.005,z-q],[x+c,GRASS-.005,z+q],[x-s*Math.max(0,-l)+u,GRASS+h,z+l*.6]],[-s*.2,.97,.1],[[0,0],[1,0],[.5,1]]);};
    for(let i=0;i<line.length-1;i++){const [a,b]=[line[i],line[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(a[1]<-36)break;for(let j=0;j<L*34;j++){const t=k.rng(),o=.055+.09*k.rng()**2,nx=(b[1]-a[1])/L*-s,nz=(b[0]-a[0])/L*s;blades(a[0]+(b[0]-a[0])*t+nx*o*s*s,a[1]+(b[1]-a[1])*t+nz*o,.035+.045*k.rng());}}
  }
  m.lay();
}
// Clipped hedge: a box with softened shoulders, uneven as shears leave it, and leaves breaking its edges.
function hedge(k,x,y,z,w,h,d,key='box',leaves=0){
  const D=[w,h,d],r=.09,n=D.map(v=>Math.max(3,Math.min(44,Math.round(v/.24)+2))),g=new T.BoxGeometry(1,1,1,...n),p=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv,at=(t,a)=>{const i=Math.round((t+.5)*n[a]),L=D[a]/2;return i===0?-L:i===n[a]?L:i===1?-L+r:i===n[a]-1?L-r:-L+r+(D[a]-2*r)*(i-1)/(n[a]-2);};
  const wave=(a,b,c)=>Math.sin(a*5.1+c*2.3)*Math.sin(c*4.3+b*3.7)*.5+Math.sin(a*13.7+b*9.1)*Math.sin(c*12.1+a*3.0)*.5;
  for(let i=0;i<p.count;i++){const q=[at(p.getX(i),0),at(p.getY(i),1),at(p.getZ(i),2)],c=q.map((v,a)=>Math.max(-D[a]/2+r,Math.min(D[a]/2-r,v))),o=q.map((v,a)=>v-c[a]),l=Math.hypot(...o)||1,u=o.map(v=>v/l),e=r+.022*wave(x+q[0],y+q[1],z+q[2]),f=[N.getX(i),N.getY(i),N.getZ(i)].map(Math.abs);p.setXYZ(i,...c.map((v,a)=>v+u[a]*e));N.setXYZ(i,...u);uv.setXY(i,(f[0]>.5?z+q[2]:x+q[0])/.7,(f[1]>.5?z+q[2]:y+q[1])/.7);}
  k.add(g,key,x,y,z);if(!leaves)return;
  const m=mason(k),R=k.rng,count=Math.round((2*(w+d)*h+w*d)*leaves);for(let i=0;i<count;i++){const top=R()<.6,s=R()<w/(w+d),e=R()<.5?-1:1,P=[(R()-.5)*w,top?h/2-.01-.05*R()*R():(R()-.5)*h,(R()-.5)*d];let u=[0,1,0];if(!top||R()<.5){if(s){P[2]=e*d/2;u=[0,.5,e*.8];}else{P[0]=e*w/2;u=[e*.8,.5,0];}}const a=R()*PI*2,l=.028+.022*R(),A=[Math.cos(a)*l,(R()-.2)*l,Math.sin(a)*l],B=[-Math.sin(a)*l*.45,(R()-.5)*l*.5,Math.cos(a)*l*.45],c=[x+P[0]+u[0]*.012,y+P[1]+u[1]*.012,z+P[2]+u[2]*.012];
    m.quad(key+'Leaf',[c,c.map((v,j)=>v+A[j]*.5+B[j]),c.map((v,j)=>v+A[j]*.9-B[j]*.6)],u,[[0,0],[1,0],[1,1]]);}
  m.lay();
}
export function terrace(k){
  common(k,false);k.photo('lawn','lawn',{tint:[.84,.73,.80],avg:'#55702f',rough:1,relief:1.6,mown:1.15});k.photo('yew','hedge',{tint:[.50,.58,.38],avg:'#2c3d1c',rough:1,relief:3});k.photo('box','hedge',{tint:[.78,.84,.52],avg:'#3f5526',rough:1,relief:3});k.flat('boxLeaf','#4c6a2a',{rough:.7,double:true,cast:false,cut:.1});k.flat('yewLeaf','#3a5225',{rough:.8,double:true,cast:false,cut:.1});k.flat('blade','#5f7c33',{rough:.9,double:true,cast:false,cut:.1});k.flat('leadpipe','#4a4c4e',{rough:.6,f0:.08});
  k.photo('gravelW','gravelV',{tint:[.80,.69,.53],avg:'#a08a68',rough:.95,relief:2.6,walk:WALK});k.dyed('earth','gravelV','#1f140c','#5d4128',{avg:'#3f2b1a',rough:1,relief:3});k.photo('kerb','limestone',{tint:[.74,.70,.60],avg:'#9a8e78',rough:.9,relief:2});k.mats.set('creeper',{map:creeper(),color:[1,1,1],bounce:[.05,.09,.03],rough:.75,relief:.5,cut:.45,double:true,cast:false});k.dyed('ashlar','limestone','#8a6c3c','#d3b47c',{avg:'#b79a63',rough:.8,relief:1.6});
  k.floor(-17,17,-3.2,3.4,'flags',1.7);grounds(k);
  // Balustrade, returned along both ends of the terrace.
  const rail=(x0,z0,x1,z1,posts)=>{const along=Math.abs(x1-x0)>.1,L=Math.hypot(x1-x0,z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2,B=(y,h,t,key,tile,o=0)=>along?k.box(cx,y,cz-o,L,h,t,key,0,tile):k.box(cx+Math.sign(cx)*o,y,cz,t,h,L,key,0,tile);B(.08,.16,.36,'dressed',1);B(.845,.05,.30,'dressed',1);B(.90,.07,.40,'dressed',1);B(.95,.03,.34,'dressed',1);B(-.28,.56,.10,'stone',1.6,.20);B(-.02,.08,.18,'dressed',1,.24);
    for(let t=.35;t<L-.2;t+=.27)k.lathe(x0+(x1-x0)*t/L,.15,z0+(z1-z0)*t/L,[[.075,0],[.078,.04],[.04,.09],[.050,.13],[.092,.27],[.072,.36],[.042,.47],[.040,.52],[.068,.58],[.075,.68]],'dressed',10,1,Math.abs(x0+(x1-x0)*t/L)<8);
    for(let i=0;i<=posts;i++){const x=x0+(x1-x0)*i/posts,z=z0+(z1-z0)*i/posts;k.box(x,.47,z,.46,.94,.50,'stone',0,1.6);k.box(x,.08,z,.56,.16,.60,'dressed',0,1);k.box(x,.955,z,.54,.05,.58,'dressed',0,1);k.box(x,1.0,z,.62,.06,.66,'dressed',0,1);for(const e of [-1,1])k.box(x,.52,z+e*.255,.28,.50,.012,'dressed',0,1);}};
  for(const s of [-1,1]){rail(s*1.9,-3.05,s*17,-3.05,5);rail(s*17,-3.05,s*17,1.7,2);}
  for(const x of [-1.9,1.9,-7.94,7.94,-13.98,13.98])k.sprite('urnGeranium',x,1.03,-3.05,1.18,{flip:x>0,shade:0});
  // Steps down to the walk, between low cheek walls.
  for(let i=0;i<3;i++)k.soft(0,-.096-i*.18,-3.36-i*.30,3.4,.18,.44,'dressed',0,.016);for(const s of [-1,1]){k.box(s*1.88,-.30,-3.78,.34,.62,1.10,'stone',0,1.4);k.box(s*1.88,.03,-3.80,.44,.07,1.20,'dressed',0,1);k.ball(s*1.88,.22,-4.12,.16,.16,.16,'dressed');k.lathe(s*1.88,.06,-4.12,[[.12,0],[.06,.03],[.06,.06]],'dressed',14);}
  const H=(x,y,z,w,h,d,key='box',l=60)=>hedge(k,x,y,z,w,h,d,key,l);
  for(const s of [-1,1]){
    // Box-edged beds of roses and delphiniums, dug earth showing between them.
    for(const z of [-5.4,-9.2])H(s*4.0,-.27,z,3.3,.50,.34);for(const x of [2.5,5.5])H(s*x,-.276,-7.3,.34,.50,3.7);k.sheet('floor',GRASS+.03,Math.min(s*2.6,s*5.4),Math.max(s*2.6,s*5.4),-9.1,-5.5,'earth',.9,.6);
    [[2.75,-5.4],[2.75,-9.2],[4.55,-11.0],[4.55,-15.0],[2.85,-18.2]].forEach(([x,z],i)=>k.sprite(i%2?'topiarySpiral':'topiaryCone',s*x,GRASS-.02,z,2.7,{flip:s>0}));for(const [x,z] of [[2.5,-4.6],[5.6,-4.6],[5.6,-10],[2.55,-10]])k.sprite('topiaryBall',s*x,GRASS-.02,z,.95,{flip:x>3});
    H(s*10.8,.62,-11.2,1.0,2.35,15.2,'yew',9);k.sprite('topiaryBall',s*10.8,-.54,-19.4,1.7,{flip:s>0});k.sprite('topiaryBall',s*10.8,1.60,-18.3,.8,{shade:0});
    for(let r=0;r<3;r++)for(let q=0;q<3;q++)k.sprite((r+q)%2?'flowerBed':'roseBush',s*(3.15+q*.92),-.50,-6.05-r*1.25+(q%2)*.3,(r+q)%2?1.15:.92,{flip:(r+q)%3===0,shade:.6});
    // Statues close the two arms of the walk.
    k.box(s*7.75,-.44,-13,1.15,.22,1.15,'dressed',0,1);k.box(s*7.75,-.05,-13,.86,.66,.86,'stone',0,1.6);k.box(s*7.75,.31,-13,1.02,.08,1.02,'dressed',0,1);k.sprite('statue',s*7.75,.30,-13,2.3,{flip:s>0,shade:0,tint:[.80,.76,.66]});
    for(let i=0;i<7;i++)k.sprite(i%2?'roseBush':'flowerBed',s*9.6,-.54,-5-i*2.1,i%2?1.35:1.6,{flip:i%3===0,shade:.6});k.sheet('floor',GRASS+.02,Math.min(s*8.9,s*10.4),Math.max(s*8.9,s*10.4),-18.6,-4.0,'earth',.9,.8);
    // Virginia creeper in the angles of the towers: single leaves, thinning as it climbs.
    const creep=(x,z,w,top,n)=>{const L=mason(k),R=k.rng;for(let i=0;i<n;i++){const t=((i+R())/n)**1.15,h=.80-.30*t,a=(R()+R()-1)*w*.5*(1.1-.75*t)+Math.sin(t*7+x)*.10,y=.24+t*top,q=(R()-.5)*1.1,c=Math.cos(q)*h/2,n_=Math.sin(q)*h/2,o=z-.05-.09*R()*(1.2-t),f=R()<.5?0:1,tilt=.05+.05*R();
        L.quad('creeper',[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+a+u*c-v*n_,Math.max(.01,y+u*n_+v*c),o-tilt*-v*.6]),[(R()-.5)*.6,.35,-.85],[[f,0],[1-f,0],[1-f,1],[f,1]],Array(4).fill([x+a,y,o-.10]));}L.lay();};
    creep(s*X(238),3.36,1.35,7.2,95);creep(s*X(62),1.86,1.25,4.4,60);}
  // The fountain.
  k.lathe(0,GRAVEL,WALK.z,[[1.86,0],[1.86,.07],[1.74,.10],[1.70,.36],[1.80,.41],[1.80,.47],[1.52,.47],[1.50,.12],[.26,.12],[.22,.30],[.30,.38],[.16,.52],[.20,.95],[.75,1.20],[.82,1.27],[.80,1.31],[.12,1.22],[.10,1.60],[.14,1.68],[.38,1.86],[.40,1.90],[.03,1.88]],'dressed',44);k.flat('water','#16241f',{rough:.02,f0:.10,mirror:true});k.cyl(0,GRAVEL+.34,WALK.z,1.51,.01,'water');k.cyl(0,.70,WALK.z,.72,.01,'water');
  // Parkland trees, each a photograph, framing the view down to the lake.
  for(const [n,x,z,h] of [['treeOak',-20,-31,14],['treeCedar',17,-26,15],['treeLime',-23,-33,17],['treeBeech',25,-36,16],['treeChestnut',-13,-46,14],['treePine',14.5,-44,17],['treeCedar',-36,-30,17],['treeOak',38,-27,15],['treeBeech',-31,-52,16],['treeLime',30,-54,17],['treeChestnut',-24,-8,13],['treeOak',26,-9,13],['treeCedar',-25,9,17],['treeBeech',26,8,16],['treeLime',-33,16,19],['treeChestnut',35,14,18],['treePine',-20,22,21],['treeOak',21,24,19]])k.sprite(n,x,-.60,z,h,{flip:x>0,tint:[1.05,1.0,.88]});
  house(k,3.4);
  for(const x of [-4.4,-2.8])k.box(x-.6,.24,2.1,.10,.48,.50,'dressed');k.box(-4.2,.50,2.1,1.9,.07,.52,'dressed',0,1);k.cyl(3.0,.72,1.3,.46,.02,'linen');k.lathe(3.0,0,1.3,[[.24,0],[.03,.05],[.03,.70]],'white',16);k.lathe(3.0,.44,1.3,[[.475,0],[.47,.10],[.462,.28]],'linen',40);k.put('teapot',3.05,.735,1.25,1);k.put('cup',2.85,.74,1.45,1);k.put('saucer',2.85,.735,1.45,1);k.put('sugar',3.22,.735,1.42,.4);k.put('teaplate',2.86,.735,1.12);k.flowers(3.10,.735,1.06,'hydP',.34);k.put('fauteuil',3.85,0,1.5,-1.4,1.0,{dye:'#8a9a82'});k.put('fauteuil',2.2,0,1.0,1.2,1.0,{dye:'#8a9a82'});for(const x of [-6.2,6.2])k.palm(x,0,2.6,1.5,'delft');
  return {W:34,D:6.4,H:20,outdoor:true,rect:rect(-17,-3.2,17,3.4,.05),eye:[0,1.7,-1]};
}
