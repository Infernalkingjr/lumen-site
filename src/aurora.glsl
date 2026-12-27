precision highp float; in vec2 vUv; out vec4 o; uniform float uTime,uAurora,uReveal; uniform vec3 uCam,uAcc,uAcc2; uniform sampler2D tNoise;
float n2(vec2 p){ return texture(tNoise,p/128.).r; }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 aurora(vec3 ro, vec3 rd, float jit){
  if(rd.y<.015||uAurora<.003) return vec3(0);
  vec3 c=vec3(0); float flash=uAurora;
  for(int i=0;i<34;i++){
    float h=(float(i)+.25+jit*.5)/34.;
    vec2 q=rd.xz/(rd.y+.16)*(1.+h*.62); vec2 p=q*4.2+vec2(ro.x*.05,ro.z*.03);
    float far=length(q);
    p+=2.2*vec2(n2(p*.9+uTime*.22),n2(p.yx*.9+31.-uTime*.17))-1.1;
    float a=n2(p*vec2(1.15,.55)+vec2(uTime*.10,3.));
    float r=pow(1.-abs(2.*a-1.),11.);
    float b=n2(p*vec2(.7,.42)+vec2(60.,-uTime*.08)); r+=.55*pow(1.-abs(2.*b-1.),15.);
    r*=.35+1.1*n2(p*7.+vec2(uTime*.5,0.));                          // the fine rays in a curtain
    r*=smoothstep(uReveal,uReveal*.6,far)*smoothstep(0.,.10,h);
    vec3 k=mix(uAcc2,uAcc,smoothstep(.05,.55,h)); k=mix(k,uAcc*vec3(.95,.55,1.15),smoothstep(.55,1.,h));
    c+=k*r*exp(-h*3.1);
  }
  c*=.65; return (c*c*.05+c*.115)*flash*smoothstep(.015,.16,rd.y);
}
void main(){ float a=(vUv.x-.5)*3.8,y=vUv.y*vUv.y,r=sqrt(max(1.-y*y,0.)); o=vec4(aurora(uCam,vec3(sin(a)*r,y,-cos(a)*r),hash(gl_FragCoord.xy)),1.); }
