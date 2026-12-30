// Room for Trouble: what goes on at the newer places outside. The express you can ride, the ducks who judge your dive, the Car Wash
// you can climb, the two hoops, and Kevin from Escalators. Where it all stands is in world.js, how the train moves in express.js.
// No drawing and no sounds: this only says what happened. (world.js and this file use each other, so nothing here may run before both are loaded)
import { add, sub, mul, len, inside, rayBox, thrown, tumble, T } from './sim.js';
import { POOL, DUCKS, NETS, RIM, NEST, FOOT, HALT, LIFT, feat, say, zones } from './world.js';
import { LAP, SPEED, CAR, middle, cars } from './express.js';
import { wake } from './bodies.js';
import { windUp } from './toys.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, SPLASH = 6;
export const fresh = () => ({ lap: 0, clack: 0, told: new Set(), guide: 2, dive: null, poked: null, climb: null, score: 0, kevin: 'lost', fix: 0, lift: 0 });
// the second time you come outside, Kevin is still standing next to what he fixed
export function settle(s) { const b = kevinOf(s); if (b && s.out.feats.has('kevin')) { s.out.kevin = 'done'; park(b); } }
export const kevinOf = s => s.bodies.find(b => b.name === 'kevin'), park = b => { b.off = b.nograb = true; b.c = [...HALT]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.q = [0, Math.sin(-.9), 0, Math.cos(-.9)]; };

const MOUTH = { get c() { const [x, y, z, h] = DUCKS[2]; return [x, y + h, z]; } }; // only the small one ever says anything
// ---------- three ducks. v: how hard you hit. The little one has never been happy, except once. (Floatie wears a duck, so he could fall in asleep) ----------
export function judge(v, dice = Math.random) {
  if (v >= 34) return [10, 10, 10]; const a = Math.min(9, 1 + Math.floor(clamp((v - 5) / 29, 0, 1) * 9)), b = clamp(a + (dice() < .5 ? 1 : 0) - (dice() < .3 ? 1 : 0), 1, 9);
  return [a, b, Math.max(0, a - 2 - (dice() < .4 ? 1 : 0))];
}
export const CARD = .55, NEXT = .36, HOLD = 6; // when the first card goes up, how long until the next one, and when they come down again
function pool(s, dt) {
  const o = s.out, d = o.dive; for (const e of s.events) if (e.k === 'boing' && e.box === POOL && !e.seen) { e.seen = true; if (e.v < SPLASH || (o.dive && o.dive.t < 3.4)) continue; o.dive = { t: 0, v: e.v, who: e.who, marks: e.who === 'floatie' ? [10, 10, 10] : judge(e.v), up: 0 }; s.events.push({ k: 'splash', v: e.v, who: e.who, at: e.who === 'you' ? [s.p.e[0], POOL.max[1], s.p.e[2]] : [e.b.c[0], POOL.max[1], e.b.c[2]] }); }
  if (!d || d !== o.dive) return; d.t += dt; while (d.up < 3 && d.t > CARD + d.up * NEXT) { s.events.push({ k: 'mark', i: d.up, n: d.marks[d.up] }); d.up++; }
  if (d.up === 3 && !d.said && d.t > CARD + NEXT * 3) { d.said = true; const sum = d.marks.reduce((a, b) => a + b, 0); say(s, 'duck', d.who === 'floatie' ? 'floatie' : sum === 30 ? 'ten' : sum > 19 ? 'high' : sum > 10 ? 'mid' : 'low', MOUTH); if (sum === 30 && d.who === 'you') feat(s, 'tens'); } if (d.t > HOLD) o.dive = null;
}

// shoot a duck and it squeaks. They don't like it
export function duckShot(s, o, d, far) { DUCKS.forEach(([x, y, z, h], i) => { const r = h * .36, hit = rayBox(o, d, { min: [x - r, y, z - r], max: [x + r, y + h, z + r] }); if (!hit || hit.t > far + .2) return; s.events.push({ k: 'squeak', i }); s.out.poked = { i, n: (s.out.poked?.n || 0) + 1 }; if (!s.out.dive) say(s, 'duck', 'shot', MOUTH); }); }

// ---------- hoops ----------
function nets(s) {
  const o = s.out, through = (a, b, c) => { if (a[1] < c[1] || b[1] >= c[1] || a[1] - b[1] > 3) return false; const k = (a[1] - c[1]) / (a[1] - b[1]); return Math.abs(a[0] + (b[0] - a[0]) * k - c[0]) < RIM && Math.abs(a[2] + (b[2] - a[2]) * k - c[2]) < RIM; };
  for (let i=0; i<s.bodies.length; i++) { const b = s.bodies[i], a = b.net; if (a && !b.off && a[1] > b.c[1] && a[1] >= NETS[0].c[1]) for (const n of NETS) if (through(a, b.c, n.c) && s.time > (b.swish || 0)) { b.swish = s.time + 1; o.score += n.hi ? 10 : 2; s.events.push({ k: 'swish', hi: n.hi, at: n.c, b, score: o.score }); if (!b.upright) feat(s, n.hi ? 'sky' : 'dunk'); } if (!a) b.net = [...b.c]; else { a[0] = b.c[0]; a[1] = b.c[1]; a[2] = b.c[2]; } }
  const f = [s.p.e[0], s.p.e[1] - s.p.h, s.p.e[2]]; if (o.feet) for (const n of NETS) if (through(o.feet, f, n.c)) s.events.push({ k: 'swish', hi: n.hi, at: n.c, you: true, score: o.score }); o.feet = f;
}

// ---------- the Car Wash: from the ground to the top, without a door ----------
function climb(s) {
  const o = s.out, p = s.p; if (s.on || !p.ground) { if (s.on) o.climb = null; return; } const y = p.e[1] - p.h;
  if (y > 2.8 && y < 3.6 && p.e[0] > -104 && p.e[0] < -64 && p.e[2] > -131 && p.e[2] < -101) o.climb = { trips: s.trips, falls: s.falls || 0 };
  else if (o.climb && inside(p.e, NEST)) { if (s.trips === o.climb.trips && (s.falls || 0) === o.climb.falls) feat(s, 'dry'); o.climb = null; }
}

// ---------- the express ----------
// The conductor stores cases on the roof. At the next bend the entire
// luggage rack tips sideways, even if its owner got off long ago.
const drops=[
  [[108,10,106],[110,-7.7,54]],
  [[-108,35.6,-124],[-85,3.3,-113]]
];
function luggage(s,bags) {
  const train=cars(s.time);
  for(const [b,ticket] of bags){
    if(b.held || b.off || !b.pin){
      b.pin=false;
      bags.delete(b);
      continue;
    }
    const q=train[ticket.i];
    b.c=add(add(q.c,mul(q.x,CAR.roof+.36)),mul(q.f,ticket.x));
    if(s.time<ticket.after) continue;
    for(const [bend,to] of drops){
      if(len(sub(q.c,bend))>2) continue;
      b.pin=false;
      wake(b);
      b.v=throwTo(b.c,to,4);
      b.w=[4,2,7];
      bags.delete(b);
      windUp(s,b);
      s.events.push({k:'kickup',at:[...b.c],n:1});
      break;
    }
  }
}
function train(s, dt) {
  const o = s.out, p = s.p; if (!s.on) { o.lap = 0; if (o.told.size && (o.off = (o.off || 0) + dt) > 6) o.told.clear(); } else {
    o.off = 0; o.lap += SPEED * dt; if ((o.clack += SPEED * dt) > (CAR.long + CAR.gap) / 2) { o.clack = 0; s.events.push({ k: 'clack' }); } if (o.lap >= LAP) feat(s, 'ride');
    let best = null, d = 78; if ((o.guide -= dt) <= 0) for (const z of zones) { if (o.told.has(z.name) || z.box.max[1] - z.box.min[1] < 25) continue; const l = Math.hypot(p.e[0] - (z.box.min[0] + z.box.max[0]) / 2, p.e[2] - (z.box.min[2] + z.box.max[2]) / 2); if (l < d) { d = l; best = z; } } if (best) { o.told.add(best.name); o.guide = 4.8; s.events.push({ k: 'tour', name: best.name }); }
  }
  if(o.bags?.size) luggage(s,o.bags);
  // whatever lies on the track gets a lift
  const m = middle(s.time).c; for (let i=0; i<s.bodies.length; i++) { const b = s.bodies[i]; if (b.off || b.held || b.idle || o.bags?.has(b) || Math.abs(b.c[0] - m[0]) + Math.abs(b.c[2] - m[2]) > 80) continue; for (const q of cars(s.time)) { const a = b.c[0] - q.c[0], u = b.c[1] - q.c[1], c = b.c[2] - q.c[2]; if (a * a + u * u + c * c > 64) continue; const x = a * q.f[0] + u * q.f[1] + c * q.f[2], y = a * q.x[0] + u * q.x[1] + c * q.x[2], z = a * q.z[0] + c * q.z[2]; if (Math.abs(x) > CAR.long / 2 + .3 || Math.abs(z) > CAR.half + .2 || y < CAR.low - .3 || y > CAR.roof + .32) continue;
    if(b.it?.cargo==='case' && s.rope?.body!==b) {
      (o.bags ??= new Map()).set(b,{i:cars(s.time).indexOf(q),x:clamp(x,-5,5),after:s.time+1});
      b.pin=b.sleep=true;
      s.toys?.delete(b);
      o.club.throws.delete(b);
      b.v=[0,0,0]; b.w=[0,0,0];
      s.events.push({k:'clack'});
      break;
    }
    b.v = add(mul(q.f, SPEED * 1.1), [0, 8, 0]); wake(b); s.events.push({ k: 'thud', v: 1, who: b.name, b }); break; } }
}

// ---------- Kevin from Escalators. He has been five minutes away for 47 years ----------
const JOB = 2.8; // how long the job takes him, once he's there
export const throwTo = (from, to, over = 6) => { const top = Math.max(from[1], to[1]) + over, vy = Math.sqrt(2 * T.gravity * (top - from[1])), t = (vy + Math.sqrt(2 * T.gravity * (top - to[1]))) / T.gravity; return [(to[0] - from[0]) / t, vy, (to[2] - from[2]) / t]; };
function kevin(s, dt) {
  const o = s.out, b = kevinOf(s), p = s.p; if (!b) return;
  if (o.kevin === 'lost' || o.kevin === 'free') {
    if (b.held) o.kevin = 'free'; if (!b.held && inside(b.c, FOOT) && (b.touch || b.sleep)) { o.kevin = 'fix'; o.fix = 0; b.off = b.nograb = true; b.v = [0, 0, 0]; b.q = [0, 1, 0, 0]; say(s, 'kevin', 'fix', b); }
    else if ((o.hum = (o.hum ?? 1) - dt) <= 0) { o.hum = 13 + Math.random() * 9; if (!b.held && len(sub(b.c, p.e)) < 9) say(s, 'kevin', o.kevin === 'lost' ? 'wait' : 'near', b); }
  } else if (o.kevin === 'fix') { const was = o.fix; o.fix += dt; if ((was / .4 | 0) !== (o.fix / .4 | 0)) s.events.push({ k: 'wrench', at: [...b.c] }); if (o.fix > JOB) { o.kevin = 'done'; park(b); s.events.push({ k: 'poof', at: [...HALT], b }); feat(s, 'kevin'); say(s, 'kevin', 'done', b); } }
  // it works. It may be a little fast
  if (o.kevin !== 'done') return; const step = q => Math.abs(q[0] - LIFT[0]) < 1.3 && q[2] > -15.3 && q[2] < -8 && q[1] < -5; o.lift -= dt;
  if (p.ground && step(p.e) && o.lift < -1.5) o.lift = .45; else if (o.lift > 0 && o.lift - dt <= 0 && step(p.e)) { p.v = throwTo([p.e[0], p.e[1] - p.h, p.e[2]], LIFT); p.ground = false; p.air = 1; thrown(p); p.e[1] += .06; s.events.push({ k: 'lift', v: len(p.v) }); tumble(s, 1.1, [1, 0, 0]); if (!o.sped) { o.sped = true; say(s, 'kevin', 'fast', b); } }
  for (const q of s.bodies) if (!q.off && !q.held && (q.touch || q.sleep) && step(q.c)) { q.v = throwTo(q.c, LIFT); wake(q); s.events.push({ k: 'lift', v: 20, b: q }); }
}

export function play(s, dt) { train(s, dt); pool(s, dt); nets(s); climb(s); kevin(s, dt); }
