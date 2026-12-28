precision highp float; precision highp sampler2DArray;
in vec2 vTex; in vec3 vN; in vec3 vP; flat in float vFace; flat in float vQ; flat in vec2 vCell; flat in float vSolid; in vec2 vLoc; flat in float vR; flat in float vRise; out vec4 o;
uniform sampler2DArray tThemes; uniform float uMirror, uStorm, uTunnel, uDay, uHole, uFade; uniform vec3 uCam, uAcc, uAcc2, uInk; uniform vec2 uGrid;
void main(){
  if(uMirror>.5&&vP.y>0.||uMirror<.5&&vP.y<0.&&uTunnel<.02) discard;
  float f=vFace>3.5?0.:vFace, th=clamp(f+4.*floor((vQ-f)/4.+.5),0.,8.); if(vRise>.004) th=floor(vQ+.5);
  vec3 t=texture(tThemes,vec3(vTex.x,1.-vTex.y,th)).rgb;
  // the corners of the screen are round while it's still a screen
  if(uStorm<.001){ vec2 b=abs((vTex-.5)*vec2(6.4,3.6))-vec2(3.2,1.8)+.11; if(length(max(b,0.))>.11) discard; }
  vec3 V=normalize(uCam-vP), n=normalize(vN); float d=abs(dot(n,V)), dist=length(uCam-vP);
  float flat_=1.-smoothstep(0.,.15,uStorm);
  float sh=mix(mix(.30,1.,smoothstep(.05,.75,d)),vFace>3.5?.35:mix(.4,1.,smoothstep(-.1,.8,n.z)),flat_);
  vec3 c=t*sh*(1.+.35*uTunnel);
  float loose=smoothstep(.1,.8,uStorm)*(1.-smoothstep(.3,.9,uTunnel)); c+=loose*(mix(uAcc2,uAcc,vR)*(.10+.55*pow(vR,6.))+pow(1.-d,3.)*uAcc*.35);
  vec3 k=mix(uInk,vec3(1.),pow(1.-d,2.)*.25)*mix(.45,1.15,smoothstep(.0,.9,n.z*.7+n.y*.45)); c=mix(c,k,vSolid);
  c+=uHole*uAcc*.35*vSolid*(1.-uDay);
  float fog=exp(-max(dist-26.,0.)*.055*(1.-vSolid)); c*=mix(fog,1.,uDay*.4);
  if(dist<1.1) discard;
  float a=1.; if(uMirror>.5){ a=.38*exp(vP.y*.22)*(1.-smoothstep(.2,.8,uTunnel)*(1.-vSolid)); }
  o=vec4(c,a*uFade);
}
