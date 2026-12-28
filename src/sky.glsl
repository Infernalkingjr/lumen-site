// The whole background in one pass: night sky, aurora, sun, water and the glass pill that everything comes out of.
precision highp float; precision highp sampler2DArray;
in vec2 vUv; out vec4 o;
uniform vec3 uCam, uRight, uUp, uFwd; uniform vec2 uTan; uniform float uTime;
uniform float uAurora, uReveal, uShock, uShockA, uCore, uPill, uFace, uWord, uWordY, uDay, uDim, uDusk;
uniform vec3 uPos, uHalf, uSun, uAcc, uAcc2, uMouse; uniform float uRound; uniform float uTheme;
uniform sampler2D tWord, tNoise, tAurora, tVideo; uniform float uVid; uniform sampler2DArray tThemes;
const vec2 WORD = vec2(11.5, 3.2);

float n2(vec2 p){ return texture(tNoise, p/128.).r; }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }

// drawn once per frame on its own map, because the water and the glass look at it too
vec3 aurora(vec3 rd){ if(rd.y<.015||uAurora<.003) return vec3(0); float a=abs(atan(rd.x,-rd.z)); a=a>1.9?3.8-a:a; return texture(tAurora,vec2(sign(rd.x)*a/3.8+.5,sqrt(rd.y))).rgb; }
vec3 sky(vec3 ro, vec3 rd, float jit){
  float y=max(rd.y,0.);
  vec3 night=mix(uAcc*.10+vec3(.008,.012,.03),vec3(.004,.006,.016),smoothstep(0.,.55,y))*(.25+.75*max(uAurora,uDay));
  if(uDay<.98){
    vec2 g=vec2(atan(rd.x,-rd.z)*85.,rd.y*90.), id=floor(g); float s=hash(id);
    float st=step(.955,s)*smoothstep(.17,.0,length(fract(g)-.5-(vec2(hash(id+7.),hash(id+3.))-.5)*.5));
    night+=st*(.35+.65*sin(uTime*(1.+s*3.)+s*90.)*.5+.3)*.75*smoothstep(.02,.2,rd.y)*max(uAurora,.12);
    night+=aurora(rd);
  }
  if(uDay<.004) return night;
  float sd=max(dot(rd,uSun),0.);
  vec3 noon=mix(vec3(.80,.90,.97),vec3(.24,.50,.86),pow(y,.55)), dusk=mix(vec3(1.,.55,.30),vec3(.24,.20,.46),pow(y,.45));
  vec3 day=mix(noon,dusk,uDusk);
  float cl=n2(rd.xz/(y+.12)*2.2+uTime*.06)*.6+n2(rd.xz/(y+.12)*5.+uTime*.1)*.4;
  day=mix(day,mix(vec3(1.),vec3(1.,.62,.48),uDusk),smoothstep(.52,.86,cl)*.55*smoothstep(.02,.22,y));
  day+=mix(vec3(1.,.9,.7),vec3(1.,.42,.16),uDusk)*(pow(sd,18.)*.26+smoothstep(.9972,.9979,sd)*1.6);
  return mix(night,day,uDay);
}
void word(vec3 ro, vec3 rd, inout vec3 c){
  if(uWord<.002||abs(rd.z)<.001) return;
  float t=(uPos.z-4.2-ro.z)/rd.z; vec3 p=ro+rd*t; vec2 q=(p.xy-vec2(0.,uWordY))/WORD+.5;
  if(t>0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&p.y>0.){
    float a=textureLod(tWord,q,.6).r, d=length((p.xy-uPos.xy)*vec2(.55,1.)), lit=min(uCore,1.)*1.25*exp(-d*.5)+min(uAurora,1.)*.78;
    c=mix(c,mix(uAcc,vec3(1.),.5)*min(lit,.80),a*uWord);
  }
}
vec3 world(vec3 ro, vec3 rd, float jit){ vec3 c=sky(ro,rd,jit); word(ro,rd,c); return c; }
float box(vec3 p){ vec3 q=abs(p)-uHalf+uRound; float e=min(uRound,uHalf.z); vec2 w=vec2(length(max(q.xy,0.))+min(max(q.x,q.y),0.)-uRound,abs(p.z)-uHalf.z+e); return min(max(w.x+e,w.y),0.)+length(max(w+vec2(e,0.),0.))-e; }
// how close a ray gets to the light inside
float glow(vec3 ro, vec3 rd){
  vec3 a=ro-uPos; float L=max(uHalf.x-uRound,.001);
  float b=rd.x, d=dot(rd,a), e=a.x, den=max(1.-b*b,1e-4); float s=clamp((e-b*d)/den,-L,L), t=max(b*s-d,0.);
  s=clamp(e+rd.x*t,-L,L); return length(a+rd*t-vec3(s,0,0));
}
vec3 screen(vec2 p){ vec2 q=p/(uHalf.xy*2.)+.5; float a=floor(uTheme); vec3 c=textureLod(tThemes,vec3(q.x,1.-q.y,a),0.).rgb; return uVid>.001?mix(c,textureLod(tVideo,q,0.).rgb,uVid):c; }
vec3 dots(vec2 p){   // the workspaces, like on the real island
  float d=1e3; for(int i=0;i<5;i++){ float x=-.52+float(i)*.15+(i>1?.09:0.); float l=i==1?.055:0.; if(i==1)x+=.045; vec2 q=vec2(max(abs(p.x-x)-l,0.),p.y); d=min(d,length(q)-.031); }
  return vec3(smoothstep(.008,-.008,d));
}
void main(){
  vec2 uv=vUv*2.-1.; vec3 rd=normalize(uFwd+uRight*uv.x*uTan.x+uUp*uv.y*uTan.y), ro=uCam;
  float jit=hash(gl_FragCoord.xy+fract(uTime)*61.); vec3 c; bool line=uPill>.001;
  float flat_=smoothstep(.5,1.5,uHalf.y);
  if(rd.y<0.){
    float t=-ro.y/rd.y; vec3 p=ro+rd*t; float far=1./(1.+t*.10);
    vec2 w=p.xz; float e=.09; vec2 tm=vec2(uTime*.35,uTime*.22);
    #define H(q) (n2((q)*3.1+tm)+.6*n2((q)*vec2(6.3,7.9)-tm*1.6))
    float h0=H(w); vec2 g=vec2(H(w+vec2(e,0.))-h0,H(w+vec2(0.,e))-h0)/e*.032;
    float r=length(w-uPos.xz)+1e-3; float k=(r-uShock); g+=normalize(w-uPos.xz)*uShockA*exp(-k*k*5.)*cos(k*9.)*.9;
    for(int i=0;i<3;i++){ float kk=k+float(i+1)*1.1; g+=normalize(w-uPos.xz)*uShockA*.35*exp(-kk*kk*6.)*cos(kk*10.); }
    float m=length(w-uMouse.xy)+1e-3; g+=normalize(w-uMouse.xy)*sin(m*13.-uTime*9.)*exp(-m*1.5)*.10*uMouse.z;
    vec3 n=normalize(vec3(-g.x*far,1.,-g.y*far)), rf=reflect(rd,n); rf.y=abs(rf.y)+.002; rf=normalize(rf);
    float fr=mix(.42,1.,pow(1.-max(dot(-rd,n),0.),3.));
    c=world(p,rf,jit)*fr*mix(.86,.92,uDay)+uDay*vec3(.0,.03,.05);
    if(line){
      float d=glow(p,rf); c+=mix(uAcc,vec3(1.),exp(-d*7.))*uCore*(exp(-d*3.6)*.75+.022/(.12+d*d))*exp(-t*.045)*fr*(1.-flat_);
      float tz=(uPos.z+uHalf.z-p.z)/rf.z; vec3 q=p+rf*tz-uPos;
      if(tz>0.&&uFace>.001){ vec2 b=abs(q.xy)-uHalf.xy+uRound; float s=length(max(b,0.))-uRound; c=mix(c,screen(q.xy)*fr,smoothstep(.03,-.03,s)*uFace*uPill); }
    }
    word(ro,rd,c);
  } else c=world(ro,rd,jit);
  if(line){
    float d=glow(ro,rd); c+=uAcc*uCore*uPill*(.012/(.05+d*d)+exp(-d*2.4)*.09)*(1.-flat_*.92);
    vec3 a=ro-uPos; float R=length(uHalf)+.05, b=dot(a,rd), disc=b*b-dot(a,a)+R*R;
    if(disc>0.){
      float t=max(-b-sqrt(disc),0.), end=-b+sqrt(disc), px=1e3; bool hit=false;
      for(int i=0;i<56;i++){ float s=box(a+rd*t); px=min(px,s/max(t*uTan.y*.0022,1e-5)); if(s<.0007){hit=true;break;} t+=s*.92; if(t>end)break; }
      if(hit){
        vec3 p=a+rd*t; vec2 e=vec2(.0012,0.);
        vec3 n=normalize(vec3(box(p+e.xyy)-box(p-e.xyy),box(p+e.yxy)-box(p-e.yxy),box(p+e.yyx)-box(p-e.yyx)));
        float f=pow(1.-max(dot(-rd,n),0.),4.);
        vec3 rf=reflect(rd,n); if(rf.y<0.) rf.y*=-1.; vec3 rr=refract(rd,n,.70); vec3 q=ro+rd*t;
        // three slightly different bends make the coloured edge real glass has
        vec3 g; vec3 r1=refract(rd,n,.735); g.r=world(q,rr*vec3(1.,sign(rr.y+.08),1.),jit).r; g.b=world(q,r1*vec3(1.,sign(r1.y+.08),1.),jit).b; g.g=(g.r+g.b)*.5;
        float in_=glow(q,rr); vec3 hot=mix(uAcc,vec3(1.),exp(-in_*16.));
        vec3 glass=g*.75+hot*uCore*(exp(-in_*11.)*1.05+.05)+world(q,rf,jit)*(f*.95+.05)+vec3(1.)*pow(max(dot(rf,normalize(vec3(-.4,.8,.45))),0.),60.)*.8;
        glass+=dots(p.xy/vec2(1.))*step(.5,n.z)*uCore*.9*(1.-uFace);
        vec3 face=mix(glass,screen(p.xy)*(1.+.25*(1.-uFace))+f*.2,uFace*smoothstep(.4,.9,n.z));
        c=mix(c,face,uPill);
      }
    }
  }
  o=vec4(c*uDim,1.);
}
