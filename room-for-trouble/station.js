// Room for Trouble: the station. Its walls, its light, and everything that hangs on them.
//
// One rule the eye can learn: tile and concrete take paint. Steel, grease and glass don't.
// Nobody decides that by hand. Every bit of wall asks the rules (S.takes), so what you see is what you can do.
//
// Writing on a wall is flat, so a door just gets painted over it. Signs and lamps are only for looks and get out of the way:
// put a door where one hangs and it shrinks into the wall until the door is gone (pin). Pipes and edges get cut where a door stands.
// stops.js says what goes where. In here is how it's made, and how the light falls on it.
import * as THREE from 'three';
import * as S from './sim.js';
import { Kit } from './gear.js';
import { surface, band, damp, signs, space, ticker, doorArt, spotOf, RATIO, SIZE, isOwn, ownSigns } from './paint.js';
import { relief, BUMPY, GLINT } from './relief.js';
import { AIR } from './air.js';
import { fixtures } from './fixtures.js';
import { mirrorFor } from './dress.js';
import { Culler, inPieces } from './cull.js';

export const GREEN = 0x2f5a4a, DEEP = 0x1f3f34, IRON = 0x3a3e40, BLACK = 0x16181a, ZINC = 0x8f948c, CREAM = 0xd9d3bd, YELLOW = 0xd8a524, RUST = 0x7a4628;
const V = a => new THREE.Vector3(...a), UP = [0, 1, 0], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TUBE = [1.55, 1.72, 1.4], AMBER = [1.9, 1.3, .6]; // the two kinds of light down here: cold and green, or a bulb
// The line changes color every five stops, like lines do. trim: the painted steel. tile: a breath of color in the white. mosaic: the letters' background
export const LINES = [{ trim: GREEN, deep: DEEP, rivet: 0x3c6a58, tile: 0xffffff, mosaic: [38, 74, 60] }, { trim: 0x2b4f7c, deep: 0x1c3452, rivet: 0x3d659a, tile: 0xeef6ff, mosaic: [36, 62, 104] }, { trim: 0x8a3326, deep: 0x5a2018, rivet: 0xa84a38, tile: 0xfff2e2, mosaic: [116, 40, 30] }, { trim: 0x96701f, deep: 0x5f4714, rivet: 0xb48c34, tile: 0xfffae6, mosaic: [120, 86, 28] }, { trim: 0x5a3f7c, deep: 0x3a2852, rivet: 0x75589a, tile: 0xf6f0ff, mosaic: [78, 50, 108] }];
export let INK = LINES[0]; const uTrim = { value: new THREE.Color(1, 1, 1) }, uTile = { value: new THREE.Color(1, 1, 1) };
function inkFor(i) { INK = LINES[i] || LINES[0]; const a = new THREE.Color(INK.trim), b = new THREE.Color(GREEN); uTrim.value.setRGB(a.r / b.r, a.g / b.g, a.b / b.b); uTile.value.setHex(INK.tile); }

// ---------- where the doors are, for everything that has to make room ----------
const NOWHERE = new THREE.Matrix4().makeTranslation(0, 0, 1e4), time = { value: 0 };
const hang = { uDoor: { value: [NOWHERE.clone(), NOWHERE.clone()] }, uReach: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uCut: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uGrow: { value: [0, 0] } }, zap = { uZap: { value: new THREE.Vector3(.8, .9, .72) } }; // zap: the light of the broken lamp, right now
// p: a portal or null. reach: how far the paint and the open leaf go left, right, down and up of the middle. cut: the hole itself, half its width, down and up. k: 0 to 1, how much of it is there
const M = new THREE.Matrix4();
export function makeRoom(i, p, reach, cut, k) { if (!p) { hang.uDoor.value[i].copy(NOWHERE); return; } M.set(p.r[0], p.u[0], p.n[0], p.c[0], p.r[1], p.u[1], p.n[1], p.c[1], p.r[2], p.u[2], p.n[2], p.c[2], 0, 0, 0, 1); hang.uDoor.value[i].copy(M).invert(); hang.uReach.value[i].set(...reach); hang.uCut.value[i].set(...cut, 0); hang.uGrow.value[i] = k; }
const PIN = 'attribute vec4 pin;uniform mat4 uDoor[2];uniform vec4 uReach[2];uniform float uGrow[2];float stay(){float k=1.;if(pin.w>0.)for(int i=0;i<2;i++){vec3 q=(uDoor[i]*vec4(pin.xyz,1.)).xyz;vec4 r=uReach[i];if(abs(q.z)<.7&&q.x>-r.x-pin.w&&q.x<r.y+pin.w&&q.y>-r.z-pin.w&&q.y<r.w+pin.w)k=min(k,1.-uGrow[i]);}return k;}';

// ---------- materials ----------
// the wet floor shows the room upside down, from one picture of it taken in the middle (mirror). Two boxes: the room, and the hole in its floor
const wet = { uCube: { value: null }, uAt: { value: new THREE.Vector3() }, uLo: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uHi: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uLow: { value: -99 }, uShine: { value: 0 }, uPool: { value: Array.from({ length: 6 }, () => new THREE.Vector4(99, 99, 1, 1)) } };
// what shines shows the room, too: the walls a bit, the steel a lot. uGloss: how much. uHot: how much brighter than white a lamp is (on the picture, and for everything that mirrors it)
export const SHINE = { uGloss: { value: 0 }, uHot: { value: 1.6 }, uBump: { value: 1 } }; const HOT = [1.6, 7];
// where on the picture of the room a look from p along Q ends up. The room is a box, near enough
const INROOM = 'vec3 inRoom(vec3 p,vec3 Q){bool low=p.y<uLow;vec3 lo=low?uLo[1]:uLo[0],hi=low?uHi[1]:uHi[0];if(any(lessThan(p,lo-.4))||any(greaterThan(p,hi+.4)))return Q;Q+=vec3(equal(Q,vec3(0.)))*1e-4;vec3 c=max((hi-p)/Q,(lo-p)/Q);return p+Q*max(.05,min(min(c.x,c.y),c.z))-uAt;}';
const swap = (sh, kind, list) => { for (const [a, b] of list) { if (!sh[kind].includes(a)) console.warn('three.js words this differently now:', a); sh[kind] = sh[kind].replace(a, b); } };
// what a wall is made of. The same picture repeats every meter or two, so big slow clouds of dirt go over it that don't
function wall(st, kind, aniso, own = null) {
  aniso = Math.min(4, aniso); const m = st(new THREE.MeshLambertMaterial({ map: surface(kind, aniso), vertexColors: true })), uni = own || { uSize: { value: SIZE[kind] }, uGrime: { value: 1 } }, line = kind === 'tile', water = kind === 'slab' && !own; if (kind === 'hot') { m.emissive = new THREE.Color(1, 1, 1); m.emissiveMap = m.map; m.emissiveIntensity = .95; } m.customProgramCacheKey = () => 'station ' + (water ? 'floor' : line ? 'tile' : kind === 'hot' ? 'hot' : 'wall');
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni, zap, wet, SHINE, { uDamp: { value: damp() }, uRelief: { value: relief(kind, aniso) } }, { uTrim }, line && { uBand: { value: band(aniso) }, uTile }, water && { uTime: time });
    swap(sh, 'vertexShader', [['#include <common>', `#include <common>\nattribute float flick;attribute vec4 lean;uniform vec3 uZap;varying vec3 vW,vLean;${line ? 'attribute vec2 row;varying vec2 vRow;' : ''}`], ['#include <color_vertex>', '#include <color_vertex>\nvColor.rgb+=flick*uZap;'], ['#include <begin_vertex>', `#include <begin_vertex>\n${line ? 'vRow=row;' : ''}vW=(modelMatrix*vec4(transformed,1.)).xyz;vLean=lean.xyz;`]]);
    swap(sh, 'fragmentShader', [['#include <common>', `#include <common>\nuniform float uSize,uGrime;uniform vec3 uTrim;uniform sampler2D uDamp,uRelief;varying vec3 vW,vLean;uniform samplerCube uCube;uniform vec3 uAt,uLo[2],uHi[2];uniform float uLow,uGloss,uBump;${BUMPY}${INROOM}${line ? 'uniform sampler2D uBand;uniform vec3 uTile;varying vec2 vRow;' : ''}${water ? 'uniform float uShine,uTime;uniform vec4 uPool[6];' : GLINT}`],
      ['#include <map_fragment>', `#include <map_fragment>\n${line ? 'diffuseColor.rgb*=uTile;vec2 bu=vRow/vec2(2.56,.32),bx=dFdx(bu),by=dFdy(bu);bool bd=vRow.y>-.01&&(vRow.y<.24||(vRow.y>3.2&&vRow.y<3.36));if(bd)diffuseColor.rgb=textureGrad(uBand,bu,bx,by).rgb;if(bd)' : ''}${water ? '' : 'diffuseColor.rgb*=mix(vec3(1.),uTrim,smoothstep(.1,.3,(diffuseColor.g-diffuseColor.r)/(diffuseColor.g+diffuseColor.r+.004)));'}
      vec2 mp=vMapUv*uSize;float g1=texture2D(uDamp,mp*.071).r,g2=texture2D(uDamp,mp*.23+.37).r;diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.12),vec3(.36,.33,.27),smoothstep(.3,.86,g1*.62+g2*.44)),uGrime);`],
      // the paint said what color. Now: which way does this spot lean, and does it lean towards the lamp?
      ['#include <normal_fragment_maps>', `float blurry=clamp(log2(1.+max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*512.)*.3-.18,0.,1.);vec4 rl=texture2D(uRelief,vMapUv,.5);${line ? 'if(bd)rl=vec4(.5,.5,.34,1.);' : ''}vec3 flatN=normal,toLamp=vec3(0.);normal=bumpy(flatN,-vViewPosition,vMapUv,(rl.xy*2.-1.)*uBump*(1.-blurry*.6));float aim=length(vLean);
      if(aim>.02){toLamp=normalize((viewMatrix*vec4(vLean,0.)).xyz);diffuseColor.rgb*=mix(1.,min((max(dot(normal,toLamp),0.)+.07)/(max(dot(flatN,toLamp),.1)+.07),2.3),min(aim*1.15,1.));}diffuseColor.rgb*=.5+.5*rl.a;`],
      ...(water ? [['#include <opaque_fragment>', `if(uShine>0.){ vec2 w=vec2(g1,0.);w=texture2D(uDamp,vW.xz*.15).rg;float pud=smoothstep(.62,.7,w.r+(w.g-.5)*.06);for(int i=0;i<6;i++){vec2 q=(vW.xz-uPool[i].xy)/uPool[i].zw;pud=max(pud,1.-smoothstep(.84,1.,length(q)+(w.r-.5)*.9+(w.g-.5)*.3));}float sh=max(pud,.12+w.g*.08);vec2 z=uTime*.004*vec2(1.,.6),e=vec2(texture2D(uDamp,vW.xz*.9+.013+z).g-texture2D(uDamp,vW.xz*.9-.013+z).g,texture2D(uDamp,vW.zx*.9+.013-z).g-texture2D(uDamp,vW.zx*.9-.013-z).g);
      vec3 I=normalize(vW-cameraPosition),N=normalize(vec3(e.x*mix(.1,.022,pud),1.,e.y*mix(.1,.022,pud))),Q=reflect(I,N);bool low=vW.y<uLow;vec3 A=((low?uHi[1]:uHi[0])-vW)/Q,B=((low?uLo[1]:uLo[0])-vW)/Q,C=max(A,B);vec2 io=step((low?uLo[1]:uLo[0]).xz-.3,vW.xz)*step(vW.xz,(low?uHi[1]:uHi[0]).xz+.3);vec3 D=io.x*io.y>.5?vW+Q*min(min(C.x,C.y),C.z)-uAt:Q;vec3 rf=textureLod(uCube,D,mix(4.6,.4,pud)).rgb;
      float fr=.05+.95*pow(1.-max(dot(-I,N),0.),4.);outgoingLight*=mix(vec3(1.),vec3(1.-.45*uShine),smoothstep(0.,.5,pud));outgoingLight+=rf*uShine*sh*clamp(fr*1.7+.16*pud,0.,1.)*1.9;}
      #include <opaque_fragment>`]] : kind === 'hot' ? [] : [['#include <opaque_fragment>', `if(uGloss>0.){vec3 V=normalize(vViewPosition);float nv=max(dot(normal,V),0.),r=min(1.,rl.b+blurry*.75),F=.04+max(0.,1.-r-.04)*pow(1.-min(nv,1.),5.);vec3 Q=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      outgoingLight+=uGloss*rl.a*(textureLod(uCube,inRoom(vW,Q),r*6.2).rgb*F*1.5+vColor.rgb*(aim*glint(normal,V,toLamp,r)*1.6));}
      #include <opaque_fragment>`]])]);
  }; return m;
}
let made = null;
export function stuff(st, R) {
  if (made) return made; const aniso = Math.min(8, R.capabilities.getMaxAnisotropy()), walls = {};
  // steel, enamel, wood and glowing glass in one. Every corner brings its own finish
  // Two kinds: one that leaves a hole where a door is, and one that never has to. A phone's chip skips whatever is hidden behind something else, but not if it might have holes
  const env = studio(R), steel = cut => { const lux = st(new THREE.MeshStandardMaterial({ vertexColors: true, envMap: env, envMapIntensity: .8 })); lux.customProgramCacheKey = () => 'station trim' + (cut ? '' : ' whole');
  lux.onBeforeCompile = sh => { Object.assign(sh.uniforms, hang, zap, { uHot: SHINE.uHot, uDamp: { value: damp() } }); swap(sh, 'vertexShader', [['#include <common>', '#include <common>\n' + PIN + 'attribute vec2 mr;attribute float flick;uniform vec3 uZap;varying vec2 vMR;varying vec4 vAt;'], ['#include <color_vertex>', '#include <color_vertex>\nvColor.rgb+=flick*uZap;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvMR=mr;transformed=mix(pin.xyz,transformed,stay());vAt=vec4((modelMatrix*vec4(transformed,1.)).xyz,pin.w==0.?1.:0.);']]);
    swap(sh, 'fragmentShader', [['#include <common>', '#include <common>\nvarying vec2 vMR;varying vec4 vAt;uniform mat4 uDoor[2];uniform vec4 uCut[2];uniform float uHot;uniform sampler2D uDamp;'], ...(cut ? [['#include <map_fragment>', 'if(vAt.w>.5)for(int i=0;i<2;i++){vec3 q=(uDoor[i]*vec4(vAt.xyz,1.)).xyz;vec4 c=uCut[i];if(abs(q.x)<c.x&&q.y>-c.y&&q.y<c.z&&q.z>-.05&&q.z<.5)discard;}']] : []), ['#include <roughnessmap_fragment>', 'vec2 worn=texture2D(uDamp,vec2(vAt.x+vAt.z*.83,vAt.y+(vAt.x-vAt.z)*.31)*.41).rg;float roughnessFactor=clamp(vMR.y+(worn.r*.6+worn.g*.4-.5)*.7,.07,1.);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=max(0.,vMR.x);'], ['#include <emissivemap_fragment>', 'if(vMR.x<0.){totalEmissiveRadiance=diffuseColor.rgb*uHot;diffuseColor.rgb=vec3(0.);}']]); }; return lux; }, lux = steel(true), whole = steel(false);
  // everything written, painted or printed
  const cards = st(new THREE.MeshLambertMaterial({ map: signs(aniso), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); cards.customProgramCacheKey = () => 'station signs';
  cards.onBeforeCompile = sh => { Object.assign(sh.uniforms, hang, zap); swap(sh, 'vertexShader', [['#include <common>', '#include <common>\n' + PIN + 'attribute float flick;uniform vec3 uZap;'], ['#include <color_vertex>', '#include <color_vertex>\nvColor.rgb+=flick*uZap;'], ['#include <begin_vertex>', '#include <begin_vertex>\ntransformed=mix(pin.xyz,transformed,stay());']]); };
  const mine = st(cards.clone()); mine.customProgramCacheKey = cards.customProgramCacheKey; mine.onBeforeCompile = cards.onBeforeCompile;
  // the soft light around a lamp, and the dust in it. It always faces you, and it's drawn closer than the lamp is, so the wall behind doesn't cut it in half.
  // (a glow as big as a house is gone once you're inside of it. You wouldn't see it, but your phone would still be painting it over the whole screen)
  const halo = st(new THREE.ShaderMaterial({ uniforms: { ...hang, ...zap, uTime: time, uFall: { value: 2.4 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: PIN + 'attribute vec3 shape;attribute vec3 tint;attribute float flick;uniform vec3 uZap;uniform float uTime;varying vec2 v;varying vec3 c;void main(){v=shape.xy;c=tint*mix(1.,min(1.,uZap.y*.6),flick);vec3 at=position;bool dust=pin.w<-1.5;if(dust)at+=.22*sin(vec3(.11,.07,.09)*uTime*6.+at.yzx*7.);vec4 p=viewMatrix*vec4(at,1.);float l=length(p.xyz),k=dust?1.:max(.35,1.-shape.z*.95/max(l,.1));if(dust)c*=smoothstep(.5,2.2,l);if(shape.z>6.){float o=smoothstep(.9,1.6,l/shape.z);c*=o;if(o<=0.)k=0.;}p.xyz*=k;p.xy+=shape.xy*shape.z*k*stay();gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec2 v;varying vec3 c;uniform float uFall;void main(){float d=min(1.,length(v)),a=pow(1.-d,uFall)+.35*pow(max(0.,1.-d*2.6),2.);vec3 g=c*a;gl_FragColor=vec4(g*(1.3+g*2.2),1.);\n#include <colorspace_fragment>\n}' }));
  // light you can see in the air, under a tube or a hole. A real piece of air, wide at the bottom: every spot on the screen looks through it in eight steps and adds up
  // what's lit. Rays and dust drift through it, and whatever stands in it cuts it off in the middle
  const air = st(new THREE.ShaderMaterial({ uniforms: { ...zap, uTime: time, uDamp: { value: damp() }, uGate: AIR.uAirGate }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 from,wide;attribute vec3 tint;attribute float flick;uniform vec3 uZap;varying vec3 vAt,c;flat varying vec4 vFrom,vWide;void main(){vAt=position;vFrom=from;vWide=wide;c=tint*mix(1.,min(1.,uZap.y*.6),flick);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vAt,c;flat varying vec4 vFrom,vWide;uniform sampler2D uDamp;uniform float uTime;uniform vec4 uGate;uniform mat4 projectionMatrix;
      void main(){vec3 o=cameraPosition,r=vAt-o;float l=length(r);r/=l;float t0=0.,g=dot(uGate.xyz,o)+uGate.w;if(g<0.)t0=-g/max(.001,dot(uGate.xyz,r));vec2 big=max(vWide.xy,vWide.zw);vec3 lo=vec3(vFrom.x-big.x,min(vFrom.y,vFrom.y-vFrom.w),vFrom.z-big.y),hi=vec3(vFrom.x+big.x,max(vFrom.y,vFrom.y-vFrom.w),vFrom.z+big.y),i=1./(r+vec3(equal(r,vec3(0.)))*1e-5),a=(lo-o)*i,b=(hi-o)*i,n=min(a,b),f=max(a,b);
        t0=max(t0,max(n.x,max(n.y,n.z)));float t1=min(f.x,min(f.y,f.z)),d=(t1-t0)/8.;if(d<=0.)discard;float sum=0.,mid=0.;
        for(int k=0;k<8;k++){float t=t0+(float(k)+.5)*d;vec3 p=o+r*t;float h=(vFrom.y-p.y)/vFrom.w;vec2 z=mix(vWide.xy,vWide.zw,h),e=(p.xz-vFrom.xz)/z;vec2 q=max(vec2(0.),1.-e*e);float w=q.x*q.y;w*=w*pow(max(0.,1.-h),1.15)*smoothstep(0.,.03,h)/(z.x+z.y);w*=.45+1.1*texture2D(uDamp,e*.16+vFrom.xz*.37+uTime*.004).g;sum+=w;mid+=w*t;}
        if(sum<=0.)discard;vec3 m=o+r*(mid/sum);float fog=.7+.6*texture2D(uDamp,vec2(m.x+m.z,m.y*.8)*.11+uTime*vec2(.006,.011)).r;vec4 s=projectionMatrix*viewMatrix*vec4(m,1.);gl_FragDepth=clamp((s.z/s.w*.5+.5)*gl_DepthRange.diff+gl_DepthRange.near,0.,1.);gl_FragColor=vec4(c*sum*d*fog*8.5,1.);\n#include <colorspace_fragment>\n}` }));
  // a sign made of little lamps, with the words walking through it
  const dots = st(new THREE.ShaderMaterial({ uniforms: { ...hang, uText: { value: null }, uLong: { value: 100 }, uTime: time, uGrid: { value: new THREE.Vector2(118, 16) } }, vertexShader: PIN + 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(pin.xyz,position,stay()),1.);}',
    fragmentShader: 'varying vec2 v;uniform sampler2D uText;uniform float uLong,uTime;uniform vec2 uGrid;void main(){vec2 g=v*uGrid,c=floor(g),f=fract(g)-.5;float on=smoothstep(.35,.6,texture2D(uText,vec2((c.x+.5+floor(uTime*13.))/uLong,(c.y+.5)/uGrid.y)).r),px=clamp(fwidth(g.x)*1.1-.35,0.,1.),d=mix(smoothstep(.48,.3,length(f)),.55,px);gl_FragColor=vec4(mix(vec3(.05,.03,.008),vec3(1.25,.62,.1),on)*d,1.);\n#include <colorspace_fragment>\n}' }));
  const view = st(new THREE.MeshBasicMaterial({ map: space(aniso) }));
  return made = { studio: env, wall: kind => walls[kind] ||= wall(st, kind, aniso), front: () => { const uni = { uSize: { value: 1 }, uGrime: { value: 1 } }, m = wall(st, 'tile', aniso, uni); m.userData.uni = uni; return m; }, lux, whole, cards, mine, halo, air, dots, view, make: st, aniso, damp, art: doorArt(aniso), surface: kind => surface(kind, aniso) };
}
// something for the steel to reflect: tubes overhead, a dark tunnel, one warm bulb
function studio(R) {
  const sc = new THREE.Scene(), slab = (x, y, z, w, h, d, v, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(v) })); m.position.set(x, y, z); sc.add(m); };
  sc.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4b5550).multiplyScalar(.55), side: THREE.BackSide }))); slab(0, -9.6, 0, 19, .5, 19, .35, 0x3a3a34); for (const [x, z] of [[-5, -4], [4, 3], [-2, 6]]) slab(x, 8.4, z, .9, .5, 6, 11, 0xe6ffd8); slab(9.4, 2, -4, .4, 2.6, 2.6, 7, 0xffb45a); slab(-9.4, 1, 3, .4, 7, 6, 1.5, 0xd5e2d8);
  const g = new THREE.PMREMGenerator(R), env = g.fromScene(sc, .03).texture; g.dispose(); sc.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return env;
}

// ---------- light ----------
// Worked out once, for every corner of everything. A lamp: p where, c color, r how far it carries, at: points on it (a tube is long, so its shadows are soft),
// zap: 1 for the broken one, whose light is kept apart so it can flicker. walls: what throws shadows. air: how bright it is where no lamp reaches
const H3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const cloud = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = x - X, b = y - Y, c = z - Z, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c); let s = 0; for (let i = 0; i < 8; i++) s += H3(X + (i & 1), Y + (i >> 1 & 1), Z + (i >> 2)) * (i & 1 ? u : 1 - u) * (i & 2 ? v : 1 - v) * (i & 4 ? w : 1 - w); return s; };
function sees(a, b, walls) { // is there nothing solid between two points?
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  for (const { min, max } of walls) { let t0 = 0, t1 = .985; for (let i = 0; i < 3; i++) { const d = i ? i > 1 ? dz : dy : dx, o = a[i]; if (Math.abs(d) < 1e-7) { if (o <= min[i] || o >= max[i]) { t0 = 2; break; } continue; } let p = (min[i] - o) / d, q = (max[i] - o) / d; if (p > q) { const x = p; p = q; q = x; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) break; } if (t0 < t1) return false; } return true;
}
export function lampLight(lamps, { walls = [], air = [.2, .225, .225] } = {}) {
  for (const L of lamps) { L.end = (L.r * 7) ** 2; L.at ||= [L.p]; L.ways = new Map(); L.near = walls.filter(b => { let d = 0; for (let i = 0; i < 3; i++) { const o = Math.max(b.min[i] - L.p[i], 0, L.p[i] - b.max[i]); d += o * o; } return d < L.end; }); } const memo = new Map();
  // what can stand between a lamp and a spot: asked once for every two meters of room
  const G = 2, between = (L, v) => { const a = Math.floor(v[0] / G), b = Math.floor(v[1] / G), c = Math.floor(v[2] / G), k = (a + 512) * 1048576 + (b + 512) * 1024 + c + 512; let l = L.ways.get(k); if (l) return l; const lo = [a * G - .05, b * G - .05, c * G - .05], hi = lo.map(x => x + G + .1); for (const p of L.at) for (let i = 0; i < 3; i++) { if (p[i] < lo[i]) lo[i] = p[i]; if (p[i] > hi[i]) hi[i] = p[i]; } L.ways.set(k, l = L.near.filter(w => w.min[0] < hi[0] && w.max[0] > lo[0] && w.min[1] < hi[1] && w.max[1] > lo[1] && w.min[2] < hi[2] && w.max[2] > lo[2])); return l; };
  const shadow = (L, i, v, n, fine) => { const q = fine ? 16 : 2, key = ((Math.round(v[0] * q) & 1023) | (Math.round(v[1] * q) & 1023) << 10 | (Math.round(v[2] * q) & 1023) << 20) * 4096 + i * 6 + (n[0] > .5 ? 1 : n[0] < -.5 ? 2 : n[1] > .5 ? 3 : n[1] < -.5 ? 4 : n[2] > .5 ? 5 : 0); let s = memo.get(key); if (s === undefined) { const o = [v[0] + n[0] * .04, v[1] + n[1] * .04, v[2] + n[2] * .04]; s = 0; const w = between(L, o); for (const p of L.at) if (sees(o, p, w)) s++; memo.set(key, s /= L.at.length); } return s; };
  // with a lot of lamps, each question only goes through the ones that reach this neighborhood
  lamps.forEach((L, i) => { L.i = i; }); const hoods = new Map(), B = 8, around = v => { if (lamps.length < 40) return lamps; const a = Math.floor(v[0] / B), b = Math.floor(v[1] / B), c = Math.floor(v[2] / B), k = (a + 512) * 1048576 + (b + 512) * 1024 + c + 512; let l = hoods.get(k); if (!l) { const lo = [a * B, b * B, c * B]; hoods.set(k, l = lamps.filter(L => { let d = 0; for (let i = 0; i < 3; i++) { const o = Math.max(lo[i] - L.p[i], 0, L.p[i] - lo[i] - B); d += o * o; } return d < L.end; })); } return l; };
  // out: red, green, blue, and how much of the broken lamp gets here. fine: worth a shadow of its own, or good enough every half meter. from: where to look from, if not from v
  return (v, n, out, fine = false, from = v) => {
    const up = n[1] < -.5 ? 1.25 : n[1] > .5 ? 1.1 : 1; let r = air[0] * up, g = air[1] * up, b = air[2] * up, z = 0, X = 0, Y = 0, Z = 0, sum = .3;
    for (const L of around(v)) { const x = L.p[0] - v[0], y = L.p[1] - v[1], q = L.p[2] - v[2], d = x * x + y * y + q * q; if (d > L.end) continue; const l = Math.sqrt(d) + .001; let a = (1 - (d / L.end) ** 2) * (Math.max(0, (n[0] * x + n[1] * y + n[2] * q) / l) * .85 + .15) / (.3 + d / (L.r * L.r)); if (a < .012) continue; if (walls.length) a *= .06 + .94 * shadow(L, L.i, from, n, fine); sum += a; X += x / l * a; Y += y / l * a; Z += q / l * a; if (L.zap) z += a; else { r += L.c[0] * a; g += L.c[1] * a; b += L.c[2] * a; } }
    const k = .72 + .46 * cloud(v[0] * .9 + 9, v[1] * .9 + 9, v[2] * .9 + 9); out[0] = r * k / (1 + r * .16); out[1] = g * k / (1 + g * .16); out[2] = b * k / (1 + b * .16); out[3] = z * k; out[4] = X / sum; out[5] = Y / sum; out[6] = Z / sum; return out; }; // (4 to 6: where most of it comes from, and shorter if it comes from everywhere)
}

// ---------- the pieces ----------
export const frame = (p, n) => { const u = Math.abs(n[1]) > .5 ? [0, 0, -1] : UP, r = S.cross(u, n); return new THREE.Matrix4().set(r[0], u[0], n[0], p[0], r[1], u[1], n[1], p[1], r[2], u[2], n[2], p[2], 0, 0, 0, 1); }; // built facing you, then put on the wall at p
const move = (m, a) => V(a).applyMatrix4(m).toArray(), CUT = [0, 0, 0, 0], STAY = [0, 0, 0, -1]; // pin: cut where a door stands, or never in anybody's way
export class Shop { // collects everything that gets built for a room
  constructor() { this.used = new Set(); this.k = new Kit(); this.k.pin = CUT; this.lamps = []; this.halos = []; this.quads = []; this.beams = []; this.boards = []; this.movers = []; this.flat = []; }
  with(base, pin, f) { const k = this.k, b = k.base, p = k.pin; k.base = base; k.pin = pin; f(k, base); k.base = b; k.pin = p; }
  hang(p, n, r, f) { this.with(frame(p, n), [...p, r], f); }
  halo(at, size, c, a, pin, flick = 0) { this.halos.push({ at, size, c: c.map(v => v * a), pin, flick }); }
  // a picture off the big sheet, in little squares so the light can fall off across it
  card(key, m, w, h, pin, { x = 0, y = 0, z = .006, spin = 0, bright = 0, lift = 1 } = {}) { this.used.add(key); this.quads.push({ key, m, w, h, pin, x, y, z, spin, bright, lift }); }
  // paint, straight on the wall. w: how wide
  tag(key, p, n, w, o = {}) { const h = w / RATIO(key); this.flat.push({ key, p, n, w, h, spin: o.spin || 0 }); this.card(key, frame(p, n), w, h, STAY, o); }
  // a sign that's screwed on
  enamel(key, p, n, w, o = {}) { const h = w / RATIO(key); this.hang(p, n, Math.max(w, h) * .5, (k, m) => { k.box(0, 0, .014, w + .012, h + .012, .028, IRON, 'dark', { b: .008 }); this.card(key, m, w, h, k.pin, { z: .031, ...o }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.ball(a * (w / 2 - .05), b * (h / 2 - .045), .031, .014, ZINC, 'metal', { detail: 0, sz: .5 }); }); }
  // behind glass, in a steel frame
  frame(key, p, n, w, o = {}) { const h = w / RATIO(key), e = .055; this.hang(p, n, Math.max(w, h) * .5, (k, m) => { this.card(key, m, w, h, k.pin, { z: .02, ...o }); for (const s of [-1, 1]) { k.box(s * (w / 2 + e * .4), 0, .022, e, h + e * 1.8, .05, 0x6b7070, 'dark', { b: .01 }); k.box(0, s * (h / 2 + e * .4), .022, w + e * 1.8, e, .05, 0x6b7070, 'dark', { b: .01 }); } }); }
  // a sign on two rods. at: its middle. top: the ceiling. back: what's on the other side
  sign(key, at, n, w, top, { back = key, bright = .12, deep = .05 } = {}) { const h = w / RATIO(key), pin = [at[0], top, at[2], w * .3]; this.with(frame(at, n), pin, (k, m) => { k.box(0, 0, 0, w + .03, h + .03, deep, IRON, 'dark', { b: .012 }); for (const s of [-1, 1]) { k.rod([s * w * .4, h / 2, 0], [s * w * .4, top - at[1], 0], .013, .013, IRON, 'dark', { sides: 6 }); k.box(s * w * .4, top - at[1] - .015, 0, .12, .03, .12, IRON, 'dark', { b: .008 }); } this.card(key, m, w, h, pin, { z: deep / 2 + .004, bright }); this.card(back, frame(at, n.map(v => -v)), w, h, pin, { z: deep / 2 + .004, bright }); }); }
  // a fluorescent lamp under the ceiling. at: its middle. along: 0 it runs left to right, 2 front to back. on: 1 both tubes, .5 one of them, 0 dead, 'zap' it can't make up its mind
  tube(at, along, l, top, { on = 1, k: power = 1, tilt = 0, turn = 0 } = {}) {
    const zz = on === 'zap', c = TUBE.map(v => v * power * (on === .5 ? .72 : 1)), pin = [at[0], top, at[2], .35], base = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, (along ? Math.PI / 2 : 0) + turn, tilt)).setPosition(...at), P = (x, y, z) => move(base, [x, y, z]);
    this.with(base, pin, k => { k.box(0, .055, 0, l + .14, .07, .2, ZINC, 'shell', { b: .014 }); k.box(0, .014, 0, l + .02, .02, .11, 0xd8dcd0, 'shell', { b: .004 }); for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(s * l / 2, -.028, e * .046, .035, .07, .035, IRON, 'dark', { b: .006 }); if (!tilt) for (const s of [-1, 1]) k.rod([s * l * .36, .08, 0], [s * l * .36, top - at[1], 0], .009, .009, IRON, 'dark', { sides: 5 });
      for (const e of [-1, 1]) { const lit = on === 1 || on === .5 && e > 0; k.flick = zz ? 1.1 : 0; k.rod([-l / 2 + .02, -.03, e * .046], [l / 2 - .02, -.03, e * .046], .02, .02, lit ? 0xf4ffe6 : 0x4a5048, 'glow', { sides: 8 }); k.flick = 0; } });
    if (tilt) this.with(null, pin, k => { for (const s of [-1, 1]) { const e = P(s * l * .42, .09, 0); k.pipe([e, [e[0], e[1] + (top - e[1]) * .5, e[2] + .03 * s], [e[0] - .04 * s, top, e[2]]], .009, BLACK, 'dark', 8); } const e = P(l / 2, .02, 0); k.pipe([e, [e[0] + .12, e[1] - .3, e[2] + .04], [e[0] + .03, e[1] - .62, e[2]], [e[0] + .12, e[1] - .82, e[2] + .05]], .008, 0xb84a2a, 'cloth', 12); k.pipe([e, [e[0] + .05, e[1] - .2, e[2] - .05], [e[0] - .04, e[1] - .4, e[2] - .02]], .008, 0x2f5a9a, 'cloth', 8); });
    if (on) { for (let i = -2; i <= 2; i++) this.halo(P(i * l / 4.4, -.05, 0), .34, c, .1 * (on === .5 ? .7 : 1), pin, zz ? 1 : 0); this.halo(P(0, -.07, 0), l * .8, c, .075, pin, zz ? 1 : 0); this.lamps.push({ p: P(0, -.12, 0), at: [P(-l * .4, -.1, 0), P(0, -.1, 0), P(l * .4, -.1, 0)], c, r: 1.75 * (zz ? 1.15 : 1), zap: zz ? 1 : 0 }); }
    return P;
  }
  // a bulb in a cage. far: one that nobody gets close to, with a cage made of four flat bars
  bulb(p, n, { color = 0xffc070, c = AMBER, r = 1.2, size = .62, a = .4, far = false } = {}) { this.hang(p, n, .16, (k, m) => { k.rod([0, 0, 0], [0, 0, .06], .1, .085, IRON, 'dark', { sides: far ? 8 : 14 }); if (far) for (const s of [-1, 1]) { k.slab(s * .08 - .006, -.006, .04, s * .08 + .006, .006, .22, IRON, 'dark'); k.slab(-.006, s * .08 - .006, .04, .006, s * .08 + .006, .22, IRON, 'dark'); } else for (let i = 0; i < 5; i++) { const t = i * Math.PI * .4; k.pipe([[Math.cos(t) * .08, Math.sin(t) * .08, .05], [Math.cos(t) * .09, Math.sin(t) * .09, .15], [0, 0, .25]], .0065, IRON, 'dark', 7); } if (!far) k.ring(0, 0, .13, .09, .0065, IRON, 'dark', { seg: 16 }); k.ball(0, 0, .12, .056, color, 'glow', { sz: 1.25, detail: 1 }); this.halo(move(m, [0, 0, .14]), size, c, a, k.pin); this.halo(move(m, [0, 0, .14]), .17, [1, .95, .8], .55, k.pin); this.lamps.push({ p: move(m, [0, 0, .3]), c, r }); }); }
  // pipes. They run along the walls and through anything but a door
  pipes(list, r, color, finish = 'dark') { const k = this.k; for (const p of list) for (let i = 0; i + 1 < p.length; i++) { const a = V(p[i]), d = V(p[i + 1]).sub(a), n = Math.floor(d.length() / 1.5); k.rod(p[i], p[i + 1], r, r, color, finish, { sides: 10 }); d.normalize(); for (let j = 1; j <= n; j++) { const q = V(p[i]).lerp(V(p[i + 1]), j / (n + 1)); k.rod(q.clone().addScaledVector(d, -.035).toArray(), q.clone().addScaledVector(d, .035).toArray(), r * 1.4, r * 1.4, IRON, 'dark', { sides: 10 }); } if (i) k.ball(...p[i], r * 1.35, color, finish, { detail: 1 }); } }
  // light in the air: two corners up at the lamp, two where it ends
  beam(a, b, c, d, color, k, flick = 0) { this.beams.push({ p: [a, b, c, d], c: color.map(v => v * k), flick }); }
  dust(n, [x0, y0, z0, x1, y1, z1], size = .0095) { let q = 77; const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647; this.motes = { n, size, at: () => [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), z0 + rnd() * (z1 - z0)], rnd }; }
}

// ---------- where surfaces meet ----------
// in: a wall meets a floor or a ceiling. out: the floor ends and there's nothing below. air: is this spot in the room?
function seams(tiles, air) {
  const lines = new Map();
  for (const t of tiles) for (const [q, side] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
    const { ax, sg, n } = t, k = q ? t.j : t.i, run = q ? t.i : t.j; if (ax !== 1 ? k !== 1 : sg < 0) continue; const m = [...t.mid]; m[k] = q ? (side < 0 ? t.y0 : t.y1) : side < 0 ? t.x0 : t.x1;
    const a = m.map((v, d) => v + n[d] * .03 + (d === k ? side * .03 : 0)), kind = !air(a) ? 'in' : air(m.map((v, d) => v - n[d] * .03 + (d === k ? side * .03 : 0))) ? 'out' : null; if (!kind || (ax === 1 && kind === 'in')) continue;
    const id = [kind, ax, sg, k, side, Math.round(t.mid[ax] * 100), Math.round(m[k] * 100)].join(); if (!lines.has(id)) lines.set(id, { kind, ax, sg, side, run, k, at: t.mid[ax], y: m[k], w: [] }); lines.get(id).w.push(q ? [t.x0, t.x1] : [t.y0, t.y1]);
  }
  const out = []; for (const l of lines.values()) { l.w.sort((a, b) => a[0] - b[0]); let c = null; for (const [a, b] of l.w) if (c && a <= c.b + .012) c.b = Math.max(c.b, b); else out.push(c = { ...l, a, b }); } return out.filter(l => l.b - l.a > .45); // (short ones are the ends of posts)
}
// a green beam where the wall meets the ceiling, a stone lip and bumpy yellow squares where the platform ends
function edges(shop, lines) {
  const k = shop.k, put = (l, d0, d1, y0, y1, color, mat) => { const p = [0, 0, 0], q = [0, 0, 0], o = l.ax === 1 ? l.k : l.ax, s = l.ax === 1 ? l.side : l.sg, base = l.ax === 1 ? l.y : l.at; p[l.run] = l.a; q[l.run] = l.b; p[o] = base + Math.min(s * d0, s * d1); q[o] = base + Math.max(s * d0, s * d1); p[1] = y0; q[1] = y1; k.slab(...p, ...q, color, mat); };
  for (const l of lines) {
    if (l.ax !== 1 && l.kind === 'in' && l.side > 0) { put(l, 0, .05, l.y - .26, l.y, INK.trim, 'shell'); put(l, 0, .15, l.y - .29, l.y - .255, INK.trim, 'shell'); put(l, 0, .15, l.y - .04, l.y, INK.deep, 'shell'); const far = l.b - l.a > 20; for (let a = l.a + .2; a < l.b; a += far ? 1.1 : .4) { if (far && Math.abs(a) > 24) continue; const p = [0, l.y - .15, 0]; p[l.run] = a; p[l.ax] = l.at + l.sg * .05; k.ball(...p, .021, INK.rivet, 'shell', { detail: 0 }); } }
    if (l.ax === 1) {
      put(l, -.34, .045, l.at - .13, l.at + .003, 0x9a9486, 'cloth'); put(l, 0, .02, l.at - .3, l.at - .13, 0x4c4a44, 'cloth'); if (l.b - l.a < 1.2) continue;
      const n = Math.max(1, Math.round((l.b - l.a) / .5)), w = (l.b - l.a) / n; for (let i = 0; i < n; i++) { const p = [0, l.at + .003, 0]; p[l.run] = l.a + (i + .5) * w; p[l.k] = l.y - l.side * .33; shop.card('bump' + (i * 7 + (l.side > 0 ? 1 : 0)) % 4, frame(p, UP), l.run ? .5 : w, l.run ? w : .5, STAY); }
    }
  }
}

// ---------- turning what a shop collected into shapes ----------
const geo = o => { const q = new THREE.BufferGeometry(); for (const [n, [a, s, small]] of Object.entries(o)) q.setAttribute(n, new THREE.BufferAttribute(a, s, !!small)); return q; };
// light for a shape out of the kit. Shiny things care less about where the lamp is. at: where it stands, if it was built around zero
export function bake(o, lit, at = null) { const C = [0, 0, 0, 0], p = o.attributes.position.array, n = o.attributes.normal.array, c = o.attributes.color.array, f = o.attributes.mr.array, z = o.attributes.flick.array, a = [0, 0, 0], b = [0, 0, 0]; for (let i = 0, j = 0; i < c.length; i += 3, j++) { const s = f[j * 2]; if (s < 0) continue; a[0] = p[i]; a[1] = p[i + 1]; a[2] = p[i + 2]; if (at) for (let q = 0; q < 3; q++) a[q] += at[q]; b[0] = n[i]; b[1] = n[i + 1]; b[2] = n[i + 2]; lit(a, b, C); const y = (c[i] + c[i + 1] + c[i + 2]) / 3; for (let q = 0; q < 3; q++) c[i + q] *= s > .5 ? .4 + .6 * C[q] : C[q]; z[j] = C[3] * y; } return o; }
// light for something that moves: one lamp reading for the whole thing
export const dresser = lit => (geo, at, o) => { const n = geo.attributes.position.count, c = [0, 0, 0, 0]; if (at) lit(at, o?.n || UP, c); const col = new Float32Array(n * 3), f = new Float32Array(n), h = new Float32Array(n * 4); for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) col[i * 3 + q] = c[q] * (o?.lift ?? 1) + (o?.bright || 0); f[i] = c[3]; h[i * 4 + 3] = -1; } for (const [k, a, s] of [['color', col, 3], ['flick', f, 1], ['pin', h, 4]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s)); return geo; };
// everything written or painted, in little squares so the light can fall off across it. cell: how big those are
export function written(quads, lit, cell = .7) {
  const p = [], q = [], c = [], u = [], h = [], f = [], e = [0, 0, 0, 0], v = new THREE.Vector3(); for (const d of quads) { const [l, b, r, t] = spotOf(d.key), nx = Math.max(1, Math.ceil(d.w / (d.cell || cell))), ny = Math.max(1, Math.ceil(d.h / (d.cell || cell))), N = V([0, 0, 1]).transformDirection(d.m).toArray(), cs = Math.cos(d.spin), sn = Math.sin(d.spin), at = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx - .5) * d.w, o = (j / ny - .5) * d.h, w = v.set(d.x + a * cs - o * sn, d.y + a * sn + o * cs, d.z).applyMatrix4(d.m).toArray(); lit(w, N, e, true); at.push({ w, c: e.slice(0, 3).map(y => y * d.lift + d.bright), f: e[3] * d.lift, u: [l + (r - l) * i / nx, b + (t - b) * j / ny] }); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = j * (nx + 1) + i; for (const z of [o, o + 1, o + nx + 2, o, o + nx + 2, o + nx + 1]) { const y = at[z]; p.push(...y.w); q.push(...N); c.push(...y.c); u.push(...y.u); f.push(y.f); h.push(...d.pin); } } }
  return p.length ? geo({ position: [new Float32Array(p), 3], normal: [new Float32Array(q), 3], color: [new Float32Array(c), 3], uv: [new Float32Array(u), 2], flick: [new Float32Array(f), 1], pin: [new Float32Array(h), 4] }) : null;
}
// the soft light around lamps, and dust
export function glows(list) { const n = list.length, p = new Float32Array(n * 18), s = new Float32Array(n * 18), c = new Float32Array(n * 18), h = new Float32Array(n * 24), f = new Float32Array(n * 6); list.forEach((d, i) => [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach((v, j) => { const at = i * 6 + j; p.set(d.at, at * 3); s.set([...v, d.size], at * 3); c.set(d.c, at * 3); h.set(d.pin, at * 4); f[at] = d.flick; })); return geo({ position: [p, 3], shape: [s, 3], tint: [c, 3], pin: [h, 4], flick: [f, 1] }); }

// Light in the air gets described as flat pictures that cross each other (beam). Those that start at the same lamp are one shaft: how wide it is up there, and down where it ends
export function shafts(beams) {
  const all = new Map(); for (const { p, c, flick } of beams) { const lo = i => Math.min(...p.map(v => v[i])), hi = i => Math.max(...p.map(v => v[i])), y0 = p[0][1], up = p.slice(0, 2), dn = p.slice(2), x = (lo(0) + hi(0)) / 2, z = (lo(2) + hi(2)) / 2, k = [x, y0, z].map(v => Math.round(v * 5)).join(), h = (l, i, m) => Math.max(.14, ...l.map(v => Math.abs(v[i] - m))), q = all.get(k) || { x, z, y0, y1: p[2][1], w: [0, 0, 0, 0], c, flick }; [h(up, 0, x), h(up, 2, z), h(dn, 0, x), h(dn, 2, z)].forEach((v, i) => { q.w[i] = Math.max(q.w[i], v); }); all.set(k, q); }
  const n = all.size * 36; if (!n) return null; const P = new Float32Array(n * 3), A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3), F = new Float32Array(n), box = new THREE.BoxGeometry(2, 1, 2).toNonIndexed().attributes.position.array; let o = 0;
  for (const q of all.values()) for (let i = 0; i < 36; i++, o++) { const low = box[i * 3 + 1] < 0 === q.y1 < q.y0, W = low ? q.w.slice(2) : q.w; P.set([q.x + box[i * 3] * W[0], low ? q.y1 : q.y0, q.z + box[i * 3 + 2] * W[1]], o * 3); A.set([q.x, q.y0, q.z, q.y0 - q.y1], o * 4); B.set(q.w, o * 4); C.set(q.c, o * 3); F[o] = q.flick; }
  return geo({ position: [P, 3], from: [A, 4], wide: [B, 4], tint: [C, 3], flick: [F, 1] });
}

// ---------- a whole room ----------
// tiles come from walls.js, with k: how much light reaches each corner past the walls around it. air(point): is it in the room?
export function station(L, H, tiles, air, T) {
  inkFor(Math.floor((T.n || 0) / 5)); const hide = new Culler(), still = (o, mat, two) => inPieces(o).map(q => hide.add(Object.assign(new THREE.Mesh(q, mat), { receiveShadow: true }), { two })), mine = ownSigns(H.art && H.art(INK), T.aniso); if (T.mine) { T.mine.map = mine; T.mine.visible = !!mine; }
  const g = new THREE.Group(), shop = new Shop(), k = shop.k, C = [0, 0, 0, 0], ghosts = S.SOLIDS.filter(b => b.ghost), plates = L.steel || [], levels = [...new Set(tiles.filter(t => t.n[1] > .5 && (!t.b.prop || roomy(t.b)) && !t.b.rug && !t.lit).map(t => Math.round(t.mid[1] * 100) / 100))].sort((a, b) => a - b); let last = null;
  const kindOf = t => {
    if (t.lit) return null; if (t.b.rug || (t.b.prop && !big(t.b)) || plates.some(b => S.inside(t.probe, b))) return 'steel'; const up = t.n[1], fit = S.takes(T.s, t.mid, t.n, last); if (fit) last = fit;
    if (up > .5 && L.hot?.some(h => S.inside(t.probe, h, .02))) return 'hot'; if (fit && L.paint?.some(h => S.inside(t.probe, h))) return 'blank'; if (t.b.prop && fit) return up > .5 ? 'slab' : H.wall?.(t) || 'conc';
    if (!fit && !ghosts.some(b => t.mid.every((v, i) => v > b.min[i] - 1.3 && v < b.max[i] + 1.3))) return 'steel'; return up > .5 ? 'slab' : up < -.5 ? 'conc' : H.wall?.(t) || 'tile'; // (a bench in front of a wall explains itself)
  };
  for (const t of tiles) t.kind = kindOf(t); const rooms = tiles.filter(t => t.kind && (!t.b.prop || (big(t.b) && !t.b.rug))), m = mouth(L), front = sign(L, m); shop.taken = [front.box]; shop.tiles = tiles; shop.L = L; shop.T = T; shop.ink = INK;
  fixtures(shop, L, m, T, front); H.furnish?.(shop, L); edges(shop, seams(rooms, air)); const car = m && train(shop, m, L, front);
  const solid = S.SOLIDS.filter(b => !b.ghost), light = lampLight(shop.lamps, { walls: solid, air: H.air || [.26, .285, .275] }), warm = (v, n, out) => { const a = .62 + .3 * Math.max(0, n[1]) + .16 * clamp(v[1] / 2.3) + .1 * Math.abs(n[2]); out[0] = 1.3 * a; out[1] = 1.1 * a; out[2] = .8 * a; out[3] = 0; return out; }, lit = (v, n, out, fine, from) => car && S.inside(v, car.box) ? warm(v, n, out) : light(v, n, out, fine, from); // (inside the train it's bright everywhere)
  const add = (geo, mat, o = {}) => { const q = new THREE.Mesh(geo, mat); q.receiveShadow = true; Object.assign(q, o); g.add(q); return q; };
  T.used = shop.used; T.dress = dresser(lit);
  // walls, floors and ceilings: one shape for each thing they're made of
  const by = {}; for (const t of tiles) if (t.kind) (by[(t.kind !== 'steel' ? t.kind : t.n[1] > .5 && (t.b.rug || !t.b.prop || big(t.b)) ? 'deck' : t.b.prop || t.b.rug ? 'steel' : 'clad') + (t.n[1] < -.5 ? ' over' : '')] ||= []).push(t); // (no shadow ever falls on a ceiling)
  for (const [name, list] of Object.entries(by)) { const [kind, over] = name.split(' '), N = list.length * 6, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), B = new Float32Array(N * 3), U = new Float32Array(N * 2), F = new Float32Array(N), W = new Float32Array(N * 2), A = new Int8Array(N * 4); let x = 0;
    for (const t of list) { const c = t.at.map((v, i) => { light(v, t.n, C, true, v.map((a, d) => a + (t.mid[d] - a) * .08)); const a = t.k[i] ** 1.25; return [C[0] * a, C[1] * a, C[2] * a, C[3] * a, C[4], C[5], C[6]]; }), uv = t.at.map(v => place(kind, v, t.n)), row = t.at.map(v => rowOf(v, t.n, levels, t.mid[1]));
      for (const o of t.order) { P.set(t.at[o], x * 3); Q.set(t.n, x * 3); B[x * 3] = c[o][0]; B[x * 3 + 1] = c[o][1]; B[x * 3 + 2] = c[o][2]; F[x] = c[o][3]; for (let q = 0; q < 3; q++) A[x * 4 + q] = Math.round(c[o][4 + q] * 127); U.set(uv[o], x * 2); W.set(row[o], x * 2); x++; } }
    still(geo({ position: [P, 3], normal: [Q, 3], color: [B, 3], uv: [U, 2], flick: [F, 1], lean: [A, 4, true], ...(kind === 'tile' && { row: [W, 2] }) }), T.wall(kind)).forEach(m => { m.receiveShadow = !over; }); }
  // what stands on the floor throws a shadow. The shapes that do it are only there while the shadows get drawn
  let caster = null; const boxes = [...S.SOLIDS.filter(b => b.prop || b.ghost)]; if (boxes.length) { const D = []; for (const b of boxes) { const q = new THREE.BoxGeometry(...[0, 1, 2].map(i => b.max[i] - b.min[i])).toNonIndexed().translate(...[0, 1, 2].map(i => (b.max[i] + b.min[i]) / 2)); D.push(...q.attributes.position.array); q.dispose(); } caster = add(geo({ position: [new Float32Array(D), 3] }), SHADOW, { castShadow: true, receiveShadow: false, visible: false }); }
  // steel and everything else that has a shape. Shiny things care less about where the lamp is
  const shade = (kit, at = null) => bake(kit.one(), lit, at), steel = still(shade(k), T.lux, [T.lux, T.whole]), shape = (kit, to = g, at = null) => { const q = new THREE.Mesh(shade(kit, at), T.whole); q.receiveShadow = true; to.add(q); return q; }; // (whatever moves never has a door in it)
  hide.pack(add);
  for (const ours of [false, true]) { const o = written(shop.quads.filter(d => isOwn(d.key) === ours), lit); if (o) add(o, ours ? T.mine : T.cards, { renderOrder: 2 }); }
  { const list = [...shop.halos]; if (shop.motes) for (let i = 0; i < shop.motes.n; i++) { const at = shop.motes.at(), b = .2 + .8 * shop.motes.rnd() ** 2; light(at, UP, C); list.push({ at, size: shop.motes.size * (.6 + shop.motes.rnd()), c: [C[0] * b, C[1] * b, C[2] * b], pin: [0, 0, 0, -2], flick: 0 }); }
    if (list.length) add(glows(list), T.halo, { renderOrder: 6, frustumCulled: false }); }
  const rays = shafts(shop.beams); if (rays) add(rays, T.air, { renderOrder: 5, name: 'shafts' });
  for (const b of shop.boards) { const q = new THREE.PlaneGeometry(b.w, b.h).applyMatrix4(new THREE.Matrix4().makeTranslation(b.x, b.y, b.z)).applyMatrix4(b.m), n = q.attributes.position.count, h = new Float32Array(n * 4); for (let i = 0; i < n; i++) h.set(b.pin, i * 4); q.setAttribute('pin', new THREE.BufferAttribute(h, 4)); if (T.dots.uniforms) { const t = ticker(b.text); T.dots.uniforms.uText.value?.dispose?.(); T.dots.uniforms.uText.value = t; T.dots.uniforms.uLong.value = t?.image.width || 1; } add(q, T.dots); }
  // what moves by itself. Each one gets the state of the game, the time and how much of it went by
  const live = [flicker(T.calm, H.power, T.rumble), ...(car ? [car.live(g, shape, T)] : []), ...shop.movers.map(f => f(g, shape, T, lit))].filter(Boolean), glass = H.mirror || { ...mirrorFor(L, tiles, T.n), dry: !!H.dry }; // (a dry floor shows nothing, but the walls and the steel still do)
  return { g, hide, steel, lamps: shop.lamps, zap: () => flicker.now ?? 1, light: lit, kindAt: p => { const t = nearest(tiles, p); return t && t.kind; }, cast(on) { if (caster) caster.visible = on; }, live(s, t, dt) { time.value = t; for (const f of live) f(s, t, dt); }, poke: e => { for (const f of live) f.poke?.(e); }, used: shop.used, skinOf: p => skinOf(p, tiles, light, levels), mirror: makeMirror(glass, (R, scene) => { if (!R.isWebGLRenderer) return; T.air.visible = T.halo.visible = false; T.lux.envMap = T.whole.envMap = T.studio; T.glow?.(T.studio); const env = roomLight(R, scene, glass.at); T.air.visible = T.halo.visible = true; T.lux.envMap = T.whole.envMap = env; T.glow?.(env); }), flat: shop.flat, box: car?.box, stats: { tiles: tiles.length, lamps: shop.lamps.length, signs: shop.quads.length } };
}
const big = b => [0, 1, 2].filter(i => b.max[i] - b.min[i] > .9).length > 1 && !b.slip, roomy = b => big(b) && b.max[0] - b.min[0] > .9 && b.max[2] - b.min[2] > .9; // a ledge, not a strip. roomy: a floor of its own, not a step or the top of a fence
const SHADOW = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
// where on its picture a spot of wall is, so a piece that swings out of it still matches
export const place = (kind, v, n) => { const z = SIZE[kind]; return Math.abs(n[1]) > .5 ? [v[0] / z, -v[2] / z] : [S.dot(v, S.cross(UP, n)) / z, v[1] / z]; };
// how far along the wall, and how high above the platform it belongs to: that's where the green line runs
const rowOf = (v, n, levels, y) => { let base = -99; for (const l of levels) if (l < y) base = l; return [S.dot(v, S.cross(UP, n)), base < -90 ? 9 : v[1] - base]; };
const nearest = (tiles, p) => { let best = null, d = 9; for (const t of tiles) { if (S.dot(t.n, p.n) < .9 || Math.abs(S.dot(S.sub(t.mid, p.c), p.n)) > .02) continue; const l = S.len(S.sub(t.mid, p.c)); if (l < d) { d = l; best = t; } } return best; };
// what the wall looks like where a door gets painted
function skinOf(p, tiles, light, levels) { const t = nearest(tiles, p), kind = t?.kind || 'conc', c = [0, 0, 0, 0]; return { kind, size: SIZE[kind], grime: 1, uv: v => place(kind, v, p.n), row: v => kind === 'tile' ? rowOf(v, p.n, levels, p.c[1]) : [0, 9], light: v => { light(v, p.n, c, true); return [c[0] + c[3] * .7, c[1] + c[3] * .8, c[2] + c[3] * .65]; } }; }
// the broken lamp: it dips now and then, never more than twice a second. With Reduce Motion on it just glows
const flicker = (calm, power, rumble) => (s, t, dt) => { if (power) return power(s, t, dt, v => { zap.uZap.value.set(1.6 * v, 1.8 * v, 1.5 * v); flicker.now = v; }); // (a stop can have its own switch)
  const n = Math.sin(t * .61) + Math.sin(t * 1.37 + 2) + (rumble?.() || 0) * 1.3, dip = calm?.() ? 0 : n > .7 ? .5 + .5 * Math.sin(t * 9.4) : smooth(.2, .7, n) * .25, k = 1 - .82 * dip; zap.uZap.value.set(1.6 * k, 1.8 * k, 1.5 * k); flicker.now = k; };

// ---------- what the wet floor sees ----------
// Taken once when you walk in. When a door goes up or comes down it's taken again, one side of the room for each picture the phone draws, so nothing stutters
// The same look around also lights everything that isn't a wall: steel, blocks, goofs, the can in your hand (roomLight). Lamps count as much brighter than white there.
let cubes = null, studioEnv = null, probe = null, lastProbe = null;
export function roomLight(R, scene, at, far = 60) {
  probe ||= new THREE.PMREMGenerator(R); const was = R.getRenderTarget(), auto = R.autoClear, hot = SHINE.uHot.value, gloss = SHINE.uGloss.value; SHINE.uHot.value = HOT[1]; SHINE.uGloss.value = 0; R.setScissorTest(false); const rt = probe.fromScene(scene, .015, .05, far, { position: new THREE.Vector3(...at) }); SHINE.uHot.value = hot; SHINE.uGloss.value = gloss; R.setRenderTarget(was); R.autoClear = auto; rt.texture.userData.toss = () => rt.dispose(); return rt.texture;
}
function makeMirror(o, light) {
  let side = -1, first = true, wait = 0, real = false; wet.uAt.value.set(...o.at); o.boxes.forEach(([lo, hi], i) => { wet.uLo.value[i].set(...lo); wet.uHi.value[i].set(...hi); }); wet.uLow.value = o.low ?? -99; wet.uShine.value = SHINE.uGloss.value = 0; wet.uPool.value.forEach((v, i) => v.set(...(o.pools?.[i] || [99, 99, 1, 1])));
  const cube = () => { const rt = new THREE.WebGLCubeRenderTarget(512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType }), cam = new THREE.CubeCamera(.05, 60, rt); return { rt, cam }; };
  return { again(s = .5) { wait = s; }, prime(render) {
      // The rehearsal may have used pretend doors. Bake the real room before play.
      first = real = true; wait = 0; render(); real = false;
    }, tick(dt) { if (wait > 0 && (wait -= dt) <= 0) side = 0; },
    draw(R, scene) {
      if (!first && side < 0) return; cubes ||= [cube(), cube()]; const was = R.autoClear, target = R.getRenderTarget(), gloss = SHINE.uGloss.value, hot = SHINE.uHot.value; R.autoClear = true; R.setScissorTest(false); SHINE.uGloss.value = 0; SHINE.uHot.value = HOT[1];
      if (wet.uCube.value === cubes[1].rt.texture) cubes.reverse(); const { rt, cam } = cubes[1]; // (never draw into the picture the floor is showing)
      if (first) { first = false; side = -1; cam.position.set(...o.at); cam.updateMatrixWorld(); cam.update(R, scene); wet.uCube.value = rt.texture; }
      else { const i = side++; if (!i) { cam.position.set(...o.at); cam.updateMatrixWorld(); if (cam.coordinateSystem !== R.coordinateSystem) { cam.coordinateSystem = R.coordinateSystem; cam.updateCoordinateSystem(); cam.updateMatrixWorld(); } } rt.texture.generateMipmaps = i === 5; R.setRenderTarget(rt, i); R.render(scene, cam.children[i]); if (i === 5) { side = -1; wet.uCube.value = rt.texture; } }
      SHINE.uHot.value = hot; if (real) light?.(R, scene); R.setRenderTarget(target); R.autoClear = was; if (gloss || side < 0) { SHINE.uGloss.value = 1; wet.uShine.value = o.dry ? 0 : 1; } } };
}

// ---------- the train: the way out of every room ----------
export function mouth(L, h = L.hall) { // which way the lit hallway opens
  const c = [0, 1, 2].map(i => (h.min[i] + h.max[i]) / 2); for (const [ax, s] of [[2, 1], [2, -1], [0, 1], [0, -1]]) { const p = [c[0], h.min[1] + 1, c[2]]; p[ax] = (s > 0 ? h.max : h.min)[ax] + s * .2; if (L.air.some(a => a !== h && !(a.min.every((v, i) => v === h.min[i]) && a.max.every((v, i) => v === h.max[i])) && S.inside(p, a))) { const n = [0, 0, 0]; n[ax] = s; const o = [c[0], h.min[1], c[2]]; o[ax] = (s > 0 ? h.max : h.min)[ax]; return { o, n, w: h.max[2 - ax] - h.min[2 - ax], h: h.max[1] - h.min[1], d: h.max[ax] - h.min[ax] }; } } return null;
}
// a gate that stands right where the train does is the train's own doors
export const gateAt = (L, m) => ['door', 'door2'].find(k => L[k] && m && Math.abs(S.dot(S.sub([0, 1, 2].map(i => (L[k].min[i] + L[k].max[i]) / 2), m.o), m.n)) < 1) || null;
const CARLIGHT = [1.9, 1.4, .72], HULL = 0x9aa09d, SEAT = [0xd9722e, 0xe0a52e];
// It stands behind the wall with its doors at the opening, lit up, seats and all. Through its far windows you can see where this station really is
// where the sign over the train goes, how wide it is, and where the red lamps are. Over the way into the corridor, if there is one, and never in a rib
function sign(L, m) {
  const f = L.lobby ? mouth(L, L.lobby) : m, F = frame(f.o, f.n), at = (x, y, z) => move(F, [x, y, z]), room = (x0, y0, x1, y1, deep) => { const a = at(x0, y0, .01), b = at(x1, y1, deep), lo = a.map((v, i) => Math.min(v, b[i])), hi = a.map((v, i) => Math.max(v, b[i])); return !S.SOLIDS.some(o => lo.every((v, i) => v < o.max[i] - .02 && hi[i] > o.min[i] + .02)) && S.inSolid(at((x0 + x1) / 2, y0, -.05)); };
  const high = L.crack0?.some(k => !k.kind && S.len(S.sub([0, 1, 2].map(i => (k.min[i] + k.max[i]) / 2), S.add(f.o, [0, 1.3, 0]))) < 1) ? .72 : 0, list = L.pads.length + L.bangs.length; let W = 0, y = f.h + .5 + high;
  for (const w of [2.3, 1.94, 1.6]) { for (let d = 0; d < .72 && !W; d += .06) if (room(-w / 2 - .02, f.h + .27 + high + d, w / 2 + .02, f.h + .73 + high + d, .22)) { W = w; y = f.h + .5 + high + d; } if (W) break; } W ||= 1.6;
  const half = list * .17 + .06, over = room(-half, y + .24, half, y + .64, .3), side = f.w / 2 + .5; // red lamps: over the sign, or next to the doors if the ceiling is too low
  const lamps = over ? { at: [0, y + .43], up: false } : { at: [[side, 1.75], [-side, 1.75], [side, 2.2], [-side, 2.2]].find(([x, v]) => room(x - .2, v - half, x + .2, v + half, .3)) || [side, 1.75], up: true }; const a = at(-1.5, 0, -.3), b = at(1.5, y + .75, .5); return { m: f, F, W, y, lamps, box: { min: a.map((v, i) => Math.min(v, b[i])), max: a.map((v, i) => Math.max(v, b[i])) } };
}
function train(shop, m, L, front) {
  const { o, n, w, h, d } = m, k = shop.k, F = frame(o, n), gate = gateAt(L, m), X = w / 2, D = .86, HH = 2.18, long = s => { for (let x = 1.3; x < 6.5; x += .1) { const p = move(F, [s * x, 1.2, -d + .5]), q = move(F, [s * x, 1.2, -1]); if (L.air.some(a => a !== h0 && (S.inside(p, a, .25) || S.inside(q, a, .25)))) return x - .1; } return 6.5; }, h0 = L.air.find(a => S.inside(move(F, [0, 1, -d / 2]), a)), sideL = long(-1), sideR = long(1), LEN = Math.min(4.2, sideL, sideR), // (another room can be right next door)
    back = -d + .04, near = -.44, a = move(F, [-LEN - .1, -.1, -d - .1]), b = move(F, [LEN + .1, h, -.3]), box = { min: a.map((v, i) => Math.min(v, b[i])), max: a.map((v, i) => Math.max(v, b[i])) };
  // around the opening: green steel, a sign with the next stop on it
  shop.with(F, CUT, k => { for (const s of [-1, 1]) { k.box(s * (X + .08), (h + .16) / 2, .03, .16, h + .16, .06, INK.trim, 'shell', { b: .012 }); for (let y = .2; y < h; y += .4) k.ball(s * (X + .08), y, .062, .02, INK.rivet, 'shell', { detail: 0 }); } k.box(0, h + .08, .03, w + .32, .16, .06, INK.trim, 'shell', { b: .012 }); for (let x = -X; x <= X; x += .4) k.ball(x, h + .08, .062, .02, INK.rivet, 'shell', { detail: 0 }); });
  { const { y, W, F } = front, p = move(F, [0, y, 0]), pin = [...p, 1.05]; shop.with(F, pin, k => { k.box(0, y, .1, W, .4, .2, BLACK, 'dark', { b: .03 }); for (const s of [-1, 1]) k.box(s * (W / 2 - .01), y, .1, .06, .44, .23, IRON, 'dark', { b: .015 }); }); shop.boards.push({ m: F, w: W - .16, h: .286, x: 0, y, z: .203, pin, text: `NEXT STOP: ${(L.next || 'nowhere').toUpperCase()}   *   MIND THE GAP   *   THIS IS A REAL TRAIN   *   ` }); shop.halo(move(F, [0, y, .3]), 1.1, [1, .5, .08], .1, pin); shop.lamps.push({ p: move(F, [0, y - .1, .5]), c: [.6, .3, .05], r: .7 }); }
  shop.with(F, STAY, k => {
    const box = (x0, y0, z0, x1, y1, z1, c, f = 'shell') => k.slab(x0, y0, z0, x1, y1, z1, c, f), both = f => { f(-1); f(1); }, side = (s, x0, x1, ...r) => box(s > 0 ? x0 : -x1, r[0], r[1], s > 0 ? x1 : -x0, r[2], r[3], r[4], r[5]);
    // the wall you walk through, then the gap everybody keeps going on about, then the side of the train
    both(s => side(s, X - .03, X, 0, -.28, h, 0, INK.deep)); box(-X, h - .03, -.28, X, h, 0, INK.deep); box(-X, -.01, -.28, X, .01, .02, 0x6f6c62, 'dark'); box(-X, -.03, -.36, X, .002, -.28, 0x050505, 'cloth'); both(s => side(s, X - .012, X, 0, -.36, h, -.28, 0x0b0c0c, 'cloth')); box(-X, h - .012, -.36, X, h, -.28, 0x0b0c0c, 'cloth');
    both(s => { side(s, D, X, 0, near, h, -.36, HULL, 'dark'); side(s, D - .025, D, 0, near, HH, -.35, BLACK, 'cloth'); for (let y = .5; y < 1.6; y += .09) side(s, D + .01, X, y, -.362, y + .03, -.352, 0x7d8380, 'dark'); }); box(-D, HH, near, D, h, -.36, HULL, 'dark'); box(-X, HH + .12, -.362, X, HH + .26, -.35, 0x2c4f7c, 'shell');
    // inside. The far wall is mostly windows
    box(-LEN, -.02, back, LEN, .004, near, 0x5a6668, 'cloth'); for (let i = 0; i < 12; i++) box(-LEN + i * .72, .004, back, -LEN + i * .72 + .02, .006, near, 0x465052, 'cloth'); box(-D, .004, -.6, D, .009, -.5, YELLOW, 'cloth'); box(-LEN, 2.3, back, LEN, 2.36, near, CREAM); for (const z of [-1.1, -2.25]) { box(-LEN, 2.27, z - .13, LEN, 2.3, z + .13, 0x9aa09d, 'dark'); box(-LEN + .2, 2.25, z - .08, LEN - .2, 2.275, z + .08, 0xfff2d0, 'glow'); }
    box(-LEN, 0, back, LEN, .92, back + .05, 0xb9b299); box(-LEN, 1.9, back, LEN, 2.32, back + .05, CREAM); both(s => { for (const [x0, x1] of [[.78, .96], [2.38, 2.56], [Math.min(3.98, LEN - .22), LEN]]) if (x0 < LEN) side(s, x0, Math.min(x1, LEN), .9, back, 1.92, back + .05, 0xb9b299); for (const [x0, x1] of [[0, .78], [.96, 2.38], [2.56, 3.98]]) for (const y of [.92, 1.87]) if (x0 < LEN) side(s, x0, Math.min(x1, LEN), y, back + .03, y + .03, back + .07, IRON, 'dark'); });
    both(s => { side(s, D, LEN, 0, near - .04, 2.32, near, 0xb9b299); side(s, LEN - .04, LEN, 0, back, 2.32, near, 0xa8a28c); side(s, LEN - .06, LEN - .04, 0, -2.1, 2.0, -1.3, 0x7d8380, 'dark'); side(s, 0, LEN - .1, 0, back + .05, .4, back + .36, IRON, 'dark'); side(s, 1.02, LEN - .1, 0, near - .36, .4, near - .05, IRON, 'dark');
      for (let i = 0; i < 8 && .5 + i * .49 < LEN; i++) { const x = s * (.245 + i * .49), c = SEAT[(i + (s > 0 ? 1 : 0)) & 1]; for (const [z, q] of i < 2 ? [[back, 1]] : [[back, 1], [near, -1]]) { k.box(x, .44, z + q * .28, .45, .07, .44, c, 'shell', { b: .022 }); k.box(x, .7, z + q * .085, .45, .5, .06, c, 'shell', { b: .022 }); } }
      for (const z of [-.98, -2.28]) { k.rod([s * .97, 0, z], [s * .97, 2.3, z], .018, .018, 0xc3c8c8, 'metal', { sides: 10 }); k.rod([s * .97, 1.98, z], [s * (LEN - .05), 1.98, z], .015, .015, 0xc3c8c8, 'metal', { sides: 8 }); } });
    for (const [key, x] of [['ad1', -3.3], ['ad3', -1.5], ['ad2', 1.5], ['ad1', 3.3]]) if (Math.abs(x) + .56 < LEN) shop.card(key, F, 1.08, 1.08 / RATIO(key), STAY, { x, y: 2.11, z: back + .055, bright: .1 }); shop.card('line', F, 1.62, 1.62 / RATIO('line'), STAY, { y: 2.12, z: back + .055, bright: .1 });
  });
  for (const x of [-2.6, 0, 2.6]) for (const z of [-1.1, -2.25]) if (Math.abs(x) < LEN) shop.halo(move(F, [x, 2.2, z]), .7, CARLIGHT, .1, STAY); shop.halo(move(F, [0, 1.5, -.7]), 1.8, CARLIGHT, .06, STAY); shop.lamps.push({ p: move(F, [0, 1.75, .12]), at: [move(F, [-.5, 1.6, -.5]), move(F, [.5, 1.6, -.5])], c: CARLIGHT, r: 1.5 }, { p: move(F, [0, 1.2, 1.1]), at: [move(F, [0, 1.4, -.3])], c: CARLIGHT.map(v => v * .5), r: 1.1 });
  // the parts that move: two doors, the straps, and what goes by outside
  return { box, live(g, shape, T) {
    const at = new THREE.Group(); at.applyMatrix4(F); g.add(at); const view = new THREE.Mesh(new THREE.PlaneGeometry(sideL + sideR, 5.2).translate((sideR - sideL) / 2, 1.7, -d - 1.5), T.view); at.add(view); const kit = f => { const q = new Kit(); q.pin = STAY; f(q); return q; }, glow = (mesh, v = 1) => { const c = mesh.geometry.attributes.color, z = mesh.geometry.attributes.flick; for (let i = 0; i < c.count; i++) { const y = mesh.geometry.attributes.position.getY(i); c.setXYZ(i, c.getX(i) * 1.15 * v, c.getY(i) * .98 * v, c.getZ(i) * .74 * v); z.setX(i, 0); } return mesh; }, raw = (f, to = at) => { const q = new THREE.Mesh(kit(f).one(), T.whole); q.receiveShadow = true; to.add(q); return glow(q, .8); };
    const doors = [-1, 1].map(s => raw(k => { const z0 = -.425, z1 = -.375, W = D, y0 = 1.02, y1 = 1.86, x = v => s * v; const B = (a, b, c, e, col, f, zz = [z0, z1]) => k.slab(Math.min(x(a), x(b)), c, zz[0], Math.max(x(a), x(b)), e, zz[1], col, f); B(0, W, 0, y0, HULL, 'dark'); B(0, W, y1, HH, HULL, 'dark'); B(0, .15, y0, y1, HULL, 'dark'); B(W - .15, W, y0, y1, HULL, 'dark'); B(0, .025, 0, HH, BLACK, 'cloth', [z0 - .006, z1 + .006]); for (const y of [.3, .36, .42]) B(.1, W - .1, y, y + .025, 0x7d8380, 'dark', [z0 - .004, z1 + .004]); B(.13, W - .13, y0 - .03, y0, BLACK, 'cloth', [z0 - .004, z1 + .004]); B(.13, W - .13, y1, y1 + .03, BLACK, 'cloth', [z0 - .004, z1 + .004]); }));
    for (const q of doors) q.name = 'train door';
    const straps = [-.98, -2.28].map(z => { const p = new THREE.Group(); p.matrixAutoUpdate = false; at.add(p); raw(k => { for (const s of [-1, 1]) for (let i = 0; i < 7 && 1.4 + i * .4 < LEN; i++) { const x = s * (1.35 + i * .4); k.slab(x - .012, -.2, -.004, x + .012, 0, .004, 0x2a2c2d, 'cloth'); k.ring(x, -.25, 0, .05, .009, 0xe8e2cc, 'shell', { ry: Math.PI / 2, seg: 10 }); } }, p); return { p, z }; });
    // the tunnel wall, waiting beside the opening. It slides past when the train leaves
    const dark = raw(k => { k.slab(0, 0, -.335, 2.4, h, -.325, 0x070808, 'cloth'); for (const [x, y] of [[.5, 1.5], [1.7, 1.5]]) k.slab(x, y, -.345, x + .22, y + .1, -.336, 0xffb45a, 'glow'); for (const y of [.5, .62, 2.1]) k.slab(0, y, -.342, 2.4, y + .05, -.336, 0x1c1e1d, 'cloth'); }); dark.position.x = 9; dark.visible = false;
    let shut = gate ? 1 : 0, gone = 0, v = 0, way = 0; const off = T.view.map?.offset; if (off) off.x = 0;
    return (s, t, dt) => { const want = s.won ? 1 : gate ? 1 - s[gate] : 0; shut += (want - shut) * Math.min(1, dt * (s.won ? 7 : 9)); doors.forEach((q, i) => { q.position.x = (i ? 1 : -1) * (1 - shut) * (D - .035); }); if (s.won) { gone += dt; if (gone > .45) v = Math.min(1.7, v + dt * 1.5); } else { gone = 0; v = 0; way = 0; } way += v * dt * 2.2; dark.visible = way > .01; dark.position.x = Math.max(-1.2, 1.05 - way); if (off) off.x = (off.x + v * dt) % 1; straps.forEach(({ p, z }, i) => { p.matrix.set(1, Math.min(.42, v * .5) + Math.sin(t * 7 + i) * .03 * v, 0, 0, 0, 1, 0, 1.98, 0, Math.sin(t * 1.1 + i) * .012, 1, z, 0, 0, 0, 1); }); }; } };
}
// sparks off a loose wire, whenever the lamp dips. Every one flies its own arc, over and over, and never twice the same way
let sparkle = null;
export const sparks = (p, n, { out = .8, up = .5, g = 4.6, life = .8, wide = .008, long = .05, seed = 6, pal = [0xffffff, 0xbfe4ff, 0x5f9ad0], k = 1 } = {}) => (to, shape, T) => {
  if (!T.halo?.uniforms) return null; let q = seed * 97 + 5; const rnd = (a, b) => a + (b - a) * ((q = (q * 48271) % 2147483647) / 2147483647), P = [], A = [], B = [], E = []; for (let i = 0; i < n; i++) { const h = rnd(0, 6.283), r = Math.sqrt(rnd(0, 1)), v = [Math.cos(h) * r * out, rnd(-.15, 1) * up, Math.sin(h) * r * out], f = [rnd(0, 1), life * rnd(.55, 1), wide * rnd(.4, 1), rnd(.6, 1.3)]; for (const e of [[1, 0], [-1, 0], [-1, 1], [1, 0], [-1, 1], [1, 1]]) { P.push(...p); A.push(...v); B.push(...f); E.push(...e); } }
  const G = new THREE.BufferGeometry(); for (const [name, a, z] of [['position', P, 3], ['v0', A, 3], ['q', B, 4], ['e', E, 2]]) G.setAttribute(name, new THREE.Float32BufferAttribute(a, z)); G.boundingSphere = new THREE.Sphere(V(p), 4); const [a, b, c] = pal.map(v => new THREE.Color(v)), m = new THREE.Mesh(G, sparkle ||= T.make(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: time, g: { value: g }, l: { value: long }, k: { value: 0 }, a: { value: a }, b: { value: b }, c: { value: c } },
    vertexShader: 'attribute vec3 v0;attribute vec4 q;attribute vec2 e;uniform float t,g,l,k;uniform vec3 a,b,c;varying vec3 o;void main(){float n=t/q.y+q.x*17.,u=fract(n),s=u*q.y,h=fract(sin(floor(n)*12.9898+q.x*78.233)*43758.5453)*6.2832,C=cos(h),S=sin(h);vec3 v=vec3(v0.x*C-v0.z*S,v0.y*(.7+.6*fract(h*7.13)),v0.x*S+v0.z*C),p=position+v*s-vec3(0.,.5*g*s*s,0.),w=v-vec3(0.,g*s,0.);vec4 A=modelViewMatrix*vec4(p,1.),B=modelViewMatrix*vec4(p-w*l,1.);vec3 N=cross(A.xyz-B.xyz,A.xyz);N/=max(length(N),1e-5);vec4 z=mix(A,B,e.y);z.xyz+=N*e.x*q.z*min(1.,-A.z*.36)*(1.-.7*e.y);gl_Position=projectionMatrix*z;o=(u<.4?mix(a,b,u/.4):mix(b,c,(u-.4)/.6))*k*q.w*(1.-.9*e.y)*(1.-smoothstep(.85,1.,u));}',
    fragmentShader: 'varying vec3 o;void main(){gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}' }))); m.renderOrder = 8; to.add(m); const u = m.material.uniforms.k; let hot = 0, first = true; return (s, t, dt) => { const now = flicker.now ?? 1; hot = Math.max(0, hot - dt * 1.4); if (now < .5 && hot < .2) hot = 1; u.value = k * hot; m.visible = first || hot > .01; first = false; }; // (drawn once while they're still cold, so the first spark doesn't make the picture stutter)
};
