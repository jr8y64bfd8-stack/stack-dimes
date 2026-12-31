// Solid boxes that really tumble. Each box is checked at 26 points (corners, edges, faces) against the walls and the
// other boxes, then pushed and spun by however hard those points hit.
//
// With a herd of goats around, the middle of this runs a hundred thousand times a second, so it makes no new arrays:
// contacts come out of a pool and get used over and over, and speeds change in place. The first version threw away over
// 100 MB a second, and every so often the phone had to stop and clean that up. The sums are the same, in the same order.
import { add, sub, mul, cross, len, qRot, qConj } from './sim.js';

const PTS = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) PTS.push([x, y, z]);
const GRIP = 0.55, BOUNCE = 0.28, SLOP = 0.004, abs = Math.abs;

export function makeBody(name, c, half, mass, yaw = 0) {
  const [x, y, z] = half.map(h => h * h);
  return { name, home: [...c], homeYaw: yaw, c: [...c], v: [0, 0, 0], q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], w: [0, 0, 0], half, m: mass, iI: [3 / (mass * (y + z)), 3 / (mass * (x + z)), 3 / (mass * (x + y))], rad: len(half), held: false, still: 0, sleep: false, touch: false, lost: 0, far: 0, hush: 0 };
}
export const wake = b => { b.sleep = false; b.still = 0; };
export const upness = b => 1 - 2 * (b.q[0] * b.q[0] + b.q[2] * b.q[2]);

// ---------- turning things. The answer is left in out ----------
function turn(q, x, y, z, out) {
  const a = q[0], b = q[1], c = q[2], w = q[3], tx = (b * z - c * y) * 2, ty = (c * x - a * z) * 2, tz = (a * y - b * x) * 2;
  out[0] = x + tx * w + (b * tz - c * ty); out[1] = y + ty * w + (c * tx - a * tz); out[2] = z + tz * w + (a * ty - b * tx);
}
function turnBack(q, x, y, z, out) { // the other way around
  const a = -q[0], b = -q[1], c = -q[2], w = q[3], tx = (b * z - c * y) * 2, ty = (c * x - a * z) * 2, tz = (a * y - b * x) * 2;
  out[0] = x + tx * w + (b * tz - c * ty); out[1] = y + ty * w + (c * tx - a * tz); out[2] = z + tz * w + (a * ty - b * tx);
}
const L = new Float64Array(3), P = new Float64Array(3), R = new Float64Array(3), O = new Float64Array(3), W = new Float64Array(3);

// how far the turned box reaches along a direction, and the upright box around it
const reachBy = (b, x, y, z) => { turnBack(b.q, x, y, z, L); return abs(L[0]) * b.half[0] + abs(L[1]) * b.half[1] + abs(L[2]) * b.half[2]; };
export const reach = (b, n) => reachBy(b, n[0], n[1], n[2]);
// the same, written into a box that's already there
export function wrap(b, k, into) { for (let i = 0; i < 3; i++) { const e = reachBy(b, +(i === 0), +(i === 1), +(i === 2)) * k; into.min[i] = b.c[i] - e; into.max[i] = b.c[i] + e; } return into; }
export const around = (b, k = 1) => wrap(b, k, { min: [0, 0, 0], max: [0, 0, 0], body: b });
// is any part of this wall inside the ball around the box?
// Most walls in a grid cell miss sideways. Test those axes first, then
// add the squared gaps in the original order for exact corner behavior.
export function hugs(b,k) {
  const c=b.c, lo=k.min, hi=k.max, r=b.rad;
  const x=Math.max(lo[0]-c[0],0,c[0]-hi[0]);
  if(x>=r) return false;
  const z=Math.max(lo[2]-c[2],0,c[2]-hi[2]);
  if(z>=r) return false;
  const y=Math.max(lo[1]-c[1],0,c[1]-hi[1]);
  return x*x+y*y+z*z < r*r;
}
const inBox = (p, k) => p[0] > k.min[0] && p[0] < k.max[0] && p[1] > k.min[1] && p[1] < k.max[1] && p[2] > k.min[2] && p[2] < k.max[2];

// one push from outside, like you walking into it
export function hit(b, at, j) {
  wake(b); b.v = add(b.v, mul(j, 1 / b.m)); const t = cross(sub(at, b.c), j), l = qRot(qConj(b.q), t);
  b.w = add(b.w, qRot(b.q, [l[0] * b.iI[0], l[1] * b.iI[1], l[2] * b.iI[2]])); const s = len(b.w); if (s > 14) b.w = mul(b.w, 14 / s);
}

// ---------- who touches what ----------
const pool = [], NEAR = []; let many = 0;
function contact(a, b) {
  const c = many < pool.length ? pool[many] : (pool[many] = { a: null, b: null, ra: [.5, .5, .5], rb: [.5, .5, .5], n: [.5, .5, .5], t1: [.5, .5, .5], t2: [.5, .5, .5], d: .5, jelly: null, soft: false, kn: .5, k1: .5, k2: .5, jn: .5, j1: .5, j2: .5, mu: .5, goal: .5 });
  many++; c.a = a; c.b = b; c.jelly = null; c.soft = false; return c;
}
function onWalls(b, near) { // near: how many walls are in NEAR
  for (let i = 0; i < PTS.length; i++) {
    const s = PTS[i], h = b.half; turn(b.q, s[0] * h[0], s[1] * h[1], s[2] * h[2], R); P[0] = b.c[0] + R[0]; P[1] = b.c[1] + R[1]; P[2] = b.c[2] + R[2];
    for (let j = 0; j < near; j++) {
      const k = NEAR[j]; if (!inBox(P, k)) continue; let side = 0, axis = -1, deep = 0;
      for (let ax = 0; ax < 3; ax++) for (let sg = -1; sg < 2; sg += 2) {
        if (k.soft && ax !== 1 && !(k.saw && k.max[1] - b.c[1] > -.05)) continue; // you step up onto a pad, you don't stub your toe on it
        const d = sg > 0 ? k.max[ax] - P[ax] : P[ax] - k.min[ax]; if (d > .7 || (axis >= 0 && d >= deep)) continue;
        O[0] = P[0]; O[1] = P[1]; O[2] = P[2]; O[ax] = sg > 0 ? k.max[ax] + .001 : k.min[ax] - .001; let seam = false;
        for (let m = 0; m < near; m++) if (NEAR[m] !== k && inBox(O, NEAR[m])) { seam = true; break; } if (seam) continue; // a seam, not a real face
        axis = ax; side = sg; deep = d;
      }
      if (axis < 0) continue; const c = contact(b, null); c.ra[0] = R[0]; c.ra[1] = R[1]; c.ra[2] = R[2]; c.n[0] = c.n[1] = c.n[2] = 0; c.n[axis] = side; c.d = deep; c.jelly = k.jelly ? k : null; c.soft = !!k.soft;
      b.touch = true; if (k.soft && !b.upright) b.onpad = .25;
    }
  }
}
function onEach(a, b) { // corners of a inside b
  for (let i = 0; i < PTS.length; i++) {
    const s = PTS[i], h = a.half, k = b.half; turn(a.q, s[0] * h[0], s[1] * h[1], s[2] * h[2], R);
    const x = a.c[0] + R[0] - b.c[0], y = a.c[1] + R[1] - b.c[1], z = a.c[2] + R[2] - b.c[2]; turnBack(b.q, x, y, z, L);
    if (abs(L[0]) >= k[0] || abs(L[1]) >= k[1] || abs(L[2]) >= k[2]) continue;
    let ax = 0, d = Infinity; for (let j = 0; j < 3; j++) { const g = k[j] - abs(L[j]); if (g < d) { d = g; ax = j; } }
    const g = Math.sign(L[ax]) || 1, c = contact(a, b); c.ra[0] = R[0]; c.ra[1] = R[1]; c.ra[2] = R[2]; c.rb[0] = x; c.rb[1] = y; c.rb[2] = z; turn(b.q, ax === 0 ? g : 0, ax === 1 ? g : 0, ax === 2 ? g : 0, c.n); c.d = d; a.touch = b.touch = true;
    if (a.sleep !== b.sleep) { const p = a.v[0] - b.v[0], q = a.v[1] - b.v[1], r = a.v[2] - b.v[2]; if (Math.sqrt(p * p + q * q + r * r) > .25) { wake(a); wake(b); } }
  }
}
function gather(bodies, n, walls, s) {
  many = 0; for (let i = 0; i < n; i++) { const b = bodies[i]; b.touch = false; if (b.sleep) continue; const near = walls(s, b, NEAR); if (near) onWalls(b, near); }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = bodies[i], b = bodies[j]; if (a.sleep && b.sleep) continue; const x = a.c[0] - b.c[0], radius = a.rad + b.rad;
    if (abs(x) > radius) continue;
    const y = a.c[1] - b.c[1], z = a.c[2] - b.c[2];
    if (x*x + y*y + z*z > radius*radius) continue;
    onEach(a, b); onEach(b, a);
  }
}

// ---------- pushing back ----------
// how much a twist would turn this box, left in W
function spin(b, x, y, z) { turnBack(b.q, x, y, z, L); const I = b.iI; turn(b.q, L[0] * I[0], L[1] * I[1], L[2] * I[2], W); }
// how fast the two sides come apart along a direction
function speed(c, n) {
  const a = c.a, b = c.b, r = c.ra, v = a.v, w = a.w; let x = v[0] + (w[1] * r[2] - w[2] * r[1]), y = v[1] + (w[2] * r[0] - w[0] * r[2]), z = v[2] + (w[0] * r[1] - w[1] * r[0]);
  if (b) { const e = c.rb, u = b.v, o = b.w; x -= u[0] + (o[1] * e[2] - o[2] * e[1]); y -= u[1] + (o[2] * e[0] - o[0] * e[2]); z -= u[2] + (o[0] * e[1] - o[1] * e[0]); }
  return x * n[0] + y * n[1] + z * n[2];
}
function push(c, n, j) {
  if (j === 0) return;
  const x = n[0] * j, y = n[1] * j, z = n[2] * j, a = c.a, b = c.b;
  if (!a.sleep) { const k = 1 / a.m, v = a.v, w = a.w, r = c.ra; v[0] += x * k; v[1] += y * k; v[2] += z * k; spin(a, r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x); w[0] += W[0]; w[1] += W[1]; w[2] += W[2]; }
  if (b && !b.sleep) { const k = 1 / b.m, v = b.v, w = b.w, r = c.rb; v[0] -= x * k; v[1] -= y * k; v[2] -= z * k; spin(b, r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x); w[0] -= W[0]; w[1] -= W[1]; w[2] -= W[2]; }
}
function lazy(b, r, n) { spin(b, r[1] * n[2] - r[2] * n[1], r[2] * n[0] - r[0] * n[2], r[0] * n[1] - r[1] * n[0]); return 1 / b.m + ((W[1] * r[2] - W[2] * r[1]) * n[0] + (W[2] * r[0] - W[0] * r[2]) * n[1] + (W[0] * r[1] - W[1] * r[0]) * n[2]); }
const weight = (c, n) => { let k = c.a.sleep ? 0 : lazy(c.a, c.ra, n); if (c.b && !c.b.sleep) k += lazy(c.b, c.rb, n); return k > 1e-6 ? 1 / k : 0; };

const thud = (b, vn, events) => { if (b && b.hush <= 0 && !b.held) { b.hush = .12; events.push({ k: 'thud', v: -vn, who: b.name, b, at: [...b.c] }); } };
// settle all the contacts for one slice of time, then move everything. n: how many of the bodies count.
// walls(s, b, out) writes every solid thing close to a box into out and says how many there are
export function moveBodies(bodies, n, walls, s, dt, events) {
  gather(bodies, n, walls, s);
  for (let i = 0; i < many; i++) {
    const c = pool[i], m = c.n, t = c.t1, u = c.t2, vn = speed(c, m), up = abs(m[1]) < .7 ? 1 : 0, x = 1 - up; // t and u: the two ways it can slide
    t[0] = m[1] * 0 - m[2] * up; t[1] = m[2] * x - m[0] * 0; t[2] = m[0] * up - m[1] * x; const k = 1 / (len(t) || 1); t[0] *= k; t[1] *= k; t[2] *= k; u[0] = m[1] * t[2] - m[2] * t[1]; u[1] = m[2] * t[0] - m[0] * t[2]; u[2] = m[0] * t[1] - m[1] * t[0];
    c.kn = weight(c, m); c.k1 = weight(c, t); c.k2 = weight(c, u); c.jn = 0; c.j1 = 0; c.j2 = 0;
    c.mu = Math.min(c.a.grip ?? GRIP, c.b ? c.b.grip ?? GRIP : GRIP); if (c.jelly && vn < -1.5 && c.a.hush <= 0) { events.push({ k: 'boing', v: -vn, box: c.jelly, who: c.a.name, b: c.a }); c.a.hush = .12; }
    c.goal = Math.max(vn < -1.2 ? -vn * (c.jelly ? .9 : c.soft ? 0 : BOUNCE) : 0, Math.min(3, Math.max(0, c.d - SLOP) * .2 / dt));
    if (vn < -2.2 && c.b) {
      if (c.a.it?.cargo==='cone') c.a.struck=c.b;
      if (c.b.it?.cargo==='cone') c.b.struck=c.a;
    }
    if (vn < -2.2) { thud(c.a, vn, events); thud(c.b, vn, events); }
  }
  for (let it = 0; it < 8; it++) for (let i = 0; i < many; i++) {
    const c = pool[i]; let d = (c.goal - speed(c, c.n)) * c.kn, o = c.jn; c.jn = Math.max(0, o + d); push(c, c.n, c.jn - o); const cap = c.mu * c.jn;
    d = -speed(c, c.t1) * c.k1; o = c.j1; c.j1 = Math.max(-cap, Math.min(cap, o + d)); push(c, c.t1, c.j1 - o);
    d = -speed(c, c.t2) * c.k2; o = c.j2; c.j2 = Math.max(-cap, Math.min(cap, o + d)); push(c, c.t2, c.j2 - o);
  }
  for (let i = 0; i < n; i++) {
    const b = bodies[i], v = b.v, w = b.w, q = b.q; b.hush -= dt; if (b.sleep) continue;
    if (b.onpad > 0) { b.onpad -= dt; if (!(b.shoved > 0)) { const k = Math.exp(-7 * dt); w[0] *= k; w[1] *= k; w[2] *= k; v[0] *= k; v[2] *= k; } }
    let k = Math.exp(-(b.touch && b.grip === undefined ? 2.2 : .35) * dt); w[0] *= k; w[1] *= k; w[2] *= k; const l = len(w); if (l > 16) { k = 16 / l; w[0] *= k; w[1] *= k; w[2] *= k; }
    b.c[0] += v[0] * dt; b.c[1] += v[1] * dt; b.c[2] += v[2] * dt;
    const x = w[0] * dt / 2, y = w[1] * dt / 2, z = w[2] * dt / 2, a = q[0], e = q[1], f = q[2], g = q[3], q0 = a + (0 * a + x * g + y * f - z * e), q1 = e + (0 * e - x * f + y * g + z * a), q2 = f + (0 * f + x * e - y * a + z * g), q3 = g + (0 * g - x * a - y * e - z * f), r = Math.sqrt(q0 * q0 + q1 * q1 + q2 * q2 + q3 * q3); q[0] = q0 / r; q[1] = q1 / r; q[2] = q2 / r; q[3] = q3 / r;
    if (b.touch && !b.held && len(v) < .09 && len(w) < .2) { if ((b.still += dt) > .45) { b.sleep = true; v[0] = v[1] = v[2] = 0; w[0] = w[1] = w[2] = 0; } } else b.still = 0;
  }
}
