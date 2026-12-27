precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D tDiffuse; uniform float uSpeed, uTime, uFlash, uDay, uPull; uniform vec2 uHoleS; uniform vec3 uAcc; uniform float uAspect;
void main(){
  vec2 u=vUv, c=u-.5; 
  vec2 h=(u-uHoleS)*vec2(uAspect,1.); float r=length(h); u-=(h/vec2(uAspect,1.))*uPull*.10/(r*r*6.+.12);      // space bends round the pill
  float k=(.0012+abs(uSpeed)*.016)*dot(c,c)*4.; vec3 x=vec3(0.); vec3 w=vec3(0.);
  // colours pull apart towards the edges, more the faster you go
  for(int i=0;i<6;i++){ float f=float(i)/5.; vec3 m=vec3(smoothstep(.6,0.,f),1.-abs(f*2.-1.),smoothstep(.4,1.,f)); x+=texture(tDiffuse,u-c*k*(f*2.-1.)*2.-c*abs(uSpeed)*f*.035*dot(c,c)*4.).rgb*m; w+=m; }
  x/=w;
  x=1.-exp(-max(x,0.)*1.25); x*=1.14; x=clamp(x,0.,1.); x=mix(x,x*x*(3.-2.*x),.35);
  x*=1.-dot(c,c)*mix(.7,.10,uDay); x+=uFlash*mix(uAcc,vec3(1.),.7);
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*97.,vec2(12.9898,78.233)))*43758.5453); x+=(g-.5)*.018;
  o=vec4(x,1.);
}
