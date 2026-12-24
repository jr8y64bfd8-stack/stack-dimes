// Room for Trouble: the hotel. Its walls, its light, and everything that hangs on them.
//
// One rule the eye can learn: wallpaper, carpet and plaster take a door. Wood, brass and glass don't.
// Nobody decides that by hand. Every tile asks the rules (S.takes), so what you see is what you can do.
//
// Pictures and lamps are only for looks, so they get out of the way: hang a door where one of them is and it
// shrinks into the wall until the door is gone (pin). Skirting boards and moldings get cut where a door stands.
// The surfaces of a room are one draw, the trim is one, the pictures are one and the lamp light is one.
import * as THREE from 'three';
import * as S from './sim.js';
import { Kit, tone } from './gear.js';
import { part, dye, grp, mir } from './parts.js';
import { prints, art, spotOf, RATIO, NAMES } from './prints.js';

export const BRASS = 0xf0c265, GOLD = 0xe2b04a, WALNUT = 0x5f3725, DARK = 0x35190f, CREAM = 0xf3e6c8, RED = 0x9c2436, STEEL = 0xc3cad3;
const PLY = Object.fromEntries(NAMES.map((k, i) => [k, i])), V = a => new THREE.Vector3(...a), lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// how big one repeat of a pattern is, in meters
const SIZE = { keys: 1, fans: 1.2, arrows: 1.4, bells: 1.2, moons: 1.5, diamonds: 1.5, shells: 1.4, steps: 1.3, tin: 1.2, wood: 1.1, leather: .8, tiles: 1, parquet: 1.7, quilt: 1.1 };
// inks that are the same in every room
const HOUSE = { tin: [0xefe0bf, 0xcdb380, 0xfbf1d8, 0], wood: [0x6f4129, 0x3f2114, 0xa06a3e, GOLD], flute: [0x7a4a2e, 0x2c160d, 0xb98050, GOLD], leather: [0x7a1c2c, 0x3f0c17, BRASS, 0xb84054], tiles: [0xe9dcc0, 0x2b3550, 0xffffff, 0x8a93a8], quilt: [0xf2e4cd, 0xc9ad8c, GOLD, 0xfffaf0], lamp: [0x5a3a22, 0xfff0c8, GOLD, 0xfff6dc], parquet: [0x8a5832, 0x4a2a16, 0xb98350, 0] };

// ---------- where the doors are, for everything that has to make room ----------
const NOWHERE = new THREE.Matrix4().makeTranslation(0, 0, 1e4);
const hang = { uDoor: { value: [NOWHERE.clone(), NOWHERE.clone()] }, uReach: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uCut: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uGrow: { value: [0, 0] } };
// p: a portal or null. reach: how far the door and its open leaf go left, right, down and up of the middle. cut: the frame itself, half its width, down and up. k: 0 to 1, how much of it is there
const M = new THREE.Matrix4();
export function makeRoom(i, p, reach, cut, k) { if (!p) { hang.uDoor.value[i].copy(NOWHERE); return; } M.set(p.r[0], p.u[0], p.n[0], p.c[0], p.r[1], p.u[1], p.n[1], p.c[1], p.r[2], p.u[2], p.n[2], p.c[2], 0, 0, 0, 1); hang.uDoor.value[i].copy(M).invert(); hang.uReach.value[i].set(...reach); hang.uCut.value[i].set(...cut, 0); hang.uGrow.value[i] = k; }
const PIN = 'attribute vec4 pin;uniform mat4 uDoor[2];uniform vec4 uReach[2];uniform float uGrow[2];float stay(){float k=1.;if(pin.w>0.)for(int i=0;i<2;i++){vec3 q=(uDoor[i]*vec4(pin.xyz,1.)).xyz;vec4 r=uReach[i];if(abs(q.z)<.7&&q.x>-r.x-pin.w&&q.x<r.y+pin.w&&q.y>-r.z-pin.w&&q.y<r.w+pin.w)k=min(k,1.-uGrow[i]);}return k;}';

// ---------- the four materials ----------
let made = null;
export function stuff(st, R) {
  if (made) return made; const aniso = Math.min(8, R.capabilities.getMaxAnisotropy()), ink = { value: Array.from({ length: NAMES.length * 4 }, () => new THREE.Color()) }, swap = (sh, kind, list) => { for (const [a, b] of list) { if (!sh[kind].includes(a)) console.warn('three.js words this differently now:', a); sh[kind] = sh[kind].replace(a, b); } };
  const skin = st(new THREE.MeshLambertMaterial({ vertexColors: true })); skin.customProgramCacheKey = () => 'hotel walls'; // ply: where in the pattern, and which one
  skin.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uPly: { value: prints(aniso) }, uInk: ink }); swap(sh, 'vertexShader', [['#include <common>', '#include <common>\nattribute vec3 ply;varying vec3 vPly;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvPly=ply;']]);
    swap(sh, 'fragmentShader', [['#include <common>', `#include <common>\nuniform sampler2DArray uPly;uniform vec3 uInk[${NAMES.length * 4}];varying vec3 vPly;`], ['#include <map_fragment>', 'vec4 pl=texture(uPly,vec3(vPly.xy,floor(vPly.z+.5)));int pk=int(vPly.z+.5)*4;vec3 ink=mix(mix(mix(uInk[pk],uInk[pk+1],pl.r),uInk[pk+2],pl.g),uInk[pk+3],pl.b);diffuseColor.rgb*=ink*(.8+.2*pl.a);']]); };
  // wood, brass, enamel and glowing glass in one. Every corner brings its own finish
  const lux = st(new THREE.MeshStandardMaterial({ vertexColors: true, envMap: studio(R), envMapIntensity: .95 })); lux.customProgramCacheKey = () => 'hotel trim';
  lux.onBeforeCompile = sh => { Object.assign(sh.uniforms, hang); swap(sh, 'vertexShader', [['#include <common>', '#include <common>\n' + PIN + 'attribute vec2 mr;varying vec2 vMR;varying vec4 vAt;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvMR=mr;transformed=mix(pin.xyz,transformed,stay());vAt=vec4((modelMatrix*vec4(transformed,1.)).xyz,pin.w==0.?1.:0.);']]);
    swap(sh, 'fragmentShader', [['#include <common>', '#include <common>\nvarying vec2 vMR;varying vec4 vAt;uniform mat4 uDoor[2];uniform vec4 uCut[2];'], ['#include <map_fragment>', 'if(vAt.w>.5)for(int i=0;i<2;i++){vec3 q=(uDoor[i]*vec4(vAt.xyz,1.)).xyz;vec4 c=uCut[i];if(abs(q.x)<c.x&&q.y>-c.y&&q.y<c.z&&q.z>-.05&&q.z<.5)discard;}'], ['#include <roughnessmap_fragment>', 'float roughnessFactor=vMR.y;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=max(0.,vMR.x);'], ['#include <emissivemap_fragment>', 'if(vMR.x<0.){totalEmissiveRadiance=diffuseColor.rgb;diffuseColor.rgb=vec3(0.);}']]); };
  const cards = st(new THREE.MeshLambertMaterial({ map: art(aniso), vertexColors: true })); cards.customProgramCacheKey = () => 'hotel pictures';
  cards.onBeforeCompile = sh => { Object.assign(sh.uniforms, hang); swap(sh, 'vertexShader', [['#include <common>', '#include <common>\n' + PIN], ['#include <begin_vertex>', '#include <begin_vertex>\ntransformed=mix(pin.xyz,transformed,stay());']]); };
  // the soft light around a lamp. It always faces you, and it's drawn closer than the lamp is, so the wall behind doesn't cut it in half
  const halo = st(new THREE.ShaderMaterial({ uniforms: hang, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: PIN + 'attribute vec3 shape;attribute vec3 tint;varying vec2 v;varying vec3 c;void main(){v=shape.xy;c=tint;vec4 p=viewMatrix*vec4(position,1.);float l=length(p.xyz),k=max(.35,1.-shape.z*.95/max(l,.1));p.xyz*=k;p.xy+=shape.xy*shape.z*k*stay();gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec2 v;varying vec3 c;void main(){float d=min(1.,length(v)),a=pow(1.-d,2.4)+.35*pow(max(0.,1.-d*2.6),2.);gl_FragColor=vec4(c*a,1.);\n#include <colorspace_fragment>\n}' }));
  return made = { skin, lux, cards, halo, ink };
}
// a warm room for the brass to reflect: a few lamps, a pale ceiling, red below
function studio(R) {
  const sc = new THREE.Scene(), slab = (x, y, z, w, h, d, v, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(v) })); m.position.set(x, y, z); sc.add(m); };
  sc.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7a5a48).multiplyScalar(.85), side: THREE.BackSide }))); slab(0, -9.6, 0, 19, .5, 19, .5, 0x7a2a30); slab(0, 9.6, 0, 19, .5, 19, 1.1, 0xf3e0ba);
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6], [0, 0]]) slab(x, 8, z, 3, .6, 3, 9, 0xffdca0); for (const [x, y, z, w, d] of [[-9.4, 3, -3, .4, 2.4], [9.4, 3, 3, .4, 2.4], [-3, 3, 9.4, 2.4, .4], [3, 3, -9.4, 2.4, .4]]) slab(x, y, z, w, 5, d, 5, 0xffe2b4); slab(-9.4, 1, 5, .4, 7, 4, 1.6, 0xc6d8ff);
  const g = new THREE.PMREMGenerator(R), env = g.fromScene(sc, .03).texture; g.dispose(); sc.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return env;
}

// ---------- light ----------
// lamps: p is where, r how far it carries, c its color. Worked out once for every corner of the room. More than 7.5 times r away a lamp does nothing
export const lampLight = (H, lamps) => { const [ar, ag, ab] = H.air || [.5, .485, .55]; for (const L of lamps) L.end = (L.r * 7.5) ** 2; return (v, n, out) => {
  const up = n[1] < -.5 ? 1.55 : n[1] > .5 ? 1.14 : 1; let r = ar * up, g = ag * up, b = ab * up;
  for (const L of lamps) { const x = L.p[0] - v[0], y = L.p[1] - v[1], z = L.p[2] - v[2], q = x * x + y * y + z * z; if (q > L.end) continue; const l = Math.sqrt(q) + .001, a = (1 - (q / L.end) ** 2) * (Math.max(0, (n[0] * x + n[1] * y + n[2] * z) / l) * .75 + .25) / (.35 + q / (L.r * L.r)); r += L.c[0] * a; g += L.c[1] * a; b += L.c[2] * a; }
  out[0] = r / (1 + r * .28); out[1] = g / (1 + g * .28); out[2] = b / (1 + b * .28); return out; }; };
const WARM = [1, .67, .36], SOFT = [1, .75, .48];

// ---------- the pieces ----------
const UP = [0, 1, 0], frame = (p, n) => { const u = Math.abs(n[1]) > .5 ? [0, 0, -1] : UP, r = S.cross(u, n); return new THREE.Matrix4().set(r[0], u[0], n[0], p[0], r[1], u[1], n[1], p[1], r[2], u[2], n[2], p[2], 0, 0, 0, 1); }; // built facing you, then hung on the wall at p
const move = (m, a) => V(a).applyMatrix4(m).toArray();
class Shop { // collects everything that gets built for a room
  constructor() { this.k = new Kit(); this.k.pin = [0, 0, 0, 0]; this.lamps = []; this.halos = []; this.quads = []; }
  hang(p, n, r, f) { const k = this.k; k.pin = [...p, r]; k.base = frame(p, n); f(k, k.base); k.pin = [0, 0, 0, 0]; k.base = null; }
  halo(at, size, c, a, pin) { this.halos.push({ at, size, c: c.map(v => v * a), pin }); }
  card(key, m, w, h, pin, { z = .03, y = 0, x = 0, bright = 0 } = {}) { this.quads.push({ key, p: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => move(m, [x + a * w / 2, y + b * h / 2, z])), n: V([0, 0, 1]).transformDirection(m).toArray(), pin, bright }); }
  // a lamp on a wall
  sconce(p, n) { this.hang(p, n, .26, (k, m) => { k.box(0, 0, .02, .13, .36, .05, BRASS, 'metal', { b: .012 }); k.box(0, .2, .02, .07, .07, .035, BRASS, 'metal', { b: .012 }); k.box(0, -.2, .02, .07, .07, .035, BRASS, 'metal', { b: .012 }); k.box(0, -.1, .09, .05, .05, .13, BRASS, 'metal', { b: .01 }); k.rod([0, -.13, .16], [0, -.03, .16], .03, .055, BRASS, 'metal', { sides: 10 }); k.rod([0, -.03, .16], [0, .17, .16], .058, .1, 0xffe0a6, 'glow', { sides: 8, flat: true }); this.halo(move(m, [0, .08, .16]), .85, WARM, .5, k.pin); this.lamps.push({ p: move(m, [0, .12, .3]), c: WARM, r: 1.2 }); }); }
  // a lamp with arms. at: where it hangs from. drop: how far down. R: how wide
  chandelier(at, drop, R = .8, n = 8) { const y = at[1] - drop, k = this.k, pin = k.pin = [...at, .35]; k.base = new THREE.Matrix4().makeTranslation(at[0], y, at[2]).scale(V([R / .8, R / .8, R / .8])); const top = drop / (R / .8);
    k.rod([0, .2, 0], [0, top, 0], .017, .017, BRASS, 'metal', { sides: 8 }); k.rod([0, top - .05, 0], [0, top, 0], .06, .13, BRASS, 'metal', { sides: 14 }); k.box(0, .12, 0, .2, .26, .2, BRASS, 'metal', { b: .04 }); k.box(0, -.12, 0, .1, .2, .1, BRASS, 'metal', { b: .02 }); k.ball(0, -.26, 0, .05, BRASS, 'metal', { detail: 1 }); k.ring(0, .02, 0, .56, .014, BRASS, 'metal', { rx: Math.PI / 2, seg: 32 });
    for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n, c = Math.cos(a), q = Math.sin(a); k.pipe([[c * .1, .08, q * .1], [c * .42, -.12, q * .42], [c * .72, .02, q * .72]], .017, BRASS, 'metal', 8); k.rod([c * .72, .02, q * .72], [c * .72, .07, q * .72], .055, .06, BRASS, 'metal', { sides: 8 }); k.box(c * .72, .17, q * .72, .06, .18, .06, 0xffe6b4, 'glow', { b: .015 }); this.halo(move(k.base, [c * .72, .19, q * .72]), .3, WARM, .6, pin); }
    this.halo([at[0], y + .1, at[2]], 1.5 * R / .8, WARM, .11, pin); this.lamps.push({ p: [at[0], y - .1, at[2]], c: SOFT, r: 2 + R * .8 }); k.pin = [0, 0, 0, 0]; k.base = null; }
  // a lamp tight against the ceiling
  bowl(at, r = .32) { const k = this.k, pin = k.pin = [...at, r]; k.base = new THREE.Matrix4().makeTranslation(...at); k.rod([0, 0, 0], [0, -.05, 0], r * .8, r, BRASS, 'metal', { sides: 20 }); k.put(new THREE.SphereGeometry(r * .92, 18, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, .55, 1).translate(0, -.05, 0), 0xffe6b4, 'glow'); k.ball(0, -.05 - r * .52, 0, .028, BRASS, 'metal', { detail: 1 }); this.halo([at[0], at[1] - .25, at[2]], 1.3, WARM, .4, pin); this.lamps.push({ p: [at[0], at[1] - .4, at[2]], c: SOFT, r: 1.9 }); k.pin = [0, 0, 0, 0]; k.base = null; }
  // a picture in a gold frame. w: how wide
  picture(key, p, n, w) { const h = w / RATIO(key), e = Math.min(.07, w * .08); this.hang(p, n, Math.max(w, h) * .5, (k, m) => { for (const s of [-1, 1]) { k.box(s * (w / 2 + e * .5), 0, .035, e * 1.5, h + e * 2.4, .07, GOLD, 'metal', { b: e * .3 }); k.box(0, s * (h / 2 + e * .5), .035, w + e * 2.4, e * 1.5, .07, GOLD, 'metal', { b: e * .3 }); } k.box(0, -h / 2 - e * 2.1, .02, .26, .05, .02, BRASS, 'metal', { b: .005 }); this.card(key, m, w, h, k.pin); }); }
  plate(key, p, n, w) { const h = w / RATIO(key); this.hang(p, n, w * .5, (k, m) => { k.box(0, 0, .015, w + .06, h + .06, .03, BRASS, 'metal', { b: .01 }); this.card(key, m, w, h, k.pin, { z: .032 }); }); }
  // a sign on two chains. at: its middle. top: the ceiling
  sign(key, at, n, w, top) { const h = w / RATIO(key), k = this.k, pin = k.pin = [at[0], top, at[2], .3], m = k.base = frame(at, n); k.box(0, 0, 0, w + .1, h + .1, .06, BRASS, 'metal', { b: .015 }); for (const s of [-1, 1]) { k.rod([s * w * .4, h / 2 + .04, 0], [s * w * .4, top - at[1], 0], .012, .012, BRASS, 'metal', { sides: 6 }); k.ball(s * w * .4, h / 2 + .06, 0, .03, BRASS, 'metal', { detail: 1 }); } this.card(key, m, w, h, pin, { z: .034, bright: .35 }); this.card(key, frame(at, n.map(v => -v)), w, h, pin, { z: .034, bright: .35 }); k.pin = [0, 0, 0, 0]; k.base = null; }
  // a window. Only ever in a wood wall, so nothing has to make room for it
  window(key, p, n, w) { const h = w / RATIO(key), k = this.k; k.base = frame(p, n); for (const s of [-1, 1]) { k.box(s * (w / 2 + .035), 0, .04, .09, h + .16, .08, CREAM, 'shell', { b: .012 }); k.box(0, s * (h / 2 + .035), .04, w + .16, .09, .08, CREAM, 'shell', { b: .012 }); } k.slab(-.012, -h / 2, .02, .012, h / 2, .045, BRASS, 'metal'); for (const y of [-h / 6, h / 6]) k.slab(-w / 2, y - .012, .02, w / 2, y + .012, .045, BRASS, 'metal'); k.box(0, -h / 2 - .09, .08, w + .24, .05, .16, CREAM, 'shell', { b: .012 }); this.card(key, k.base, w, h, [0, 0, 0, 0], { z: .016, bright: 1 }); k.base = null; this.lamps.push({ p: S.add(p, S.mul(n, .5)), c: [.24, .26, .5], r: 1.1 }); }
  phone(p, n) { this.hang(p, n, .34, k => { k.box(0, 0, .04, .34, .62, .08, WALNUT, 'wood', { b: .015 }); k.box(0, 0, .085, .28, .54, .02, DARK, 'wood', { b: .008 }); for (const s of [-1, 1]) k.ball(s * .065, .17, .11, .05, BRASS, 'metal', { detail: 1 }); k.rod([0, .03, .09], [0, .03, .2], .05, .03, 0x1c1a1a, 'dark', { sides: 12 }); k.rod([0, .03, .2], [0, .03, .25], .035, .06, BRASS, 'metal', { sides: 12 }); k.box(.21, .02, .09, .06, .3, .06, 0x1c1a1a, 'dark', { b: .02 }); for (const y of [.15, -.11]) k.rod([.21, y, .1], [.21, y - .01, .16], .035, .045, 0x1c1a1a, 'dark', { sides: 10 }); k.box(0, -.18, .12, .26, .03, .12, WALNUT, 'wood', { b: .008 }); }); }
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
  const out = []; for (const l of lines.values()) {  l.w.sort((a, b) => a[0] - b[0]); let c = null; for (const [a, b] of l.w) if (c && a <= c.b + .012) c.b = Math.max(c.b, b); else out.push(c = { ...l, a, b }); } return out.filter(l => l.b - l.a > .45); // (short ones are the ends of posts)
}
// boards along the floor, plaster along the ceiling, and a torn edge where the floor stops
function trim(k, L) {
  const put = (l, d0, d1, y0, y1, color, mat) => { const p = [0, 0, 0], q = [0, 0, 0], o = l.ax === 1 ? l.k : l.ax, s = l.ax === 1 ? l.side : l.sg, base = l.ax === 1 ? l.y : l.at; p[l.run] = l.a; q[l.run] = l.b; p[o] = base + Math.min(s * d0, s * d1); q[o] = base + Math.max(s * d0, s * d1); p[1] = y0; q[1] = y1; k.slab(...p, ...q, color, mat); };
  let seed = 3; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const l of L) {
    if (l.ax !== 1 && l.kind === 'in' && l.side < 0) { put(l, 0, .034, l.y, l.y + .15, DARK, 'wood'); put(l, 0, .046, l.y + .15, l.y + .178, GOLD, 'metal'); }
    if (l.ax !== 1 && l.kind === 'in' && l.side > 0) { put(l, 0, .05, l.y - .2, l.y - .1, CREAM, 'cloth'); put(l, 0, .1, l.y - .1, l.y, CREAM, 'cloth'); put(l, 0, .064, l.y - .222, l.y - .2, GOLD, 'metal'); }
    if (l.ax === 1) { put(l, -.05, .012, l.at - .004, l.at + .014, GOLD, 'metal'); put(l, 0, .012, l.at - .16, l.at - .004, DARK, 'wood'); const p = [0, 0, 0], q = [0, 0, 0]; for (let a = l.a; a < l.b - .04;) { const w = Math.min(l.b - a, .09 + rnd() * .09), d = .012 + rnd() * .05; p[l.run] = a + .006; q[l.run] = a + w - .004; p[l.k] = l.y + Math.min(0, l.side * d); q[l.k] = l.y + Math.max(0, l.side * d); p[1] = l.at - .075 - rnd() * .02; q[1] = l.at - .03; k.slab(...p, ...q, rnd() < .5 ? 0x9a6a3e : 0x7d5230, 'wood'); a += w; } }
  }
}
// wood walls get panels: find the biggest rectangles of bare wood and put a molding in each
function panels(k, tiles) {
  const planes = new Map(); for (const t of tiles) { const id = [t.ax, t.sg, Math.round(t.mid[t.ax] * 100)].join(); if (!planes.has(id)) planes.set(id, []); planes.get(id).push(t); } const out = [];
  for (const list of planes.values()) {
    const { ax, sg, i, j } = list[0], at = list[0].mid[ax], glue = (rects, a) => { const b = 1 - a; rects.sort((p, q) => p.lo[b] - q.lo[b] || p.hi[b] - q.hi[b] || p.lo[a] - q.lo[a]); const res = []; for (const r of rects) { const l = res.at(-1); if (l && Math.abs(l.lo[b] - r.lo[b]) < .004 && Math.abs(l.hi[b] - r.hi[b]) < .004 && Math.abs(l.hi[a] - r.lo[a]) < .004) l.hi[a] = r.hi[a]; else res.push(r); } return res; };
    let rects = list.map(t => ({ lo: [t.x0, t.y0], hi: [t.x1, t.y1] })); const Y = i === 1 ? 0 : 1; rects = glue(glue(rects, ax === 1 ? 0 : 1 - Y), ax === 1 ? 1 : Y);
    for (const r of rects) { const w = [r.hi[0] - r.lo[0], r.hi[1] - r.lo[1]], long = w[0] > w[1] ? 0 : 1, n = Math.max(1, Math.round(w[long] / 2.1)); if (Math.min(...w) < .34 || w[long] < .5) continue;
      const P = (a, b, d) => { const p = [0, 0, 0]; p[ax] = at + sg * d; p[i] = a; p[j] = b; return p; }, bar = (a0, b0, a1, b1, d0, d1, c, m) => { const p = P(a0, b0, d0), q = P(a1, b1, d1); k.slab(...p.map((v, x) => Math.min(v, q[x])), ...p.map((v, x) => Math.max(v, q[x])), c, m); };
      for (let s = 0; s < n; s++) { const lo = [...r.lo], hi = [...r.hi]; lo[long] = r.lo[long] + w[long] * s / n; hi[long] = r.lo[long] + w[long] * (s + 1) / n; const [a, b, c, d] = [lo[0] + .07, lo[1] + .07, hi[0] - .07, hi[1] - .07]; out.push({ ax, sg, lo: P(...lo, 0), hi: P(...hi, 0), w: [hi[0] - lo[0], hi[1] - lo[1]], i, j }); for (const q of [[a, b, c, b + .035], [a, d - .035, c, d], [a, b, a + .035, d], [c - .035, b, c, d]]) bar(...q, 0, .022, 0x9a6238, 'wood'); bar(a + .1, b + .1, c - .1, d - .1, 0, .014, 0x7f4c2f, 'wood'); } }
  } return out;
}

// ---------- a whole room ----------
const LONG = b => { const w = [0, 1, 2].map(i => b.max[i] - b.min[i]), l = w.indexOf(Math.max(...w)); return { w, l, thin: w.filter((v, i) => i !== l && v < .6).length === 2 }; };
// tiles come from walls.js, with k: how much light reaches each corner past the walls around it. air(point): is it in the room?
export function suite(L, H, tiles, air, T) {
  const g = new THREE.Group(), shop = new Shop(), k = shop.k, hall = L.hall, C = [0, 0, 0], N = tiles.length * 6, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), B = new Float32Array(N * 3), U = new Float32Array(N * 3); let last = null, x = 0;
  // which paper, which carpet, and in what colors
  for (const [name, inks] of Object.entries({ ...HOUSE, ...H.inks })) inks.forEach((h, i) => T.ink.value[PLY[name] * 4 + i].setHex(h));
  const kindOf = t => {
    const up = t.n[1]; if (t.lit) return up > .5 ? 'tiles' : up < -.5 ? 'lamp' : t.mid[1] < hall.min[1] + .95 ? 'wood' : 'leather';
    if (t.b.prop) { t.long = LONG(t.b); return t.long.thin && t.ax !== t.long.l ? 'flute' : 'wood'; }
    const fit = S.takes(T.s, t.mid, t.n, last); if (fit) last = fit; t.fits = !!fit; if (!fit) return up > .5 ? 'parquet' : 'wood';
    if (up > .5) { t.rug = (H.runner || []).find(r => S.inside(t.probe, r, .03)); return t.rug ? 'runner' : H.carpet; } return up < -.5 ? 'tin' : H.paper;
  };
  for (const t of tiles) t.kind = kindOf(t);
  H.furnish?.(shop, L); const rooms = tiles.filter(t => !t.lit && !t.b.prop); trim(k, seams(rooms, air)); const wood = panels(k, rooms.filter(t => !t.fits && t.n[1] < .5)); H.wood?.(shop, wood.filter(p => p.ax !== 1)); posts(k, tiles); const lift = liftFront(shop, L, H);
  const light = lampLight(H, shop.lamps);
  for (const t of tiles) {
    const id = PLY[t.kind], z = SIZE[t.kind] || 1, r = S.cross(UP, t.n), flat = Math.abs(t.n[1]) > .5, uv = t.at.map(v => {
      if (t.kind === 'flute') { const o = [0, 1, 2].find(i => i !== t.ax && i !== t.long.l); return [(v[o] - t.b.min[o]) / t.long.w[o], v[t.long.l]]; }
      if (t.kind === 'runner') { const q = t.rug, o = q.max[0] - q.min[0] < q.max[2] - q.min[2] ? 0 : 2, w = q.max[o] - q.min[o]; return [(v[o] - q.min[o]) / w, (o ? v[0] : -v[2]) / w]; }
      if (t.kind === 'lamp') { const d = hall.max[2] - hall.min[2], w = hall.max[0] - hall.min[0], c = Math.min(w, d); return [(v[0] - hall.min[0]) / c, (v[2] - hall.min[2]) / c]; }
      return flat ? [v[0] / z, -v[2] / z] : [S.dot(v, r) / z, (v[1] - (t.lit ? hall.min[1] : 0)) / z]; });
    const c = t.at.map((v, i) => { light(v, t.n, C); const a = t.lit ? .55 + .45 * t.k[i] : t.k[i] ** 1.25; return t.kind === 'lamp' ? [1.25, 1.14, .92] : [C[0] * a, C[1] * a, C[2] * a]; });
    for (const o of t.order) { P.set(t.at[o], x * 3); Q.set(t.n, x * 3); B.set(c[o], x * 3); U[x * 3] = uv[o][0]; U[x * 3 + 1] = uv[o][1]; U[x * 3 + 2] = id; x++; }
  }
  const add = (geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; Object.assign(m, o); g.add(m); return m; }, geo = (o) => { const q = new THREE.BufferGeometry(); for (const [n, [a, s]] of Object.entries(o)) q.setAttribute(n, new THREE.BufferAttribute(a, s)); return q; };
  add(geo({ position: [P, 3], normal: [Q, 3], color: [B, 3], ply: [U, 3] }), T.skin);
  // props throw shadows, the walls don't need to. The shapes that do it are only there while the shadows get drawn
  let caster = null; const casts = tiles.filter(t => t.b.prop && !t.lit), D = new Float32Array(casts.length * 18); let y = 0; for (const t of casts) for (const o of t.order) { D.set(t.at[o], y); y += 3; } if (y) caster = add(geo({ position: [D, 3] }), SHADOW, { castShadow: true, receiveShadow: false, visible: false });
  const lit = o => { const p = o.attributes.position.array, n = o.attributes.normal.array, c = o.attributes.color.array, f = o.attributes.mr.array, a = [0, 0, 0], b = [0, 0, 0]; for (let i = 0; i < c.length; i += 3) { const m = f[i / 3 * 2]; if (m < 0) continue; a[0] = p[i]; a[1] = p[i + 1]; a[2] = p[i + 2]; b[0] = n[i]; b[1] = n[i + 1]; b[2] = n[i + 2]; light(a, b, C); for (let q = 0; q < 3; q++) c[i + q] *= m > .5 ? .55 + .45 * C[q] : C[q]; } return o; };
  add(lit(k.one()), T.lux);
  if (shop.quads.length) { const n = shop.quads.length, p = new Float32Array(n * 18), q = new Float32Array(n * 18), c = new Float32Array(n * 18), u = new Float32Array(n * 12), h = new Float32Array(n * 24); shop.quads.forEach((d, i) => { const [l, b, r, t] = spotOf(d.key), uv = [[l, b], [r, b], [r, t], [l, t]]; [0, 1, 2, 0, 2, 3].forEach((o, j) => { const at = i * 6 + j; light(d.p[o], d.n, C); p.set(d.p[o], at * 3); q.set(d.n, at * 3); c.set(C.map(v => v * .9 + d.bright), at * 3); u.set(uv[o], at * 2); h.set(d.pin, at * 4); }); }); add(geo({ position: [p, 3], normal: [q, 3], color: [c, 3], uv: [u, 2], pin: [h, 4] }), T.cards); }
  if (shop.halos.length) { const n = shop.halos.length, p = new Float32Array(n * 18), s = new Float32Array(n * 18), c = new Float32Array(n * 18), h = new Float32Array(n * 24); shop.halos.forEach((d, i) => [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach((v, j) => { const at = i * 6 + j; p.set(d.at, at * 3); s.set([...v, d.size], at * 3); c.set(d.c, at * 3); h.set(d.pin, at * 4); })); add(geo({ position: [p, 3], shape: [s, 3], tint: [c, 3], pin: [h, 4] }), T.halo, { renderOrder: 6, frustumCulled: false }); }
  const live = [lift.live, ...movers(g, L, H, T, light)].filter(Boolean); if (lift.g) g.add(lift.g);
  return { g, cast(on) { if (caster) caster.visible = on; }, live(s, t, dt) { for (const f of live) f(s, t, dt); }, poke: e => { for (const f of live) f.poke?.(e); }, stats: { tiles: tiles.length, lamps: shop.lamps.length, pictures: shop.quads.length } };
}
const SHADOW = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
// a foot and a head for every upright post, where you can see it start and end (some stand in the floor of a gallery)
function posts(k, tiles) {
  const by = new Map(); for (const { b, long, lit, at } of tiles) { if (!long?.thin || lit || long.l !== 1) continue; if (!by.has(b)) by.set(b, [99, -99]); const r = by.get(b); for (const v of at) { r[0] = Math.min(r[0], v[1]); r[1] = Math.max(r[1], v[1]); } }
  for (const [b, [lo, hi]] of by) { const e = .035, put = (y0, y1, w, c, m) => k.slab(b.min[0] - e * w, y0, b.min[2] - e * w, b.max[0] + e * w, y1, b.max[2] + e * w, c, m); put(lo, lo + .22, 1, DARK, 'wood'); put(lo + .22, lo + .25, 1.4, GOLD, 'metal'); put(hi - .26, hi, 1, 0x7a4a2e, 'wood'); put(hi - .29, hi - .26, 1.4, GOLD, 'metal'); }
}

// ---------- the lift: the way out of every room ----------
function mouth(L) { // which way the lit hallway opens
  const h = L.hall, c = [0, 1, 2].map(i => (h.min[i] + h.max[i]) / 2); for (const [ax, s] of [[2, 1], [2, -1], [0, 1], [0, -1]]) { const p = [c[0], h.min[1] + 1, c[2]]; p[ax] = (s > 0 ? h.max : h.min)[ax] + s * .2; if (L.air.some(a => a !== h && !(a.min.every((v, i) => v === h.min[i]) && a.max.every((v, i) => v === h.max[i])) && S.inside(p, a))) { const n = [0, 0, 0]; n[ax] = s; const o = [c[0], h.min[1], c[2]]; o[ax] = (s > 0 ? h.max : h.min)[ax]; return { o, n, w: h.max[2 - ax] - h.min[2 - ax], h: h.max[1] - h.min[1], d: h.max[ax] - h.min[ax] }; } } return null;
}
const LIFT = [1, .8, .5];
function liftFront(shop, L, H) {
  const m = mouth(L); if (!m) return {}; const { o, n, w, h, d } = m, k = shop.k, F = frame(o, n), way = H.lift || {}; k.base = F;
  if (!way.bare) for (const s of [-1, 1]) { k.box(s * (w / 2 + .11), (h + .1) / 2, .06, .22, h + .1, .13, BRASS, 'metal', { b: .02 }); for (const q of [-.05, .05]) k.slab(s * (w / 2 + .11) + q - .014, .3, .12, s * (w / 2 + .11) + q + .014, h - .1, .135, DARK, 'dark'); k.box(s * (w / 2 + .11), .13, .075, .27, .26, .17, GOLD, 'metal', { b: .02 }); }
  const y = h + .14, W = w + .5; k.box(0, y, .075, W, .28, .16, BRASS, 'metal', { b: .025 }); k.slab(-W / 2 + .06, y - .02, .15, W / 2 - .06, y + .02, .165, DARK, 'dark'); for (const [i, q] of [.78, .56, .36].entries()) k.box(0, y + .2 + i * .1, .055, W * q, .11, .12 - i * .02, i & 1 ? GOLD : BRASS, 'metal', { b: .015 });
  k.box(0, .006, .02, w, .012, .3, BRASS, 'metal', { b: .004 }); // the sill
  { const c = y + (way.dial ?? .52), r = way.r || .36; k.put(new THREE.CylinderGeometry(r, r, .05, 28, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, c, .06), CREAM, 'cloth'); k.ring(0, c, .085, r, .024, BRASS, 'metal', { arc: Math.PI, seg: 40 }); k.box(0, c - .02, .07, r * 2 + .1, .05, .09, BRASS, 'metal', { b: .012 }); for (let i = 0; i < 7; i++) { const a = Math.PI * (i + .5) / 7; k.box(Math.cos(a) * r * .8, c + Math.sin(a) * r * .8, .088, .014, .055, .008, DARK, 'dark', { b: .002, rz: a - Math.PI / 2 }); } }
  // inside: a rail to hold on to, the number of the floor, and a lamp
  const z = -d; for (const s of [-1, 1]) { k.rod([s * (w / 2 - .09), .98, -.3], [s * (w / 2 - .09), .98, z + .09], .02, .02, BRASS, 'metal', { sides: 8 }); for (const q of [-.45, z / 2, z + .3]) k.rod([s * (w / 2 - .09), .98, q], [s * (w / 2), .98, q], .014, .014, BRASS, 'metal', { sides: 6 }); k.slab(s > 0 ? w / 2 - .03 : -w / 2, .93, z, s > 0 ? w / 2 : -w / 2 + .03, .97, -.02, GOLD, 'metal'); }
  k.rod([-w / 2 + .09, .98, z + .09], [w / 2 - .09, .98, z + .09], .02, .02, BRASS, 'metal', { sides: 8 }); k.slab(-w / 2, .93, z, w / 2, .97, z + .03, GOLD, 'metal'); k.box(0, 1.62, z + .03, .74, .62, .05, BRASS, 'metal', { b: .02 }); k.box(0, 1.62, z + .055, .64, .52, .02, 0x1c1511, 'dark', { b: .006 }); shop.card('n' + (L.no || 1), F, .56, .46, [0, 0, 0, 0], { y: 1.62, z: z + .068, bright: .5 });
  shop.halo(move(F, [0, h - .35, z / 2]), 1.5, LIFT, .34, [0, 0, 0, 0]); shop.lamps.push({ p: move(F, [0, h - .4, z / 2]), c: LIFT, r: 1.5 }, { p: move(F, [0, h * .6, .5]), c: LIFT, r: .7 }); k.base = null;
  return { live: null, F, m };
}

// ---------- the things that move. Each one hands back what it does in every picture ----------
const OFF = 0x9a3b2a, ON = 0xa6f56a, DK = 0x2b2320, ORANGE = 0xf58a35;
// what a desk bell is waiting for, as a sign over the lift: the trunk's face, or a weight for the heavy ones
const FACE = { trunk: [[0, 0, 0, .6, .6, .04, ORANGE], ...mir([[.255, .255, .01, .13, .13, .04, 0xffb566], [.255, -.255, .01, .13, .13, .04, 0xffb566], [.11, .05, .025, .08, .13, .02, DK]]), [0, -.1, .025, .12, .045, .02, DK]], heavy: [[0, -.12, 0, .6, .36, .05, DK], [0, .1, 0, .46, .1, .05, DK], ...mir([[.11, .2, 0, .06, .13, .05, DK]]), [0, .27, 0, .28, .06, .05, DK]] };
function movers(g, L, H, T, light) {
  const out = [], mesh = (f, to = g) => { const k = new Kit(); f(k); const m = new THREE.Mesh(k.one(), T.lux); m.receiveShadow = true; to.add(m); return m; }, m = mouth(L);
  if (m) {
    const at = new THREE.Group(); at.applyMatrix4(frame(m.o, m.n)); g.add(at); const way = H.lift || {}, y = m.h + .14 + (way.dial ?? .52), r = way.r || .36, arrow = mesh(k => { k.box(0, r * .4, 0, .03, r * .8, .018, RED, 'shell', { b: .005 }); k.box(0, r * .82, 0, .075, .075, .018, RED, 'shell', { b: .005, rz: Math.PI / 4 }); k.ball(0, 0, .005, .045, BRASS, 'metal', { detail: 1 }); }, at); arrow.position.set(0, y, .105); let turn = L.door ? 1.15 : 0;
    const leaves = []; if (L.door) { // two brass doors that slide apart
      const D = L.door, ax = m.n[0] ? 0 : 2, off = ((D.min[ax] + D.max[ax]) / 2 - m.o[ax]) * (m.n[0] || m.n[2]), w = m.w / 2, h = m.h; for (const s of [-1, 1]) { const q = mesh(k => { k.box(0, h / 2, 0, w, h, .07, 0xd9a748, 'metal', { b: .008 }); k.slab(s * -(w / 2) - .012, 0, -.04, s * -(w / 2) + .012, h, .04, DARK, 'dark'); for (const z of [.04]) { for (let i = 0; i < 5; i++) k.slab(-w / 2 + .1 + i * (w - .2) / 4 - .011, .14, z - .005, -w / 2 + .1 + i * (w - .2) / 4 + .011, h * .42, z + .012, BRASS, 'metal'); for (const [a, b] of [[.12, .14], [h * .42, h * .42 + .03], [h * .47, h * .47 + .02], [h - .14, h - .11]]) k.slab(-w / 2 + .06, a, z - .005, w / 2 - .06, b, z + .012, BRASS, 'metal'); for (let i = 0; i < 6; i++) { const a = i / 5 * 1.45 + .06, l = w * .86; k.limb([s * -(w / 2 - .02), h * .5, z], [s * (-(w / 2 - .02) + Math.sin(a) * l), h * .5 + Math.min(Math.cos(a) * l, h * .42), z], .035, .02, 1.6, BRASS, 'metal', .004); } k.ring(s * -(w / 2), h * .5, z, w * .2, .018, BRASS, 'metal', { arc: Math.PI, from: s > 0 ? -Math.PI / 2 : Math.PI / 2, seg: 24 }); } }, at); q.position.z = off; q.userData.s = s; leaves.push(q); }
      L.pads.forEach((p, i) => { const s = grp(at, (i - (L.pads.length - 1) / 2) * 1.12, y + r + .72, .05); const box = mesh(k => { k.box(0, 0, 0, 1.0, 1.0, .1, BRASS, 'metal', { b: .03 }); k.box(0, 0, .035, .88, .88, .06, DARK, 'dark', { b: .01 }); }, s), lamp = part([[0, 0, .075, .8, .8, .03, OFF]]); s.add(lamp, part(FACE[p.need > 1 ? 'heavy' : 'trunk'], 0, 0, .11)); out.push(st => dye(lamp, st.pads[i].on ? ON : OFF)); });
    }
    out.push((st, t, dt) => { const want = L.door ? 1.15 * (1 - st.door) : 0; turn += (want - turn) * Math.min(1, dt * 7); arrow.rotation.z = turn + Math.sin(t * 2.3) * .02; for (const q of leaves) q.position.x = q.userData.s * (m.w / 4 + st.door * (m.w / 2 - .02)); });
  }
  // desk bells, big enough to stand on
  L.pads.forEach((P, i) => {
    const w = P.max[0] - P.min[0], d = P.max[2] - P.min[2], x = (P.min[0] + P.max[0]) / 2, z = (P.min[2] + P.max[2]) / 2, y = P.min[1], r = Math.min(w, d) / 2 - .1; mesh(k => { k.box(x, y + .03, z, w, .06, d, DARK, 'wood', { b: .02 }); k.ring(x, y + .062, z, r + .03, .022, BRASS, 'metal', { rx: Math.PI / 2, seg: 44 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(x + a * (w / 2 - .1), y + .055, z + b * (d / 2 - .1), .16, .03, .16, BRASS, 'metal', { b: .01 }); });
    const dome = mesh(k => { k.put(new THREE.SphereGeometry(r, 40, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .2 / r, 1), 0xffd27a, 'metal'); k.rod([0, .19, 0], [0, .225, 0], r * .1, r * .1, BRASS, 'metal', { sides: 14 }); k.rod([0, .225, 0], [0, .25, 0], r * .17, r * .15, BRASS, 'metal', { sides: 18 }); }); dome.position.set(x, y + .045, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(r + .055, r + .105, 44).rotateX(-Math.PI / 2), T.glow(i)); ring.position.set(x, y + .064, z); g.add(ring); let dip = 0;
    out.push((st, t, dt) => { const q = st.pads[i], to = Math.max(q.t, q.short ? .3 + Math.sin(t * 30) * .05 : 0); dip += (to - dip) * Math.min(1, dt * 22); dome.position.y = y + .045 - dip * .19; dome.rotation.z = Math.sin(t * 47) * .012 * Math.max(0, 1 - Math.abs(dip - to) * 0) * (Math.abs(to - dip) > .02 ? 1 : 0); ring.material.color.setHex(q.on ? ON : P.need > 1 ? 0xe0a13c : 0xff8a4a); });
  });
  for (const b of L.jelly || []) out.push(bed(g, b, T, light));
  for (const q of L.glass || []) glass(g, q, T, mesh);
  return out;
}
// tall panes in brass frames
function glass(g, q, T, mesh) {
  const v = [0, 1, 2].map(i => q.max[i] - q.min[i]), o = v[0] > v[2] ? 0 : 2, a = 2 - o, c = (q.min[a] + q.max[a]) / 2, P = (t, y, e) => { const p = [0, y, 0]; p[o] = t; p[a] = c + e; return p; }, n = Math.max(1, Math.round(v[o] / 1.15)), bar = (k, t0, t1, y0, y1, e, col, mat = 'metal') => k.slab(...P(t0, y0, -e), ...P(t1, y1, e), col, mat), y = q.min[1], h = v[1];
  mesh(k => { bar(k, q.min[o], q.max[o], y, y + .2, v[a] / 2 + .02, DARK, 'wood'); bar(k, q.min[o], q.max[o], y + .2, y + .23, v[a] / 2 + .035, BRASS); bar(k, q.min[o], q.max[o], y + h - .07, y + h + .02, v[a] / 2 + .025, BRASS); bar(k, q.min[o], q.max[o], y + h - .74, y + h - .7, v[a] / 2 + .008, BRASS); bar(k, q.min[o], q.max[o], y + 1.05, y + 1.08, v[a] / 2 + .006, BRASS);
    for (let i = 0; i <= n; i++) { const t = q.min[o] + v[o] * i / n; bar(k, Math.max(q.min[o], t - .03), Math.min(q.max[o], t + .03), y + .2, y + h, v[a] / 2 + .012, BRASS); if (i < n) for (let j = 1; j < 4; j++) { const u = t + v[o] / n * j / 4; bar(k, u - .01, u + .01, y + h - .7, y + h - .07, v[a] / 2 + .004, BRASS); } } });
  const m = new THREE.Mesh(new THREE.BoxGeometry(...v), T.glass); m.position.set(...[0, 1, 2].map(i => (q.min[i] + q.max[i]) / 2)); m.renderOrder = 3; g.add(m);
}
// the bed. It gives back what you put in
function bed(g, b, T, light) {
  const v = [0, 1, 2].map(i => b.max[i] - b.min[i]), at = new THREE.Group(), P = [], I = [], C = [], U = []; at.position.set((b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2); g.add(at);
  // a soft box: n by m little squares on every side, its edges rounded off. tint colors the same quilt
  const soft = (x, y, z, w, h, d, r, tint, n = 9) => { const q = new THREE.BoxGeometry(w, h, d, n, 3, n), p = q.attributes.position, m = q.attributes.normal, base = P.length / 3; for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)], s = [w, h, d], c = a.map((t, k) => Math.max(-s[k] / 2 + r, Math.min(s[k] / 2 - r, t))), e = S.sub(a, c), l = S.len(e), o = l > 1e-6 ? S.add(c, S.mul(e, r / l)) : a, f = Math.abs(m.getY(i)) > .5 ? [a[0], a[2]] : Math.abs(m.getX(i)) > .5 ? [a[2], a[1]] : [a[0], a[1]]; P.push(x + o[0], y + o[1], z + o[2]); C.push(...tint); U.push(f[0] / 1.1, f[1] / 1.1, PLY.quilt); } for (const i of q.index.array) I.push(base + i); q.dispose(); };
  const white = [1, .97, .92], red = lin(0xb23246).map(t => t * 1.5), blue = lin(0x3c5f94).map(t => t * 1.4); soft(0, v[1] / 2, 0, v[0], v[1] - .02, v[2], .09, white, 11); soft(0, v[1] * .5 + .02, v[2] * .16, v[0] + .07, v[1] + .02, v[2] * .7, .09, red, 11); soft(0, v[1] + .022, -v[2] * .19, v[0] + .05, .05, v[2] * .1, .024, white, 9); for (const s of [-1, 1]) soft(s * v[0] * .24, v[1] + .07, -v[2] * .36, v[0] * .4, .2, v[2] * .19, .09, white, 5); soft(0, v[1] + .1, -v[2] * .29, v[0] * .2, .2, v[2] * .12, .08, blue, 4);
  const q = new THREE.BufferGeometry(), rest = Float32Array.from(P), c = [0, 0, 0]; q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('ply', new THREE.Float32BufferAttribute(U, 3)); q.setIndex(I); q.computeVertexNormals(); const nn = q.attributes.normal; for (let i = 0; i < C.length; i += 3) { light([P[i] + at.position.x, P[i + 1] + at.position.y, P[i + 2] + at.position.z], [nn.array[i], nn.array[i + 1], nn.array[i + 2]], c); for (let j = 0; j < 3; j++) C[i + j] *= c[j]; } q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Mesh(q, T.skin); m.receiveShadow = m.castShadow = true; m.frustumCulled = false; at.add(m); let a = 0, t = 9, X = 0, Z = 0, still = true;
  const live = (s, now, dt) => { t += dt; const amp = a * Math.exp(-t * 2.6); if (amp < .004) { if (still) return; still = true; } else still = false; const p = q.attributes.position, w = Math.sin(t * 15) * amp, hop = Math.max(0, Math.sin(Math.min(1, t * 1.7) * Math.PI)) * a * .5;
    for (let i = 0; i < p.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], up = Math.min(1, y / v[1]), d = Math.hypot(x - X, z - Z), ring = Math.cos(d * 3.4 - t * 13) * amp * Math.exp(-d * .5) * Math.min(1, t * 9 + .3), pillow = y > v[1] + .0 && z < -v[2] * .22; p.setXYZ(i, x * (1 + w * .1 * (1 - Math.abs(up - .5))), y - ring * up * .3 + (pillow ? hop : 0), z * (1 + w * .1 * (1 - Math.abs(up - .5)))); } p.needsUpdate = true; if (!still) q.computeVertexNormals(); };
  live.poke = e => { if (Math.abs(b.min[0] - e.box.min[0]) > .01 || Math.abs(b.min[2] - e.box.min[2]) > .01) return; a = Math.min(1, .25 + e.v / 16); t = 0; X = e.at[0] - at.position.x; Z = e.at[2] - at.position.z; }; return live;
}
// its frame: four posts, with bars between them at the head and the foot
export function bedstead(shop, b) { const k = shop.k; for (const [z, h] of [[b.min[2] - .07, 1.3], [b.max[2] + .07, .86]]) { const y = b.min[1], x0 = b.min[0] - .06, x1 = b.max[0] + .06, w = x1 - x0; for (const x of [x0, x1]) { k.rod([x, y, z], [x, y + h, z], .045, .04, BRASS, 'metal', { sides: 12 }); k.ball(x, y + h + .06, z, .078, BRASS, 'metal'); k.rod([x, y, z], [x, y + .06, z], .07, .06, DARK, 'dark', { sides: 12 }); } k.pipe([[x0, y + h - .12, z], [x0 + w * .2, y + h + .02, z], [(x0 + x1) / 2, y + h + (h > 1 ? .2 : .08), z], [x1 - w * .2, y + h + .02, z], [x1, y + h - .12, z]], .028, BRASS, 'metal', 30); k.rod([x0, y + .3, z], [x1, y + .3, z], .024, .024, BRASS, 'metal', { sides: 8 }); for (let i = 1; i < 9; i++) { const t = i / 9, x = x0 + w * t, top = h - .1 + Math.sin(t * Math.PI) * (h > 1 ? .28 : .15); k.rod([x, y + .3, z], [x, y + top, z], .014, .014, BRASS, 'metal', { sides: 6 }); k.ball(x, y + .3 + (top - .3) * .55, z, .03, BRASS, 'metal', { detail: 0 }); } } }
