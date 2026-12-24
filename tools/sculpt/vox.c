#include <math.h>
#include <string.h>
// solid fill of a closed mesh by parity along z. p in voxel units.
void solid(const float*p,const int*f,int nf,int X,int Y,int Z,unsigned char*g){
 for(int t=0;t<nf;t++){const float*a=p+3*f[3*t],*b=p+3*f[3*t+1],*c=p+3*f[3*t+2];
  double d=(double)(b[0]-a[0])*(c[1]-a[1])-(double)(c[0]-a[0])*(b[1]-a[1]);if(fabs(d)<1e-14)continue;
  int x0=floorf(fminf(a[0],fminf(b[0],c[0]))),x1=ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))),y0=floorf(fminf(a[1],fminf(b[1],c[1]))),y1=ceilf(fmaxf(a[1],fmaxf(b[1],c[1])));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=X)x1=X-1;if(y1>=Y)y1=Y-1;
  for(int x=x0;x<=x1;x++)for(int y=y0;y<=y1;y++){double u=x+.50013,v=y+.50027;
   double w1=((u-a[0])*(c[1]-a[1])-(c[0]-a[0])*(v-a[1]))/d,w2=((b[0]-a[0])*(v-a[1])-(u-a[0])*(b[1]-a[1]))/d;
   if(w1<0||w2<0||w1+w2>=1)continue;double z=(1-w1-w2)*a[2]+w1*b[2]+w2*c[2];int k=(int)ceil(z-.5);if(k<0)k=0;for(;k<Z;k++)g[(x*Y+y)*Z+k]^=1;}}}
