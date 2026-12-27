// Offline BVH final gather: actual static scene triangles, direct soft sun/window/lamp rays,
// plus a deterministic one-bounce estimate and short-range contact occlusion.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <numeric>
#include <vector>
#include <array>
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
V window(V p,V n,uint32_t&s,int samples){V ir={0,0,0};for(int j=0;j<samples;j++){float center=(j%2?-1.52f:1.52f);V q={3.435f,1.04f+1.79f*rnd(s),center+2.38f*(rnd(s)-.5f)},r=q-p;float l=len(r);if(l<.014)continue;V d=r*(1/l);float f=max(0.f,dot(n,d))*max(0.f,d.x)*min(2.f,8.52f/(3.14159f*l*l));if(f>0&&vis(p,q))ir=ir+V{.88f,.94f,1.0f}*(f*.96f/samples);}
return ir;}
V direct(V p,V n,uint32_t&s,int samples){V c=window(p,n,s,samples);V sun=norm({1.65f+(rnd(s)-.5f)*.105f,1,-.05f+(rnd(s)-.5f)*.075f});float f=max(0.f,dot(n,sun));if(sun.x>0&&f>0){float t=(3.42f-p.x)/sun.x;V w=p+sun*t;if(t>0&&w.y>1.05f&&w.y<2.84f&&fabs(fabs(w.z)-1.52f)<1.20f&&ray(p,sun,t).i<0)c=c+V{.78f,.62f,.39f}*(f*1.03f);}for(const Fixture &l:fixtures){V d=l.p-p;float dist=len(d),lam=max(0.f,dot(n,norm(d)));if(dist>l.minDistance&&lam>0&&vis(p,l.p))c=c+l.col*(l.power*lam/(l.softening+dist*dist));}return c;}
V gather(V p,V n,uint32_t seed){p=p+n*.009f;V c=direct(p,n,seed,10);V tangent=norm(cross(n,fabs(n.y)<.8f?V{0,1,0}:V{1,0,0})),bit=cross(n,tangent),bounce={0,0,0};float ao=0;const int N=14;for(int j=0;j<N;j++){float a=rnd(seed)*6.283185f,r=sqrtf((j+rnd(seed))/N);V d=tangent*(r*cosf(a))+bit*(r*sinf(a))+n*sqrtf(1-r*r);H h=ray(p,d,15);if(h.i<0){ao+=1;bounce=bounce+V{.12f,.15f,.19f};continue;}ao+=min(1.f,h.t/.65f);auto&t=ts[h.i];V hn=norm(cross(t.b-t.a,t.c-t.a));if(dot(hn,d)>0)hn=hn*-1;V hp=p+d*h.t+hn*.009f;V illum=direct(hp,hn,seed,2)+V{.27f,.24f,.20f};bounce=bounce+illum*t.col;}float k=ao/N;V base=V{.21f,.197f,.18f}*(.21f+.79f*k);return c+base+bounce*(.69f/N);}
int main(int argc,char**argv){if(argc!=7)return 2;ifstream ls(argv[6],ios::binary);Fixture lamp;while(ls.read((char*)&lamp,sizeof lamp))fixtures.push_back(lamp);if(fixtures.empty())return 4;cerr<<"Exported "<<fixtures.size()<<" shared lighting fixtures\n";ifstream in(argv[1],ios::binary);Tri t;while(in.read((char*)&t,sizeof t)){if(len(cross(t.b-t.a,t.c-t.a))>1.e-9)ts.push_back(t);}if(ts.empty())return 3;ids.resize(ts.size());iota(ids.begin(),ids.end(),0);build(0,ids.size());int N=atoi(argv[3]);ofstream out(argv[2],ios::binary);cerr<<"BVH "<<ts.size()<<" triangles, "<<nodes.size()<<" nodes, "<<N<<" pixels per face\n";
for(int face=0;face<6;face++){for(int y=0;y<N;y++)for(int x=0;x<N;x++){float u=(x+.5f)/N,v=1-(y+.5f)/N,X=(u-.5f)*6.8f,Z=(u-.5f)*6.6f,Y=v*3.49f;V p,n;switch(face){case 0:p={X,.016f,(v-.5f)*6.6f};n={0,1,0};break;case 1:p={X,Y,-3.225f};n={0,0,1};break;case 2:p={-X,Y,3.225f};n={0,0,-1};break;case 3:p={-3.325f,Y,Z};n={1,0,0};break;case 4:p={3.325f,Y,-Z};n={-1,0,0};break;default:p={X,3.489f,(.5f-v)*6.6f};n={0,-1,0};}
V c=gather(p,n,mix(face*N*N+y*N+x+1254));unsigned char b[3];for(int i=0;i<3;i++)b[i]=(unsigned char)roundf(clamp(c[i],0.f,1.f)*255);out.write((char*)b,3);}cerr<<"Finished face "<<face<<"\n";} 
// World-space samples, one per vertex across all static material groups.
// Repeat the gather with independent directions; quantized positions/normals make seam duplicates agree.
ifstream samples(argv[4],ios::binary);ofstream vertexOut(argv[5],ios::binary);
struct Sample{V p,n;};Sample sample;size_t count=0;
while(samples.read((char*)&sample,sizeof sample)){
  uint32_t seed=1254;
  for(int j=0;j<3;j++){seed=mix(seed^uint32_t(int32_t(roundf(sample.p[j]*10000))));seed=mix(seed^uint32_t(int32_t(roundf(sample.n[j]*10000))));}
  V n=norm(sample.n);V c=(gather(sample.p,n,seed)+gather(sample.p,n,mix(seed+17)))*.5f;
  unsigned char b[3];for(int j=0;j<3;j++)b[j]=(unsigned char)roundf(clamp(c[j],0.f,1.f)*255);
  vertexOut.write((char*)b,3);count++;
}
cerr<<"Finished "<<count<<" static vertex samples\n";
}
