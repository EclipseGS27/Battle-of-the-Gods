#include <math.h>
// orthographic z-buffer. p: x,y in pixels, z larger = nearer.
void rast(const float*p,const int*f,int nf,int w,int h,float*z,int*id,float*bc){
 for(int i=0;i<w*h;i++){z[i]=-1e30f;id[i]=-1;}
 for(int t=0;t<nf;t++){const float*a=p+3*f[3*t],*b=p+3*f[3*t+1],*c=p+3*f[3*t+2];
  float d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(fabsf(d)<1e-12f)continue;
  int x0=floorf(fminf(a[0],fminf(b[0],c[0]))),x1=ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))),y0=floorf(fminf(a[1],fminf(b[1],c[1]))),y1=ceilf(fmaxf(a[1],fmaxf(b[1],c[1])));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>w-1)x1=w-1;if(y1>h-1)y1=h-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float X=x+.5f,Y=y+.5f;
   float v=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d,u=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d,s=1-u-v;
   if(u<-1e-5f||v<-1e-5f||s<-1e-5f)continue;float q=s*a[2]+v*b[2]+u*c[2];int i=y*w+x;
   if(q>z[i]){z[i]=q;id[i]=t;bc[2*i]=v;bc[2*i+1]=u;}}}}
