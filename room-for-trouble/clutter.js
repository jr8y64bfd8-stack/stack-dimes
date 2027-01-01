// Room for Trouble: what stands around in the big stops. People who have been waiting for a while, beds, hay, machines that don't work.
//
// Each one gets the box it has to fill. That box is a ghost in levels.js, so whatever looks solid is solid. Plain blocks, most of them are far away.
import * as THREE from 'three';
import { frame, IRON, BLACK, ZINC } from './station.js';
import { dice } from './dress.js';
import { RATIO } from './paint.js';
import { Kit } from './gear.js';

const STAY = [0, 0, 0, -1], flat = { b: 0 }, two = f => { f(-1); f(1); }, mid = b => [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2), dim = b => [0, 1, 2].map(i => b.max[i] - b.min[i]);
export const facing = ([x, y, z], yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
const COATS = [0x35507d, 0x7a3a3a, 0x4a4a50, 0x3f6a4a, 0x8a6a3a, 0x5a3a6a], HATS = [0x2a2622, 0x4a4038, 0x22304c, 0x6b2f2a];

// somebody who got in line 47 years ago. at: where his feet are. yaw: which way he looks (0 is toward +z). sit: how high his seat is
export function bones(r, at, yaw = 0, { sit = 0, seed = 1, hat = true, coat = true, hold = null, nod = 0 } = {}) {
  const R = dice(seed), BO = 0xe9e2cc, SH = 0xc2b99e, DK = 0x1d1a18, C = COATS[R(COATS.length) | 0], H = HATS[R(HATS.length) | 0], y = sit ? sit - .02 : .84, lean = R(-.05, .05);
  r.with(facing(at, yaw), STAY, k => {
    const b = (x, y, z, w, h, d, c, o = flat) => k.box(x, y, z, w, h, d, c, 'shell', o);
    two(s => { if (sit) { b(s * .09, y + .03, .2, .07, .07, .42, BO); b(s * .09, y - (y - .06) / 2, .4, .06, y - .06, .06, BO); b(s * .09, .04, .45, .11, .08, .25, 0x5a3a28); } else { b(s * .09, .45, 0, .07, .78, .07, BO); b(s * .09, .45, .01, .085, .08, .085, SH); b(s * .09, .04, .05, .11, .08, .26, 0x5a3a28); } });
    b(0, y + .03, 0, .28, .1, .18, BO); b(0, y + .32, -.03, .07, .5, .07, SH);
    if (coat) { b(0, y + .34, 0, .37, .5, .23, C); b(0, y + .34, .12, .06, .46, .012, 0xf3eee0); b(0, y + .4, .128, .05, .3, .01, 0xb03a2a); } else for (let i = 0; i < 4; i++) b(0, y + .16 + i * .1, .01, .26 + i * .024, .045, .2, BO);
    const A = coat ? C : BO; b(-.23, y + .4, 0, .08, .34, .09, A); b(.23, y + .4, 0, .08, .34, .09, A);
    if (hold === 'paper') { two(s => b(s * .2, y + .27, .15, .06, .06, .28, A)); b(0, y + .38, .31, .5, .36, .02, 0xcfc7ae); b(0, y + .48, .322, .4, .06, .006, DK); b(-.1, y + .34, .322, .2, .14, .006, 0x8a8474); }
    else if (hold === 'watch') { b(-.21, y + .27, .1, .06, .06, .2, A); b(-.1, y + .32, .2, .22, .05, .05, BO); b(-.03, y + .33, .2, .06, .07, .07, 0xd8a524); b(.23, y + .1, .02, .06, .3, .06, BO); }
    else two(s => { b(s * .23, y + .1, .03, .055, .3, .055, BO); b(s * .23, y - .06, .04, .07, .09, .08, SH); });
    if (hold === 'bag') { b(.23, y - .3, .05, .13, .32, .46, 0x5a3a28); b(.23, y - .12, .05, .03, .06, .14, DK); }
    const h = y + .62; k.box(0, h + .17, .02, .27, .23, .27, BO, 'shell', { b: .02, rx: nod, rz: lean }); k.box(0, h + .05, .05, .19, .07, .19, SH, 'shell', { b: 0, rx: nod, rz: lean }); two(s => k.box(s * .065, h + .18, .152, .08, .085, .02, DK, 'shell', { b: 0, rx: nod, rz: lean })); k.box(0, h + .1, .156, .03, .045, .012, DK, 'shell', { b: 0, rx: nod, rz: lean });
    if (hat) { k.box(0, h + .3, .02, .4, .025, .42, H, 'cloth', { b: 0, rz: lean }); k.box(0, h + .365, .02, .27, .12, .28, H, 'cloth', { b: .02, rz: lean }); }
  });
}

const SHEETS = [0x6f9ad0, 0xd88a9a, 0x8ac0a0, 0xe0c070, 0xb090d0, 0xe0906a];
// a bed. b: the box it fills. head: which end the pillow is on, along the long side (1 or -1)
export function bed(r, b, head = 1, seed = 1) {
  const R = dice(seed), [w, h, d] = dim(b), c = mid(b), o = w > d ? 0 : 2, W = Math.min(w, d), L = Math.max(w, d), F = facing([c[0], b.min[1], c[2]], o ? (head > 0 ? 0 : Math.PI) : head > 0 ? Math.PI / 2 : -Math.PI / 2), C = SHEETS[R(SHEETS.length) | 0];
  r.with(F, STAY, k => {
    k.slab(-W / 2, .1, -L / 2, W / 2, .24, L / 2, 0x7a5230, 'wood'); for (const x of [-1, 1]) for (const z of [-1, 1]) k.slab(x * (W / 2 - .06) - .05, 0, z * (L / 2 - .06) - .05, x * (W / 2 - .06) + .05, .1, z * (L / 2 - .06) + .05, 0x3e2a20, 'wood');
    k.box(0, .24 + (h - .26) / 2, 0, W - .06, h - .26, L - .06, 0xf0ead8, 'cloth', { b: .04 }); k.box(0, h - .035, -L * .12, W, .06, L * .72, C, 'cloth', { b: .02 }); two(s => k.box(s * (W / 2 + .001), h * .7, -L * .12, .012, h * .4, L * .72, C, 'cloth', flat)); k.box(0, h + .02, L / 2 - .3, W * .62, .1, .36, 0xfffaf0, 'cloth', { b: .035, ry: R(-.12, .12) });
  });
}
// mattresses, one on top of the other, and nobody was careful
export function pile(r, b, n, seed = 1) { const R = dice(seed), [w, h, d] = dim(b), c = mid(b); r.with(null, STAY, k => { for (let i = 0; i < n; i++) { const y = b.min[1] + (i + .5) * h / n, x = c[0] + R(-.05, .05), z = c[2] + R(-.05, .05), W = w - .16, D = d - .16, C = SHEETS[(i + seed) % SHEETS.length]; k.box(x, y, z, W, h / n - .015, D, i & 1 ? 0xf0ead8 : 0xe2dac4, 'cloth', { b: .05, ry: R(-.04, .04) }); for (let j = 1; j < 6; j++) k.box(x - W / 2 + j * W / 6, y, z, .05, h / n - .008, D + .006, C, 'cloth', flat); } }); }
// bales of hay, as many as fit, and what fell out of them
export function hay(r, b, seed = 1) {
  const R = dice(seed), [w, h, d] = dim(b), rows = Math.max(1, Math.round(h / .62)), nx = Math.max(1, Math.round(w / 1)), nz = Math.max(1, Math.round(d / .64)), H = h / rows; r.with(null, STAY, k => {
    for (let y = 0; y < rows; y++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = b.min[0] + (i + .5) * w / nx, Z = b.min[2] + (j + .5) * d / nz, Y = b.min[1] + (y + .5) * H; k.box(X, Y, Z, w / nx - .03, H - .02, d / nz - .03, [0xd8b04a, 0xcfa440, 0xdfba5a][R(3) | 0], 'cloth', { b: .05 }); for (const s of [-.26, .26]) k.slab(X + s * w / nx - .014, Y - H / 2 + .004, Z - d / nz / 2 + .008, X + s * w / nx + .014, Y + H / 2 - .004, Z + d / nz / 2 - .008, 0x8a5a2c, 'cloth'); }
    for (let i = 0; i < 22; i++) { const x = mid(b)[0] + R(-.5, .5) * (w + 1.2), z = mid(b)[2] + R(-.5, .5) * (d + 1.2); k.rod([x, b.min[1] + .02, z], [x + R(-.15, .15), b.min[1] + .03, z + R(-.15, .15)], .007, .007, 0xe0bc5c, 'cloth', { sides: 4 }); } });
}
// machines in a row. n: which way they look. screens: what each one says (its width in the box is split between them)
export function machines(r, b, n, screens, { color = 0x2f5a6a, top = 0xd8a524 } = {}) {
  const ax = n[0] ? 0 : 2, W = b.max[2 - ax] - b.min[2 - ax], D = b.max[ax] - b.min[ax], H = b.max[1] - b.min[1], c = mid(b), F = frame([c[0], b.min[1], c[2]], n), w = W / screens.length;
  screens.forEach((key, i) => { const x = -W / 2 + (i + .5) * w, m = w - .12; r.with(F, STAY, k => {
    k.box(x, H / 2, -.03, m, H, D - .06, color, 'shell', { b: .03 }); k.box(x, H - .16, D / 2 - .05, m, .3, .06, top, 'shell', { b: .01 }); k.box(x, H * .62, D / 2 - .055, m * .78, H * .26, .03, BLACK, 'dark', flat); k.box(x + m * .26, H * .4, D / 2 - .05, m * .2, .2, .03, ZINC, 'metal', { b: .01 }); k.box(x + m * .26, H * .4, D / 2 - .03, .018, .09, .01, BLACK, 'dark', flat); k.box(x - m * .14, H * .19, D / 2 - .05, m * .5, .26, .03, BLACK, 'dark', flat); k.box(x - m * .14, H * .19 - .1, D / 2 - .01, m * .5, .05, .05, ZINC, 'metal', { b: .008 }); for (let j = 0; j < 6; j++) k.box(x - m * .3 + (j % 3) * .11, H * .43 - (j / 3 | 0) * .11, D / 2 - .045, .07, .07, .03, [0xf3eee0, 0xd8301e, 0x3c9a50][j % 3], 'shell', { b: .008 }); });
    const cw = m * .72; r.card(key, F, cw, cw / RATIO(key), STAY, { x, y: H * .62, z: D / 2 - .036, bright: .9 }); });
}
// a stone to stand on, with a plate on the front. Gives back how high the top is
export function pedestal(r, b, h, n, key) { const c = mid(b), [w, , d] = dim(b), y = b.min[1]; r.with(null, STAY, k => { k.box(c[0], y + .11, c[2], w, .22, d, 0x6a6e6a, 'dark', { b: .03 }); k.box(c[0], y + .2 + (h - .3) / 2, c[2], w - .36, h - .3, d - .36, 0x7d827c, 'dark', { b: .03 }); k.box(c[0], y + h - .08, c[2], w - .14, .16, d - .14, 0x6a6e6a, 'dark', { b: .03 }); }); if (key) { const ax = n[0] ? 0 : 2, p = [c[0], y + h * .52, c[2]]; p[ax] += n[ax] * ((ax ? d : w) / 2 - .18); const W = Math.min((ax ? w : d) - .6, 1.7); r.with(frame(p, n), STAY, k => k.box(0, 0, .014, W + .08, W / RATIO(key) + .08, .026, IRON, 'dark', { b: .008 })); r.card(key, frame(p, n), W, W / RATIO(key), STAY, { z: .03, bright: .15 }); } return y + h; }
// a boiler as tall as a house. n: which way its fire looks. It goes up into the ceiling at top
export function boiler(r, b, n, top, { name = null, seed = 1 } = {}) {
  const c = mid(b), ax = n[0] ? 0 : 2, W = b.max[2 - ax] - b.min[2 - ax], D = b.max[ax] - b.min[ax], H = b.max[1] - b.min[1], R = Math.min(W, D) / 2 - .2, F = frame([c[0], b.min[1], c[2]], n), q = dice(seed), RED = r.ink.trim, y = 2.4 + (H > 7 ? 1.7 : 0);
  r.with(F, STAY, k => {
    k.box(0, .3, 0, W, .6, D, 0x2f3334, 'dark', flat); k.rod([0, .6, 0], [0, H - 1, 0], R, R, 0x4a4442, 'dark', { sides: 20 }); k.ball(0, H - 1, 0, R, 0x4a4442, 'dark', { detail: 2, sy: .62 }); for (const h of [1.1, (H - .4) / 2, H - 1.3]) k.rod([0, h - .09, 0], [0, h + .09, 0], R + .06, R + .06, RED, 'shell', { sides: 20 });
    k.rod([0, y, R - .5], [0, y, D / 2 - .06], .98, .98, 0x2a2c2d, 'dark', { sides: 18 }); k.rod([0, y, D / 2 - .08], [0, y, D / 2 - .02], .78, .78, 0xff7a20, 'glow', { sides: 18 }); for (let i = -2; i <= 2; i++) k.box(i * .3, y, D / 2, .07, 1.56 - Math.abs(i) * .24, .05, 0x1a1412, 'dark', flat); k.ring(0, y, D / 2 - .02, .9, .09, RED, 'shell', { seg: 20 });
    const x = q(-.3, .3); k.rod([x, H - .6, 0], [x, top - b.min[1], 0], .34, .34, 0x5a5250, 'dark', { sides: 12 }); for (let h = H + .6; h < top - b.min[1]; h += 1.6) k.rod([x, h, 0], [x, h + .14, 0], .4, .4, RED, 'shell', { sides: 12 }); for (const s of [-1, 1]) k.pipe([[s * (R + .06), 1.2, .3], [s * (W / 2 - .1), 2, .4], [s * (W / 2 - .1), H - 1.4, .2], [s * R * .8, H - .6, 0]], .08, RUSTY[s > 0 ? 0 : 1], 'dark', 12, 7); });
  const at = [c[0], b.min[1] + y, c[2]]; at[ax] += n[ax] * (D / 2 + .1); r.halo(at, 2.6, [2, .9, .25], .5, STAY); r.lamps.push({ p: at.map((v, i) => v + n[i] * .7), c: [3, 1.35, .42], r: 3.6 }); r.card('gauge', F, .66, .66, STAY, { x: .1, y: y + 1.6, z: R + .1, bright: .3 }); r.with(F, STAY, k => k.rod([.1, y + 1.6, R - .3], [.1, y + 1.6, R + .09], .36, .36, 0x8a7a4a, 'metal', { sides: 14 }));
  if (name) { r.card(name, F, 1.3, 1.3 / RATIO(name), STAY, { y: y - 1.5, z: R + .16, bright: .1 }); r.with(F, STAY, k => k.box(0, y - 1.5, R + .06, 1.36, 1.3 / RATIO(name) + .06, .18, IRON, 'dark', flat)); }
}
const RUSTY = [0x7a4a2c, 0x5a4a44];
// an elevator that stopped somewhere it shouldn't have. n: which way its doors look. top: where its cables come from
export function lift(r, b, n, top, { sign = null, fallen = false, lit = true, seed = 1 } = {}) {
  const c = mid(b), ax = n[0] ? 0 : 2, W = b.max[2 - ax] - b.min[2 - ax], D = b.max[ax] - b.min[ax], H = b.max[1] - b.min[1], F = frame([c[0], b.min[1], c[2]], n), X = W / 2, Z = D / 2; if (fallen) F.multiply(new THREE.Matrix4().makeRotationZ(.07));
  r.with(F, STAY, k => {
    k.slab(-X, 0, -Z, X, .16, Z, 0x3a3e40, 'dark'); k.slab(-X, H - .22, -Z, X, H, Z, 0x3a3e40, 'dark'); k.slab(-X, .16, -Z, X, H - .22, -Z + .08, 0x7a5230, 'wood'); for (const s of [-1, 1]) { k.slab(s * X - (s > 0 ? .08 : 0), .16, -Z, s * X + (s > 0 ? 0 : .08), H - .22, Z, 0x7f8783, 'dark'); k.slab(s * (X - .3) - .3, .16, Z - .1, s * (X - .3) + .3, H - .5, Z - .04, 0x9aa19d, 'shell'); k.slab(s * X - .05, 0, Z - .06, s * X + .05, H, Z + .04, r.ink.trim); k.slab(s * X - .05, 0, -Z, s * X + .05, H, -Z + .1, r.ink.trim); k.box(s * X, .74, 0, .03, .2, D - .1, r.ink.trim, 'shell', flat); k.box(s * X, H * .56, 0, .03, .96, D * .46, IRON, 'dark', flat); k.box(s * X, H * .56, 0, .045, .82, D * .46 - .14, lit ? 0xffd89a : 0x20262a, lit ? 'glow' : 'dark', flat); } k.slab(-X, H - .5, Z - .08, X, H - .22, Z + .03, r.ink.trim); k.slab(-X + .1, .16, -Z + .1, X - .1, .19, Z - .1, 0x6a2430, 'cloth'); k.rod([-X + .2, 1.1, -Z + .14], [X - .2, 1.1, -Z + .14], .03, .03, 0xc8a040, 'metal', { sides: 7 });
    if (lit) k.box(0, H - .25, 0, W * .5, .05, D * .4, 0xffe2a6, 'glow', flat); });
  const ROOF = [c[0], b.max[1], c[2], .3]; r.with(F, ROOF, k => k.box(0, H + .12, 0, .6, .24, .5, IRON, 'dark', flat)); // (its roof takes a door, and then all of this steps aside)
  if (!fallen) r.with(null, ROOF, k => { for (const s of [-.12, .12]) k.rod([c[0] + s, b.max[1] + .1, c[2]], [c[0] + s, top, c[2]], .022, .022, 0x1b1d1e, 'dark', { sides: 5 }); }); else r.with(null, ROOF, k => { const q = dice(seed); for (let i = 0; i < 5; i++) k.pipe([[c[0] + q(-.3, .3), b.max[1], c[2]], [c[0] + q(-1, 1), b.max[1] + q(.06, .16), c[2] + q(-1, 1)], [c[0] + q(-1.4, 1.4), b.max[1] + .04, c[2] + q(-1.4, 1.4)]], .022, 0x1b1d1e, 'dark', 8, 5); });
  if (lit) { r.halo([c[0], b.max[1] - .6, c[2]], 1.8, [1.5, 1.1, .6], .12, STAY); const p = [c[0], b.max[1] - .8, c[2]]; p[ax] += n[ax] * Z * .7; r.lamps.push({ p, c: [1.7, 1.25, .66], r: 2.6 }); } if (sign) r.card(sign, F, W * .62, W * .62 / RATIO(sign), STAY, { y: H - .36, z: Z + .036, bright: .3 });
}
// a tub of gum, hot. It breathes
export function vat(r, b, seed = 1) {
  const c = mid(b), R = Math.min(b.max[0] - b.min[0], b.max[2] - b.min[2]) / 2, y0 = b.min[1], y1 = b.max[1], q = dice(seed), PINK = 0xff7fb0;
  r.with(null, STAY, k => { k.rod([c[0], y0, c[2]], [c[0], y1 - .5, c[2]], R - .12, R - .12, 0x7f8783, 'dark', { sides: 22 }); for (const h of [.2, .5, .8]) k.rod([c[0], y0 + (y1 - y0) * h - .1, c[2]], [c[0], y0 + (y1 - y0) * h + .1, c[2]], R - .05, R - .05, r.ink.trim, 'shell', { sides: 22 }); k.rod([c[0], y1 - .56, c[2]], [c[0], y1 - .34, c[2]], R, R, 0x5a5f5c, 'dark', { sides: 22 }); k.ball(c[0], y1 - .5, c[2], R - .16, PINK, 'shell', { detail: 2, sy: .17 });
    for (let i = 0; i < 11; i++) { const a = q(6.283), l = q(.5, 2.6), w = q(.14, .3); k.ball(c[0] + Math.cos(a) * (R - .03), y1 - .46, c[2] + Math.sin(a) * (R - .03), w * 1.2, PINK, 'shell', { detail: 1 }); k.rod([c[0] + Math.cos(a) * (R - .05), y1 - .4, c[2] + Math.sin(a) * (R - .05)], [c[0] + Math.cos(a) * (R - .05), y1 - .4 - l, c[2] + Math.sin(a) * (R - .05)], w * .8, w * .45, PINK, 'shell', { sides: 7 }); k.ball(c[0] + Math.cos(a) * (R - .05), y1 - .4 - l, c[2] + Math.sin(a) * (R - .05), w * .6, PINK, 'shell', { detail: 1 }); } });
  r.movers.push((g, shape) => { const all = [0, 1].map(i => { const a = i * 2.4 + seed, p = [c[0] + Math.cos(a) * R * .5, y1 - .32, c[2] + Math.sin(a) * R * .5], k = new Kit(); k.pin = STAY; k.ball(0, 0, 0, .5, 0xffa9cc, 'shell', { detail: 1 }); const m = shape(k, g, p); m.position.set(...p); return m; }); return (s, t) => all.forEach((m, i) => { const u = (t * .23 + i * .27) % 1; m.scale.setScalar(u < .86 ? .2 + u * .9 : Math.max(.01, (1 - u) * 6)); }); });
}
