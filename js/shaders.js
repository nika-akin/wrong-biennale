/* All shaders of the piece. Plain WebGL 1, no library. */
const HASH = `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 unocta(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
`;

const SHADERS = {

/* A landscape. Its points know two places: one on the land, one in a cloud of possible positions
   (the shape of an electron orbital: s, p or d). `near` decides how far the guess has settled. */
landVertex: `precision highp float;
attribute vec3 position; attribute vec2 normal; attribute float index;
uniform mat4 view, model; uniform vec3 body; uniform float time, near, sound, orbital, pixel, seed, layer;
varying float light;` + HASH + `
void main(){
  float o=layer*.071,a=h1(index*.137+seed+o),b=h1(index*.291+seed*2.+o),c=h1(index*.613+seed*3.+o),d=h1(index*.877+seed*5.+o);
  /* where this point could be */
  float z=1.-2.*a,ph=6.28318*b+time*(.05+.05*c),r=pow(c,.75);vec3 dir=vec3(sqrt(1.-z*z)*cos(ph),sqrt(1.-z*z)*sin(ph),z);
  float p=abs(dir.y),q=abs(dir.x*dir.x-dir.y*dir.y);
  float lobe=orbital<.5?.95:(orbital<1.5?.06+1.15*p*p:.06+1.2*q);
  vec3 cloud=dir*r*lobe*(1.35+.35*sound);
  /* each point settles in its own moment */
  float s=smoothstep(d*.55,d*.55+.45,near);
  vec3 n=unocta(normal);
  /* extra layers lay the same points a little beside themselves, along the surface */
  vec3 side=normalize(cross(n,vec3(.31,.77,.55)));vec3 here=position+(side*(a-.5)+cross(n,side)*(b-.5))*.030*min(layer,1.);
  vec3 P=mix(cloud,here,s*s*(3.-2.*s));
  vec4 w=model*vec4(P,1.);
  /* the land gives way a little where the body passes */
  vec3 to=w.xyz-body;float l=length(to);w.xyz+=normalize(to+1e-4)*.16*exp(-l*l*7.)*s;
  w.xyz+=.02*sound*s*sin(time*3.+position.x*9.)*n;
  vec3 N=normalize((model*vec4(n,0.)).xyz);vec3 V=normalize((view*vec4(N,0.)).xyz);
  float f=max(0.,dot(V,vec3(-.62,.66,.42)));float shade=.075+.44*f+.70*pow(f,3.);
  light=mix(.17+.24*(1.-r),shade,s);
  light*=1.-.80*s*exp(-l*l*6.); /* the figure casts a soft shadow */
  vec4 e=view*w;gl_Position=e;gl_PointSize=pixel*mix(1.05,2.25,s)*4.2/max(e.w,.6);
  light*=smoothstep(15.,5.,e.w);
}`,

/* The figure. Bones move it; the relief of the land in front of it is pressed into its surface. */
bodyVertex: `precision highp float;
attribute vec3 position; attribute vec2 normal; attribute vec3 bone; attribute float index;
uniform vec4 bones[63]; uniform mat4 view, place, inverseLand; uniform sampler2D relief;
uniform float time, mold, tile, tiles, pixel, sound; uniform vec3 mid; uniform float radius;
varying float light;` + HASH + `
vec3 turn(int i,vec4 v){return vec3(dot(bones[i],v),dot(bones[i+1],v),dot(bones[i+2],v));}
float land(vec2 p){vec2 u=clamp(p*.5+.5,.02,.98);return texture2D(relief,vec2(u.x,(tile+u.y)/tiles)).r;}
void main(){
  vec4 p=vec4(position*radius+mid,1.);vec4 n=vec4(unocta(normal),0.);int a=int(bone.x+.5)*3,b=int(bone.y+.5)*3;float share=bone.z/255.;
  vec3 q=mix(turn(b,p),turn(a,p),share),m=normalize(mix(turn(b,n),turn(a,n),share));
  vec4 w=place*vec4(q,1.);vec3 N=normalize((place*vec4(m,0.)).xyz);
  /* the body in the frame of the land: which mountains are in front of it? */
  vec2 uv=(inverseLand*w).xy*1.5;float e=.035,h=land(uv),hx=land(uv+vec2(e,0.))-h,hy=land(uv+vec2(0.,e))-h;
  float k=mold;w.xyz+=N*max(h-.5,-.13)*.135*k;
  vec3 T=normalize(cross(vec3(0.,1.,.01),N)),B=cross(N,T);N=normalize(N-(T*hx+B*hy)*8.5*k);
  /* some of it crumbles towards the land, like sand */
  float r=h1(index*.733),g=smoothstep(.86,1.,r)*k;float f=fract(time*.045+h1(index*.317));
  vec3 fall=vec3(h1(index*.11)-.5,h1(index*.19)-.62,-.5-.5*r)*vec3(.5,.7,.9)*f;w.xyz+=g*(place*vec4(fall*.9,0.)).xyz;
  w.xyz+=.012*sound*N*sin(time*5.+q.y*20.);
  vec3 V=normalize((view*vec4(N,0.)).xyz);
  float f0=max(0.,dot(V,vec3(-.62,.62,.48)));light=.07+.62*f0+.75*pow(f0,3.)+.16*pow(1.-abs(V.z),2.5);light*=1.-g*f*.7;
  vec4 c=view*w;gl_Position=c;gl_PointSize=pixel*1.75*4.2/max(c.w,.6);
}`,

pointFragment: `precision mediump float; varying float light;
void main(){vec2 c=gl_PointCoord-.5;if(dot(c,c)>.25)discard;gl_FragColor=vec4(vec3(light),1.);}`,

quadVertex: `attribute vec2 a; varying vec2 u; void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}`,

/* The camera: halation, grain, a slightly loose gate, dust, a dark edge. */
film: `precision highp float; varying vec2 u; uniform sampler2D image; uniform vec2 size; uniform float frame, pixel, fade;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  float A=size.x/size.y;vec2 one=pixel/size,v=u+(vec2(h(vec2(frame,1.)),h(vec2(frame,2.)))-.5)*1.1*one;
  float c=texture2D(image,v).r,b=0.,w=0.;for(int i=0;i<8;i++){float a=float(i)*.785;vec2 d=vec2(cos(a),sin(a))*one;b+=texture2D(image,v+d*2.2).r;w+=texture2D(image,v+d*8.).r;}
  float x=c*.80+b/8.*.62+w/8.*.34;x=1.-exp(-x*1.55);
  vec2 g=floor(u*size/pixel);float n=(h(g*.5+floor(frame)*vec2(13.1,7.7))+h(floor(g*.5)+frame*vec2(3.7,9.1))+h(g+frame*31.))/3.-.5;
  x+=n*.46*(.22+.80*sqrt(max(x,0.)));
  vec2 q=u-.5;x*=1.-.95*pow(dot(q,q)*1.8,1.3);x*=1.+.04*(h(vec2(frame,5.))-.5);
  for(int i=0;i<2;i++){float f=float(i);vec2 o=vec2(h(vec2(frame,f+7.)),h(vec2(frame,f+11.)));float r=length((u-o)*vec2(A,1.));x=mix(x,.85,(1.-smoothstep(.001,.003,r))*step(.8,h(vec2(f,frame+3.))));}
  gl_FragColor=vec4(vec3(max(x,.018+.03*(n+.5))*fade)*vec3(1.,.99,.97),1.);
}`
};
