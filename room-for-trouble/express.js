// Room for Trouble: the express, outside. Where its track runs, where every car is right now, and what happens when you end up on
// the roof of one. No drawing in here: the physics and the picture both ask this file, so you stand on the train that you see.
//
// On the roof you live in the train's own little world: your speed is measured against the roof, so you can walk and jump as if it
// stood still. Get off, and the train's speed goes with you.
import { add, sub, mul, dot, cross, len, norm } from './sim.js';

export const VIA = [[-150, 14, 60], [-76, 22, 102], [-24, 19, 112], [2, 19, 112], [28, 19, 112], [58, 18.4, 112], [108, 10, 106], [176, 22, 60], [172, 44, -46], [118, 40, -128], [44, 48, -170], [2, 51, -174], [-38, 46, -164], [-71, 39, -140], [-108, 35.6, -124], [-141, 30, -98], [-157, 20, -40]]; // the track goes around through these
export const CAR = { long: 13, gap: .7, half: 1.42, roof: 3.05, low: -.5 }, CARS = 5, SPEED = 19; // sizes in meters, from a point in the middle of the floor. The roof is what you stand on
const PACE = CAR.long + CAR.gap, UP = [0, 1, 0];

// a smooth line through all of them, cut into even pieces of about a meter
const TRACK = (() => {
  const n = VIA.length, fine = [], q = (a, b) => Math.sqrt(len(sub(a, b)));
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(k => VIA[(i + k + n) % n]), u = q(a, b), v = q(b, c), w = q(c, d), way = (x, y, k) => mul(sub(y, x), v / k);
    const m = add(sub(way(a, b, u), way(a, c, u + v)), way(b, c, v)), o = add(sub(way(b, c, v), way(b, d, v + w)), way(c, d, w)); // which way it's going at b, and at c
    for (let k = 0; k < 80; k++) { const t = k / 80, t2 = t * t, t3 = t2 * t; fine.push(add(add(mul(b, 2 * t3 - 3 * t2 + 1), mul(m, t3 - 2 * t2 + t)), add(mul(c, 3 * t2 - 2 * t3), mul(o, t3 - t2)))); }
  }
  const at = [0]; for (let i = 0; i < fine.length; i++) at.push(at[i] + len(sub(fine[(i + 1) % fine.length], fine[i])));
  const long = at.at(-1), many = Math.round(long), P = []; for (let i = 0, k = 0; i < many; i++) { const d = i / many * long; while (at[k + 1] < d) k++; const t = (d - at[k]) / (at[k + 1] - at[k]), a = fine[k], b = fine[(k + 1) % fine.length]; P.push(add(a, mul(sub(b, a), t))); }
  const F = P.map((_, i) => norm(sub(P[(i + 1) % many], P[(i + many - 1) % many])));
  return { long, many, P, F };
})();
export const LAP = TRACK.long, SPOTS = TRACK.P.filter((_, i) => i % 11 === 0); // once around, in meters. And a spot on the track every now and then

// Where car i is at time t. c: the middle of its floor. f: forward. x: up through the roof. z: to its right
export function pose(i, t) {
  const { long, many, P, F } = TRACK, u = ((t * SPEED - i * PACE) / long % 1 + 1) % 1 * many, a = Math.floor(u) % many, b = (a + 1) % many, k = u - Math.floor(u), f = norm(add(mul(F[a], 1 - k), mul(F[b], k))), z = norm(cross(f, UP));
  return { c: add(mul(P[a], 1 - k), mul(P[b], k)), f, z, x: cross(z, f) };
}
// the same, for a moment that gets asked about more than once: the middle car, or all of them
let midT = NaN, mid = null, allT = NaN, all = null;
export const middle = t => { if (t !== midT) { midT = t; mid = pose(CARS >> 1, t); } return mid; };
export const cars = t => { if (t !== allT) { allT = t; all = Array.from({ length: CARS }, (_, i) => pose(i, t)); } return all; };
const near = (q, p) => { const d = sub(p, q.c); return [dot(d, q.f), dot(d, q.x), dot(d, q.z)]; }, there = (q, l) => add(add(q.c, mul(q.f, l[0])), add(mul(q.x, l[1]), mul(q.z, l[2]))), heading = q => Math.atan2(-q.f[0], -q.f[2]);
export const speedOf = (i, t) => mul(pose(i, t).f, SPEED);
// how long until the front of the train gets to this spot along the track
const spots = new Map(); // (asked for the same few places all the time, so it remembers where along the track they are)
export function due(p, t) {
  const key = Math.round(p[0]) * 4096 + Math.round(p[2]); let at = spots.get(key);
  if (at === undefined) { let d = 1e9; TRACK.P.forEach((q, i) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (l < d) { d = l; at = i / TRACK.many * LAP; } }); spots.set(key, at); }
  return ((at - t * SPEED - CAR.long / 2) % LAP + LAP) % LAP / SPEED;
}

const turn = (v, a) => { const s = Math.sin(a), c = Math.cos(a); return [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s]; };
const EDGE = CAR.half + .22, END = CAR.long / 2 + CAR.gap / 2, FLOOR = { min: [0, 0, 0], max: [0, 0, 0], train: true };
// Step off, or get thrown off: from here on you fly by yourself, as fast as the train was going
export function leave(s, t = s.time) { const i = s.on.i, p = s.p; s.on = null; p.v = add(p.v, speedOf(i, t)); s.events.push({ k: 'hopoff' }); }

// Once every small step, before you move. Takes you along, and gives you something to stand on
export function carry(s, dt) {
  const p = s.p, t = s.time; let on = s.on;
  if (on && (s.trips !== on.trips || s.falls !== on.falls || s.burn > 0)) on = s.on = null; // a door or the sky took you somewhere else
  if (on) {
    const A = pose(on.i, t - dt), B = pose(on.i, t), l = near(A, [p.e[0], p.e[1] - p.h, p.e[2]]), a = heading(B) - heading(A), da = Math.atan2(Math.sin(a), Math.cos(a)), was = p.e; if (p.ground && Math.abs(l[1] - CAR.roof) < .2) l[1] = CAR.roof;
    const eye = s.steer === false ? 0 : da; p.e = add(there(B, l), [0, p.h, 0]); p.yaw += eye; p.v = turn(p.v, da); p.from += p.e[1] - was[1]; if (s.held) { const h = s.held; h.c = add(p.e, turn(sub(h.c, was), eye)); } // (you look around with the train, unless the view isn't allowed to turn by itself)
    if (l[0] > END && on.i > 0) on.i--; else if (l[0] < -END && on.i < CARS - 1) on.i++; // on to the next car
    const past = l[0] > END ? on.i === 0 : l[0] < -END ? on.i === CARS - 1 : false;
    if (past && Math.abs(l[0]) > END + .1 || Math.abs(l[2]) > EDGE || l[1] > CAR.roof + 16 || l[1] < CAR.roof - .7) { leave(s, t); return null; }
    return floor(p, pose(on.i, t));
  }
  // not on it. Is it here?
  const m = middle(t).c; if (Math.abs(p.e[0] - m[0]) + Math.abs(p.e[2] - m[2]) > 90 || s.burn > 0) return null;
  for (let i = 0; i < CARS; i++) {
    const q = cars(t)[i], l = near(q, [p.e[0], p.e[1] - p.h, p.e[2]]); if (Math.abs(l[0]) > END || Math.abs(l[2]) > EDGE || l[1] > CAR.roof + .6 || l[1] < CAR.low - 1.7) continue; const v = mul(q.f, SPEED);
    if (l[1] > CAR.roof - .55) { // feet on the roof, or as good as
      if (p.v[1] - v[1] > 1) return null; s.on = { i, trips: s.trips, falls: s.falls, t }; p.v = mul(sub(p.v, v), .5); p.v[1] = Math.min(0, p.v[1]); s.events.push({ k: 'hopon' }); return floor(p, q); // (you lean into it, so it only takes you half as long to catch up)
    }
    if (s.time - (s.hitAt ?? -9) < 1.5) return null; s.hitAt = s.time; p.v = add(mul(v, 1.1), add(mul(q.z, l[2] < 0 ? -5 : 5), [0, 11, 0])); p.ground = false; p.air = 1; p.light = p.own = false; s.events.push({ k: 'whack' }); return null; // in its way
  }
  return null;
}
function floor(p, q) { const l = near(q, [p.e[0], p.e[1] - p.h, p.e[2]]), top = p.e[1] - p.h - (l[1] - CAR.roof) / q.x[1]; FLOOR.min[0] = p.e[0] - .9; FLOOR.max[0] = p.e[0] + .9; FLOOR.min[2] = p.e[2] - .9; FLOOR.max[2] = p.e[2] + .9; FLOOR.max[1] = top; FLOOR.min[1] = top - .8; return FLOOR; }
