// 9216 cubes and all the shapes they take: a wall, a storm, a tunnel, a clock, and nothing.
precision highp float; precision highp sampler2DArray;
in vec2 aCell; in vec4 aRand; in vec4 aClock;
uniform vec2 uGrid; uniform sampler2DArray tThemes; uniform float uRise, uFiles, uTime, uQ, uStorm, uTunnel, uClock, uHole, uMirror, uDrift, uAmp; uniform vec3 uHolePos, uMouseRay; uniform mat4 uVP; uniform vec3 uCam;
out vec2 vTex; out vec3 vN; out vec3 vP; flat out float vFace; flat out float vQ; flat out vec2 vCell; flat out float vSolid; out vec2 vLoc; flat out float vR; flat out float vRise;
const vec2 WALL=vec2(6.4,3.6); const float T0=-46., T1=-120.;
mat3 rx(float a){ float c=cos(a),s=sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
mat3 ry(float a){ float c=cos(a),s=sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
mat3 rz(float a){ float c=cos(a),s=sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }
vec2 bend(float z){ float w=smoothstep(T0+6.,T0-14.,z)*smoothstep(T1-6.,T1+16.,z); return vec2(sin((z-T0)*.085)*3.2,cos((z-T0)*.066)*1.5-1.)*w; }
float ease(float x){ x=clamp(x,0.,1.); return x*x*x*(x*(x*6.-15.)+10.); }
void main(){
  vec2 u=(aCell+.5)/uGrid, c=(u-.5); float r0=length(c*vec2(1.78,1.));
  vec2 cell=WALL/uGrid;
  // each cube starts a little after its neighbour
  float s=ease(uStorm*1.7-(r0*.45+aRand.x*.25)), tn=ease(uTunnel*1.8-u.x*.5-aRand.y*.3), ck=ease(uClock*1.8-aRand.z*.6-(1.-u.x)*.2), ho=ease(uHole*1.7-aRand.w*.55-abs(aClock.x)*.02);

  // the wall. Themes roll over it in waves
  float along=mix(u.x*.75+u.y*.25,u.x,tn), q=uQ-along*.72*step(.0001,uQ); q=clamp(floor(q)+ease(fract(q)*2.6),0.,5.)+floor(uFiles)+ease(fract(uFiles)*1.7-along*.7); float turn=sin(3.14159*fract(q));
  vec3 p=vec3(c*WALL,0.)+vec3(0.,2.3,-cell.x*.5+turn*.30); 
  float md=length(p.xy-uMouseRay.xy); p.z+=uMouseRay.z*exp(-md*md*5.)*.35*(1.-s);
  p.z+=uAmp*sin(r0*22.-uTime*4.)*.05;
  mat3 B=rx(q*1.5707963); vec3 size=vec3(cell.x,cell.y,cell.x)*mix(1.,.9,turn); float solid=0.;
  // in Lumen Files, folders stand out of the wall
  float rise=0.; if(uRise>.001&&q>5.5){ float side=floor(q+.5); rise=textureLod(tThemes,vec3(u.x,1.-u.y,side),1.).a*uRise*(1.-turn)*(1.-s); p.z+=rise*.5; if(mod(side,2.)<.5) size.z+=rise; else size.y+=rise; } vRise=rise;

  // the storm: a slow whirl around the way through
  float a=aRand.x*6.2832+uTime*(.10+.16*aRand.y)+uDrift, R=4.7+pow(aRand.y,1.6)*9., z=mix(5.,-47.,aRand.z);
  vec3 S=vec3(cos(a)*R,3.+sin(a)*R*.62,z+sin(uTime*.3+aRand.w*6.)*.8); S.y=abs(S.y)+.06;
  float k=sin(3.14159*s); mat3 BS=ry(aRand.w*6.28+uTime*.5*aRand.x)*rx(aRand.z*6.28+uTime*.4);
  p=mix(p,S,s)+vec3(c*7.,(aRand.w)*2.)*k*(1.2+aRand.z*2.2); size=mix(size,vec3(.05+.20*pow(aRand.w,5.)+.04*aRand.x),s);
  B=s>.001?B*mat3(1.)*ry(k*aRand.x*7.)*rx(s*0.):B; if(s>.55) B=BS;

  // the tunnel, papered with the desktop
  float th=u.y*6.2831853+1.5707963, tz=mix(T0,T1,u.x), RT=3.1+.22*sin(u.x*70.-uTime*3.)*(.5+.5*sin(th*3.+u.x*20.));
  vec2 bd=bend(tz); vec3 T=vec3(cos(th)*RT+bd.x,3.+sin(th)*RT+bd.y,tz);
  mat3 BT=mat3(vec3(0.,0.,-1.),vec3(-sin(th),cos(th),0.),vec3(-cos(th),-sin(th),0.)); BT=BT*rx(q*1.5707963);
  p=mix(p,T,tn)+vec3(sin(aRand.x*40.),cos(aRand.y*40.),0.)*sin(3.14159*tn)*2.; size=mix(size,vec3((T0-T1)/uGrid.x*.90,6.2832*RT/uGrid.y*.90,.22)*mix(1.,.8,turn),tn); if(tn>.5) B=BT;

  // the clock, over the water
  vec3 C=vec3(aClock.xy,aClock.z)+vec3(0.,0.,0.); C.z+=sin(aClock.x*1.3+uTime*1.4)*.10;
  float f=sin(3.14159*ck); p=mix(p,C,ck)+vec3(cos(aRand.x*6.28+ck*5.),abs(sin(aRand.y*6.28+ck*4.)),aRand.z-.5)*f*vec3(8.,5.,14.);
  size=mix(size,vec3(aClock.w),ck); if(ck>.35) B=ry((1.-ck)*9.*(aRand.x-.5))*rx((1.-ck)*9.*(aRand.y-.5)); solid=smoothstep(.3,.8,ck);

  // and back into the pill
  if(ho>0.){ vec3 d=p-uHolePos; float an=ho*ho*(7.+aRand.x*4.), cs=cos(an), sn=sin(an); d.xy=mat2(cs,sn,-sn,cs)*d.xy; d.z+=sin(3.14159*ho)*(2.+aRand.y*5.); float kk=pow(1.-ho,1.5); p=uHolePos+d*kk; size*=max(kk,.0)*mix(1.,.8,ho)*vec3(1.); size.x*=1.+ho*2.; B=rz(an)*B; }

  // out of your face
  size*=mix(1.,smoothstep(1.2,4.2,length(p-uCam)),smoothstep(.2,.6,s)*(1.-smoothstep(.5,1.,tn))*(1.-ck));
  vec3 v=B*(position*size)+p; vN=B*normal;
  if(uMirror>.5){ v.y=-v.y; v.x+=sin(v.z*3.+uTime*2.+v.y*6.)*.05*min(-v.y,1.5); vN.y=-vN.y; }
  vP=v; gl_Position=uVP*vec4(v,1.);
  vFace=normal.z>.5?0.:normal.y>.5?1.:normal.z<-.5?2.:normal.y<-.5?3.:4.;
  float ly=vFace<.5?position.y:vFace<1.5?-position.z:vFace<2.5?-position.y:vFace<3.5?position.z:position.y;
  vLoc=vec2(vFace>3.5?0.:position.x,ly)+.5; vTex=(aCell+vLoc)/uGrid; vQ=q; vCell=aCell; vSolid=solid; vR=aRand.w;
}
