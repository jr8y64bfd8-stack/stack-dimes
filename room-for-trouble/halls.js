// Room for Trouble: what makes a stop feel big. Columns, galleries, stairs, tunnels you can look into, and lamps that hang a long way down.
//
// Where they stand is in levels.js, because you can bump into them. In here is only what they look like. Everything is built out of plain
// slabs: a hall is full of these, and most of them are far away.
import * as THREE from 'three';
import { bit, grp } from './parts.js';
import { dice } from './dress.js';
import { card, kit, windowGlass } from './fixtures.js';
import { RATIO } from './paint.js';
import { frame, TUBE, AMBER, IRON, BLACK, RUST, ZINC } from './station.js';

const STAY = [0, 0, 0, -1], two = f => { f(-1); f(1); }, four = f => two(a => two(b => f(a, b)));

// cast iron around a square post. arms: which ways it reaches for the beam on top of it. at: how high the floors are that it goes through. over: it stands on the ceiling
export function column(r, x, z, y0, y1, { w = .7, arms = [[1, 0], [-1, 0]], at = [y0], over = false } = {}) {
  const { k, ink } = r, h = w / 2, Y = y => over ? y0 + y1 - y : y, ring = (e, a, b, c) => k.slab(x - h - e, Math.min(Y(a), Y(b)), z - h - e, x + h + e, Math.max(Y(a), Y(b)), z + h + e, c); for (const y of at) { ring(.09, y, y + .3, ink.deep); ring(.05, y + .3, y + .38, ink.trim); }
  four((a, b) => k.slab(x + a * h - .06 - a * .045, y0, z + b * h - .06 - b * .045, x + a * h + .06 - a * .045, y1, z + b * h + .06 - b * .045, ink.trim)); ring(.05, y1 - .5, y1 - .42, ink.trim); ring(.12, y1 - .14, y1, ink.deep); const s = over ? -1 : 1;
  for (const [a, b] of arms) k.box(x + a * (h + .3), Y(y1 - .36), z + b * (h + .3), a ? .62 : .1, .09, a ? .1 : .62, ink.trim, 'shell', { b: 0, rz: a * .75 * s, rx: -b * .75 * s });
}
// a girder from p to q, both on the ceiling: a plate on the wall side, a plate at the bottom, and a web between them
export function girder(r, p, q, { h = .42, w = .26 } = {}) {
  const { k, ink } = r, o = Math.abs(q[0] - p[0]) > Math.abs(q[2] - p[2]) ? 2 : 0, side = (a, y0, y1) => { const lo = p.map((v, i) => Math.min(v, q[i])), hi = p.map((v, i) => Math.max(v, q[i])); lo[o] -= a; hi[o] += a; k.slab(lo[0], y0, lo[2], hi[0], y1, hi[2], ink.trim); }; side(w / 2, p[1] - .05, p[1]); side(w * .12, p[1] - h, p[1]); side(w / 2, p[1] - h - .04, p[1] - h);
}
// a big enamel shade on a long rod, with light under it. on: 1, 0 for a dead one, 'zap' for one that can't decide
export function pendant(r, [x, y, z], top, { on = 1, c = TUBE, k: power = 1, reach = 4.2, down = 6, wide = 1.7, size = 1 } = {}) {
  const pin = [x, top, z, .5], zz = on === 'zap', l = c.map(v => v * power); r.with(null, pin, k => { k.rod([x, y + .34 * size, z], [x, top, z], .018, .018, IRON, 'dark', { sides: 6 }); k.rod([x, y, z], [x, y + .3 * size, z], .5 * size, .12 * size, r.ink.trim, 'shell', { sides: 14 }); k.rod([x, y + .28 * size, z], [x, y + .42 * size, z], .1 * size, .07 * size, IRON, 'dark', { sides: 10 }); k.rod([x, y - .012, z], [x, y + .004, z], .46 * size, .46 * size, 0x5c625c, 'shell', { sides: 14 }); k.flick = zz ? 1.1 : 0; k.ball(x, y - .02, z, .17 * size, on ? 0xf4ffe6 : 0x4a5048, 'glow', { detail: 1, sy: .8 }); k.flick = 0; });
  if (!on) return; const f = zz ? 1 : 0; r.halo([x, y - .1, z], 1.5 * size, l, .16, pin, f); r.halo([x, y - .06, z], .5 * size, [1, 1, .9], .5, pin, f); r.lamps.push({ p: [x, y - .16, z], c: l, r: reach, zap: f });
  for (const [a, b] of [[1, 0], [0, 1]]) r.beam([x - .42 * size * a, y - .02, z - .42 * size * b], [x + .42 * size * a, y - .02, z + .42 * size * b], [x + wide * a, y - down, z + wide * b], [x - wide * a, y - down, z - wide * b], c, .04 * power, f);
}
// a tunnel along x. b: the box it fills. way: 1 it leads to the right, -1 to the left. Iron rings, cables, two rails, and a lamp every now and then until you can't see them anymore
export function tunnel(r, b, way, { rail = null, lamps = 7, every = 9.4, from = 4 } = {}) {
  const { k, ink } = r, [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, near = way > 0 ? x0 : x1, L = x1 - x0, X = d => near + way * d, bar = (d0, d1, a, c, e, f, col, mat) => k.slab(Math.min(X(d0), X(d1)), a, c, Math.max(X(d0), X(d1)), e, f, col, mat);
  bar(-.06, .24, y0, z0 - .22, y1 + .3, z0 + .06, ink.trim); bar(-.06, .24, y0, z1 - .06, y1 + .3, z1 + .22, ink.trim); bar(-.06, .24, y1 - .06, z0 - .22, y1 + .3, z1 + .22, ink.trim); // the mouth
  for (let d = 2.2; d < L; d += 2.2) { const w = d % 4.4 < .1 ? .3 : .18, c = d % 4.4 < .1 ? 0x2c302f : 0x24282a; bar(d, d + w, y0, z0, y1, z0 + .1, c, 'dark'); bar(d, d + w, y0, z1 - .1, y1, z1, c, 'dark'); bar(d, d + w, y1 - .1, z0, y1, z1, c, 'dark'); }
  for (const [y, t, c] of [[1.5, .05, 0x1b1d1e], [1.68, .035, RUST], [1.84, .05, 0x1b1d1e], [2.02, .03, 0x2a4a3e]]) bar(.2, L, y0 + y - t, z0 + .1, y0 + y + t, z0 + .1 + t * 2, c, 'dark'); bar(.2, L, y0 + 2.5, z1 - .24, y0 + 2.62, z1 - .1, 0x3a3e40, 'dark');
  if (rail) for (const z of rail) { bar(0, L, y0 + .1, z - .065, y0 + .12, z + .065, 0x4a3a30, 'dark'); bar(0, L, y0 + .12, z - .012, y0 + .2, z + .012, 0x4a3a30, 'dark'); bar(0, L, y0 + .2, z - .035, y0 + .235, z + .035, 0xb4babe, 'metal'); }
  for (let i = 0; i < lamps; i++) { const d = from + i * every, z = z0 + .16, y = y0 + 3.1, x = X(d); k.slab(x - .09, y - .12, z - .06, x + .09, y + .12, z + .02, IRON, 'dark'); k.ball(x, y, z + .06, .07, 0xffc070, 'glow', { detail: 1 }); r.halo([x, y, z + .1], .7, AMBER, .34, STAY); r.lamps.push({ p: [x, y, z + .5], c: AMBER, r: 1.5 }); }
  const e = X(L - .4); k.ball(e, y0 + 2.2, (z0 + z1) / 2, .09, 0xff5a40, 'glow', { detail: 1 }); r.halo([e, y0 + 2.2, (z0 + z1) / 2], 1.6, [1.6, .2, .12], .5, STAY); // the end of it, and it says stop
}
// the lamps down a hallway. b: the box it fills. from: the end where you come in, 1 for the high side, -1 for the low one
export function corridor(r, b, from = 1, { every = 8, bad = 2 } = {}) { const o = b.max[0] - b.min[0] > b.max[2] - b.min[2] ? 0 : 2, c = [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2), L = b.max[o] - b.min[o]; for (let d = 3, i = 0; d < L - 1; d += every, i++) { const p = [c[0], b.max[1] - .18, c[2]]; p[o] = from > 0 ? b.max[o] - d : b.min[o] + d; r.tube(p, o, 1.3, b.max[1], { on: i === bad ? .5 : 1 }); } }
// a clock with two faces on a pole from the ceiling. The second hand has given up: it gets halfway to the next one and falls back
export const clock = ([x, y, z], top, R = .95) => (g, shape, T) => {
  const at = [x, y, z], k = kit(k => { k.rod([x, y, z - .1], [x, y, z + .1], R + .08, R + .08, IRON, 'dark', { sides: 28 }); k.rod([x, y + R, z], [x, top, z], .05, .05, IRON, 'dark', { sides: 8 }); k.box(x, y + R + .12, z, .3, .16, .24, IRON, 'dark', { b: .02 }); }); shape(k, g); const hands = [];
  for (const s of [1, -1]) { const q = grp(g, x, y, z + s * .104); q.rotation.y = s > 0 ? 0 : Math.PI; card(T, q, 'face', R * 2, { at, n: [0, 0, s], bright: .5 }); const hand = (l, w, c, d) => { const h = grp(q, 0, 0, d); shape(kit(k => k.slab(-w / 2, -l * .16, 0, w / 2, l, .012, c, 'dark')), h, [x, y, z + s * .3]); return h; }; hand(R * .5, .07, BLACK, .012).rotation.z = 1.2; hand(R * .74, .05, BLACK, .024).rotation.z = -2.3; hands.push(hand(R * .8, .022, 0xc23a2a, .036)); }
  return (s, t) => { const u = t % 1, a = u < .12 ? u / .12 * .5 : u < .3 ? .5 - (u - .12) / .18 * .5 : 0; for (const h of hands) h.rotation.z = -.4 - a * .105; };
};
// a sign on a gate, or on anything else that isn't a wall
export const onBars = (r, key, p, n, w) => { const F = frame(p, n), h = w / RATIO(key); r.with(F, STAY, k => k.box(0, 0, .014, w + .012, h + .012, .028, IRON, 'dark', { b: .008 })); r.card(key, F, w, h, STAY, { z: .031, bright: .1 }); };
// a shop that's been shut for a while. b: the box it fills (a ghost in levels.js). n: which way it looks. key: the sign over it
export function kiosk(r, b, n, key, { color = 0x5a3a2c, over = false } = {}) {
  const c = [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2), ax = n[0] ? 0 : 2, W = b.max[2 - ax] - b.min[2 - ax], D = b.max[ax] - b.min[ax], H = b.max[1] - b.min[1]; const F = frame([c[0], over ? b.max[1] : b.min[1], c[2]], n); if (over) F.multiply(new THREE.Matrix4().makeRotationZ(Math.PI));
  r.with(F, STAY, k => {
    k.slab(-W / 2, 0, -D / 2, W / 2, .95, D / 2 - .1, color, 'wood'); k.slab(-W / 2 - .04, .95, -D / 2, W / 2 + .04, 1.02, D / 2 + .06, 0x8a5e38, 'wood'); k.slab(-W / 2, 1.02, -D / 2, W / 2, H - .1, D / 2 - .14, 0x24282a, 'dark'); for (const s of [-1, 1]) k.slab(s * (W / 2 - .05) - .05, 1.02, D / 2 - .16, s * (W / 2 - .05) + .05, H - .1, D / 2 - .06, r.ink.trim); k.slab(-W / 2 - .08, H - .1, -D / 2, W / 2 + .08, H, D / 2 + .06, r.ink.deep);
    for (let y = 1.04; y < H - .62; y += .1) k.slab(-W / 2 + .1, y, D / 2 - .14, W / 2 - .1, y + .085, D / 2 - .11, 0x7d8380, 'dark'); for (let i = 0; i < 4; i++) k.slab(-W / 2 + .14 + i * (W - .28) / 4, .14, D / 2 - .1, -W / 2 + .06 + (i + 1) * (W - .28) / 4, .8, D / 2 - .085, 0x3e2a20, 'wood'); });
  const w = Math.min(W - .1, .5 * RATIO(key)); r.card(key, F, w, w / RATIO(key), STAY, { y: H - .38, z: D / 2 - .05, bright: .2, lift: 1.2 });
}

// an old train that isn't going anywhere. m: a point in the middle of its floor, and which way it's turned. front: which ends have their lights on. The stop needs TRAIN on its sheet (art.js)
export function wagon(r, m, { long = 13.6, seed = 1, lit = 1, tag = 'trouble', glow = 1.5, front = [] } = {}) {
  const R = dice(seed), L = long / 2, W = 1.42, turn = a => m.clone().multiply(new THREE.Matrix4().makeRotationY(a)), at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray(), n = Math.max(2, Math.round((long - 1.4) / 4.6)), step = (long - 1.4) / n, flat = { b: 0 };
  r.with(m, STAY, k => {
    k.box(0, 1.38, 0, long, 3.08, W * 2, 0x9aa19d, 'dark', { b: .17 }); k.box(0, 2.9, 0, long - .5, .14, W * 1.3, 0x5d6360, 'dark', flat); for (let i = 0; i < 3; i++) k.box(-L + long * (i + .5) / 3, 3.02, 0, 1.7, .2, 1.3, 0x4c5250, 'dark', flat);
    for (const z of [-1, 1]) { k.box(0, 2.34, z * (W + .004), long - .4, .15, .012, r.ink.trim, 'shell', flat); for (const y of [.3, .42, .54, .66]) k.box(0, y, z * (W + .006), long - .4, .04, .018, 0x6c7470, 'dark', flat); }
    for (const x of [-1, 1]) { k.box(x * (L + .003), 1.55, 0, .02, 1.1, 1.9, 0x1a1c1e, 'dark', flat); k.box(x * (L + .06), .3, 0, .14, .1, .7, IRON, 'dark', flat); k.box(x * (L - 2.3), -.4, 0, 2.5, .36, 2, 0x26292a, 'dark', flat); for (const q of [-.8, .8]) for (const z of [-.74, .74]) k.rod([x * (L - 2.3) + q, -.52, z - .07], [x * (L - 2.3) + q, -.52, z + .07], .4, .4, 0x55595a, 'metal', { sides: 12 }); } k.box(0, -.36, 0, long - 7.4, .4, 1.7, 0x2f3334, 'dark', flat); });
  for (const z of [0, Math.PI]) { const M = turn(z); r.with(M, STAY, (k, F) => { for (let i = 0; i <= n; i++) { const x = -L + .7 + i * step, X = x + .35;
    if (i < n) { for (const e of [-1, 1]) { k.box(X + e * .34, 1.12, W + .012, .64, 1.98, .03, 0x7f8783, 'dark', flat); k.box(X + e * .34, 1.45, W + .03, .38, .72, .012, lit ? 0xffd89a : 0x20262a, lit ? 'glow' : 'dark', flat); } k.box(X, 1.12, W + .034, .03, 1.98, .012, BLACK, 'dark', flat);
      const c = X + step / 2, w = Math.min(2.7, step - 1.75), two = w > 2.2 ? 2 : 1; k.box(c, 1.5, W + .006, w + .14, 1, .02, IRON, 'dark', flat); for (let q = 0; q < two; q++) { const x = c + (q - (two - 1) / 2) * w / two; if (lit) r.card(R() < .4 ? 'win' + (1 + (R(3) | 0)) : 'win0', F, w / two - .06, .84, STAY, { x, y: 1.5, z: W + .02, bright: .85 * lit }); else k.box(x, 1.5, W + .02, w / two - .06, .84, .01, 0x20262a, 'dark', flat); }
      if (lit) r.halo(new THREE.Vector3(c, 1.4, W + .5).applyMatrix4(M).toArray(), 1.9, [1.5, 1.1, .6], .05 * lit, STAY); } }
    if (tag) r.card(tag, F, 3.6, 3.6 / RATIO(tag), STAY, { x: R(-L * .4, L * .4), y: .8, z: W + .05, spin: R(-.04, .04), lift: 1.1 }); }); }
  for (const x of front) { for (const z of [-1, 1]) { r.with(m, STAY, k => k.ball(x * (L + .02), .62, z * .95, .14, 0xfff2cc, 'glow', { detail: 1, sx: .4 })); r.halo(at(x * (L + .12), .62, z * .95), 1.1, [1.6, 1.5, 1.2], .5, STAY); } r.lamps.push({ p: at(x * (L + 1), .8, 0), c: [2.6, 2.4, 1.9], r: 3.4 }); const F = m.clone().multiply(new THREE.Matrix4().makeTranslation(x * L, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(x * Math.PI / 2)); r.with(F, STAY, k => k.box(0, 2.55, .008, 1.5, .3, .02, 0x0c0a08, 'dark', { b: 0 })); r.card('notIn', F, 1.36, .21, STAY, { y: 2.55, z: .026, bright: 1.2 }); }
  if (lit) for (const z of [-1, 1]) for (const x of [-.3, .3]) r.lamps.push({ p: at(x * long, 1.5, z * (W + .55)), c: [1.2 * lit, .88 * lit, .46 * lit], r: glow });
}
// a tube that hangs up from the floor, for the stop that got put in the wrong way around
export function floorTube(r, x, z, { on = 1, l = 1.5 } = {}) {
  r.with(null, STAY, k => { two(s => { k.rod([x + s * l * .36, 0, z], [x + s * l * .36, .84, z], .012, .012, IRON, 'dark', { sides: 5 }); k.box(x + s * l * .36, .01, z, .12, .02, .12, IRON, 'dark', { b: 0 }); k.rod([x - l / 2 + .02, .945, z + s * .046], [x + l / 2 - .02, .945, z + s * .046], .02, .02, on ? 0xf4ffe6 : 0x4a5048, 'glow', { sides: 8 }); }); k.box(x, .88, z, l + .14, .07, .2, ZINC, 'shell', { b: .014 }); });
  if (!on) return; const c = TUBE.map(v => v * on); for (let i = -2; i <= 2; i++) r.halo([x + i * l / 4.4, .97, z], .34, c, .1, STAY); r.halo([x, 1, z], l * .8, c, .075, STAY); r.lamps.push({ p: [x, 1.1, z], at: [[x - l * .4, 1.05, z], [x, 1.05, z], [x + l * .4, 1.05, z]], c, r: 3.9 }); two(s => r.beam([x - .75, .98, z + s * .06], [x + .75, .98, z + s * .06], [x + 1.5, 4.6, z + s * .7], [x - 1.5, 4.6, z + s * .7], c, .05));
}
// a ceiling fan, and at that stop it's on the floor. It still turns
export const fan = ([x, y, z], over = false) => (g, shape) => { const hub = grp(g, x, y, z), s = over ? 1 : -1; shape(kit(k => { k.rod([x, y, z], [x, y + s * .3, z], .05, .05, IRON, 'dark', { sides: 8 }); }), g); const q = shape(kit(k => { k.rod([0, -.07, 0], [0, .07, 0], .16, .16, 0x8a7a5a, 'metal', { sides: 14 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.box(Math.cos(a) * .55, 0, Math.sin(a) * .55, .8, .02, .2, 0x7a5230, 'wood', { b: .004, ry: -a, rx: 0 }); } }), hub, [x, y + s * .3, z]); q.position.y = s * .34; return (_, t) => { q.rotation.y = t * 1.6; }; };
const BAGS = [0x8a4a34, 0x35507d, 0x6b4a30, 0x3f6a4a, 0x7a3a5a, 0xb08a4a, 0x4a4a50, 0xa85a3a, 0x2f5a6a];
// shelves full of what people left behind. b: the box they fill (a ghost). n: which way they look
export function rack(r, b, n, { seed = 1, rows = 4 } = {}) {
  const R = dice(seed), ax = n[0] ? 0 : 2, W = b.max[2 - ax] - b.min[2 - ax], D = b.max[ax] - b.min[ax], H = b.max[1] - b.min[1], F = frame([(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2], n), step = (H - .3) / rows, posts = Math.max(2, Math.round(W / 2.2) + 1);
  r.with(F, STAY, k => {
    for (let i = 0; i < posts; i++) for (const z of [-1, 1]) { const x = -W / 2 + .04 + i * (W - .08) / (posts - 1); k.slab(x - .035, 0, z * (D / 2 - .04) - .035, x + .035, H, z * (D / 2 - .04) + .035, r.ink.trim); }
    for (let y = 0; y < rows; y++) { const Y = .12 + y * step; k.slab(-W / 2, Y - .06, -D / 2, W / 2, Y, D / 2, 0x4a4d4c, 'dark'); for (let x = -W / 2 + .1; x < W / 2 - .5;) { const w = R(.5, .95), h = R(.4, Math.min(step - .16, .95)), d = R(.5, D - .2), c = BAGS[R(BAGS.length) | 0]; if (x + w > W / 2 - .06) break; if (R() < .86) { const X = x + w / 2; k.slab(X - w / 2, Y, -d / 2 + .08, X + w / 2, Y + h, d / 2 + .08, c, 'cloth'); for (const s of [-.28, .28]) k.slab(X + s * w - .025, Y - .004, -d / 2 + .07, X + s * w + .025, Y + h + .006, d / 2 + .088, 0x2a2018, 'cloth'); k.slab(X - .11, Y + h * .5, d / 2 + .08, X + .11, Y + h * .5 + .05, d / 2 + .13, 0x1a1614, 'dark'); if (R() < .3) k.slab(X + w * .12, Y + h * .62, d / 2 + .081, X + w * .34, Y + h * .86, d / 2 + .088, 0xe8dcb8, 'cloth'); } x += w + R(.03, .16); } } });
}
// a luggage belt that goes around and around. b: the box it fills. riders: what's on it, each a list of blocks around the middle of its bottom
export function carousel(r, b, riders) {
  const cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2, rad = (b.max[2] - b.min[2]) / 2, half = (b.max[0] - b.min[0]) / 2 - rad, mid = rad - .55, long = half * 4 + Math.PI * 2 * mid, at = d => { d = ((d % long) + long) % long; const a = half * 2, c = Math.PI * mid; if (d < a) return [cx - half + d, cz + mid, 0]; if ((d -= a) < c) { const q = d / mid; return [cx + half + Math.sin(q) * mid, cz + Math.cos(q) * mid, q]; } if ((d -= c) < a) return [cx + half - d, cz - mid, Math.PI]; const q = (d - a) / mid; return [cx - half - Math.sin(q) * mid, cz - Math.cos(q) * mid, Math.PI + q]; };
  r.with(null, STAY, k => { k.slab(cx - half, .0, cz - rad + .06, cx + half, .5, cz + rad - .06, 0x6b7070, 'dark'); k.slab(cx - half, .5, cz - rad, cx + half, .58, cz + rad, r.ink.trim); for (const s of [-1, 1]) { k.rod([cx + s * half, 0, cz], [cx + s * half, .5, cz], rad - .06, rad - .06, 0x6b7070, 'dark', { sides: 20 }); k.rod([cx + s * half, .5, cz], [cx + s * half, .58, cz], rad, rad, r.ink.trim, 'shell', { sides: 20 }); }
    for (let i = 0, n = Math.round(long / .42); i < n; i++) { const [x, z, a] = at(i * long / n); k.box(x, .595, z, .37, .02, .86, 0x17191a, 'cloth', { b: 0, ry: a }); } k.slab(cx - half, .58, cz - .5, cx + half, 1.02, cz + .5, 0x7d8380, 'dark'); for (const s of [-1, 1]) k.rod([cx + s * half, .58, cz], [cx + s * half, 1.02, cz], .5, .5, 0x7d8380, 'dark', { sides: 14 }); });
  r.movers.push(g => { const all = riders.map(list => { const q = grp(g, 0, .61, 0); bit(q, list); return q; }); return (s, t) => all.forEach((q, i) => { const [x, z, a] = at(i * long / all.length + t * .42); q.position.x = x; q.position.z = z; q.rotation.y = a; }); });
}
export const bag = (w, h, d, c) => [[0, h / 2, 0, w, h, d, c], [-w * .28, h / 2, 0, .05, h + .01, d + .02, 0x2a2018], [w * .28, h / 2, 0, .05, h + .01, d + .02, 0x2a2018], [0, h + .03, 0, .2, .05, .05, 0x1a1614]];
// a crane under the ceiling, with something on its hook that nobody ever came for. It swings a little
export function crane(r, [x, y, z], top, x0, x1) {
  girder(r, [x0, top, z - .5], [x1, top, z - .5], { h: .7, w: .3 }); girder(r, [x0, top, z + .5], [x1, top, z + .5], { h: .7, w: .3 }); r.with(null, STAY, k => { k.box(x, top - .95, z, 1.3, .4, 1.5, 0xd8a524, 'shell', { b: .04 }); k.rod([x, top - 1.2, z - .3], [x, top - 1.2, z + .3], .2, .2, IRON, 'dark', { sides: 12 }); });
  r.movers.push((g, shape) => { const T = top - 1.2, q = grp(g, x, T, z), drop = y - T, m = shape(kit(k => { for (const s of [-1, 1]) k.rod([s * .05, 0, 0], [s * .05, drop + 1.5, 0], .014, .014, IRON, 'dark', { sides: 5 }); k.box(0, drop + 1.42, 0, .2, .26, .16, 0xd8a524, 'shell', { b: .03 }); four((a, b) => k.rod([0, drop + 1.3, 0], [a * .95, drop + .62, b * .36], .012, .012, 0x8a7a5a, 'cloth', { sides: 5 })); k.box(0, drop, 0, 2.3, 1.24, .92, 0x8a4a34, 'cloth', { b: .08 }); for (const s of [-1, 1]) { k.box(s * .66, drop, 0, .14, 1.27, .95, 0x3a2418, 'cloth', { b: .02 }); k.box(s * .66, drop + .1, .48, .2, .16, .03, 0xd8a524, 'metal', { b: .01 }); } k.box(0, drop + .68, 0, .5, .12, .12, 0x2a2018, 'dark', { b: .03 }); k.box(.1, drop - .1, .465, .62, .4, .012, 0xe8dcb8, 'cloth', { b: 0 }); }), q, [x, y + 1, z]); m.position.set(0, 0, 0); return (_, t) => { q.rotation.set(Math.sin(t * .7) * .035, Math.sin(t * .23) * .5, Math.sin(t * .53 + 1) * .03); }; });
}
// an escalator along z that stops halfway up. steps: the ones in levels.js, lowest first. The sides, the rail you hold on to, and the end where it was torn off
export function escalator(r, steps) {
  const a = steps[0], b = steps.at(-1), x0 = a.min[0], x1 = a.max[0], way = Math.sign(b.min[2] - a.min[2]), z0 = way > 0 ? a.min[2] : a.max[2], z1 = way > 0 ? b.max[2] : b.min[2], y0 = a.min[1], y1 = b.max[1], L = Math.hypot(z1 - z0, y1 - y0), tilt = Math.atan2(y1 - y0, Math.abs(z1 - z0)), mid = [(y0 + y1) / 2, (z0 + z1) / 2];
  for (const x of [x0 - .1, x1 + .1]) r.with(null, [x, y0, z0 - way * .25, .2], k => { k.slab(x - .1, y0, Math.min(z0, z0 - way * .5), x + .1, y0 + .82, Math.max(z0, z0 - way * .5), r.ink.trim); k.rod([x, y0 + .82, z0 - way * .5], [x, y0 + .82, z0 + way * .1], .07, .07, 0x16181a, 'cloth', { sides: 10 }); }); // (the posts at the bottom make room for a door)
  r.with(null, STAY, k => {
    for (const s of steps) { const z = way > 0 ? s.min[2] : s.max[2], y = s.max[1]; k.slab(x0, y - .29, Math.min(z, z - way * .012), x1, y - .02, Math.max(z, z - way * .012), 0x3a3e40, 'dark'); k.slab(x0, y - .03, Math.min(z - way * .014, z + way * .04), x1, y + .004, Math.max(z - way * .014, z + way * .04), 0xd8a524, 'cloth'); for (let i = 1; i < 9; i++) k.slab(x0 + i * (x1 - x0) / 9 - .012, y, Math.min(z, z + way * (z1 - z0) / steps.length * way), x0 + i * (x1 - x0) / 9 + .012, y + .006, Math.max(z, z + (z1 - z0) / steps.length), 0x26292a, 'dark'); }
    for (const x of [x0 - .1, x1 + .1]) { k.box(x, mid[0] + .42, mid[1], .2, .95, L - .1, r.ink.trim, 'shell', { b: 0, rx: way > 0 ? -tilt : tilt }); k.box(x, mid[0] + .96, mid[1], .24, .1, L, 0x16181a, 'cloth', { b: .03, rx: way > 0 ? -tilt : tilt }); }
    const R = dice(7); for (let i = 0; i < 7; i++) { const x = x0 + .15 + i * (x1 - x0 - .3) / 6; k.pipe([[x, y1 - .3, z1], [x + R(-.08, .08), y1 - .2 - R(.1, .4), z1 + way * R(.2, .4)], [x + R(-.1, .1), y1 - .5 - R(.3, .8), z1 + way * R(.25, .5)]], .014, [0x2a2c2d, 0xb84a2a, 0x2f5a9a][i % 3], 'cloth', 6, 5); } k.box((x0 + x1) / 2 + .3, y1 - .75, z1 + way * .22, (x1 - x0) * .55, .06, .42, 0x4a4d4c, 'dark', { b: 0, rx: 1.1, rz: .2 }); });
}
// where all the gum came from. b: the box it fills
export function gumballs(r, b) {
  const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2, y = b.min[1], H = b.max[1] - y, R = Math.min(b.max[0] - b.min[0], b.max[2] - b.min[2]) / 2 - .06, cy = y + H - R - .35, D = dice(31), red = 0xc23a2a;
  r.with(null, STAY, k => { k.rod([x, y, z], [x, y + .3, z], R * .92, R * .86, red, 'shell', { sides: 22 }); k.rod([x, y + .3, z], [x, cy - R * .8, z], R * .52, R * .7, red, 'shell', { sides: 22 }); k.rod([x, cy - R * .86, z], [x, cy - R * .62, z], R * .84, R * .84, red, 'shell', { sides: 24 }); k.rod([x, cy + R * .86, z], [x, cy + R * 1.02, z], R * .56, R * .4, red, 'shell', { sides: 20 }); k.ball(x, cy + R * 1.1, z, .16, 0xd8a524, 'metal', { detail: 1 }); k.box(x + R * .66, y + 1.15, z, .16, .7, .6, 0xc3c8c8, 'metal', { b: .03 }); k.rod([x + R * .74, y + 1.24, z], [x + R * .74 + .12, y + 1.24, z], .16, .16, 0x8f979b, 'metal', { sides: 14 }); k.box(x + R * .9, y + 1.24, z, .06, .3, .07, 0x8f979b, 'metal', { b: .01 }); k.box(x + R * .72, y + .62, z, .2, .34, .44, 0x17181a, 'dark', { b: .02 });
    for (let i = 0; i < 150; i++) { const a = D(6.283), h = D(-.82, .22), w = Math.sqrt(Math.max(0, .86 - h * h)) * Math.sqrt(D()) , q = .13 * R; k.ball(x + Math.cos(a) * w * R, cy + h * R, z + Math.sin(a) * w * R, q * D(.8, 1.1), [0xff7fb0, 0xffd23f, 0x5ab0e8, 0x6fc46a, 0xff8a3a, 0xf6f2e6, 0xb07ae0][D(7) | 0], 'shell', { detail: 1 }); } });
  r.movers.push((g, shape, T) => { const q = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 18), windowGlass(T)); q.position.set(x, cy, z); q.renderOrder = 4; g.add(q); return null; });
}
