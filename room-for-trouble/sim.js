// Room for Trouble: the rooms, the portals and the physics. No drawing in here,
// so the same file runs in the game and in the automatic tests.
import { makeBody, moveBodies, around, wrap, hugs, reach, hit, wake } from './bodies.js';
import { makeActor, stepActors, scare } from './actors.js';
import { LEVELS, solidsOf } from './levels.js';

// ---------- small vector and quaternion helpers ----------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
export const flatLen = (x, z) => Math.sqrt(x * x + z * z); // (Math.hypot makes garbage on every call, and rounds differently from one browser to the next)
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const qMul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qConj = q => [-q[0], -q[1], -q[2], q[3]];
export const qRot = (q, v) => {
  const t = mul(cross(q, v), 2);
  return add(add(v, mul(t, q[3])), cross(q, t));
};
const qNorm = q => { const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
export function qSlerp(a, b, t) {
  let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  if (c < 0) { b = b.map(x => -x); c = -c; }
  if (c > 0.9995) return qNorm(a.map((x, i) => x + (b[i] - x) * t));
  const th = Math.acos(c), s = Math.sin(th), ka = Math.sin((1 - t) * th) / s, kb = Math.sin(t * th) / s;
  return a.map((x, i) => x * ka + b[i] * kb);
}
// quaternion whose x, y, z axes are r, u, n
function qBasis(r, u, n) {
  const m00 = r[0], m10 = r[1], m20 = r[2], m01 = u[0], m11 = u[1], m21 = u[2], m02 = n[0], m12 = n[1], m22 = n[2];
  const tr = m00 + m11 + m22; let s;
  if (tr > 0) { s = 2 * Math.sqrt(tr + 1); return [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]; }
  if (m00 > m11 && m00 > m22) { s = 2 * Math.sqrt(1 + m00 - m11 - m22); return [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  if (m11 > m22) { s = 2 * Math.sqrt(1 + m11 - m00 - m22); return [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]; }
  s = 2 * Math.sqrt(1 + m22 - m00 - m11); return [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s];
}
export const viewQuat = (yaw, pitch) => {
  const a = yaw / 2, b = pitch / 2, sy = Math.sin(a), cy = Math.cos(a), sp = Math.sin(b), cp = Math.cos(b);
  return [cy * sp, sy * cp, -sy * sp, cy * cp];
};

// ---------- sizes and feel. Change these first when tuning ----------
export const T = {
  portalW: 1.2, portalH: 2.0,
  eye: 1.6, head: 0.12, radius: 0.3,
  walk: 4.6, gravity: 16, jump: 5.8, step: 0.36,
  airAccel: 16, maxSpeed: 26, floorPop: 6.2,
  reach: 2.9, hold: 1.55, throwSpeed: 9.5,
  snapToFloor: 0.75,
  fence: 0.6, // a portal slides past anything that sticks out less than this
  // outside a jump floats. jump: how fast you leave the ground. top: gravity while you hang up there, rest: on the way up and down.
  // slow, over: what counts as hanging (your speed up or down). below: this far under where you took off it's over, and you just fall
  float: { jump: 6.2, top: 2.2, rest: 13, slow: 0.7, over: 2.4, below: 1 },
  kick: 7, kicks: 10 // the ray gun in the middle of a jump: how fast a shot sends you off, and how many you get before you have to land
};

// ---------- the room you are in ----------
export let LV = null, SOLIDS = [];
let FIXED = []; // glass, jelly, pads, seesaws and Flop: you bump into them, and a portal can't go on them
let WIDE = null; // the big world outside: everything sorted into squares, so each question only looks at what's close by
export function enter(n) {
  LV = typeof n === 'number' ? LEVELS[n] : n; SOLIDS = solidsOf(LV); LV.pads ||= []; LV.hot ||= []; LV.rugs ||= []; LV.crack0 ||= LV.crack || []; LV.crack = [...LV.crack0]; LV.bangs ||= []; LV.shy = [LV.hall, LV.lobby, LV.chute, ...(LV.steel || []).map(b => ({ ...b, plate: true }))].filter(Boolean); LV.low ??= LV.air ? Math.min(...LV.air.map(a => a.min[1])) - 4 : -14; for (const j of LV.jelly || []) j.jelly = true; for (const c of LV.crack) { c.crack = true; c.gone = false; c.tink = 0; const w = [0, 1, 2].map(i => c.max[i] - c.min[i]); c.ax = w.indexOf(Math.min(...w)); } for (const k of LV.bangs) { k.bang = true; k.on = false; k.tink = k.hit = 0; k.ax = k.n.findIndex(v => Math.abs(v) > 0.5); } for (const g of LV.glass || []) g.pane = true; for (const b of LV.bars || []) b.thin = true; // (bars stop you and the blocks. A shot fits between them)
  for (const P of LV.pads) P.zone = { min: P.min, max: [P.max[0], P.max[1] + 0.32, P.max[2]] }; // what counts as on it
  for (const P of LV.pads) P.deep = { soft: true, min: [P.min[0], P.min[1] - 0.6, P.min[2]], max: P.max }; // (a pad reaches down into the floor for loose boxes, so nothing can sink between the two)
  LV.rides = (LV.saws || []).map(makeSaw);
  FIXED = [...(LV.glass || []), ...(LV.bars || []), ...LV.crack, ...LV.bangs, ...(LV.jelly || []), ...LV.pads, ...LV.rugs, ...(LV.solid || []), ...(LV.tell || []), ...LV.rides.flatMap(q => q.segs), ...(LV.things || []).filter(t => t.kind === 'flop').map(({ at: [x, y, z] }) => ({ min: [x - .42, y, z - .42], max: [x + .42, y + 2.3, z + .42] }))];
  WIDE = LV.wide ? { walls: sort(SOLIDS), fixed: sort(FIXED) } : null; WITH.from = null;
}
const drop = k => { FIXED = FIXED.filter(b => b !== k); if (WIDE) WIDE.fixed.drop(k); WITH.from = null; }, put = l => { FIXED = [...FIXED, ...l]; WITH.from = null; }; // a broken pane, and what's left of a board
const SQ = 8, NONE = [], spotKey = (i, k) => (i + 512) * 1024 + k + 512;
function sort(list) {
  const map = new Map(), hoods = new Map(); let stamp = 0;
  for (const b of list) for (let i = Math.floor(b.min[0] / SQ); i <= Math.floor((b.max[0] - 1e-6) / SQ); i++) for (let k = Math.floor(b.min[2] / SQ); k <= Math.floor((b.max[2] - 1e-6) / SQ); k++) { const c = spotKey(i, k); if (!map.has(c)) map.set(c, []); map.get(c).push(b); }
  return {
    // everything within 8 m or so, sideways
    at(p) { const i = Math.floor(p[0] / SQ), k = Math.floor(p[2] / SQ), c = spotKey(i, k); let h = hoods.get(c); if (!h) { const all = new Set(); for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) for (const b of map.get(spotKey(i + a, k + e)) || NONE) all.add(b); hoods.set(c, h = [...all]); } return h; },
    drop(k) { for (const [c, l] of map) if (l.includes(k)) map.set(c, l.filter(b => b !== k)); hoods.clear(); },
    // the first thing a line hits, walking the squares in order
    ray(o, d, max) {
      let i = Math.floor(o[0] / SQ), k = Math.floor(o[2] / SQ), t = 0; const si = Math.sign(d[0]), sk = Math.sign(d[2]), dx = si ? Math.abs(SQ / d[0]) : Infinity, dz = sk ? Math.abs(SQ / d[2]) : Infinity; stamp++; miss();
      let tx = si ? ((i + (si > 0 ? 1 : 0)) * SQ - o[0]) / d[0] : Infinity, tz = sk ? ((k + (sk > 0 ? 1 : 0)) * SQ - o[2]) / d[2] : Infinity;
      while (t <= max) {
        for (const b of map.get(spotKey(i, k)) || NONE) if (b.seen !== stamp || b.by !== map) { b.seen = stamp; b.by = map; meet(o, d, b, max); }
        const next = Math.min(tx, tz); if ((HIT.box && HIT.t <= next) || next === Infinity) break; t = next; if (tx < tz) { i += si; tx += dx; } else { k += sk; tz += dz; }
      }
      return found();
    }
  };
}
// the walls near a point: all of them in a room, just the neighborhood outside
export const near = p => WIDE ? WIDE.walls.at(p) : SOLIDS;
// the nearest thing on a line so far. Only the winner gets written down as something new
const HIT = { t: 0.5, box: null, ax: 0, sg: 0 }, miss = () => { HIT.box = null; HIT.t = Infinity; };
function meet(o, d, b, max) { if (b.gone) return; const t = cut(o, d, b); if (t >= 0 && t <= max && t < HIT.t) { HIT.t = t; HIT.box = b; HIT.ax = AX; HIT.sg = SG; } }
const found = () => { if (!HIT.box) return null; const n = [0, 0, 0]; n[HIT.ax] = HIT.sg; return { t: HIT.t, n, box: HIT.box }; };
const first = (list, o, d, max) => { miss(); for (const b of list) if (!b.thin) meet(o, d, b, max); return found(); };
export const castWalls = (o, d, max) => WIDE ? WIDE.walls.ray(o, d, max) : first(SOLIDS, o, d, max);
const castExtras = (s, o, d, max) => WIDE ? WIDE.fixed.ray(o, d, max) : first(extras(s, 1), o, d, max);

export const inside = (p, b, e = 0) => p[0] > b.min[0] - e && p[0] < b.max[0] + e && p[1] > b.min[1] - e && p[1] < b.max[1] + e && p[2] > b.min[2] - e && p[2] < b.max[2] + e;
const overlaps = (a, b, e = 1e-5) => a.min[0] < b.max[0] - e && a.max[0] > b.min[0] + e && a.min[1] < b.max[1] - e && a.max[1] > b.min[1] + e && a.min[2] < b.max[2] - e && a.max[2] > b.min[2] + e;
export function inSolid(p, list) { const boxes = list || near(p); for (let i = 0; i < boxes.length; i++) if (inside(p, boxes[i])) return true; return false; }

// how far along a line this box starts, and which side of it you'd hit (AX and SG). -1: you'd miss
let AX = 0, SG = 0;
function cut(o, d, b) {
  let t0 = 0, t1 = Infinity, ax = -1, sg = 0;
  for (let i = 0; i < 3; i++) {
    const p = o[i], v = d[i], lo = b.min[i], hi = b.max[i]; if (Math.abs(v) < 1e-9) { if (p <= lo || p >= hi) return -1; continue; }
    let a = (lo - p) / v, c = (hi - p) / v, k = -1; if (a > c) { const x = a; a = c; c = x; k = 1; }
    if (a > t0) { t0 = a; ax = i; sg = k; } if (c < t1) t1 = c; if (t0 > t1) return -1;
  }
  if (ax < 0) return -1; AX = ax; SG = sg; return t0;
}
export function rayBox(o, d, b) { const t = cut(o, d, b); if (t < 0) return null; const n = [0, 0, 0]; n[AX] = SG; return { t, n }; }

// a minus b, as up to six boxes
export function carve(a, b) {
  if (!overlaps(a, b)) return [a];
  const out = [], min = [...a.min], max = [...a.max];
  for (let i = 0; i < 3; i++) {
    if (b.min[i] > min[i] + 1e-6) { const m = [...max]; m[i] = b.min[i]; out.push({ min: [...min], max: m, prop: a.prop, slip: a.slip }); min[i] = b.min[i]; }
    if (b.max[i] < max[i] - 1e-6) { const m = [...min]; m[i] = b.max[i]; out.push({ min: m, max: [...max], prop: a.prop, slip: a.slip }); max[i] = b.max[i]; }
  }
  return out;
}

// ---------- seesaws: a plank made of five short pieces that go up and down ----------
// f says how far along a piece is: -.8 is one end, .8 the other. k says which end is down
function makeSaw({ at, ax = 0, L = 3, W = 0.8, H = 0.8, down = 1, to = null, cap = 24 }) { // to: where a loose thing comes down if it's thrown high enough. cap: the hardest it can throw
  const q = { at, ax, L, W, H, to, cap, k: down, goal: down, fast: 0, segs: [] }, o = 2 - ax;
  for (const f of [-0.8, -0.4, 0, 0.4, 0.8]) { const min = [0, at[1], 0], max = [0, 0, 0]; min[ax] = at[ax] + (f - 0.2) * L; max[ax] = at[ax] + (f + 0.2) * L; min[o] = at[o] - W; max[o] = at[o] + W; q.segs.push({ min, max, soft: true, saw: q, f }); }
  tip(q); return q;
}
const tip = q => { for (const g of q.segs) g.max[1] = q.at[1] + 0.14 + q.H * (1 - q.k * g.f / 0.8) / 2; };
function stepSaws(s, dt) {
  const p = s.p;
  for (const q of LV.rides) {
    const over = (c, foot) => q.segs.find(g => c[0] > g.min[0] - 0.05 && c[0] < g.max[0] + 0.05 && c[2] > g.min[2] - 0.05 && c[2] < g.max[2] + 0.05 && foot > g.max[1] - 0.35 && foot < g.max[1] + 0.2), on = [];
    const mine = (p.ground || p.air < 0.1) && over(p.e, p.e[1] - p.h); if (mine) on.push({ g: mine, m: 2, me: true });
    // Index the large outdoor body list without allocating iterator results.
    for (let i=0; i<s.bodies.length; i++) {
      const b=s.bodies[i];
      if (b.held || b.off || !(b.touch || b.sleep) || !beside(b.c,q)) continue;
      const g=over(b.c,b.c[1]-reach(b,[0,1,0]));
      if (g) on.push({g,m:b.m,b});
    }
    const load = on.reduce((n, o) => n + o.m * o.g.f, 0); if (Math.abs(load) > 0.12) q.goal = Math.sign(load);
    // something came down hard on the high end: everything on the other end goes flying
    let bang = null; if (p.slam && p.slam.g.saw === q) { bang = { g: p.slam.g, v: p.slam.v, m: 2 }; p.slam = null; }
    for (const o of on) if (o.b && o.b.drop < -4) { if (!bang || -o.b.drop > bang.v) bang = { g: o.g, v: -o.b.drop, m: o.m, who: o.b.name }; }
    if (bang && bang.g.f && q.k * Math.sign(bang.g.f) < 0.5) {
      const side = Math.sign(bang.g.f), up = clamp(bang.v * (bang.m > 3 ? 1.25 : 1), 7, q.cap); q.goal = side; q.fast = 0.25; s.events.push({ k: 'slam', v: bang.v, at: q.at, who: bang.who });
      for (const o of on) if (o.g.f * side < 0) {
        const v = up * Math.abs(o.g.f) / 0.8;
        if (o.me) { p.v = [p.v[0] * 0.25, v, p.v[2] * 0.25]; p.ground = false; p.air = 1; thrown(p); p.e[1] += 0.04; tumble(s, 0.9, [1, 0, 0]); s.events.push({ k: 'launched', v }); }
        else { o.b.v = [(Math.random() - 0.5) * 0.3, v, (Math.random() - 0.5) * 0.3]; o.b.v[q.ax] += Math.sign(o.g.f) * v * 0.04; const drop = q.to && v * v - 2 * T.gravity * (q.to[1] - o.b.c[1]); if (drop > 0) { const t = (v + Math.sqrt(drop)) / T.gravity; o.b.v[0] = (q.to[0] - o.b.c[0]) / t; o.b.v[2] = (q.to[2] - o.b.c[2]) / t; } o.b.w = [Math.random() * 8 - 4, Math.random() * 6 - 3, Math.random() * 8 - 4]; o.b.c = add(o.b.c, [0, 0.04, 0]); o.b.shoved = 0.6; o.b.onpad = 0; wake(o.b); s.events.push({ k: 'launched', v, who: o.b.name, b: o.b }); o.gone = true; }
      }
    }
    q.fast = Math.max(0, q.fast - dt); const rate = (q.fast ? 18 : 2.6) * dt, k = q.k + clamp(q.goal - q.k, -rate, rate); if (k === q.k) continue;
    if (!q.fast && !(q.creak > s.time)) { q.creak = s.time + 0.9; s.events.push({ k: 'creak' }); }
    const was = q.segs.map(g => g.max[1]); q.k = k; tip(q); for (const o of on) { const d = o.g.max[1] - was[q.segs.indexOf(o.g)]; if (o.me && p.ground) p.e[1] += d; else if (o.b && !o.gone) { if (d > 0) o.b.c = add(o.b.c, [0, d, 0]); wake(o.b); } }
  }
}

// ---------- cracked glass: hit it hard enough and it's gone ----------
// Only speed straight into the pane counts, sliding along it doesn't. need: how much a pane wants, in m/s.
// An ordinary window breaks from a running throw (14). Thick glass (see THICK in levels.js) wants more than any throw has,
// and it says how close you got on a row of five lamps.
export const SMASH = 11, LAMPS = 5;
export const lampsFor = (hard, k) => Math.min(LAMPS, Math.floor(hard / (k.need || SMASH) * LAMPS));
function crash(s, c, half, v, dt, who, b) {
  const sp = len(v); if (!LV.crack.length || sp < 4) return false; const m = { min: [0, 1, 2].map(i => c[i] - half[i] - 0.03 + Math.min(0, v[i] * dt)), max: [0, 1, 2].map(i => c[i] + half[i] + 0.03 + Math.max(0, v[i] * dt)) };
  for (const k of LV.crack) {
    if (k.gone || !overlaps(m, k)) continue; const hard = Math.abs(v[k.ax]); if (hard < 3) continue;
    if (hard < (k.need || SMASH)) { if (!(k.tink > s.time)) { k.tink = s.time + 0.6; s.events.push({ k: 'tink', v: hard, lamps: lampsFor(hard, k), box: k, who, b, at: [...c] }); } continue; }
    k.gone = true; drop(k); s.bodies.forEach(wake); s.events.push({ k: 'smash', v: sp, hard, who, b, box: k, kind: k.kind, at: [...c], dir: mul(v, 1 / sp) }); if (k.kind === 'paper') leaveHole(s, k, c, who); return true;
  }
  return false;
}
// paper keeps a hole in your shape, and the rest of it stays up. (A sheet across a shaft and a stack of boxes just go to pieces)
function leaveHole(s, k, c, who) {
  const i = 2 - k.ax, w = who === 'you' ? 0.52 : 0.44, h = who === 'you' ? 1 : 0.44, hole = { min: [...k.min], max: [...k.max] }; hole.min[k.ax] -= 1; hole.max[k.ax] += 1; const y = Math.max(k.min[1] + h, c[1]); hole.min[i] = c[i] - w; hole.max[i] = c[i] + w; hole.min[1] = y - h < k.min[1] + 0.4 ? k.min[1] - 1 : y - h; hole.max[1] = y + h; // (no sill to trip over)
  const from = k.from || k, rest = carve(k, hole).map(b => ({ ...b, crack: true, gone: false, tink: 0, ax: k.ax, need: k.need, kind: k.kind, from })); LV.crack.push(...rest); put(rest); (s.holes ||= []).push({ from, at: [c[0], y, c[2]], who });
}

// ---------- broken machines ----------
// A departure board, a vending machine, a fuse box. They work again once something slams into them, you or a block. need: how hard, in m/s.
// soft: it swings out of the way. gives: what was stuck inside comes out. hits: how many it takes. Every one but the last throws you back
function ram(s, c, half, v, dt, who, b) {
  if (!LV.bangs.length || len(v) < 2) return false; const m = { min: [0, 1, 2].map(i => c[i] - half[i] - 0.03 + Math.min(0, v[i] * dt)), max: [0, 1, 2].map(i => c[i] + half[i] + 0.03 + Math.max(0, v[i] * dt)) };
  for (const k of LV.bangs) {
    if ((k.on && k.soft) || !overlaps(m, k)) continue; const over = k.soft && v[1] < 0 && c[1] - half[1] > k.max[1] - 0.3, hard = over ? -v[1] : k.soft ? Math.abs(v[k.ax]) : -v[k.ax] * k.n[k.ax]; if (hard < 2) continue; // (over: you came down on top of it)
    if (k.on || hard < (k.need || 3.2)) { if (!(k.tink > s.time)) { k.tink = s.time + 0.5; s.events.push({ k: 'clunk', v: hard, box: k, who, b, at: [...c] }); } continue; }
    // more than one hit: the first ones throw you back. The last one from behind swings open under your hands, and out you go
    if (k.hits > 1 && k.tink > s.time) continue; if (++k.hit < (k.hits || 1)) { k.tink = s.time + 0.45; const way = Math.sign(over ? k.n[k.ax] : -v[k.ax]); v[k.ax] = way * clamp(hard * 1.15, 3, 5.6); v[1] = Math.max(v[1], 3); s.events.push({ k: 'half', v: hard, box: k, who, b, at: [...c] }); return false; }
    k.on = true; if (k.soft) { drop(k); if (v[k.ax] * k.n[k.ax] > 0 && !over) { v[k.ax] = k.n[k.ax] * 7; v[1] = 3.4; if (who === 'you') s.p.ground = false; } } s.padOn = allOn(s); s.bodies.forEach(wake); s.events.push({ k: 'bang', v: hard, box: k, who, b, at: [...c], all: s.padOn });
    if (k.gives) for (const o of s.bodies) if (o.it?.inside === LV.bangs.indexOf(k) && o.hid) { o.hid = o.off = false; o.c = [...k.out]; o.home = [...k.out]; o.good = [...k.out]; o.v = add(mul(k.n, 2.6), [0, 2.4, 0]); o.w = [3, 1, 2]; wake(o); s.events.push({ k: 'out', who: o.name, b: o }); }
    return !!k.soft;
  }
  return false;
}
const allOn = s => s.pads.every(q => q.on) && LV.bangs.every(k => k.on);

// ---------- can you see this spot right now, straight on or through a portal? (glass hides nothing) ----------
const clearLine = (s, a, b) => { const d = sub(b, a), l = len(d); if (l < 0.05) return true; const u = mul(d, 1 / l); return !castWalls(a, u, l - 0.02) && !(LV.door && s.door < 0.98 && (rayBox(a, u, doorShut(s))?.t ?? 99) < l); };
export function watched(s, c, slack = 0.25) {
  const [vx, vy] = s.view, q = qConj(eyeQuat(s)), shows = p => { const d = qRot(q, sub(p, s.p.e)); return d[2] < -0.15 && Math.abs(d[0]) < -d[2] * vx + slack && Math.abs(d[1]) < -d[2] * vy + slack; };
  if (shows(c) && clearLine(s, s.p.e, c)) return true;
  if (openPair(s)) for (let i = 0; i < 2; i++) {
    const a = s.portals[i], b = s.portals[1 - i], m = mapPoint(b, a, c); if (!shows(m)) continue; // m: where it seems to be when you look into a
    const d0 = dot(sub(s.p.e, a.c), a.n), d1 = dot(sub(m, a.c), a.n); if (d0 <= 0 || d1 >= 0) continue; const x = add(s.p.e, mul(sub(m, s.p.e), d0 / (d0 - d1))); if (!inRect(a, x, slack)) continue;
    if (clearLine(s, s.p.e, add(x, mul(a.n, 0.03))) && clearLine(s, add(mapPoint(a, b, x), mul(b.n, 0.03)), c)) return true;
  }
  return false;
}

// ---------- portals ----------
function makePortal(c, n, u) {
  const r = cross(u, n);
  return { c, n, u, r, q: qBasis(r, u, n), t: 0 };
}
export const openPair = s => !!(s.portals[0] && s.portals[1]);
// move a direction or a point from portal a to portal b (half turn, so you walk out facing away)
export const mapDir = (a, b, v) => add(add(mul(b.r, -dot(v, a.r)), mul(b.u, dot(v, a.u))), mul(b.n, -dot(v, a.n)));
export const mapPoint = (a, b, p) => add(b.c, mapDir(a, b, sub(p, a.c)));
export const mapQuat = (a, b) => qMul(qMul(b.q, [0, 1, 0, 0]), qConj(a.q));
export function inRect(p, q, e = 0) {
  const x = q[0] - p.c[0], y = q[1] - p.c[1], z = q[2] - p.c[2], r = p.r, u = p.u;
  return Math.abs(x * r[0] + y * r[1] + z * r[2]) <= T.portalW / 2 + e && Math.abs(x * u[0] + y * u[1] + z * u[2]) <= T.portalH / 2 + e;
}
const ahead = (p, q) => (q[0] - p.c[0]) * p.n[0] + (q[1] - p.c[1]) * p.n[1] + (q[2] - p.c[2]) * p.n[2]; // how far in front of a portal
// keep whatever comes out clear of the portal's edges (and off the floor below a wall one)
function tidyExit(k, p, foot) {
  foot = Math.min(foot, T.portalH * 0.55);
  const d = sub(p, k.c), w = T.portalW / 2 - 0.02, h = T.portalH / 2 - 0.02, low = Math.abs(k.n[1]) < 0.5 ? foot - T.portalH / 2 : -h;
  return add(add(k.c, mul(k.n, Math.max(0.001, dot(d, k.n)))), add(mul(k.r, clamp(dot(d, k.r), -w, w)), mul(k.u, clamp(dot(d, k.u), low, h))));
}
export function crossing(s, a, b, e = 0.06) {
  if (!openPair(s)) return -1;
  for (let i = 0; i < 2; i++) {
    const p = s.portals[i], d0 = ahead(p, a), d1 = ahead(p, b);
    if (d0 >= 0 && d1 < 0) {
      const k = d0 / (d0 - d1), at = add(a, mul(sub(b, a), k));
      if (inRect(p, at, e)) return i;
    }
  }
  return -1;
}
const slab = { a: { shut: true, min: [0, 0, 0], max: null }, b: { shut: true, min: [0, 0, 0], max: null } }, part = (k, D, open) => { k.min[0] = D.min[0]; k.min[1] = D.min[1] + open * (D.max[1] - D.min[1]); k.min[2] = D.min[2]; k.max = D.max; return k; };
export const door2Shut = s => part(slab.b, LV.door2, s.door2); // a contrary one: shut while the pads are down
export const doorShut = s => part(slab.a, LV.door, s.door);
// things you bump into that a portal can't go on
const WITH = { from: null, a: false, b: false, list: null };
export function extras(s, open = 0.98, p = s.p.e) {
  const l = WIDE ? WIDE.fixed.at(p) : FIXED, a = !!LV.door && s.door < open, b = !!LV.door2 && s.door2 < open; if (!a && !b) return l;
  if (a) doorShut(s); if (b) door2Shut(s); if (WITH.from !== l || WITH.a !== a || WITH.b !== b) { WITH.from = l; WITH.a = a; WITH.b = b; WITH.list = [...l, ...(a ? [slab.a] : NONE), ...(b ? [slab.b] : NONE)]; } return WITH.list;
}

const extent = (r, u, e) => [0, 1, 2].map(i => Math.abs(r[i]) * (T.portalW / 2 + e) + Math.abs(u[i]) * (T.portalH / 2 + e));
// everything that matters around one spot on a flat surface: what sticks out of it, and what it's made of
function nearby(s, p, n) {
  const ax = Math.abs(n[0]) > 0.5 ? 0 : Math.abs(n[1]) > 0.5 ? 1 : 2, i = (ax + 1) % 3, j = (ax + 2) % 3, R = 3, up = n[ax] > 0, a = up ? p[ax] + 1e-4 : p[ax] - 0.05, z = up ? p[ax] + 0.05 : p[ax] - 1e-4, k = p[ax] - n[ax] * 0.03;
  const close = b => b.min[i] < p[i] + R && b.max[i] > p[i] - R && b.min[j] < p[j] + R && b.max[j] > p[j] - R;
  const walls = near(p), front = [...walls, ...extras(s, 0.95, p), ...LV.shy].filter(b => b && b.min[ax] < z && b.max[ax] > a && close(b)); // anything in the first 5 cm off the surface
  return { ax, i, j, front, tall: front.filter(b => (up ? b.max[ax] - p[ax] : p[ax] - b.min[ax]) > T.fence), back: walls.filter(b => b.min[ax] < k && b.max[ax] > k && close(b)) };
}
// can it slide from p to c without going through something? Past a rail is fine. Through a wall, a pane or a door is not
function sameSide(q, p, c) {
  const { i, j } = q, di = c[i] - p[i], dj = c[j] - p[j];
  for (const b of q.tall) {
    let t0 = 0, t1 = 1;
    if (Math.abs(di) < 1e-9) { if (p[i] <= b.min[i] || p[i] >= b.max[i]) continue; } else { const u = (b.min[i] - p[i]) / di, v = (b.max[i] - p[i]) / di; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    if (Math.abs(dj) < 1e-9) { if (p[j] <= b.min[j] || p[j] >= b.max[j]) continue; } else { const u = (b.min[j] - p[j]) / dj, v = (b.max[j] - p[j]) / dj; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    if (t0 < t1) return false;
  }
  return true;
}
const backed = (q, a0, a1, b0, b1) => { const { i, j } = q; for (const b of q.back) if (b.min[i] < a0 && b.max[i] > a1 && b.min[j] < b0 && b.max[j] > b1) return true; return false; }; // is there one box behind all of this?
function fits(q, c, r, u, n, other) {
  const { i, j } = q, hi = Math.abs(r[i]) * (T.portalW / 2 - 0.005) + Math.abs(u[i]) * (T.portalH / 2 - 0.005), hj = Math.abs(r[j]) * (T.portalW / 2 - 0.005) + Math.abs(u[j]) * (T.portalH / 2 - 0.005);
  const a0 = c[i] - hi, a1 = c[i] + hi, b0 = c[j] - hj, b1 = c[j] + hj;
  for (const b of q.front) if (b.min[i] < a1 && b.max[i] > a0 && b.min[j] < b1 && b.max[j] > b0) return false; // something is in the way
  if (!backed(q, a0, a1, b0, b1)) // no single box behind it: check that several cover it
    for (let x = 0; x <= 8; x++) for (let y = 0; y <= 8; y++) { const X = a0 + (a1 - a0) * x / 8, Y = b0 + (b1 - b0) * y / 8; if (!backed(q, X, X, Y, Y)) return false; }
  if (other && dot(other.n, n) > 0.9 && Math.abs(dot(sub(other.c, c), n)) < 0.01) {
    const a = extent(r, u, 0.06), b = extent(other.r, other.u, 0.06), d = sub(other.c, c);
    if ([0, 1, 2].every(i => Math.abs(d[i]) < a[i] + b[i] || Math.abs(n[i]) > 0.5)) return false;
  }
  return true;
}

// Follow a line of sight through the room. With maxHops it carries on through open portals.
export function look(s, o, d, max = LV.range || 60, maxHops = 0) {
  let left = max, dir = d, hops = 0, from = o, first = null;
  for (;;) {
    const w = castWalls(from, dir, left), x = castExtras(s, from, dir, w ? w.t : left), best = x && (!w || x.t < w.t) ? x : w, blocked = best === x && !!x;
    if (!best) return null;
    const p = add(from, mul(dir, best.t));
    if (!first) first = p;
    const hit = openPair(s) && hops < maxHops ? s.portals.findIndex(k => dot(k.n, best.n) > 0.9 && Math.abs(dot(sub(p, k.c), k.n)) < 0.01 && inRect(k, p)) : -1;
    if (hit < 0) return { p, n: best.n, dir, blocked, box: best.box, hops, first, dist: max - left + best.t };
    const a = s.portals[hit], b = s.portals[1 - hit];
    from = add(mapPoint(a, b, p), mul(b.n, 0.001)); dir = mapDir(a, b, dir); left -= best.t; hops++;
  }
}

// Where would a portal land if you aimed here? Slides to the nearest spot that fits, on your side of whatever stands there.
const TRY = [0.5, 0.5, 0.5];
export function aim(s, which, o, d) {
  const h = look(s, o, d);
  if (!h || h.blocked) return { hit: h, spot: null };
  const n = h.n;
  let u = [0, 1, 0];
  if (Math.abs(n[1]) > 0.5) {
    const f = Math.abs(h.dir[0]) > Math.abs(h.dir[2]) ? [Math.sign(h.dir[0]), 0, 0] : [0, 0, Math.sign(h.dir[2]) || -1];
    u = f;
    // flying: line it up with where you're headed, so speed over the ground turns into height on the way out
    const p = s.p, k = s.portals[1 - which], hs = flatLen(p.v[0], p.v[2]);
    if (!p.ground && hs > 5) u = Math.abs(p.v[0]) > Math.abs(p.v[2]) ? [Math.sign(p.v[0]), 0, 0] : [0, 0, Math.sign(p.v[2])];
    else if (LV.fly && k && Math.abs(k.n[1]) > 0.5) u = [...k.u]; // floor to ceiling: you keep facing the same way
  }
  const other = s.portals[1 - which], q = nearby(s, h.p, n);
  for (const up of Math.abs(n[1]) > 0.5 ? [u, [u[2], 0, u[0]]] : [u]) {
    const r = cross(up, n);
    let best = null, bd = Infinity;
    const st = 0.1;
    for (let ring = 0; ring <= 15 && ring * st < bd + st; ring++) for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
      const e = flatLen(i, j) * st; if (e >= bd || e > 1.5) continue;
      const a = i * st, b = j * st; for (let k = 0; k < 3; k++) TRY[k] = h.p[k] + (r[k] * a + up[k] * b);
      if (fits(q, TRY, r, up, n, other) && sameSide(q, h.p, TRY)) { best = [TRY[0], TRY[1], TRY[2]]; bd = e; }
    }
    if (!best) continue;
    // tighten up against the edge it slid away from
    if (bd > 0) for (const step of [0.05, 0.025, 0.0125]) for (const ax of [r, up]) {
      const k = dot(sub(h.p, best), ax); if (Math.abs(k) < step) continue;
      const c = add(best, mul(ax, Math.sign(k) * step)); if (fits(q, c, r, up, n, other) && sameSide(q, h.p, c)) best = c;
    }
    // a low one on a wall drops to the floor, so you can walk in
    if (Math.abs(n[1]) < 0.5) {
      const foot = best[1] - T.portalH / 2, g = groundUnder(add(best, mul(n, 0.3)), foot + 0.02), dy = foot - g;
      if (dy > 0.001 && dy <= T.snapToFloor) { const c = [best[0], best[1] - dy, best[2]]; if (fits(q, c, r, up, n, other) && sameSide(q, h.p, c)) best = c; }
    }
    return { hit: h, spot: { c: best, n, u: up, r } };
  }
  return { hit: h, spot: null };
}
// Could a portal cover this spot on this surface? The drawing asks: tile where one fits, steel where none does.
// Hands back the middle of one that does, so the spot next door can try the same one first
export function takes(s, p, n, tryFirst = null) {
  const flat = Math.abs(n[1]) > 0.5, W = T.portalW / 2, H = T.portalH / 2; for (const b of LV.shy) if (inside([p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02], b)) return null; // (every door over this spot would be in there)
  const q = nearby(s, p, n);
  for (const u of flat ? [[0, 0, -1], [1, 0, 0]] : [[0, 1, 0]]) {
    const r = cross(u, n);
    if (tryFirst) { const d = sub(p, tryFirst.c); if (Math.abs(dot(d, n)) < 1e-3 && dot(tryFirst.u, u) > 0.9 && dot(tryFirst.n, n) > 0.9 && Math.abs(dot(d, r)) <= W && Math.abs(dot(d, u)) <= H) return tryFirst; }
    const ok = (a, b) => { const c = [0, 1, 2].map(k => p[k] + r[k] * a + u[k] * b); return fits(q, c, r, u, n, null) && sameSide(q, p, c) ? { c, u, n: [...n] } : null; };
    // from the middle outward, both ways
    const A = [], B = []; for (let i = 0; i < 9; i++) A.push((i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.149); for (let j = 0; j < 15; j++) B.push((j & 1 ? 1 : -1) * Math.ceil(j / 2) * 0.142);
    for (const a of A) for (const b of B) { const k = ok(a, b); if (k) return k; }
    // and pushed right up against whatever is around, for a slot exactly as wide as a door
    const touch = (v, h) => { const k = v.findIndex(x => Math.abs(x) > 0.5), out = []; for (const b of [...q.front, ...q.back]) for (const e of [b.min[k], b.max[k]]) for (const w of [-h, h]) { const o = (e + w - p[k]) * Math.sign(v[k]); if (Math.abs(o) <= h && !out.some(x => Math.abs(x - o) < 0.004)) out.push(o); } return out; };
    const TA = touch(r, W), TB = touch(u, H); for (const a of TA) for (const b of [...B, ...TB]) { const k = ok(a, b); if (k) return k; } for (const a of A) for (const b of TB) { const k = ok(a, b); if (k) return k; }
  }
  return null;
}
function groundUnder(p, below) {
  let top = -99;
  for (const b of near(p)) if (p[0] > b.min[0] && p[0] < b.max[0] && p[2] > b.min[2] && p[2] < b.max[2] && b.max[1] <= below && b.max[1] > top) top = b.max[1];
  return top;
}

// close enough for the portal to reel you in? x and y: how far off the middle you'd hit it. The marker asks the same question, so it never warns you about a spot you won't come down on
const pulls = (k, x, y) => { const big = LV.fly || LV.wide; return Math.abs(x) <= 0.25 + (big ? 1.4 : 1.05) && Math.abs(y) <= (Math.abs(k.n[1]) > 0.5 ? 0.35 : 0.45) + (big ? 2.1 : 1.4); };

// How hard you're being pulled down right now, at this height and speed
export function pull(p, y = p.e[1], v = p.v[1]) {
  const F = T.float; if (!p.light || (v < 0 && y < p.from - F.below)) return T.gravity;
  const k = clamp((Math.abs(v) - F.slow) / F.over, 0, 1); return F.top + (F.rest - F.top) * k * k * (3 - 2 * k);
}
// The ray gun, outside, after you jumped or walked off something: a shot opens nothing, it sends you the other way.
// Not when a door or some gum threw you. Up there you need your shots for the next door
export const kicking = s => !!(LV.wide && s.ray && s.p.own && !s.p.ground && !s.held && !s.out?.run);
export function kick(s, d) {
  const p = s.p; if (!(s.kicks > 0)) { s.events.push({ k: 'click' }); return false; }
  const f = clamp((d[1] + 0.92) / 0.25, 0, 1); d = norm([d[0] * f, d[1], d[2] * f]); // (more or less straight down counts as straight down, or it would push you under the island you're trying to get back on)
  const away = -dot(p.v, d), v = Math.max(0, away) * 0.35 + T.kick; // (however fast you were falling, it stops that)
  s.kicks--; p.v = add(p.v, mul(d, away - v)); p.light = true; p.from = p.e[1]; s.events.push({ k: 'kick', d: [...d], left: s.kicks }); return true;
}
// something threw you: no floating, and no kicking either
export const thrown = p => { p.light = p.own = false; };

// Where you'll come down if you don't touch anything. LV.fly rooms draw this in the air.
export function predict(s, max = 3) {
  const q = 0.05, low = s.p.light ? s.p.h - 0.3 : 0; let e = add(s.p.e, [0, -low, 0]), v = [...s.p.v]; const path = [e]; // (floating, you come down feet first. Thrown, you're a ball)
  for (let t = 0; t < max; t += q) {
    const G0 = pull(s.p, e[1] + low, v[1]), G = pull(s.p, e[1] + low + (v[1] - G0 * q / 4) * q / 2, v[1] - G0 * q / 2), m = [v[0] * q, v[1] * q - G * q * q / 2, v[2] * q], l = len(m); if (l < 1e-6) { v[1] -= G * q; continue; } const d = mul(m, 1 / l), w = castWalls(e, d, l), x = castExtras(s, e, d, w ? w.t : l), best = x && (!w || x.t < w.t) ? x : w;
    if (best) { const p = add(e, mul(d, best.t)); path.push(p); return { p, n: best.n, t: t + q * best.t / l, path, v, portal: openPair(s) ? s.portals.findIndex(k => dot(k.n, best.n) > 0.9 && Math.abs(ahead(k, p)) < 0.02 && pulls(k, dot(sub(p, k.c), k.r), dot(sub(p, k.c), k.u))) : -1, hot: best.n[1] > 0.5 && LV.hot.some(b => inside(p, b, 0.05)) }; }
    e = add(e, m); path.push(e); v[1] -= G * q;
  }
  return { p: e, n: null, t: max, path, v, portal: -1, hot: false };
}

// Fire the launcher: the portal opens when the shot lands.
export function launch(s, which, o, d, far) { // far: how long the trip looks, if the shot starts somewhere other than your eye
  const a = aim(s, which, o, d); if (!a.hit) { if (!LV.wide) return false; a.hit = { p: add(o, mul(d, 140)), dist: 140 }; a.sky = true; } // outside you can shoot at nothing at all
  s.fly = s.fly.filter(f => f.which !== which); const f = { which, o: [...o], d, t: 0, T: Math.min(LV.wide ? 0.5 : 0.3, 0.05 + (far ?? a.hit.dist) / (LV.wide ? 160 : 55)), to: a.hit.p, ok: !!a.spot, sky: a.sky }; s.fly.push(f); if (LV.shot) LV.shot(s, f, o, d, a.hit.dist);
  s.events.push({ k: 'launch', which, ok: !!a.spot }); return !!a.spot;
}
// why a shot opened nothing, so the game can tell you: glass, jelly, a door, something soft, the way out, or no flat spot big enough
const whyNot = ({ hit }) => { if (!hit) return 'sky'; const b = hit.box; return !hit.blocked ? (LV.shy.some(k => !k.plate && inside(hit.p, k, 0.05)) ? 'hall' : 'flat') : b.bang ? 'bang' : b.kind ? 'paper' : b.crack || b.pane ? 'glass' : b.jelly ? 'jelly' : b.shut ? 'door' : 'soft'; };
export function shoot(s, which, o, d) {
  const a = aim(s, which, o, d);
  if (!a.spot) { s.events.push({ k: 'fizzle', which, at: a.hit && a.hit.first, why: whyNot(a) }); return false; }
  s.portals[which] = makePortal(a.spot.c, a.spot.n, a.spot.u);
  s.shots++;
  s.events.push({ k: 'shoot', which, at: a.hit.first });
  rebuild(s); settle(s); loosen(s); scare(s, s.portals[which]);
  return true;
}
// A portal moved while something was partway through it: put it back on the solid side.
function settle(s) {
  const p = s.p;
  for (const k of solidsFor(s, true)) {
    const b = bodyBox(p.e, p.h); if (!overlaps(b, k, 1e-3)) continue;
    const top = k.max[1];
    if (top > p.e[1] - p.h && top < p.e[1] + 0.35 && !inSolid([p.e[0], top + 0.2, p.e[2]])) { p.e[1] = Math.max(p.e[1], top + 0.15); p.h = Math.min(p.h, p.e[1] - top); p.v[1] = Math.max(0, p.v[1]); }
  }
  shove(p.e, () => bodyBox(p.e, p.h), solidsFor(s, true), p.v);
  s.bodies.forEach(wake);
}
// move a point straight out of whatever its box overlaps, by the shortest way
function shove(at, boxOf, list, v) {
  for (let n = 0; n < 4; n++) {
    const b = boxOf(); let best = null;
    for (const k of list) if (overlaps(b, k, 1e-3)) for (let ax = 0; ax < 3; ax++) for (const d of [k.max[ax] - b.min[ax], k.min[ax] - b.max[ax]]) {
      if (best && Math.abs(d) >= Math.abs(best[1])) continue;
      const to = [...at]; to[ax] += d; if (Math.abs(d) < 1 && (!inSolid(to) || (inSolid(at) && !inSolid(to, list)))) best = [ax, d]; // never into another wall
    }
    if (!best) return;
    at[best[0]] += best[1]; if (v[best[0]] * best[1] < 0) v[best[0]] = 0;
  }
}

function holeFor(p, e) {
  const up = p.n[1] > 0.5, down = p.n[1] < -0.5, depth = up ? 2.1 : down ? 0.7 : 0.85;
  const min = [0, 0, 0], max = [0, 0, 0], ex = extent(p.r, p.u, e), lip = WIDE ? 0.06 : 0.001; // (outside, anything flatter than your sole gets cut away too)
  for (let i = 0; i < 3; i++) {
    if (Math.abs(p.n[i]) > 0.5) { min[i] = p.n[i] > 0 ? p.c[i] - depth : p.c[i] - lip; max[i] = p.n[i] > 0 ? p.c[i] + lip : p.c[i] + depth; }
    else { min[i] = p.c[i] - ex[i]; max[i] = p.c[i] + ex[i]; }
  }
  if (!up && !down) { min[1] = p.c[1] - T.portalH / 2; max[1] = p.c[1] + T.portalH / 2 + T.head; }
  return { min, max };
}
function rebuild(s) {
  if (WIDE) { // outside: only what's around each portal gets a hole cut in it
    s.walls = s.wide = null; if (!openPair(s)) return; const [a, b] = s.portals, close = len(sub(a.c, b.c)) < 6;
    const cuts = e => { const cut = (list, p) => { const h = holeFor(p, e); return list.flatMap(k => carve(k, h)); }, A = near(a.c), B = near(b.c), wa = cut(A, a), wb = cut(B, b); return [null, wa, wb, close ? cut(wa, b) : null]; }; s.walls = cuts(T.radius); s.wide = cuts(0.6); return;
  }
  if (!openPair(s)) { s.walls = s.wide = [SOLIDS, SOLIDS, SOLIDS, SOLIDS]; return; }
  const cuts = e => { const cut = (list, p) => { const h = holeFor(p, e); return list.flatMap(b => carve(b, h)); }, [a, b] = s.portals, wa = cut(SOLIDS, a); return [SOLIDS, wa, cut(SOLIDS, b), cut(wa, b)]; };
  s.walls = cuts(T.radius); s.wide = cuts(0.6); // tumbling boxes get more elbow room than you do
}
// A hole only exists for something squarely in front of it. Otherwise you could
// slip into the back of a floor portal from the side of the pit.
export function wallsFor(s, pt, wide, into = -1) {
  if (!openPair(s)) return near(pt);
  let m = 0;
  for (let i = 0; i < 2; i++) { const p = s.portals[i], h = ahead(p, pt); if (h > -0.02 && (!WIDE || h < 5) && inRect(p, pt, i === into ? 0.25 : 0.02)) m |= 1 << i; }
  if (WIDE) return (m && (wide ? s.wide : s.walls)[m]) || near(pt);
  return (wide ? s.wide : s.walls)[m];
}

// ---------- state ----------
// (how big a trash can is, and the rest of the small things, is in trinkets.js)
const halfOf = t => t.small ? sizeOf(t).map(v => v / 2) : HALF[t.kind], massOf = t => t.small ? KINDS[t.cargo].m : MASS[t.kind];
const HALF = { cargo: [.3, .3, .3], block: [0.3, 0.3, 0.3], carton: [0.36, 0.27, 0.36], kevin: [0.27, 0.28, 0.36], goof: [0.3, 0.74, 0.3], sock: [0.2, 0.46, 0.2] }, MASS = { cargo: .45, block: 1, carton: 0.3, kevin: 0.8, goof: 1.6, sock: 0.5 };
export const VIEW = [0.5, 0.93]; // how wide and tall you can see, as slopes. The game sets the real ones for your screen
export function newState(n) {
  if (n !== undefined) enter(n);
  const [x, y, z, yaw] = LV.start, bodies = [], actors = [];
  // (blocks look at whoever walks in)
  for (const o of LV.things || []) { const t = o.yaw === undefined && (o.kind === 'block' || o.kind === 'fake') ? { ...o, yaw: Math.atan2(o.at[0] - x, o.at[2] - z) } : o; if (HALF[t.kind]) { const b = makeBody(t.who || t.kind, t.at, halfOf(t), massOf(t), t.yaw || 0); b.it = t; if (t.inside !== undefined) b.off = b.hid = true; if (t.who) { b.face = t.yaw; b.want = [0, 0, 0]; if (t.kind === 'goof') { b.upright = true; b.grip = 0.12; } else b.pin = b.sleep = true; } bodies.push(b); } else { const a = makeActor(t.kind, t.at, t.yaw, t.run); actors.push(a); if (a.b) bodies.push(a.b); } }
  const s = {
    portals: [null, null], walls: null, events: [], shots: 0, jumps: 0, trips: 0, time: 0, top: 0, won: false, door: 0, door2: 1, pads: LV.pads.map(() => ({ on: false, t: 0, load: null })), padOn: false, fly: [], flips: true, floaty: true, ray: false, kicks: T.kicks, on: null, deck: null, // (floaty: jumps float outside. ray: you're holding the ray gun)
    p: { e: [x, y + T.eye + (LV.drop || 0), z], v: [0, 0, 0], h: T.eye, yaw, pitch: 0, tilt: [0, 0, 0, 1], ground: !LV.drop, air: LV.drop ? 1 : 0, walk: 0, bonk: 0, light: false, own: true, from: 0 }, // light: floating. own: you left the ground by yourself. from: how high that was
    actors, bodies, held: null, moved: false, view: VIEW
  };
  rebuild(s);
  const index = LEVELS.indexOf(LV);
  if (index >= 0) {
    s.decor = fixtures(index);
    s.renderBodies = bodies.concat(s.decor);
  }
  return s;
}
// your view, plus a full tumble when something has just sent you flying
export const eyeQuat = s => { const q = qMul(s.p.tilt, viewQuat(s.p.yaw, s.p.pitch)), f = s.p.flip; if (!f) return q; const k = Math.min(1, f.t / f.T), a = Math.PI * (k * k * (3 - 2 * k)), n = Math.sin(a); return qMul(q, [f.ax[0] * n, f.ax[1] * n, f.ax[2] * n, Math.cos(a)]); };
export function tumble(s, T, ax) { if (s.flips) s.p.flip = { t: 0, T, ax }; }
export const forward = s => qRot(eyeQuat(s), [0, 0, -1]);

export const bodyBox = (e, h) => ({ min: [e[0] - T.radius, e[1] - h, e[2] - T.radius], max: [e[0] + T.radius, e[1] + T.head, e[2] + T.radius] });
// what stops the player: walls, pad, door, and any loose box they aren't already inside of
function solidsFor(s, bare) {
  const l = [...(s.burn > 0 ? near(s.p.e) : wallsFor(s, s.p.e, false, s.into)), ...extras(s)]; // no falling into holes while you're on fire
  if (!bare) { const me = bodyBox(s.p.e, s.p.h); for (const b of s.bodies) if (!b.held && !b.off) { const k = around(b, 0.93); if (!overlaps(me, k, 1e-3)) l.push(k); } }
  return l;
}
// the same list for every step of walking around. It keeps only what's within arm's reach, in a list that gets used over and over
const ARM = 1.6, CLOSE = [];
function solidsHere(s) {
  const p = s.p, [x, y, z] = p.e, lo = y - p.h - ARM, hi = y + ARM, here = k => k.max[0] > x - ARM && k.min[0] < x + ARM && k.max[2] > z - ARM && k.min[2] < z + ARM && k.max[1] > lo && k.min[1] < hi; let n = 0;
  for (const k of s.burn > 0 ? near(p.e) : wallsFor(s, p.e, false, s.into)) if (here(k)) CLOSE[n++] = k; for (const k of extras(s)) if (here(k)) CLOSE[n++] = k; if (s.deck) CLOSE[n++] = s.deck;
  let me = null; for (let i = 0; i < s.bodies.length; i++) {
    const b = s.bodies[i];
    if (b.held || b.off || Math.abs(b.c[0] - x) > ARM + b.rad || Math.abs(b.c[2] - z) > ARM + b.rad || b.c[1] < lo - b.rad || b.c[1] > hi + b.rad) continue;
    me ||= bodyBox(p.e, p.h); const k = wrap(b, 0.93, b.hull ||= { min: [0, 0, 0], max: [0, 0, 0], body: b }); if (!overlaps(me, k, 1e-3)) CLOSE[n++] = k;
  }
  CLOSE.length = n; return CLOSE;
}
// everything solid that touches the ball around one loose box, written into out. Says how many there are
function solidsNear(s, b, out) {
  const walls = wallsFor(s, b.c, true), fixed = extras(s, .98, b.c);
  let n = 0;
  for (let i = 0; i < walls.length; i++) if (hugs(b, walls[i])) out[n++] = walls[i];
  for (let i = 0; i < fixed.length; i++) {
    const k = fixed[i].deep || fixed[i];
    if (!(b.leap && k.look === 'fence') && hugs(b, k)) out[n++] = k;
  }
  return n;
}
// how far can this box go along one axis? The answer goes in a slip of paper that's used again next time, so read it before you ask again
const slip = () => ({ d: 0.5, hit: false, by: null, box: null }), WENT = slip(), STEP = slip(), NOWHERE = { ...slip(), d: 0 };
function sweep(b, ax, d, list, out = WENT) {
  const i = (ax + 1) % 3, j = (ax + 2) % 3, e = 1e-4, i0 = b.min[i], i1 = b.max[i], j0 = b.min[j], j1 = b.max[j], lo = b.min[ax], hi = b.max[ax]; let box = null;
  for (const k of list) {
    if (i0 >= k.max[i] - e || i1 <= k.min[i] + e || j0 >= k.max[j] - e || j1 <= k.min[j] + e) continue;
    if (d > 0 && k.min[ax] >= hi - e * 5) { const g = Math.max(0, k.min[ax] - hi); if (g < d) { d = g; box = k; } }
    else if (d < 0 && k.max[ax] <= lo + e * 5) { const g = Math.min(0, k.max[ax] - lo); if (g > d) { d = g; box = k; } }
  }
  out.d = d; out.hit = !!box; out.by = box && box.body; out.box = box; return out;
}

// pick up, put down, or throw
export function grab(s) {
  if (s.held) return letGo(s, forward(s), 1.4);
  const b = canGrab(s); if (!b) return false;
  if (b.mount || b.sleep) { if (s.decor?.includes(b)) free(s, b); b.mount = null; }
  s.held = b; b.held = true; b.far = 0; wake(b); s.moved = true; s.events.push({ k: 'grab', who: b.name, b }); return true;
}
export function letGo(s, dir, power) {
  const b = s.held; if (!b) return false; b.held = false; s.held = null; wake(b);
  const hard = power > 4; b.v = add(s.on ? add(s.p.v, LV.pace(s)) : s.p.v, [dir[0] * power, dir[1] * power + (hard ? 1.6 : 0.5), dir[2] * power]);
  if (hard) b.w = add(b.w, mul(cross([0, 1, 0], dir), 5 + Math.random() * 4));
  if (hard) { LV.toss?.(s,b); windUp(s,b); }
  s.events.push({ k: hard ? 'throw' : 'drop', who: b.name, b }); return true;
}
// the loose box nearest the middle of your view that you could pick up, straight or through a portal
export function canGrab(s) {
  if (s.held) return null;
  const e = s.p.e, f = forward(s); let best = null, top = 0.72;
  const count = s.bodies.length + (s.decor?.length || 0);
  for (let j = 0; j < count; j++) {
    if (j === s.bodies.length) {
      if (best) return best;
      top = .96;
    }
    const b = j < s.bodies.length ? s.bodies[j] : s.decor[j - s.bodies.length];
    if (b.nograb || b.off) continue;
    if (!openPair(s) && apart(b.c, e) > T.reach) continue;
    const spots = [b.c]; if (openPair(s)) for (let i = 0; i < 2; i++) spots.push(mapPoint(s.portals[1 - i], s.portals[i], b.c));
    spots.forEach((q, i) => {
      const d = sub(q, e), l = len(d), a = l < 1 ? Math.max(0.8, dot(d, f) / l) : dot(d, f) / l; if (l > T.reach || a < top) return;
      const h = i ? null : look(s, e, norm(d), l - 0.3); if (i ? crossing(s, e, q, 0) !== i - 1 : h) return;
      best = b; top = a;
    });
  }
  return best;
}

function teleportView(s, a, b) {
  const p = s.p, q = qMul(mapQuat(a, b), eyeQuat(s)), f = qRot(q, [0, 0, -1]), u = qRot(q, [0, 1, 0]);
  const flat = flatLen(f[0], f[2]);
  const g = flat > 0.15 ? f : f[1] > 0 ? mul(u, -1) : u;
  p.pitch = clamp(Math.asin(clamp(f[1], -1, 1)), -1.5, 1.5);
  p.yaw = Math.atan2(-g[0], -g[2]);
  p.tilt = qNorm(qMul(q, qConj(viewQuat(p.yaw, p.pitch))));
}

// ---------- one small step of time ----------
import { fixtures, loosen, free, brush } from './fittings.js';
import { windUp, toyTick } from './toys.js';
import { pullLine } from './plunger.js';
import { KINDS, sizeOf } from './trinkets.js';
export function step(s, inp, dt) {
  const firstEvent=s.events.length;
  s.time += dt;
  for (const p of s.portals) if (p) p.t += dt;
  for (const f of s.fly) if ((f.t += dt) >= f.T) { if (f.pop !== undefined) LV.pop(s, f); else if (!f.sky) shoot(s, f.which, f.o, f.d); }
  s.fly = s.fly.filter(f => f.t < f.T);
  stepPlayer(s, inp, dt);
  stepBodies(s, dt);
  if (s.decor) stepDecor(s,dt);
  if (s.actors.length) stepActors(s, dt);
  stepRoom(s, dt);
  if (s.toys?.size || s.events.length>firstEvent) toyTick(s,firstEvent);
}

const beside = (c, q) => flatLen(c[0] - q.at[0], c[2] - q.at[2]) < q.L + 1; // anywhere near a seesaw?
function onSaw(p) { for (const q of LV.rides) if (beside(p.e, q)) { const b = bodyBox(p.e, p.h + 0.1); for (const g of q.segs) if (overlaps(b, g)) return true; } return false; }
function stepPlayer(s, inp, dt) {
  const p = s.p; s.deck = LV.carry ? LV.carry(s, dt) : null; let list = solidsHere(s); // (deck: the roof of a moving train, under your feet)
  if (s.burn > 0) { inp = { dyaw: inp.dyaw, dpitch: inp.dpitch }; if ((s.burn -= dt) <= 0) { p.e = [LV.start[0], LV.start[1] + T.eye, LV.start[2]]; p.v = [0, 0, 0]; p.h = T.eye; p.yaw = LV.start[3]; p.pitch = 0; p.tilt = [0, 0, 0, 1]; p.flip = null; p.ground = true; s.events.push({ k: 'back' }); return; } }
  p.yaw += inp.dyaw || 0; p.pitch = clamp(p.pitch + (inp.dpitch || 0), -1.5, 1.5);
  if (p.tilt[3] < 1) {
    const w = Math.min(1, Math.abs(p.tilt[3])), ang = 2 * Math.acos(w);
    p.tilt = ang < 0.004 ? [0, 0, 0, 1] : qSlerp(p.tilt, [0, 0, 0, 1], Math.min(1, (dt * 7 + dt * 0.8 / ang) * (inp.hurry || 1))); // hurry: your head keeps real time when the world is slow
  }
  if (p.flip && (p.flip.t += dt * (inp.hurry || 1)) >= p.flip.T) p.flip = null; p.splat = Math.max(0, (p.splat || 0) - dt);
  const start = [...p.e];

  // where the stick wants to go
  const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
  let ix = inp.x || 0, iy = inp.y || 0; const il = flatLen(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  const wx = (-sy * iy + cy * ix) * T.walk, wz = (-cy * iy - sy * ix) * T.walk, ws = flatLen(wx, wz);
  if (p.ground) {
    const sp = flatLen(p.v[0], p.v[2]), k = 1 - Math.exp(-(sp > 7 ? 5 : 13) * dt);
    p.v[0] += (wx - p.v[0]) * k; p.v[2] += (wz - p.v[2]) * k; p.air = 0; p.light = false; p.own = true; s.kicks = T.kicks;
  } else {
    p.air += dt;
    if (ws > 0.1) {
      const dx = wx / ws, dz = wz / ws, gain = s.into >= 0 ? 0 : clamp(ws - (p.v[0] * dx + p.v[2] * dz), 0, T.airAccel * dt); // hands off while a portal is reeling you in
      p.v[0] += dx * gain; p.v[2] += dz * gain;
    }
    // falling toward a floor portal: ease to the middle so thumbs don't have to
    if (p.v[1] < -5 && openPair(s)) for (const k of s.portals) if (k.n[1] > 0.9 && p.e[1] > k.c[1]) {
      const ox = k.c[0] - p.e[0], oz = k.c[2] - p.e[2];
      if (Math.abs(ox) < 1.4 && Math.abs(oz) < 1.4) {
        const g = 1 - Math.exp(-(il > 0.3 ? 1.5 : 6) * dt), sp = flatLen(p.v[0], p.v[2]);
        if (sp < 6) { p.v[0] += (ox * 5 - p.v[0]) * g; p.v[2] += (oz * 5 - p.v[2]) * g; }
      }
    }
  }
  s.into = -1;
  if (!p.ground && openPair(s) && len(p.v) > 6) for (let i = 0; i < 2; i++) { // moving fast toward a portal: get pulled in line with it
    const k = s.portals[i], d = sub(p.e, k.c), h = dot(d, k.n), vn = dot(p.v, k.n), up = k.n[1]; if (h < 0.02 || h > 14 || (vn > -2 && up < 0.5)) continue;
    const t = up > 0.5 ? (p.v[1] + Math.sqrt(p.v[1] * p.v[1] + 2 * T.gravity * h)) / T.gravity : up < -0.5 ? (vn * vn > 2 * T.gravity * h + 12 ? (-vn - Math.sqrt(vn * vn - 2 * T.gravity * h)) / T.gravity : 9) : h / -vn; if (t > 0.75) continue;
    const x = dot(d, k.r) + dot(p.v, k.r) * t, y = dot(d, k.u) + dot(p.v, k.u) * t - (Math.abs(up) < 0.5 ? T.gravity * t * t / 2 : 0), w = 0.25, H = up ? 0.35 : 0.45;
    if (!pulls(k, x, y)) continue; s.into = i;
    const g = (1 - Math.exp(-11 * dt)) / Math.max(t, 0.07); p.v = add(p.v, add(mul(k.r, (clamp(x, -w, w) - x) * g), mul(k.u, (clamp(y, -H, H) - y) * g))); break;
  }
  if (inp.jump && (p.ground || p.air < 0.1) && p.v[1] < 1) { p.light = !!(LV.wide && s.floaty); p.from = p.e[1]; p.v[1] = p.light ? T.float.jump : T.jump; p.ground = false; p.air = 1; s.jumps++; s.events.push({ k: 'jump', light: p.light }); }
  if (p.light && p.v[1] < 0 && p.e[1] < p.from - T.float.below) p.light = false; p.v[1] -= pull(p) * dt;
  if (s.rope) pullLine(s, dt);
  if (LV.cross) LV.cross(s, inp, dt, wx, wz, T.gravity);
  const sp = len(p.v), cap = LV.top || T.maxSpeed; if (sp > cap) p.v = mul(p.v, cap / sp);
  s.top = Math.max(s.top, Math.min(sp, cap)); if (p.ground) s.ride = null; // (ride: the gum that threw you)
  const mid = [p.e[0], p.e[1] + (T.head - p.h) / 2, p.e[2]], half = [T.radius, (p.h + T.head) / 2, T.radius]; if (crash(s, mid, half, p.v, dt, 'you')) { p.v = mul(p.v, 0.88); list = solidsHere(s); } if (LV.bangs.length && ram(s, mid, half, p.v, dt, 'you')) { p.v = mul(p.v, 0.8); list = solidsHere(s); }

  // up and down
  let r = sweep(bodyBox(p.e, p.h), 1, p.v[1] * dt, list);
  p.e[1] += r.d;
  const was = p.ground; p.ground = false;
  if (r.hit && p.v[1] < 0 && r.box.jelly) {
    const v = -p.v[1]; p.v[1] = clamp(v * 0.91, 5.2, r.box.most || 24); fling(p, r.box); s.ride = r.box.to ? r.box : null; p.air = 1; thrown(p); s.events.push({ k: 'boing', v, box: r.box, who: 'you' }); const dip = Math.min(0.55, v * 0.03, p.h * 0.4); p.h -= dip; p.e[1] -= dip;
  } else if (r.hit && r.by && p.v[1] > 2.5) { // coming up under something loose: it goes flying, you don't stop
    r.by.v = [r.by.v[0] + (Math.random() - 0.5) * 3, p.v[1] * 0.85, r.by.v[2] + (Math.random() - 0.5) * 3]; r.by.w = [Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4]; wake(r.by); s.events.push({ k: 'bonk', who: r.by.name }); p.v[1] *= 0.85;
  } else if (r.hit) {
    if (p.v[1] < 0 && r.box.slip) { const [ax, k] = r.box.slip; p.v[ax] = k * Math.max(1.8, k * p.v[ax]); } // a rail on the wall is no place to stand
    else if (p.v[1] < 0) {
      if (r.box.saw && p.v[1] < -4) p.slam = { g: r.box, v: -p.v[1] };
      if (!was && p.v[1] < -3) {
        s.events.push({ k: 'land', v: -p.v[1] });
        const dip = Math.min(0.5, -p.v[1] * 0.028, p.h * 0.4); p.h -= dip; p.e[1] -= dip;
      }
      p.ground = true; s.kicks = T.kicks; if (r.by && !was) s.events.push({ k: 'stand', who: r.by.name, b: r.by, v: -p.v[1] });
    }
    p.v[1] = 0;
  }
  // sideways, with a small step up
  for (const ax of [0, 2]) {
    const want = p.v[ax] * dt; if (!want) continue;
    let b = bodyBox(p.e, p.h); r = sweep(b, ax, want, list);
    if (r.hit && !(r.box && r.box.jelly)) { // step up, or tuck your legs and scramble over an edge in the air
      const lift = p.ground || was ? T.step : 0.8, low = { min: [b.min[0], b.min[1] + lift, b.min[2]], max: b.max };
      const r2 = p.h - lift > 0.3 ? sweep(low, ax, want, list, STEP) : NOWHERE;
      if (Math.abs(r2.d) > Math.abs(r.d) + 1e-5) {
        p.e[ax] += r2.d; low.min[ax] += r2.d; low.max = [...low.max]; low.max[ax] += r2.d;
        const dn = sweep(low, 1, -lift, list, STEP); p.h -= lift + dn.d; if (lift === T.step) p.ground = true; continue;
      }
    }
    p.e[ax] += r.d;
    if (r.hit) { // shove loose boxes by leaning into them, high enough to tip a tall one
      if (r.by) { const g = Math.sign(p.v[ax]), at = [...r.by.c]; at[ax] -= g * 0.2; at[1] = Math.min(at[1] + reach(r.by, [0, 1, 0]) * 0.8, p.e[1] - 0.3); const j = [0, 0, 0]; j[ax] = g * Math.min(2.2, Math.max(0, Math.abs(p.v[ax]) - r.by.v[ax] * g) * 0.42); hit(r.by, at, j); p.v[ax] *= 0.55; }
      else if (r.box.jelly && Math.abs(p.v[ax]) > 3) { s.events.push({ k: 'boing', v: Math.abs(p.v[ax]), box: r.box, who: 'you', side: true }); p.v[ax] = -Math.sign(p.v[ax]) * clamp(Math.abs(p.v[ax]) * 0.92, r.box.least || 0, 24); if (!p.ground) p.v[1] = Math.max(p.v[1], r.box.kick || 0); thrown(p); fling(p, r.box); if (r.box.to) s.ride = r.box; } // gum on a wall sends you back where you came from
      else if (Math.abs(p.v[ax]) > 7 && p.splat <= 0) { s.events.push({ k: 'splat', v: Math.abs(p.v[ax]), ax, side: Math.sign(p.v[ax]) }); p.splat = 0.3; p.v[ax] *= -0.12; } // flat against the wall
      else p.v[ax] = 0;
    }
  }
  // stand back up to full height
  const rising = p.v[1] > 0 && openPair(s) && s.portals.some(k => k.n[1] > 0.9 && inRect(k, p.e, 0.02) && p.e[1] - k.c[1] < T.eye && p.e[1] > k.c[1]);
  s.flying = !!(LV.fly || LV.wide) && !p.ground && !(s.burn > 0) && p.air > 0.12 && !p.light && (len(p.v) > (LV.wide ? 11 : 6) || s.flying);
  if ((s.into >= 0 || (s.flying && s.time - (s.tripAt ?? -9) > 0.05)) && !p.ground) p.h = Math.max(Math.min(p.h, 0.45), p.h - 6 * dt); // cannonball
  else if (p.h < T.eye && !rising) {
    const dh = Math.min(T.eye - p.h, 3.4 * dt), a = -sweep(bodyBox(p.e, p.h), 1, -dh, list).d;
    p.h += a;
    if (dh - a > 1e-6) { const b = sweep(bodyBox(p.e, p.h), 1, dh - a, list).d; p.e[1] += b; p.h += b; }
  }
  unstick(p, list, dt);

  if (p.ground && !(s.burn > 0) && LV.hot.length && LV.hot.some(b => inside([p.e[0], p.e[1] - p.h, p.e[2]], b, 0.06))) { // yeowch
    s.burn = 0.75; s.burns = (s.burns || 0) + 1; p.v = [p.v[0] * 0.15, 12, p.v[2] * 0.15]; p.ground = false; p.air = 1; thrown(p); tumble(s, 0.7, [1, 0, 0]); s.events.push({ k: 'ouch' });
  }
  // through a portal?
  const i = s.burn > 0 ? -1 : crossing(s, start, p.e);
  if (i >= 0) {
    const a = s.portals[i], b = s.portals[1 - i];
    p.e = tidyExit(b, mapPoint(a, b, p.e), 0.15); p.v = mapDir(a, b, p.v); teleportView(s, a, b); p.flip = null;
    if (b.n[1] > 0.5 && p.v[1] < T.floorPop) {
      p.v[1] = T.floorPop; if (LV.wide && il < 0.2 && flatLen(p.v[0], p.v[2]) < 2.4) { p.v[0] = -Math.sin(p.yaw) * 2.4; p.v[2] = -Math.cos(p.yaw) * 2.4; } // outside, with your thumb off the stick, you step out next to the hole instead of dropping back in and going back and forth
    }
    if (Math.abs(b.n[1]) < 0.5) { const o = dot(p.v, b.n); if (o < 1.2) p.v = add(p.v, mul(b.n, 1.2 - o)); }
    p.ground = false; p.air = 1; thrown(p); s.trips++; s.rope = null; s.tripAt = s.time; s.lastIn = i;
    fold(p, s, b.n[1] > 0.5);
    s.events.push({ k: 'warp', v: len(p.v), to: 1 - i });
  }
  if (p.ground) p.walk += flatLen(p.v[0], p.v[2]) * dt;
  if (LV.sky) { // outside there's no floor to the world: fall off and you come back down out of the sky, over the last place with solid ground all around it
    p.calm = p.ground && !s.on && !(s.burn > 0) && !onSaw(p) ? (p.calm || 0) + dt : 0; if (p.calm > 0.35 && s.time > (p.look || 0)) { p.look = s.time + 0.2; if ([[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].every(([x, z]) => castWalls([p.e[0] + x, p.e[1] - 0.6, p.e[2] + z], [0, -1, 0], 3))) p.safe = [...p.e]; }
    if (p.e[1] < LV.void) { s.rope = null; const a = p.safe || [LV.start[0], LV.start[1] + T.eye, LV.start[2]]; p.e = [a[0], a[1] + LV.sky, a[2]]; p.v = [0, Math.max(-22, p.v[1]), 0]; thrown(p); s.falls = (s.falls || 0) + 1; s.events.push({ k: 'wrap' }); if (s.held) { s.held.c = add(p.e, [0, 0.2, 0]); s.held.v = [...p.v]; } }
  }
  if ((!LV.sky && p.e[1] < LV.low) || !Number.isFinite(p.e[0] + p.e[1] + p.e[2])) { p.e = [LV.start[0], LV.start[1] + T.eye, LV.start[2]]; p.v = [0, 0, 0]; p.h = T.eye; }
}
// some gum knows where it wants you to go
const fling = (p, g) => {
  if (g.fling) for (let i = 0; i < 3; i++) if (g.fling[i] !== null) p.v[i] = g.fling[i];
  if (g.to) { const feet = p.e[1] - p.h, top = Math.max(feet, g.to[1]) + g.up, vy = Math.sqrt(2 * T.gravity * (top - feet)), t = (vy + Math.sqrt(2 * T.gravity * (top - g.to[1]))) / T.gravity; p.v = [(g.to[0] - p.e[0]) / t, vy, (g.to[2] - p.e[2]) / t]; } // (wherever you hit it, you come down on the same spot)
};
// tuck the legs up so the body doesn't start inside the floor on the way out
function fold(p, s, popped) {
  const b = bodyBox(p.e, p.h);
  for (const k of solidsFor(s, true)) if (overlaps(b, k) && k.max[1] < p.e[1]) p.h = Math.min(p.h, p.e[1] - k.max[1]);
  if (popped) p.h = Math.min(p.h, 0.3); // legs tucked when popping up through a floor
  p.h = Math.max(0.12, p.h);
}
// ease out of anything the body ended up inside
function unstick(p, list, dt) {
  for (let n = 0; n < 2; n++) {
    const b = bodyBox(p.e, p.h); let best = null;
    for (const k of list) {
      if (!overlaps(b, k, 1e-3)) continue;
      if (k.max[1] < p.e[1] - 0.12) { p.h = p.e[1] - k.max[1]; best = null; break; }
      const c = [[0, k.max[0] - b.min[0]], [0, k.min[0] - b.max[0]], [2, k.max[2] - b.min[2]], [2, k.min[2] - b.max[2]], [1, k.min[1] - b.max[1]], [1, k.max[1] - b.min[1]]];
      for (const [ax, d] of c) if (!best || Math.abs(d) < Math.abs(best[1])) best = [ax, d];
    }
    if (!best) continue;
    const b0 = bodyBox(p.e, p.h), m = Math.min(Math.abs(best[1]), 4 * dt), g = Math.sign(best[1]); p.e[best[0]] += sweep(b0, best[0], g * m, list).d; if (p.v[best[0]] * g < 0) p.v[best[0]] = 0; return;
  }
}

// ---------- the block, and everybody else ----------
const MINE = [], LOOSE = [], apart = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); };
// spin toward standing up straight, facing b.face
function upright(b) {
  const a = b.face / 2, sy = Math.sin(a), cy = Math.cos(a), a0 = cy * 0, a2 = -sy * 0, q = b.q, b0 = -q[0], b1 = -q[1], b2 = -q[2], b3 = q[3], w = cy * b3 - a0 * b0 - sy * b1 - a2 * b2, k = w < 0 ? -1 : 1;
  b.w[0] = (cy * b0 + a0 * b3 + sy * b2 - a2 * b1) * k * 14; b.w[1] = (cy * b1 - a0 * b2 + sy * b3 + a2 * b0) * k * 14; b.w[2] = (cy * b2 + a0 * b1 - sy * b0 + a2 * b3) * k * 14;
}
function stepBodies(s, dt) {
  const p = s.p, held = s.held;
  if (held) {
    const tall = held.half[1] > 0.4 && !held.it?.small, carton = held.name === 'carton', pitch = clamp(p.pitch, tall ? -0.45 : -0.75, 1.2), q = qMul(p.tilt, viewQuat(p.yaw, pitch)), f = qRot(q, [0, 0, -1]);
    const full = T.hold + (tall ? 0.2 : 0), wall = look(s, p.e, norm([f[0], 0, f[2]]), full + 0.35, 1), room = wall && !wall.hops ? Math.max(0.5, wall.dist - 0.35) : full; // pull it in close when facing a wall
    const near = add(add(p.e, mul(f, Math.min(full, room))), [0, tall ? -0.5 : -0.5, 0]), face = tall ? qMul(viewQuat(p.yaw + Math.PI / 2, 0), [0, 0, 0.7071, 0.7071]) : viewQuat(p.yaw + Math.PI, 0); // the block looks back at you, the goat goes under your arm
    let to = near, d = len(sub(near, held.c)), goal = face, through = false;
    if (openPair(s)) for (let i = 0; i < 2; i++) {
      const a = s.portals[i], b = s.portals[1 - i]; if (len(sub(p.e, a.c)) > 3) continue;
      const m = mapPoint(a, b, near), e = len(sub(m, held.c)); if (e < d - 0.05) { d = e; to = m; through = true; goal = qMul(mapQuat(a, b), face); }
    }
    held.v = mul(sub(to, held.c), 16);
    // The hand target already moved by one step. Match the rest of your own speed on a
    // ride or in a long fall, so the grip can't stretch into an automatic drop.
    if (s.crossing || (!p.ground && !through && len(p.v) > 12)) held.v = add(held.v, mul(p.v, 1 - 16 * dt));
    const sp = len(held.v), cap = 14 + len(p.v); if (sp > cap) held.v = mul(held.v, cap / sp);
    let t = qMul(goal, qConj(held.q)); if (t[3] < 0) t = t.map(x => -x); held.w = mul([t[0], t[1], t[2]], 22); held.sleep = false;
    held.far = d > 1.5 ? held.far + dt : 0; // you fell through a portal and your hands went with you: bring along what they held
    if (held.far > 0.06 && s.time - (s.tripAt ?? -9) < 0.8) { const r = [reach(held, [1, 0, 0]), reach(held, [0, 1, 0]), reach(held, [0, 0, 1])], here = [...wallsFor(s, near, true), ...extras(s, 0.98, near).map(k => k.deep || k)]; for (const k of [1, 0.6]) { const at = add(p.e, mul(sub(near, p.e), k)); if (![-1, 0, 1].some(x => [-1, 0, 1].some(y => [-1, 0, 1].some(z => inSolid([at[0] + x * r[0], at[1] + y * r[1], at[2] + z * r[2]], here))))) { held.c = at; held.v = [...p.v]; held.far = 0; break; } } }
    if (held.far > 0.6) letGo(s, [0, 0, 0], 0);
  }
  let fast = 0, m = 0;
  for (let index = 0; index < s.bodies.length; index++) { const b = s.bodies[index]; if (LV.wide) { if (b.pin) { b.pin = !b.held; if (b.pin) { b.sleep = true; b.v[0] = b.v[1] = b.v[2] = 0; } } b.idle = !b.held && apart(b.c, p.e) > (b.upright ? (b.it?.who ? 50 : 60) : 110) && (b.sleep || b.upright || len(b.v) < 0.5); if (b.idle) continue; } MINE[m++] = b; } // too far away to matter: leave it be. (pin: hanging on a line until somebody takes him down)
  for (let i = 0; i < m; i++) if (MINE[i].shoved > 0) MINE[i].shoved -= dt;
  const stiff = 1 - Math.exp(-9 * dt);
  for (let i = 0; i < m; i++) { // on their feet, and going where they want to go. (rest: one of the locals, just standing there. That costs nothing until something touches him)
    const b = MINE[i]; if (!b.upright || b.off) continue; if (b.rest) { if (b.sleep) continue; b.rest = false; } upright(b); b.sleep = false; if (b.want[0] || b.want[2]) b.still = 0; // (without that, one who had nodded off never got up enough speed to walk again)
    if (b.touch) { b.v[0] += (b.want[0] - b.v[0]) * stiff; b.v[2] += (b.want[2] - b.v[2]) * stiff; }
  }
  for (let i = 0; i < m; i++) {
    const b = MINE[i]; if (b.off) continue; if (b.held) { fast = Math.max(fast, len(b.v)); continue; } if (b.sleep) continue;
    b.v[1] -= T.gravity * dt; const sp = len(b.v); if (sp > T.maxSpeed) b.v = mul(b.v, T.maxSpeed / sp); fast = Math.max(fast, sp); if (sp > 2.5 && !b.upright) funnel(s, b, dt); // (somebody hopping past on their own feet isn't a throw)
    if (sp > 4 && LV.crack.length && crash(s, b.c, [reach(b, [1, 0, 0]), reach(b, [0, 1, 0]), reach(b, [0, 0, 1])], b.v, dt, b.name, b)) b.v = mul(b.v, 0.85); if (LV.bangs.length && sp > 2) ram(s, b.c, [reach(b, [1, 0, 0]), reach(b, [0, 1, 0]), reach(b, [0, 0, 1])], b.v, dt, b.name, b); b.drop = Math.min(b.drop || 0, b.v[1]);
  }
  const n = Math.min(4, Math.max(1, Math.ceil(fast * dt / 0.1))), h = dt / n;
  for (let k = 0; k < n; k++) {
    let a = 0; for (let i = 0; i < m; i++) { const b = MINE[i]; if (b.off) continue; LOOSE[a++] = b; const w = b.was ||= [0, 0, 0]; w[0] = b.c[0]; w[1] = b.c[1]; w[2] = b.c[2]; }
    moveBodies(LOOSE, a, solidsNear, s, h, s.events); for (let i = 0; i < a; i++) throughPortal(s, LOOSE[i], LOOSE[i].was);
  }
  // a falling box on the head. (One that flies past sideways just parts your hair: it keeps going where you sent it)
  const me = bodyBox(p.e, p.h); p.bonk -= dt;
  for (let index = 0; index < s.bodies.length; index++) { const b = s.bodies[index]; if (!b.held && !b.off && p.bonk <= 0 && b.v[1] < -4 && b.c[1] > p.e[1] - 0.2 && flatLen(b.v[0], b.v[2]) < 7 && overlaps(me, around(b, 0.9))) { p.bonk = 1; if (p.ground) { const dip = Math.min(0.4, p.h * 0.3); p.h -= dip; p.e[1] -= dip; } b.v[1] = 2.5; b.v[0] += (Math.random() - 0.5) * 3; b.v[2] += (Math.random() - 0.5) * 3; s.events.push({ k: 'bonk', who: b.name, b }); }
  }
  for (let i = 0; i < m; i++) { // ended up inside a wall or out of the world: back to where it last made sense
    const b = MINE[i]; if (b.off || (b.it?.cargo && b.sleep && b.good)) continue; const edge = LV.wide ? 900 : 30;
    if (LV.sky && b.c[1] < LV.void && !b.held) { const a = b.good || b.home; b.c = [a[0], a[1] + LV.sky, a[2]]; b.v = [0, Math.max(-18, b.v[1]), 0]; b.falls = (b.falls || 0) + 1; s.events.push({ k: 'bodywrap', who: b.name, b }); continue; }
    const bad = inSolid(b.c, wallsFor(s, b.c, true)) || !Number.isFinite(b.c[0] + b.c[1] + b.c[2] + b.q[0]) || (!LV.sky && b.c[1] < LV.low) || Math.abs(b.c[0]) > edge || Math.abs(b.c[2]) > edge + 10;
    if (!bad) { b.lost = 0; if (!b.held && !inSolid(b.c) && (!LV.sky || ((b.touch || b.sleep) && len(b.v) < 1))) { const g = b.good ||= [0, 0, 0]; g[0] = b.c[0]; g[1] = b.c[1]; g[2] = b.c[2]; } continue; }
    if ((b.lost += dt) > 0.12) { b.c = [...(b.good || b.home)]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; if (!Number.isFinite(b.q[0])) b.q = viewQuat(b.homeYaw, 0); b.lost = 0; if (b.held) { b.held = false; s.held = null; } wake(b); }
  }
}
function stepDecor(s,dt) {
  brush(s);
  let n=0, fast=0;
  for (let i=0; i<s.decor.length; i++) {
    const b=s.decor[i];
    if (b.sleep || b.mount || b.off) continue;
    if (b.c[1]<LV.low || inSolid(b.c,wallsFor(s,b.c,true))) {
      if (s.held===b) {
        // Recover on the player's side of the wall, within reach of the grip.
        b.c=[s.p.e[0],s.p.e[1]-.18,s.p.e[2]];
        b.v=[0,0,0]; b.far=0;
      } else { b.off=true; continue; }
    }
    if (!b.held) b.v[1] -= T.gravity*dt;
    const speed=len(b.v);
    if (speed>T.maxSpeed) b.v=mul(b.v,T.maxSpeed/speed);
    fast=Math.max(fast,Math.min(speed,T.maxSpeed));
    // a flower pot on the head. It bounces off, and that's all it does
    if (!b.held && s.p.bonk<=0 && b.v[1]<-4 && b.c[1]>s.p.e[1]-.2 && overlaps(bodyBox(s.p.e,s.p.h),around(b,.9))) {
      s.p.bonk=1; b.v[1]=2.5;
      b.v[0]+=(Math.random()-.5)*3; b.v[2]+=(Math.random()-.5)*3;
      s.events.push({k:'bonk',who:b.name,b});
    }
    LOOSE[n++]=b;
  }
  if (!n) return;
  const steps=Math.min(4,Math.max(1,Math.ceil(fast*dt/.1)));
  for(let j=0;j<steps;j++) {
    for(let i=0;i<n;i++) LOOSE[i].was=[...LOOSE[i].c];
    moveBodies(LOOSE,n,solidsNear,s,dt/steps,s.events);
    for(let i=0;i<n;i++) throughPortal(s,LOOSE[i],LOOSE[i].was);
  }
}
function throughPortal(s, b, was) {
  const i = crossing(s, was, b.c); if (i < 0) return;
  const a = s.portals[i], k = s.portals[1 - i];
  b.q = qNorm(qMul(mapQuat(a, k), b.q)); b.v = mapDir(a, k, b.v); b.w = mapDir(a, k, b.w);
  b.c = tidyExit(k, mapPoint(a, k, b.c), reach(b, k.u)); b.trips = (b.trips || 0) + 1; wake(b); LV.arrived?.(s,b); s.events.push({ k: 'bodywarp', who: b.name, b, v: len(b.v) });
  if (k.n[1] > 0.5 && b.v[1] < 4.8 && !b.held) { b.v[1] = 4.8; b.v[0] += (Math.random() - 0.5) * 2; b.v[2] += (Math.random() - 0.5) * 2; }
}
// a throw that is nearly on target gets steered into the opening
function funnel(s, b, dt) {
  if (!openPair(s)) return;
  // falling nearly straight down over one: drift to the middle, the same way you do. Without this he wobbles out of a loop after two rounds
  if (b.v[1] < -5) for (const p of s.portals) {
    const x = p.c[0] - b.c[0], z = p.c[2] - b.c[2]; if (p.n[1] < 0.9 || b.c[1] < p.c[1] || Math.abs(x) > 1.4 || Math.abs(z) > 1.4 || flatLen(b.v[0], b.v[2]) > 6) continue;
    const g = 1 - Math.exp(-6 * dt); b.v = [b.v[0] + (x * 5 - b.v[0]) * g, b.v[1], b.v[2] + (z * 5 - b.v[2]) * g]; return;
  }
  for (const p of s.portals) {
    const d = sub(b.c, p.c), h = dot(d, p.n), vn = dot(b.v, p.n); if (h < 0.05 || h > 3.2 || vn > -2.2) continue;
    const t = h / -vn, x = dot(d, p.r) + dot(b.v, p.r) * t, y = dot(d, p.u) + dot(b.v, p.u) * t - (Math.abs(p.u[1]) > 0.5 ? 0.5 * T.gravity * t * t : 0), w = T.portalW / 2 - 0.3, H = T.portalH / 2 - 0.35;
    if (Math.abs(x) > w + 0.75 || Math.abs(y) > H + 0.75) continue;
    const g = (1 - Math.exp(-12 * dt)) / Math.max(t, 0.08); b.v = add(b.v, add(mul(p.r, (clamp(x, -w, w) - x) * g), mul(p.u, (clamp(y, -H, H) - y) * g))); return;
  }
}

const HULL = { min: [0, 0, 0], max: [0, 0, 0] }, inWay = (s, D) => { if (overlaps(bodyBox(s.p.e, s.p.h), D)) return true; for (const b of s.bodies) if (!b.off && overlaps(wrap(b, 1, HULL), D)) return true; return false; };
export const NEED = 0.95; // how much weight an ordinary pad wants. The empty carton isn't enough
function stepRoom(s, dt) {
  LV.pads.forEach((P, i) => {
    const q = s.pads[i], zone = P.zone, on = s.bodies.filter(b => !b.held && !b.off && overlaps(wrap(b, 0.95, HULL), zone)), me = s.p.ground && overlaps(bodyBox(s.p.e, s.p.h), zone), w = on.reduce((n, b) => n + b.m, me ? 2 : 0), down = w >= (P.need || NEED);
    for (const b of on) if (!b.upright && !(b.shoved > 0)) { const k = Math.exp(-(flatLen(b.v[0], b.v[2]) > 6 ? 16 : 9) * dt); b.v[0] *= k; b.v[2] *= k; if (b.v[1] > 0) b.v[1] *= k; } // pads are soft: things land on them and stay
    q.load = on.length ? on.sort((a, b) => b.m - a.m)[0].name : null; q.things = on; q.short = !down && w > 0;
    if (down !== q.on) { q.on = down; s.padOn = allOn(s); s.events.push({ k: down ? 'padon' : 'padoff', load: q.load, b: on[0], all: s.padOn, pad: i }); }
    q.t += clamp((down ? 1 : 0) - q.t, -dt * 8, dt * 8);
  });
  if (LV.door) { if (s.padOn) s.door = Math.min(1, s.door + dt * 1.6); else if (s.door > 0 && !inWay(s, LV.door)) s.door = Math.max(0, s.door - dt * 1.6); }
  if (LV.door2) { if (!s.padOn) { if (s.door2 === 0) s.events.push({ k: 'door2' }); s.door2 = Math.min(1, s.door2 + dt * 1.6); } else if (s.door2 > 0 && !inWay(s, LV.door2)) s.door2 = Math.max(0, s.door2 - dt * 1.6); }
  for (const r of LV.back || []) for (const b of s.bodies) { // a block stuck somewhere you can't get to it finds its own way back
    if (b.held || b.off || (b.name !== 'block' && b.name !== 'fake') || !inside(b.c, r.on) || len(b.v) > 0.6 || s.pads.some(q => q.things?.includes(b)) || (r.you && !(s.p.ground && inside(s.p.e, r.you)))) { if (b.bored?.r === r) b.bored = null; continue; }
    if (b.bored?.r !== r) b.bored = { r, t: 0 }; if ((b.bored.t += dt) < (r.after || 5)) continue; b.bored = null; s.events.push({ k: 'poof', at: [...b.c], b }); b.c = [...b.home]; b.v = [0, 2, 0]; b.w = [0, 0, 0]; b.q = viewQuat(b.homeYaw, 0); wake(b); s.events.push({ k: 'poof', at: [...b.c], b }, { k: 'say', who: b.name, mood: 'back', b });
  }
  if (LV.rides.length) stepSaws(s, dt); s.p.slam = null;
  for (let i=0; i<s.bodies.length; i++) if (s.bodies[i].touch) s.bodies[i].drop=0;
  if (LV.goal && !s.won && inside(s.p.e, LV.goal)) { s.won = true; s.events.push({ k: 'win' }); }
  if (LV.tick) LV.tick(s, dt); // the world outside has rules of its own
}
