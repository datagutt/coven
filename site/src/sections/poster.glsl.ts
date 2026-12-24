// The poster, for one triangle over the whole canvas. F holds four distances for each pixel: to
// everything, to the cat, to the hat and to the letters.
export const PAINT = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D F; uniform vec2 S; uniform float R,T,s,G,B,hop; uniform vec2 E,L; uniform vec3 Z; uniform vec3 M; uniform float N;
const vec3 K=vec3(.043,.035,.051), O=vec3(1.,.353,.122), P=vec3(1.,.298,.576), Y=vec3(1.,.824,.122), C=vec3(1.,.89,.741), D=vec3(.0,.62,.56), V=vec3(.29,.07,.42);
const mat2 HAT_ROT=mat2(.992567,-.121698,.121698,.992567);
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n(p)*.55+n(p*2.03+7.)*.28+n(p*4.1+3.)*.17; }
vec3 pal(float i){ i=mod(i,8.); return i<1.?O:i<2.?K:i<3.?P:i<4.?Y:i<5.?D:i<6.?K:i<7.?O:V; }
vec3 bands(float v){ float i=floor(v),f=v-i,w=fwidth(v); vec3 c=mix(pal(i-1.),pal(i),smoothstep(0.,w*1.2,f)); float line=smoothstep(.0,w,abs(f)-.05)*smoothstep(0.,w,abs(f-1.)-.05); return mix(K,c,line); }
vec4 F4(vec2 p){ return texture(F,p/S); }
void main(){
 vec2 p=vec2(gl_FragCoord.x,R*S.y-gl_FragCoord.y)/R; p=M.xy+(p-M.xy)/M.z;
 vec4 d0=F4(p);
 vec2 q=p/900.;
 vec2 w=vec2(fb(q*3.+vec2(0.,T*.10)),fb(q*3.+vec2(5.,-T*.08)))-.5;
 float age=T-Z.z, wave=0.;
 if(age>=0.&&age<6.){ float dr=length(p-Z.xy); wave=sin(dr*.045-age*9.)*exp(-pow((dr-age*420.)/90.,2.))*exp(-age*1.1); }
 float away=smoothstep(8.,260.,d0.r);
 float far=d0.r+w.x*170.*away+w.y*60.*away+wave*46.;
 vec3 c=K;
 if(d0.r>8.5){
  c=bands(far/27.-T*.55-.4);
  // A second skin of colour inside each band, as if printed twice.
  c*=mix(1.,.86,step(.5,n(p*.9))*step(.5,n(p.yx*.45)));
  // Black keyline round everything.
  c=mix(K,c,smoothstep(9.,10.5,d0.r));
 }
 // Letters.
 vec2 tp=p+w*10.*vec2(1.,1.6)+vec2(wave*8.); float t=F4(tp).a;
 if(t<10.){
  c=mix(K,c,smoothstep(8.,9.5,t));
  if(t<.8){
   vec3 tc=mix(C,Y,smoothstep(-9.,-10.5,t)); tc=mix(tc,O,smoothstep(-15.,-16.5,t)); tc=mix(tc,P,smoothstep(-24.,-25.5,t)); tc=mix(tc,O,smoothstep(-33.,-34.5,t));
   c=mix(c,tc,smoothstep(.8,-.8,t));
  }
 }
 // The cat is black velvet, with its fur as faint contours.
 float b=d0.g;
 if(b<8.5){
  c=mix(c,K,smoothstep(8.,6.5,b));
  if(b<.8){ float fur=smoothstep(.72,1.,sin(b*.32+fb(p*.02)*9.)); vec3 bc=K+vec3(.075,.045,.085)*fur*smoothstep(-150.,-6.,b); c=mix(c,bc,smoothstep(.8,-.8,b)); }
 }
 // Ears.
 vec2 u=(p-E)/s;
 if(u.y<-100.&&u.y>-240.&&abs(u.x)>160.&&abs(u.x)<270.){
  vec2 a=vec2(abs(u.x),u.y);
  vec2 A=vec2(250.,-222.),Bb=vec2(250.,-118.),Cc=vec2(174.,-162.);
  vec2 e0=Bb-A,e1=Cc-Bb,e2=A-Cc,v0=a-A,v1=a-Bb,v2=a-Cc;
  float k=min(min((v0.y*e0.x-v0.x*e0.y)/104.,(v1.y*e1.x-v1.x*e1.y)/87.81799),(v2.y*e2.x-v2.x*e2.y)/96.82975);
  if(k*s>-1.5) c=mix(c,bands(k*s/9.+T*.8),smoothstep(-.8,.8,k*s));
 }
 // Eyes: everything goes in.
 float ry=104.*(1.-.97*B), px=1./(98.*s*M.z), pw=mix(mix(20.,52.,clamp(G,0.,1.)),7.,N);
 for(int i=0;i<2;i++){
  float m=i==0?-1.:1.; vec2 e=u-vec2(m*122.,6.); float r=length(e/vec2(98.,ry));
  if(r<1.15){
   vec2 l=e-L*vec2(30.,24.); float a=atan(l.y,l.x), rr=length(l)/100.; float petals=abs(fract(a*7./6.2832+T*.06*m)-.5)*2.;
   float v=pow(rr+.02,.62)*7.+petals*.85*smoothstep(.15,.6,rr)-T*(1.1+G*3.)+sin(a*3.+T)*.12; vec3 ec=bands(v);
   float pu=length(l/vec2(pw,66.)); ec=mix(ec,C,smoothstep(1.17+px*1.5,1.17,pu)); ec=mix(ec,K,smoothstep(1.+px*2.,1.,pu));
   c=mix(c,C,smoothstep(1.075+px,1.075-px,r)); c=mix(c,ec,smoothstep(1.+px,1.-px,r));
  }
 }
 // Hat.
 vec2 hp=p+vec2(0.,hop*70.*s); float H=F4(hp).b;
 if(H<8.5){
  c=mix(c,K,smoothstep(8.,6.5,H));
  if(H<.8){
   vec3 hc=mix(V,vec3(.16,.04,.25),smoothstep(.55,.62,fract(-H/15.+T*.12))); hc=mix(hc,P,smoothstep(-3.5,-2.3,H));
   vec2 hu=HAT_ROT*((hp-E)/s-vec2(4.,-142.));
   if(hu.y>-78.&&hu.y<-22.&&abs(hu.x)<196.){
    float band=step(-74.,hu.y)*step(hu.y,-26.)*step(abs(hu.x),190.);
    hc=mix(hc,bands(hu.x/24.+T*.7),band*step(H,-3.5));
   }
   c=mix(c,hc,smoothstep(.8,-.8,H));
  }
 }
 float gr=h(p*R+fract(T)*91.)-.5; c+=gr*.05; c=mix(c,K,smoothstep(24.,46.,M.z)); o=vec4(c,1.); }`
