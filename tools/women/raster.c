#include <math.h>
#include <string.h>
// screen-space triangles: v = n*3 (x,y px, z), attr = n*k. out = h*w*k, zb = h*w, id = h*w
void raster(int nt,const int*t,const float*v,const int*ta,const float*a,int k,int w,int h,float*out,float*zb,int*id){
 for(int i=0;i<nt;i++){const float*A=v+3*t[3*i],*B=v+3*t[3*i+1],*C=v+3*t[3*i+2];
  float d=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(fabsf(d)<1e-12f)continue;
  int x0=(int)floorf(fminf(A[0],fminf(B[0],C[0]))),x1=(int)ceilf(fmaxf(A[0],fmaxf(B[0],C[0]))),y0=(int)floorf(fminf(A[1],fminf(B[1],C[1]))),y1=(int)ceilf(fmaxf(A[1],fmaxf(B[1],C[1])));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>w-1)x1=w-1;if(y1>h-1)y1=h-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;
   float b=((px-A[0])*(C[1]-A[1])-(C[0]-A[0])*(py-A[1]))/d,c=((B[0]-A[0])*(py-A[1])-(px-A[0])*(B[1]-A[1]))/d,aa=1-b-c;
   if(aa<-1e-4f||b<-1e-4f||c<-1e-4f)continue;float z=aa*A[2]+b*B[2]+c*C[2];int q=y*w+x;if(z<=zb[q])continue;zb[q]=z;if(id)id[q]=i;
   const float*p=a+k*ta[3*i],*r=a+k*ta[3*i+1],*s=a+k*ta[3*i+2];for(int m=0;m<k;m++)out[q*k+m]=aa*p[m]+b*r[m]+c*s[m];}}
}
