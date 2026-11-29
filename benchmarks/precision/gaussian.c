/* Research default-profile SSIM: precise MATLAB gray, Wang scaling, symmetric
 * Gaussian weights. No libc, malloc, fast-math or fused multiply-add required. */
#ifndef PRECISION
#define PRECISION 64
#endif
#ifndef LANES
#define LANES 1
#endif
#if PRECISION == 32
typedef float Real;
#else
typedef double Real;
#endif
#if LANES == 1
typedef Real Vec;
#else
typedef Real Vec __attribute__((vector_size(16)));
#endif
static Vec load(const Real *p) { Vec v; __builtin_memcpy(&v,p,sizeof(Vec)); return v; }
static void store(Real *p,Vec v) { __builtin_memcpy(p,&v,sizeof(Vec)); }
static int reflect(int p,int n) { return p<0?-p-1:p>=n?2*n-p-1:p; }
static unsigned int gray(const unsigned char *rgba) {
  return (unsigned int)(0.298936021293775*rgba[0]+0.587043074451121*rgba[1]+0.114020904255103*rgba[2]+0.5);
}
static void prepare(const unsigned char *rgba,Real *out,int sw,int sh,int factor) {
  int width=(sw+factor-1)/factor,height=(sh+factor-1)/factor,padding=(factor-1)/2;
  double scale=1.0/(factor*factor);
  for(int y=0;y<height;y++)for(int x=0;x<width;x++) {
    double sum=0;
    for(int row=0;row<factor;row++) {
      int base=reflect(y*factor+row-padding,sh)*sw;
      for(int col=0;col<factor;col++)sum+=gray(rgba+4*(base+reflect(x*factor+col-padding,sw)));
    }
    out[y*width+x]=(Real)(sum*scale);
  }
}
static double filter(const Real *a,const Real *b,Real *rows,Real *out,const double *weights,int sw,int sh,int wantMap) {
  int width=sw-10,height=sh-10,next=0;double sum=0;
  const Real c1=(Real)6.502500000000001,c2=(Real)58.522499999999994;
  for(int y=0;y<height;y++) {
    for(;next<y+11;next++) {
      int row=(next%11)*5*width,base=next*sw,x=0;
      for(;x+LANES<=width;x+=LANES) {
        Vec ac=load(a+base+x+5),bc=load(b+base+x+5);Real wc=(Real)weights[5];
        Vec sx=ac*wc,sy=bc*wc,xx=ac*ac*wc,yy=bc*bc*wc,xy=ac*bc*wc;
        for(int t=0;t<5;t++) {
          Vec al=load(a+base+x+t),ar=load(a+base+x+10-t),bl=load(b+base+x+t),br=load(b+base+x+10-t);Real w=(Real)weights[t];
          sx+=(al+ar)*w;sy+=(bl+br)*w;xx+=(al*al+ar*ar)*w;yy+=(bl*bl+br*br)*w;xy+=(al*bl+ar*br)*w;
        }
        store(rows+row+x,sx);store(rows+row+width+x,sy);store(rows+row+2*width+x,xx);store(rows+row+3*width+x,yy);store(rows+row+4*width+x,xy);
      }
      for(;x<width;x++) {
        Real ac=a[base+x+5],bc=b[base+x+5],wc=(Real)weights[5],sx=ac*wc,sy=bc*wc,xx=ac*ac*wc,yy=bc*bc*wc,xy=ac*bc*wc;
        for(int t=0;t<5;t++) {Real al=a[base+x+t],ar=a[base+x+10-t],bl=b[base+x+t],br=b[base+x+10-t],w=(Real)weights[t];sx+=(al+ar)*w;sy+=(bl+br)*w;xx+=(al*al+ar*ar)*w;yy+=(bl*bl+br*br)*w;xy+=(al*bl+ar*br)*w;}
        rows[row+x]=sx;rows[row+width+x]=sy;rows[row+2*width+x]=xx;rows[row+3*width+x]=yy;rows[row+4*width+x]=xy;
      }
    }
    int x=0,slots[11];for(int t=0;t<11;t++)slots[t]=((y+t)%11)*width*5;
    for(;x+LANES<=width;x+=LANES) {
      int center=slots[5]+x;Real wc=(Real)weights[5];
      Vec sx=load(rows+center)*wc,sy=load(rows+center+width)*wc,xx=load(rows+center+2*width)*wc,yy=load(rows+center+3*width)*wc,xy=load(rows+center+4*width)*wc;
      for(int t=0;t<5;t++) {int l=slots[t]+x,r=slots[10-t]+x;Real w=(Real)weights[t];sx+=(load(rows+l)+load(rows+r))*w;sy+=(load(rows+l+width)+load(rows+r+width))*w;xx+=(load(rows+l+2*width)+load(rows+r+2*width))*w;yy+=(load(rows+l+3*width)+load(rows+r+3*width))*w;xy+=(load(rows+l+4*width)+load(rows+r+4*width))*w;}
      Vec mx2=sx*sx,my2=sy*sy,mxy=sx*sy,result=((2*mxy+c1)*(2*(xy-mxy)+c2))/((mx2+my2+c1)*((xx-mx2)+(yy-my2)+c2));
      Real values[LANES];store(values,result);for(int lane=0;lane<LANES;lane++){sum+=(double)values[lane];if(wantMap)out[y*width+x+lane]=values[lane];}
    }
    for(;x<width;x++) {
      int center=slots[5]+x;Real wc=(Real)weights[5],sx=rows[center]*wc,sy=rows[center+width]*wc,xx=rows[center+2*width]*wc,yy=rows[center+3*width]*wc,xy=rows[center+4*width]*wc;
      for(int t=0;t<5;t++){int l=slots[t]+x,r=slots[10-t]+x;Real w=(Real)weights[t];sx+=(rows[l]+rows[r])*w;sy+=(rows[l+width]+rows[r+width])*w;xx+=(rows[l+2*width]+rows[r+2*width])*w;yy+=(rows[l+3*width]+rows[r+3*width])*w;xy+=(rows[l+4*width]+rows[r+4*width])*w;}
      Real mx2=sx*sx,my2=sy*sy,mxy=sx*sy,result=((2*mxy+c1)*(2*(xy-mxy)+c2))/((mx2+my2+c1)*((xx-mx2)+(yy-my2)+c2));sum+=result;if(wantMap)out[y*width+x]=result;
    }
  }
  return sum/(width*height);
}
__attribute__((visibility("default"))) double compare(const unsigned char *rgbaA,const unsigned char *rgbaB,Real *a,Real *b,Real *rows,Real *out,const double *weights,int width,int height,int factor,int wantMap) {
  prepare(rgbaA,a,width,height,factor);prepare(rgbaB,b,width,height,factor);
  return filter(a,b,rows,out,weights,(width+factor-1)/factor,(height+factor-1)/factor,wantMap);
}
