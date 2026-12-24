// The 3D drawing: the joint, torch, rod, arc, bench and camera. Units are real inches. Joint shapes are in joints.js.
import * as THREE from './three.js?v=10';
import { Droplets } from './droplets.js?v=10';
import { OrbitControls } from './three.js?v=10';
import { mergeGeometries } from './three.js?v=10';
import { Deposits } from './deposits.js?v=10';
import { SHAPE, toYZ, inside } from './joints.js?v=10';
import { Shop } from './shop.js?v=10';
import { AROUND } from './tube.js?v=10';
import { positioner } from './posit.js?v=10';
import { GLSL as HOLE, MAXH } from './holes.js?v=10';
import { CUPS, stick } from './cups.js?v=10';
import { GLSL as BRAID, N as LOBES } from './braid.js?v=10';

let XM = 1.75;                                                    // middle of the part, along the weld
const S2 = Math.SQRT1_2, lin = (r, g, b) => new THREE.Color(r, g, b);
// model to world: x runs along the joint (right to left on screen), u is across it, z is out of it. CS = how the joint sits: turned 45 degrees or flat
let BR = 0, SP = 0;                                               // on a tube: its radius, and which spot along the weld is at the top right now
const CS = new THREE.Vector2(S2, S2), W = (x, u, z, out = new THREE.Vector3()) => BR ? out.set(-Math.sin((x - SP) / BR) * (BR + z), Math.cos((x - SP) / BR) * (BR + z) - BR, u) : out.set(XM - x, z * CS.x - u * CS.y, z * CS.y + u * CS.x);
const OUT = new THREE.Vector3(0, S2, S2);                       // straight out of the joint

/* ---------- metal: plate, bead and puddle in one surface ---------- */
// Soft fill light from the shop is one color here instead of a texture lookup per pixel. Steel barely shows the difference.
const flat = s => s.replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/vec4 envMapColor = textureCubeUV\( envMap, envMapRotation \* worldNormal, 1\.0 \);\s*return PI \* envMapColor\.rgb \* envMapIntensity;/, 'return PI * mix( vec3( .16, .155, .15 ), vec3( .62, .61, .59 ), ( envMapRotation * worldNormal ).y * .5 + .5 ) * envMapIntensity;'));
const HEAD = `
#define SATIN .45
uniform highp sampler2D uA; uniform highp sampler2D uB; uniform vec3 uCubeP, uArcP, uEye;
#ifdef STRIP
uniform samplerCube uCube;
#endif
 varying vec2 vG;
#ifdef STRIP
varying vec2 vP;
#else
varying vec3 vH;
#endif
 uniform vec2 uBs, uCS; uniform vec3 uBk; uniform vec4 uSeam; uniform float uUm, uDF, uI, uTime, uSurge, uYC, uPu, uRip, uHz, uR, uLip, uFlt; uniform vec4 uOld; vec3 bT=vec3(-1.,0.,0.), bO=vec3(0.,1.,0.), bA=vec3(0.,0.,1.);      // along, out and across, in the world
${HOLE}
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float nw(vec2 p,float P){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=mod(i.x,P),b=mod(i.x+1.,P); return mix(mix(h1(vec2(a,i.y)),h1(vec2(b,i.y)),f.x),mix(h1(vec2(a,i.y+1.)),h1(vec2(b,i.y+1.)),f.x),f.y); }      // the same, but it meets itself going around a tube
float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h1(vec2(i,3.7)),h1(vec2(i+1.,3.7)),f); }
vec3 heat(float t){                                   // the colors stainless goes through as the oxide gets thicker
  vec3 c=vec3(.50,.49,.475);
  c=mix(c,vec3(.80,.66,.38),smoothstep(170.,300.,t)); c=mix(c,vec3(.84,.50,.11),smoothstep(290.,410.,t)); c=mix(c,vec3(.64,.27,.055),smoothstep(410.,490.,t));
  c=mix(c,vec3(.42,.075,.15),smoothstep(490.,535.,t)); c=mix(c,vec3(.17,.045,.38),smoothstep(530.,575.,t)); c=mix(c,vec3(.035,.10,.55),smoothstep(572.,622.,t));
  c=mix(c,vec3(.085,.30,.72),smoothstep(640.,705.,t)); c=mix(c,vec3(.42,.64,.78),smoothstep(715.,775.,t)); c=mix(c,vec3(.80,.74,.60),smoothstep(785.,850.,t)); c=mix(c,vec3(.80,.60,.60),smoothstep(880.,930.,t));
  return mix(c,vec3(.17,.165,.16),smoothstep(960.,1040.,t)); }
vec4 grid(sampler2D s,vec2 uv){ vec2 sz=vec2(textureSize(s,0)), q=uv*sz-.5, f=fract(q), c=floor(q), f2=f*f, f3=f2*f;
  vec2 w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, g0=w0+w1, g1=w2+w3, a=(c-.5+w1/g0)/sz, b=(c+1.5+w3/g1)/sz;
  return (texture(s,a)*g0.x+texture(s,vec2(b.x,a.y))*g1.x)*g0.y+(texture(s,vec2(a.x,b.y))*g0.x+texture(s,b)*g1.x)*g1.y; }
// p = (along, across). bPh counts deposits, so whole numbers are the lines between them. bP counts pulses.
float bF,bPh,bAm,bSeam,bZ,bP; vec2 bG,bZg,bPg,bFg;
void bead(vec2 p){
  ivec2 sz=textureSize(uA,0); vec2 q=vec2(p.x,p.y+uYC)/uDF-.5, f=fract(q); ivec2 c=ivec2(floor(q)); vec2 f2=f*f, f3=f2*f, w[4], d[4];
  w[0]=(1.-3.*f+3.*f2-f3)/6.; w[1]=(4.-6.*f2+3.*f3)/6.; w[2]=(1.+3.*f+3.*f2-3.*f3)/6.; w[3]=f3/6.; d[0]=-.5*(1.-f)*(1.-f); d[1]=(-4.*f+3.*f2)*.5; d[2]=(1.+2.*f-3.*f2)*.5; d[3]=.5*f2;
  vec4 t[16]; float b1=-1., b0=-1., r1=-1., r0=-1., p1=0., p0=0., nu=0.; bF=0.; bZ=0.; bZg=bFg=vec2(0.);
  for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec4 s=texelFetch(uA,clamp(c+ivec2(i-1,j-1),ivec2(0),sz-1),0); t[j*4+i]=s; float k=w[i].x*w[j].y; bF+=k*s.b; bZ+=k*s.a; vec2 e=vec2(d[i].x*w[j].y,w[i].x*d[j].y); bZg+=s.a*e; bFg+=s.b*e; if(s.r>=uOld.x&&s.r>=0.){ nu+=k; if(k>b1){ b1=k; r1=s.r; p1=floor(s.g)/64.; } } else if(s.r>=0.){ nu-=k; if(k>b0){ b0=k; r0=s.r; p0=floor(s.g)/64.; } } }      // whichever pass has more of this spot, so the edge between two passes runs smooth
  bZg/=uDF; bFg/=uDF; float ref=nu>0.||r0<0.?r1:r0, rp=ref==r1?p1:p0, sw=0.,sa=0.,sp=0.,all=0.,qw=0.,qp=0.; vec2 dw=vec2(0.),dp=vec2(0.),ew=vec2(0.),ep=vec2(0.);
  for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec4 s=t[j*4+i]; if(s.r<0.) continue; float k=w[i].x*w[j].y; all+=k; if(abs(s.r-ref)>2.2) continue; vec2 e=vec2(d[i].x*w[j].y,w[i].x*d[j].y); float v=s.r-ref; sw+=k; sp+=k*v; sa+=k*fract(s.g)*2.; dw+=e; dp+=e*v; float u=floor(s.g)/64.-rp; if(abs(u)<5.){ qw+=k; qp+=k*u; ew+=e; ep+=e*u; } }
  sw=max(sw,1e-4); bPh=ref+sp/sw; bAm=sa/sw; bG=(dp-sp/sw*dw)/sw/uDF; bSeam=1.-sw/max(all,1e-4); qw=max(qw,1e-4); bP=rp+qp/qw; bPg=(ep-qp/qw*ew)/qw/uDF; }
#if defined(STRIP)&&!defined(BACK)
${BRAID}
#endif
float dsg(vec2 p,vec4 s){ vec2 a=p-s.xy, b=s.zw-s.xy; return length(a-b*clamp(dot(a,b)/max(dot(b,b),1e-9),0.,1.)); }
vec3 toW(vec3 n){ return normalize(bT*n.x+bO*n.z+bA*n.y); }        // (along, across, out) to world
float jAO=1., liq=0., jRid=0., jFin=0., jHole=0.; vec3 pudN, jW; vec4 jT;
`;
const BODY = `
{ jW=vWp; vec3 Ng=normalize(vWn); float px=length(fwidth(vWp))*.7, leg=vG.x, sd=vG.y, back=0., cap=uR>0.?0.:step(.5,abs(Ng.x)); bO=vec3(0.,uCS.x,uCS.y); bA=vec3(0.,-uCS.y,uCS.x); if(uR>0.){ bO=normalize(vec3(Ng.xy,0.));
#ifdef BACK
  bO=-bO;
#endif
  bT=vec3(-bO.y,bO.x,0.); bA=vec3(0.,0.,1.); }       // leg = inches from an inside corner, sd = from the seam, back = a side the arc never saw
#ifdef STRIP
  vec2 p=vP, ph=p; float top=1., hd=9., hk=0.;
#ifndef BACK
  if(uHn>0){ hd=hole(p); if(hd<0.) discard; hk=1.-smoothstep(.018,.080,hd); }
#endif
#else
  vec2 p=vec2(uBs.x*.5-vWp.x,vH.x), ph=p; if(uR>0.){ p.x=vG.x; leg=9.; sd=abs(vH.x); } float top=clamp(vH.z,0.,1.); if(vH.z<-.5) jHole=1.; if(uHn>0&&abs(vH.y)<.5&&hole(p)<0.) discard;                                     // tucked between the plates. You only ever see it through a hole
  if(abs(vH.y)<.5){ if(top>.5&&abs(p.y)<uUm-.013) discard; if(uUm<.01&&top>.5){ ivec2 q=ivec2(vec2(p.x,p.y+uYC)/uDF),e=textureSize(uA,0)-1; if(max(max(texelFetch(uA,clamp(q+ivec2(2,0),ivec2(0),e),0).r,texelFetch(uA,clamp(q-ivec2(2,0),ivec2(0),e),0).r),max(texelFetch(uA,clamp(q+ivec2(0,2),ivec2(0),e),0).r,texelFetch(uA,clamp(q-ivec2(0,2),ivec2(0),e),0).r))>=0.) discard; } }                                                                   // the detailed strip covers this part, and only this part
  else { back=1.; float sg=sign(vH.y), r=vH.x; ph.y=sg*(.018+length(vec2(uBk.x,r*uBk.y)));                                     // heat soaks through the plate, so it shows up wider and cooler
    if(uHn>0&&abs(vH.y)<1.5&&hole(vec2(p.x,sg*r*uBk.z))<0.) discard; }
#endif
  jT=grid(uB,vec2(p.x,ph.y+uYC)/uBs); float T=jT.r-240.*back, F=0., tt=jT.g, crease=0., fine=0., sh2=0.; vec3 N=Ng;
#ifdef BACK
  jT.a=-400.; if(uLip<.5) jT.g=jT.g*.80+75.; else jT.g=max(jT.g,250.)+70.*smoothstep(.1,.6,leg)+150.*smoothstep(.45,1.,leg); tt=jT.g; float deep=leg; if(uLip>.5) leg=sd=9.;
#endif
  // mill finish: fine lines along the plate, a little cross scratch
  vec3 side=uR>0.?bA:cap>.5?vec3(0.,1.,0.):(abs(Ng.z)<1e-3?vec3(0.,0.,1.):normalize(vec3(0.,abs(Ng.z),Ng.z>0.?-Ng.y:Ng.y))); float along=uR>0.?2.*cos(p.x/uR):p.x, acr=dot(vWp,side)+40.; float st=ns(vec2(along*2.6,acr*170.))*.5+ns(vec2(along*5.+7.,acr*430.))*.5; st=mix(st,.5,clamp(px*120.,0.,.9)); float scr=ns(vec2(along*60.+acr*14.,acr*5.));
  N=normalize(Ng+side*(st-.5)*.10*top);
  roughnessFactor=mix(.46,.37,st)+.03*scr+.05*min(uI,1.); metalnessFactor=mix(.76,.56,min(uI,1.)); if(top<.5) roughnessFactor=.66; tt+=((uR>0.?nw(p*vec2(1.6,2.6)+8.,10.):ns(p*vec2(1.7,2.6)+8.))-.5)*50.*smoothstep(150.,300.,tt); vec3 col=heat(tt)*(.86+.22*st);
  float seam=exp(-pow(sd/mix(.010,.0045+px*.5,step(8.,leg)),2.))*top; if(cap>.5) seam=1.-smoothstep(.0015,.0045+px,dsg(vWp.yz,uSeam)); col*=1.-.85*seam;      // where the two plates meet. On the cut ends it's a thin line across
#ifdef STRIP
  { float over=jT.a, aT=max(fwidth(over),.5); liq=clamp((over+30.)/(aT*1.2)+.5,0.,1.);
    ivec2 sz=textureSize(uA,0)-1, k0=ivec2(floor(vec2(p.x,p.y+uYC)/uDF)); float any=max(max(texelFetch(uA,clamp(k0+ivec2(2,2),ivec2(0),sz),0).b,texelFetch(uA,clamp(k0+ivec2(-2,2),ivec2(0),sz),0).b),max(texelFetch(uA,clamp(k0+ivec2(2,-2),ivec2(0),sz),0).b,texelFetch(uA,clamp(k0-ivec2(2),ivec2(0),sz),0).b)); bF=0.; bFg=vec2(0.);
    if(any<=0.){ ivec2 k1=ivec2(floor(vec2(p.x,p.y+uYC)/uDF-.5)); any=max(any,max(max(texelFetch(uA,clamp(k1,ivec2(0),sz),0).b,texelFetch(uA,clamp(k1+ivec2(1,0),ivec2(0),sz),0).b),max(texelFetch(uA,clamp(k1+ivec2(0,1),ivec2(0),sz),0).b,texelFetch(uA,clamp(k1+ivec2(1),ivec2(0),sz),0).b))); }      // a sliver of toe can slip between those four
#ifdef BACK
    any=uLip<.5?1.:-9.;
#endif
    if(any>0.||any>-5.&&texelFetch(uA,clamp(k0,ivec2(0),sz),0).b<-.5) bead(p); jHole=1.-smoothstep(-.75,-.45,bF);
    float aF=clamp(length(bFg)*px,.02,.5); F=smoothstep(.5-aF,.5+aF,bF);
#ifdef BACK
    F=1.; jHole=0.; if(uLip>.5){ bF=0.; float q=ns(vec2(vG.y*6.,deep*2.))*.7+ns(vec2(vG.y*15.+4.,deep*5.))*.3; N=normalize(Ng+(q-.5)*.06*normalize(cross(Ng,vec3(.3,.5,.8)))); col=heat(tt+(q-.5)*70.)*(.92+.14*q); roughnessFactor=.24+.06*q+.10*deep; metalnessFactor=.94; jAO=1.-.62*smoothstep(.30,1.,deep); }
#endif
    if(bF>.02&&liq<1.){ bool od=bPh<uOld.x; float uP=od?uOld.y:uPu, uR=od?uOld.z:uRip, uH=od?uOld.w:uHz;                // same rules as the flat game, see view.js
      float wv=0., wo=0.;
#ifndef BACK
      { vec4 w=od?uWo:uWv; int row=od?2:0; if(w.x>2.&&bPh<w.z&&bPh>w.y-1.5){ if(braid(p,row)){ wv=1.; bPh=wId+wS+(od?300.:0.); bG=wG; bSeam=0.; if(uP<.5) uR=0.; bP=(wId+wS)*w.w; bPg=wG*w.w; }       // a weave or a walk: lobes, see braid.js
        else { wo=smoothstep(-.04,.10,p.x-texelFetch(uWt,ivec2(0,row),0).x)*(1.-smoothstep(-.10,.02,p.x-texelFetch(uWt,ivec2(int(w.x)-1,row),0).x)); float t=w.y>0.?9.:.3*(1.-wo); F*=1.-smoothstep(t,t+px*1.5,wU); bAm*=1.-wo; bSeam*=1.-wo; } } }
#endif
      float gm=length(bG); vec2 G=bG*min(1.,46./max(gm,1e-3)); float fp=min(gm,46.)*px, f=fract(bPh), am=bAm, slv=1.-.95*step(.5,uP)*(uP<1.5?smoothstep(75.,170.,gm):smoothstep(38.,90.,gm)), keep=clamp(1.25-fp*2.6,0.,1.)*slv, id=floor(bPh);
      F=mix(F,smoothstep(.5-aF,.5+aF,bF-.30*(smoothstep(.22,.0,f)+smoothstep(.86,1.,f))*am*keep),step(.01,am)*(1.-wv)*(1.-wo));      // toes are scalloped: every deposit swells out, then tucks in
      float sl=exp(-f/.20)/.20*(1.-f)-(1.-exp(-f/.20)), lap=wv>.5?2.4:uR<=0.||(uP>.5&&uP<1.5)?1.:uP>1.5&&uP<2.5?.75:uP>2.5?.12:.38; vec2 rel=lap*G*min(.020,(uP>.5&&uP<1.5?.36:.26)/max(gm,1e-3))*am*.9*sl*keep;             // a rounded lip over the last one, then an easy slope forward
      float pul=step(.5,uP), fast=step(1.5,uP), coin=pul-fast, nl=am<.5?4.:am<.7?7.:11., q1=pow(f,.82)*nl+.55*n1(bPh*nl*.5+id*7.), k1=clamp(1.3-fp*nl*2.4,0.,1.)*(1.-max(pul,step(.01,uR))), ln=.35+.65*n1(id*9.+floor(q1)*3.7); vec2 gd=G/max(gm,1e-3);
      float saw=fract(q1); fine=(smoothstep(0.,.30,saw)-smoothstep(.45,1.,saw)-.35)*ln*k1*(1.-wv*mix(.25,.92,smoothstep(.08,.60,f))); rel+=gd*((.5-saw)*.34*ln*k1*(1.-wv*mix(.25,.92,smoothstep(.08,.60,f)))+(n1(bPh*5.)-.5)*.10*(1.-.8*pul))*(.35+.65*min(am,1.));
      if(uR>0.){ float gp=length(bPg), gap=1./max(gp,1e-3), x=fract(bP)-.5, wd=(uP>2.5?.21:.16)+.05*n1(floor(bP)*1.7), rd=exp(-x*x/(wd*wd)), hgt=.70+.55*n1(floor(bP)*2.3+5.);                      // each pulse freezes a sharp little ridge
        float show=clamp(1.5-gp*px*3.2,0.,1.)*smoothstep(.0035,.0075,gap)*(1.-smoothstep(uP>2.5?.10:.02,uP>2.5?.42:.16,bSeam))*(1.-smoothstep(.40,.95,gap*uH))*uR*hgt*smoothstep(.02,.35,am);
        rel+=bPg/max(gp,1e-3)*(-x/wd)*rd*(uP>2.5?2.7:1.75)*show*(.65+.35*smoothstep(.008,.03,gap)); fine+=(uP>2.5?rd*2.5-1.35:rd*2.3-.98)*show; }
#ifdef BACK
      F=1.; N=normalize(Ng+(rel.x*-bT-rel.y*normalize(cross(-bT,Ng)))*.85);
#else
      vec2 g=bZg+rel; N=normalize(mix(N,toW(vec3(-g.x,-g.y,1.)),F));
#endif
      float di=min(f,1.-f)/max(gm,1e-3), lw=max(.0024,px*.9); crease=exp(-pow(di/lw,1.5))*min(am*.70,.62)*(1.+.30*coin)*keep; jRid=F*exp(-pow((f/max(gm,1e-3)-lw*3.2)/(lw*2.2),2.))*min(am,1.)*(1.+.45*coin)*keep*(1.-.9*pul*smoothstep(.01,.14,bSeam))*lap*lap; crease=max(crease,smoothstep(.10,.50,bSeam)*mix(.62,.50*smoothstep(.02,.35,am),step(.5,uP)));
      sh2=(smoothstep(.16,.0,f)*.25+pow(f,2.6-wv)*(.95+.48*wv))*min(am,1.)*keep; jFin=fine*F;
      float tb=jT.g+((uR>0.?nw(p*vec2(1.6,3.6)+3.,10.):ns(p*vec2(1.5,3.6)+3.))-.5)*130.*(1.-.4*pul)+(f-.45)*(92.+46.*coin+104.*wv)*slv*min(am,1.)*smoothstep(260.,420.,jT.g)+(h1(vec2(id,2.))-.5)*44.*(1.-.75*pul)+fine*16.; col=mix(col,heat(tb)*(1.06-.16*wv),F); roughnessFactor=mix(roughnessFactor,SATIN,F); metalnessFactor=mix(metalnessFactor,.94,F);
      float edge=F*(1.-F)*4.; jAO=(1.-crease*F)*(1.-.46*sh2*F)*(1.-.50*edge); }
#ifndef BACK
    if(hk>0.){ float q=ns(p*40.+3.)*.7+ns(p*95.)*.3; vec2 gh=(bF>.02?bZg:vec2(0.))*.6-hDir*2.*lipUp(hd)*hd/(.050*.050)+(q-.5)*.05; float ht=max(tt,250.*smoothstep(.35,1.,hk)); N=normalize(mix(N,toW(vec3(-gh.x,-gh.y,1.)),hk)); col=mix(col,heat(ht+(q-.5)*60.)*(.92+.14*q),hk*.92); roughnessFactor=mix(roughnessFactor,.25+.06*q,hk); metalnessFactor=mix(metalnessFactor,.94,hk); F=max(F,hk); jAO=mix(jAO,1.,hk); crease*=1.-hk; sh2*=1.-hk; jRid*=1.-hk; jFin*=1.-hk; }      // pulled back smooth around the hole
#endif
    vec2 pa=p-uArcP.xy; float ra=length(pa)+1e-4; vec2 wob=vec2(ns(p*46.+uTime*vec2(3.1,1.9)),ns(p*46.+9.-uTime*vec2(2.3,3.3)))-.5; vec2 gl=bZg+wob*(.07+uSurge*.34)+pa/ra*sin(ra*150.-uTime*26.)*exp(-ra*9.)*(.04+uSurge*.30)*uI; pudN=toW(vec3(-gl.x,-gl.y,1.));
    jAO*=1.-.5*exp(-pow(((over+30.)/aT+1.6)/1.3,2.))*(1.-liq);
  }
#endif
  float dirt=clamp(jT.b,0.,1.)*top*(1.-back); col*=1.-.85*dirt; roughnessFactor=mix(roughnessFactor,.8,dirt);
  jAO*=mix(1.,.42+.58*smoothstep(0.,.30,leg),top*(1.-F));                                            // the corner is darker
  diffuseColor.rgb=col; roughnessFactor=clamp(roughnessFactor,.08,1.); normal=normalize((viewMatrix*vec4(N,0.)).xyz);
  float g=clamp((T-640.)/800.,0.,1.)*top; totalEmissiveRadiance+=mix(vec3(.45,.02,.0),vec3(1.,.27,.035),g)*pow(g,3.4)*1.5*(1.-liq); }
`;
const TAIL = `
outgoingLight*=jAO*(1.+.36*jFin)*(1.+.80*jRid);
#ifdef STRIP
if(liq>0.){                                            // liquid steel: a moving mirror that also glows
  vec3 v=normalize(cameraPosition-jW), r=reflect(-v,pudN), rel=jW-uCubeP; float b=dot(rel,r), q=b*b-dot(rel,rel)+.62*.62, t=-b+sqrt(max(q,0.)); vec3 env=textureCube(uCube,rel+r*t).rgb; env*=1./(1.+.30*dot(env,vec3(.333))); env=min(env,vec3(3.5));
  float T=jT.r, over=jT.a, hotc=clamp((T-1437.)/560.,0.,1.); vec2 p=vP, pa=p-uArcP.xy; float ra=length(pa), an=atan(pa.y,pa.x);
  float flow=ns(vec2(an*7.,ra*34.-uTime*2.6))*.6+ns(vec2(an*15.+4.,ra*60.-uTime*4.))*.4;
  vec3 glow=mix(vec3(.34,.040,.004),vec3(.95,.22,.025),smoothstep(0.,.34,hotc)); glow=mix(glow,vec3(1.,.60,.24),smoothstep(.28,1.,hotc)); glow*=(.26+.85*pow(hotc,.85))*(.70+.60*flow);
  float fr=pow(1.-max(dot(v,pudN),0.),5.); vec3 f0=mix(vec3(.62,.50,.40),vec3(1.),fr);
  vec3 pud=glow*mix(.35,.62,min(uI,1.))+env*f0*.80; float in1=(over+30.)/max(fwidth(over),.5); pud*=mix(.5,1.,smoothstep(0.,170.,over+30.)); pud+=vec3(1.,.52,.2)*exp(-pow((in1-2.6)/1.5,2.))*.22;
  float er=length(p-uEye.xy)/.0085, ew=fwidth(er)+.04; pud=mix(pud,vec3(.07,.045,.03),(1.-smoothstep(1.-ew,1.+ew,er))*.85);          // the dancing dot
  outgoingLight=mix(outgoingLight,pud,liq); }
#endif
outgoingLight=mix(outgoingLight,vec3(.003)+vec3(.5,.12,.02)*clamp((jT.r-400.)/900.,0.,1.),jHole);
#include <opaque_fragment>`;

function metal(U, kind) {                                       // strip = the detailed weld zone, plate = the rest of the steel, back = what dropped through
  const strip = kind !== 'plate', back = kind === 'back';
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .8, roughness: .4 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp, vWn; attribute vec2 aG; varying vec2 vG; ${back ? 'attribute vec2 aP; varying vec2 vP;' : strip ? 'varying vec2 vP;' : 'attribute vec3 aH; varying vec3 vH;'} uniform highp sampler2D uA; uniform float uDF, uYC, uUm, uSh, uR, uLip; uniform vec2 uCS, uBs; ${strip && !back ? HOLE : ''}
      float zAt(vec2 q){ ivec2 sz=textureSize(uA,0); vec2 k=vec2(q.x,q.y+uYC)/uDF-.5, f=fract(k); ivec2 c=ivec2(floor(k)); float s=0.; for(int j=0;j<2;j++) for(int i=0;i<2;i++){ vec4 t=texelFetch(uA,clamp(c+ivec2(i,j),ivec2(0),sz-1),0); s+=t.a*(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y); } return s; }`)
      .replace('#include <begin_vertex>', back ? 'vG=uLip>.5?aG:vec2(9.); vP=aP;\n#include <begin_vertex>' : strip ? `vP=position.xy; vG=aG; float zz=zAt(vP), uu=vP.y; if(uHn>0) zz+=lipUp(hole(vP)); if(uSh>0.&&abs(uu)>.12&&zz<0.) uu=sign(uu)*(abs(uu)+zz*uSh); vec3 transformed=vec3(uBs.x*.5-vP.x,zz*uCS.x-uu*uCS.y,zz*uCS.y+uu*uCS.x); if(uR>0.) transformed=vec3(-sin(vP.x/uR)*(uR+zz),cos(vP.x/uR)*(uR+zz),uu); if(abs(vP.y)>uUm-.001||uR<=0.&&abs(vP.x-uBs.x*.5)>uBs.x*.5-.001) transformed-=normal*.005;` : 'vG=aG; vH=aH;\n#include <begin_vertex>')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz; vWn=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp, vWn;' + HEAD)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BODY).replace('#include <opaque_fragment>', TAIL); s.fragmentShader = flat(s.fragmentShader);
  };
  m.defines = { ...m.defines, ...(strip ? { STRIP: 1 } : {}), ...(back ? { BACK: 1 } : {}) }; m.customProgramCacheKey = () => kind; return m;
}

/* ---------- saw cut: the face you'd see after sawing it, polishing it and wiping acid on ---------- */
// Everything here comes from the weld model: the outline is the bead's height, each fusion line is how hot that spot got on that pass.
// uPf holds one row per pass: [surface before the pass, how deep it melted, melted or not, middle of the pass]. Row 7 is the finished surface.
const CUT = `
{ vec2 q=vWp.yz; float u=q.y*uCS.x-q.x*uCS.y, zc=q.x*uCS.x+q.y*uCS.y, px=max(length(fwidth(q))*.7,1e-5); if(uSh>0.&&abs(u)>.12&&zc<0.) u=sign(u)*(abs(u)-zc*uSh);
  float near=step(abs(u),uUm-.001), dm=min(bx(q,uB0,uBa.xy),bx(q,uB1,uBa.zw)), t=abs(u)-zc; vec4 top=pf(u,7);
  float s1=(u-uRb.x)/max(uRb.y,1e-4), bot=uRb.w-uRb.z*pow(max(0.,1.-s1*s1),.8); if(uRb.y>.002) dm=min(dm,max(max((abs(s1)-1.)*uRb.y,bot-zc),zc));                  // what dropped through the back
  float d=near>.5?max(min(dm,max(pf(u,0).r-.03-zc,(.4-top.b)*.1)),zc-top.r):dm; if(top.g>.5&&t<.2) d=1.;
  float a=clamp(.5-d/px,0.,1.); if(a<.02) discard; diffuseColor.a=a;
  float gr=ns(q*210.)*.5+ns(q*520.+7.)*.5, seam=1.-smoothstep(.0010,.0030+px*.7,dsg(q,uSeam)), any=0., tilt=0.; vec3 col=vec3(.40,.405,.41)*(.90+.20*gr)*(1.-.93*seam);
  for(int i=0;i<uN;i++){ vec4 w=pf(u,i); float e=w.g-(w.r-zc), on=smoothstep(.25,.75,w.b)*near, fus=smoothstep(-.6,.6,e/px)*step(.02,on), hot=smoothstep(-.125,-.010,e)*(1.-.60*any);      // e > 0 melted on this pass. Below that it only got hot
    col=mix(col,col*vec3(.47,.42,.365)*(.82+.36*ns(q*120.)),hot*.95); col+=vec3(.10,.085,.06)*exp(-pow((e+.112)/.012,2.))*(1.-any);                                      // heat zone, darkest next to the weld
    vec2 c=vec2(u-w.a,zc-max(pf(w.a,i).r+.10,.02)); float an=atan(c.x,-c.y+.02), r=length(c), fi=float(i)*5.3, den=ns(vec2(an*46.+fi+ns(q*38.+fi)*1.6,r*13.))*.5+ns(vec2(an*118.+3.+fi,r*30.))*.5;     // weld metal freezes in from the sides, so the grain points at the middle
    col=mix(col,mix(vec3(.50,.495,.475),vec3(.80,.785,.74),smoothstep(.22,.80,den))*(1.-.07*mod(float(i),2.)),fus); tilt=mix(tilt,den-.5,fus); any=max(any,fus); col*=1.-.70*exp(-pow(e/max(.0022,px*1.1),2.))*step(.02,on);              // fusion line
    if(i==0&&uMiss>.001) col*=1.-.96*(1.-smoothstep(-px,px,zc-uFl-(.014+.044*uMiss)))*step(w.r+.001,zc); }                                                              // the corner never melted
  col*=1.-.95*step(.2,-top.g)*near*(1.-smoothstep(.02,.05,top.r-zc)); col*=1.-.45*smoothstep(-2.2*px,-.4*px,d);
  diffuseColor.rgb=col; roughnessFactor=mix(.50,.40,any)+.10*gr; metalnessFactor=.35; normal=normalize((viewMatrix*vec4(normalize(vec3(-1.,tilt*.10,(gr-.5)*.06)),0.)).xyz); }
`;
function face(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .35, roughness: .5, side: THREE.DoubleSide, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWp; uniform highp sampler2D uPf; uniform int uN; uniform float uMiss, uDF, uYC, uUm, uSh; uniform vec2 uCS; uniform vec4 uSeam, uB0, uB1, uBa, uRb; uniform float uFl;
float dsg(vec2 p,vec4 s){ vec2 a=p-s.xy, b=s.zw-s.xy; return length(a-b*clamp(dot(a,b)/max(dot(b,b),1e-9),0.,1.)); }
float bx(vec2 p,vec4 b,vec2 a){ p-=b.xy; p=abs(vec2(dot(p,a),p.y*a.x-p.x*a.y))-b.zw; return max(p.x,p.y); }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
vec4 pf(float u,int row){ float k=(u+uYC)/uDF-.5, f=fract(k), g=1.-f; int c=int(floor(k)), n=textureSize(uPf,0).x-1; vec4 w=vec4(g*g*g,4.-6.*f*f+3.*f*f*f,4.-6.*g*g+3.*g*g*g,f*f*f)/6.;
  return texelFetch(uPf,ivec2(clamp(c-1,0,n),row),0)*w.x+texelFetch(uPf,ivec2(clamp(c,0,n),row),0)*w.y+texelFetch(uPf,ivec2(clamp(c+1,0,n),row),0)*w.z+texelFetch(uPf,ivec2(clamp(c+2,0,n),row),0)*w.w; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + CUT); s.fragmentShader = flat(s.fragmentShader);
  }; m.customProgramCacheKey = () => 'face'; return m;
}

/* ---------- small painted maps ---------- */
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
const glowTex = stops => paint(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, c] of stops) q.addColorStop(o, c); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });

/* ---------- torch, built from the inside out. Axis runs up +Y from the tungsten tip ---------- */
const this_tung = mat => { mat.userData.k = { value: 0 }; mat.onBeforeCompile = q => { q.uniforms.kT = mat.userData.k; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY=position.y;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY; uniform float kT;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat a=exp(-vY/.030), b=exp(-vY/.10), c=exp(-vY/.22); totalEmissiveRadiance+=kT*(vec3(1.,.93,.78)*a*4.+vec3(1.,.36,.07)*b*1.3+vec3(.5,.04,0.)*c*.35);'); }; };
// clear glass: you mostly see its edges and what it reflects. A dip cracks it
const glassy = (crk, st) => {
  const map = paint(512, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (const [x0, n] of [[70, 5], [200, 4], [318, 5], [430, 4]]) { for (let b = 0; b < n; b++) { let x = x0, y = h * .5, a = -Math.PI / 2 + (b - (n - 1) / 2) * .62; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 5 + b * 5 % 4 * 2; i++) { const z = a + Math.sin(x0 * 3.1 + b * 7.7 + i * 2.3) * .95, l = 6 + 7 * Math.abs(Math.sin(i * 1.7 + b)); x += Math.cos(z) * l * 1.3; y += Math.sin(z) * l; g.lineTo(x, y); if (i === 2) { g.lineTo(x + 9 * Math.sign(Math.cos(a) + .01), y - 4); g.moveTo(x, y); } } g.stroke(); } } }); map.wrapT = THREE.ClampToEdgeWrapping;
  // no lights or reflections to look up, just angles: edges, a lamp streak, the arc's glow and the crack. Costs a fraction of real glass
  const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: false, uniforms: { t: { value: map }, uCrk: crk, uArc: crk.arc, uOpen: crk.open },
    vertexShader: `varying vec3 n,v,w; varying vec2 u; varying float y; void main(){ u=uv; y=position.y-${st.toFixed(3)}; n=normalMatrix*normal; w=mat3(modelMatrix)*normal; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `uniform sampler2D t; uniform float uCrk,uArc,uOpen; varying vec3 n,v,w; varying vec2 u; varying float y; void main(){ vec3 N=normalize(n),V=normalize(v),W=normalize(w); if(dot(N,V)<0.){ N=-N; W=-W; } float f=1.-dot(N,V),fr=f*f*sqrt(f),lip=1.-smoothstep(.004,.022,abs(y)),k=texture2D(t,u).r*uCrk;
 vec3 r=reflect(-V,N); float s=smoothstep(.10,.02,abs(r.x+.46))*smoothstep(-.2,.5,r.y)+.5*smoothstep(.05,.01,abs(r.x-.62))*smoothstep(.0,.6,r.y); vec3 c=vec3(.22,.25,.25)*(fr+lip*.5)*(.10+.90*uOpen)+vec3(.95,.96,.92)*s*.55*uOpen+vec3(.62,.70,.95)*uArc*(.05+.55*fr+.8*lip+.25*s)*exp(-max(0.,y)*2.6); c+=vec3(.85,.9,.92)*k*(.10+.6*uOpen+.5*uArc);
 gl_FragColor=vec4(c,clamp(.06+.50*fr+lip*.35+dot(c,vec3(.30)),0.,.92)+k*.6);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }); M.map = map; return M; };
function torch(st, C, cap) {
  const all = new THREE.Group(), g = new THREE.Group(), lathe = (pts, mat, seg = 72) => { const q = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[1], p[0])), seg), mat); q.castShadow = q.receiveShadow = true; g.add(q); return q; }; all.add(g);
  const smooth = (P, n = 8) => { const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal'); return c.getPoints(P.length * n).map(p => [p.x, p.y]); };
  const M = {
    tung: new THREE.MeshStandardMaterial({ color: lin(.34, .33, .32), metalness: 1, roughness: .30 }),
    cup: new THREE.MeshStandardMaterial({ color: lin(...(C.col || [0, 0, 0])), roughness: C.rough || .40, metalness: 0, emissive: lin(1, .22, .30), emissiveIntensity: 0 }),
    cupIn: new THREE.MeshStandardMaterial({ color: lin(...(C.in || [0, 0, 0])), roughness: .6, side: THREE.DoubleSide, emissive: lin(1, .25, .25), emissiveIntensity: 0 }),
    white: new THREE.MeshStandardMaterial({ color: lin(.80, .79, .76), roughness: .5 }), black: new THREE.MeshStandardMaterial({ color: lin(.014, .014, .015), roughness: .36 }), brass: new THREE.MeshStandardMaterial({ color: lin(.65, .42, .15), metalness: 1, roughness: .3 })
  };
  M.cup.shadowSide = M.cupIn.shadowSide = M.black.shadowSide = THREE.DoubleSide; M.cup.emissiveMap = paint(4, 128, (q, w, h) => { const l = q.createLinearGradient(0, h, 0, 0); l.addColorStop(0, '#fff'); l.addColorStop(.22, '#555'); l.addColorStop(.5, '#000'); q.fillStyle = l; q.fillRect(0, 0, w, h); });
  const t0 = .0475; this_tung(M.tung); lathe([[0, .003], [.006, .006], [.20, t0], [.205, t0], [st + .3, t0]], M.tung, 28).castShadow = false; all.add(g.children[0]);
  const O = C.o.map(p => [p[0] + st, p[1]]), ri = C.ri, e = st + C.len, crk = { value: 0, arc: { value: 0 }, open: { value: 1 } }, rim = smooth(O).slice(1);
  if (C.glass) {
    const G = glassy(crk, st), wall = C.o.map(([h, r]) => [h + st, r - (r - ri) * Math.max(0, 1 - h / .8) - .014 * Math.min(1, h / .8)]), q = lathe([...[...smooth(wall)].reverse(), [st - .004, ri + .006], [st - .006, (ri + C.R) / 2], [st - .002, C.R - .008], ...rim], G, 72); q.castShadow = q.receiveShadow = false; q.userData.keep = 1; M.glass = G;
    lathe([[st + C.lens - .10, ri * .80], [st + C.lens - .10, ri * .86], [st + C.lens + .05, ri * .88], [st + C.lens + .12, .35], [e - .10, .335], [e - .04, .335]], M.steel = new THREE.MeshStandardMaterial({ color: lin(.52, .47, .40), metalness: 1, roughness: .34, side: THREE.DoubleSide, emissive: lin(1, .74, .52), emissiveIntensity: 0, emissiveMap: M.cup.emissiveMap }), 48).castShadow = false;
  } else {
    if (C.rough) { const b = paint(256, 256, (q, w, h) => { q.fillStyle = '#808080'; q.fillRect(0, 0, w, h); speck(q, w, h, 7000, .34); }); b.repeat.set(3, 1.5); M.cup.bumpMap = M.cupIn.bumpMap = b; M.cup.bumpScale = M.cupIn.bumpScale = .7; }
    lathe([[st + .004, ri], [st - .004, ri + .010], [st - .006, (ri * .5 + C.R * .5)], [st - .002, C.R - .019], ...rim], M.cup, 96);
    lathe(C.lens ? [[st + .004, ri], [st + C.lens + .01, ri + .004]] : [[st + .004, ri], [st + .55, ri + .03], [st + .62, ri + .03]], M.cupIn, 72).castShadow = false;
  }
  // gas lens screen: woven wire
  const mesh = paint(256, 256, (q, w) => { q.fillStyle = '#0c0b0a'; q.fillRect(0, 0, w, w); const n = 8, p = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const over = (i + j) & 1, x = i * p, y = j * p; for (const k of over ? [0, 1] : [1, 0]) { const L = k ? q.createLinearGradient(0, y + p * .2, 0, y + p * .8) : q.createLinearGradient(x + p * .2, 0, x + p * .8, 0); L.addColorStop(0, '#2b2927'); L.addColorStop(.45, '#d6d1c8'); L.addColorStop(1, '#383532'); q.fillStyle = L; if (k) q.fillRect(x, y + p * .2, p, p * .6); else q.fillRect(x + p * .2, y, p * .6, p); } } });
  const lr = C.glass ? ri * .80 : ri + .003; mesh.repeat.set(lr * 9.94, lr * 9.94); mesh.colorSpace = THREE.SRGBColorSpace; mesh.anisotropy = 8;
  const L = C.lens ? st + C.lens - (C.glass ? .08 : 0) : st + .5, lens = new THREE.Mesh(new THREE.CircleGeometry(C.lens ? lr : ri + .03, 56), C.lens ? new THREE.MeshStandardMaterial({ map: mesh, bumpMap: mesh, bumpScale: 1.4, metalness: .7, roughness: .45 }) : new THREE.MeshStandardMaterial({ color: lin(.02, .016, .014), roughness: .9 })); lens.rotation.x = Math.PI / 2; lens.position.y = L; lens.receiveShadow = true; g.add(lens);
  lathe(C.lens ? [[L - .06, .052], [L - .06, .080], [L - .045, .092], [L + .01, .092]] : [[L - .34, .052], [L - .34, .074], [L - .30, .098], [L - .20, .120], [L + .01, .126]], C.lens ? M.tung : M.copper = new THREE.MeshStandardMaterial({ color: lin(.62, .28, .13), metalness: 1, roughness: .34 }), 28).castShadow = false;
  lathe([[e - .05, .30], [e - .05, .375], [e - .035, .388], [e + .13, .388], [e + .145, .375], [e + .145, .30]], M.white);
  const rub = paint(256, 256, (q, w, h) => { q.fillStyle = '#808080'; q.fillRect(0, 0, w, h); speck(q, w, h, 9000, .28); }); rub.repeat.set(3, 3); M.black.bumpMap = rub; M.black.bumpScale = .35;
  const h0 = e + .14; lathe([[h0, .20], [h0, .35], [h0 + .03, .385], [h0 + .06, .395], [h0 + .70, .395], [h0 + .76, .380], [h0 + .80, .33], [h0 + .80, .2]], M.black);
  // back cap: fluted grip and a long barrel
  const sh = new THREE.Shape(), nL = 7; for (let i = 0; i <= 140; i++) { const a = i / 140 * Math.PI * 2, f = .5 + .5 * Math.cos(a * nL), r = .315 * (1 - .20 * Math.pow(1 - f, 2.2)); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); }
  const grip = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .30, bevelEnabled: true, bevelThickness: .045, bevelSize: .035, bevelOffset: -.035, bevelSegments: 4, steps: 1 }), M.black); grip.rotation.x = -Math.PI / 2; grip.position.y = h0 + .85; grip.castShadow = true; g.add(grip);
  lathe((cap === 'button' ? [[1.14, .262], [1.20, .250], [1.25, .205], [1.275, .12], [1.28, 0]] : cap === 'short' ? [[1.15, .215], [1.80, .206], [1.90, .182], [1.95, .11], [1.96, 0]] : [[1.15, .215], [3.0, .188], [3.10, .165], [3.15, .10], [3.16, 0]]).map(p => [h0 + p[0], p[1]]), M.black, 40);
  // handle
  const H = new THREE.Group(); H.position.y = h0 + .42; g.add(H); const hl = (pts, mat) => { const q = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[1], p[0])), 48), mat); q.castShadow = q.receiveShadow = true; H.add(q); };
  hl([[.25, .262], [.42, .244], [.70, .236], [1.0, .240], [1.22, .268], [1.40, .306], [1.52, .318]], M.black);
  const kn = M.black.clone(); kn.bumpMap = paint(128, 128, (q, w) => { q.fillStyle = '#222'; q.fillRect(0, 0, w, w); q.strokeStyle = '#fff'; q.lineWidth = 15; for (const s of [1, -1]) for (let i = -2; i < 4; i++) { q.beginPath(); q.moveTo(i * 64, s > 0 ? 0 : w); q.lineTo(i * 64 + w, s > 0 ? w : 0); q.stroke(); } }); kn.bumpMap.repeat.set(14, 18); kn.bumpScale = 3; kn.roughness = .55;
  hl([[1.52, .318], [1.54, .330], [4.6, .330], [4.66, .31]], kn); hl([[4.66, .20], [9, .20]], M.black);
  const join = G => {                                           // parts that share a material become one, so there is less to hand the graphics chip
    const by = new Map(); for (const q of G.children.filter(q => q.isMesh)) { const k = q.material.uuid + q.castShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(q); }
    for (const l of by.values()) { if (l.length < 2) continue; const q = new THREE.Mesh(mergeGeometries(l.map(p => { p.updateMatrix(); const t = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone(); return t.applyMatrix4(p.matrix); })), l[0].material); q.castShadow = l[0].castShadow; q.receiveShadow = l[0].receiveShadow; G.remove(...l); G.add(q); }
  }; join(g); join(H); const far = []; g.traverse(q => { if (q.isMesh && (q.material === M.black || q.material === kn || q.material === M.white)) far.push(q); });
  for (const q of all.children) if (q.isMesh) far.push(q); all.userData = { H, M, far, body: g, crk }; return all;
}

/* ---------- the back of the weld: what dropped through, drawn as if it was purged ---------- */
function backBead(d, S, g) {                                        // on a tube it's the bead on the inside, built around the tube's own middle and turned with it
  const spin = SP; if (S.tube) SP = 0;
  const m = d.m, n = d.bn, K = 16, N = n * (K + 1), P = new Float32Array(N * 3), A = new Float32Array(N * 2), q = new THREE.Vector3(), t = d.toes(), mid = (t[0] + t[1]) / 2, half = (t[1] - t[0]) / 2 * .72;       // the ripples line up with the dabs on the face
  for (let i = 0, k = 0; i < n; i++) { const x = i / 128, [c, w, h] = d.dropAt(x); for (let j = 0; j <= K; j++, k++) { const s = -1 + 2 * j / K, u = c + s * w, b = S.flat ? -S.flat : -Math.max(w, Math.abs(u)); W(x, u, b + .0014 - h * Math.pow(Math.max(0, 1 - s * s), .8), q); P[k * 3] = q.x; P[k * 3 + 1] = q.y + (S.tube || 0); P[k * 3 + 2] = q.z; A[k * 2] = x; A[k * 2 + 1] = mid + s * half; } }
  SP = spin; if (!g || g.attributes.position.count !== N) { if (g) g.dispose(); g = new THREE.BufferGeometry(); const X = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, b = a + K + 1; X.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(X); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aP', new THREE.BufferAttribute(A, 2)); g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); g.computeVertexNormals(); if (S.tube) g.setDrawRange((d.m.again ? 154 : 6) * K * 6, 800 * K * 6); else g.setDrawRange(0, Infinity); return g;
}

export class Scene3D {
  constructor(canvas, dir) {
    const R = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.info.autoReset = false; R.localClippingEnabled = true;
    const s = this.s = new THREE.Scene(), cam = this.cam = new THREE.PerspectiveCamera(30, 1, .05, 60); this.lens = 0; this.I = 0; this.q = 1; this.frame = 0; this.flash = 'Soft'; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.drops = new Droplets(s);
    const load = (f, then) => { const t = new THREE.TextureLoader().load(dir + f, then); t.colorSpace = THREE.SRGBColorSpace; return t; };
    /* reflections of the shop: two long lights overhead, a window, the blurred shop photo on the walls */
    const room = new THREE.Scene(), box = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: lin(.10, .098, .095) })); room.add(box);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 11, 40, 1, true), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: lin(.06, .06, .06) })); wall.position.y = 4; room.add(wall);
    const lamp = (x, y, z, w, h, v, c = [1, .985, .95]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: lin(c[0] * v, c[1] * v, c[2] * v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    lamp(-1, 9, 5.5, 13, 1.5, 11); lamp(2, 9.5, -3, 13, 1.3, 9); lamp(-10, 4, 5, 3.4, 4.5, 4.5, [.82, .92, 1]); lamp(9, 5, 7, 2.2, 3, 3, [1, .9, .75]);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(19, 40), new THREE.MeshBasicMaterial({ color: lin(.11, .105, .10) })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1; room.add(floor); this.room = room; this.pm = new THREE.PMREMGenerator(R); this.env();
    const shop = load('shop.jpg', () => { wall.material.map = shop; wall.material.color.setScalar(.42); wall.material.needsUpdate = true; this.env(); }); shop.wrapS = THREE.MirroredRepeatWrapping; shop.repeat.set(4, 1); shop.offset.x = -.5;
    s.background = lin(.02, .02, .022);
    this.shop = new Shop(dir, this.calm); s.add(this.shop.g); this.back = this.shop.hall;
    /* bench */
    const bt = load('bench.jpg'); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(.25, .25); bt.anisotropy = 4;
    const top = new THREE.Shape(), [x0, x1, y0, y1, rr] = [-6.2, 3.9, -5.2, 1.95, .16]; top.moveTo(x0 + rr, y0); top.lineTo(x1 - rr, y0); top.quadraticCurveTo(x1, y0, x1, y0 + rr); top.lineTo(x1, y1 - rr); top.quadraticCurveTo(x1, y1, x1 - rr, y1); top.lineTo(x0 + rr, y1); top.quadraticCurveTo(x0, y1, x0, y1 - rr); top.lineTo(x0, y0 + rr); top.quadraticCurveTo(x0, y0, x0 + rr, y0);
    const slab = new THREE.ExtrudeGeometry(top, { depth: .42, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelOffset: -.03, bevelSegments: 2, curveSegments: 5 }); slab.translate(0, 0, -.45);          // a steel table top. The shop shows past its back edge
    const bench = new THREE.Mesh(slab, new THREE.MeshLambertMaterial({ map: bt, color: lin(.34, .335, .33) })); bench.rotation.x = -Math.PI / 2; bench.position.y = -.1203; bench.receiveShadow = true; s.add(bench); this.bench = bench; const thin = this.thin = new THREE.Mesh(bench.geometry, bench.material.clone()); thin.material.transparent = true; thin.material.depthWrite = false; thin.rotation.copy(bench.rotation); thin.position.copy(bench.position); thin.receiveShadow = true; thin.visible = false; s.add(thin);      // the same bench, see-through, for looking at the part from low down and underneath
    /* lights */
    const key = this.key = new THREE.SpotLight(lin(1, .97, .92), 420, 30, .34, .55, 2); key.position.set(-5.2, 9.2, 5.4); key.target.position.set(0, .2, .3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 4; key.shadow.bias = -.0010; key.shadow.normalBias = .035; key.shadow.camera.near = 4; s.add(key, key.target);
    const arc = this.arc = new THREE.PointLight(lin(.80, .88, 1), 0, 16, 1.25); arc.castShadow = true; arc.shadow.mapSize.set(512, 512); arc.shadow.radius = 2.5; arc.shadow.bias = -.004; arc.shadow.normalBias = .01; arc.shadow.camera.near = .03; s.add(arc);
    /* mirror for the puddle: a small all-around picture taken from just above it, every frame */
    this.ct = new THREE.WebGLCubeRenderTarget(160, { type: THREE.HalfFloatType, generateMipmaps: false }); this.cc = new THREE.CubeCamera(.015, 30, this.ct); this.cc.layers.set(1); s.add(this.cc); this.side = 0; this.mAt = -9;
    /* torch and rod */
    this.st = .74; this.cup = CUPS.big; this.cap = 'long'; this.tor = torch(this.st, this.cup, this.cap); s.add(this.tor);
    const rm = this.rodM = new THREE.MeshStandardMaterial({ color: lin(.58, .57, .55), metalness: .95, roughness: .28 }); this.uRod = { value: 0 }; rm.onBeforeCompile = q => { q.uniforms.uRod = this.uRod; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY=position.y;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY; uniform float uRod;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat hq=exp(-vY/.055)*uRod; totalEmissiveRadiance+=mix(vec3(.6,.03,0.),vec3(1.,.42,.10),hq)*hq*2.6+vec3(.5,.02,0.)*exp(-vY/.16)*uRod*.35;'); };
    const rg = new THREE.CylinderGeometry(.033, .033, 9, 20, 24); rg.translate(0, 4.53, 0); this.rod = new THREE.Group(); const rb = new THREE.Mesh(rg, rm), tipB = new THREE.Mesh(new THREE.SphereGeometry(.0345, 20, 14), rm); tipB.position.y = .033; rb.castShadow = tipB.castShadow = true; rb.receiveShadow = true; this.rod.add(rb, tipB); s.add(this.rod);
    /* the arc itself */
    const add = (tex, w) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); q.scale.setScalar(w); s.add(q); return q; };
    this.halo = add(glowTex([[0, 'rgba(150,175,255,.55)'], [.25, 'rgba(96,120,235,.20)'], [.6, 'rgba(60,80,200,.05)'], [1, 'rgba(0,0,0,0)']]), 1.5); this.core = add(glowTex([[0, '#fff'], [.22, 'rgba(255,252,246,.95)'], [.5, 'rgba(176,198,255,.34)'], [1, 'rgba(0,0,0,0)']]), .22); this.core.material.depthTest = true; this.halo.material.depthTest = false;
    this.bellU = { value: 0 }; this.bell = new THREE.Mesh(new THREE.LatheGeometry([[.010, 0], [.030, .12], [.058, .36], [.086, .68], [.098, 1]].map(p => new THREE.Vector2(p[0], 1 - p[1])), 32), new THREE.ShaderMaterial({ uniforms: { k: this.bellU }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec3 n,v; varying float y; void main(){ y=position.y; n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float k; varying vec3 n,v; varying float y; void main(){ float f=pow(abs(dot(normalize(n),normalize(v))),1.5); vec3 c=mix(vec3(.34,.46,1.),vec3(.95,.96,1.),pow(y,1.6)); gl_FragColor=vec4(c*f*k*(.30+.9*y)*smoothstep(0.,.5,y),1.); }' })); s.add(this.bell);
    /* what shows up in the puddle: not the halo, the handle or the bead itself */
    for (const q of [this.back, bench, key, arc, this.rod, this.core, this.bell]) q.traverse(c => c.layers.enable(1)); this.dress(this.tor);
    key.shadow.autoUpdate = arc.shadow.autoUpdate = false; this.fresh = 3;
    const order = (q, n) => q.traverse(c => { c.renderOrder = n; }); order(this.rod, -4); bench.renderOrder = 1; this.back.renderOrder = -1; for (const q of [this.core, this.bell, this.halo]) q.renderOrder = 3;
    /* camera */
    const o = this.o = new OrbitControls(cam, canvas); o.enableDamping = true; o.dampingFactor = .12; o.rotateSpeed = .7; o.minDistance = 1.1; o.maxDistance = 11; o.minPolarAngle = .12; o.maxPolarAngle = 1.50; o.minAzimuthAngle = -1.75; o.maxAzimuthAngle = 1.75; o.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }; o.addEventListener('start', () => { this.fly = this.slide = null; this.man = true; }); this.pt = new THREE.Vector3(); this.reset();
  }
  env() { const t = this.pm.fromScene(this.room, .012).texture; if (this.s.environment) this.s.environment.dispose(); this.s.environment = t; }
  reset() { this.man = false; this.near = .06; this.snap = true; this.o.maxDistance = this.S && this.S.key === 'free' ? 19 : 11; const t = this.pt, o = this.o, S = this.S || SHAPE.tee; if (S.stand) return this.stand(S.stand); const [a, b] = S.view.reset; o.target.copy(t).add(new THREE.Vector3(...a)); this.cam.position.copy(o.target).add(new THREE.Vector3(...b)); o.update(); }
  stand({ az, el, wide, at }) {                                 // put your head where the torch can't cover the bead. Works out the distance from the shape of the screen
    const c = this.cam, o = this.o, a = az * Math.PI / 180, e = el * Math.PI / 180, k = 2 * Math.tan(c.fov * Math.PI / 360), d = Math.max(wide / c.aspect, 1.25) / k;
    const out = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), up = out.clone().cross(right);
    o.target.copy(this.pt).addScaledVector(right, (.5 - at[0]) * k * d * c.aspect).addScaledVector(up, (at[1] - .5) * k * d); c.position.copy(o.target).addScaledVector(out, d); o.update();
  }
  // Inspecting the finished weld: all the way around, over and under. Off while welding, so the view can't end up behind the plate.
  inspect(on) { const o = this.o, d = this.d; this.look = on; this.fly = null; if (on && d.back && !this.root.visible) { d.pack(); this.root.geometry = backBead(d, this.S, this.root.geometry.index ? this.root.geometry : null); this.tc.image.data = d.a.slice(); this.tc.needsUpdate = true; for (const k of ['uPu', 'uRip', 'uHz']) this.U2[k].value = this.U[k].value; this.root.visible = true; } o.minDistance = on ? .42 : 1.1; o.maxDistance = this.S.key === 'free' ? 19 : 14; o.minPolarAngle = on ? .02 : .12; o.maxPolarAngle = on ? Math.PI - .02 : 1.50; o.minAzimuthAngle = on ? -Infinity : -1.75; o.maxAzimuthAngle = on ? Infinity : 1.75; o.rotateSpeed = on ? .9 : .7; }
  goTo(target, from, now) {                                     // swing around to a view instead of cutting through the steel
    const o = this.o, S = (p, t) => new THREE.Spherical().setFromVector3(new THREE.Vector3().subVectors(p, t)); this.home(this.pt); const a = S(this.cam.position, o.target), b = S(from, target); b.theta = a.theta + Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
    this.fly = { k: 0, a, b, ta: o.target.clone(), tb: target.clone(), T: now || this.calm ? 0 : .35 + .16 * Math.min(3, Math.abs(b.theta - a.theta) + Math.abs(b.phi - a.phi)) }; this.rest = 0;
  }
  view(n) {
    if (this.S.tube) return this.viewTube(n); const m = this.m, S = this.S, x0 = this.cut ?? XM, g = this.d.slice(x0), xe = XM - m.x, xb = m.hole ? xe : (xe + XM - .25) / 2, v = S.view[n]; if (!v) return; let t, d;
    if (n === 'cut') { const k = Math.max(.92, (S.turn ? Math.max(g.wall, g.plate) + .33 : Math.max(g.face, .2) + .30) / .48), T = S.flat || (S.key === 'edge' ? .12 : .06); d = new THREE.Vector3(...v).multiplyScalar(k); t = S.turn ? new THREE.Vector3(XM - x0, .03 + g.wall * .32, .05 + g.plate * .42) : new THREE.Vector3(XM - x0, g.weld ? (g.top - T) / 2 : -T / 2, (g.a + g.b) / 2); }
    else { t = new THREE.Vector3(...v[0]); d = new THREE.Vector3(...v[1]); if (S.key === 'free') { if (n === 'bead') { t.x = Math.max(-1.6, Math.min(1.6, XM - m.mx)); t.z = Math.max(-.9, Math.min(.9, m.my - m.YC)); } } else t.x += n === 'bead' ? xb : n === 'end' ? xe - .10 : 0; }
    if (n === 'whole' || n === 'back' || n === 'under' || n === 'end' && S.key === 'free') {      // back off until the whole piece fits this screen
      const f = d.clone().normalize(), r = new THREE.Vector3(0, 1, 0).cross(f).normalize(), u = f.clone().cross(r), ty = Math.tan(this.cam.fov * Math.PI / 360) * .86, tx = ty * this.cam.aspect * 1.06, q = new THREE.Vector3(); let L = 1;
      for (const x of [-XM, XM]) for (const l of S.plates) for (const e of l) { q.set(x, ...e.a).sub(t); L = Math.max(L, q.dot(f) + Math.max(Math.abs(q.dot(r)) / tx, Math.abs(q.dot(u)) / ty)); } d.setLength(L);
    }
    this.slide = null; this.goTo(t, d.add(t));
  }
  viewTube(n) {
    const m = this.m, v = this.S.view[n]; if (!v) return; const t = new THREE.Vector3(...v[0]), d = new THREE.Vector3(...v[1]); if (n !== 'under') d.multiplyScalar(Math.max(1, (n === 'whole' || n === 'back' ? 1.02 : .62) / this.cam.aspect)); const end = Math.min(m.x, m.X0 + AROUND + .06); this.goTo(t, d.add(t));
    if (n === 'back') this.roll(SP + AROUND, 11); else { let to = n === 'end' ? end : m.hole ? m.hole.x : n === 'bead' ? (m.X0 + m.x) / 2 : end - .9; if (n === 'under') to = (m.hole ? m.hole.x : (m.X0 + m.x) / 2) + AROUND / 2; to -= Math.round((to - SP) / AROUND) * AROUND; this.roll(to, .5 + Math.abs(to - SP) * .35); }
  }
  // Saw it at x (inches along the joint) and take the near half away. null puts it back together. follow = carry the camera along.
  saw(x, follow) {
    const was = this.cut != null; this.sh = 2; this.rest = 0; if (x == null) { this.cut = null; if (was) { this.face.visible = false; for (const q of this.jt) q.material.clippingPlanes = null; } return; }
    if (!was) { for (const q of this.jt) { q.material.clippingPlanes = [this.plane]; q.material.clipShadows = true; } this.face.visible = true; this.at = 3.5; } this.cut = x;
    if (follow && was) { const dx = this.at - x; this.at = x; if (this.fly) { this.fly.ta.x += dx; this.fly.tb.x += dx; } this.o.target.x += dx; this.cam.position.x += dx; }
  }
  spot(y, z, out) { const p = (this.pv ||= new THREE.Vector3()).set(XM - this.at, y, z).project(this.cam); out[0] = (p.x + 1) / 2 * this.w; out[1] = (1 - p.y) / 2 * this.h; return out; }      // a point on the cut face, in screen pixels
  facing() { const p = this.cam.position, f = XM - this.at; return (f - p.x) / Math.hypot(f - p.x, p.y - .1, p.z - .1); }
  // free weld: the fine mesh only exists where the puddle has been, in quarter inch squares
  tiles() {
    const t = this.tl, m = this.m; if (!t || !(m.on || m.nl)) return; const g = this.strip.geometry, r = Math.max(.16, m.pw * .5 + .10), q = this.S.tile, nx = Math.ceil(m.L / q), ny = Math.ceil(m.W / q), was = t.c;
    for (const [x, y] of [[m.x, m.y], [m.mx, m.my]]) for (let i = Math.max(0, (x - r) / q | 0); i <= Math.min(nx - 1, (x + r) / q | 0); i++) for (let j = Math.max(0, (y - r) / q | 0); j <= Math.min(ny - 1, (y + r) / q | 0); j++) {
      const id = i * ny + j; if (t.on.has(id)) continue; t.on.add(id); for (let a = i * t.n; a < Math.min(t.nx, (i + 1) * t.n); a++) for (let b = j * t.n; b < Math.min(t.k, (j + 1) * t.n); b++) { const v = a * (t.k + 1) + b, w = v + t.k + 1, X = t.X; let c = t.c; X[c++] = v; X[c++] = v + 1; X[c++] = w; X[c++] = v + 1; X[c++] = w + 1; X[c++] = w; t.c = c; }
    }
    if (t.c > was) { g.index.addUpdateRange(was, t.c - was); g.index.needsUpdate = true; g.setDrawRange(0, t.c); }
  }
  home(out) { return BR ? out.set(0, -.85, 0) : W(XM, 0, .04, out); }      // what it turns around once the weld is done
  /* ---------- a tube on the positioner ---------- */
  tubes() {                                                     // the weld skin, wrapped around. Only the band next to the seam gets the detailed metal. The rest of the tube, inside and out, is plain
    const S = this.S, m = this.m, F3 = (a, n) => new THREE.Float32BufferAttribute(a, n), nx = this.nx = Math.round(m.L * 80), R = S.tube, n = Math.round(AROUND * 80), um = S.um, E = S.len;
    const rows = [-um, -.28, -.24]; for (let i = 0; i <= 32; i++) rows.push(-.2 + i * .0125); rows.push(.24, .28, um); const k = rows.length - 1;
    { const P = [], N = [], G = [], X = []; for (let i = 0; i <= nx; i++) for (const u of rows) { const a = i / 80 / R; P.push(i / 80, u, 0); N.push(-Math.sin(a), Math.cos(a), 0); G.push(9, Math.abs(u)); }
      for (const from of [4, 96]) for (let q = 0; q < n * 2; q++) { const i = from + q % n; for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; X.push(a, a + 1, b, a + 1, b + 1, b); } }      // twice around for each copy of the overlap, so whatever part faces you is one unbroken run
      const g = new THREE.BufferGeometry(); g.setIndex(X); g.setAttribute('position', F3(P, 3)); g.setAttribute('normal', F3(N, 3)); g.setAttribute('aG', F3(G, 2)); this.strip.geometry.dispose(); this.strip.geometry = g; this.col = k * 6; this.tl = null; }
    { const P = [], N = [], G = [], A = [], X = [], f = 4, bands = [[-E, -um + .06, 0], [um - .06, E, 0], [-E, -.0001, -1], [.0001, E, 1]]; for (let i = 0; i <= nx; i += f) for (const [u0, u1, side] of bands) for (const u of [u0, u1]) { const x = i / 80, a = x / R, s = Math.sin(a), c = Math.cos(a), r = side ? R - S.flat : R - .0012, o = side ? -1 : 1; P.push(-s * r, c * r, u); N.push(-s * o, c * o, 0); G.push(x, 0); A.push(side ? Math.abs(u) : u, side, 1); }
      for (let i = 0; i < nx / f; i++) for (let j = 0; j < 4; j++) { const a = i * 8 + j * 2, b = a + 8; j < 2 ? X.push(a, b, a + 1, a + 1, b, b + 1) : X.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setIndex(X); g.setAttribute('position', F3(P, 3)); g.setAttribute('normal', F3(N, 3)); g.setAttribute('aG', F3(G, 2)); g.setAttribute('aH', F3(A, 3)); this.jt[1].geometry.dispose(); this.jt[1].geometry = g; }
    this.jt[1].castShadow = false; this.lap = null; this.prep();
  }
  prep(early) {                                                 // early = while you're still on the setup screen, so the first job doesn't hitch
    if (this.pos) return; const S = SHAPE.tube, R = S.tube, p = this.pos = positioner(R, S.flat, -S.floor - R); p.fixed.position.y = p.rot.position.y = -R; this.s.add(p.fixed, p.rot); if (early) this.r.compileAsync(this.s, this.cam).catch(() => { }).then(() => { if (!BR) p.fixed.visible = p.rot.visible = false; });
  }
  turn() {                                                      // put the tube where the positioner has it, and show whichever copy of the overlap is the real one
    const a = -SP / BR; for (const q of [...this.jt, this.pos.rot]) { q.position.y = -BR; q.rotation.z = a; } const g = !!this.m.again, n = Math.round(AROUND * 80), from = g ? 96 : 4; if (g !== this.lap) { this.lap = g; this.jt[1].geometry.setDrawRange(from / 4 * 24, n / 4 * 24); }
    const C = this.cam.position, r = Math.hypot(C.x, C.y + BR), half = r > BR * 1.02 ? Math.acos(BR / r) * BR + .12 : 0, mid = SP + Math.atan2(-C.x, C.y + BR) * BR; let i = Math.floor((mid - half) * 80) - from; i = (i % n + n) % n;      // the side facing you
    this.strip.geometry.setDrawRange(((g ? 2 * n : 0) + i) * this.col, Math.min(n, Math.ceil(half * 160)) * this.col);
  }
  roll(to, T) { this.spin = { a: SP, b: to, k: 0, T: this.calm ? 0 : T }; this.rest = 0; }
  // burn-through: hand the outlines to the metal and build the rolled rim
  rims() {
    const H = this.d.holes, U = this.U, n = H.l.length; U.uHn.value = n; H.l.forEach((h, i) => U.uHo.value[i].set(h.x, h.u, h.r, h.s)); if (!n) { this.lip.visible = false; return; } if (!H.fresh) return; H.fresh = false;
    const spin = SP, T = this.S.tube || 0; if (T) SP = 0; const { P, C, G, X } = H.mesh(W, U.uLb.value); SP = spin; if (T) for (let i = 1; i < P.length; i += 3) P[i] += T; const g = new THREE.BufferGeometry(); g.setIndex(X); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aP', new THREE.BufferAttribute(C, 2)); g.setAttribute('aG', new THREE.BufferAttribute(G, 2)); g.computeVertexNormals(); this.lip.geometry.dispose(); this.lip.geometry = g; this.lip.visible = true;
  }
  mid(out = new THREE.Vector3()) { const m = this.m; return m.J ? W(m.x, 0, .03, out) : W(XM + (m.x - XM) * (this.near ?? .2), (m.y - m.YC) * (this.near ?? .2), .03, out); }      // what the camera rides with
  // soapstone: the layout drawn on the plate. lines are in model inches
  chalk(lines, num) {
    const c = this.ck; if (!lines || !lines.length) { if (c) c.visible = false; return; } const D = 170, w = 5 * D, h = 3 * D, cv = this.ckc ||= document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), P = p => [(this.m.L - p[0]) * D, p[1] * D];
    g.lineCap = g.lineJoin = 'round'; for (const [lw, c, o] of [[13, 'rgba(20,16,4,.55)', 0], [9, 'rgba(255,196,22,.95)', 0], [4, 'rgba(255,222,110,.8)', -.9]]) { g.lineWidth = lw; g.strokeStyle = c; for (const l of lines) { g.beginPath(); l.forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x + o, y + o * .6) : g.moveTo(x + o, y + o * .6); }); g.stroke(); } }
    g.globalCompositeOperation = 'destination-out'; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 15000; i++) { g.fillStyle = `rgba(0,0,0,${.15 + r() * .45})`; const q = .5 + r() * 1.6; g.fillRect(r() * w, r() * h, q * 1.8, q); } g.globalCompositeOperation = 'source-over';
    if (num) { g.font = '700 34px "Barlow Semi Condensed",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => { const [x, y] = P(l[0]), [x2, y2] = P(l[Math.min(3, l.length - 1)]), a = Math.atan2(y - y2, x - x2); g.fillStyle = '#14100a'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = 'rgba(16,13,6,.85)'; if (lines.length > 1) for (const f of ['strokeText', 'fillText']) g[f](i + 1, Math.max(14, Math.min(w - 14, x + Math.cos(a) * 33)), Math.max(18, Math.min(h - 18, y + Math.sin(a) * 33))); }); }
    if (!c) { const t = this.ckt = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const geo = new THREE.PlaneGeometry(5, 3); geo.rotateX(-Math.PI / 2); this.ck = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, alphaTest: .03, roughness: 1, metalness: 0 })); this.ck.position.y = .0042; this.ck.receiveShadow = true; this.ck.renderOrder = 0; this.s.add(this.ck); }
    this.ckt.needsUpdate = true; this.ck.visible = true;
  }
  /* ---------- red pencil on the steel: a mark for every dab, and a line to stop on ---------- */
  // xs = where the marks go, stop = where the line goes, both in inches along the joint. null rubs them out
  pencil(xs, stop) {
    const P = this.S.pencil; if (this.mk) this.mk.visible = this.ln.visible = false; this.mx = null; if (!P) return;
    if (!this.mk) {
      let sd = 7; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, red = lin(.86, .045, .012), glow = lin(.16, .004, .001);
      const cv = document.createElement('canvas'); cv.width = 32; cv.height = 160; const g = cv.getContext('2d'); for (let y = 5; y < 155; y++) for (let x = 0; x < 32; x++) { const e = 1 - Math.abs(x - 16 - Math.sin(y * .07) * 1.6) / (9 + Math.sin(y * .21) * 1.4), q = Math.min(1, e * 2.6) * Math.min(1, (y - 4) / 7, (156 - y) / 9) * (.72 + r() * .55); if (q > .12) { g.fillStyle = `rgba(255,255,255,${Math.min(1, q)})`; g.fillRect(x, y, 1, 1); } }
      const t = new THREE.CanvasTexture(cv), mat = map => new THREE.MeshStandardMaterial({ map, color: red, emissive: glow, transparent: true, depthWrite: false, roughness: 1, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      this.mk = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat(t), 40); this.mk.frustumCulled = false; this.mk.renderOrder = 0; this.lc = document.createElement('canvas'); this.lt = new THREE.CanvasTexture(this.lc); this.ln = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(this.lt)); this.ln.renderOrder = 0; this.s.add(this.mk, this.ln);
    }
    // Marks on a plate in front of the weld are slanted so that from where you stand each one sits straight below its spot on the seam
    const A = P.a, B = P.b, skew = A[1] > .02 ? Math.tan(-this.S.stand.az * Math.PI / 180) : 0, dy = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dy, dz), n = new THREE.Vector3(0, ...P.n), along = new THREE.Vector3(-dz * skew / L, dy / L, dz / L), M = this.mm ||= new THREE.Matrix4(); this.mx = xs || []; this.mo = { n, along, L, A, x0: A[1] > .02 ? A[1] * skew : 0 }; this.mw = this.mx.map(() => 1); this.mj = this.mx.map((x, i) => [(Math.sin(i * 7.3) * .5) * .09, 1 + Math.sin(i * 3.1) * .07]);
    this.mk.count = this.mx.length; this.mk.visible = !!this.mx.length; this.mx.forEach((x, i) => this.mark(i, 1)); this.mk.instanceMatrix.needsUpdate = true;
    if (stop != null) {                                         // the line, with the word next to it
      const c = this.lc, H = 1.75 * L, W = .62, D = 260; c.width = W * D; c.height = H * D; const g = c.getContext('2d'), f = c.height, up = P.up > 0; g.lineCap = 'round'; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; let sd = 3; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; g.beginPath(); g.moveTo(c.width - 10, 7); for (let y = 7; y < f - 7; y += 6) g.lineTo(c.width - 11 + Math.sin(y * .06) * 1.4 + r() * .9, y); g.stroke();
      g.font = `${Math.min(62, f * .62)}px Hand, "Barlow", sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('stop', c.width - 24, up ? f * .40 : f * .52); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${.15 + r() * .5})`; g.fillRect(r() * c.width, r() * f, 1.6, 1.4); }
      this.lt.dispose(); this.lt.needsUpdate = true; const y = along.clone().multiplyScalar(P.up), x = new THREE.Vector3(1, 0, 0), q = new THREE.Vector3(XM - stop - this.mo.x0 - W / 2 + 10 / D, A[0], A[1]).addScaledVector(along, H / 2); this.ln.matrixAutoUpdate = false; this.ln.matrix.makeBasis(x.multiplyScalar(W), y.multiplyScalar(H), n).setPosition(q); this.ln.matrixWorldNeedsUpdate = true; this.ln.visible = true;
    }
  }
  mark(i, k) {                                                  // k = how much of it is left to see. Over 1 = it just got hit
    const { n, along, L, A, x0 } = this.mo, [tilt, ln] = this.mj[i], w = .034 * (k > 1 ? 1 + (k - 1) * 1.3 : 1), h = L * ln * (k > 1 ? 1 + (k - 1) * .5 : 1), q = Math.min(1, k), up = along.clone().addScaledVector(new THREE.Vector3(1, 0, 0), tilt), x = new THREE.Vector3().crossVectors(up, n).normalize(), c = new THREE.Vector3(XM - this.mx[i] - x0, A[0], A[1]).addScaledVector(along, L * ln / 2);
    this.mm.makeBasis(x.multiplyScalar(w * q), up.multiplyScalar(h), n).setPosition(c); this.mk.setMatrixAt(i, this.mm); const v = k > 1 ? 1 + (k - 1) * 9 : 1; this.mk.setColorAt(i, (this.mcol ||= new THREE.Color()).setRGB(v, k > 1 ? v * 1.6 : 1, k > 1 ? v * 1.5 : 1)); this.mw[i] = k;
  }
  hit(x) {                                                      // filler just went in here. Pops the mark it landed on and says how far off it was
    if (!this.mx || !this.mx.length) return null; let b = -1; for (let i = 0; i < this.mx.length; i++) if (this.mw[i] === 1 && (b < 0 || Math.abs(this.mx[i] - x) < Math.abs(this.mx[b] - x))) b = i; if (b < 0) return null; const off = x - this.mx[b]; if (Math.abs(off) > .05) return null; for (let i = 0; i < b; i++) if (this.mw[i] === 1) this.mark(i, .999); this.mark(b, Math.abs(off) < .028 ? 1.9 : 1.2); return off;
  }
  rub(dt) {                                                     // marks that got hit flare and go, ones the puddle ran over fade
    if (!this.mx || !this.mx.length) return; const m = this.m, f = m.front; let any = false; for (let i = 0; i < this.mx.length; i++) { let k = this.mw[i]; if (k <= 0) continue; if (k > 1) k = k - dt * 4.5 <= 1 ? .98 : k - dt * 4.5; else if (k < 1) k = Math.max(0, k - dt * 5); else if (m.on && this.mx[i] < f - .055) k = .999; else continue; this.mark(i, k); any = true; }
    if (any) { this.mk.instanceMatrix.needsUpdate = true; if (this.mk.instanceColor) this.mk.instanceColor.needsUpdate = true; }
  }
  /* ---------- a picture of the finished part, to clip on the work order ---------- */
  photo(w, h, close) {                                          // close: fill the frame with the bead instead of showing the whole part
    const R = this.r, S = this.S, c = this.pc ||= new THREE.PerspectiveCamera(26, 1, .05, 60), [az, el, t0] = S.photo, a = az * Math.PI / 180, e = el * Math.PI / 180, out = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), seam = close && !S.tube && S.key !== 'free', t = new THREE.Vector3(...(seam ? S.view.bead[0] : t0)), r = R.getPixelRatio(), k = Math.min(1, R.domElement.width / w, R.domElement.height / h); w = Math.floor(w * k); h = Math.floor(h * k);
    c.aspect = w / h; c.updateProjectionMatrix(); let L = 1; if (S.tube) L = (close ? 6.4 : 8.3) * Math.max(1, 1.45 / c.aspect); else { const rt = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), up = out.clone().cross(rt), ty = Math.tan(c.fov * Math.PI / 360) * .93, tx = ty * c.aspect, q = new THREE.Vector3(); for (const x of seam ? [-1.4, 1.4] : [-XM, XM]) for (const l of S.plates) for (const v of l) { if (seam) q.set(x, 0, 0); else q.set(x, ...v.a).sub(t); L = Math.max(L, q.dot(out) + Math.max(Math.abs(q.dot(rt)) / tx, Math.abs(q.dot(up)) / ty)); } }
    c.position.copy(t).addScaledVector(out, L); c.lookAt(t); c.updateMatrixWorld(); const me = this.cam.position.clone(); if (BR) { this.cam.position.copy(c.position); this.turn(); } const vis = [this.tor, this.rod, this.mk, this.ln].filter(q => q && q.visible); for (const q of vis) q.visible = false; this.shop.g.position.copy(c.position); this.shop.g.updateMatrixWorld(true); const bv = this.bench.visible, tv = this.thin.visible; this.bench.visible = true; this.thin.visible = false; this.key.shadow.needsUpdate = R.shadowMap.needsUpdate = true;
    R.setViewport(0, 0, w / r, h / r); R.setScissor(0, 0, w / r, h / r); R.setScissorTest(true); R.render(this.s, c); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - h, w, h, 0, 0, w, h); R.setScissorTest(false); R.setViewport(0, 0, R.domElement.width / r, R.domElement.height / r);
    this.cam.position.copy(me); if (BR) this.turn(); for (const q of vis) q.visible = true; this.bench.visible = bv; this.thin.visible = tv; this.rest = 0; this.fresh = Math.max(1, this.fresh); return o.toDataURL('image/jpeg', .84);
  }
  glide(T = 5) {                                                // one slow look down the finished bead, start to stop
    const m = this.m; if (this.S.tube || !m.J || m.hole || this.calm) return false; const a = XM - window.TIG.X0 - .2, b = XM - Math.min(m.x, window.TIG.X1) + .25; if (a - b < .8) return false; this.slide = { k: 0, T, a, b }; return true;
  }
  next(aim) { const m = this.m; this.seat(); this.saw(null); this.inspect(false); this.d.next(aim); this.rf = null; this.I = this.lens = this.hov = this.glow = 0; this.fresh = 3; this.rest = 0; this.mAt = -9; this.pt.copy(W(m.x, 0, .03)); this.reset(); }      // same part, another pass
  pick(x, y) {                                                  // tap a spot: the camera keeps its angle and moves in on it
    const r = this.ray ||= new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam); if (this.S.tube) { const h = r.intersectObject(this.pos.skin, false)[0]; if (!h) return false; const d = new THREE.Vector3().subVectors(this.cam.position, this.o.target), L = d.length(); d.setLength(L > 1.8 ? 1.5 : Math.max(.7, L * .7)); this.spin = null; this.goTo(h.point, d.add(h.point)); return true; } const cx = this.cut == null ? -9 : XM - this.at - .002, S = this.S, near = p => { const u = p.z * CS.x - p.y * CS.y, z = p.y * CS.x + p.z * CS.y; return inside(S, p.y, p.z, .002).d > 0 || Math.abs(u) < .3 && z > -.04 && z < .4; }, h = r.intersectObjects(this.cut == null ? [this.jt[1]] : [this.jt[1], this.face], false).find(({ point: p, object: o }) => p.x >= cx && (o !== this.face || near(p))); if (!h) return false;
    const d = new THREE.Vector3().subVectors(this.cam.position, this.o.target), L = d.length(); d.setLength(L > 1.3 ? 1.15 : Math.max(.5, L * .62)); this.goTo(h.point, d.add(h.point)); return true;
  }
  warm() {                                                      // build the sawed versions up front, so the first cut doesn't hitch
    const R = this.r, P = [this.plane]; for (const q of this.jt) { q.material.clippingPlanes = P; q.material.clipShadows = true; } this.face.visible = true; const a = R.compileAsync(this.s, this.cam); for (const q of this.jt) q.material.clippingPlanes = null; this.face.visible = false; return a.then(() => R.compileAsync(this.s, this.cam));
  }
  spill() {
    const h = this.d.holes.l.at(-1);
    if (!h || this.calm) return;
    this.jolt = 1;
    const z = this.m.J ? this.m.J.zb(h.u) : 0;
    this.drops.spill(W(h.x, h.u, z + .045), this.S, XM, h.s);
  }
  load(m) {                                                     // new coupon
    this.drops.clear();
    const s = this.s; this.m = m; const d = this.d = new Deposits(m); if (this.tw) { this.tw.image.data = d.braid.T; this.tw.needsUpdate = true; } else { this.tw = new THREE.DataTexture(d.braid.T, LOBES, 4, THREE.RGBAFormat, THREE.FloatType); this.tw.needsUpdate = true; } this.I = this.lens = this.hov = this.glow = 0; this.fresh = 3; this.rest = 0; this.mAt = -9; this.rf = null; this.wl = undefined;
    XM = m.L / 2; const tex = (a, w, h, f) => { const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); if (f) { t.internalFormat = 'RGBA16F'; t.minFilter = t.magFilter = THREE.LinearFilter; } t.needsUpdate = true; return t; };
    if (this.jt && this.ta.image.width !== m.FX) {                // a different size of part gets its own textures
      const U = this.U; for (const t of [this.ta, this.tb, this.tc, this.tp]) t.dispose(); U.uA.value = this.ta = tex(d.a, m.FX, m.FY); U.uB.value = this.tb = tex(d.b, m.NX, m.NY, 1); this.U2.uA.value = this.tc = tex(new Float32Array(d.a.length), m.FX, m.FY); U.uPf.value = this.tp = new THREE.DataTexture(new Float32Array(m.FY * 8 * 4), m.FY, 8, THREE.RGBAFormat, THREE.FloatType); this.tp.needsUpdate = true; U.uBs.value.set(m.L, m.W); U.uDF.value = m.DF; U.uYC.value = m.YC; this.S = null;
    }
    if (this.jt) { this.saw(null); this.root.visible = false; for (const [t, a] of [[this.ta, d.a], [this.tb, d.b]]) { t.image.data = a; t.needsUpdate = true; } this.shape(SHAPE[m.joint || 'free']); if (this.tl) { this.tl.on.clear(); this.tl.c = 0; this.strip.geometry.setDrawRange(0, 0); } this.seat(); this.chalk(null); this.pencil(null); this.slide = null; this.pt.copy(this.mid()); return; }
    this.ta = tex(d.a, m.FX, m.FY); this.tb = tex(d.b, m.NX, m.NY, 1); this.tp = new THREE.DataTexture(new Float32Array(m.FY * 8 * 4), m.FY, 8, THREE.RGBAFormat, THREE.FloatType); this.tp.needsUpdate = true;
    const V = v => ({ value: v }), V4 = () => V(new THREE.Vector4()), U = this.U = { uA: V(this.ta), uB: V(this.tb), uCube: V(this.ct.texture), uCubeP: V(new THREE.Vector3()), uArcP: V(new THREE.Vector3()), uEye: V(new THREE.Vector3(-9, 0, 0)), uBs: V(new THREE.Vector2(m.L, m.W)), uDF: V(m.DF), uPu: V(0), uRip: V(0), uHz: V(10), uOld: V(new THREE.Vector4(-1, 0, 0, 10)), uI: V(0), uTime: V(0), uSurge: V(0), uR: V(0), uLip: V(0), uFlt: V(0), uHn: V(0), uLb: V(.015), uHo: V(Array.from({ length: MAXH }, () => new THREE.Vector4())), uYC: V(m.YC), uWt: V(this.tw), uWv: V4(), uWo: V4(), uPf: V(this.tp), uN: V(1), uMiss: V(0),
      uCS: V(CS), uUm: V(.335), uSh: V(0), uBk: V(new THREE.Vector3()), uSeam: V4(), uB0: V4(), uB1: V4(), uBa: V4(), uRb: V4(), uFl: V(0) };
    const none = new THREE.BufferGeometry(), strip = this.strip = new THREE.Mesh(none, metal(U, 'strip')); strip.frustumCulled = false; strip.receiveShadow = true; strip.material.side = THREE.DoubleSide;
    this.uUp = V(.335); const steel = new THREE.Mesh(none, metal({ ...U, uUm: this.uUp }, 'plate')); steel.castShadow = steel.receiveShadow = true; steel.frustumCulled = false; this.root = new THREE.Mesh(none, metal(this.U2 = { ...U, uA: V(this.tc = tex(new Float32Array(d.a.length), m.FX, m.FY)), uPu: V(0), uRip: V(0), uHz: V(10), uOld: V(new THREE.Vector4(-1, 0, 0, 10)) }, 'back')); this.root.frustumCulled = false; this.root.visible = false; this.root.receiveShadow = true;
    this.lip = new THREE.Mesh(none, metal({ ...U, uLip: V(1) }, 'back')); this.lip.frustumCulled = false; this.lip.visible = false; this.lip.receiveShadow = true; this.lip.renderOrder = -2; this.lip.material.side = THREE.DoubleSide;
    this.jt = [strip, steel, this.root, this.lip]; strip.renderOrder = -3; steel.renderOrder = this.root.renderOrder = -2; steel.layers.enable(1); s.add(...this.jt);
    this.face = new THREE.Mesh(none, face(U)); this.face.visible = false; this.face.receiveShadow = true; this.face.frustumCulled = false; this.face.renderOrder = -1; s.add(this.face); this.plane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 9); this.shape(SHAPE[m.joint || 'free']); this.pt.copy(this.mid());
  }
  shape(S) {                                                    // put a different joint on the bench
    const tb = !!S.tube; BR = S.tube || 0; SP = tb ? this.m.X0 : 0; this.spin = null; if (this.S === S) { if (tb) this.turn(); return; } this.S = S; const m = this.m, U = this.U, c = S.cs, F3 = (a, n) => new THREE.Float32BufferAttribute(a, n), H = m.L / 2; CS.set(...c); OUT.set(0, c[0], c[1]);
    U.uUm.value = S.um; this.uUp.value = S.tile ? 0 : tb ? S.um - .04 : S.um; U.uSh.value = S.shear; U.uBk.value.set(...S.bk); U.uSeam.value.set(...S.seam); const [p, q] = S.boxes; U.uB0.value.set(...p.c, ...p.h); U.uB1.value.set(...q.c, ...q.h); U.uBa.value.set(...p.a, ...q.a); U.uFl.value = m.J ? m.J.zb(0) : 0; U.uR.value = BR; U.uFlt.value = S.flat ? 1 : 0; U.uLb.value = .010 + .07 * (S.flat || .12);
    for (const q of [this.bench, this.thin]) { q.position.y = S.floor; q.scale.y = tb ? 2.75 : 1; } this.seat(); if (tb) this.prep(); if (this.pos) this.pos.fixed.visible = this.pos.rot.visible = tb; this.jt[1].castShadow = !tb; if (tb) { this.tubes(); this.turn(); return; } for (const q of this.jt) { q.position.y = 0; q.rotation.z = 0; }
    { const P = [], N = [], G = [], X = [], nx = S.tile ? Math.round(m.L / S.du) : 280, du = S.du || .0124; let at = 0;                                // the detailed strip: every flat gets its own rows, so its edges stay crisp
      for (const [u0, u1, n, ao, sm = ao] of S.segs) { const k = Math.ceil((u1 - u0) / du - .01), L = (a, f) => a[0] + (a[1] - a[0]) * f; for (let i = 0; i <= nx; i++) for (let j = 0; j <= k; j++) { P.push(m.L * i / nx, u0 + (u1 - u0) * j / k, 0); N.push(0, ...n); G.push(L(ao, j / k), L(sm, j / k)); } if (S.tile) this.tl = { k, nx, n: Math.round(S.tile / du), on: new Set(), c: 0, X: new Uint32Array(nx * k * 6) }; else for (let i = 0; i < nx; i++) for (let j = 0; j < k; j++) { const a = at + i * (k + 1) + j, b = a + k + 1; X.push(a, a + 1, b, a + 1, b + 1, b); } at += (nx + 1) * (k + 1); }
      const g = new THREE.BufferGeometry(); g.setIndex(S.tile ? new THREE.BufferAttribute(this.tl.X, 1) : X); if (S.tile) g.setDrawRange(0, 0); else this.tl = null; g.setAttribute('position', F3(P, 3)); g.setAttribute('normal', F3(N, 3)); g.setAttribute('aG', F3(G, 2)); this.strip.geometry.dispose(); this.strip.geometry = g; }
    { const P = [], N = [], G = [], A = [], X = []; let at = 0, r = [9, -9, 9, -9];              // the plates themselves
      const tri = (a, b, d, n) => { const p = i => P.slice(i * 3, i * 3 + 3), [o, u, v] = [p(a), p(b), p(d)], e = u.map((q, i) => q - o[i]), f = v.map((q, i) => q - o[i]), x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; X.push(...(x[0] * n[0] + x[1] * n[1] + x[2] * n[2] > 0 ? [a, b, d] : [a, d, b])); };
      for (const l of S.plates) { const cy = l.reduce((t, e) => t + e.a[0], 0) / l.length, cz = l.reduce((t, e) => t + e.a[1], 0) / l.length;
        for (const e of l) { if (e.face < -1) continue; const dy = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L = Math.hypot(dy, dz); let n = [dz / L, -dy / L]; if (n[0] * (e.a[0] - cy) + n[1] * (e.a[1] - cz) < 0) n = [-n[0], -n[1]]; for (const x of [-H, H]) for (const k of [0, 1]) { P.push(x, ...(k ? e.b : e.a)); N.push(0, ...n); G.push(e.ao[k], e.sm[k]); A.push(e.h[k], e.side, e.face); } tri(at, at + 1, at + 2, [0, ...n]); tri(at + 1, at + 3, at + 2, [0, ...n]); at += 4; r = [Math.min(r[0], e.a[0]), Math.max(r[1], e.a[0]), Math.min(r[2], e.a[1]), Math.max(r[3], e.a[1])]; }
        for (const x of [-H, H]) { const n = [Math.sign(x), 0, 0]; for (const e of l) { const [y, z] = e.a; P.push(x, y, z); N.push(...n); G.push(9, 9); A.push(S.key === 'edge' ? Math.sign(cz) * (Math.abs(z) - y * .25) : z * c[0] - y * c[1], 0, 0); } for (let i = 1; i < l.length - 1; i++) tri(at, at + i, at + i + 1, n); at += l.length; } }
      const g = new THREE.BufferGeometry(); g.setIndex(X); g.setAttribute('position', F3(P, 3)); g.setAttribute('normal', F3(N, 3)); g.setAttribute('aG', F3(G, 2)); g.setAttribute('aH', F3(A, 3)); g.computeBoundingSphere(); this.jt[1].geometry.dispose(); this.jt[1].geometry = g;
      const y0 = r[0] - .08, y1 = Math.max(r[1], .40) + .02, z0 = r[2] - .02, z1 = r[3] + .02, f = new THREE.PlaneGeometry(z1 - z0, y1 - y0); f.rotateY(-Math.PI / 2); f.translate(0, (y0 + y1) / 2, (z0 + z1) / 2); this.face.geometry.dispose(); this.face.geometry = f; }
  }
  size(w, h) { this.w = w; this.h = h; this.cam.aspect = w / h; this.cam.fov = w < h ? 30 : 26; this.cam.updateProjectionMatrix(); this.ratio(); if (this.S && !this.man && !this.look) this.reset(); }
  mirror(n) {                                                   // refresh n of the six sides of the puddle's mirror, up and front most often
    const R = this.r, cc = this.cc, O = [2, 4, 0, 1, 2, 4, 3, 5], was = R.getRenderTarget(); if (cc.coordinateSystem !== R.coordinateSystem) { cc.coordinateSystem = R.coordinateSystem; cc.updateCoordinateSystem(); }
    for (let k = 0; k < n; k++) { const f = n > 5 ? k : O[this.side++ % 8]; R.setRenderTarget(this.ct, f); R.render(this.s, cc.children[f]); } R.setRenderTarget(was);
  }
  ratio() { this.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1) * this.q); this.r.setSize(this.w, this.h, false); this.rest = 0; }
  upload() {                                                    // only the stretch that changed goes to the graphics chip
    const d = this.d, m = this.m, R = this.r, gl = R.getContext(), B = d.pack(), px = (k, v) => R.state.pixelStorei ? R.state.pixelStorei(k, v) : gl.pixelStorei(k, v);
    const put = (t, a, W, x, y, w, h) => {
      const q = R.properties.get(t).__webglTexture; if (!q) { t.needsUpdate = true; return; } R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D, q);
      px(gl.UNPACK_FLIP_Y_WEBGL, false); px(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); px(gl.UNPACK_ALIGNMENT, 4); px(gl.UNPACK_ROW_LENGTH, 0); px(gl.UNPACK_SKIP_PIXELS, 0); px(gl.UNPACK_SKIP_ROWS, 0);
      let s = a; if (w !== W) { const n = w * h * 4; if (!this.tray || this.tray.length < n) this.tray = new Float32Array(n * 1.3 | 0); s = this.tray; for (let j = 0; j < h; j++) { const o = ((y + j) * W + x) * 4; s.set(a.subarray(o, o + w * 4), j * w * 4); } s = s.subarray(0, n); } else s = a.subarray(y * W * 4, (y + h) * W * 4);      // pack the changed patch tight first. Safari ships everything up to the last row otherwise
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.FLOAT, s);
    };
    if (B) put(this.ta, d.a, m.FX, B[0], B[1], B[2] - B[0], B[3] - B[1]); put(this.tb, d.b, m.NX, 0, 0, m.NX, m.NY);
    const U = this.U, q = m.bead, w = d.braid; if (w.pack()) this.tw.needsUpdate = true; U.uWv.value.set(...w.uv); U.uWo.value.set(...w.ov); U.uPu.value = q.pm; U.uRip.value = q.rip; U.uHz.value = q.hz || 10; if (q.old) U.uOld.value.set(...q.old); else U.uOld.value.set(-1, 0, 0, 10);
  }
  seat() { this.stk = stick(this.S, this.cup, this.m && this.m.walk); this.tor.userData.body.position.y = this.stk - this.st; }
  dress(t) { t.traverse(c => { c.layers.enable(1); c.renderOrder = !c.isMesh ? 0 : c.material.transparent ? 2 : -4; }); t.userData.H.traverse(c => c.layers.disable(1)); return t; }      // not the handle in the puddle
  junk(t) { const seen = new Set(); t.traverse(q => { if (!q.isMesh) return; q.geometry.dispose(); const a = q.material; if (seen.has(a)) return; seen.add(a); for (const k of ['map', 'bumpMap', 'emissiveMap']) if (a[k]) a[k].dispose(); a.dispose(); }); }
  kit(cup, cap) { this.tor.userData.crk.value = 0; if (cup === this.cup && cap === this.cap) return; this.cup = cup; this.cap = cap; const was = this.tor; this.tor = this.dress(torch(this.st, cup, cap)); this.s.add(this.tor); this.s.remove(was); (this.old ||= []).push(was); if (this.S) this.seat(); this.wl = undefined; this.fresh = 3; this.rest = 0; }
  crack() { this.tor.userData.crk.value = 1; }
  // a picture of a torch for the setup screen, taken with the same lights and the same metal as the game
  shot(cup, cap, w, h, close) {
    const R = this.r, s = this.s, c = this.sc ||= new THREE.PerspectiveCamera(20, 1, .1, 40), t = torch(this.st, cup, cap), k = Math.min(1, R.domElement.width / w, R.domElement.height / h); w = Math.floor(w * k); h = Math.floor(h * k); const r = R.getPixelRatio();
    t.traverse(q => q.layers.set(5)); c.layers.set(5); for (const l of [this.key, this.arc]) l.layers.enable(5); const ax = new THREE.Vector3(close ? -.50 : -.94, close ? .80 : .30, close ? .33 : .17).normalize(); t.userData.body.position.y = stick({ st: .46 }, cup) - this.st; t.position.set(0, 2.6, 0); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax); t.userData.H.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(.25, -.3, -1).normalize()); s.add(t);
    const mid = t.position.clone().addScaledVector(ax, close ? .78 : 2.35); c.aspect = w / h; c.position.copy(mid).add(new THREE.Vector3(.15, close ? -.35 : .5, 1).setLength(close ? 6.1 : 6.5 * Math.max(1, 2.1 / c.aspect))); c.lookAt(mid); c.updateProjectionMatrix();
    const bg = s.background.clone(), ei = s.environmentIntensity, ki = this.key.intensity, ai = this.arc.intensity, er = s.environmentRotation.clone(); s.background.setRGB(.020, .021, .022); s.environmentIntensity = .85; this.key.intensity = 420; this.arc.intensity = 0; s.environmentRotation.set(0, .5, 0); R.shadowMap.needsUpdate = this.key.shadow.needsUpdate = this.arc.shadow.needsUpdate = !this.key.shadow.map || !this.arc.shadow.map;
    R.setViewport(0, 0, w / r, h / r); R.setScissor(0, 0, w / r, h / r); R.setScissorTest(true); R.render(s, c); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - h, w, h, 0, 0, w, h); R.setScissorTest(false); R.setViewport(0, 0, R.domElement.width / r, R.domElement.height / r);
    s.background.copy(bg); s.environmentIntensity = ei; this.key.intensity = ki; this.arc.intensity = ai; s.environmentRotation.copy(er); s.remove(t); this.junk(t); this.rest = 0; this.fresh = Math.max(1, this.fresh); return o.toDataURL('image/jpeg', .9);
  }
  ride(x, u, z, psi) {                                          // how far back the torch has to lean before the cup's rim touches metal
    const R = this.cup.R, st = this.stk - .006, cp = Math.cos(psi), sp = Math.sin(psi), d = this.d, YC = this.m.YC; let a = .12, b = 1.05;
    for (let n = 0; n < 9; n++) { const L = (a + b) / 2, c = Math.cos(L), s = Math.sin(L); let lo = 9; for (let i = -9; i <= 9; i++) { const t = i * .19, ct = Math.cos(t), sn = Math.sin(t), f = st * s + R * ct * c; lo = Math.min(lo, z + st * c - R * ct * s - d.z(x - f * cp + R * sn * sp, YC + u + f * sp + R * sn * cp)); } if (lo > 0) a = L; else b = L; } return (a + b) / 2;
  }
  draw(dt, time, done) {
    this.drops.step(dt);
    if (BR) { if (!done) SP = this.m.x; else if (this.spin) { const s = this.spin; s.k = s.T ? Math.min(1, s.k + dt / s.T) : 1; const k = s.T > 9 ? s.k - Math.sin(s.k * Math.PI * 2) / (Math.PI * 2) * .35 : s.k * s.k * (3 - 2 * s.k); SP = s.a + (s.b - s.a) * k; if (s.k >= 1) this.spin = null; this.rest = 0; this.sh = Math.max(this.sh || 0, 1); } }
    const m = this.m, R = this.r, U = this.U, ez = k => 1 - Math.exp(-dt * k), v = this.v ||= [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()), q4 = this.q4 ||= new THREE.Quaternion();
    // Pulse shows up as light. Real flash follows every pulse up to 30 a second, then blurs to a shimmer. Soft glow keeps the whole picture
    // from blinking: the shop light swells gently when the pulse is slow, and the arc itself, a small spot, always shows the beat.
    const pu = m.pulse, real = pu && this.flash === 'Real', lvl = Math.min(1.3, .30 + m.avg / 125); let hot = 0, ak = 1;
    if (m.on) { hot = lvl; if (pu && pu.pps <= 30) { ak = m.peak ? 1.25 : .42; if (real) hot = Math.min(1.5, .08 + m.amps / 108); else if (pu.pps <= 3) hot = lvl * (m.peak ? 1.14 : .84); } else if (real) { const a = Math.max(0, .42 * (1 - (pu.pps - 30) / 90)); this.alt = !this.alt; hot = Math.min(1.35, lvl * (1 + (this.alt ? a : -a))); } }
    if (m.pulses !== this.np) { this.np = m.pulses; this.nt = m.t; }
    const fl = this.calm ? 1 : 1 + Math.sin(time * 97) * .02 + Math.sin(time * 61) * .025; this.I += (hot - this.I) * ez(!m.on ? 22 : real ? 140 : pu ? 9 : 26); this.lens += ((m.on ? 1 : 0) - this.lens) * ez(m.on ? 30 : 4.5); const I = this.I * fl, open = 1 - this.lens;
    this.hov = (this.hov || 0) + ((m.everOn && !m.on ? (this.S.turn ? .20 : .11) : 0) - (this.hov || 0)) * ez(m.on ? 16 : 4.5);      // arc's out: ease up so there's daylight under the tungsten while the gas runs
    const uc = m.ay - m.YC, zc = this.d.z(m.ax, m.ay), gap = Math.max(.004, m.gap) + this.hov, lift = (!m.J || m.tube) && !m.done ? 0 : m.done || (m.everOn && !m.on && m.offT > 2.4) ? Math.min(2.4, Math.max(0, m.offT - (m.done ? .2 : 2.4)) * 1.6) : 0;
    /* torch: leaned back over the finished weld */
    // Walking: the cup sits on the plates, so the lean is whatever puts its rim on the metal, and every rock swings the body the other way and rolls it, like walking a drum.
    const wv = m.kind === 'weave', rock = m.walk ? Math.max(-1.1, Math.min(1.1, uc / m.J.swing)) * Math.max(0, 1 - lift * 2) : 0, psi = -rock * (this.S.turn ? .26 : .34); if (m.walk) { const L = this.ride(m.ax, uc, zc + gap - this.hov, psi); this.wl = this.wl === undefined ? L : Math.min(L + .012, this.wl + (L - this.wl) * ez(28)); } else this.wl = undefined;
    const lean = m.walk ? this.wl + (.38 - this.wl) * Math.min(1, lift * 1.5) : .38, sl = Math.sin(lean), ax = v[0].copy(OUT).multiplyScalar(Math.cos(lean)); ax.x += sl * Math.cos(psi); ax.y -= sl * Math.sin(psi) * CS.y; ax.z += sl * Math.sin(psi) * CS.x; ax.normalize(); if (!m.J) ax.set(.30, .92, -.27).normalize(); const tip = v[1]; W(m.ax, uc, zc + gap, tip).addScaledVector(OUT, lift).add(v[5].set(lift * .9, lift * .3, 0)); this.tor.position.copy(tip); this.tor.quaternion.setFromUnitVectors(v[2].set(0, 1, 0), ax); const roll = -rock * .34; if (roll) this.tor.quaternion.multiply(q4.setFromAxisAngle(v[2], roll));
    const H = this.tor.userData.H, hd = m.walk ? v[2].set(.62, .34, .70) : m.J ? v[2].set(.80, -.10, .46) : v[2].set(.72, .20, -.66); hd.addScaledVector(ax, -hd.dot(ax)).normalize(); if (roll) hd.applyAxisAngle(ax, roll); hd.applyQuaternion(q4.copy(this.tor.quaternion).invert()); H.quaternion.setFromUnitVectors(v[3].set(0, 1, 0), hd);
    this.tor.visible = !(done && lift > 2.2);
    /* rod: comes in low from ahead of the puddle. The puddle's front edge jumps around every time filler goes in, so the rod follows it like a hand would: smoothed twice, and lined up on the middle of the puddle */
    { const my = (m.nl > 20 ? m.my : m.ay) - m.YC, yy = wv ? my * .3 : my, rr = Math.max(.05, m.pw * .5), t = !m.J ? [(m.nl > 20 ? m.mx : m.ax) - m.ax + .86 * rr, my + .46 * rr, zc] : [m.front - m.ax, yy, wv ? this.d.z(m.ax, m.YC + yy) : zc], k = ez(9), r = this.rf ||= [...t, ...t]; for (let i = 0; i < 3; i++) { r[i] += (t[i] - r[i]) * k; r[i + 3] += (r[i] - r[i + 3]) * k; } }
    const [fx, fy, fz] = this.rf.slice(3);
    this.re = (this.re || 0) + (m.rod - (this.re || 0)) * ez(34); const e = this.re * this.re * (3 - 2 * this.re), rx = m.ax + fx - .018 + (1 - e) * .17 + lift * .8, rz = fz * .55 + .03 + (1 - e) * .075 + lift * .5; W(rx, fy + .004 + (m.J ? 0 : (1 - e) * .09), rz, this.rod.position); this.rod.quaternion.setFromUnitVectors(v[3].set(0, 1, 0), m.J ? v[4].set(-.90, .30, .34).normalize() : v[4].set(-.80, .34, .50).normalize()); this.rod.visible = this.tor.visible && !m.noRod; this.uRod.value = Math.min(1, I) * (.35 + .65 * e);
    /* arc */
    const base = W(m.ax, uc, zc + .004, v[3]), on = I > .01; this.arc.position.copy(tip).lerp(base, .45).addScaledVector(OUT, .10); this.arc.intensity = I * .66; this.arc.visible = true; this.bell.visible = this.core.visible = this.halo.visible = on; this.bell.position.copy(base); this.bell.quaternion.setFromUnitVectors(v[4].set(0, 1, 0), v[5].subVectors(tip, base).normalize()); const wd = .72 + gap * 2.6; this.bell.scale.set(wd, Math.max(.02, gap), wd); this.bellU.value = I * .62 * ak;
    this.core.position.copy(tip).lerp(base, .22); this.core.scale.setScalar((.060 + .030 * I) * (.55 + .45 * ak)); this.core.material.opacity = Math.min(1, I * (.35 + .65 * ak)) * .95; this.halo.position.copy(this.core.position); this.halo.scale.setScalar(.9 + I * .5); this.halo.material.opacity = Math.min(1, I) * .15;
    /* shop light goes dark behind the lens */
    const dk = .055 + .945 * open; const up = this.look ? Math.min(1, Math.max(0, (1.95 - this.o.getPolarAngle()) / .45)) : 1, Y = this.look ? this.o.getAzimuthalAngle() + .61 : 0, ER = this.s.environmentRotation; ER.y = Y; ER.x = this.look ? Math.max(0, this.o.getPolarAngle() - 1.05) : 0; { const b = (1 - up) * .050; this.s.background.setRGB(.02 + b, .02 + b, .022 + b * 1.06); }      // looking it over is like turning the part in your hands: the shop lights stay with you
    this.key.intensity = 560 * dk * (this.look ? .55 + .45 * Math.cos(Y) ** 2 * (Math.cos(Y) > 0 ? 1 : 0) : 1); { const f = this.o.getPolarAngle(), q = this.look ? Math.min(1, Math.max(0, (f - 1.62) / .20)) * Math.sin(f) ** 2 : 0; this.s.environmentIntensity = .80 * (.075 + .925 * open) * (1 + 1.2 * q); } const M = this.tor.userData.M; M.cup.emissiveIntensity = I * .34; M.cupIn.emissiveIntensity = I * .40; if (M.glass) { M.steel.emissiveIntensity = I * .16; const k = this.tor.userData.crk; k.arc.value = I; k.open.value = open; } this.glow = Math.max(Math.min(1.1, I), (this.glow || 0) * Math.exp(-dt * 1.5)); M.tung.userData.k.value = this.glow;
    /* numbers the metal needs */
    U.uTime.value = time; U.uI.value = I; U.uSurge.value = Math.max(.5 * Math.exp(-(m.t - m.lastDab) * 7), pu && pu.pps <= 6 && m.pulses ? .26 * Math.exp(-(m.t - this.nt) * 6) : 0); U.uArcP.value.set(m.ax, uc, 0); const ex = m.mx - Math.min(.05, m.pw * .18) + Math.sin(time * 3.1) * .008, ey = m.my - m.YC + Math.sin(time * 4.3 + 1) * .010; U.uEye.value.set(m.pw > .15 && m.on ? ex : -9, ey, 0);
    /* camera rides along with the puddle, or with the finished bead */
    const free = !m.J, want = done ? this.home(v[4]) : this.mid(v[4]), mv = v[5].subVectors(want, this.pt).multiplyScalar(ez(done ? 2.2 : free ? (m.on ? 2.6 : 4) : 7)); this.pt.add(mv); this.o.target.add(mv); this.cam.position.add(mv); this.o.target.clamp(v[2].copy(this.pt).addScalar(-1.6), v[3].copy(this.pt).addScalar(1.6)); 
    const fly = this.fly, C = this.cam.position; if (fly) { fly.k = fly.T ? Math.min(1, fly.k + dt / fly.T) : 1; const k = fly.k * fly.k * fly.k * (fly.k * (fly.k * 6 - 15) + 10), { a, b } = fly; this.o.target.lerpVectors(fly.ta, fly.tb, k); C.setFromSphericalCoords(a.radius + (b.radius - a.radius) * k, a.phi + (b.phi - a.phi) * k, a.theta + (b.theta - a.theta) * k).add(this.o.target); if (fly.k >= 1) this.fly = null; }
    if (this.slide && !this.fly) { const s = this.slide; s.k = Math.min(1, s.k + dt / s.T); const k = s.k * s.k * (3 - 2 * s.k), dx = s.a + (s.b - s.a) * k - this.o.target.x, e = 1 - Math.exp(-dt * 5); this.o.target.x += dx * e; C.x += dx * e; if (s.k >= 1) this.slide = null; this.rest = 0; }
    if (free && !this.look) { const g = v[3].subVectors(C, this.o.target), L = g.length(), far = !m.on && m.offT > .9 || !m.everOn, tx = Math.tan(this.cam.fov * Math.PI / 360) * Math.min(1.15, this.cam.aspect); this.near = (this.near ?? .06) + ((far ? .06 : .88) - (this.near ?? .06)) * ez(far ? 2 : 2.6); if (!this.man) C.copy(this.o.target).addScaledVector(g, 1 + ((far ? 2.95 : 1.45) / tx / L - 1) * ez(this.snap ? 999 : far ? 1.7 : 2.4)); this.snap = false; }      // close in while the arc is on, back off to find the next stroke
    this.o.update(dt);
    if (!this.look) { if (C.y < .12) C.y = .12; }
    else if (BR) { const r = Math.hypot(C.x, C.y + BR), lo = C.z > 1.05 || C.z < -3 ? 0 : BR + .22; if (r < lo) { const k = lo / Math.max(.01, r); C.x *= k; C.y = (C.y + BR) * k - BR; } }
    else if (Math.abs(C.x) < XM + .06) {                            // never end up inside the steel
      const q = inside(this.S, C.y, C.z, .06); if (q.d > 0) { C.y += q.n[0] * q.d; C.z += q.n[1] * q.d; }
    }
    if (BR) this.turn(); this.cam.updateMatrixWorld(); this.shop.tick(this.cam, dt, open, up);
    const low = this.look ? Math.min(1, Math.max(0, (1.60 - this.o.getPolarAngle()) / .26)) : 1; this.bench.visible = low >= 1; this.thin.visible = low < 1 && low > .004; this.thin.material.opacity = low * low * (3 - 2 * low);
    if (this.look && I < .01) {                                 // the arc is out, so its light becomes a flashlight held next to your head
      const A = this.arc, e = this.cam.matrixWorld.elements, L = C.distanceTo(this.o.target); this.cam.updateMatrixWorld(); A.position.copy(C).addScaledVector(v[2].set(e[0], e[1], e[2]), -.30 * L).addScaledVector(v[2].set(e[4], e[5], e[6]), .34 * L); A.color.setRGB(1, .97, .92); A.shadow.intensity = 0; A.intensity = (1.35 + 2.6 * Math.min(1, Math.max(0, -C.y))) * open * Math.pow(Math.max(.4, L), 1.25);
    } else if (this.arc.shadow.intensity === 0) { this.arc.shadow.intensity = 1; this.arc.color.setRGB(.80, .88, 1); }
    if (this.cut != null) {
      const g = this.cut - this.at; if (Math.abs(g) < .002) this.at = this.cut; else { this.at += g * ez(this.calm ? 99 : 6); this.sh = 2; }
      if (this.at !== this.pAt || this.sh > 0) { this.pAt = this.at; U.uMiss.value = this.d.profile(this.at, this.tp.image.data); U.uN.value = this.d.layers.length; this.tp.needsUpdate = true; { const [c, w, h] = this.d.dropAt(this.at), S = this.S; U.uRb.value.set(c, w, h, S.flat ? -S.flat : -w); } this.face.position.x = XM - this.at; this.plane.constant = this.at - XM; }
    }
    /* finished and nobody is moving it: leave the picture up and let the phone rest */
    if (m.t !== this.mt) { this.mt = m.t; this.tail = 3; } else if (this.tail > 0) this.tail--;
    const live = !done || this.tail > 0 || this.fresh > 0, e2 = this.cam.matrixWorldInverse.elements, c2 = this.seen ||= new Float32Array(16); this.cam.updateMatrixWorld(); let mvd = 0; for (let i = 0; i < 16; i++) { mvd = Math.max(mvd, Math.abs(e2[i] - c2[i])); c2[i] = e2[i]; }
    this.rest = live || mvd > 2e-5 || this.sh > 0 ? 0 : this.rest + 1; if (this.rest > 2) {                                          // the shop keeps going, but it only needs a calm 22 pictures a second
      if (!this.shop.seen || time - (this.sAt || 0) < .044) return false; this.sAt = time; R.info.reset(); R.render(this.s, this.cam); this.calls = R.info.render.calls; return false;
    }
    if (live) { this.tiles(); this.upload(); this.rims(); } R.info.reset();
    /* shadows and the mirror take turns, so no single frame pays for all of it */
    const f = this.frame++, K = this.key.shadow, A = this.arc.shadow, first = this.fresh > 0; if (first) this.fresh--;
    if (live) { if (first) K.needsUpdate = A.needsUpdate = true; else if (on) { if (f % 2 === 0) A.needsUpdate = true; else if (f % 8 === 1) K.needsUpdate = true; } else if (f % 2 === 0) K.needsUpdate = true; R.shadowMap.needsUpdate = K.needsUpdate || A.needsUpdate; if (R.shadowMap.needsUpdate) { for (const q of this.tor.userData.far) q.castShadow = K.needsUpdate; if (BR) for (const q of this.pos.far) q.castShadow = K.needsUpdate; } }
    if (!live && this.sh > 0) K.needsUpdate = R.shadowMap.needsUpdate = true; if (this.sh > 0) this.sh--;
    if (m.nl > 8 || on) { const c = W(m.mx, m.my - m.YC, this.d.z(m.mx, m.my) + .035, this.cc.position); U.uCubeP.value.copy(c); this.mirror(time - this.mAt > .4 || time < this.mAt ? 6 : 2); this.mAt = time; }
    /* strike: the flash gets through for a blink before the lens goes dark. Blow through: a little jolt */
    if (m.on && !this.lit && !this.calm) this.zap = 1; this.lit = m.on; this.zap = (this.zap || 0) * Math.exp(-dt * 11); R.toneMappingExposure = 1 + this.zap * 1.5; this.jolt = Math.max(0, (this.jolt || 0) - dt * 2.6); const J = this.jolt * this.jolt * .035, jx = J * Math.sin(time * 71), jy = J * Math.sin(time * 53 + 1); this.rub(dt); if (J) { C.x += jx; C.y += jy; this.cam.updateMatrixWorld(); }
    R.render(this.s, this.cam); if (J) { C.x -= jx; C.y -= jy; } if (this.old) { for (const t of this.old) this.junk(t); this.old = null; } this.calls = R.info.render.calls; this.tris = R.info.render.triangles; return true;
  }
}
