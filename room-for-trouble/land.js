// Room for Trouble: draws the world outside. It takes the boxes in world.js, covers them in brick, paving and grass, works out the light
// in every corner once, and glues it all into pieces, so a phone only has to draw what's in front of you.
// What stands around out there (lamps, trains, trees) is in drift.js.
import * as THREE from 'three';
import * as S from './sim.js';
import { rgb } from './parts.js';
import { surface, damp, mean, SIZE, isOwn, ownSigns } from './paint.js';
import { stuff, Shop, lampLight, bake, written, glows, dresser, place } from './station.js';
import { relief, BUMPY, GLINT } from './relief.js';
import { Culler, inPieces } from './cull.js';
import { drift, ART } from './drift.js';

// what a box is made of: its top, its sides, its underside, and how each of them is tinted
const W1 = 0xffffff, MADE = {
  turf: ['grass', 'conc', 'earth', 0xffffff, 0xcfc8bc, 0xb0a69a], pave: ['walk', 'conc', 'earth', W1, 0xcfc8bc, 0xb0a69a], street: ['road', 'conc', 'earth', W1, 0xcfc8bc, 0xb0a69a], deck: ['slab', 'conc', 'conc', W1, W1, 0xb8b4aa],
  vault: ['earth', 'brick', 'earth', W1, 0xb9b0a8, 0x9a9088], deep: ['earth', 'earth', 'earth', W1, 0xe6dccf, 0x9a9088], rock: ['conc', 'conc', 'earth', W1, 0xe4ddd0, 0x9a9088], cliff: ['walk', 'brick', 'earth', W1, W1, 0x9a9088], hill: ['grass', 'block', 'earth', W1, W1, 0x9a9088],
  stone: ['slab', 'conc', 'conc', W1, W1, 0xc8c4ba], tile: ['conc', 'tile', 'conc', W1, W1, 0xc8c4ba], brick: ['conc', 'brick', 'conc', W1, W1, 0xc8c4ba], club: ['conc', 'brick', 'conc', 0x8a8694, 0x8a7a9c, 0x6a6474], dark: ['conc', 'conc', 'conc', 0x8a8c90, 0x7c7e84, 0x606268], pale: ['blank', 'blank', 'blank', W1, W1, 0xd8d4c8], carpet: ['blank', 'blank', 'blank', 0xb03a30, 0x8a2c26, 0x8a2c26],
  orange: ['blank', 'blank', 'blank', 0xf08c3c, 0xee8230, 0xb8601e], peach: ['blank', 'blank', 'blank', 0xffc07a, 0xffb566, 0xd08a40]
};
const WET = new Set(['road', 'walk', 'slab']), CELL = 4, SOFT = 1.3, REACH = 1.7, GLOW = 3.4, LIFT = { conc: 1.35, slab: 1.3, block: 1.25, road: 1.2, walk: 1.12, brick: 1.12, earth: 1.2 }; // LIFT: it's darker down at the stops
const TINT = Object.fromEntries(Object.entries(MADE).map(([k, v]) => [k, v.slice(3).map(rgb)]));
const RAYS = Array.from({ length: 12 }, (_, i) => { const r = Math.sqrt((i + .5) / 12), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });
// what this spot of a box looks like. spot: just in front of it. world.js can say so for a part of the ground (marks) or for the inside of a place (skins)
function skin(W, b, ax, sg, spot) {
  const side = ax === 1 ? (sg > 0 ? 0 : 2) : 1; if (ax === 1 && sg > 0) for (let i = W.marks.length - 1; i >= 0; i--) { const m = W.marks[i]; if (m.kind && S.inside(spot, m)) return { kind: m.kind, tint: null }; } for (const q of W.skins || []) if (q[side === 1 ? 'side' : side ? 'under' : 'top'] && S.inside(spot, q.box)) return { kind: q[side === 1 ? 'side' : side ? 'under' : 'top'], tint: null, max: q.max };
  const m = MADE[b.m] || MADE.stone; return { kind: m[side], tint: (TINT[b.m] || TINT.stone)[side] };
}

// a growing pile of squares, all made of the same thing
class Heap {
  constructor() { this.p = []; this.n = []; this.c = []; this.l = []; this.u = []; }
  quad(q, n, c, l, uv, back) { for (const o of back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { this.p.push(q[o][0], q[o][1], q[o][2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[o][0], c[o][1], c[o][2]); this.l.push(l[o][0], l[o][1], l[o][2]); this.u.push(uv[o][0], uv[o][1]); } }
  shape() { // (colors squeezed into bytes: square root here, squared again in the shader. Four bytes each, the last one empty: a phone's chip can't take three)
    const g = new THREE.BufferGeometry(), N = this.n.length / 3, n8 = new Int8Array(N * 4), c8 = new Uint8Array(N * 4), l8 = new Uint8Array(N * 4), byte = v => v >= 1 ? 255 : v <= 0 ? 0 : Math.sqrt(v) * 255 + .5; for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = i * 4 + k; n8[b] = this.n[a] * 127; c8[b] = byte(this.c[a]); l8[b] = byte(this.l[a] / GLOW); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c8, 4, true)); g.setAttribute('lamp', new THREE.BufferAttribute(l8, 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); return g;
  }
}

// ---------- materials ----------
const far = { map: { value: null }, mat: { value: new THREE.Matrix4() } }, air = { sky: { value: null }, now: { value: 0 } };
const swap = (sh, kind, list) => { for (const [a, b] of list) { if (!sh[kind].includes(a)) console.warn('three.js words this differently now:', a); sh[kind] = sh[kind].replace(a, b); } };
// The same dirt as at the stops. Up close the shadows are sharp and follow you around. Farther off they come from one big picture of the whole world, drawn once
function ground(st, kind, aniso) {
  const wet = WET.has(kind), m = st(new THREE.MeshLambertMaterial({ map: surface(kind, aniso), vertexColors: true })); m.shadowSide = THREE.FrontSide; m.customProgramCacheKey = () => 'land' + (wet ? ' wet' : '');
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uSize: { value: SIZE[kind] }, uDamp: { value: damp() }, uRelief: { value: relief(kind, aniso) }, uSky: air.sky, farMap: far.map, farMat: far.mat, uGrime: { value: kind === 'grass' ? .5 : kind === 'blank' ? .3 : .95 }, uLift: { value: LIFT[kind] || 1 }, uMean: { value: mean(kind) }, uSoft: { value: ['road', 'grass', 'earth'].includes(kind) ? 5 : 6 }, uTall: { value: ['tile', 'brick', 'conc', 'block', 'blank'].includes(kind) ? .016 : .047 } }, wet && { uTime: air.now });
    swap(sh, 'vertexShader', [['#include <common>', `#include <common>\nattribute vec3 lamp;varying vec3 vLamp;uniform mat4 farMat;varying vec3 vFar;${wet ? 'varying vec3 vW;' : ''}`], ['#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=vColor.rgb;'], ['#include <begin_vertex>', `#include <begin_vertex>\nvLamp=lamp*lamp*${GLOW.toFixed(1)};${wet ? 'vW=(modelMatrix*vec4(transformed,1.)).xyz;' : ''}`], ['#include <shadowmap_vertex>', '#include <shadowmap_vertex>\nvFar=(farMat*vec4(worldPosition.xyz+shadowWorldNormal*.3,1.)).xyz;']]);
    swap(sh, 'fragmentShader', [['#include <common>', `#include <common>\nuniform float uSize,uGrime,uTall,uSoft,uLift;uniform vec3 uMean;uniform sampler2D uDamp;varying vec3 vLamp;uniform highp sampler2DShadow farMap;varying vec3 vFar;uniform sampler2D uRelief;uniform samplerCube uSky;${BUMPY}${GLINT}${wet ? 'varying vec3 vW;uniform float uTime;' : ''}`],
      ['#include <map_fragment>', '#include <map_fragment>\nvec3 low=textureLod(map,vMapUv,uSoft).rgb;diffuseColor.rgb*=mix(vec3(1.),uMean/max(low,vec3(.02)),.8);vec2 mp=vMapUv*uSize;vec2 g=texture2D(uDamp,mp*vec2(.047,uTall)).rg;float g1=g.r,g2=g.g,g3=texture2D(uDamp,mp*.0091+.17).r;diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.12),vec3(.36,.33,.27),smoothstep(.3,.86,g1*.62+g2*.44)),uGrime)*(.72+.56*g3)*uLift;'],
      // the same bumps as at the stops, and up here it's the far light that finds them
      ['#include <normal_fragment_maps>', 'float blurry=clamp(log2(1.+max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*512.)*.3-.18,0.,1.);vec4 rl=texture2D(uRelief,vMapUv,.5);normal=bumpy(normal,-vViewPosition,vMapUv,(rl.xy*2.-1.)*(1.-blurry*.7));diffuseColor.rgb*=.55+.45*rl.a;'],
      ['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vLamp;'],
      ['#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
      float blendFar(float near,vec4 c){vec2 e=abs(c.xy/c.w-.5)*2.;float k=smoothstep(.72,.97,max(e.x,e.y));if(k<=0.)return near;float f=1.;
        if(all(greaterThan(vFar.xy,vec2(0.)))&&all(lessThan(vFar.xy,vec2(1.)))){const float o=.0006;f=(texture(farMap,vec3(vFar.xy+vec2(-o,-o),vFar.z))+texture(farMap,vec3(vFar.xy+vec2(o,-o),vFar.z))+texture(farMap,vec3(vFar.xy+vec2(-o,o),vFar.z))+texture(farMap,vec3(vFar.xy+vec2(o,o),vFar.z)))*.25;}return mix(near,f,k);}`],
      ['#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\(\s*directionalShadowMap\[ i \][^;]*?vDirectionalShadowCoord\[ i \]\s*\)/, s => `blendFar( ${s}, vDirectionalShadowCoord[ i ] )`)],
      ...(wet ? [['#include <opaque_fragment>', `vec2 w=texture2D(uDamp,vW.xz*.057).rg;float pud=smoothstep(.66,.73,w.r+(w.g-.5)*.08);vec3 I=normalize(vW-cameraPosition),N=vec3(0.,1.,0.);if(pud>.01){vec2 z=uTime*.004*vec2(1.,.6);N=normalize(vec3((texture2D(uDamp,vW.xz*.9+.013+z).g-texture2D(uDamp,vW.xz*.9-.013+z).g)*.03,1.,(texture2D(uDamp,vW.zx*.9+.013-z).g-texture2D(uDamp,vW.zx*.9-.013-z).g)*.03));}
      vec3 rf=textureLod(uSky,reflect(I,N),mix(4.5,.6,pud)).rgb;rf*=rf*1.35;float fr=.05+.95*pow(1.-max(dot(-I,N),0.),4.);outgoingLight*=1.-.5*pud;outgoingLight+=(rf+vLamp*.14*pud)*(pud+.07*w.g)*clamp(fr*1.6+.14*pud,0.,1.);
      #include <opaque_fragment>`]] : [['#include <opaque_fragment>', `{vec3 V=normalize(vViewPosition);float r=min(1.,rl.b+blurry*.75),F=.04+max(0.,.96-r)*pow(1.-clamp(dot(normal,V),0.,1.),5.);vec3 rf=textureLod(uSky,inverseTransformDirection(reflect(-V,normal),viewMatrix),r*6.).rgb;
      outgoingLight+=rl.a*(rf*rf*F*1.6+(reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.03)))*glint(normal,V,directionalLights[0].direction,r)*2.2+vLamp*F*.35);}
      #include <opaque_fragment>`]])]);
  }; return m;
}

const boxes = list => { const P = new Float32Array(list.length * 108); list.forEach((b, i) => { const g = new THREE.BoxGeometry(...[0, 1, 2].map(k => b.max[k] - b.min[k])).toNonIndexed().translate(...[0, 1, 2].map(k => (b.max[k] + b.min[k]) / 2)); P.set(g.attributes.position.array, i * 108); g.dispose(); }); return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)); };
// loose triangles that all look up: grass
function blades(P, C, lit) { const n = P.length / 3, N = new Float32Array(n * 3), M = new Float32Array(n * 2), H = new Float32Array(n * 4), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { N[i * 3 + 1] = 1; M[i * 2 + 1] = .95; H[i * 4 + 3] = -1; } for (const [k, a, s] of [['position', new Float32Array(P), 3], ['normal', N, 3], ['color', new Float32Array(C), 3], ['mr', M, 2], ['pin', H, 4], ['flick', new Float32Array(n), 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, s)); return bake(g, lit); }

// from, make: where the materials come from. A test brings its own
export function makeLand(R, st, W, SUN, from = stuff(st, R), make = ground) {
  const all = new THREE.Group(), hide = new Culler(), T = { ...from }, aniso = Math.min(4, T.aniso), heaps = {}, mats = {}, tones = () => { T.mine.map = ownSigns(ART, T.aniso); T.mine.visible = true; }; tones();
  // everything that stands around. big: seen from anywhere. wall: that too, but it's flat against something, so its shadow doesn't matter.
  // small: only from up close. mid: in between. under: what sticks out of the islands' sides, one shop for each side
  const shops = [], shop = (max, o = {}) => { const s = new Shop(); s.k.pin = [0, 0, 0, -1]; if (shops.length) s.used = shops[0].s.used; shops.push({ s, max, ...o }); return s; }, to = { big: shop(1e9, { cast: true }), wall: shop(1e9), mid: shop(80), small: shop(52), under: [[0, 1], [0, -1], [2, 1], [2, -1]].map(f => shop(92, { face: [...f, 1.6] })) }; drift(to, W); const lamps = shops.flatMap(q => q.s.lamps), light = lampLight(lamps, { walls: W.solids, air: [0, 0, 0] }), BASE = .92, lit = (v, n, out, fine, from) => { light(v, n, out, fine, from); for (let i = 0; i < 3; i++) out[i] = BASE + out[i] * .62; out[3] = 0; return out; };

  // ---------- walls and ground, with soft shading in the corners ----------
  const hits = (o, d, list) => { let best = REACH; for (const b of list) { let t0 = 0, t1 = best, ok = true; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-7) { if (o[i] <= b.min[i] || o[i] >= b.max[i]) { ok = false; break; } continue; } let a = (b.min[i] - o[i]) / d[i], c = (b.max[i] - o[i]) / d[i]; if (a > c) { const x = a; a = c; c = x; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; } } if (ok && t0 < best) best = t0; } return best; };
  W.solids.forEach((b, i) => { b.id = i + 1; }); for (const b of W.solid) b.id = 0;
  for (const b of W.solids) for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
    const i = (ax + 1) % 3, j = (ax + 2) % 3, at = sg > 0 ? b.max[ax] : b.min[ax], n = [0, 0, 0], side = ax === 0 ? .94 : 1; n[ax] = sg;
    const cuts = q => { const v = [b.min[q]]; for (let x = Math.floor(b.min[q] / CELL + 1 + 1e-6) * CELL; x < b.max[q] - 1e-3; x += CELL) v.push(x); v.push(b.max[q]); return v; }, I = cuts(i), J = cuts(j), pt = (x, y) => { const v = [0, 0, 0]; v[ax] = at; v[i] = x; v[j] = y; return v; };
    for (let a = 0; a + 1 < I.length; a++) for (let c = 0; c + 1 < J.length; c++) {
      const x0 = I[a], x1 = I[a + 1], y0 = J[c], y1 = J[c + 1], mid = pt((x0 + x1) / 2, (y0 + y1) / 2);
      const close = S.near(mid).filter(o => o !== b && o.m !== null && o.min[i] < x1 + SOFT && o.max[i] > x0 - SOFT && o.min[j] < y1 + SOFT && o.max[j] > y0 - SOFT && (sg > 0 ? o.max[ax] > at - .001 && o.min[ax] < at + REACH : o.min[ax] < at + .001 && o.max[ax] > at - REACH)), g = .003;
      const lamp = lamps.some(L => { const d = S.sub(L.p, mid); return S.dot(d, n) > -.5 && S.len(d) < L.r * 4.6 + 2.4; }), fine = ax === 1 && sg > 0 ? 1.35 : 2, marks = W.marks.filter(o => o.min[ax] < at + .1 && o.max[ax] > at && o.min[i] < x1 && o.max[i] > x0 && o.min[j] < y1 && o.max[j] > y0 && ax === 1 && sg > 0);
      const lines = (lo, hi, q) => { const hard = [lo, hi], out = []; for (const o of [...close, ...marks]) for (const x of [o.min[q], o.max[q]]) if (x > lo + 1e-3 && x < hi - 1e-3) hard.push(x); for (const o of close) for (const x of [o.min[q] - SOFT, o.max[q] + SOFT, o.min[q] - .35, o.max[q] + .35]) if (x > lo + .1 && x < hi - .1 && !hard.some(h => Math.abs(h - x) < .12) && !out.some(h => Math.abs(h - x) < .2)) out.push(x); if (lamp) { const m = Math.max(1, Math.round((hi - lo) / fine)); for (let k = 1; k < m; k++) { const x = lo + (hi - lo) * k / m; if (![...hard, ...out].some(h => Math.abs(h - x) < .4)) out.push(x); } } return [...hard, ...out].sort((x, y) => x - y).filter((x, k, l) => !k || x - l[k - 1] > 1e-3); };
      const X = lines(x0, x1, i), Y = lines(y0, y1, j), twins = close.filter(o => Math.abs((sg > 0 ? o.max[ax] : o.min[ax]) - at) < .002 && o.id < b.id), memo = new Map(), glow = new Map(), L = [0, 0, 0, 0];
      const shade = (x, y, mx, my) => {
        if (!close.length) return 1; const m = Math.round(x * 100) + '_' + Math.round(y * 100) + (x < mx) + (y < my); let k = memo.get(m); if (k !== undefined) return k; const o = pt(x + Math.sign(mx - x) * .03, y + Math.sign(my - y) * .03); o[ax] += sg * .015; let sum = 0; const by = close.filter(b => o[0] > b.min[0] - REACH && o[0] < b.max[0] + REACH && o[1] > b.min[1] - REACH && o[1] < b.max[1] + REACH && o[2] > b.min[2] - REACH && o[2] < b.max[2] + REACH); if (!by.length) { memo.set(m, 1); return 1; }
        for (const [r, s, t] of RAYS) { const d = [0, 0, 0]; d[i] = r; d[j] = s; d[ax] = t * sg; sum += hits(o, d, by) / REACH; } k = .4 + .6 * Math.pow(sum / RAYS.length, .85); memo.set(m, k); return k;
      };
      const shine = (x, y, mx, my) => { if (!lamp) return [0, 0, 0]; const m = Math.round(x * 100) + '_' + Math.round(y * 100) + (x < mx) + (y < my); let k = glow.get(m); if (k) return k; const p = pt(x, y); light(p, n, L, true, p.map((v, q) => v + (mid[q] - v) * .03)); k = [L[0] * 2.7, L[1] * 2.7, L[2] * 2.7]; glow.set(m, k); return k; };
      for (let u = 0; u + 1 < X.length; u++) for (let v = 0; v + 1 < Y.length; v++) {
        const mx = (X[u] + X[u + 1]) / 2, my = (Y[v] + Y[v + 1]) / 2, probe = pt(mx, my); probe[ax] += sg * .02; if (close.some(o => S.inside(probe, o))) continue; if (twins.some(o => o.min[i] < mx && o.max[i] > mx && o.min[j] < my && o.max[j] > my)) continue; const { kind, tint, max = 1e9 } = skin(W, b, ax, sg, probe), pile = [kind, ax, sg, max].join();
        const at4 = [[X[u], Y[v]], [X[u + 1], Y[v]], [X[u + 1], Y[v + 1]], [X[u], Y[v + 1]]], k = at4.map(([x, y]) => shade(x, y, mx, my)), q = [pt(X[u] - g, Y[v] - g), pt(X[u + 1] + g, Y[v] - g), pt(X[u + 1] + g, Y[v + 1] + g), pt(X[u] - g, Y[v + 1] + g)], col = k.map(k => (tint || [1, 1, 1]).map(t => t * k * side)), lamp4 = at4.map(([x, y], z) => shine(x, y, mx, my).map(l => l * k[z])), turn = k[0] + k[2] > k[1] + k[3] ? o => o : o => [o[1], o[2], o[3], o[0]]; // (which way to split the square, so the shading runs smooth)
        (heaps[pile] ||= Object.assign(new Heap(), { kind, face: [ax, sg], max })).quad(turn(q), n, turn(col), turn(lamp4), turn(q).map(p => place(kind, p, n)), sg < 0);
      }
    }
  }
  let tris = 0; const add = (g, mat, o = {}) => { const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.receiveShadow = true; Object.assign(m, o); all.add(m); tris += (g.index || g.attributes.position).count / 3; return m; }, piece = (g, mat, o) => Object.assign(new THREE.Mesh(g, mat), { receiveShadow: true, ...o }), solid = [];
  for (const { kind, face, max, ...h } of Object.values(heaps).map(h => ({ kind: h.kind, face: h.face, max: h.max, h }))) { mats[kind] ||= make(st, kind, aniso); for (const g of inPieces(h.h.shape(), 250, 4)) hide.add(piece(g, mats[kind]), { face, max }); }
  // for the shadows plain boxes will do. They're only there while the shadows get drawn
  const caster = add(boxes(W.solids), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), { castShadow: true, receiveShadow: false, visible: false }); solid.push(caster);

  // ---------- everything that stands around ----------
  for (const { s, max, cast, face } of shops) {
    if (Object.keys(s.k.bins).length) for (const g of inPieces(bake(s.k.one(), lit), 300, 4)) hide.add(piece(g, T.whole, { castShadow: !!cast }), { max, face });
    for (const [P, C] of s.raw || []) if (P.length) for (const g of inPieces(blades(P, C, lit), 250, 4)) hide.add(piece(g, T.whole), { max: 42 }); // grass
    for (const ours of [false, true]) { const o = written(s.quads.filter(d => isOwn(d.key) === ours), lit, 2.2); if (o) for (const g of inPieces(o, 100, 4)) hide.add(piece(g, ours ? T.mine : T.cards, { renderOrder: 2 }), { max: s === to.small ? 40 : 1e9, face }); }
  }
  hide.pack(add); solid.push(...hide.packs.filter(p => p.far && p.mesh.material === T.whole).map(p => p.mesh));
  const halos = shops.flatMap(q => q.s.halos); const soft = st(T.halo.clone()); Object.assign(soft.uniforms, T.halo.uniforms, { uFall: { value: 4.2 } }); if (halos.length) add(glows(halos), soft, { renderOrder: 7, frustumCulled: false, receiveShadow: false });
  T.used = to.big.used; T.dress = dresser(lit); const shape = (kit, g = all, at = null) => { const m = new THREE.Mesh(bake(kit.one(), lit, at), T.whole); m.receiveShadow = true; g.add(m); return m; }, live = shops.flatMap(q => q.s.movers).map(f => f(all, shape, T, lit)).filter(Boolean); // (whatever moves by itself)

  // ---------- the big shadow picture ----------
  {
    const N = Math.min(2048, R.capabilities.maxTextureSize), d = new THREE.DepthTexture(N, N, THREE.UnsignedIntType), rt = new THREE.WebGLRenderTarget(N, N, { depthTexture: d, format: THREE.RedFormat, generateMipmaps: false }); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    const box = new THREE.Box3(), v = new THREE.Vector3(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10); cam.position.copy(SUN).multiplyScalar(300); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); for (const b of W.solids) for (let i = 0; i < 8; i++) box.expandByPoint(v.set(i & 1 ? b.max[0] : b.min[0], i & 2 ? b.max[1] : b.min[1], i & 4 ? b.max[2] : b.min[2]).applyMatrix4(cam.matrixWorldInverse));
    cam.left = box.min.x - 1; cam.right = box.max.x + 1; cam.bottom = box.min.y - 1; cam.top = box.max.y + 1; cam.near = -box.max.z - 2; cam.far = -box.min.z + 2; cam.updateProjectionMatrix(); far.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5 - .0012, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const sc = new THREE.Scene(), flat = new THREE.MeshBasicMaterial({ colorWrite: false }); for (const c of solid) { const m = new THREE.Mesh(c.geometry, flat); m.matrixAutoUpdate = false; sc.add(m); } const was = R.getRenderTarget(), auto = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(rt); R.setScissorTest(false); R.clear(true, true, false); R.render(sc, cam); R.setRenderTarget(was); R.shadowMap.enabled = auto; far.map.value = d; flat.dispose();
  }

  // (where two boxes end at the same height, the first one is the one you see)
  const skinAt = p => { const at = p.c.map((v, i) => v - p.n[i] * .02), ax = p.n.findIndex(v => Math.abs(v) > .5), b = S.near(p.c).reduce((a, b) => b.id && S.inside(at, b) && !(a?.id < b.id) ? b : a, null) || S.SOLIDS.find(b => S.inside(at, b)); return b ? skin(W, b, ax, Math.sign(p.n[ax]), p.c.map((v, i) => v + p.n[i] * .02)) : { kind: 'conc', tint: null }; }, C = [0, 0, 0, 0];
  return {
    g: all, tris, hide, lamps, mats, cast(on) { caster.visible = on; }, used: to.big.used, wake: tones, stats: () => Object.fromEntries(Object.entries(heaps).map(([k, h]) => [k, h.p.length / 9])),
    // what the wall looks like where a door gets painted
    skinOf(p) { const { kind, tint } = skinAt(p), t = tint || [1, 1, 1]; return { kind, size: SIZE[kind], grime: 1, uv: v => place(kind, v, p.n), row: () => [0, 9], light: v => { light(v, p.n, C, true); return [0, 1, 2].map(i => t[i] * (1 + C[i] * .4)); } }; },
    passing: e => { for (const f of live) if (f.pass) return f.pass(e); return 0; }, // the express, when it starts to go by: how close it gets
    kindAt: p => skinAt(p).kind, sky: map => { air.sky.value = map; }, live(s, t, dt) { air.now.value = t; for (const f of live) f(s, t, dt); }, poke: e => { for (const f of live) f.poke?.(e); }
  };
}
