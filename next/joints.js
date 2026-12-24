import { RAD, WALL } from './tube.js?v=10';
// What each joint looks like in 3D. The weld model works in (u, z): u across the weld, z out of it toward the torch.
// Plates are drawn in world inches, y up and z toward you. T and lap sit with one plate flat on the bench, so they're turned 45 degrees.
const S2 = Math.SQRT1_2, T = .12, NT = T * S2, E = .0012, GV = .155 / 1.303, bv = Math.hypot(1, 1.303), FAR = 9;
// an edge of a plate: [from y,z] [to y,z], face: 1 flat face, 0 sheared edge, -1 tucked away, only seen through a hole, -2 not drawn (the weld's crater can dip below it)
// h = where to look up its heat, side = 0 the arc side, +-1 the back of a plate (h is then inches from the joint), +-2 same but never blown through. ao = inches from an inside corner, sm = inches from the seam
const ed = (a, b, face, h, side = 0, ao = [FAR, FAR], sm = ao) => ({ a, b, face, h, side, ao, sm });
const box = (y0, y1, z0, z1) => ({ c: [(y0 + y1) / 2, (z0 + z1) / 2], h: [(y1 - y0) / 2, (z1 - z0) / 2], a: [1, 0] });
const flatView = { reset: [[.12, .16, .06], [-2.65, 2.10, 2.75]], whole: [[0, 0, 0], [-2.7, 2.5, 2.9]], bead: [[0, .02, 0], [-.22, 1.14, .80]], end: [[0, .04, 0], [-2.1, .98, 1.15]], back: [[0, 0, 0], [1.9, 2.1, -2.9]], under: [[0, -.1, 0], [-1.1, -2.9, 1.2]], cut: [-1.36, .44, .52] };
// two flat plates side by side. g = half width of the groove at the top
const pair = (th, g, u0, B) => [1, -1].map(q => { const z = v => q * v, o = []; o.push(ed([-E, z(g)], [-E, z(1)], 1, [z(g), z(1)]), ed([-E, z(1)], [-th, z(1)], 0, [z(1), z(1)]), ed([-th, z(1)], [-th, z(0)], 1, [1, 0], q, undefined, [1, 0])); if (g) o.push(ed([-th, z(0)], [-.155 - E, z(0)], -1, [0, 0]), ed([-.155 - E, z(0)], [-E, z(g)], 1, [0, z(g)], 0, [.02, .20], [0, .2])); else o.push(ed([-th, z(0)], [-.06, z(0)], -1, [0, 0]), ed([-.06, z(0)], [-E, z(0)], -2, [0, 0])); return o; });
const leg = 1, tent = q => {                                      // one leg of the outside corner, standing like a tent
  const P = (s, t) => [-s * S2 + t * S2, q * (s * S2 + t * S2)], h = (s, t) => q * (NT + s * S2) * (t ? 1 : 0); // s down the leg, t through it
  return [ed(P(0, T - E), P(leg, T - E), 1, [h(0, 1), h(leg, 1)]), ed(P(leg, T - E), P(leg, 0), 0, [q * .7, q * .7]), ed(P(leg, 0), P(0, 0), 1, [leg, 0], q, [leg, 0]), ed(P(0, 0), P(0, T - E), 1, [0, q * NT], 0, [0, T])];
};
export const SHAPE = {
  tee: { turn: 1, name: 'T joint', noun: 'T joint', um: .335, st: .74, floor: -.1203, bk: [.12, .82, S2], seam: [0, -.1212, 0, .0005], aims: ['Upright toe', 'Middle', 'Plate toe'],
    segs: [[-.335, 0, [0, 1], [.335 / S2, 0]], [0, .335, [1, 0], [0, .335 / S2]]],
    plates: [[ed([-E, -1], [-E, -.1212], 1, [.8788, 0], -2, [.8788, 0]), ed([-E, -.1212], [-E, 0], -1, [0, 0]), ed([-E, 0], [-E, 1.06], 1, [0, 1.06 * S2], 0, [0, 1.06]), ed([-E, 1.06], [-.1212, 1.06], 0, [.74, .74]), ed([-.1212, 1.06], [-.1212, -1], 1, [1.06, -1], 1), ed([-.1212, -1], [-E, -1], 0, [.74, .74])],
      [ed([0, -E], [1.06, -E], 1, [0, -1.06 * S2], 0, [0, 1.06]), ed([1.06, -E], [1.06, -.1212], 0, [-.74, -.74]), ed([1.06, -.1212], [0, -.1212], 1, [1.06, 0], -1, [1.06, 0]), ed([0, -.1212], [0, -E], -1, [0, 0])]],
    boxes: [box(-.1212, 0, -1, 1.06), box(0, 1.06, -.1212, 0)],
    view: { reset: [[.12, .24, .22], [-2.75, 1.95, 2.85]], whole: [[0, .34, .05], [-2.7, 2.3, 2.9]], bead: [[0, .07, .07], [-.22, .92, 1.0]], back: [[0, .34, .02], [1.9, 1.9, -2.9]], end: [[0, .14, .10], [-2.2, .80, 1.15]], under: [[0, 0, .02], [-1.5, -2.6, 1.9]], cut: [-1.36, .40, .60] } },
  lap: { turn: 1, name: 'Lap', noun: 'lap joint', um: .335, st: .70, floor: -.1203, bk: [.12, .82, S2], seam: [0, -.75, 0, .0005], aims: ['Top toe', 'Middle', 'Bottom toe'],
    segs: [[-.335, -NT, [1, 0], [FAR, FAR]], [-NT, 0, [0, 1], [T, 0]], [0, .335, [1, 0], [0, .335 / S2]]],
    plates: [[ed([-E, -.75], [-E, 0], -1, [0, 0]), ed([-E, 0], [-E, 1.06], 1, [0, 1.06 * S2], 0, [0, 1.06]), ed([-E, 1.06], [-.1212, 1.06], 0, [.74, .74]), ed([-.1212, 1.06], [-.1212, -.75], 1, [1.06, -.75], 1), ed([-.1212, -.75], [-E, -.75], 0, [.6, .6])],
      [ed([0, -E], [T - E, -E], 1, [0, -NT], 0, [0, T]), ed([T - E, -E], [T - E, -1.2], 1, [-NT, -NT - 1.2 * S2]), ed([T - E, -1.2], [0, -1.2], 0, [-.74, -.74]), ed([0, -1.2], [0, -.75], 1, [1.2, .75], -1, [.45, 0]), ed([0, -.75], [0, -E], -1, [0, 0])]],
    boxes: [box(-.1212, 0, -.75, 1.06), box(0, T, -1.2, 0)],
    view: { reset: [[.12, .20, .20], [-2.70, 2.00, 2.80]], whole: [[0, 0, -.05], [-2.6, 2.5, 2.9]], bead: [[0, .05, .07], [-.22, .98, .96]], back: [[0, 0, 0], [1.9, 1.9, -2.9]], end: [[0, .08, .06], [-2.2, .86, 1.15]], under: [[0, 0, 0], [-1.5, -2.6, 1.9]], cut: [-1.36, .42, .58] } },
  butt: { name: 'Butt', noun: 'butt joint', um: .335, st: .46, floor: -.1203, zb: () => -T, flat: T, bk: [.055, .96, 1], seam: [-T, 0, 0, 0], aims: ['Far side', 'Middle', 'Near side'],
    segs: [[-.335, 0, [1, 0], [FAR, FAR], [.335, 0]], [0, .335, [1, 0], [FAR, FAR], [0, .335]]], plates: pair(T, 0), boxes: [box(-T, 0, -1, 0), box(-T, 0, 0, 1)], view: flatView },
  vee: { name: 'V-groove', noun: 'V-groove', um: .335, st: .50, floor: -.1878, zb: () => -.1875, flat: .1875, bk: [.07, .96, 1], seam: [-.1875, 0, -.155, 0], aims: ['Far side', 'Middle', 'Near side'],
    segs: [[-.335, -GV, [1, 0], [FAR, FAR]], [-GV, 0, [1 / bv, 1.303 / bv], [.215, .02], [.195, 0]], [0, GV, [1 / bv, -1.303 / bv], [.02, .215], [0, .195]], [GV, .335, [1, 0], [FAR, FAR]]], plates: pair(.1875, GV), boxes: [box(-.1875, 0, -1, 0), box(-.1875, 0, 0, 1)], view: flatView },
  corner: { name: 'Corner', noun: 'outside corner', um: .335, st: .42, floor: -leg * S2 - .0003, zb: u => -Math.abs(u), bk: [.06, .72, S2], seam: [FAR, FAR, FAR, FAR], aims: ['Far side', 'Middle', 'Near side'],
    segs: [[-.335, -NT, [S2, -S2], [FAR, FAR]], [-NT, 0, [S2, S2], [T, 0]], [0, NT, [S2, -S2], [0, T]], [NT, .335, [S2, S2], [FAR, FAR]]], plates: [tent(1), tent(-1)],
    boxes: [1, -1].map(q => ({ c: [(-leg / 2 + T / 2) * S2, q * (leg / 2 + T / 2) * S2], h: [leg / 2, T / 2], a: [-S2, q * S2] })),
    view: { ...flatView, reset: [[.12, .12, .06], [-2.75, 1.85, 2.85]], whole: [[0, -.25, 0], [-2.8, 1.9, 2.9]], back: [[0, -.25, 0], [1.9, 1.7, -2.9]], under: [[0, -.2, 0], [-1.25, -2.9, .12]], bead: [[0, .08, 0], [-.22, 1.14, .80]], end: [[0, .06, 0], [-2.2, .80, 1.15]] } },
  edge: { name: 'Edge', noun: 'edge joint', um: .21, shear: .25, st: .42, floor: -1.0003, bk: [.06, .5, 1], seam: [-1, 0, 0, 0], aims: ['', 'Middle', ''],
    segs: [[-.21, -T, [0, -1], [FAR, FAR]], [-T, 0, [1, 0], [FAR, FAR], [T, 0]], [0, T, [1, 0], [FAR, FAR], [0, T]], [T, .21, [0, 1], [FAR, FAR]]],
    plates: [1, -1].map(q => [ed([-E, 0], [-E, q * (T - E)], 1, [0, q * T]), ed([-E, q * (T - E)], [-1, q * (T - E)], 1, [q * T, q * .37]), ed([-1, q * (T - E)], [-1, 0], 0, [q * .37, q * .37]), ed([-1, 0], [-.06, 0], -1, [0, 0]), ed([-.06, 0], [-E, 0], -2, [0, 0])]),
    boxes: [box(-1, 0, 0, T), box(-1, 0, -T, 0)],
    view: { ...flatView, reset: [[.12, .12, .06], [-2.75, 1.85, 2.85]], whole: [[0, -.42, 0], [-2.8, 1.7, 2.9]], back: [[0, -.42, 0], [1.9, 1.5, -2.9]], under: [[0, -.5, 0], [-1.6, -2.4, 2.0]], bead: [[0, .03, 0], [-.22, 1.10, .86]] } },
  free: { name: 'Free weld', noun: 'plate', um: 1.5, du: .0125, tile: .25, st: .46, floor: -.1203, flat: T, bk: [0, 1, 1], seam: [FAR, FAR, FAR, FAR], aims: [],      // a 5 x 3 plate you can weld any direction on
    segs: [[-1.5, 1.5, [1, 0], [FAR, FAR]]],
    plates: [[ed([-E, -1.5], [-E, 1.5], 1, [-1.5, 1.5]), ed([-E, 1.5], [-T, 1.5], 0, [1.49, 1.49]), ed([-T, 1.5], [-T, 0], 1, [1.5, 0], 1), ed([-T, 0], [-T, -1.5], 1, [0, 1.5], -1), ed([-T, -1.5], [-E, -1.5], 0, [-1.49, -1.49])]],
    boxes: [box(-T, 0, -1.5, 0), box(-T, 0, 0, 1.5)],
    view: { reset: [[0, 0, .1], [-.35, 6.4, 6.1]], whole: [[0, .25, 0], [-1.9, 3.0, 4.6]], bead: [[0, .02, 0], [-.3, 1.15, 1.2]], end: [[0, 0, 0], [0, 9, .9]], back: [[0, 0, 0], [1.9, 2.6, -3.6]], under: [[0, -.1, 0], [-1.1, -4.4, 1.6]], cut: [-1.36, .44, .52] } }
};
SHAPE.tube = { key: 'tube', name: 'Exhaust', noun: 'exhaust', tube: RAD, um: .335, len: .80, st: .46, floor: -(RAD + 2.35), flat: WALL, zb: () => -WALL, bk: [.02, .96, 1], seam: [FAR, FAR, FAR, FAR], aims: [], cs: [1, 0], shear: 0,      // 2" exhaust tube on a positioner. u runs along the tube
  plates: [], boxes: [box(-WALL, 0, -.8, 0), box(-WALL, 0, 0, .8)],
  view: { reset: [[-.06, -.06, .04], [-2.55, 2.75, 3.00]], whole: [[0, -1.0, -.55], [-3.6, 2.2, 4.0]], bead: [[0, -.02, 0], [-.30, 1.25, 1.05]], end: [[0, -.02, 0], [-.30, 1.25, 1.05]], back: [[0, -.97, .02], [-3.45, 2.0, 2.05]], under: [[0, -1.80, -.02], [.16, .95, 1.75]], cut: [0, 1, 1] } };
export const ORDER = ['butt', 'vee', 'tee', 'lap', 'corner', 'edge'];
// stand a little lower than looking straight down at it, so you see over the part into the shop
const low = ([t, d], deg, up = 0) => { const L = Math.hypot(...d), r = Math.hypot(d[0], d[2]), e = Math.atan2(d[1], r) - deg * Math.PI / 180, k = Math.cos(e) * L / r; return [[t[0], t[1] + up, t[2]], [d[0] * k, Math.sin(e) * L, d[2] * k]]; };
for (const k in SHAPE) { const s = SHAPE[k], v = s.view; s.key = k; s.cs = s.turn ? [S2, S2] : [1, 0]; s.shear ||= 0; s.view = { ...v, reset: low(v.reset, 5, s.turn ? .05 : .10), whole: low(v.whole, s.turn ? 8 : 9, s.turn ? .22 : .30) }; if (k === 'free' || k === 'tube') s.view = v; }
/* Where you stand while you weld. az, el = degrees around and up from straight in front, wide = inches of plate across the screen, at = where the puddle sits on
   the screen (0 to 1 from the left, 0 to 1 from the top). On a T or a lap the torch leans out at you, so you get down low and to the side, same as at the bench. */
const STAND = { tee: { az: -47, el: 8, wide: 1.32, at: [.43, .55] }, lap: { az: -50, el: 12, wide: 1.32, at: [.43, .53] }, butt: { az: -42, el: 26, wide: 1.36, at: [.42, .52] }, vee: { az: -42, el: 27, wide: 1.40, at: [.42, .52] },
  corner: { az: -42, el: 23, wide: 1.36, at: [.42, .52] }, edge: { az: -42, el: 23, wide: 1.36, at: [.42, .52] }, tube: { az: -40, el: 34, wide: 1.36, at: [.43, .52] } };
/* Red pencil: each mark runs from a (next to the weld) to b, [y, z] in world inches. n = straight out of that face. up = which way is up for the word at the stop line. */
const PENCIL = { tee: { a: [.215, .004], b: [.345, .004], n: [0, 1], up: 1 }, lap: { a: [.004, .150], b: [.004, .430], n: [1, 0], up: -1 }, butt: { a: [.004, .130], b: [.004, .305], n: [1, 0], up: -1 }, vee: { a: [.004, .145], b: [.004, .320], n: [1, 0], up: -1 },
  corner: { a: [.037, .138], b: [-.076, .251], n: [S2, S2], up: -1 }, edge: { a: [-.030, .1235], b: [-.170, .1235], n: [0, 1], up: -1 } };
/* The picture for the work order: where the camera goes and what it looks at */
const PHOTO = { tee: [-40, 23, [0, .30, .18]], lap: [-40, 30, [0, 0, 0]], butt: [-42, 34, [0, -.05, 0]], vee: [-42, 34, [0, -.05, 0]], corner: [-42, 24, [0, -.32, 0]], edge: [-42, 24, [0, -.42, 0]], tube: [-38, 19, [-.1, -1.0, .1]], free: [-14, 58, [0, 0, 0]] };
for (const k in SHAPE) { SHAPE[k].stand = STAND[k]; SHAPE[k].pencil = PENCIL[k]; SHAPE[k].photo = PHOTO[k]; }
export const toYZ = (s, u, z) => [z * s.cs[0] - u * s.cs[1], z * s.cs[1] + u * s.cs[0]];          // model (u, z) to world (y, z)
export const inside = (s, y, z, pad = 0) => {                     // inches into the steel (negative = outside) and the way out, for the nearest plate
  let best = null; for (const b of s.boxes) { const dy = y - b.c[0], dz = z - b.c[1], p = dy * b.a[0] + dz * b.a[1], q = -dy * b.a[1] + dz * b.a[0], ep = b.h[0] + pad - Math.abs(p), eq = b.h[1] + pad - Math.abs(q), d = Math.min(ep, eq); if (!best || d > best.d) { const sp = Math.sign(p) || 1, sq = Math.sign(q) || 1; best = ep < eq ? { d, n: [b.a[0] * sp, b.a[1] * sp] } : { d, n: [-b.a[1] * sq, b.a[0] * sq] }; } } return best;
};
