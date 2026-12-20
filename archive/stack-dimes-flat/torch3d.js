// The torch as a real solid: cup, screen, insulator, head, handle and back cap, traced once per setup into a picture.
// Sizes are true inches measured from the mouth of the cup. Used on the setup screens and over the weld.
(function () {
  // prof: outside of the cup, [inches back from the mouth, radius]. deep: how far in the screen sits.
  const SHAPE = {
    std: { prof: [[0, .240], [.10, .2483], [.72, .300], [.84, .310], [1.02, .313]], wall: .058, deep: .62, lens: 0, sm: 0, col: [.66, .215, .30], ins: [.30, .045, .070] },
    s8: { prof: [[0, .332], [.30, .336], [.50, .336], [.60, .318], [.80, .316]], wall: .064, deep: .17, lens: 1, sm: 0, col: [.74, .71, .63], ins: [.50, .45, .36] },
    lava: { prof: [[0, .395], [.20, .400], [.52, .396], [.80, .330], [1.06, .325]], wall: .070, deep: .20, lens: 1, sm: .6, col: [.235, .098, .060], ins: [.10, .036, .022] },
    glass: { prof: [[0, .440], [.40, .440], [.74, .438], [.92, .345], [1.04, .335]], wall: .045, deep: .36, lens: 1, sm: .7, glass: 1, col: [.8, .9, .92], ins: [.8, .9, .92] },
    big: { prof: [[0, .572], [.20, .586], [.44, .590], [.88, .352], [1.36, .342]], wall: .060, deep: .25, lens: 1, sm: 1, col: [.640, .185, .475], ins: [.285, .022, .120] },
    bowl: { prof: [[0, .560], [.26, .660], [.50, .655], [.86, .375], [1.04, .340]], wall: .045, deep: .42, lens: 1, sm: 1, glass: 1, col: [.8, .9, .92], ins: [.8, .9, .92] }
  };
  const VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uRes, uTip; uniform float uSc, uG, uSt, uWall, uDeep, uLens, uGlass, uLc, uMode, uTung, uNf, uSm; uniform vec3 uR, uU, uV, uCol, uIns; uniform vec2 uP[5]; uniform vec3 uCap; uniform vec3 uF[5];
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float ro(float s){ float r=uP[0].y; for(int i=0;i<4;i++){ float t=clamp((s-uP[i].x)/(uP[i+1].x-uP[i].x),0.,1.); r+=(uP[i+1].y-uP[i].y)*mix(t,t*t*(3.-2.*t),uSm); } return r; }
float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
float smin(float a,float b,float k){ return -smax(-a,-b,k); }
float cyl(float s,float r,float a,float b,float R,float rd){ vec2 d=vec2(r-R+rd,abs(s-(a+b)*.5)-(b-a)*.5+rd); return min(max(d.x,d.y),0.)+length(max(d,0.))-rd; }
float cup(vec3 q){ float r=length(q.yz), R=ro(q.x); float out_=smax(r-R,max(-q.x,q.x-uLc),.030), in_=smax(r-(R-uWall),q.x-(uGlass>.5?uLc-.16:uDeep+(uLens>.5?.07:0.)),.02); return smax(out_,-in_,.022)*.78; }
// id: 1 cup 2 rubber 3 insulator 4 screen 5 collet 6 tungsten 7 cap 8 brass
vec2 mn(vec2 a,vec2 b){ return a.x<b.x?a:b; }
vec2 map(vec3 q,bool wc){
  float r=length(q.yz), ph=atan(q.z,q.y), h0=uLc+.13; vec2 d=vec2(9.,0.);
  if(wc) d=vec2(cup(q),1.);
  // black head with the handle running into it
  float head=cyl(q.x,r,h0,h0+.80,.385,.09); vec3 c=q-vec3(h0+.42,0.,0.); vec3 hd=normalize(vec3(.10,1.,0.)); float t=dot(c,hd); vec3 e=c-hd*t; float hr=mix(.235,.315,smoothstep(.95,1.35,t)); float er=length(e);
  float kn=smoothstep(1.50,1.54,t)*.010*sin(atan(e.z,e.x)*22.+t*42.)*sin(atan(e.z,e.x)*22.-t*42.);
  float hand=max(er-hr-kn-.012*smoothstep(1.50,1.53,t),max(-t,t-4.))*.8; d=mn(d,vec2(smin(head,hand,.13),2.));
  d=mn(d,vec2(cyl(q.x,r,uLc-.035,h0+.05,mix(uP[4].y+.030,.375,smoothstep(uLc-.03,h0,q.x)),.018),3.));
  if(uLens>.5){ d=mn(d,vec2(cyl(q.x,r,uDeep,uDeep+.04,(uGlass>.5?min(.37,uP[0].y*.80):ro(uDeep)-uWall+.01),.004),4.)); d=mn(d,vec2(max(cyl(q.x,r,uDeep-.055,uDeep+.02,.088,.012),-(r-.054)),5.));
    if(uGlass>.5){ float bw=min(.385,uP[0].y*.84); d=mn(d,vec2(min(cyl(q.x,r,uDeep+.02,uDeep+.20,bw,.015),cyl(q.x,r,uDeep+.18,uLc,.285,.02)),8.)); } }
  else { d=mn(d,vec2(max(cyl(q.x,r,.30,1.,.118,.02),-(r-.054)),8.)); }
  if(uTung>.5){ float s=q.x+uSt; float tr=mix(.0035,.047,clamp(s/.20,0.,1.)); d=mn(d,vec2(max(r-tr,max(-s,s-uSt-.9))*.9,6.)); }
  // back cap: fluted grip, then the barrel
  float k0=h0+.78, fl=.5+.5*cos(ph*7.); float grip=cyl(q.x,r,k0,k0+uCap.y,uCap.z*(1.-.22*smoothstep(.30,.92,1.-fl)),.055)*.62; float cp=grip;
  if(uCap.x>uCap.y+.02) cp=min(cp,cyl(q.x,r,k0,k0+uCap.x,mix(.215,.185,clamp((q.x-k0)/uCap.x,0.,1.)),.10));
  return mn(d,vec2(cp,7.)); }
vec3 nrm(vec3 p,bool wc){ vec2 e=vec2(.0012,-.0012); return normalize(e.xyy*map(p+e.xyy,wc).x+e.yyx*map(p+e.yyx,wc).x+e.yxy*map(p+e.yxy,wc).x+e.xxx*map(p+e.xxx,wc).x); }
vec3 view(vec3 n){ return vec3(dot(n,uR),dot(n,uU),dot(n,uV)); }                    // into picture space: right, up, toward you
float box(vec3 d,vec3 c,vec2 sz,float b){ c=normalize(c); vec3 x=normalize(cross(vec3(0,1,0),c)), y=cross(c,x); float f=dot(d,c); vec2 q=abs(vec2(dot(d,x),dot(d,y))/max(f,.01))-sz; return step(0.,f)*(1.-smoothstep(-b,b,q.x))*(1.-smoothstep(-b,b,q.y)); }
vec3 room(vec3 d,float b){ float s=mix(.16,.62,smoothstep(-.5,.9,d.y)); return vec3(s)+vec3(1.,.99,.97)*(box(d,vec3(-.55,.95,.75),vec2(.55,.34),.04+b)*2.1+box(d,vec3(1.,.35,.15),vec2(.16,.8),.04+b)*1.1+box(d,vec3(-1.,-.1,.35),vec2(.22,.7),.06+b)*.55); }
float ao(vec3 p,vec3 n,bool wc){ float a=0.,w=1.; for(int i=1;i<6;i++){ float h=.035*float(i*i)*.5; a+=(h-map(p+n*h,wc).x/.78)*w; w*=.55; } return clamp(1.-1.9*a,0.,1.); }
float shade(vec3 p,vec3 l,bool wc){ float t=.04,r=1.; for(int i=0;i<26;i++){ float d=map(p+l*t,wc).x; r=min(r,10.*d/t); t+=clamp(d,.02,.2); if(d<.0006||t>3.) break; } return clamp(r,0.,1.); }
vec4 lit(vec3 p,vec3 rd,float id,bool wc){
  vec3 n=nrm(p,wc); float r=length(p.yz), ph=atan(p.z,p.y); vec3 alb=vec3(.5), spc=vec3(.04); float rough=.35, inside=0.;
  if(id<1.5){ inside=step(r,ro(p.x)-uWall*.45)*step(p.x,uDeep+.02); alb=mix(uCol,uIns,inside); alb*=.96+.08*ns(vec2(ph*30.,p.x*60.)); rough=.42; spc=vec3(.045); }
  else if(id<2.5){ alb=vec3(.0125,.0125,.0135); rough=.20; spc=vec3(.040); n=normalize(n+.030*(vec3(ns(p.xy*70.),ns(p.yz*70.),ns(p.zx*70.))-.5)); }
  else if(id<3.5){ alb=vec3(.86,.86,.84); rough=.5; }
  else if(id<4.5){ float g=24.; vec2 c=p.yz*g; vec2 f=abs(fract(c)-.5), ov=step(.5,fract(floor(c)*.5+.25)); float a=smoothstep(.36,.22,f.y)*(.65+.35*cos(c.x*3.1416+3.1416*floor(c.y))), b=smoothstep(.36,.22,f.x)*(.65+.35*cos(c.y*3.1416+3.1416*(floor(c.x)+1.))); float w=max(a,b); float fp=clamp(fwidth(c.x)*1.4,0.,1.); w=mix(w,.46,fp); float rim=smoothstep(.0,.018,ro(uDeep)-uWall-r); alb=mix(vec3(.022,.020,.019),vec3(.36,.35,.33),w*rim); spc=vec3(.26)*w; rough=.30; n=normalize(n+vec3(0.,(a-b)*.5,(b-a)*.5)*(1.-fp)); }
  else if(id<5.5){ alb=vec3(.33,.32,.31); spc=vec3(.60); rough=.12; }
  else if(id<6.5){ alb=vec3(.060,.056,.054); spc=vec3(.34,.32,.31); rough=.20; n=normalize(n+.10*(ns(vec2(ph*14.,p.x*3.))-.5)); }
  else if(id<7.5){ float u=clamp((p.x-uLc-.91)/max(uCap.x,.3),0.,1.)*(uNf-1.); int i=int(min(floor(u),uNf-2.)); vec3 c=uNf<1.5?uF[0]:mix(uF[max(i,0)],uF[max(i,0)+1],fract(min(u,uNf-1.001))); alb=c*.92; rough=uNf>1.5?.14:.16; spc=uNf>1.5?c*.75:vec3(.048); if(uNf>1.5) alb*=.35; }
  else { alb=vec3(.42,.25,.075); spc=vec3(.80,.55,.22); rough=.16; alb*=.45; }
  float occ=ao(p,n,wc); vec3 vn=view(n), vr=view(reflect(rd,n)); float fr=pow(1.-max(dot(n,-rd),0.),5.); vec3 col;
  if(uMode<.5){                                                         // studio light
    vec3 kl=normalize(vec3(-.50,.80,.62)), kL=normalize(uR*kl.x+uU*kl.y+uV*kl.z); float sh=shade(p+n*.004,kL,wc);
    float wrap=id<1.5?.28:0., kd=max((dot(vn,kl)+wrap)/(1.+wrap),0.)*mix(.35,1.,sh);
    vec3 amb=mix(vec3(.40,.40,.42),vec3(.80,.80,.80),vn.y*.5+.5)*occ; if(id<1.5) amb+=uCol*uCol*.20*(1.-occ)*(1.-uGlass);
    col=alb*(kd*1.55*vec3(1.,.985,.96)+amb*.74+max(dot(vn,normalize(vec3(.9,.1,.3))),0.)*.22*occ);
    col+=room(vr,rough)*(spc+(1.-spc)*fr*(1.-rough)*.55)*mix(.35,1.,occ)*(id==4.?.6:1.);
  } else {                                                              // lit only by the arc at the tip
    vec3 L=vec3(-uSt-.03,0.,0.)-p; float d2=dot(L,L); L*=inversesqrt(d2); float nl=max(dot(n,L),0.); vec3 ac=vec3(.86,.92,1.); float f=.62/(d2+.10);
    col=alb*ac*f*(nl*.95+.030)*mix(.5,1.,occ)+ac*spc*pow(max(dot(reflect(rd,n),L),0.),mix(90.,10.,rough))*f*2.2;
    if(id<1.5&&uGlass<.5) col+=uCol*vec3(1.,.62,.48)*exp(-max(p.x,0.)/.20)*.42*(.6+.4*n.x*-1.)+alb*vec3(1.,.6,.4)*.02;      // ceramic glows near the mouth
    col+=alb*vec3(.10,.12,.17)*.30*(vn.y*.5+.5);
  }
  return vec4(col,1.); }
float ld(vec3 p,vec3 d,vec3 a,vec3 u){ vec3 n=cross(u,d); float l=length(n); return l<.05?0.:abs(dot(p-a,n))/l; }
vec4 ray(vec2 f){
  vec2 c=(f-uTip)/uSc; vec3 rd=-uV, ro_=uR*c.x+uU*c.y+uV*7.; ro_=vec3((ro_.x-uSt*uG)/uG,ro_.yz/uG); if(ld(ro_,rd,vec3(0.),vec3(1.,0.,0.))>.70&&ld(ro_,rd,vec3(uLc+.55,0.,0.),normalize(vec3(.10,1.,0.)))>.38) return vec4(0.); float t=2./uG*.2, tm=14./uG; bool wc=uGlass<.5; vec2 h; float hit=0.;
  for(int i=0;i<120;i++){ h=map(ro_+rd*t,wc); if(h.x<.0009){ hit=1.; break; } t+=h.x; if(t>tm) break; }
  vec4 col=vec4(0.); if(hit>.5) col=lit(ro_+rd*t,rd,h.y,wc);
  if(uGlass>.5){ float g=2./uG*.2, gh=0.; for(int i=0;i<90;i++){ float d=cup(ro_+rd*g); if(d<.0009){ gh=1.; break; } g+=d; if(g>t&&hit>.5||g>tm) break; }
    if(gh>.5){ vec3 p=ro_+rd*g; vec2 e=vec2(.0012,-.0012); vec3 n=normalize(e.xyy*cup(p+e.xyy)+e.yyx*cup(p+e.yyx)+e.yxy*cup(p+e.yxy)+e.xxx*cup(p+e.xxx)); float nv=max(dot(n,-rd),0.), fr=pow(1.-nv,2.4), lip=smoothstep(.05,.0,p.x);
      vec3 vr=view(reflect(rd,n)); vec3 gc; float a; if(uMode<.5){ vec3 rm=room(vr,.02); float hl=smoothstep(.9,1.9,rm.x); a=clamp(.10+.62*fr+.35*hl+.25*lip,0.,.95); gc=mix(vec3(.50,.62,.65),rm*.62,clamp(.35+hl,0.,1.)); }
      else { vec3 L=normalize(vec3(-uSt-.03,0.,0.)-p); a=clamp(.04+.55*fr+.5*lip,0.,.9); gc=vec3(.72,.86,1.)*(.25*fr+1.1*lip+pow(max(dot(reflect(rd,n),L),0.),30.)*1.6)+.02; }
      col.rgb=col.rgb*(1.-a)+gc*a; col.a=col.a+(1.-col.a)*a; } }
  return col; }
void main(){ vec4 s=vec4(0.); for(int j=0;j<2;j++) for(int i=0;i<2;i++) s+=ray(gl_FragCoord.xy+vec2(float(i),float(j))*.5-.25); s*=.25;
  vec3 c=s.a>.001?s.rgb/s.a:vec3(0.); c=uMode<.5?c*1.02:c; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); o=vec4(c*s.a,s.a); }`;
  let gl, pr, U = {}, cv, bad = false;
  const lin = h => { const v = parseInt(h.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255].map(q => Math.pow(q / 255, 2.2)); };
  const nz = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function init() {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) { bad = true; return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(pr, i).name; U[k.replace('[0]', '')] = gl.getUniformLocation(pr, k); }
  }
  // S = tip to back of torch, H = which way the handle leaves, both as [right, up, toward you] in the picture
  function draw(o) {
    if (!gl && !bad) { try { init(); } catch (e) { bad = true; console.error(e); } } if (bad) return null;
    const q = SHAPE[o.cup], c = { long: [2.35, .36, .275], short: [.95, .36, .275], button: [.42, .42, .315] }[o.cap], f = o.fin.map(lin); let S = nz(o.S), H = o.H; H = nz(H.map((v, i) => v - dot(H, S) * S[i])); const B = cross(S, H);
    cv.width = o.w; cv.height = o.h; gl.viewport(0, 0, o.w, o.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const g = o.g || 1; gl.uniform2f(U.uRes, o.w, o.h); gl.uniform2f(U.uTip, o.tip[0], o.h - o.tip[1]); gl.uniform1f(U.uSc, o.sc); gl.uniform1f(U.uG, g); gl.uniform1f(U.uSt, o.st / g); gl.uniform1f(U.uWall, q.wall); gl.uniform1f(U.uSm, q.sm); gl.uniform1f(U.uDeep, q.deep); gl.uniform1f(U.uLens, q.lens); gl.uniform1f(U.uGlass, q.glass ? 1 : 0); gl.uniform1f(U.uLc, q.prof[4][0]); gl.uniform1f(U.uMode, o.arc ? 1 : 0); gl.uniform1f(U.uTung, o.tung ? 1 : 0); gl.uniform1f(U.uNf, f.length);
    for (const [k, i] of [['uR', 0], ['uU', 1], ['uV', 2]]) gl.uniform3f(U[k], S[i], H[i], B[i]);
    gl.uniform3fv(U.uCol, q.col); gl.uniform3fv(U.uIns, q.ins); gl.uniform2fv(U.uP, q.prof.flat()); gl.uniform3fv(U.uCap, c); const ff = []; for (let i = 0; i < 5; i++) ff.push(...f[Math.min(i, f.length - 1)]); gl.uniform3fv(U.uF, ff);
    gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
  }
  const keep = new Map();
  // product-style picture, as a data URL
  function shot(cup, cap, fin, w, h, crop) {
    const key = [cup, cap, fin, w, h, crop].join(); if (keep.has(key)) return keep.get(key);
    const q = SHAPE[cup], len = q.prof[4][0], st = cup === 'std' ? .36 : Math.min(.95, q.prof[0][1] * 1.45 + .12), S = [.815, -.205, -.542], H = [.04, -1, .10], tail = { long: 2.35, short: .92, button: .42 }[cap], all = (st + len + .91 + (crop ? .45 : tail)) * .89 + .14, sc = Math.min(w / all * .97, h / (crop ? 2.15 : 2.5));
    const c = draw({ cup, cap, fin, w, h, sc, st, S, H, tung: 1, tip: [w / 2 - all * sc / 2 + .05 * sc, h * .5 - .40 * sc - (crop ? .02 : .06) * h] }); const u = c ? c.toDataURL() : ''; keep.set(key, u); return u;
  }
  window.Torch3D = { draw, shot, SHAPE, get ok() { if (!gl && !bad) { try { init(); } catch (e) { bad = true; console.error(e); } } return !bad; } };
})();
