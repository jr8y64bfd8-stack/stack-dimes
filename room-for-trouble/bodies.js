// One Room Test: solid boxes that really tumble. Each box is checked at 26 points
// (corners, edges, faces) against the walls and the other boxes, then pushed and spun
// by however hard those points hit.
import { add, sub, mul, dot, cross, len, qMul, qRot, qConj } from './sim.js';

const PTS = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) PTS.push([x, y, z]);
const GRIP = 0.55, BOUNCE = 0.28, SLOP = 0.004;

export function makeBody(name, c, half, mass, yaw = 0) {
  const [x, y, z] = half.map(h => h * h);
  return { name, home: [...c], homeYaw: yaw, c: [...c], v: [0, 0, 0], q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], w: [0, 0, 0], half, m: mass, iI: [3 / (mass * (y + z)), 3 / (mass * (x + z)), 3 / (mass * (x + y))], rad: len(half), held: false, still: 0, sleep: false, touch: false, lost: 0, far: 0, hush: 0 };
}
export const wake = b => { b.sleep = false; b.still = 0; };
export const upness = b => 1 - 2 * (b.q[0] * b.q[0] + b.q[2] * b.q[2]);
// how far the turned box reaches along a direction, and the upright box around it
export const reach = (b, n) => { const l = qRot(qConj(b.q), n); return Math.abs(l[0]) * b.half[0] + Math.abs(l[1]) * b.half[1] + Math.abs(l[2]) * b.half[2]; };
export const around = (b, k = 1) => { const e = [reach(b, [1, 0, 0]) * k, reach(b, [0, 1, 0]) * k, reach(b, [0, 0, 1]) * k]; return { min: sub(b.c, e), max: add(b.c, e), body: b }; };
const spin = (b, t) => { const l = qRot(qConj(b.q), t); return qRot(b.q, [l[0] * b.iI[0], l[1] * b.iI[1], l[2] * b.iI[2]]); };
export function hit(b, at, j) { wake(b); b.v = add(b.v, mul(j, 1 / b.m)); b.w = add(b.w, spin(b, cross(sub(at, b.c), j))); const l = len(b.w); if (l > 14) b.w = mul(b.w, 14 / l); }
const inBox = (p, k) => p[0] > k.min[0] && p[0] < k.max[0] && p[1] > k.min[1] && p[1] < k.max[1] && p[2] > k.min[2] && p[2] < k.max[2];

function gather(bodies, listFor) {
  const out = [];
  for (const b of bodies) {
    b.touch = false; if (b.sleep) continue;
    const near = listFor(b).filter(k => { let d = 0; for (let i = 0; i < 3; i++) { const g = Math.max(k.min[i] - b.c[i], 0, b.c[i] - k.max[i]); d += g * g; } return d < b.rad * b.rad; });
    if (!near.length) continue;
    for (const s of PTS) {
      const r = qRot(b.q, [s[0] * b.half[0], s[1] * b.half[1], s[2] * b.half[2]]), p = add(b.c, r);
      for (const k of near) {
        if (!inBox(p, k)) continue; let best = null;
        for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
          if (k.soft && ax !== 1 && !(k.saw && k.max[1] - b.c[1] > -.05)) continue; // you step up onto a pad, you don't stub your toe on it
          const d = sg > 0 ? k.max[ax] - p[ax] : p[ax] - k.min[ax]; if (d > .7 || (best && d >= best.d)) continue;
          const o = [...p]; o[ax] = sg > 0 ? k.max[ax] + .001 : k.min[ax] - .001; if (near.some(m => m !== k && inBox(o, m))) continue; // a seam, not a real face
          const n = [0, 0, 0]; n[ax] = sg; best = { d, n };
        }
        if (best) { out.push({ a: b, b: null, ra: r, n: best.n, d: best.d, jelly: k.jelly && k, soft: k.soft }); b.touch = true; if (k.soft && !b.upright) b.onpad = .25; }
      }
    }
  }
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const A = bodies[i], B = bodies[j]; if ((A.sleep && B.sleep) || len(sub(A.c, B.c)) > A.rad + B.rad) continue;
    for (const [a, b] of [[A, B], [B, A]]) for (const s of PTS) {
      const r = qRot(a.q, [s[0] * a.half[0], s[1] * a.half[1], s[2] * a.half[2]]), p = add(a.c, r), l = qRot(qConj(b.q), sub(p, b.c));
      if (Math.abs(l[0]) >= b.half[0] || Math.abs(l[1]) >= b.half[1] || Math.abs(l[2]) >= b.half[2]) continue;
      let ax = 0, d = Infinity; for (let k = 0; k < 3; k++) { const g = b.half[k] - Math.abs(l[k]); if (g < d) { d = g; ax = k; } }
      const n = [0, 0, 0]; n[ax] = Math.sign(l[ax]) || 1; out.push({ a, b, ra: r, rb: sub(p, b.c), n: qRot(b.q, n), d }); a.touch = b.touch = true;
      if (a.sleep !== b.sleep && len(sub(a.v, b.v)) > .25) { wake(a); wake(b); }
    }
  }
  return out;
}
const relVel = c => { let v = add(c.a.v, cross(c.a.w, c.ra)); if (c.b) v = sub(v, add(c.b.v, cross(c.b.w, c.rb))); return v; };
const push = (c, j) => {
  if (!c.a.sleep) { c.a.v = add(c.a.v, mul(j, 1 / c.a.m)); c.a.w = add(c.a.w, spin(c.a, cross(c.ra, j))); }
  if (c.b && !c.b.sleep) { c.b.v = sub(c.b.v, mul(j, 1 / c.b.m)); c.b.w = sub(c.b.w, spin(c.b, cross(c.rb, j))); }
};
const weight = (c, n) => { let k = c.a.sleep ? 0 : 1 / c.a.m + dot(cross(spin(c.a, cross(c.ra, n)), c.ra), n); if (c.b && !c.b.sleep) k += 1 / c.b.m + dot(cross(spin(c.b, cross(c.rb, n)), c.rb), n); return k > 1e-6 ? 1 / k : 0; };

// settle all the contacts for one slice of time, then move everything
export function moveBodies(bodies, listFor, dt, events) {
  const cs = gather(bodies, listFor);
  for (const c of cs) {
    const v = relVel(c), vn = dot(v, c.n), t = Math.abs(c.n[1]) < .7 ? [0, 1, 0] : [1, 0, 0]; c.t1 = cross(c.n, t); const l = len(c.t1) || 1; c.t1 = mul(c.t1, 1 / l); c.t2 = cross(c.n, c.t1);
    c.kn = weight(c, c.n); c.k1 = weight(c, c.t1); c.k2 = weight(c, c.t2); c.jn = c.j1 = c.j2 = 0;
    c.mu = Math.min(c.a.grip ?? GRIP, c.b ? c.b.grip ?? GRIP : GRIP); if (c.jelly && vn < -1.5 && c.a.hush <= 0) { events.push({ k: 'boing', v: -vn, box: c.jelly, who: c.a.name, b: c.a }); c.a.hush = .12; }
    c.goal = Math.max(vn < -1.2 ? -vn * (c.jelly ? .9 : c.soft ? 0 : BOUNCE) : 0, Math.min(3, Math.max(0, c.d - SLOP) * .2 / dt));
    if (vn < -2.2) for (const b of [c.a, c.b]) if (b && b.hush <= 0 && !b.held) { b.hush = .12; events.push({ k: 'thud', v: -vn, who: b.name, b, at: [...b.c] }); }
  }
  for (let it = 0; it < 8; it++) for (const c of cs) {
    let d = (c.goal - dot(relVel(c), c.n)) * c.kn, o = c.jn; c.jn = Math.max(0, o + d); push(c, mul(c.n, c.jn - o)); const cap = c.mu * c.jn;
    d = -dot(relVel(c), c.t1) * c.k1; o = c.j1; c.j1 = Math.max(-cap, Math.min(cap, o + d)); push(c, mul(c.t1, c.j1 - o));
    d = -dot(relVel(c), c.t2) * c.k2; o = c.j2; c.j2 = Math.max(-cap, Math.min(cap, o + d)); push(c, mul(c.t2, c.j2 - o));
  }
  for (const b of bodies) {
    b.hush -= dt; if (b.sleep) continue;
    if (b.onpad > 0) { b.onpad -= dt; if (!(b.shoved > 0)) { b.w = mul(b.w, Math.exp(-7 * dt)); const k = Math.exp(-7 * dt); b.v = [b.v[0] * k, b.v[1], b.v[2] * k]; } }
    b.w = mul(b.w, Math.exp(-(b.touch && b.grip === undefined ? 2.2 : .35) * dt)); const l = len(b.w); if (l > 16) b.w = mul(b.w, 16 / l);
    b.c = add(b.c, mul(b.v, dt)); const h = qMul([b.w[0] * dt / 2, b.w[1] * dt / 2, b.w[2] * dt / 2, 0], b.q), q = b.q.map((x, i) => x + h[i]), n = Math.hypot(...q); b.q = q.map(x => x / n);
    if (b.touch && !b.held && len(b.v) < .09 && len(b.w) < .2) { if ((b.still += dt) > .45) { b.sleep = true; b.v = [0, 0, 0]; b.w = [0, 0, 0]; } } else b.still = 0;
  }
}
