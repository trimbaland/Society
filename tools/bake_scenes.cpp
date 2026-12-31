// General version of bake_room.cpp: any set, described by triangles, samples, windows, lamps and sky.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <numeric>
#include <vector>
#include <array>
#include <unordered_map>
using namespace std;
struct V{float x,y,z;float operator[](int a)const{return a==0?x:a==1?y:z;} V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}V operator*(float s)const{return{x*s,y*s,z*s};}V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}float len(V a){return sqrtf(dot(a,a));}V norm(V a){return a*(1/max(.000001f,len(a)));}V mn(V a,V b){return{min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}V mx(V a,V b){return{max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Tri{V a,b,c,col;};struct Node{V lo,hi;int start,end,l=-1,r=-1;};vector<Tri> ts;vector<int> ids;vector<Node> nodes;
int build(int a,int b){V lo={1e6,1e6,1e6},hi={-1e6,-1e6,-1e6},cl=lo,ch=hi;for(int i=a;i<b;i++){auto&t=ts[ids[i]];lo=mn(lo,mn(t.a,mn(t.b,t.c)));hi=mx(hi,mx(t.a,mx(t.b,t.c)));V c=(t.a+t.b+t.c)*(1.f/3);cl=mn(cl,c);ch=mx(ch,c);}int k=nodes.size();nodes.push_back({lo,hi,a,b});if(b-a>8){V d=ch-cl;int ax=d.x>d.y?(d.x>d.z?0:2):(d.y>d.z?1:2),m=(a+b)/2;nth_element(ids.begin()+a,ids.begin()+m,ids.begin()+b,[&](int i,int j){auto&t=ts[i];auto&u=ts[j];return t.a[ax]+t.b[ax]+t.c[ax]<u.a[ax]+u.b[ax]+u.c[ax];});int l=build(a,m),r=build(m,b);nodes[k].l=l;nodes[k].r=r;}return k;}
bool box(const Node&n,V p,V d,float t){float lo=.0001f,hi=t;for(int i=0;i<3;i++){if(fabs(d[i])<1e-8){if(p[i]<n.lo[i]||p[i]>n.hi[i])return false;}else{float x=(n.lo[i]-p[i])/d[i],y=(n.hi[i]-p[i])/d[i];lo=max(lo,min(x,y));hi=min(hi,max(x,y));if(lo>hi)return false;}}return true;}
float hit(const Tri&t,V o,V d){V e=t.b-t.a,f=t.c-t.a,p=cross(d,f);float det=dot(e,p);if(fabs(det)<1e-8)return 1e9;float inv=1/det;V a=o-t.a;float u=dot(a,p)*inv;if(u<0||u>1)return 1e9;V q=cross(a,e);float v=dot(d,q)*inv;if(v<0||u+v>1)return 1e9;float z=dot(f,q)*inv;return z>.0003f?z:1e9;}
struct Fixture{V p,col;float power,softening,minDistance;};vector<Fixture> fixtures;
struct H{float t;int i;};void traverse(int k,V o,V d,H&h){const auto&n=nodes[k];if(!box(n,o,d,h.t))return;if(n.l<0){for(int i=n.start;i<n.end;i++){float t=hit(ts[ids[i]],o,d);if(t<h.t){h={t,ids[i]};}}}else{traverse(n.l,o,d,h);traverse(n.r,o,d,h);}}
H ray(V p,V d,float limit){H h={limit,-1};traverse(0,p,d,h);return h;}
bool vis(V p,V dest){V d=dest-p;float l=len(d);return l<.02||ray(p,d*(1/l),l-.012f).i<0;}
uint32_t mix(uint32_t x){x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;x^=x>>16;return x;}
float rnd(uint32_t&s){s=mix(s+0x9e3779b9);return (s>>8)*(1.f/16777216);}

struct Win{V p,u,v,n;};vector<Win> wins;V sunDir,sky;float sunPower,winPower,ambient;bool open;
// Light with the direction it arrives from: d is the luminance-weighted mean direction.
struct L{V c={0,0,0},d={0,0,0};void add(V x,V dir){c=c+x;d=d+dir*(x.x*.3f+x.y*.59f+x.z*.11f);}void add(const L&o,float k){c=c+o.c*k;d=d+o.d*k;}};
int RAYS=28;float fillK=1;
// Light that has already bounced is steady enough to look at a few of the windows and lamps, chosen at random, and count each for more.
void windows(L&o,V p,V n,uint32_t&s,int per){if(winPower<=0)return;int N=wins.size(),few=per==1?min(N,2):N;float up=few?float(N)/few:0;int from=few<N?int(rnd(s)*N):0;for(int i=0;i<few;i++)for(int j=0;j<per;j++){const Win&w=wins[few<N?(from+i*max(1,N/few))%N:i];V q=w.p+w.u*(2*rnd(s)-1)+w.v*(2*rnd(s)-1),r=q-p;float l=len(r);if(l<.02)continue;V d=r*(1/l);float area=4*len(w.u)*len(w.v),f=max(0.f,dot(n,d))*max(0.f,-dot(w.n,d))*min(1.6f,area/(3.14159f*l*l));if(f>0&&vis(p,q))o.add(V{.80f,.92f,1.06f}*(f*winPower*up/per),d);}}
void direct(L&o,V p,V n,uint32_t&s,int per){windows(o,p,n,s,per);if(sunPower>0){V d=norm(sunDir+V{(rnd(s)-.5f)*.035f,(rnd(s)-.5f)*.035f,(rnd(s)-.5f)*.035f});float f=max(0.f,dot(n,d));if(f>0&&ray(p,d,80).i<0)o.add(V{1.f,.83f,.60f}*(f*sunPower),d);}
 int N=fixtures.size(),few=per==1?min(N,4):N,from=few<N?int(rnd(s)*N):0;float up=few?float(N)/few:0;
 for(int i=0;i<few;i++){const Fixture&l=fixtures[few<N?(from+i*max(1,N/few))%N:i];V d=l.p-p;float dist=len(d);V u=norm(d);float lam=max(0.f,dot(n,u));if(dist>l.minDistance&&lam>0){V jit={(rnd(s)-.5f)*.10f,(rnd(s)-.5f)*.10f,(rnd(s)-.5f)*.10f};if(vis(p,l.p-u*l.minDistance+jit))o.add(l.col*(up*l.power*lam/(l.softening+dist*dist)),u);}}}
// The light straight from its source goes in o and keeps its edges; what comes back off the room goes in bo, with how near the room is.
L gather(V p,V n,uint32_t seed,int N,L&bo,float&near){p=p+n*.008f;L o;int M=max(3,N/10);for(int k=0;k<M;k++){L q;direct(q,p,n,seed,wins.size()>6?2:4);o.add(q,1.f/M);}
 V t=norm(cross(n,fabs(n.y)<.8f?V{0,1,0}:V{1,0,0})),b=cross(n,t);bo=L();near=0;float ao=0;
 for(int j=0;j<N;j++){float a=rnd(seed)*6.283185f,r=sqrtf((j+rnd(seed))/N);V d=t*(r*cosf(a))+b*(r*sinf(a))+n*sqrtf(max(0.f,1-r*r));H h=ray(p,d,60);near+=1/max(.02f,h.i<0?60.f:h.t);if(h.i<0){ao+=1;bo.add(open?sky*(.55f+.45f*max(0.f,d.y)):V{.13f,.15f,.18f}*winPower,d);continue;}ao+=min(1.f,h.t/.9f);auto&q=ts[h.i];V hn=norm(cross(q.b-q.a,q.c-q.a));if(dot(hn,d)>0)hn=hn*-1;V hp=p+d*h.t+hn*.008f;V got={0,0,0},thru=q.col;
  // Follow the light from wall to wall: it carries the colour of what it has touched, and reaches corners no window sees.
  for(int step=0;;step++){L hl;direct(hl,hp,hn,seed,1);got=got+hl.c*thru;if(step==3){got=got+V{.27f,.225f,.17f}*(ambient*fillK)*thru;break;}
   float a2=rnd(seed)*6.283185f,u2=rnd(seed),r2=sqrtf(u2);V t2=norm(cross(hn,fabs(hn.y)<.8f?V{0,1,0}:V{1,0,0})),b2=cross(hn,t2),d2=t2*(r2*cosf(a2))+b2*(r2*sinf(a2))+hn*sqrtf(max(0.f,1-u2));H h2=ray(hp,d2,60);
   if(h2.i<0){got=got+(open?sky*(.55f+.45f*max(0.f,d2.y)):V{.13f,.15f,.18f}*winPower)*thru;break;}
   auto&q2=ts[h2.i];hn=norm(cross(q2.b-q2.a,q2.c-q2.a));if(dot(hn,d2)>0)hn=hn*-1;hp=hp+d2*h2.t+hn*.008f;thru=thru*q2.col;}
  bo.add(got,d);}
 float k=ao/N;L all;all.add(bo,.95f/N);bo=all;near=N/near;bo.c=bo.c+V{.205f,.180f,.150f}*(ambient*fillK*(.05f+.45f*k*k));return o;}
const float RANGE=8;unsigned char enc(float v){return(unsigned char)roundf(sqrtf(clamp(v/RANGE,0.f,1.f))*255);}
int main(int argc,char**argv){if(argc!=5)return 2;if(getenv("RAYS"))RAYS=atoi(getenv("RAYS"));ifstream cf(argv[3]);int n;cf>>sunDir.x>>sunDir.y>>sunDir.z>>sunPower>>winPower>>sky.x>>sky.y>>sky.z>>ambient>>fillK>>n;sunDir=norm(sunDir);open=sky.x>0;while(n--){Win w;for(V*v:{&w.p,&w.u,&w.v,&w.n})cf>>v->x>>v->y>>v->z;wins.push_back(w);}cf>>n;while(n--){Fixture f;cf>>f.p.x>>f.p.y>>f.p.z>>f.col.x>>f.col.y>>f.col.z>>f.power>>f.softening>>f.minDistance;f.col=f.col*.6f+V{1.f,.80f,.54f}*.4f; /* an eye used to lamplight sees it paler than it is */fixtures.push_back(f);}
 float x0,z0,x1,z1,top;int fw,fh,px,pz;cf>>top>>x0>>z0>>x1>>z1>>fw>>fh>>px>>pz;
 ifstream in(argv[1],ios::binary);Tri t;while(in.read((char*)&t,sizeof t))if(len(cross(t.b-t.a,t.c-t.a))>1e-9)ts.push_back(t);ids.resize(ts.size());iota(ids.begin(),ids.end(),0);build(0,ids.size());
 struct S{V p,n;};vector<S> sm;S x;ifstream si(argv[2],ios::binary);while(si.read((char*)&x,sizeof x))sm.push_back(x);size_t nv=sm.size();
 for(int j=0;j<fh;j++)for(int i=0;i<fw;i++)sm.push_back({{x0+(x1-x0)*(i+.5f)/fw,.030f,z0+(z1-z0)*(j+.5f)/fh},{0,1,0}});size_t nf=sm.size();
 static const V ax[6]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};for(int j=0;j<pz;j++)for(int i=0;i<px;i++)for(auto&a:ax)sm.push_back({{x0+(x1-x0)*(i+.5f)/px,1.42f,z0+(z1-z0)*(j+.5f)/pz},a});
 vector<unsigned char> out(sm.size()*6);vector<L> sharp(sm.size()),soft(sm.size());vector<float> reach(sm.size());
 #pragma omp parallel for schedule(dynamic,512)
 for(size_t i=0;i<sm.size();i++){uint32_t seed=1254;for(int j=0;j<3;j++){seed=mix(seed^uint32_t(int32_t(roundf(sm[i].p[j]*5000))));seed=mix(seed^uint32_t(int32_t(roundf(sm[i].n[j]*5000))));}
  V at=sm[i].p;if(top>0&&i<nv){ // A corner that lies in the plane of a wall or ceiling would see round its edge, straight outdoors: solve it from just inside.
   const float w=.05f;if(fabs(at.x-x0)<w)at.x=x0+w;if(fabs(at.x-x1)<w)at.x=x1-w;if(fabs(at.z-z0)<w)at.z=z0+w;if(fabs(at.z-z1)<w)at.z=z1-w;if(fabs(at.y-top)<w)at.y=top-w;}
  sharp[i]=gather(at,norm(sm[i].n),seed,i<nv?RAYS:i<nf?RAYS*2/3:RAYS*4,soft[i],reach[i]);}
 // Light off the room changes slowly in the open and quickly in a corner, so it is shared with neighbours facing the same way as far as that allows.
 const float cell=.45f;auto key=[&](int x,int y,int z){return (uint64_t(uint32_t(x+4096))<<40)|(uint64_t(uint32_t(y+4096))<<20)|uint64_t(uint32_t(z+4096));};unordered_map<uint64_t,vector<int>> near;for(size_t i=0;i<nf;i++){V p=sm[i].p;near[key(floorf(p.x/cell),floorf(p.y/cell),floorf(p.z/cell))].push_back(i);}
 #pragma omp parallel for schedule(dynamic,512)
 for(size_t i=0;i<sm.size();i++){L b=soft[i];
  if(i<nf){V p=sm[i].p,n=norm(sm[i].n);float R=clamp(reach[i]*.45f,.03f,cell),W=1;int X=floorf(p.x/cell),Y=floorf(p.y/cell),Z=floorf(p.z/cell);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){auto f=near.find(key(X+x,Y+y,Z+z));if(f==near.end())continue;const auto&q=f->second;size_t step=max<size_t>(1,q.size()/48);for(size_t j=i%step;j<q.size();j+=step){size_t m=q[j];if(m==i)continue;V d=sm[m].p-p;float l=len(d),c=dot(n,norm(sm[m].n));if(l>=R||c<.9f||fabs(dot(d,n))>.04f)continue;float w=(1-l/R)*(c-.9f)*10*(1-fabs(reach[m]-reach[i])/max(reach[m],reach[i]));b.add(soft[m],w);W+=w;}}b.c=b.c*(1/W);b.d=b.d*(1/W);}
  L c=sharp[i];c.add(b,1);float lum=max(1e-5f,c.c.x*.3f+c.c.y*.59f+c.c.z*.11f);for(int j=0;j<3;j++){out[i*6+j]=enc(c.c[j]);out[i*6+3+j]=(unsigned char)roundf((clamp(c.d[j]/lum,-1.f,1.f)*.5f+.5f)*255);}}
 ofstream(argv[4],ios::binary).write((char*)out.data(),out.size());cerr<<nv<<" vertices, "<<nf-nv<<" floor, "<<sm.size()-nf<<" probe\n";}
