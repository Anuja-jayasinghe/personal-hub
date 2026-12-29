/* The two shaders of the 404 (board E7-flow, DESIGN approved C331, C332), copied from the board unchanged. */

export const HOLE_SHADER = `precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uCam; uniform float uFeed; uniform vec2 uPos; uniform float uFar; uniform float uDeep; uniform float uFade;

float hash(vec3 p){ p=fract(p*0.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }

vec3 stars(vec3 d){
  vec3 c=vec3(0.);
  for(int i=0;i<2;i++){
    float sc=70.+float(i)*90.;
    vec3 p=d*sc; vec3 id=floor(p); vec3 f=fract(p)-.5;
    float h=hash(id+float(i)*7.3);
    if(h>.982){
      float r=length(f);
      float b=smoothstep(.16,.0,r)*(h-.982)*55.;
      vec3 col=mix(vec3(.62,.76,1.),vec3(1.,.92,.82),hash(id.yzx));
      c+=col*b;
    }
  }
  float n=fbm(d*3.2+3.);
  c+=vec3(.05,.08,.16)*smoothstep(.5,.85,n)*.7;
  return c;
}

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  uv=mat2(.97,-.24,.24,.97)*(uv-uPos*(1.-uFeed));
  float yaw=uCam.x, pit=uCam.y;
  float R=mix(uFar,2.1,1.-pow(1.-uFeed*uFeed,2.)); R=mix(R,1.02,uDeep);
  vec3 ro=R*vec3(cos(pit)*sin(yaw), sin(pit), cos(pit)*cos(yaw));
  vec3 fw=normalize(-ro);
  vec3 rt=normalize(cross(vec3(0.,1.,0.),fw));
  vec3 up=cross(fw,rt);
  vec3 rd=normalize(fw*1.55+rt*uv.x+up*uv.y);

  vec3 p=ro, v=rd;
  vec3 col=vec3(0.), glow=vec3(0.); float tr=1.;
  float feed=uFeed;
  for(int i=0;i<150;i++){
    float r=length(p);
    if(r<1.0){ tr=0.; glow*=.0; break; }
    float dt=max(.035,.07*(r-.85));
    vec3 h=cross(p,v); float h2=dot(h,h);
    vec3 acc=-1.5*h2*p/(r*r*r*r*r);
    v=normalize(v+acc*dt);
    vec3 pn=p+v*dt;
    // glow of the photon ring
    glow+=tr*vec3(.45,.62,1.)*exp(-pow((r-1.55)*3.2,2.))*.055*dt*(1.+feed);
    if(p.y*pn.y<0.){
      float t=p.y/(p.y-pn.y);
      vec3 hp=mix(p,pn,t);
      float rr=length(hp.xz);
      if(rr>2.5 && rr<8.0){
        // the gas turns for ever: two overlapping passes fade into each other, so it never winds up or jumps
        vec2 ud=hp.xz/rr; float om=2.1/pow(rr,1.1);
        float f1=fract(uTime/16.), f2=fract(uTime/16.+.5);
        float a1=om*(f1-.5)*16., a2=om*(f2-.5)*16.;
        vec2 d1=mat2(cos(a1),-sin(a1),sin(a1),cos(a1))*ud*1.9, d2=mat2(cos(a2),-sin(a2),sin(a2),cos(a2))*ud*1.9;
        float mx=abs(2.*f1-1.);
        float n1=mix(fbm(vec3(rr*2.6,d1)),fbm(vec3(rr*2.6+7.,d2)),mx);
        float n2=mix(fbm(vec3(rr*7.,d1*2.)),fbm(vec3(rr*7.+9.,d2*2.)),mx);
        float dens=smoothstep(.2,.9,n1)*.8+.35*n2;
        float inner=smoothstep(2.5,3.3,rr), outer=1.-smoothstep(5.4,8.0,rr);
        vec3 vel=normalize(vec3(-hp.z,0.,hp.x));
        float dopp=1.+.75*dot(vel,v);
        float I=pow(max(dopp,.15),3.2)*dens*inner*outer;
        float T=pow(2.5/rr,.9);
        vec3 hot=mix(vec3(.28,.5,1.),vec3(1.,.97,.92),smoothstep(.35,1.,T));
        vec3 em=hot*I*(1.5+feed*.5);
        float a=clamp(I*.9,0.,.92);
        col+=tr*em*a*1.8;
        tr*=1.-a*.85;
      }
    }
    p=pn;
    if(r>uFar+9. && dot(p,v)>0.) break;
  }
  col+=glow+tr*stars(v);
  // faint lens halo around the hole
  float vign=1.-.2*dot(uv,uv);
  col*=vign;
  col=1.-exp(-col*1.25);
  col=pow(col,vec3(.92));
  gl_FragColor=vec4(col*uFade,1.);
}
`;

export const MARK_SHADER = `precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uCam; uniform float uFeed; uniform vec3 uView; uniform float uBg; uniform float uWake; uniform float uPulse;
float hash(vec3 p){ p=fract(p*0.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }

vec3 stars(vec3 d){
  vec3 c=vec3(0.);
  for(int i=0;i<2;i++){
    float sc=70.+float(i)*90.;
    vec3 p=d*sc; vec3 id=floor(p); vec3 f=fract(p)-.5;
    float h=hash(id+float(i)*7.3);
    if(h>.982){
      float r=length(f);
      float b=smoothstep(.16,.0,r)*(h-.982)*55.;
      vec3 col=mix(vec3(.62,.76,1.),vec3(1.,.92,.82),hash(id.yzx));
      c+=col*b;
    }
  }
  float n=fbm(d*3.2+3.);
  c+=vec3(.05,.08,.16)*smoothstep(.5,.85,n)*.7;
  return c;
}

mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }

float seg(vec3 p,vec2 a,vec2 b){vec2 q=p.xy-a,s=b-a;float h=clamp(dot(q,s)/dot(s,s),0.,1.);return length(vec3(q-s*h,p.z));}
float part0(vec3 p){float d=1e3;d=min(d,seg(p,vec2(-0.060,1.172),vec2(0.909,1.172))-.036);d=min(d,seg(p,vec2(0.909,1.172),vec2(0.909,0.647))-.036);d=min(d,seg(p,vec2(-0.060,1.172),vec2(-0.069,0.638))-.036);d=min(d,seg(p,vec2(-0.069,0.638),vec2(0.297,0.638))-.036);d=min(d,seg(p,vec2(-0.060,1.172),vec2(0.909,0.647))-.036);d=min(d,seg(p,vec2(0.297,0.638),vec2(0.909,0.647))-.036);d=min(d,length(p-vec3(-0.060,1.172,0.))-.078);d=min(d,length(p-vec3(0.909,0.647,0.))-.078);d=min(d,length(p-vec3(0.297,0.638,0.))-.078);return d;}
float part1(vec3 p){float d=1e3;d=min(d,seg(p,vec2(0.909,0.647),vec2(0.858,-0.659))-.036);d=min(d,seg(p,vec2(0.297,0.638),vec2(0.272,0.052))-.036);d=min(d,seg(p,vec2(0.272,0.052),vec2(0.272,-0.517))-.036);d=min(d,seg(p,vec2(-0.888,-0.073),vec2(-0.319,-0.073))-.036);d=min(d,seg(p,vec2(-0.319,-0.073),vec2(-0.319,-0.453))-.036);d=min(d,seg(p,vec2(-0.319,-0.453),vec2(-0.276,-0.517))-.036);d=min(d,seg(p,vec2(-0.871,-0.517),vec2(-0.886,-0.363))-.036);d=min(d,seg(p,vec2(-0.886,-0.363),vec2(-0.888,-0.194))-.036);d=min(d,seg(p,vec2(-0.888,-0.194),vec2(-0.888,-0.073))-.036);d=min(d,seg(p,vec2(0.909,0.647),vec2(0.272,0.052))-.036);d=min(d,seg(p,vec2(0.272,0.052),vec2(0.858,-0.659))-.036);d=min(d,seg(p,vec2(-0.888,-0.073),vec2(-0.276,-0.517))-.036);d=min(d,length(p-vec3(0.272,0.052,0.))-.078);d=min(d,length(p-vec3(-0.276,-0.517,0.))-.078);d=min(d,length(p-vec3(-0.888,-0.073,0.))-.078);return d;}
float part2(vec3 p){float d=1e3;d=min(d,seg(p,vec2(0.272,-0.517),vec2(0.125,-0.651))-.036);d=min(d,seg(p,vec2(-0.276,-0.517),vec2(-0.095,-0.647))-.036);d=min(d,seg(p,vec2(-0.095,-0.647),vec2(0.125,-0.651))-.036);d=min(d,seg(p,vec2(0.858,-0.659),vec2(0.830,-0.726))-.036);d=min(d,seg(p,vec2(0.830,-0.726),vec2(0.789,-0.819))-.036);d=min(d,seg(p,vec2(0.789,-0.819),vec2(0.737,-0.905))-.036);d=min(d,seg(p,vec2(0.737,-0.905),vec2(0.676,-0.973))-.036);d=min(d,seg(p,vec2(0.676,-0.973),vec2(0.605,-1.034))-.036);d=min(d,seg(p,vec2(0.605,-1.034),vec2(0.522,-1.086))-.036);d=min(d,seg(p,vec2(0.522,-1.086),vec2(0.424,-1.129))-.036);d=min(d,seg(p,vec2(0.424,-1.129),vec2(0.315,-1.164))-.036);d=min(d,seg(p,vec2(0.315,-1.164),vec2(0.198,-1.185))-.036);d=min(d,seg(p,vec2(0.198,-1.185),vec2(0.069,-1.193))-.036);d=min(d,seg(p,vec2(0.069,-1.193),vec2(-0.068,-1.189))-.036);d=min(d,seg(p,vec2(-0.068,-1.189),vec2(-0.194,-1.172))-.036);d=min(d,seg(p,vec2(-0.194,-1.172),vec2(-0.302,-1.146))-.036);d=min(d,seg(p,vec2(-0.302,-1.146),vec2(-0.400,-1.108))-.036);d=min(d,seg(p,vec2(-0.400,-1.108),vec2(-0.491,-1.056))-.036);d=min(d,seg(p,vec2(-0.491,-1.056),vec2(-0.578,-0.988))-.036);d=min(d,seg(p,vec2(-0.578,-0.988),vec2(-0.659,-0.907))-.036);d=min(d,seg(p,vec2(-0.659,-0.907),vec2(-0.728,-0.819))-.036);d=min(d,seg(p,vec2(-0.728,-0.819),vec2(-0.788,-0.728))-.036);d=min(d,seg(p,vec2(-0.788,-0.728),vec2(-0.836,-0.631))-.036);d=min(d,seg(p,vec2(-0.836,-0.631),vec2(-0.871,-0.517))-.036);d=min(d,seg(p,vec2(0.125,-0.651),vec2(0.858,-0.659))-.036);d=min(d,seg(p,vec2(0.125,-0.651),vec2(-0.194,-1.172))-.036);d=min(d,seg(p,vec2(-0.276,-0.517),vec2(-0.194,-1.172))-.036);d=min(d,length(p-vec3(0.858,-0.659,0.))-.078);d=min(d,length(p-vec3(0.125,-0.651,0.))-.078);d=min(d,length(p-vec3(-0.194,-1.172,0.))-.078);return d;}
float mapJ(vec3 p){
  float bb=length(max(abs(p-vec3(0.,.05,0.))-vec3(1.45,1.75,.6)-uFeed*vec3(.5),0.)); if(bb>.3) return bb;
  float k=uFeed;
  vec3 a=p-k*vec3(.045*sin(uTime*.31),.06*sin(uTime*.43+1.),.05*cos(uTime*.23))-vec3(.20*k,.26*k,.12*k); a.xy=rot(-.20*k)*a.xy; a.xz=rot(.35*k)*a.xz;
  vec3 b=p-k*vec3(.045*sin(uTime*.27),.06*sin(uTime*.37+1.),.05*cos(uTime*.19))-vec3(.10*k,-.02*k,-.18*k); b.xy=rot(.10*k)*b.xy; b.xz=rot(-.25*k)*b.xz;
  vec3 c=p-k*vec3(.045*sin(uTime*.35),.06*sin(uTime*.29+1.),.05*cos(uTime*.21))-vec3(-.28*k,-.10*k,.16*k); c.xy=rot(.24*k)*c.xy; c.xz=rot(.30*k)*c.xz;
  return min(part0(a),min(part1(b),part2(c)));
}
vec3 env(vec3 d){
  vec3 c=mix(vec3(.004,.006,.012),vec3(.02,.03,.06),smoothstep(-.4,.8,d.y));
  // soft boxes
  float top=smoothstep(.55,.9,d.y)*smoothstep(1.1,.5,abs(d.x))*smoothstep(1.1,.4,abs(d.z+.2));
  c+=vec3(1.,.98,.95)*top*4.2;
  float l=smoothstep(.2,.55,-d.x)*smoothstep(.9,.1,abs(d.y-.15))*smoothstep(.2,-.4,d.z);
  c+=vec3(.55,.7,1.)*l*3.2;
  float r=smoothstep(.35,.7,d.x)*smoothstep(.7,.1,abs(d.y))*smoothstep(.5,-.6,d.z+.3);
  c+=vec3(1.,.9,.8)*r*1.6;
  float back=smoothstep(.2,.9,-d.z)*smoothstep(.5,.0,abs(d.y-.1));
  c+=vec3(.12,.3,.9)*back*.5; c+=vec3(.9,.95,1.)*smoothstep(.75,.95,d.z)*1.2;
  return c;
}


vec3 nrm(vec3 p){ vec2 e=vec2(.0012,-.0012); return normalize(e.xyy*mapJ(p+e.xyy)+e.yyx*mapJ(p+e.yyx)+e.yxy*mapJ(p+e.yxy)+e.xxx*mapJ(p+e.xxx)); }
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y; float yaw=uCam.x,pit=uCam.y,D=uView.z;
  vec3 ro=D*vec3(cos(pit)*sin(yaw),sin(pit),cos(pit)*cos(yaw)), fw=normalize(-ro), rt=normalize(cross(fw,vec3(0.,1.,0.))), up=cross(rt,fw);
  vec2 q=uv-uView.xy; vec3 rd=normalize(fw*1.7+rt*q.x+up*q.y);
  float ext=2.4+uFeed*.8, t=max(0.,D-ext), hit=-1.; vec3 pos;
  for(int i=0;i<120;i++){ pos=ro+rd*t; float d=mapJ(pos); if(d<.0006*max(1.,D*.12)){hit=t;break;} t+=d*.9; if(t>D+ext) break; }
  float g=exp(-dot(q,q)*5.);
  vec3 col=(stars(rd)*.8+mix(vec3(.001,.002,.005),vec3(.02,.05,.13),g)*(.35+.65*uWake)+vec3(.10,.26,.75)*g*uPulse*.5)*uBg;
  if(hit>0.){
    vec3 n=nrm(pos); float c1=max(dot(n,-rd),0.), fr=pow(1.-c1,5.);
    vec3 c=env(reflect(rd,n))*mix(vec3(.50,.55,.66),vec3(1.),fr)*.95+vec3(.012,.015,.022);
    c+=vec3(.10,.30,.95)*(pow(1.-c1,2.5)*(.35+1.5*uWake)+.26*uWake*uWake+uPulse*1.6);
    col=c;
  }
  col=1.-exp(-col*1.2); col=pow(col,vec3(.9));
  gl_FragColor=vec4(col,1.);
}
`;
