// Draws the coupon, puddle, arc and torch. Reads the model, never changes it.
(function () {
  const { X0, X1 } = TIG;
  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp sampler2D;
out vec4 o;
uniform vec2 uC, uCam, uTip, uP; uniform float uH, uS, uDir, uTime, uLens, uI, uGap, uAh, uSurge, uPx, KY, KZ;
uniform vec2 uArc, uEye, uZr, uAx, uRa, uUp; uniform float uWall, uPuN, uRipN, uHzN, uAk; uniform vec4 uOld; float uPu, uRip, uHz; uniform float uJ, uCy, uRd, uTop, uDF, uFine, uSeam; uniform sampler2D uW, uT, uG; uniform highp sampler2D uR;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
vec3 tint(float t){                                   // stainless heat colours, the way the oxide film shows them
  vec3 c=vec3(.74,.73,.71);
  c=mix(c,vec3(.87,.79,.58),smoothstep(170.,300.,t));
  c=mix(c,vec3(.90,.66,.27),smoothstep(290.,400.,t));
  c=mix(c,vec3(.80,.45,.17),smoothstep(410.,495.,t));
  c=mix(c,vec3(.62,.24,.34),smoothstep(495.,540.,t));
  c=mix(c,vec3(.42,.22,.60),smoothstep(535.,575.,t));
  c=mix(c,vec3(.16,.27,.68),smoothstep(575.,625.,t));
  c=mix(c,vec3(.27,.50,.82),smoothstep(640.,700.,t));
  c=mix(c,vec3(.60,.76,.85),smoothstep(705.,765.,t));
  c=mix(c,vec3(.88,.83,.69),smoothstep(770.,835.,t));
  c=mix(c,vec3(.87,.74,.66),smoothstep(860.,925.,t));
  return mix(c,vec3(.30,.295,.29),smoothstep(985.,1060.,t)); }
vec4 sharpT(vec2 uv){                                  // smooth (B-spline) read of the heat grid, so the puddle edge is one clean curve
  vec2 sz=vec2(textureSize(uT,0)), q=uv*sz-.5, f=fract(q), c=floor(q), f2=f*f, f3=f2*f;
  vec2 w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, g0=w0+w1, g1=w2+w3;
  vec2 a=(c-.5+w1/g0)/sz, b=(c+1.5+w3/g1)/sz;
  return (texture(uT,a)*g0.x+texture(uT,vec2(b.x,a.y))*g1.x)*g0.y+(texture(uT,vec2(a.x,b.y))*g0.x+texture(uT,b)*g1.x)*g1.y; }
float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(hash(vec2(i,3.7)),hash(vec2(i+1.,3.7)),f); }
float band(float v,float a,float b,float w){ return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v)); }
// The shop, as the metal sees it: two long lights overhead, a window off to the side, dark floor. P moves the lights as you look along the part.
vec3 shop(vec3 P,vec3 q0,float b){
  vec3 q=vec3(q0.x,dot(q0.yz,vec2(uUp.y,-uUp.x)),dot(q0.yz,uUp));
  float z=max(q.z,.10); vec2 c=q.xy/z*5.+vec2((P.x-uCam.x)*uDir*2.2,0.); float w=.16+b*8., k=.55/(.55+b*1.5);
  float up=smoothstep(-.10,.40,q.z);
  float a=band(c.y,-3.4,-1.2,w)*1.75*k+band(c.y,1.7,2.5,w)*.85*k+band(c.y,-10.,-6.5,w*1.6)*.85*k;
  a*=.70+.30*smoothstep(-.35-b,.35+b,cos(c.x*.85+.6));
  vec3 col=vec3(1.,.985,.955)*a*up+mix(vec3(.115,.112,.108),vec3(.30,.31,.33),smoothstep(-.6,1.,q.z));
  return col+vec3(.84,.92,1.)*.60*k*band(q.x*uDir,.40,.74,.08+b)*smoothstep(-.1,.2,q.z); }
// ---- round parts: where a point in space lands on the unrolled surface
float TH=0.; bool endF=false, bore=false;
vec3 loc(vec3 P){ if(uRd<=0.) return P; float a=dot(P.yz,uAx), e=dot(P.yz,uRa)+uRd, d=P.x-uTop; TH=atan(d,e); return vec3(uTop+uRd*TH,a*uAx+(length(vec2(d,e))-uRd)*uRa); }
vec3 toL(vec3 w){ if(uRd<=0.) return w; float a=dot(w.yz,uAx), e=dot(w.yz,uRa), c=cos(TH), s=sin(TH); return vec3(w.x*c-e*s,a*uAx+(w.x*s+e*c)*uRa); }
vec3 toW(vec3 l){ if(uRd<=0.) return l; float a=dot(l.yz,uAx), e=dot(l.yz,uRa), c=cos(TH), s=sin(TH); return vec3(l.x*c+e*s,a*uAx+(e*c-l.x*s)*uRa); }
// ---- the bead: ph counts deposits, so its whole numbers are the lines between them
float bF, bPh, bAm, bSeam, bZ, bP; vec2 bG, bZg, bPg;
void bead(vec2 p){
  ivec2 sz=textureSize(uR,0); vec2 q=p/uDF-.5, f=fract(q); ivec2 c=ivec2(floor(q)); vec2 f2=f*f, f3=f2*f;
  vec2 W[4], D[4]; W[0]=(1.-3.*f+3.*f2-f3)/6.; W[1]=(4.-6.*f2+3.*f3)/6.; W[2]=(1.+3.*f+3.*f2-3.*f3)/6.; W[3]=f3/6.;
  D[0]=-.5*(1.-f)*(1.-f); D[1]=(-4.*f+3.*f2)*.5; D[2]=(1.+2.*f-3.*f2)*.5; D[3]=.5*f2;
  vec4 t[16]; float best=-1., ref=-1., rp=0.; bF=0.; bZ=0.; bZg=vec2(0.);
  for(int j=0;j<4;j++) for(int i=0;i<4;i++){ ivec2 k=c+ivec2(i-1,j-1); k.x=uRd>0.?((k.x%sz.x)+sz.x)%sz.x:clamp(k.x,0,sz.x-1); k.y=clamp(k.y,0,sz.y-1);
    vec4 s=texelFetch(uR,k,0); t[j*4+i]=s; float w=W[i].x*W[j].y; bF+=w*s.b; bZ+=w*s.a; bZg+=s.a*vec2(D[i].x*W[j].y,W[i].x*D[j].y); if(s.r>=0.&&w>best){ best=w; ref=s.r; rp=floor(s.g)/64.; } }
  bZg/=uDF; float sw=0., sa=0., sp=0., all=0., qw=0., qp=0.; vec2 dw=vec2(0.), dp=vec2(0.), ew=vec2(0.), ep=vec2(0.);
  for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec4 s=t[j*4+i]; if(s.r<0.) continue; float w=W[i].x*W[j].y; all+=w; if(abs(s.r-ref)>2.2) continue; vec2 d=vec2(D[i].x*W[j].y,W[i].x*D[j].y); float v=s.r-ref; sw+=w; sp+=w*v; sa+=w*fract(s.g)*2.; dw+=d; dp+=d*v; float u=floor(s.g)/64.-rp; if(abs(u)<5.){ qw+=w; qp+=w*u; ew+=d; ep+=d*u; } }
  sw=max(sw,1e-4); bPh=ref+sp/sw; bAm=sa/sw; bG=(dp-sp/sw*dw)/sw/uDF; bSeam=1.-sw/max(all,1e-4); qw=max(qw,1e-4); bP=rp+qp/qw; bPg=(ep-qp/qw*ew)/qw/uDF; }
// Frozen weld metal: the freeze lines scatter light, so it is satin with a bright crisp ridge on each deposit, never a mirror
vec3 satin(vec3 tc,vec3 P,vec3 r,vec3 n,float fr,float fine,float ridge){
  vec3 wide=shop(P,r,.30), mid=shop(P,r,.10); float lw=dot(wide,vec3(.333)), lm=dot(mid,vec3(.333)), key=max(dot(n,normalize(vec3(.30*uDir,uUp.x*.30-.45,.95))),0.), lift=1.+.38*step(.5,-uUp.x);
  vec3 c=mix(tc,vec3(1.),fr*.30); return c*(.14+.74*wide+.18*mid)*lift*(.42+.78*key)*(1.+.42*fine)+mix(c,vec3(1.),.5)*(min(pow(lm,2.2),2.)*.06+ridge*(.16+.42*lw)); }
void main(){
  float L=uP.x, W=uP.y; vec2 px=vec2(gl_FragCoord.x,uH-gl_FragCoord.y);
  vec2 p0=vec2(uCam.x+uDir*(px.x-uC.x)/uS, uCam.y+(px.y-uC.y)/(uS*KY)), p=p0;
  vec2 iP=1./vec2(L,W); vec4 w; bool hit=true;
  vec3 v=normalize(vec3(0.,KZ,KY)), hitW=vec3(0.);
  if(uJ<.5){
    // look down the line of sight from above the bead, so a tall one hides the plate behind it instead of ghosting onto it
    float k=KZ/KY, hi=.15, z=hi, zp=hi; bool hit2=false;
    if(max(max(texture(uW,(p0+vec2(0.,.03))*iP).r,texture(uW,(p0+vec2(0.,.08))*iP).r),max(texture(uW,p0*iP).r,texture(uW,(p0+vec2(0.,.13))*iP).r))>.0015||texture(uW,p0*iP).r<-.002){
      for(int i=0;i<13;i++){ if(texture(uW,vec2(p0.x,p0.y+z*k)*iP).r>=z){ hit2=true; break; } zp=z; z-=.0125; }
      if(hit2) for(int i=0;i<5;i++){ float zm=.5*(z+zp); if(texture(uW,vec2(p0.x,p0.y+zm*k)*iP).r>=zm) z=zm; else zp=zm; } else z=clamp(texture(uW,p0*iP).r,-.02,0.);
      p.y=p0.y+z*k; }
    hitW=vec3(p,0.);
  } else {                                              // joints and round parts have real depth: walk down the line of sight until it meets metal
    float k=KZ/KY, z=uZr.x, zp=z, f=1.; hit=false; vec3 q; bool was=false, wo=false;
    for(int i=0;i<90;i++){ q=loc(vec3(p0.x,p0.y-uCy+z*k,z)); float y=q.y+uCy; bool in_=y>0.&&y<W&&(uRd>0.||(q.x>0.&&q.x<L)); f=in_?q.z-texture(uW,vec2(q.x,y)*iP).r:.08; if(f<0.){ hit=true; endF=was&&uWall>=0.; break; } was=!in_; zp=z; z-=clamp(f*.70,.0026,.06); if(z<uZr.y) break; }
    if(hit) for(int i=0;i<7;i++){ float zm=.5*(z+zp); q=loc(vec3(p0.x,p0.y-uCy+zm*k,zm)); float y=q.y+uCy; float g=(y>0.&&y<W)?q.z-texture(uW,vec2(q.x,y)*iP).r:.08; if(g<0.) z=zm; else zp=zm; }
    hitW=vec3(p0.x,p0.y+z*k,z); if(endF){ float ye=loc(vec3(p0.x,p0.y-uCy+z*k,z)).y+uCy; endF=ye>W-.012||ye<.012; } if(endF){ vec2 e=vec2(p0.x-uTop,z+uRd); bore=uWall>0.&&length(e)<uRd-uWall; } q=loc(vec3(p0.x,p0.y-uCy+z*k,z)); p=vec2(q.x,q.y+uCy);
  }
  w=texture(uW,p*iP);
  vec4 th=sharpT(p/vec2(L,W)); float pxl=1./uS, aT=uRd>0.?max(min(fwidth(th.a),90.),.5):max(fwidth(th.a),.5);
  vec3 col; v=toL(v);
  bool on=hit&&(uRd>0.||(p.x>0.&&p.x<L))&&p.y>0.&&p.y<W;
  float amb=mix(1.,.019,uLens);
  vec3 La=vec3(uArc,uAh+uGap*.55+.02), P=vec3(p,uJ<.5?max(w.r,0.):w.r), l=uRd>0.?toL(La-hitW):La-P; float r2=dot(l,l); l*=inversesqrt(r2);
  vec3 ac=vec3(.80,.88,1.); float fall=uI*.0125/(r2+.0045);
  float dish=length((p-uArc)*vec2(1.,1.));
  if(!on){
    if(uJ>.5) p=p0;
    float face=(1.-uJ)*step(W,p.y)*step(p0.y,W+.12*KZ/KY)*step(0.,p.x)*step(p.x,L);
    float n=noise(p*vec2(3.,70.))*.5+noise(p*23.)*.5;
    vec3 base=mix(vec3(.060,.062,.066)*(.75+.5*n),vec3(.30)*(.7+.3*n),face);
    float slot=smoothstep(.02,.0,abs(p.y+.16)-.03)+smoothstep(.02,.0,abs(p.y-W-.34)-.03);
    base*=1.-.6*clamp(slot,0.,1.)*(1.-face)*(1.-uJ); base*=1.-.45*uJ;
    col=base*amb*1.2+base*ac*fall*(.35+.65*max(l.z,0.));
  } else {
    float T=th.r, F=smoothstep(.25,.8,w.g), liq=clamp((th.a+30.)/(aT*1.2)+.5,0.,1.)*step(-.5,w.g), hole=1.-step(-.5,w.g);
    float st=noise(vec2(p.x*3.1,p.y*330.))*.5+noise(vec2(p.x*7.+7.,p.y*760.))*.5; st=mix(st,.5,clamp(pxl*190.,0.,.85));
    float dirt=clamp(-th.b,0.,1.);
    vec2 g=w.ba; 
    vec2 pa=p-uArc; float ra=length(pa)+1e-4;
    vec2 wob=vec2(noise(p*52.+uTime*vec2(3.1,1.9)),noise(p*52.+9.-uTime*vec2(2.3,3.3)))-.5;
    float ring=sin(ra*150.-uTime*26.)*exp(-ra*9.);               // ripples running out from the arc
    g+=liq*(wob*(.045+uSurge*.30)+pa/ra*ring*(.030+uSurge*.28));
    float crease=0., sh2=0., fine=0., ridge=0.; float tt=th.g;
    if(w.g>.02&&liq<1.&&hole<.5){
      bead(p); { bool od=bPh<uOld.x; uPu=od?uOld.y:uPuN; uRip=od?uOld.z:uRipN; uHz=od?uOld.w:uHzN; } float aF=clamp(fwidth(bF),.02,.5); F=uRd>0.?smoothstep(.40,.60,bF):smoothstep(.5-aF,.5+aF,bF);
      float gm=length(bG); vec2 G=bG*min(1.,46./max(gm,1e-3)); float fp=min(gm,46.)*pxl, f=fract(bPh), am=bAm, slv=1.-.95*step(.5,uPu)*(uPu<1.5?smoothstep(75.,170.,gm):smoothstep(38.,90.,gm)), keep=clamp(1.25-fp*2.6,0.,1.)*slv, id=floor(bPh);      // slivers between two pulses don't get an outline of their own
     
      F=mix(F,smoothstep(.5-aF,.5+aF,bF-.30*(smoothstep(.22,.0,f)+smoothstep(.86,1.,f))*am*keep),step(.01,am)); // toes are scalloped: every deposit swells out, then tucks in
      // each deposit: a rounded lip where it froze over the last one, then a long easy slope forward
      float sl=exp(-f/.20)/.20*(1.-f)-(1.-exp(-f/.20)); float lap=uRip<=0.||(uPu>.5&&uPu<1.5)?1.:uPu>1.5&&uPu<2.5?.75:uPu>2.5?.12:.38; vec2 rel=lap*G*min(.020,(uPu>.5&&uPu<1.5?.36:.26)/max(gm,1e-3))*am*uFine*sl*keep;
      // fine freeze lines inside every deposit
      float pul=step(.5,uPu), fast=step(1.5,uPu), coin=pul-fast, nl=am<.5?4.:am<.7?7.:11., q1=pow(f,.82)*nl+.55*n1(bPh*nl*.5+id*7.), k1=clamp(1.3-fp*nl*2.4,0.,1.)*(1.-max(pul,step(.01,uRip))), ln=.35+.65*n1(id*9.+floor(q1)*3.7); vec2 gd=G/max(gm,1e-3);
      float saw=fract(q1); fine=(smoothstep(0.,.30,saw)-smoothstep(.45,1.,saw)-.35)*ln*k1; rel+=gd*((.5-saw)*.34*ln*k1+(n1(bPh*5.)-.5)*.10*(1.-.8*pul))*(.35+.65*min(am,1.));
      if(uRip>0.){                                        // the puddle stops and starts with every pulse, so each one freezes a sharp little ridge
        float gp=length(bPg), gap=1./max(gp,1e-3), x=fract(bP)-.5, wd=(uPu>2.5?.21:.16)+.05*n1(floor(bP)*1.7), rd=exp(-x*x/(wd*wd)), hgt=.70+.55*n1(floor(bP)*2.3+5.);
        float show=clamp(1.5-gp*pxl*3.2,0.,1.)*smoothstep(.0035,.0075,gap)*(1.-smoothstep(uPu>2.5?.10:.02,uPu>2.5?.42:.16,bSeam))*(1.-smoothstep(.40,.95,gap*uHz))*uRip*hgt;                     // where the last of the puddle snaps solid all at once there are no lines
        rel+=bPg/max(gp,1e-3)*(-x/wd)*rd*(uPu>2.5?2.7:1.75)*show*(.65+.35*smoothstep(.008,.03,gap)); fine+=(uPu>2.5?rd*2.5-1.35:rd*2.3-.98)*show; }
      g=mix(g,bZg+rel,F);
      float di=min(f,1.-f)/max(gm,1e-3), lw=max(.0024,pxl*.9); crease=exp(-pow(di/lw,1.5))*min(am*.70,.62)*(1.+.30*coin)*keep; ridge=exp(-pow((f/max(gm,1e-3)-lw*3.2)/(lw*2.2),2.))*min(am,1.)*(1.+.45*coin)*keep*(1.-.9*pul*smoothstep(.01,.14,bSeam))*lap*lap; crease=max(crease,smoothstep(.10,.50,bSeam)*mix(.62,.50,step(.5,uPu)));
      sh2=(smoothstep(.16,.0,f)*.25+pow(f,2.6)*.95)*min(am,1.)*keep;
      tt+=(noise(p*vec2(1.5,3.6)+3.)-.5)*130.*(1.-.4*pul)+(f-.45)*(92.+46.*coin)*slv*min(am,1.)*smoothstep(260.,420.,tt)+(hash(vec2(id,2.))-.5)*44.*(1.-.75*pul)+fine*16.;         // no two deposits color up quite the same
    } else tt+=(noise(p*vec2(1.7,2.6)+8.)-.5)*60.*smoothstep(150.,300.,th.g);
    vec3 n=endF?normalize(vec3((st-.5)*.06,p.y>W*.5?1.:-1.,0.)):normalize(vec3(-g.x,-g.y+(1.-F)*(st-.5)*.07,1.)), rl=reflect(-v,n), rr=toW(rl);
    vec3 tc=tint(tt); w.g=clamp(w.g,0.,1.); vec3 PW=uRd>0.?hitW:vec3(p,w.r);
    float edge=F*(1.-F)*4.*(1.-liq);
    // soapstone layout line and start / stop marks
    float gr=noise(p*vec2(60.,90.)), chalk=texture(uG,p/vec2(L,W)).r*step(.40,gr)*.9*(1.-F)*smoothstep(700.,400.,T);
    float fr=pow(1.-clamp(dot(n,v),0.,1.),4.);
    vec3 plate=mix(tc,vec3(1.),fr*.5)*(.88+.24*st)*(shop(PW,rr,.26)*.50+.015), weld=satin(tc,PW,rr,n,fr,fine,ridge);
    vec3 a=mix(plate,weld*(1.-.46*sh2),F)*(1.-.50*edge)*(1.-crease*F);
    a=mix(a,vec3(.78,.77,.72),chalk); a*=1.-.8*dirt;
    float sh=exp(-dot(p-uArc-vec2(-.12,-.22),(p-uArc-vec2(-.12,-.22))*vec2(5.,4.)))*.5; a*=1.-sh*(1.-uLens);
    float bev=smoothstep(0.,.02,min(uRd>0.?1.:min(p.x,L-p.x),min(p.y,W-p.y))); a*=.6+.4*bev;
    float ao=1.; if(uJ>.5){ float up=.5*(texture(uW,(p+vec2(0.,.09))*iP).r+texture(uW,(p-vec2(0.,.09))*iP).r)-w.r; ao=1./(1.+1.5*max(up,0.)/.09); a*=ao;
      float seam=uSeam*exp(-pow((p.y-uCy)/.0045,2.))*(1.-F); a*=1.-.85*seam; tc*=1.-.8*seam; }
    if(bore) a=vec3(.012); col=a*amb;
    // arc light
    float nl=max(dot(n,l),0.); vec3 hv=normalize(l+v); float nh=max(dot(n,hv),0.);
    float sp=mix(pow(nh,9.)*(.35+.9*st),(pow(nh,26.)*1.9+pow(nh,7.)*.62)*(1.-.75*crease),F);
    vec3 alb=mix(mix(tc*1.08,vec3(.8),chalk),vec3(.10,.09,.08),dirt);
    col+=ac*fall*alb*(nl*.55+.10+sp)*(1.-liq)*(1.-.35*edge)+chalk*vec3(.9,.88,.8)*.045*uLens;
    // glowing steel: drops off fast so it does not smear into the puddle
    float gl=clamp((T-640.)/800.,0.,1.); col+=mix(vec3(.45,.02,.0),vec3(1.,.27,.035),gl)*pow(gl,3.6)*mix(.60,.46,uLens)*(.45+.75*max(dot(n,normalize(vec3(-.55*uDir,.35,.75))),0.)*mix(1.,.7+.6*st,.5))*(1.-liq)*(1.-hole);
    // liquid puddle: a mirror that also glows
    float over=th.a, hotc=clamp((T-1437.)/560.,0.,1.), ang=atan(pa.y,pa.x);
    float flow=noise(vec2(ang*7.,ra*34.-uTime*2.6))*.6+noise(vec2(ang*15.+4.,ra*60.-uTime*4.))*.4;
    vec3 pud=mix(vec3(.44,.070,.006),vec3(.95,.27,.035),smoothstep(0.,.34,hotc)); pud=mix(pud,vec3(1.,.62,.26),smoothstep(.28,1.,hotc));
    pud*=(.30+.95*pow(hotc,.85))*(.66+.68*flow);
    // convex shape: shade it off the surface slope so it reads as a bead of liquid
    vec3 ar=normalize(vec3(uArc,uAh+uGap*.75+.02)-P); vec3 hv2=normalize(ar+v); float nh2=max(dot(n,hv2),0.);
    pud*=.62+.55*clamp(dot(n,normalize(vec3(-.30*uDir,-.55,.8))),0.,1.);
    // hard glints where the surface faces halfway between you and the arc, and the shop lights before you strike
    float glint=smoothstep(.9905,.9965,nh2)*.95+pow(nh2,46.)*.42;
    // liquid steel picks up crisp bands of light where it curves
    float q1=(rl.y+.56+.12*rl.x)/.030, q2=(rl.x*uDir+.40+.10*(rl.y+.77))/.026, q3=(rl.x*uDir+.56)/.014, q4=(rl.y+.93)/.016;
    float bands=exp(-q1*q1)*.75+exp(-q2*q2)*1.+exp(-q3*q3)*.5+exp(-q4*q4)*.6;
    vec3 ref=vec3(1.,.86,.66)*uI*(bands*(.35+1.1*flow)+pow(bands,3.)*.9)*smoothstep(0.,120.,th.a)*(.62+.6*exp(-ra*3.))+vec3(1.,.95,.88)*uI*glint*exp(-ra*3.2)+vec3(1.,.80,.60)*uI*smoothstep(.30,.75,length(n.xy))*.16;
    pud+=ref+shop(PW,rr,.012)*amb*.80;
    // cool skin at the edge, a thin bright lip on the freezing side, then a fine dark line
    float in1=(over+30.)/aT; pud*=mix(.42,1.,smoothstep(0.,170.,over+30.));
    float back=smoothstep(-.02,.10,-pa.x); pud+=vec3(1.,.60,.28)*exp(-pow((in1-2.6)/1.5,2.))*(.10+.42*back)*mix(.8,1.,uLens);
    col*=1.-.55*exp(-pow((in1+1.6)/1.3,2.))*(1.-liq);
    // the dancing dot pipe welders watch for
    vec2 ev=(p-uEye); float er=length(ev)/.0085, ew=fwidth(er)+.04; pud=mix(pud,vec3(.085,.05,.035)+vec3(.22,.12,.06)*step(.5,noise(ev*300.)),(1.-smoothstep(1.-ew,1.+ew,er))*.9); pud+=vec3(1.,.8,.6)*exp(-pow((er-1.15)/.22,2.))*.16;
    col=mix(col,pud,liq);
    col=mix(col,vec3(.004)+vec3(.5,.12,.02)*clamp((T-400.)/900.,0.,1.),hole);
  }
  // the arc itself
  if(uI>.01){
    vec2 b=uTip; float hgt=max(uGap*KZ*uS,3.*uPx); float y=(px.y-(b.y-hgt))/hgt, x=(px.x-b.x)/uS;
    float yy=clamp(y,0.,1.), wd=mix(.014,.042+.30*uGap,pow(yy,.85)), bell=exp(-x*x/(wd*wd)*2.2)*smoothstep(-.16,.05,y)*smoothstep(1.22,.94,y);
    float core=exp(-x*x/(wd*wd*.16))*smoothstep(-.12,.1,y)*smoothstep(1.2,.8,y);
    vec2 q=(px-vec2(b.x,b.y-hgt*.45))/uS; float d2=dot(q,q);
    col+=uI*(vec3(.46,.60,1.)*bell*.50*uAk*(1.-.35*yy)+vec3(1.,.97,.95)*core*1.5*uAk*(1.-.30*yy)+vec3(.42,.52,.95)*.00055/(d2+.0022)+vec3(.35,.45,.9)*.0015/(d2+.07));
  }
  vec2 q=px/vec2(uC.x*2.,uH)-.5; col*=1.-dot(q,q)*mix(.55,1.1,uLens);
  col=max(col,0.); col=(col*(2.35*col+.05))/(col*(2.25*col+.62)+.14); col=pow(clamp(col,0.,1.),vec3(1./2.2));
  o=vec4(col+(hash(px)-.5)/200.,1.);
}`;

  // Torch setups. prof is the cup's side profile: [inches up from the tungsten tip, radius].
  const CUPS = {
    std: { name: '#6 alumina', note: 'Best view of the puddle', gas: .40, st: .33, lean: .30, wide: 1.22, low: .63, head: .25, rgb: [226, 144, 126], glow: [206, 112, 96], prof: [[.33, .205], [.80, .222], [.92, .222]] },
    s8: { name: '#8 stubby lens', note: 'Easy to see around. Smallest cup that walks on flat plate', walk: 1, gas: .45, lens: 1, st: .38, lean: .32, wide: 1.24, low: .64, head: .245, rgb: [236, 230, 216], glow: [206, 150, 120], step: [.60, .66], prof: [[.38, .238], [.58, .238], [.64, .222], [.80, .222]] },
    lava: { name: '#10 lava', note: 'Good all-around cup for walking', walk: 1, gas: .49, lens: 1, st: .42, lean: .36, wide: 1.28, low: .65, head: .24, rgb: [128, 96, 84], glow: [196, 96, 70], prof: [[.42, .262], [.46, .266], [.74, .250], [.98, .215], [1.06, .210]] },
    glass: { name: '#12 clear glass', note: 'See through it. Not for walking, and a dip cracks it', gas: .52, lens: 1, glass: 1, st: .46, lean: .38, wide: 1.30, low: .66, head: .235, rgb: [206, 226, 230], glow: [150, 190, 220], prof: [[.46, .285], [.88, .285], [.94, .262], [.98, .215], [1.06, .210]] },
    big: { name: '#16 gas lens', note: 'More gas, less color. Walks with big steps', walk: 1, gas: .56, lens: 1, st: .50, lean: .42, wide: 1.36, low: .68, head: .235, rgb: [226, 138, 190], glow: [204, 92, 150], step: [.72, .83], prof: [[.50, .315], [.52, .322], [.70, .322], [.75, .305], [.80, .245], [.84, .205], [.88, .198], [1.10, .198]] },
    bowl: { name: '#20 glass bowl', note: 'Most gas. Not for walking, and a dip cracks it', gas: .63, lens: 1, glass: 1, st: .54, lean: .42, wide: 1.40, low: .69, head: .235, rgb: [206, 226, 230], glow: [150, 190, 220], prof: [[.54, .318], [.60, .352], [.68, .368], [.77, .360], [.86, .310], [.93, .240], [.98, .208], [1.08, .205]] }
  };
  for (const k of ['bowl', 'glass', 'lava']) {                    // round the blown shapes off
    const p = CUPS[k].prof, o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let q = 0; q < 6; q++) { const t = q / 6, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([b[0] + (c[0] - b[0]) * t, f(1)]); } } o.push(p[p.length - 1]); CUPS[k].prof = o;
  }
  const CAPS = { long: { name: 'Long', len: 1.0, r: .74 }, short: { name: 'Short', len: .40, r: .76 }, button: { name: 'Button', len: .13, r: .86 } };
  const FINISH = { black: { name: 'Black', c: ['#26282a'] }, red: { name: 'Red', c: ['#b92b24'] }, blue: { name: 'Blue', c: ['#2560c0'] }, orange: { name: 'Orange', c: ['#e36f1e'] }, pink: { name: 'Pink', c: ['#ea7fbb'] }, white: { name: 'White', c: ['#e8e5dc'] }, gold: { name: 'Gold', c: ['#f3d27a', '#c8912b', '#f0c65c', '#a8741c'], need: 'line' }, titan: { name: 'Heat tint', c: ['#d9b24e', '#c0594a', '#7b3aa0', '#2f62c9', '#58b4c9'], need: 'weave' } };

  // The same torch as a side-on picture, mouth toward you, for the setup screens
  let uid = 0;
  function torchSVG(cup, cap, fin, crop) {
    const Q = CUPS[cup], C = CAPS[cap], F = FINISH[fin].c, K = 62, P = Q.prof, st = Q.st * K, R = P[0][1] * K, end = P[P.length - 1][0] * K, hs = end + 3, h = Q.head * K, i = 't' + (++uid), n = v => +v.toFixed(1), rgb = f => `rgb(${Q.rgb.map(v => Math.round(Math.min(255, v * f)))})`;
    const top = P.map(p => `${n(p[0] * K)} ${n(-p[1] * K)}`), bot = P.map(p => `${n(p[0] * K)} ${n(p[1] * K)}`).reverse(), body = `M${top.join('L')}L${bot.join('L')}Z`, cr = h * C.r, c0 = hs + .62 * K, cl = C.len * K, rx = R * .40, dx = st + .20 * K;
    const ribs = Array.from({ length: 4 }, (_, q) => `<path d="M${n(c0 + 3)} ${n(cr * (-.62 + q * .42))}h${n(Math.max(1, cl - 6))}" stroke="#000" stroke-opacity=".28" stroke-width="2.2" stroke-linecap="round"/>`).join('');
    const cupArt = Q.glass ? `<rect x="${n(dx)}" y="${n(-R * .5)}" width="${n(end - dx)}" height="${n(R)}" fill="url(#${i}b)"/><ellipse cx="${n(dx)}" cy="0" rx="${n(R * .24)}" ry="${n(R * .62)}" fill="url(#${i}m)" stroke="#8d6a2c" stroke-width="1.2"/>
      <path d="M2 0l11-2.3h${n(dx - 13)}v4.6h${n(13 - dx)}z" fill="#4a4542"/><path d="${body}" fill="#b9d6dc" fill-opacity=".30" stroke="#5f8791" stroke-opacity=".8" stroke-width="1.3" stroke-linejoin="round"/><path d="M${n(st + 5)} ${n(-R * .66)}L${n(end - 12)} ${n(-R * .52)}" stroke="#fff" stroke-opacity=".85" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="${n(st)}" cy="0" rx="${n(rx)}" ry="${n(R)}" fill="#dff0f2" fill-opacity=".25" stroke="#5f8791" stroke-width="1.5"/>`
      : `<path d="${body}" fill="url(#${i}c)" stroke="url(#${i}c)" stroke-width="1" stroke-linejoin="round"/><ellipse cx="${n(st)}" cy="0" rx="${n(rx)}" ry="${n(R)}" fill="${rgb(1.1)}"/><ellipse cx="${n(st)}" cy="0" rx="${n(rx * .8)}" ry="${n(R * .86)}" fill="${rgb(.46)}"/>${Q.lens ? `<clipPath id="${i}k"><ellipse cx="${n(st)}" cy="0" rx="${n(rx * .8)}" ry="${n(R * .86)}"/></clipPath><g clip-path="url(#${i}k)"><ellipse cx="${n(st + rx * .6)}" cy="0" rx="${n(rx * .74)}" ry="${n(R * .76)}" fill="url(#${i}m)"/></g><circle cx="${n(st + rx * .38)}" cy="0" r="3.6" fill="#bdb8ae"/>` : `<circle cx="${n(st + 1)}" cy="0" r="4.4" fill="#8d7a5a"/>`}<path d="M2 0l11-2.3h${n(st + rx * .3 - 13)}v4.6h${n(13 - st - rx * .3)}z" fill="#4a4542"/>`;
    return `<svg viewBox="${crop ? '0 0 138 86' : '0 0 182 100'}" aria-hidden="true"><defs><linearGradient id="${i}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${rgb(.82)}"/><stop offset=".28" stop-color="${rgb(1.18)}"/><stop offset=".6" stop-color="${rgb(.97)}"/><stop offset="1" stop-color="${rgb(.58)}"/></linearGradient><linearGradient id="${i}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c7430"/><stop offset=".3" stop-color="#f0d48c"/><stop offset="1" stop-color="#7c5820"/></linearGradient><linearGradient id="${i}f">${F.map((c, q) => `<stop offset="${F.length > 1 ? n(q / (F.length - 1)) : 0}" stop-color="${c}"/>`).join('')}</linearGradient><linearGradient id="${i}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity=".25"/><stop offset=".26" stop-color="#fff" stop-opacity=".42"/><stop offset=".5" stop-opacity="0"/><stop offset="1" stop-opacity=".55"/></linearGradient><pattern id="${i}m" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><rect width="2.6" height="2.6" fill="#3a3532"/><path d="M0 .7h2.6M.7 0v2.6" stroke="#cfc8bb" stroke-width=".75"/></pattern></defs>
      <g transform="translate(5 28) rotate(13)"><path d="M${n(hs + 9)} 6h19l9 48c1 8 5 12 5 24h-28c0-12 1-16 0-24z" fill="#1d1e20"/><path d="M${n(hs + 15)} 14h4l7 44h-5z" fill="#4b4e52"/>
      <rect x="${n(c0 - 2)}" y="${n(-cr)}" width="${n(cl + 2)}" height="${n(cr * 2)}" rx="${n(Math.min(6, cl * .45))}" fill="url(#${i}f)"/>${C.len > .2 ? ribs : ''}<rect x="${n(c0 - 2)}" y="${n(-cr)}" width="${n(cl + 2)}" height="${n(cr * 2)}" rx="${n(Math.min(6, cl * .45))}" fill="url(#${i}s)"/>
      <rect x="${n(hs)}" y="${n(-h - 1)}" width="${n(.62 * K)}" height="${n(h * 2 + 2)}" rx="5" fill="#232527"/><path d="M${n(hs + 4)} ${n(-h * .55)}h${n(.62 * K - 8)}" stroke="#5c6064" stroke-width="3" stroke-linecap="round"/>
      <rect x="${n(end - 3)}" y="${n(-h * 1.04)}" width="8" height="${n(h * 2.08)}" rx="1.5" fill="#f4f3ef" stroke="#cbc8bf" stroke-width=".6"/>${cupArt}</g></svg>`;
  }
  const ZR = { butt: [.12, -.06], vee: [.12, -.2], fillet: [.78, -.64], corner: [.24, -.68], edge: [.14, -.72], shaft: [.12, -.62] };   // highest and lowest metal, so the depth search stays short
  class View {
    constructor(glc, top) {
      this.glc = glc; this.top = top; this.c = top.getContext('2d');
      const gl = this.gl = glc.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('no webgl2');
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = this.pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      this.u = {}; for (const k of ['uC', 'uCam', 'uTip', 'uH', 'uS', 'uDir', 'uTime', 'uLens', 'uI', 'uGap', 'uAh', 'uSurge', 'uPx', 'uArc', 'uW', 'uT', 'uG', 'uP', 'KY', 'KZ', 'uEye', 'uZr', 'uJ', 'uCy', 'uRd', 'uTop', 'uAx', 'uRa', 'uDF', 'uFine', 'uSeam', 'uR', 'uUp', 'uWall', 'uPuN', 'uRipN', 'uHzN', 'uOld', 'uAk']) this.u[k] = gl.getUniformLocation(pr, k);
      for (const [k, n] of [['uW', 0], ['uT', 1], ['uG', 2], ['uR', 3]]) gl.uniform1i(this.u[k], n);
      this.ky = 0.64; this.kz = 0.768;
      this.cam = X0 + 0.16; this.zoom = 0; this.lens = 0; this.I = 0; this.trauma = 0; this.pv = 1; this.sparks = []; this.dir = -1; this.cup = 'std'; this.cap = 'long'; this.fin = 'black'; this.broke = false; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.size();
    }
    // textures for a new plate. lines = chalk layout in plate inches
    plate(m, lines, marks) {
      const gl = this.gl; this.full = true;
      const set = () => { for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); };
      if (this.kind !== m.FX + 'x' + m.FY) {
        this.kind = m.FX + 'x' + m.FY; (this.tx || []).forEach(t => gl.deleteTexture(t)); if (this.rt) gl.deleteTexture(this.rt);
        this.w = new Float32Array(m.FX * m.FY * 4); this.t = new Float32Array(m.NX * m.NY * 4);
        this.tx = [[m.FX, m.FY], [m.NX, m.NY]].map(([w, h], u) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, null); set(); if (m.rd) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); return t; });
        this.r = new Float32Array(m.FX * m.FY * 4); this.rt = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.rt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, m.FX, m.FY, 0, gl.RGBA, gl.FLOAT, null); set(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      }
      const R = 160, g = document.createElement('canvas'), c = g.getContext('2d'); g.width = m.L * R; g.height = m.W * R; c.fillStyle = '#000'; c.fillRect(0, 0, g.width, g.height); c.strokeStyle = '#fff'; c.lineCap = c.lineJoin = 'round';
      const draw = (l, w) => { c.lineWidth = w * R; c.beginPath(); l.forEach((p, i) => i ? c.lineTo(p[0] * R, p[1] * R) : c.moveTo(p[0] * R, p[1] * R)); c.stroke(); };
      lines.forEach(l => draw(l, m.kind === 'free' ? .032 : .015)); marks.forEach(l => draw(l, .022));
      if (!this.gt) this.gt = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.gt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g); set(); if (m.rd) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      this.follow = this.fy = this.pan = undefined;
    }
    size() {
      const r = this.glc.parentElement.getBoundingClientRect(), d = Math.max(1, Math.min(3, window.devicePixelRatio || 1) * (this.q || 1));
      this.vw = Math.max(50, r.width); this.vh = Math.max(50, r.height); this.d = d;
      for (const c of [this.glc, this.top]) { c.width = Math.round(this.vw * d); c.height = Math.round(this.vh * d); }
      this.gl.viewport(0, 0, this.glc.width, this.glc.height);
    }
    all() { this.full = true; }
    upload(m) {
      const gl = this.gl, { F, dirtMap, FX, FY, NX, NY, DC, DF, zr, gone, bead } = m, w = this.w, b = this.full ? [0, 0, FX, FY] : m.box; this.full = false; m.box = null; if (!b) return;
      const i0 = Math.max(0, b[0]), i1 = Math.min(FX, b[2]), j0 = Math.max(0, b[1]), j1 = Math.min(FY, b[3]), s = 0.5 / DF; if (i1 <= i0 || j1 <= j0) return; bead.pack([i0, j0, i1, j1]); const H = bead.hl;
      for (let j = j0; j < j1; j++) { const ju = j ? FX : 0, jd = j < FY - 1 ? FX : 0, z = zr[j], dz = zr[jd ? j + 1 : j] - zr[ju ? j - 1 : j];
        for (let i = i0; i < i1; i++) { const k = j * FX + i, q = k * 4; w[q] = z + H[k]; w[q + 1] = gone[k] ? -2 : F[k]; w[q + 2] = (H[i < FX - 1 ? k + 1 : k] - H[i ? k - 1 : k]) * s; w[q + 3] = (H[k + jd] - H[k - ju] + dz) * s; } }
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, FX); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, i0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, j0);
      for (const [un, q] of [[0, w], [3, bead.R]]) { gl.activeTexture(gl.TEXTURE0 + un); gl.texSubImage2D(gl.TEXTURE_2D, 0, i0, j0, i1 - i0, j1 - j0, gl.RGBA, gl.FLOAT, q); }
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      const t = this.t, r = DC / DF;
      for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) { const q = k * 4; t[q] = m.T[k]; t[q + 1] = bead.shade(k); t[q + 3] = m.h[k] - 1632; t[q + 2] = m.dips ? -dirtMap[(Math.min(FY - 1, (j + .5) * r | 0)) * FX + Math.min(FX - 1, (i + .5) * r | 0)] : 0; }
      gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NY, gl.RGBA, gl.FLOAT, t);
    }
    spark(n) { for (let i = 0; i < n; i++) this.sparks.push({ x: 0, y: 0, vx: (Math.random() - .5) * 420, vy: -Math.random() * 360 - 60, t: 0.25 + Math.random() * 0.45 }); }
    scr(x, y, z) {
      if (this.rd) { const { R, A, N } = this.rd, u = y - this.yc, a = u * A[0] + z * A[1], e = R + u * N[0] + z * N[1], th = (x - this.topx) / R, q = e * Math.cos(th) - R; x = this.topx + e * Math.sin(th); y = this.yc + a * A[0] + q * N[0]; z = a * A[1] + q * N[1]; }
      return [this.cx + this.dir * (x - this.cam) * this.S, this.cy + (y - this.camy) * this.S * this.ky - z * this.S * this.kz];
    }

    ray(E, x, y, z) { return [E[0] + this.dir * x * this.S, E[1] + (y * this.ky - z * this.kz) * this.S]; }

    draw(m, dt, time, wide) {
      const gl = this.gl, u = this.u, d = this.d, ease = k => 1 - Math.exp(-dt * k);
      this.zoom += ((wide ? 1 : 0) - this.zoom) * ease(5); this.cl = (this.cl ?? 1) + ((this.close ? 1 : 0) - (this.cl ?? 1)) * ease(5);
      const free = m.kind === 'free', J = m.J, rd = this.rd = m.rd, deep = J && J.kind !== 'butt', C = CUPS[this.cup], z = this.zoom, cl = this.cl, mix = (a, b, t) => a + (b - a) * t; this.yc = m.YC;
      const near = free ? Math.min(this.vw / (this.roam || 2.3), this.vh / 1.5) : Math.min(this.vw / (m.walk ? 1.34 : C.wide), this.vh / 0.92);
      const whole = free ? Math.min(this.vw / (m.L + .2), this.vh / (m.W + .2)) : rd ? Math.min(this.vw / (2 * rd.R + (J.up ? 1.75 : .45)), this.vh / (J.up ? 3.0 : 1.5)) : Math.min(this.vw / 2.9, this.vh / (deep ? 1.25 : 1.65)), far = mix(whole, free ? Math.max(whole, this.vw / 1.9) : this.vw / (rd ? 1.25 : 1.22), cl);
      const k0 = J ? J.ky : .64, k1 = deep || rd ? k0 : mix(.97, .80, cl); this.ky = k0 + (k1 - k0) * z; this.kz = Math.sqrt(1 - this.ky * this.ky) * (J && J.up ? -1 : 1); this.S = near + (far - near) * z; this.Sn = near;
      // the finished weld: drift along it up close, or let the part turn. A drag takes over.
      const P0 = rd ? X0 : free ? .95 : X0 + .38, P1 = rd ? X0 + rd.C : free ? m.L - .95 : Math.max(P0 + .01, Math.min(X1, m.x) - .38); if (this.pan === undefined) { this.pan = P0; this.pv = 1; }
      if (this.held) this.idle = 3; else { this.idle = Math.max(0, (this.idle || 0) - dt); if (wide && !this.idle && !this.calm) { this.pan += dt * this.pv * (rd ? cl ? .16 : .5 : cl > .5 ? .13 : 0); if (!rd) { if (this.pan > P1) this.pv = -1; if (this.pan < P0) this.pv = 1; } } } if (!rd) this.pan = Math.max(P0 - .05, Math.min(P1 + .05, this.pan));
      const hw = Math.min(m.L / 2, this.vw / near / 2 - .2), lead = free ? Math.min(m.L - hw, Math.max(hw, m.x)) : rd ? m.x + .10 : Math.min(2.95, Math.max(0.5, m.x + 0.13)), ly = free ? Math.min(m.W - .45, Math.max(.75, m.y)) : rd && rd.slide ? m.YC + (m.y - m.YC) * .55 : m.YC;
      this.follow = this.follow === undefined || rd ? lead : this.follow + (lead - this.follow) * ease(free ? 4 : 7); this.fy = this.fy === undefined ? ly : this.fy + (ly - this.fy) * ease(4);
      this.topx = rd ? mix(m.x, this.pan, z) : 0; this.cam = rd ? mix(this.follow, this.pan, z) : this.follow + (mix(free ? m.L / 2 : (X0 + X1) / 2, this.pan, cl) - this.follow) * z; this.camy = this.fy + (m.YC - this.fy) * z;
      this.trauma = Math.max(0, this.trauma - dt * 1.6); const sh = this.calm ? 0 : this.trauma * this.trauma * 9;
      this.cx = this.vw / 2 + Math.sin(time * 51) * sh; this.cy = this.vh * ((free ? .60 : J && J.up ? .36 : J && deep ? (m.walk ? .56 : .60) : m.walk ? .58 : C.low) * (1 - z) + (rd && J.up ? mix(.70, .40, cl) : 0.5) * z) + Math.sin(time * 67) * sh;
      // Pulse shows up as light. Real flash follows every pulse up to 30 a second, then blurs to a shimmer. Soft glow keeps the whole
      // picture from blinking: the shop light swells gently when the pulse is slow, and the arc itself, a small spot, always shows the beat.
      const pu = m.pulse, real = pu && this.flash === 'Real', lvl = Math.min(1.35, .30 + m.avg / 125); let hot = 0, ak = 1;
      if (m.on) {
        hot = lvl; if (pu && pu.pps <= 30) { ak = m.peak ? 1.25 : .42; if (real) hot = Math.min(1.5, .08 + m.amps / 108); else if (pu.pps <= 3) hot = lvl * (m.peak ? 1.14 : .84); }
        else if (real) { const a = Math.max(0, .42 * (1 - (pu.pps - 30) / 90)); this.alt = !this.alt; hot = Math.min(1.35, lvl * (1 + (this.alt ? a : -a))); }
      }
      const fl = this.calm ? 1 : 1 + Math.sin(time * 97) * 0.025 + Math.sin(time * 61) * 0.03 + (m.dips ? Math.sin(time * 37) * 0.09 : 0);
      this.I += (hot - this.I) * ease(!m.on ? 22 : real ? 140 : pu ? 9 : 30); this.lens += ((m.on ? 1 : 0) - this.lens) * ease(m.on ? 34 : 4.5); this.ak = ak;
      this.upload(m);
      const ah = J ? m.Zc(m.x) : Math.max(0, m.Hc(m.x)), b = this.scr(m.ax, m.ay, ah), gap = Math.max(0.004, m.gap);
      gl.uniform2f(u.uC, this.cx * d, this.cy * d); gl.uniform2f(u.uCam, this.cam, this.camy); gl.uniform2f(u.uP, m.L, m.W); gl.uniform1f(u.KY, this.ky); gl.uniform1f(u.KZ, this.kz); gl.uniform2f(u.uTip, b[0] * d, b[1] * d); gl.uniform1f(u.uH, this.glc.height); gl.uniform1f(u.uS, this.S * d);
      gl.uniform1f(u.uDir, this.dir); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uLens, this.lens); gl.uniform1f(u.uI, this.I * fl); gl.uniform1f(u.uGap, gap); gl.uniform1f(u.uAh, ah);
      gl.uniform1f(u.uSurge, 0.5 * Math.exp(-(m.t - m.lastDab) * 7)); gl.uniform1f(u.uPx, d); gl.uniform2f(u.uArc, m.ax, m.ay); gl.uniform1f(u.uJ, J ? 1 : 0); gl.uniform1f(u.uCy, m.YC); const zr = J ? ZR[J.kind] : [0, 0]; gl.uniform2f(u.uZr, zr[0], rd ? (J.up ? (z > .3 && cl < .9 ? -2.1 : -1.25) : -rd.R) : zr[1]);
      gl.uniform1f(u.uDF, m.DF); gl.uniform1f(u.uPuN, m.bead.pm); gl.uniform1f(u.uRipN, m.bead.rip); gl.uniform1f(u.uHzN, m.bead.hz || 10); gl.uniform4fv(u.uOld, m.bead.old || [-1, 0, 0, 10]); gl.uniform1f(u.uAk, this.ak); gl.uniform1f(u.uWall, rd && !J.up ? (J.kind === 'butt' ? .12 : 0) : -1); gl.uniform2f(u.uUp, J && J.up ? -Math.SQRT1_2 : 0, J && J.up ? Math.SQRT1_2 : 1); gl.uniform1f(u.uFine, J && J.kind === 'fillet' ? .9 : 1); gl.uniform1f(u.uSeam, J && J.kind !== 'shaft' ? 1 : 0); gl.uniform1f(u.uRd, rd ? rd.R : 0); gl.uniform1f(u.uTop, this.topx); gl.uniform2f(u.uAx, rd ? rd.A[0] : 1, rd ? rd.A[1] : 0); gl.uniform2f(u.uRa, rd ? rd.N[0] : 0, rd ? rd.N[1] : 1);
      const e1 = m.mx - Math.min(.05, m.pw * .18) + Math.sin(time * 3.1) * .008 + Math.sin(time * 7.7) * .004, e2 = m.my + Math.sin(time * 4.3 + 1) * .011 + Math.sin(time * 9.1) * .004; gl.uniform2f(u.uEye, m.pw > .15 && m.on ? e1 : -9, e2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.torch(m, dt, b, ah, gap);
    }

    // the traced torch: one picture under shop lights, one lit by the arc, mixed as the lens darkens
    solid(m, Q0, tip, S, ux, uy, I, open, a, yaw) {
      const c = this.c, dir = this.dir, KY = this.ky, KZ = this.kz, up = m.J && m.J.up, R = this.d > 2 ? 2 : this.d, Sn = this.Sn || S, key = [this.cup, this.cap, this.fin, dir, Q0.st.toFixed(3), Q0.lean, KY.toFixed(2), KZ > 0, Math.round(Sn), Math.round(this.vw), Math.round(this.vh), m.kind === 'free'].join();
      if (this.zoom < .02 && this.sKey !== key) {
        this.sKey = key; const w = this.sw = Math.round(this.vw * 1.2), h = this.sh = Math.round(this.vh * 1.25), lx = -Q0.lean, ly = up ? 0 : .10, lz = Math.sqrt(Math.max(.05, 1 - lx * lx - ly * ly));
        const S3 = [dir * lx, -ly * KY + lz * KZ, ly * KZ + lz * KY], H3 = up ? [-dir * .95, .12, -.25] : [-dir * .86, -.42, .30], tx = this.stx = S3[0] > 0 ? w * .18 : w * .82, ty = this.sty = S3[1] > 0 ? h * .82 : h * .20;
        const o = { cup: this.cup, cap: this.cap, fin: FINISH[this.fin].c, w: w * R, h: h * R, sc: Sn * R, st: Q0.st, S: S3, H: H3, g: Q0.prof[0][1] / Torch3D.SHAPE[this.cup].prof[0][1], tip: [tx * R, ty * R] };
        for (const k of ['sA', 'sB', 'sM']) { if (!this[k]) this[k] = document.createElement('canvas'); this[k].width = o.w; this[k].height = o.h; }
        this.sA.getContext('2d').drawImage(Torch3D.draw(o), 0, 0); this.sB.getContext('2d').drawImage(Torch3D.draw({ ...o, arc: 1 }), 0, 0); this.sMix = -1; this.sAng = Math.atan2(uy, ux);
      }
      if (!this.sA) return;
      const lit = Math.min(1.25, I), tag = open > .995 && lit < .005 ? 'a' : ''; let img = this.sA;
      if (!tag) { const q = this.sM.getContext('2d'), w = this.sM.width, h = this.sM.height; q.globalCompositeOperation = 'copy'; q.globalAlpha = 1; q.drawImage(this.sA, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(0,0,0,${1 - open * .98})`; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'lighter'; q.globalAlpha = Math.min(1, lit); q.drawImage(this.sB, 0, 0); if (lit > 1) { q.globalAlpha = lit - 1; q.globalCompositeOperation = 'source-atop'; q.globalCompositeOperation = 'lighter'; q.drawImage(this.sB, 0, 0); } img = this.sM; }
      const z = S / Sn, turn = Math.atan2(uy, ux) - this.sAng; c.save(); c.globalAlpha = a; c.translate(tip[0], tip[1]); c.rotate(turn); c.scale(z, z); c.drawImage(img, -this.stx, -this.sty, this.sw, this.sh);
      if (this.broke && CUPS[this.cup].glass) { c.rotate(this.sAng); c.strokeStyle = `rgba(255,255,255,${.8 * open + .6 * Math.min(1, I)})`; c.lineWidth = 1.5; const s0 = Q0.st * Math.hypot(ux, uy) * Sn, rr = Q0.prof[0][1] * Sn; for (const q of [[[0, .55], [.18, .34], [.30, .46], [.55, .16]], [[.18, .34], [.28, .08], [.45, -.06]], [[0, -.2], [.15, -.30], [.33, -.22]]]) { c.beginPath(); q.forEach(([u, v], i) => i ? c.lineTo(s0 + u * rr, v * rr) : c.moveTo(s0 + u * rr, v * rr)); c.stroke(); } }
      c.restore();
    }

    torch(m, dt, b, ah, gap) {
      const c = this.c, S = this.S, dir = this.dir, KY = this.ky, KZ = this.kz, fr = m.kind === 'free', I = this.I, open = 1 - this.lens, a = Math.max(0, 1 - this.zoom * 1.7);
      c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.vw, this.vh);
      if (a > 0.01) {
        c.globalAlpha = a;
        const lift = fr ? (m.on ? 0 : Math.min(.10, m.offT * .3 + (m.everOn ? 0 : .1))) : m.done || (m.everOn && !m.on && m.offT > 2.4) ? Math.min(1.6, (m.offT - (m.done ? 0 : 2.4)) * 1.5) : 0;
        // round anything long and thin: dark edges, one highlight
        const round = (ax, ay, bx, by, hi, dk) => { const q = c.createLinearGradient(ax, ay, bx, by); for (const [o, v] of [[0, -dk], [.16, -dk * .35], [.30, hi], [.38, hi * .55], [.52, 0], [.78, -dk * .55], [1, -dk * 1.1]]) q.addColorStop(o, v < 0 ? `rgba(0,0,0,${Math.min(1, -v)})` : `rgba(255,250,242,${v})`); c.fillStyle = q; c.fill(); };
        // filler rod. The puddle's front edge jumps around every time filler goes in, so the rod follows it like a hand would: smoothed twice, and lined up on the middle of the puddle
        if (this.rm !== m) { this.rm = m; this.rf = null; this.re = 0; } const ek = q => 1 - Math.exp(-dt * q), rt = [m.front - m.ax, (m.nl > 20 ? m.my : m.ay) - m.ay, ah], rf = this.rf ||= [...rt, ...rt]; for (let i = 0; i < 3; i++) { rf[i] += (rt[i] - rf[i]) * ek(9); rf[i + 3] += (rf[i] - rf[i + 3]) * ek(9); } this.re += (m.rod - this.re) * ek(34);
        const e = this.re * this.re * (3 - 2 * this.re), ex = m.ax + rf[3] - 0.026 + (1 - e) * 0.16 + lift * (fr ? 2 : 1), ez = 0.02 + rf[5] * 0.6 + (1 - e) * 0.085 + lift * .4;
        const ey = m.ay + rf[4], E = this.scr(ex, ey + (1 - e) * 0.03, ez), J = m.J, Q = J ? this.ray(E, 2.2, J.up ? .10 : .70, J.up ? 1.0 : .72) : this.ray(E, 2.2, 1.45, .62), rx = Q[0] - E[0], ry = Q[1] - E[1], rl = Math.hypot(rx, ry), nx = -ry / rl * S * 0.031, ny = rx / rl * S * 0.031;
        const near = I * (0.35 + 0.65 * e), k = v => Math.round(v), rux = rx / rl, ruy = ry / rl, rw = S * .031, g = c.createLinearGradient(E[0], E[1], E[0] + rux * S * 1.3, E[1] + ruy * S * 1.3);
        const rc = (f, l) => `rgb(${k(Math.min(255, 168 * open * f + 205 * l))},${k(Math.min(255, 164 * open * f + 203 * l))},${k(Math.min(255, 158 * open * f + 214 * l))})`;
        g.addColorStop(0, rc(1, near * .95)); g.addColorStop(.18, rc(1, near * .55)); g.addColorStop(.5, rc(.98, near * .18)); g.addColorStop(1, rc(.95, near * .05 + .03));
        if (!m.noRod) {
        const rodPath = () => { c.beginPath(); c.moveTo(Q[0] + nx, Q[1] + ny); c.lineTo(E[0] + nx, E[1] + ny); c.arc(E[0], E[1], rw, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, Math.cos(Math.atan2(ny, nx) + Math.PI / 2) * rux + Math.sin(Math.atan2(ny, nx) + Math.PI / 2) * ruy > 0); c.lineTo(Q[0] - nx, Q[1] - ny); c.closePath(); };
        c.fillStyle = g; rodPath(); c.fill(); const up = ny < 0 ? 1 : -1; round(E[0] + nx * up, E[1] + ny * up, E[0] - nx * up, E[1] - ny * up, .22 * open + .34 * near, .78);
        if (near > .05) {                                            // hot end: soft red up the rod, a wet bead at the tip
          const hg2 = c.createLinearGradient(E[0] - rux * rw, E[1] - ruy * rw, E[0] + rux * S * .20, E[1] + ruy * S * .20), q = Math.min(1, near); hg2.addColorStop(0, `rgba(255,${k(140 + 70 * e)},${k(60 + 70 * e)},${q})`); hg2.addColorStop(.22, `rgba(255,96,24,${.85 * q})`); hg2.addColorStop(.6, `rgba(190,30,6,${.45 * q})`); hg2.addColorStop(1, 'rgba(120,10,0,0)'); c.fillStyle = hg2; rodPath(); c.fill();
          const bx = E[0] + rux * rw * .1, by = E[1] + ruy * rw * .1, bg = c.createRadialGradient(bx - rw * .25, by - rw * .35, rw * .08, bx, by, rw * 1.12); bg.addColorStop(0, `rgba(255,248,230,${q})`); bg.addColorStop(.35, `rgba(255,${k(176 + 40 * e)},${k(96 + 60 * e)},${q})`); bg.addColorStop(1, `rgba(214,62,12,${q})`); c.fillStyle = bg; c.beginPath(); c.arc(bx, by, rw * 1.1, 0, 7); c.fill();
        }
        }

        // torch: tungsten, cup, head
        let Q0 = CUPS[this.cup], rk = 0; const deepJ = m.J && m.J.kind !== 'butt' && m.J.kind !== 'edge'; if (m.walk || deepJ) { const s1 = Math.min(.52, Q0.prof[0][1] * 1.62) * (deepJ ? 1.22 : 1), ds = s1 - Q0.st; Q0 = { ...Q0, st: s1, lean: deepJ ? (m.J.up ? .74 : .68) : .58, prof: Q0.prof.map(p => [p[0] + ds, p[1]]), step: Q0.step && Q0.step.map(q => q + ds) }; rk = m.walk ? (m.y - m.YC) / (m.J ? m.J.swing : m.walk.swing) : 0; }
        const st = Q0.st, P = Q0.prof, R = P[0][1], end = P[P.length - 1][0];
        const tipz = ah + gap + lift, tx = m.ax - (fr ? 0 : lift * .5), tip = this.scr(tx, m.ay, tipz);
        const yaw = rk * .50, axx = -Q0.lean * Math.cos(yaw), axy = (m.J && m.J.up ? 0 : .10) - (m.walk ? Q0.lean * Math.sin(yaw) : 0), axz = Math.sqrt(Math.max(.05, 1 - axx * axx - axy * axy)), mr = m.walk ? Math.abs(axy * KZ + axz * KY) * .92 : KY * .86;
        const ux = dir * axx, uy = axy * KY - axz * KZ, un = Math.hypot(ux, uy), px = -uy / un, py = ux / un;
        const at = (s, w) => [tip[0] + ux * s * S + px * w * S, tip[1] + uy * s * S + py * w * S];
        const poly = (...p) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
        const gy = v => `rgb(${k(v * open + 6)},${k(v * open + 6)},${k(v * open + 7)})`;
        const gT = window.Torch3D && Torch3D.ok ? st + (Q0.glass ? .20 : .06) : Q0.glass ? st + .22 : st, tg = c.createLinearGradient(tip[0], tip[1], ...at(st, 0)); const lit = v => `rgb(${k(v * open * .8 + 235 * v / 200 * I * .55 + 12)},${k(v * open * .8 + 225 * v / 200 * I * .55 + 12)},${k(v * open * .82 + 250 * v / 200 * I * .55 + 13)})`;
        const tgr = () => poly(at(0, -.008), at(.19, -.047), at(gT, -.047), at(gT, .047), at(.19, .047), at(0, .008));
        tg.addColorStop(0, lit(190)); tg.addColorStop(.19 / gT, lit(150)); tg.addColorStop(1, lit(84)); c.fillStyle = tg; tgr(); c.fill();
        { const a0 = at(.2, -.047 * -dir), a1 = at(.2, .047 * -dir); round(...a0, ...a1, .30 * open + .30 * I, .80); }
        c.save(); tgr(); c.clip(); c.lineWidth = Math.max(.6, S * .0022); for (let q = -4; q <= 4; q++) { c.strokeStyle = `rgba(${q % 2 ? '0,0,0' : '255,255,255'},${.16 * open + .12 * I})`; c.beginPath(); c.moveTo(...at(0, q * .0016)); c.lineTo(...at(.19, q * .0106)); c.stroke(); }   // grind lines run lengthwise
        c.strokeStyle = `rgba(0,0,0,${.35})`; c.lineWidth = Math.max(1, S * .004); c.beginPath(); c.moveTo(...at(.19, -.05)); c.lineTo(...at(.19, .05)); c.stroke();
        if (I > .05) { const hot = c.createLinearGradient(tip[0], tip[1], ...at(.26, 0)), q = Math.min(1, I); hot.addColorStop(0, `rgba(255,252,244,${q})`); hot.addColorStop(.10, `rgba(255,226,170,${q})`); hot.addColorStop(.30, `rgba(255,140,48,${.80 * q})`); hot.addColorStop(.62, `rgba(206,50,10,${.40 * q})`); hot.addColorStop(1, 'rgba(120,16,0,0)'); c.fillStyle = hot; tgr(); c.fill(); }
        c.restore();
        if (m.dips) { c.fillStyle = `rgba(40,36,34,.9)`; c.beginPath(); const q = at(.03, .01); c.arc(q[0], q[1], S * .024, 0, 7); c.fill(); }
        if (window.Torch3D && Torch3D.ok) this.solid(m, Q0, tip, S, ux, uy, I, open, a, yaw); else {
        // handle, head and back cap sit behind the cup
        const hs = end + .05, h = Q0.head, H0 = at(hs + .30, 0), hx = dir * -.86, hy = .30, hl = Math.hypot(hx, hy), hp = [-hy / hl * .17 * S, hx / hl * .17 * S], hd = v => [H0[0] + hx * v * S, H0[1] + hy * v * S];
        const he = hd(2.4), hg = c.createLinearGradient(H0[0] + hp[0], H0[1] + hp[1], H0[0] - hp[0], H0[1] - hp[1]); for (const [o, v] of [[0, 12], [.35, 40], [.55, 74], [.75, 34], [1, 10]]) hg.addColorStop(dir < 0 ? 1 - o : o, gy(v));
        c.fillStyle = hg; poly([H0[0] + hp[0], H0[1] + hp[1]], [he[0] + hp[0] * 1.25, he[1] + hp[1] * 1.25], [he[0] - hp[0] * 1.25, he[1] - hp[1] * 1.25], [H0[0] - hp[0], H0[1] - hp[1]]); c.fill();
        let cg = c.createLinearGradient(...at(hs, -h), ...at(hs, h)); for (const [o, v] of [[0, 16], [.22, 46], [.34, 92], [.5, 40], [1, 8]]) cg.addColorStop(o, gy(v));
        c.fillStyle = cg; poly(at(hs, -h), at(hs + .56, -h), at(hs + .62, -h * .8), at(hs + .62, h * .8), at(hs + .56, h), at(hs, h)); c.fill();
        // back cap
        const bc = CAPS[this.cap], fc = FINISH[this.fin].c, c0 = hs + .62, c1 = c0 + bc.len, cw = h * bc.r, hex = (q, f) => { const v = parseInt(q.slice(1), 16), z = f * open + .05; return `rgb(${k((v >> 16) * z)},${k((v >> 8 & 255) * z)},${k((v & 255) * z)})`; };
        const shape = () => poly(at(c0, -cw), at(c1 - .05, -cw), at(c1, -cw * .8), at(c1, cw * .8), at(c1 - .05, cw), at(c0, cw));
        cg = c.createLinearGradient(...at(c0, 0), ...at(c1, 0)); fc.forEach((q, i) => cg.addColorStop(fc.length > 1 ? i / (fc.length - 1) : 0, hex(q, 1))); c.fillStyle = cg; shape(); c.fill();
        cg = c.createLinearGradient(...at(c0, -cw), ...at(c0, cw)); for (const [o, v] of [[0, 'rgba(0,0,0,.35)'], [.28, `rgba(255,255,255,${.4 * open})`], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]) cg.addColorStop(dir < 0 ? o : o, v); c.fillStyle = cg; shape(); c.fill();
        if (bc.len > .2) { c.fillStyle = 'rgba(0,0,0,.28)'; for (const w of [-.62, -.2, .22, .62]) { poly(at(c0 + .05, cw * w - .012), at(c1 - .06, cw * w - .012), at(c1 - .06, cw * w + .012), at(c0 + .05, cw * w + .012)); c.fill(); } }
        // white insulator
        const wh = v => `rgb(${k(v * open + 10 + 26 * I)},${k(v * open + 9 + 18 * I)},${k(v * open * .98 + 9 + 17 * I)})`; cg = c.createLinearGradient(...at(end, -h), ...at(end, h)); cg.addColorStop(0, wh(140)); cg.addColorStop(.32, wh(236)); cg.addColorStop(1, wh(104));
        const rr = P[P.length - 1][1] * 1.06; c.fillStyle = cg; poly(at(end - .01, -rr), at(hs + .01, -rr), at(hs + .01, rr), at(end - .01, rr)); c.fill();
        // cup, drawn from its side profile
        const ang = Math.atan2(py, px), A = at(st, -R), B = at(st, R), M = at(st, 0), [cr, cgn, cb] = Q0.rgb;
        const body = () => { c.beginPath(); for (let i = P.length - 1; i >= 0; i--) { const q = at(P[i][0], -P[i][1]); i === P.length - 1 ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); } c.ellipse(M[0], M[1], R * S, R * S * mr, ang, Math.PI, 0, true); for (const p of P) { const q = at(p[0], p[1]); c.lineTo(q[0], q[1]); } c.closePath(); };
        const pink = f => `rgb(${k(Math.min(255, cr * f))},${k(Math.min(255, cgn * f))},${k(Math.min(255, cb * f))})`;
        cg = c.createLinearGradient(A[0], A[1], B[0], B[1]); cg.addColorStop(0, pink(.66)); cg.addColorStop(.24, pink(1.04)); cg.addColorStop(.34, pink(1.16)); cg.addColorStop(.58, pink(.96)); cg.addColorStop(1, pink(.52));
        if (Q0.glass) {
          const br = v => `rgb(${k(v * open + 60 * I + 8)},${k(v * .78 * open + 46 * I + 7)},${k(v * .40 * open + 30 * I + 6)})`, d0 = st + .22, dr = R * .50, bg = c.createLinearGradient(...at(d0, -dr), ...at(d0, dr)); bg.addColorStop(0, br(140)); bg.addColorStop(.3, br(236)); bg.addColorStop(1, br(96));
          c.fillStyle = bg; poly(at(d0, -dr), at(end, -dr * .92), at(end, dr * .92), at(d0, dr)); c.fill(); const D = at(d0, 0); c.fillStyle = br(110); c.beginPath(); c.ellipse(D[0], D[1], dr * 1.18 * S, dr * 1.18 * S * mr, ang, Math.PI, 0, true); c.fill();
          c.fillStyle = `rgba(196,224,232,${.15 * open + .07 * I})`; body(); c.fill(); c.lineJoin = 'round'; c.strokeStyle = `rgba(206,232,240,${.55 * open + .5 * Math.min(1, I)})`; c.lineWidth = Math.max(1.2, S * .009); body(); c.stroke();
          c.strokeStyle = `rgba(255,255,255,${.6 * open + .22 * I})`; c.lineWidth = S * .022; c.lineCap = 'round'; const g0 = at(st + .07, -R * .62), g1 = at(st + .34, -R * .62); c.beginPath(); c.moveTo(...g0); c.lineTo(...g1); c.stroke();
          if (this.broke) { c.strokeStyle = `rgba(255,255,255,${.75 * open + .6 * Math.min(1, I)})`; c.lineWidth = 1.4; for (const q of [[[0, .55], [.09, .34], [.15, .46], [.27, .16]], [[.09, .34], [.14, .08], [.22, -.06]], [[0, -.2], [.07, -.30], [.16, -.22]]]) { c.beginPath(); q.forEach(([u, v], i) => { const z = at(st + u, R * v); i ? c.lineTo(...z) : c.moveTo(...z); }); c.stroke(); } }
        } else { c.fillStyle = '#0c0a0a'; body(); c.fill(); c.globalAlpha = a * open; c.fillStyle = cg; body(); c.fill(); }
        if (Q0.step) { const [s0, s1] = Q0.step, g3 = c.createLinearGradient(...at(s0 - .02, 0), ...at(s1 + .10, 0)); g3.addColorStop(0, 'rgba(70,14,48,0)'); g3.addColorStop(.45, 'rgba(70,14,48,.34)'); g3.addColorStop(.75, 'rgba(70,14,48,.22)'); g3.addColorStop(1, 'rgba(70,14,48,0)'); c.fillStyle = g3; body(); c.fill(); }
        c.globalAlpha = a;
        if (I > .03 && !Q0.glass) { const low = [M[0] - ux / un * R * S * KY, M[1] - uy / un * R * S * KY], gl2 = c.createRadialGradient(low[0], low[1], 2, low[0], low[1], S * (.24 + R * .8)), [r1, g1, b1] = Q0.glow; gl2.addColorStop(0, `rgba(255,${g1 + 60},${b1 + 60},${Math.min(.95, I * .8)})`); gl2.addColorStop(.35, `rgba(${r1},${g1},${b1},${I * .42})`); gl2.addColorStop(1, `rgba(${r1 >> 1},${g1 >> 1},${b1 >> 1},0)`); c.fillStyle = gl2; body(); c.fill(); }
        if (!Q0.glass) {
          const stn = c.createLinearGradient(...at(st, 0), ...at(st + .17, 0)); stn.addColorStop(0, `rgba(58,34,22,${.55 * open + .30 * Math.min(1, I)})`); stn.addColorStop(.4, `rgba(96,58,36,${.22 * open + .1})`); stn.addColorStop(1, 'rgba(96,58,36,0)'); c.fillStyle = stn; body(); c.fill();
          c.strokeStyle = `rgba(${k(90 * open + 150 * Math.min(1, I) + 20)},${k(70 * open + 112 * Math.min(1, I) + 14)},${k(58 * open + 96 * Math.min(1, I) + 12)},.95)`; c.lineWidth = Math.max(2, S * .024); c.beginPath(); c.ellipse(...at(st + .010, 0), (R - .012) * S, (R - .012) * S * mr, ang, Math.PI, 0, true); c.stroke();
        }
        c.strokeStyle = `rgba(255,232,222,${.30 * open + .85 * Math.min(1, I)})`; c.lineWidth = Math.max(1, S * .006); c.beginPath(); c.ellipse(M[0], M[1], R * S, R * S * mr, ang, Math.PI, 0, true); c.stroke();
        }
      }
      // dip sparks
      for (let i = this.sparks.length - 1; i >= 0; i--) { const s = this.sparks[i]; s.t -= dt; if (s.t <= 0) { this.sparks.splice(i, 1); continue; } s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; c.globalAlpha = Math.min(1, s.t * 4); c.strokeStyle = '#ffd08a'; c.lineWidth = 2; c.beginPath(); c.moveTo(b[0] + s.x, b[1] + s.y); c.lineTo(b[0] + s.x - s.vx * .02, b[1] + s.y - s.vy * .02); c.stroke(); }
      c.globalAlpha = 1;
    }
  }
  Object.assign(window, { View, TorchKit: { CUPS, CAPS, FINISH, torchSVG } });
})();
