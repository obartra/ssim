/* Reuse immutable reference samples and their two filtered moments. */
#define compare unused_full_compare
#include "gaussian.c"
#undef compare
__attribute__((visibility("default"))) void initReference(const unsigned char *rgba,Real *a,Real *rows,Real *mean,Real *second,const double *weights,int sw,int sh,int factor) {
 prepare(rgba,a,sw,sh,factor);sw=(sw+factor-1)/factor;sh=(sh+factor-1)/factor;
 int width=sw-10,height=sh-10,next=0;
 for(int y=0;y<height;y++) {
  for(;next<y+11;next++){int offset=(next%11)*width*2,base=next*sw;for(int x=0;x<width;x++){Real ac=a[base+x+5],sx=ac*weights[5],xx=ac*ac*weights[5];for(int t=0;t<5;t++){Real l=a[base+x+t],r=a[base+x+10-t];sx+=(l+r)*weights[t];xx+=(l*l+r*r)*weights[t];}rows[offset+x*2]=sx;rows[offset+x*2+1]=xx;}}
  for(int x=0;x<width;x++){Real sx=rows[((y+5)%11)*width*2+x*2]*weights[5],xx=rows[((y+5)%11)*width*2+x*2+1]*weights[5];for(int t=0;t<5;t++){int l=((y+t)%11)*width*2+x*2,r=((y+10-t)%11)*width*2+x*2;sx+=(rows[l]+rows[r])*weights[t];xx+=(rows[l+1]+rows[r+1])*weights[t];}mean[y*width+x]=sx;second[y*width+x]=xx;}
 }
}
__attribute__((visibility("default"))) double compare(const unsigned char *rgbaA,const unsigned char *rgbaB,Real *a,Real *b,Real *rows,Real *out,const double *weights,int sw,int sh,int factor,int wantMap,const Real *mean,const Real *second) {
 (void)rgbaA;prepare(rgbaB,b,sw,sh,factor);sw=(sw+factor-1)/factor;sh=(sh+factor-1)/factor;
 int width=sw-10,height=sh-10,next=0;double sum=0;Real c1=(Real)6.502500000000001,c2=(Real)58.522499999999994;
 for(int y=0;y<height;y++) {
  for(;next<y+11;next++) {
   int offset=(next%11)*width*3,base=next*sw,x=0;
   for(;x+LANES<=width;x+=LANES){Vec ac=load(a+base+x+5),bc=load(b+base+x+5);Real wc=weights[5];Vec sy=bc*wc,yy=bc*bc*wc,xy=ac*bc*wc;for(int t=0;t<5;t++){Vec al=load(a+base+x+t),ar=load(a+base+x+10-t),bl=load(b+base+x+t),br=load(b+base+x+10-t);Real w=weights[t];sy+=(bl+br)*w;yy+=(bl*bl+br*br)*w;xy+=(al*bl+ar*br)*w;}store(rows+offset+x,sy);store(rows+offset+width+x,yy);store(rows+offset+2*width+x,xy);}
   for(;x<width;x++){Real ac=a[base+x+5],bc=b[base+x+5],wc=weights[5],sy=bc*wc,yy=bc*bc*wc,xy=ac*bc*wc;for(int t=0;t<5;t++){Real al=a[base+x+t],ar=a[base+x+10-t],bl=b[base+x+t],br=b[base+x+10-t],w=weights[t];sy+=(bl+br)*w;yy+=(bl*bl+br*br)*w;xy+=(al*bl+ar*br)*w;}rows[offset+x]=sy;rows[offset+width+x]=yy;rows[offset+2*width+x]=xy;}
  }
  int slots[11],x=0;for(int t=0;t<11;t++)slots[t]=((y+t)%11)*width*3;
  for(;x+LANES<=width;x+=LANES){int center=slots[5]+x;Real wc=weights[5];Vec sy=load(rows+center)*wc,yy=load(rows+center+width)*wc,xy=load(rows+center+2*width)*wc;for(int t=0;t<5;t++){int l=slots[t]+x,r=slots[10-t]+x;Real w=weights[t];sy+=(load(rows+l)+load(rows+r))*w;yy+=(load(rows+l+width)+load(rows+r+width))*w;xy+=(load(rows+l+2*width)+load(rows+r+2*width))*w;}Vec sx=load(mean+y*width+x),xx=load(second+y*width+x),mx2=sx*sx,my2=sy*sy,mxy=sx*sy,result=((2*mxy+c1)*(2*(xy-mxy)+c2))/((mx2+my2+c1)*((xx-mx2)+(yy-my2)+c2));Real values[LANES];store(values,result);for(int lane=0;lane<LANES;lane++){sum+=values[lane];if(wantMap)out[y*width+x+lane]=values[lane];}}
  for(;x<width;x++){int center=slots[5]+x;Real wc=weights[5],sy=rows[center]*wc,yy=rows[center+width]*wc,xy=rows[center+2*width]*wc;for(int t=0;t<5;t++){int l=slots[t]+x,r=slots[10-t]+x;Real w=weights[t];sy+=(rows[l]+rows[r])*w;yy+=(rows[l+width]+rows[r+width])*w;xy+=(rows[l+2*width]+rows[r+2*width])*w;}Real sx=mean[y*width+x],xx=second[y*width+x],mx2=sx*sx,my2=sy*sy,mxy=sx*sy,result=((2*mxy+c1)*(2*(xy-mxy)+c2))/((mx2+my2+c1)*((xx-mx2)+(yy-my2)+c2));sum+=result;if(wantMap)out[y*width+x]=result;}
 }
 return sum/(width*height);
}
