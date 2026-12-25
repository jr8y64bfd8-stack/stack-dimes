// Room for Trouble: the twelve goofs. You can be any of them, and they're waiting for a train out there, too.
// Feet at 0, facing -z, same as makeBody in gear.js, and live() takes the same walk, go, air, pitch, t and h.
//
// A goof is built out of many soft shapes that hang on each other, so he can wobble. Before he gets drawn, all of them melt into one
// (fuse): every corner remembers which part it belongs to, and the parts move in the shader. One goof, one draw.
import * as THREE from 'three';
import { Kit, tone, spot, SHOT, MINI, GOOFS } from './gear.js';
import { inPieces } from './cull.js';
import { grp } from './parts.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), INK = 0x1d1b20, CREAM = 0xfffaf0, STEEL = 0xc3cad3, sin = Math.sin, cos = Math.cos, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
// fine: how smooth he gets. 1 up close in the gear screen, about half of that out in the world
// rough: how he looks from across the street. A third of the corners, and nothing on him that's smaller than a thumb
let fine = 1, rough = false, twice = false; const cut = (n, least = 6) => Math.max(rough ? Math.ceil(least * .6) : least, Math.round(n * fine)), THUMB = .045;
class Soft extends Kit { // the same shapes, with as many corners as he needs
  put(geo, c, mat, m, flat) { if (rough) { geo.computeBoundingSphere(); if (geo.boundingSphere.radius * (m ? m.getMaxScaleOnAxis() : 1) < THUMB) { geo.dispose(); return this; } } return super.put(geo, c, mat, m, flat); }
  ball(x, y, z, r, c, mat, o = {}) { return super.ball(x, y, z, r, c, mat, { ...o, detail: rough ? +(r > .1) : Math.max(1, (o.detail ?? 2) - (fine < .8 ? 1 : 0)) }); }
  ring(x, y, z, R, r, c, mat, o = {}) { return rough && r < .018 ? this : super.ring(x, y, z, R, r, c, mat, { ...o, seg: cut(o.seg || 40, 12) }); }
  pipe(pts, r, c, mat, seg = 20, sides = 9) { return rough && r < .018 ? this : super.pipe(pts, r, c, mat, cut(seg, 5), cut(sides, 5)); }
  rod(a, b, r0, r1, c, mat, o = {}) { return super.rod(a, b, r0, r1, c, mat, { ...o, sides: cut(o.sides || 16, 5) }); }
}
// see: how much of it you can't see through. Those get drawn last
const kit = (to, f, x = 0, y = 0, z = 0, see = 1) => { const k = new Soft(), g = grp(to, x, y, z); f(k); g.userData = { k, see }; if (twice) { const was = fine; fine = .15; rough = true; f(g.userData.far = new Soft()); rough = false; fine = was; } return g; };
const two = f => { f(-1); f(1); };
const orb = (k, x, y, z, r, c, mat = 'shell', sx = 1, sy = 1, sz = 1) => k.put(new THREE.SphereGeometry(r, cut(52), cut(38)), c, mat, spot(x, y, z).multiply(new THREE.Matrix4().makeScale(sx, sy, sz))); // a smoother ball, for where one color meets another

// ---------- soft shapes ----------
// a ball of clay, pushed around by fn
function clay(fn, w = 40, h = 28) {
  w = cut(w, 8); h = cut(h, 6);
  const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position, q = V3(0, 0, 0); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); fn(q); p.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals(); const n = g.attributes.normal, a = V3(0, 0, 0), b = V3(0, 0, 0), W = w + 1;
  for (let r = 0; r <= h; r++) { if (r === 0 || r === h) { a.set(0, 0, 0); for (let i = 0; i < W; i++) a.add(b.fromBufferAttribute(n, r * W + i)); a.normalize(); for (let i = 0; i < W; i++) n.setXYZ(r * W + i, a.x, a.y, a.z); } else { a.fromBufferAttribute(n, r * W).add(b.fromBufferAttribute(n, r * W + w)).normalize(); n.setXYZ(r * W, a.x, a.y, a.z); n.setXYZ(r * W + w, a.x, a.y, a.z); } }
  return g;
}
// spun on a potter's wheel. pts: [radius, height], bottom to top
const pot = (pts, n = 34, sides = 44) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(cut(n, pts.length + 2)).map(p => (p.x = Math.max(0, p.x), p)), cut(sides, 12));
// a fat tube bent forward or back. pts: [height, depth, radius]. from, to: which stretch of it
function worm(pts, from = 0, to = 1, n = 40, sides = 30, wide = 1) {
  n = cut(n, 8); sides = cut(sides, 10);
  const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), P = [], N = [], I = [], at = u => c.getPoint(clamp(u)), rows = Math.max(3, Math.round(n * (to - from))), broad = typeof wide === 'function' ? wide : () => wide;
  for (let i = 0; i <= rows; i++) {
    const u = from + (to - from) * i / rows, q = at(u), a = at(u - .004), b = at(u + .004), dy = b.x - a.x, dz = b.y - a.y, l = Math.hypot(dy, dz) || 1, ty = dy / l, tz = dz / l, slope = (b.z - a.z) / l, r = Math.max(0, q.z), W = broad(u);
    for (let j = 0; j <= sides; j++) { const t = j / sides * Math.PI * 2, x = cos(t), k = sin(t), ny = -tz * k, nz = ty * k, m = V3(x / W, ny - ty * slope, nz - tz * slope).normalize(); P.push(x * r * W, q.x + ny * r, q.y + nz * r); N.push(m.x, m.y, m.z); if (i < rows && j < sides) { const o = i * (sides + 1) + j; I.push(o, o + 1, o + sides + 1, o + 1, o + sides + 2, o + sides + 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const a = V3(P[I[0] * 3], P[I[0] * 3 + 1], P[I[0] * 3 + 2]), mid = rows / 2 | 0, o = mid * (sides + 1) + 3, tri = [o, o + 1, o + sides + 1].map(i => V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])), f = tri[1].sub(tri[0]).cross(tri[2].sub(tri[0])); if (f.dot(V3(N[o * 3], N[o * 3 + 1], N[o * 3 + 2])) < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); return g;
}
const cap = (r, open) => new THREE.SphereGeometry(r, cut(24, 12), cut(8, 4), 0, Math.PI * 2, 0, open).rotateX(-Math.PI / 2); // a round patch on a ball, facing front

// ---------- eyes ----------
// lid: the color of the eyelid. open: 1 is wide awake, .5 is bored. yaw, pitch: which way the whole eye points
function eye(to, x, y, z, r, { lid = null, open = .92, yaw = 0, pitch = 0, pupil = .62, iris = null, drift = 0 } = {}) {
  const g = grp(to, x, y, z), ball = grp(g); g.rotation.set(pitch, yaw, 0, 'YXZ');
  kit(ball, k => { k.put(new THREE.SphereGeometry(r, cut(26, 12), cut(20, 9)), CREAM, 'shell'); if (iris) k.put(cap(r * 1.012, pupil * 1.55), iris, 'shell'); k.put(cap(r * 1.022, pupil), INK, 'shell'); k.put(cap(r * 1.034, pupil * .3).applyMatrix4(spot(0, 0, 0, .3, .3)), 0xffffff, 'glow'); });
  const flap = lid === null ? null : kit(g, k => k.put(new THREE.SphereGeometry(r * 1.075, cut(26, 12), cut(10, 5), 0, Math.PI * 2, 0, Math.PI / 2), lid, 'shell'));
  return { g, open, look(a, b, shut = 0) { ball.rotation.set(b, a + drift, 0, 'YXZ'); if (flap) flap.rotation.x = -1.5 + 2.8 * open * (1 - shut); else g.scale.y = 1 - .9 * shut; } };
}

// ---------- hands and feet ----------
const mitt = (k, y, r, c, s) => { k.ball(0, y, 0, r, c, 'cloth', { sy: 1.05, sz: 1.1 }); k.ball(-s * r * .75, y + r * .15, -r * .55, r * .46, c, 'cloth'); };
const FEET = {
  sneaker(k, y, c, s, big = 1) { k.put(clay(q => { q.x *= .085 * big; q.z = q.z * .15 * big - .05 * big; q.y = Math.max(-.35, q.y) * .085 * big; if (q.z < -.05 * big) q.y *= .8; }, 24, 16), c, 'cloth', spot(0, y + .055 * big, 0)); k.put(clay(q => { q.x = Math.sign(q.x) * Math.abs(q.x) ** .8 * .094 * big; q.z = Math.sign(q.z) * Math.abs(q.z) ** .8 * .162 * big - .05 * big; q.y = Math.sign(q.y) * Math.abs(q.y) ** .4 * .022 * big; }, 24, 12), CREAM, 'cloth', spot(0, y + .022 * big, 0)); for (let i = 0; i < 2; i++) k.box(0, y + (.116 - i * .02) * big, (-.06 - i * .045) * big, .075 * big, .012, .016, CREAM, 'cloth', { rx: .35 }); },
  bare(k, y, c, s) { k.ball(0, y + .045, -.05, .1, c, 'cloth', { sx: .95, sy: .5, sz: 1.35 }); for (let i = -1; i < 2; i++) k.ball(i * .058, y + .035, -.17 + Math.abs(i) * .018, .038, c, 'cloth'); },
  bird(k, y, c) { for (const a of [-.5, 0, .5]) k.limb([0, y + .02, 0], [sin(a) * .2, y + .016, -cos(a) * .2], .03, .026, .8, c, 'cloth'); k.limb([0, y + .02, 0], [0, y + .016, .09], .026, .024, .8, c, 'cloth'); },
  flipper(k, y, c, s) { const m = (x, yy, z, ry = 0) => spot(0, y, 0, 0, -s * .3).multiply(spot(x, yy, z, 0, ry)); k.ball(0, y + .05, 0, .078, c, 'shell', { sy: .8, sz: 1.2, detail: 3 }); const o = new THREE.Shape(); o.moveTo(-.05, 0); o.lineTo(-.125, .3); o.quadraticCurveTo(-.07, .27, -.045, .32); o.quadraticCurveTo(0, .29, .045, .32); o.quadraticCurveTo(.07, .27, .125, .3); o.lineTo(.05, 0); k.put(new THREE.ExtrudeGeometry(o, { depth: .022, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 2 }).rotateX(-Math.PI / 2), c, 'shell', m(0, .012, .0)); for (const a of [-.22, 0, .22]) k.put(new THREE.BoxGeometry(.016, .016, .24), tone(c, .78), 'shell', m(-a * .5, .045, -.16, a)); },
  boot(k, y, c) { k.ball(0, y + .07, -.055, .085, c, 'shell', { sx: .98, sy: .85, sz: 1.45 }); k.box(0, y + .015, -.05, .175, .034, .27, INK, 'dark'); },
  robot(k, y, c) { k.box(0, y + .035, -.05, .2, .07, .3, c, 'shell', { ty: .7, b: .02 }); k.box(0, y + .01, -.05, .21, .022, .31, INK, 'dark'); }
};

// ---------- the skeleton they all share ----------
function rig({ hip, legs, arms }) {
  const g = new THREE.Group(), body = grp(g, 0, hip, 0), eyes = [];
  const L = [-1, 1].map(s => { const o = grp(g, s * legs.x, hip, legs.z || 0); kit(o, k => { if (legs.r) k.rod([0, .03, 0], [0, -hip + .06, 0], legs.r, legs.r1 || legs.r, legs.color, legs.mat || 'cloth'); legs.more?.(k, s, -hip); FEET[legs.foot](k, -hip, legs.shoe ?? legs.color, s, legs.big); }); return o; });
  const A = [-1, 1].map(s => { const o = grp(body, s * arms.x, arms.y, arms.z || 0); o.scale.setScalar(arms.scale || 1); if (arms.make) kit(o, k => arms.make(k, s)); else kit(o, k => { k.pipe([[0, 0, 0], [s * .035, -arms.len * .5, .01], [0, -arms.len, 0]], arms.r, arms.color, arms.mat || 'cloth', 14, 12); k.ball(0, 0, 0, arms.r * 1.05, arms.color, arms.mat || 'cloth'); mitt(k, -arms.len - (arms.hand || .06) * .5, arms.hand || .06, arms.glove ?? arms.color, s); }); return o; });
  const palm = grp(A[1], 0, -arms.len - (arms.hand || .06) * .5, 0); return { g, body, L, A, palm, eyes, hip };
}

// ---------- the twelve ----------
const MAKE = {
  nub(C) {
    const D = tone(C, .72), r = rig({ hip: .19, legs: { x: .16, r: .075, color: C, foot: 'bare' }, arms: { x: .335, y: .34, len: .24, r: .043, hand: .068, color: C } });
    kit(r.body, k => {
      k.put(pot([[0, -.06], [.22, -.05], [.35, .06], [.375, .24], [.335, .48], [.25, .7], [.13, .82], [0, .85]]), C, 'shell');
      k.ball(0, .37, -.285, .19, 0x4a1420, 'cloth', { sx: 1.12, sy: .42, sz: .42 }); k.pipe([[-.215, .4, -.27], [-.12, .315, -.355], [0, .295, -.385], [.12, .315, -.355], [.215, .4, -.27]], .043, tone(C, .9), 'shell', 26, 12);
      k.box(-.105, .385, -.372, .07, .11, .045, CREAM, 'shell', { rz: .16, b: .016 }); k.box(.085, .365, -.38, .055, .075, .045, 0xf4e4b4, 'shell', { rz: -.2, b: .016 });
      for (const [x, y, z, q] of [[.3, .5, .14, .05], [.33, .3, .16, .035], [-.28, .55, .15, .042], [-.1, .62, .235, .06], [.12, .5, .29, .05], [-.2, .3, .3, .055], [.05, .2, .365, .04]]) k.ball(x, y, z, q, D, 'shell', { sz: .7, sx: .9 });
    });
    r.eyes.push(eye(r.body, -.125, .72, -.185, .15, { lid: D, open: .95, yaw: .12 }), eye(r.body, .145, .68, -.2, .095, { lid: D, open: .66, yaw: -.2 })); r.apart = true; return r;
  },

  lefty(C) {
    const W = 0xf3eee0, r = rig({ hip: .2, legs: { x: .115, z: .02, r: .036, color: tone(C, .75), foot: 'sneaker', shoe: 0xd9412f }, arms: { x: .225, y: .5, z: .04, len: .25, r: .032, hand: .062, color: W } });
    const P = [[1.0, .07, .235], [.9, .065, .222], [.7, .06, .225], [.45, .06, .232], [.24, .06, .238], [.1, -.04, .19], [.065, -.2, .155], [.06, -.31, .14], [.06, -.39, .095], [.06, -.425, 0]], broad = u => 1 + .75 * ease((u - .55) / .3);
    kit(r.body, k => {
      const band = [[0, .05, C], [.05, .085, W], [.085, .135, C], [.135, .17, W], [.17, .22, C], [.22, .84, W], [.84, 1, C]]; for (const [a, b, c] of band) k.put(worm(P, a, b, 60, 40, broad), c, 'cloth');
      k.ring(0, 1.0, .07, .222, .026, tone(C, .85), 'cloth', { rx: Math.PI / 2 }); k.put(new THREE.CircleGeometry(.215, 30).rotateX(-Math.PI / 2), 0x2a2622, 'cloth', spot(0, .985, .07)); orb(k, 0, .15, .13, .2, C, 'cloth', 1.12, .98, .92);
      k.pipe([[-.1, .5, -.165], [-.04, .455, -.185], [.04, .455, -.185], [.115, .52, -.155]], .009, INK, 'cloth', 16, 6); for (const [x, y] of [[-.075, .485], [-.025, .455], [.025, .455], [.08, .49]]) k.limb([x, y - .026, -.182 + Math.abs(x) * .2], [x, y + .026, -.182 + Math.abs(x) * .2], .012, .012, 1, INK, 'cloth');
      // the button eye, sewn on with yellow thread
      k.put(new THREE.CylinderGeometry(.078, .078, .03, cut(30, 12)), 0x7a3b24, 'shell', spot(.105, .7, -.155, Math.PI / 2 - .06, 0, -.45)); k.ring(.112, .7, -.172, .067, .012, 0x94502f, 'shell', { ry: -.45 }); for (const a of [.8, -.8]) k.limb([.115 - cos(a) * .026, .7 - sin(a) * .026, -.184 - cos(a) * .012], [.115 + cos(a) * .026, .7 + sin(a) * .026, -.184 + cos(a) * .012], .013, .013, 1, 0xf6c83e, 'cloth');
      k.ball(.13, .145, -.335, .055, 0x2a2622, 'cloth', { sz: .7, rx: -.7 });
    });
    const toe = kit(r.body, k => { k.ball(0, 0, -.02, .05, 0xf2b48f, 'shell', { sz: 1.15 }); k.ball(0, .022, -.055, .026, 0xffe2cf, 'shell', { sy: .5 }); }, .13, .165, -.345);
    r.eyes.push(eye(r.body, -.095, .72, -.135, .115, { yaw: .15, pupil: .55 })); r.extra = s => { toe.rotation.set(.6 + sin(s.t * 6) * .25 * (sin(s.t * .9) > 0), sin(s.t * 4) * .3, 0); toe.position.y = .16 + Math.max(0, sin(s.t * .9)) * .02; }; return r;
  },

  detour(C) {
    const F = 0x3a3745, r = rig({ hip: .19, legs: { x: .125, r: .05, color: F, foot: 'sneaker', shoe: tone(C, .9) }, arms: { x: .25, y: .2, len: .2, r: .038, hand: .062, color: F } });
    kit(r.body, k => { orb(k, 0, .19, 0, .285, F, 'cloth', 1, .88, 1); k.ball(0, .09, -.262, .034, 0x18161c, 'cloth', { sx: 1.7, sy: .7, sz: .5 }); });
    const cone = grp(r.body, 0, .305, .01); kit(cone, k => {
      k.box(0, 0, 0, .7, .055, .7, tone(C, .82), 'shell', { b: .02 }); const R = y => .3 - y * .4, seg = (a, b, c, o = 0) => k.rod([0, a, 0], [0, b, 0], R(a) + o, R(b) + o, c, 'shell', { sides: 44 }); seg(.02, .2, C); seg(.2, .33, CREAM, .003); seg(.33, .43, C); seg(.43, .52, CREAM, .003); seg(.52, .66, C); k.ball(0, .66, 0, R(.66), C, 'shell', { sy: .5 }); k.ring(0, .03, 0, .298, .018, tone(C, .82), 'shell', { rx: Math.PI / 2 });
      k.box(-.1, .13, -.24, .1, .016, .006, tone(C, .6), 'cloth', { rz: .5, rx: -.3 }); k.box(.12, .1, .235, .14, .014, .006, tone(C, .6), 'cloth', { rz: -.3, rx: .3 });
    });
    r.eyes.push(eye(r.body, -.105, .235, -.205, .108, { lid: F, open: .8, yaw: .1, pupil: .66 }), eye(r.body, .105, .235, -.205, .108, { lid: F, open: .8, yaw: -.1, pupil: .66 }));
    let z = 0, v = 0; r.extra = s => { const want = -r.body.rotation.z * 1.2 + (s.air ? sin(s.t * 9) * .12 : 0); v += ((want - z) * 90 - v * 5) * s.dt; z += v * s.dt; cone.rotation.z = clamp(z, -.4, .4); cone.rotation.x = sin(s.t * 1.7) * .03 + s.go * .07; cone.position.y = .305 + s.air * (.1 + sin(s.t * 13) * .03) + Math.max(0, sin(s.t * .8) - .93) * 1.6 * (1 - s.go); }; return r;
  },

  crumbs(C) {
    const D = tone(C, .62), PK = 0xe08a78, r = rig({ hip: .27, legs: { x: .11, z: .0, r: .02, color: PK, foot: 'bird' }, arms: { x: .29, y: .42, z: .04, len: .36, hand: .03, make(k, s) { k.put(clay(q => { const v = (1 - q.y) / 2; q.x *= .055; q.z = q.z * .15 * (1.15 - v * .55) + v * .03; q.y = q.y * .23 - .2; }, 24, 20), tone(C, 1.12), 'cloth'); for (const y of [-.22, -.31]) k.box(s * .008, y, .015, y < -.3 ? .07 : .1, .032, .24 - (y < -.3 ? .05 : 0), D, 'cloth'); } } });
    kit(r.body, k => {
      k.put(clay(q => { q.x *= .325; q.y *= .33; q.z *= .38; if (q.z < 0) q.y += q.z * -.18; else q.y += q.z * .05; q.y += .27; }), C, 'cloth'); orb(k, 0, .235, -.13, .272, tone(C, 1.18), 'cloth', .98, .95, .98);
      for (const [a, c] of [[-.28, D], [.28, D], [0, tone(C, .8)]]) k.put(new THREE.BoxGeometry(.15, .045, .36), c, 'cloth', spot(sin(a) * .3, .3 + (a ? 0 : .02), .43, -.28, a)); for (const a of [-.28, 0, .28]) k.put(new THREE.BoxGeometry(.152, .047, .06), INK, 'cloth', spot(sin(a) * .42, .345 + (a ? 0 : .02), .43 + cos(a) * .15, -.28, a));
    });
    const head = grp(r.body, 0, .42, -.1); kit(head, k => {
      const N = [[0, .04, .23], [.14, .0, .19], [.28, -.03, .15], [.42, -.04, .14]]; k.put(worm(N, 0, .42, 30), 0x7a5aa8, 'shell'); k.put(worm(N, .42, .74, 30), 0x3f9a7c, 'shell'); k.put(worm(N, .74, 1, 30), C, 'cloth'); k.ball(0, .47, -.05, .175, C, 'cloth', { sz: 1.05, detail: 4 });
      k.put(new THREE.ConeGeometry(.045, .15, 14), 0x4a4650, 'shell', spot(0, .445, -.285, -Math.PI / 2 - .18)); two(s => k.ball(s * .028, .49, -.225, .034, CREAM, 'shell', { sz: 1.2 }));
      for (const [x, h] of [[-.03, .07], [0, .1], [.035, .06]]) k.limb([x * .4, .62, -.04], [x, .63 + h, -.0], .022, .014, .6, D, 'cloth');
    });
    // the bread
    const slice = grp(head, 0, .215, -.02); { const sh = (g, hole) => { const o = new THREE.Shape(); o.moveTo(-.27 * g, -.28 * g); o.lineTo(.27 * g, -.28 * g); o.quadraticCurveTo(.31 * g, -.28 * g, .3 * g, -.2 * g); o.lineTo(.28 * g, .06 * g); o.bezierCurveTo(.42 * g, .14 * g, .34 * g, .33 * g, .16 * g, .3 * g); o.quadraticCurveTo(0, .34 * g, -.16 * g, .3 * g); o.bezierCurveTo(-.34 * g, .33 * g, -.42 * g, .14 * g, -.28 * g, .06 * g); o.lineTo(-.3 * g, -.2 * g); o.quadraticCurveTo(-.31 * g, -.28 * g, -.27 * g, -.28 * g); const q = new THREE.Path(); q.absellipse(0, .01, hole, hole, 0, Math.PI * 2, true); o.holes.push(q); return o; };
      kit(slice, k => { k.put(new THREE.ExtrudeGeometry(sh(1.06, .172), { depth: .06, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, -.03), 0xb8743a, 'cloth'); k.put(new THREE.ExtrudeGeometry(sh(.95, .168), { depth: .096, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -.048), 0xf7e3b4, 'cloth'); }); }
    slice.rotation.set(-Math.PI / 2 - .62, 0, Math.PI + .1);
    two(s => r.eyes.push(eye(head, s * .115, .52, -.105, .088, { yaw: -s * .75, iris: 0xf08a2c, pupil: .42, drift: s * .15 }))); r.wild = true;
    r.extra = s => { const f = s.walk * 5.2 * 2; head.position.z = -.1 + (((f / 6.283 % 1) + 1) % 1 < .3 ? -.06 : .03) * s.go * (1 - s.air); head.rotation.y = (1 - s.go) * Math.round(sin(s.t * .9) * 1.6) * .32; head.rotation.x = s.air * .25; slice.rotation.x = -Math.PI / 2 - .62 + sin(s.t * 3) * .02 + s.go * sin(f) * .08; if (s.air > .3) r.A.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * (1.5 + sin(s.t * 26) * .75)); }); }; return r;
  },

  plunk(C) {
    const r = rig({ hip: .17, legs: { x: .15, r: .045, color: tone(C, .7), foot: 'sneaker', shoe: 0x2f6f8f, more(k, s, y) { if (s > 0) return; const p = [[-.0, y + .012, .1], [.02, y + .03, .22], [-.01, y + .012, .36], [.03, y + .05, .5]]; for (let i = 0; i < 3; i++) k.limb(p[i], p[i + 1], .11, .006, 1, 0xfffdf6, 'cloth', .001); } }, arms: { x: .345, y: .19, len: .22, r: .04, hand: .066, color: C, mat: 'shell' } });
    kit(r.body, k => {
      k.put(pot([[.365, -.06], [.425, -.045], [.44, .0], [.4, .05], [.365, .15], [.355, .29], [.32, .385], [.235, .42], [.215, .46], [.2, .53], [.12, .585], [.062, .6], [0, .605]], 60), C, 'shell'); k.put(new THREE.CircleGeometry(.36, 36).rotateX(Math.PI / 2), tone(C, .3), 'cloth', spot(0, -.045, 0)); k.ring(0, .402, 0, .285, .016, tone(C, .8), 'shell', { rx: Math.PI / 2 });
      k.ball(.0, .1, -.362, .062, 0x3a0f12, 'cloth', { sx: 1, sy: .85, sz: .5 }); k.ring(0, .1, -.38, .058, .02, tone(C, 1.12), 'shell', { rx: -.12 });
    });
    const stick = grp(r.body, 0, .58, 0), W = 0xd9a566; kit(stick, k => { k.rod([0, 0, 0], [0, .5, 0], .036, .034, W, 'cloth'); k.ball(0, .5, 0, .037, W, 'cloth'); k.ring(0, .02, 0, .042, .014, tone(C, .8), 'shell', { rx: Math.PI / 2 }); k.rod([0, .43, 0], [0, .455, 0], .0375, .0375, 0x9c6a35, 'cloth'); });
    r.eyes.push(eye(r.body, -.13, .3, -.275, .125, { lid: tone(C, .8), open: .95, yaw: .12, pupil: .5 }), eye(r.body, .125, .3, -.275, .125, { lid: tone(C, .8), open: .95, yaw: -.12, pupil: .5 }));
    let z = 0, x = 0, vz = 0, vx = 0; r.extra = s => { const wz = -r.body.rotation.z * 2.2 + s.air * sin(s.t * 8) * .25, wx = s.go * .3 + sin(s.t * 1.4) * .03; vz += ((wz - z) * 130 - vz * 3.4) * s.dt; z += vz * s.dt; vx += ((wx - x) * 130 - vx * 3.4) * s.dt; x += vx * s.dt; stick.rotation.set(clamp(x, -.6, .6), 0, clamp(z, -.7, .7)); }; r.soft = 1.9; return r;
  },

  moe(C) {
    const D = tone(C, .84), r = rig({ hip: .32, legs: { x: .16, r: .125, r1: .06, color: C, mat: 'shell', foot: 'sneaker', shoe: 0x3a72c8, big: 1.05 }, arms: { x: .345, y: .28, len: .24, r: .036, hand: .066, color: C, glove: 0xffffff, mat: 'shell' } });
    kit(r.body, k => {
      const e = .64, f = v => Math.sign(v) * Math.abs(v) ** e; k.put(clay(q => { const top = ease(q.y * 1.6), X = f(q.x), Z = f(q.z), w = 1 + .1 * q.y; q.set(X * .37 * w, f(q.y) * .32 + top * (.15 * sin(Math.min(1, Math.abs(X) / 1.02) * Math.PI) * sin(Math.min(1, Math.abs(Z) / 1.02) * Math.PI) - .025) + .3, Z * .3 * w); }, 56, 40), C, 'shell');
            k.ball(0, .2, -.275, .17, 0x5a1a24, 'cloth', { sx: 1.05, sy: .46, sz: .3 }); k.box(-.052, .228, -.322, .095, .1, .035, 0xffffff, 'shell', { b: .018 }); k.box(.052, .223, -.322, .095, .11, .035, 0xf5b21f, 'shell', { b: .018 }); k.ball(0, .145, -.302, .08, 0xe0646c, 'cloth', { sy: .4, sz: .4 });
    });
    const brow = [-1, 1].map(s => kit(r.body, k => k.limb([-.075, 0, 0], [.075, 0, 0], .036, .034, 1, 0x3b2a24, 'cloth'), s * .13, .545, -.32));
    r.eyes.push(eye(r.body, -.13, .4, -.245, .108, { lid: D, open: .82 }), eye(r.body, .13, .4, -.245, .108, { lid: D, open: .82 })); r.extra = s => brow.forEach((b, i) => { const up = Math.max(0, sin(s.t * 1.3 + (i ? 0 : 2.4))) ** 6; b.position.y = .53 + up * .04 + s.air * .05; b.rotation.z = (i ? -1 : 1) * (.12 - s.air * .4) + up * .12; }); return r;
  },

  hugs(C) {
    const POT = 0xc56a41, D = tone(C, .74), SP = 0xfff3cf, r = rig({ hip: .19, legs: { x: .13, r: .05, color: tone(POT, .8), foot: 'sneaker', shoe: 0xf6c83e }, arms: { x: .3, y: .6, z: 0, len: .27, r: .062, hand: .078, color: C } });
    const ribs = q => { const a = Math.atan2(q.z, q.x), R = 1 + .055 * cos(a * 12) * Math.sqrt(1 - q.y * q.y); return q.set(q.x * .335 * R, q.y * .37 + .6, q.z * .315 * R); };
    kit(r.body, k => {
      k.put(pot([[0, -.07], [.17, -.07], [.22, -.05], [.27, .1], [.3, .22]], 24), POT, 'cloth'); k.rod([0, .19, 0], [0, .29, 0], .325, .345, tone(POT, 1.1), 'cloth', { sides: 44 }); k.put(new THREE.CircleGeometry(.33, 40).rotateX(-Math.PI / 2), 0x4a3324, 'cloth', spot(0, .291, 0)); k.put(clay(ribs, 96, 36), C, 'shell');
      for (let i = 0; i < 12; i++) for (const y of [.72, .3, -.12]) { const a = (i + .0) / 12 * Math.PI * 2, front = Math.abs(((a / Math.PI / 2 + .25) % 1) - 0) , l = Math.sqrt(1 - y * y); if (sin(a) < -.6 && y < .6) continue; const o = ribs(V3(cos(a) * l, y, sin(a) * l)), d = V3(cos(a) * l, y * .8, sin(a) * l).normalize(); for (const t of [-.5, .5]) { const e = d.clone().add(V3(-sin(a) * t, .25, cos(a) * t)).normalize(); k.rod(o.toArray(), o.clone().addScaledVector(e, .055).toArray(), .006, .001, SP, 'shell', { sides: 5 }); } }
      k.pipe([[-.1, .53, -.305], [-.05, .49, -.325], [0, .478, -.33], [.05, .49, -.325], [.1, .53, -.305]], .014, 0x263d2a, 'cloth', 18, 8); two(s => orb(k, s * .185, .545, -.262, .036, 0xf08f7a, 'shell', 1.1, .8, .5));
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.ball(cos(a) * .062, .99, sin(a) * .062, .05, 0xf0563c, 'shell', { sy: .5, detail: 3, rz: cos(a) * .5, rx: -sin(a) * .5 }); } k.ball(0, 1.005, 0, .036, 0xf6c83e, 'cloth', { detail: 3 });
      k.box(-.02, .13, -.281, .15, .048, .02, 0xf0c9a0, 'cloth', { rx: .16, rz: .5, b: .008 }); k.box(-.02, .13, -.283, .05, .05, .02, 0xfbe6cc, 'cloth', { rx: .16, rz: .5, b: .004 });
    });
    const brow = [-1, 1].map(s => kit(r.body, k => k.limb([-.05, 0, 0], [.05, 0, 0], .026, .024, 1, 0x263d2a, 'cloth'), s * .12, .82, -.27));
    r.eyes.push(eye(r.body, -.115, .675, -.235, .108, { lid: D, open: .98, pupil: .78 }), eye(r.body, .115, .675, -.235, .108, { lid: D, open: .98, pupil: .78 }));
    r.extra = s => { const q = s.t % 5; r.hug = s.hug ?? (q < .5 ? ease(q * 2) : q < 2.7 ? 1 : 1 - ease((q - 2.7) * 2)) * (1 - Math.max(s.go, s.air)); brow.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * (.32 + s.air * .2); b.position.y = .83 + r.hug * .02; }); }; return r;
  },

  gil(C) {
    const M = 0x5b6675, r = rig({ hip: .32, legs: { x: .15, r: 0, color: M, foot: 'robot', shoe: 0x3a72c8, more(k, s, y) { k.rod([0, .02, 0], [0, y / 2, .04], .034, .034, STEEL); k.ball(0, y / 2, .04, .055, 0x3a72c8, 'shell'); k.rod([0, y / 2, .04], [0, y + .05, 0], .034, .034, STEEL); } }, arms: { x: .29, y: .06, len: .27, hand: .05, make(k, s) { k.ball(0, 0, 0, .058, 0x3a72c8, 'shell'); k.rod([0, 0, 0], [0, -.13, .02], .024, .024, STEEL); k.ball(0, -.135, .02, .036, 0x3a72c8, 'shell'); k.rod([0, -.135, .02], [0, -.25, 0], .024, .024, STEEL); k.box(0, -.262, 0, .06, .035, .06, M, 'dark'); for (const x of [-1, 1]) k.pipe([[x * .02, -.27, 0], [x * .055, -.3, 0], [x * .03, -.35, 0]], .013, M, 'dark', 10, 8); } } });
    const Y = .4, R = .375; kit(r.body, k => { k.put(pot([[0, -.05], [.16, -.05], [.27, -.02], [.3, .04], [.3, .1], [.26, .12]], 30), 0x3a72c8, 'shell'); k.ring(0, .115, 0, .275, .022, STEEL, 'metal', { rx: Math.PI / 2 }); k.box(0, .045, -.29, .16, .07, .03, 0x232a33, 'dark'); k.ball(-.04, .045, -.306, .018, SHOT[0], 'glow'); k.ball(.04, .045, -.306, .018, SHOT[1], 'glow');
      k.ball(0, .16, 0, .24, 0xe9cf9a, 'cloth', { sy: .3, detail: 3 }); for (const [x, z, c] of [[.1, -.12, 0xd9412f], [-.13, -.06, 0x3a72c8], [.02, .13, 0xf6c83e], [-.06, -.15, 0xfffaf0]]) k.ball(x, .215, z, .025, c, 'shell'); for (const [x, z, h, a] of [[.17, .08, .3, .05], [.13, .12, .22, -.05], [-.18, .1, .26, -.05]]) k.pipe([[x, .19, z], [x + a, .19 + h * .4, z], [x - a, .19 + h * .7, z], [x + a * .6, .19 + h, z]], .014, 0x4c9a54, 'cloth', 14, 7);
      k.ring(0, Y + R * cos(.62), 0, R * sin(.62), .02, 0xdff1f7, 'shell', { rx: Math.PI / 2 }); });
    const fish = grp(r.body, 0, Y + .0, 0), tail = grp(fish, 0, 0, .13); kit(fish, k => { k.ball(0, 0, 0, .15, C, 'shell', { sx: .72, sy: .86, detail: 4 }); k.ball(0, -.04, -.03, .115, tone(C, 1.3), 'shell', { sx: .72, sy: .8, detail: 3 }); k.ring(0, -.02, -.148, .024, .014, tone(C, .75), 'shell'); k.put(clay(q => { q.x *= .014; q.y = q.y * .07 + .1; q.z = q.z * .085 + .03 + q.y * .1; }, 14, 10), tone(C, .82), 'shell'); two(s => k.put(clay(q => { q.x *= .012; q.y *= .035; q.z = q.z * .055 + .05; }, 12, 8), tone(C, .82), 'shell', spot(s * .1, -.04, 0, 0, s * .7, 0))); });
    kit(tail, k => two(s => k.put(clay(q => { q.x *= .014; q.y *= .05; q.z = q.z * .085 + .07; }, 14, 10), tone(C, .82), 'shell', spot(0, 0, 0, -s * .6)))); two(s => r.eyes.push(eye(fish, s * .085, .045, -.075, .058, { yaw: -s * .85, pupil: .72 })));
    const slosh = grp(r.body, 0, Y, 0); kit(slosh, k => k.put(new THREE.SphereGeometry(R * .965, cut(40), cut(24), 0, Math.PI * 2, 1.08), 0x58b4e0, 'shell'), 0, 0, 0, .3); kit(slosh, k => k.put(new THREE.CircleGeometry(R * .965 * sin(1.08), cut(40)).rotateX(-Math.PI / 2), 0x9fdcf5, 'shell'), 0, R * .965 * cos(1.08), 0, .55);
    const bub = [0, 1, 2].map(i => kit(r.body, k => k.put(new THREE.SphereGeometry(.012 + i * .004, 8, 6), 0xe8f6ff, 'shell'), 0, Y, -.13, .5)); kit(r.body, k => k.put(new THREE.SphereGeometry(R, cut(44), cut(30), 0, Math.PI * 2, .62), 0xe8f6ff, 'shell'), 0, Y, 0, .2); let z = 0, x = 0, vz = 0, vx = 0;
    r.extra = s => { const wz = -r.body.rotation.z * 1.7 + s.air * sin(s.t * 7) * .2, wx = s.go * .16; vz += ((wz - z) * 60 - vz * 2.2) * s.dt; z += vz * s.dt; vx += ((wx - x) * 60 - vx * 2.2) * s.dt; x += vx * s.dt; slosh.rotation.set(clamp(x, -.35, .35), 0, clamp(z, -.35, .35)); const w = 5 + s.go * 9 + s.air * 12; tail.rotation.y = sin(s.t * w) * .6; fish.rotation.set(s.air * .3, .9 + sin(s.t * .6) * .9 + s.go * 1.2, z * .6); fish.position.set(sin(s.t * .8) * .05, Y - .015 + sin(s.t * 1.7) * .025 + s.air * .05, cos(s.t * .7) * .04); bub.forEach((b, i) => { const q = (s.t * .5 + i * .37) % 1; b.position.set(fish.position.x - .05 + sin(q * 9 + i) * .012, Y - .05 + q * .2, -.13); b.scale.setScalar(q > .05 ? 1 : .001); }); }; return r;
  },

  spooks(C) {
    const W = tone(C, 1.6), r = rig({ hip: .16, legs: { x: .15, r: .045, color: 0x5e3b27, foot: 'sneaker', shoe: 0xd9412f, big: 1.35 }, arms: { x: .27, y: .5, len: .23, r: .06, hand: .058, color: C, glove: 0xc68a5e } });
    const shape = q => { // a round head, then straight down to a wavy hem
      const v = (1 - q.y) / 2, a = Math.atan2(q.z, q.x), b = clamp(v / .9), l = Math.hypot(q.x, q.z) || 1, under = clamp((v - .9) / .1), h = clamp(b / .36), ph = h * 1.42, m = clamp((b - .36) / .64), R0 = .27 * sin(1.42), Y0 = .93 - .27 * (1 - cos(1.42));
      let R = b < .36 ? .27 * sin(ph) : R0 + (.44 - R0) * (m * .72 + m * m * .28), y = b < .36 ? .93 - .27 * (1 - cos(ph)) : Y0 + (.02 - Y0) * m; R *= 1 + .08 * sin(a * 7 + 1) * m * m; y += .02 * sin(a * 7 + 1) * m ** 5; if (under) { R *= 1 - under; y += .05 * under; } return q.set(q.x / l * R, y, q.z / l * R);
    };
    const on = (a, y) => { const l = Math.sqrt(1 - y * y), p = (da, dy) => { const Y = clamp(y + dy, -1, 1), L = Math.sqrt(1 - Y * Y); return shape(V3(cos(a + da) * L, Y, sin(a + da) * L)); }, o = p(0, 0), n = p(.02, 0).sub(o).cross(p(0, .02).sub(o)).normalize(); if (n.x * cos(a) + n.z * sin(a) < 0) n.negate(); return new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n), V3(1, 1, 1)); };
    kit(r.body, k => { k.put(clay(shape, 84, 44), C, 'cloth'); for (const [a, y, q] of [[.2, .1, .05], [.9, -.25, .055], [1.6, .15, .055], [2.4, -.2, .06], [3.0, .2, .05], [3.6, -.3, .055], [4.25, -.5, .058], [4.05, -.05, .042], [5.75, -.05, .05], [5.85, -.5, .058], [5.35, .72, .042], [4.2, .8, .04], [.4, -.6, .055], [1.4, -.5, .055], [2.0, .5, .05], [1.1, .5, .05], [2.8, -.62, .055], [.1, .6, .045]]) k.put(new THREE.SphereGeometry(q, cut(20, 9), cut(10, 3)), W, 'cloth', on(a, y).multiply(new THREE.Matrix4().makeScale(1, 1, .16)));
      two(s => k.ball(s * .1, .67, -.243, .086, 0x2b221e, 'cloth', { sx: .95, sy: 1.22, sz: .42, ry: -s * .3, rx: .08, detail: 4 })); k.pipe([[-.05, .505, -.3], [-.015, .525, -.297], [.02, .508, -.303], [.055, .528, -.292]], .012, 0x2b221e, 'cloth', 14, 7);
      const M = on(-1.12, -.3), pin = (x, y, w, h, d, c, z = 0) => k.put(new THREE.BoxGeometry(w, h, d), c, 'cloth', M.clone().multiply(spot(x, y, z, 0, 0, 0))); pin(0, 0, .12, .12, .05, 0x5b8fc9); for (const [x, y] of [[-.06, .03], [-.06, -.03], [.06, .03], [.06, -.03]]) pin(x, y, .034, .009, .06, CREAM); for (const [x, y] of [[-.03, .06], [.03, .06], [-.03, -.06], [.03, -.06]]) pin(x, y, .009, .034, .06, CREAM); });
    r.eyes.push(eye(r.body, -.098, .675, -.248, .056, { yaw: .12, pupil: .66 }), eye(r.body, .098, .675, -.248, .056, { yaw: -.12, pupil: .66 })); r.extra = s => { r.body.rotation.y += Math.max(0, sin(s.t * .7) - .8) * 1.6 * (1 - s.go); r.body.scale.x *= 1 + s.air * .12 + s.go * .02; r.body.scale.z *= 1 + s.air * .12; r.body.rotation.x += s.go * .16; }; return r;
  },

  pete(C) {
    const L = tone(C, 1.32), D = tone(C, .76), r = rig({ hip: .2, legs: { x: .14, r: .065, color: C, foot: 'bare' }, arms: { x: .3, y: .3, len: .25, r: .04, hand: .066, color: C } });
    kit(r.body, k => { k.put(pot([[0, -.07], [.2, -.06], [.32, .03], [.345, .16], [.31, .32], [.235, .44], [.12, .5], [0, .51]]), C, 'shell'); orb(k, 0, .165, -.112, .25, L, 'shell', 1, .95, .98); k.ball(0, .11, -.36, .018, D, 'cloth', { sz: .5 }); });
    const head = (s, up, w) => { const h = grp(r.body, s * .1, .4, 0); kit(h, k => { k.pipe([[0, -.05, 0], [s * .06, up * .4, 0], [s * .1, up, 0]], .072, C, 'shell', 18, 18); k.ball(s * .1, up + .11, 0, w, C, 'shell', { sy: .95, detail: 4 }); if (s < 0) { k.ball(-.1, up + .035, -w * .86, .066, 0x4a1420, 'cloth', { sx: 1.1, sy: .85, sz: .5 }); k.box(-.1, up + .078, -w * .98, .085, .03, .03, CREAM, 'shell', { b: .01 }); for (const [x, a] of [[-.05, .4], [0, 0], [.05, -.4]]) k.limb([-.1 + x * .6, up + .25, 0], [-.1 + x * 1.6, up + .39, .02], .04, .032, .35, D, 'cloth'); }
      else { k.pipe([[.05, up + .045, -w * .93], [.1, up + .038, -w * 1.0], [.15, up + .045, -w * .93]], .01, 0x4a1420, 'cloth', 10, 7); k.ball(.13, up + .02, -w * .98, .034, 0xe8707c, 'shell', { sy: 1.2, sz: .5 }); k.pipe([[.1, up + .25, 0], [.11, up + .33, .0], [.16, up + .36, 0]], .008, D, 'cloth', 8, 6); } }); return h; };
    const P = head(-1, .4, .175), Q = head(1, .27, .16); r.eyes.push(eye(P, -.165, .56, -.125, .078, { lid: D, open: 1, pupil: .5, yaw: .1 }), eye(P, -.035, .55, -.13, .07, { lid: D, open: 1, pupil: .5, yaw: -.1 }), eye(Q, .045, .415, -.115, .064, { lid: D, open: .5, yaw: .1 }), eye(Q, .16, .415, -.112, .064, { lid: D, open: .5, yaw: -.1 }));
    const act = (t, go, air) => [sin(t * 2.1) * .1 + go * sin(t * 11) * .1, sin(t * 1.1) * .4 * (1 - go), sin(t * 3.1) * .07 + air * sin(t * 14) * .25]; r.extra = s => { const a = act(s.t, s.go, s.air), b = act(s.t - .5, s.go, s.air); P.rotation.set(a[0], a[1], a[2] + .02); Q.rotation.set(b[0], b[1], b[2] - .04); }; return r;
  },

  pail(C) {
    const r = rig({ hip: .2, legs: { x: .125, r: .062, color: C, foot: 'boot', shoe: 0x3a5f3c }, arms: { x: .255, y: .27, len: .23, r: .046, hand: .062, color: C, glove: 0xe7b48c } });
    kit(r.body, k => { k.put(pot([[0, -.07], [.17, -.06], [.27, .02], [.285, .14], [.25, .3], [.17, .4], [0, .44]]), C, 'cloth'); for (const y of [.09, .19, .285]) k.ball(0, y, -.282 + Math.max(0, y - .14) * .2, .02, CREAM, 'shell', { sz: .6 }); k.ring(0, .0, 0, .262, .016, tone(C, .8), 'cloth', { rx: Math.PI / 2 }); });
    const b = grp(r.body, 0, .36, 0), S = 0xb4bec9; kit(b, k => {
      const R = y => .322 - y * .2; k.rod([0, 0, 0], [0, .52, 0], R(0), R(.52), S, 'metal', { sides: 48 }); k.ring(0, .005, 0, R(0), .02, S, 'metal', { rx: Math.PI / 2 }); k.ring(0, .52, 0, R(.52) - .008, .014, S, 'metal', { rx: Math.PI / 2 }); for (const y of [.1, .41]) k.ring(0, y, 0, R(y), .009, S, 'metal', { rx: Math.PI / 2 }); k.put(new THREE.CircleGeometry(.31, 36).rotateX(Math.PI / 2), 0x20242a, 'cloth', spot(0, .02, 0));
      two(s => { k.ball(s * .105, .265, -.232, .092, 0x15171b, 'cloth', { sx: 1, sy: 1.02, sz: .45, ry: -s * .38, rx: .2, detail: 4 }); k.ring(s * .108, .265, -.262, .09, .009, 0x8d97a2, 'metal', { ry: -s * .38, rx: .2 }); k.ball(s * .33, .06, 0, .034, 0x7c8793, 'metal', { sx: .6 }); });
      k.ring(0, .06, 0, .335, .011, 0x7c8793, 'metal', { arc: Math.PI, from: Math.PI, rx: .75 });
      for (const [x, l, c] of [[-.12, .2, 0], [-.07, .11, 0], [-.16, .1, 0], [.02, .1, 1], [.07, .17, 1]]) { const p = y => { const q = R(y) + .002; return [q * sin(x / .22), y, q * cos(x / .22)]; }; k.pipe([p(.52), p(.52 - l * .5), p(.52 - l)], .017, SHOT[c], 'shell', 10, 9); k.ball(...p(.52 - l), .024, SHOT[c], 'shell', { sy: 1.25 }); } k.ball(-.06, .525, .1, .1, SHOT[0], 'shell', { sy: .1 }); k.ball(.07, .525, .08, .08, SHOT[1], 'shell', { sy: .1 });
    });
    r.eyes.push(eye(b, -.1, .27, -.225, .06, { yaw: .2, pupil: .6 }), eye(b, .1, .27, -.225, .06, { yaw: -.2, pupil: .6 }));
    r.extra = s => { const q = s.t % 5.5, slip = q < 1.6 ? 0 : q < 2.1 ? ease((q - 1.6) / .5) : q < 3.2 ? 1 : q < 3.4 ? 1 - ease((q - 3.2) / .2) : 0, w = 1 - Math.max(s.go, s.air); b.rotation.y = slip * .55 * w + s.go * sin(s.walk * 5.2) * .22; b.rotation.z = slip * -.13 * w + s.air * sin(s.t * 10) * .1; b.position.y = .36 - slip * .035 * w + s.air * (.09 + sin(s.t * 12) * .03) + Math.abs(cos(s.walk * 5.2)) * .03 * s.go; r.reach = q > 2.7 && q < 3.45 ? w * sin((q - 2.7) / .75 * Math.PI) : 0; }; return r;
  },

  floatie(C) {
    const D = tone(C, .78), r = rig({ hip: .2, legs: { x: .15, r: .06, color: C, foot: 'flipper', shoe: 0xf0762c }, arms: { x: .27, y: .47, len: .25, r: .042, hand: .066, color: C } });
    kit(r.body, k => {
      k.put(pot([[0, -.07], [.2, -.06], [.32, .04], [.345, .18], [.3, .38], [.255, .56], [.23, .74], [.15, .87], [0, .91]]), C, 'shell'); k.pipe([[-.065, .51, -.262], [0, .478, -.275], [.065, .51, -.262]], .012, 0x31454a, 'cloth', 12, 8); k.ball(.03, .475, -.275, .03, 0xe8707c, 'shell', { sy: 1.25, sz: .45 }); two(s => k.ball(s * .15, .55, -.205, .034, tone(C, 1.35), 'shell', { sz: .4, ry: -s * .6 }));
      two(s => { k.ring(s * .078, .83, -.17, .066, .02, 0xd9412f, 'shell', { rx: .75, ry: -s * .15 }); k.put(new THREE.CircleGeometry(.06, 24).rotateY(Math.PI), 0x9fdcf5, 'shell', spot(s * .078, .83, -.17, .75, -s * .15)); }); k.ring(0, .79, .0, .215, .015, 0x2b2430, 'cloth', { rx: Math.PI / 2 - .12 });
      k.pipe([[.2, .55, -.12], [.27, .58, -.1], [.29, .74, -.04], [.285, 1.0, .02]], .022, 0xd9412f, 'shell', 20, 10); k.rod([.285, .97, .015], [.285, 1.08, .03], .026, .026, 0xf6c83e, 'shell');
    });
    const ring = grp(r.body, 0, .2, 0), Y = 0xf9cf3f; kit(ring, k => { k.put(new THREE.TorusGeometry(.375, .115, cut(20, 9), cut(48, 20)).rotateX(Math.PI / 2), Y, 'shell'); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3; k.ring(cos(a) * .375, 0, sin(a) * .375, .1165, .006, tone(Y, .8), 'shell', { ry: -a, seg: 24 }); } const x = -.27, z = -.33; k.ball(x, .1, z, .08, Y, 'shell'); k.ball(x, .235, z - .01, .125, Y, 'shell', { detail: 4 }); k.ball(x - .06, .215, z - .125, .06, 0xf0762c, 'shell', { sx: 1.25, sy: .45, sz: 1.1, ry: .4 }); for (const s of [-1, 1]) k.ball(x - .045 + s * .07, .275, z - .09 + (s > 0 ? -.012 : .035), .021, INK, 'shell'); k.ball(.0, .1, .46, .07, Y, 'shell', { sy: 1.2, sz: .8, rx: -.4 }); });
    r.eyes.push(eye(r.body, -.085, .66, -.19, .098, { lid: D, open: .92, yaw: -.12, pupil: .5 }), eye(r.body, .085, .66, -.19, .098, { lid: D, open: .92, yaw: .12, pupil: .5 }));
    let y = 0, v = 0; r.extra = s => { const w = r.body.position.y - r.hip; v += ((-w * 1.5 + s.air * .16 - y) * 150 - v * 6) * s.dt; y += v * s.dt; ring.position.y = .2 + clamp(y, -.08, .25); ring.rotation.set(sin(s.walk * 5.2) * .08 * s.go, 0, -r.body.rotation.z * .8 + sin(s.t * 1.8) * .015); }; return r;
  }
};

// ---------- what he's painted with ----------
export const PARTS = 18; // no goof has more parts than this that move by themselves
const swap = (sh, kind, list) => { for (const [a, b] of list) { if (!sh[kind].includes(a)) console.warn('three.js words this differently now:', a); sh[kind] = sh[kind].replace(a, b); } };
// Two materials (one for what you can see through) and one for his shadow. part: where every part of him is right now.
// kind, for every corner: [which part, rough, metal (all the way up: it glows), how much of it you can't see through]
export function makeCoat(st = m => m, env = null) {
  const part = { value: Array.from({ length: PARTS }, () => new THREE.Matrix4()) }, HEAD = `#include <common>\nattribute vec4 kind;uniform mat4 uPart[${PARTS}];`;
  const paint = clear => { const m = st(new THREE.MeshStandardMaterial({ color: 0xdcdcdc, vertexColors: true, envMap: env, envMapIntensity: .8, transparent: clear, depthWrite: !clear })); m.customProgramCacheKey = () => 'goof' + (clear ? ' clear' : ''); m.onBeforeCompile = sh => { sh.uniforms.uPart = part;
    swap(sh, 'vertexShader', [['#include <common>', HEAD + 'varying vec3 vKind;'], ['#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat4 mine=uPart[int(kind.x+.5)];objectNormal=normalize(mat3(mine)*objectNormal);'], ['#include <begin_vertex>', '#include <begin_vertex>\ntransformed=(mine*vec4(transformed,1.)).xyz;vKind=vec3(kind.y/250.,kind.z>254.?-1.:kind.z/250.,kind.w/255.);']]);
    swap(sh, 'fragmentShader', [['#include <common>', '#include <common>\nvarying vec3 vKind;'], ['#include <roughnessmap_fragment>', 'float roughnessFactor=vKind.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=max(0.,vKind.y);'], ['#include <emissivemap_fragment>', 'if(vKind.y<0.){totalEmissiveRadiance=diffuseColor.rgb;diffuseColor.rgb=vec3(0.);}'], ...(clear ? [['#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a=vKind.z;']] : [])]); }; return m; };
  const dark = new THREE.MeshDepthMaterial(); dark.customProgramCacheKey = () => 'goof shadow'; dark.onBeforeCompile = sh => { sh.uniforms.uPart = part; swap(sh, 'vertexShader', [['#include <common>', HEAD], ['#include <begin_vertex>', '#include <begin_vertex>\ntransformed=(uPart[int(kind.x+.5)]*vec4(transformed,1.)).xyz;']]); };
  return { part, solid: paint(false), clear: paint(true), dark };
}

// ---------- all of him in one shape ----------
const pose = i => ({ t: i * .07, walk: i * .11, go: i % 16 < 8 ? .9 : 0, air: i % 24 > 17 ? .9 : 0, pitch: .3 * sin(i), land: i % 11 === 5 ? .8 : 0, wave: i % 30 > 25 ? .9 : 0, kick: i % 7 === 3 ? .7 : 0 }), known = {};
// A part that never moves by itself melts into the one it sits on. To find out who moves he does some gymnastics, once for every goof
function fuse(root, key, live) {
  const all = []; root.traverse(o => all.push(o)); const rest = all.map(o => { o.updateMatrix(); return o.matrix.clone(); });
  const moves = known[key] ||= (() => { const m = all.map((o, i) => !i); for (let k = 0; k < 90; k++) { live(pose(k)); all.forEach((o, i) => { if (m[i]) return; o.updateMatrix(); if (o.matrix.elements.some((v, j) => Math.abs(v - rest[i].elements[j]) > 1e-5)) m[i] = true; }); } return m; })();
  const bones = [], piles = [[], [], [], []]; all.forEach((o, i) => { const { k, see, far } = o.userData; if (!k) return; const M = new THREE.Matrix4(); let at = i; while (!moves[at]) { M.premultiply(rest[at]); at = all.indexOf(all[at].parent); } let n = bones.indexOf(all[at]); if (n < 0) n = bones.push(all[at]) - 1; for (const [q, e] of [[k, 0], [far, 2]]) if (q && Object.keys(q.bins).length) { const g = q.one(); g.applyMatrix4(M); piles[e + (see < 1)].push({ g, n, see }); } });
  const shapes = piles.map(list => { if (!list.length) return null; const N = list.reduce((a, q) => a + q.g.attributes.position.count, 0), A = { position: new Float32Array(N * 3), normal: new Float32Array(N * 3), color: new Float32Array(N * 3) }, K = new Uint8Array(N * 4); let i = 0; for (const { g, n, see } of list) { const c = g.attributes.position.count, mr = g.attributes.mr.array; for (const k in A) A[k].set(g.attributes[k].array, i * 3); for (let j = 0; j < c; j++) K.set([n, mr[j * 2 + 1] * 250, mr[j * 2] < 0 ? 255 : mr[j * 2] * 250, see * 255], (i + j) * 4); i += c; g.dispose(); }
    const all = new THREE.BufferGeometry(); for (const k in A) all.setAttribute(k, new THREE.BufferAttribute(A[k], 3)); all.setAttribute('kind', new THREE.BufferAttribute(K, 4)); const one = inPieces(all, 1e9)[0]; one.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .62, 0), 1.15); return one; }); // (his parts move, so the ball around him has to be big enough for all of it)
  return { bones, shapes };
}

// ---------- putting one together ----------
export const isGoof = id => GOOFS.some(o => o.id === id);
// gun: which tool he's holding, or null for empty hands. mini: false if somebody hangs up the real one. paint: its color. fine: how smooth. far: also make the rough one for far away. coat: what he's painted with (makeCoat). seed: so two of them don't blink together
export function makeGoof(id, color, { gun = null, mini = true, paint = 0xf08a2c, smooth = .55, far = false, coat = makeCoat(), seed = 0 } = {}) {
  fine = smooth; twice = far; const r = MAKE[id](color), { g: root, body, L, A, palm, eyes, hip } = r, big = GOOFS.find(o => o.id === id).tall, tool = !!gun; let pt = 0, lookA = 0, lookB = 0, aimA = 0, aimB = 0, nextLook = 0, nextBlink = 1 + seed % 3, blink = 0, which = 0;
  if (gun && mini) kit(palm, k => { for (const [x, y, z, w, h, d, c] of MINI[gun](paint)) k.box(x * 1.35, y * 1.35, z * 1.35, w * 1.35, h * 1.35, d * 1.35, c, 'shell', { b: 0 }); });
  // st: walk (meters gone), go (0 to 1), air (0 to 1), pitch, t (seconds), wave (0 to 1), land (0 to 1: just hit the floor), kick (0 to 1: just fired), look: [side, up] if there's something to look at. hug: how far his arms are out (only Hugs, and he does it by himself, too)
  const act = ({ walk = 0, go = 0, air = 0, pitch = 0, t = 0, wave = 0, land = 0, kick = 0, look = null, hug }, late = 0) => {
    t += late; const dt = clamp(t - pt, 0, .04); pt = t; const T = t + seed, f = walk * 5.2, down = 1 - air, step = go * down, soft = r.soft || 1;
    let sy = 1 + sin(T * 2.3) * .012 + cos(f * 2) * .045 * step * soft + air * .05 - land * .24 * soft; sy = clamp(sy, .55, 1.3); const sx = 1 / Math.sqrt(sy);
    body.scale.set(sx, sy, sx); body.position.set(0, hip + Math.abs(cos(f)) * .055 * step - land * .03, 0); body.rotation.set(-.12 * go - .1 * air + pitch * .25, sin(f) * .13 * step + sin(T * .5) * .05 * (1 - go), sin(f) * .15 * step + sin(T * 1.1) * .018, 'YXZ');
    L.forEach((o, i) => { const s = i ? -1 : 1, k = sin(T * 9 + i * Math.PI) * air; o.rotation.set(sin(f) * s * .95 * step + k * .75 - .1 * air, 0, (i ? 1 : -1) * .16 * air); o.position.y = hip + Math.max(0, cos(f) * s) * .07 * step; });
    const flail = i => 2.35 + sin(T * 15 + i * 2) * .4;
    A[0].rotation.set((-sin(f) * .95 * step) * (1 - air), 0, -(.34 + .14 * go + sin(T * 2.3) * .03) * down - flail(0) * air); if (r.hug) { const w = r.hug, a = 1.42 + sin(T * 7) * .06; A[0].rotation.set(.5 * w, 0, -(.34 + (a - .34) * w)); if (!tool) A[1].rotation.set(.5 * w, 0, .34 + (a - .34) * w); } if (r.reach) A[0].rotation.set(0, 0, -.34 - 2.35 * r.reach);
    if (tool) { A[1].rotation.set(1.3 + pitch + kick * .5, 0, .1 + .14 * air); } else A[1].rotation.set(sin(f) * .95 * step * down, 0, ((.34 + .14 * go) * down + flail(1) * air) * (1 - wave) + (2.45 + sin(T * 9) * .38) * wave);
    if (r.hug && !tool && !wave) { const w = r.hug; A[1].rotation.set(.5 * w, 0, .34 + (1.08 + sin(T * 7) * .06) * w); } r.extra?.({ t: T, dt, go, air, walk, land, hug }); if (tool) { palm.quaternion.copy(A[1].quaternion).invert(); palm.rotateX(pitch + kick * .35); }
    // looking around, and blinking
    if ((nextLook -= dt) < 0) { nextLook = .7 + (sin(T * 91) * .5 + .5) * 2; aimA = sin(T * 57) * .5; aimB = sin(T * 33) * .28; } const q = 1 - Math.exp(-16 * dt), [wa, wb] = look || [aimA, aimB]; lookA += (wa * (1 - go * .7) - lookA) * q; lookB += (wb - lookB) * q;
    if ((nextBlink -= dt) < 0) { nextBlink = 1.6 + (sin(T * 71) * .5 + .5) * 3; blink = 1; which = 1 - which; } blink = Math.max(0, blink - dt * 6);
    eyes.forEach((e, i) => { const jig = go * sin(f * 2 + i) * .22 + air * sin(T * 12 + i * 2) * .35, side = r.wild ? (i ? .6 : -.6) * sin(T * .8 + i * 2) : 0; e.look(lookA * (r.wild && i ? -1 : 1) + jig + side, lookB + jig * .6 + (r.wild ? sin(T * .6 + i * 3) * .3 : 0), (!r.apart || i === which) ? sin(blink * Math.PI) : 0); });
  };
  act({ t: 0 }); const { bones, shapes } = fuse(root, id + (gun && mini ? ' tool' : ''), act), g = new THREE.Group(), all = grp(g), hand = grp(all), [skin, plain] = [shapes.slice(0, 2), shapes.slice(2)].map((l, k) => l.map((q, i) => { if (!q) return null; const m = new THREE.Mesh(q, i ? coat.clear : coat.solid); m.castShadow = !i; m.receiveShadow = !i; m.customDepthMaterial = coat.dark; m.renderOrder = i ? 5 : 0; m.visible = !k; all.add(m); return m; }).filter(Boolean)); twice = false;
  all.scale.setScalar(big); hand.matrixAutoUpdate = false; if (bones.length > PARTS) throw Error(`${id} has ${bones.length} parts`);
  // show: 0 nothing, 1 him, 2 the rough one. h: how far the eyes are above the feet. Lands hard: squished. Gives back how far the feet are below the eyes
  return { g, hand, big: 1.45, skin, plain, bones, root, id, live(st) { const H = Math.max(1.02, Math.min(1.6, st.h ?? 1.6)); act({ ...st, walk: (st.walk || 0) / big, land: Math.max(st.land || 0, (1.6 - H) / .58) }, 20); root.updateMatrixWorld(true); bones.forEach((b, i) => coat.part.value[i].copy(b.matrixWorld)); hand.matrix.copy(palm.matrixWorld); hand.matrixWorldNeedsUpdate = true; return H; }, show(on) { for (const m of skin) m.visible = on === 1 || !plain.length && !!on; for (const m of plain) m.visible = on === 2; }, junk() { for (const m of [...skin, ...plain]) m.geometry.dispose(); } };
}
