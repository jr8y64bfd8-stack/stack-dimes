// The troublemakers. Each one is a box in the physics with a mind of its own.
import { LV, add, sub, mul, dot, len, flatLen, norm, qRot, look, bodyBox, tumble, thrown, watched, inside } from './sim.js';
import { makeBody, upness, hit, around, wake } from './bodies.js';

const say = (s, who, mood, b) => s.events.push({ k: 'say', who, mood, b });
const turn = (b, dir) => { b.face = Math.atan2(-dir[0], -dir[2]); };
const flat = (a, b) => { const d = sub(b, a); return [d[0], 0, d[2]]; };
const clear = (s, a, b) => { const d = sub(b, a), l = len(d); return l < .05 || !look(s, a, mul(d, 1 / l), l - .05); };

export function makeActor(kind, at, yaw = 0, run = null) {
  if (kind === 'flop') return { kind, at, run, mode: 'idle', t: 0, cool: 0, hit: 0, dir: [0, 0, 1], look: 0 };
  const b = kind === 'tiny' ? makeBody('tiny', at, [.5, .85, .4], 6, yaw) : kind === 'goat' ? makeBody('goat', at, [.25, .5, .46], 2, yaw) : kind === 'fake' ? makeBody('fake', at, [.3, .3, .3], 1, yaw) : makeBody('cat', at, [.18, .31, .24], .8, yaw);
  b.face = yaw; b.want = [0, 0, 0]; if (kind === 'fake') return { kind, b, mode: 'still', t: 0, unseen: 0, seen: true, look: 0, cool: 0, post: [...at] };
  b.upright = true; b.nograb = true; if (kind !== 'goat') b.grip = .12;
  return { kind, b, mode: 'idle', t: 1.2, look: 0, n: 0, dir: [0, 0, 0], seen: 0, post: [...at], postYaw: yaw, cool: 0, trips: 0, air: 0 };
}
const MINDS = { goat, cat, flop, tiny, fake };
export const stepActors = (s, dt) => { for (const a of s.actors) { if (a.b ? a.b.idle : LV.wide && len(sub(a.at, s.p.e)) > 60) continue; a.t -= dt; MINDS[a.kind](s, a, dt); if (LV.bars && (a.kind === 'goat' || a.kind === 'cat')) over(a.b); } };
// in the middle of a jump a fence doesn't stop her (solidsNear). Neither does one she got dropped onto
const onFence = b => { const k = around(b, b.leap ? 1.02 : .8); return LV.bars.some(f => f.look === 'fence' && [0, 1, 2].every(i => k.min[i] < f.max[i] && k.max[i] > f.min[i])); }, over = b => { if (b.leap ? b.touch && !onFence(b) : onFence(b)) b.leap = !b.leap; };

// ---------- Gertie ----------
export const FAINT = 10, SCARE = 3.5;
export function scare(s, p) { // a portal just opened at p
  for (const a of s.actors) if (a.kind === 'goat' && a.mode !== 'out' && len(sub(a.b.c, p.c)) < SCARE && clear(s, add(p.c, mul(p.n, .3)), a.b.c)) {
    a.mode = 'out'; a.t = LV.faint || FAINT; const b = a.b; b.upright = false; b.nograb = false; b.want = [0, 0, 0]; wake(b); const side = qRot(b.q, [Math.random() < .5 ? 1 : -1, 0, 0]);
    b.v = add(mul(b.v, .3), [0, 2.6, 0]); b.w = add([0, 0, 0], mul(qRot(b.q, [0, 0, 1]), (dot(side, [1, 0, 0]) >= 0 ? 1 : -1) * 3.4)); 
    // She goes down toward the nearest scale. If that keeps missing, she starts to aim.
    a.faints = (a.faints || 0) + 1; const near = LV.wide ? null : LV.pads.map(q => [(q.min[0] + q.max[0]) / 2 - b.c[0], 0, (q.min[2] + q.max[2]) / 2 - b.c[2]]).filter((to, i) => !s.pads[i].on).sort((u, v) => len(u) - len(v))[0];
    if (near && len(near) < (a.faints > 2 ? 3.4 : 1.7)) { b.v[0] = near[0] * 2.1; b.v[2] = near[2] * 2.1; }
    s.events.push({ k: 'faint' }); say(s, 'goat', 'faint', a.b);
  }
}
// a fence (levels.js) right in front of her: goats jump. So she's never stuck on the wrong side of one, and neither are you
const fenced = (c, d) => (LV.bars || []).some(f => { if (f.look !== 'fence' || f.max[1] < c[1] - .4 || f.min[1] > c[1]) return false; let near = 0, far = 1.6; for (const i of [0, 2]) { const lo = f.min[i] - c[i], hi = f.max[i] - c[i]; if (Math.abs(d[i]) < 1e-4) { if (lo > .25 || hi < -.25) return false; continue; } const p = lo / d[i], q = hi / d[i]; near = Math.max(near, Math.min(p, q)); far = Math.min(far, Math.max(p, q)); } return near < far; });
function goat(s, a, dt) {
  const b = a.b, to = flat(b.c, s.p.e), far = len(to), sees = far < 11 && Math.abs(s.p.e[1] - 1 - b.c[1]) < 2.2 && clear(s, add(b.c, [0, .35, 0]), add(s.p.e, [0, -.5, 0]));
  if (a.mode === 'out') {
    if (a.t < 1.4 && !a.warned) { a.warned = true; s.events.push({ k: 'twitch' }); }
    if (!b.held && b.touch && a.t > (LV.faint || FAINT) - 2.6 && upness(b) > .9 && len(b.v) < .5 && len(b.w) < .8) { wake(b); b.v[1] = 2.2; b.w = mul(qRot(b.q, [0, 0, 1]), Math.random() < .5 ? 4 : -4); } // came down on all four feet: over she goes anyway
    if (a.t <= 0) { a.warned = false; a.mode = 'idle'; a.t = 1.3; b.upright = true; b.nograb = true; b.face = Math.atan2(-to[0], -to[2]); wake(b); b.v[1] = Math.max(b.v[1], 2.4); say(s, 'goat', 'wake', a.b); s.events.push({ k: 'bleat' }); if (s.held === b) { b.held = false; s.held = null; butt(s, a, norm(to), .6); } }
    return;
  }
  if (s.out && (s.time-s.out.arrivedAt<4.5 || s.time<s.out.goatsWait || s.crossing) && far<14) {
    a.mode='idle'; a.t=.35; a.n=0;
    b.want=b.want || [0,0,0];
    b.want[0]=b.want[2]=0;
    turn(b,to);
    return;
  }
  if (a.mode === 'idle') {
    if (a.n-- <= 0) { a.n = 90 + Math.random() * 160; const r = Math.random() * 6.3; a.dir = Math.random() < .55 ? [0, 0, 0] : [Math.sin(r) * 1.1, 0, Math.cos(r) * 1.1];
      if (b.c[1] > a.post[1] + 1.2 && s.p.e[1] < b.c[1] && len(flat(b.c, a.post)) > .5) a.dir = mul(norm(flat(b.c, a.post)), 2.4); } // she followed you up somewhere and you left: hop back down
    b.want = a.dir; if (len(a.dir) > .1) turn(b, a.dir);
    if (sees && a.t <= 0) { a.mode = 'paw'; a.t = .85; say(s, 'goat', 'spot', a.b); s.events.push({ k: 'bleat' }); }
  } else if (a.mode === 'paw') { b.want = [0, 0, 0]; turn(b, to); if (a.t <= 0) { a.mode = 'charge'; a.t = 1.5; a.dir = mul(norm(to), 7.4); a.still = 0; } }
  else if (a.mode === 'charge') {
    b.want = a.dir; turn(b, a.dir); if (b.touch && fenced(b.c, norm(a.dir))) { b.leap = true; b.touch = false; b.v = [a.dir[0], 6.4, a.dir[2]]; wake(b); s.events.push({ k: 'hop' }); } const sp = flatLen(b.v[0], b.v[2]); a.still = sp < 2.4 && a.t < 1.2 ? a.still + dt : 0;
    const me = bodyBox(s.p.e, s.p.h), it = around(b, 1.2), close = me.min[0] < it.max[0] && me.max[0] > it.min[0] && me.min[1] < it.max[1] && me.max[1] > it.min[1] && me.min[2] < it.max[2] && me.max[2] > it.min[2];
    if (close || (far < 1.05 && Math.abs(s.p.e[1] - 1 - b.c[1]) < 1.3)) { butt(s, a, norm(a.dir), 1); a.mode = 'idle'; a.t = 1.9; a.dir = [0, 0, 0]; a.n = 200; }
    else if (a.still > .12) { a.mode = 'dizzy'; a.t = 1.6; b.want = [0, 0, 0]; b.v = mul(a.dir, -.35); b.v[1] = 2; s.events.push({ k: 'bonk', who: 'goat' }); say(s, 'goat', 'wall', a.b); }
    else if (a.t <= 0) { a.mode = 'idle'; a.t = .7; a.dir = [0, 0, 0]; a.n = 60; }
  } else if (a.mode === 'dizzy') { b.want = [0, 0, 0]; if (a.t <= 0) { a.mode = 'idle'; a.t = .5; } }
}
function butt(s, a, d, k) { s.p.v = [d[0] * 9.5 * k, 5.2 * k, d[2] * 9.5 * k]; s.p.ground = false; s.p.air = 1; thrown(s.p); if (k > .8) tumble(s, .8, [1, 0, 0]); s.butts = (s.butts || 0) + 1; s.events.push({ k: 'butt' }); say(s, 'goat', 'hit', a.b); if (s.held && s.held !== a.b) { const h = s.held; h.held = false; s.held = null; h.v = [d[0] * 5, 4, d[2] * 5]; wake(h); s.events.push({ k: 'drop', who: h.name }); } }

// ---------- Duchess ----------
function cat(s, a, dt) {
  const b = a.b, box = s.bodies.find(o => o.name === 'carton'), cubes = s.bodies.filter(o => o.name === 'block' || o.name === 'fake'), onPad = o => s.pads.some(q => q.things?.includes(o)), block = a.mode === 'push' || a.mode === 'stalk' ? a.prey : (a.prey = cubes.find(o => onPad(o) && len(flat(b.c, o.c)) < 12) || cubes[0]);
  if (a.mode === 'box') {
    b.c = add(box.c, [0, .1, 0]); b.v = [0, 0, 0]; if (upness(box) < .55 || (!box.held && len(box.v) > 9)) { a.mode = 'idle'; a.t = 2.4; b.off = false; box.m = .3; box.full = false; b.c = add(box.c, [0, .75, 0]); b.v = [0, 3, 0]; wake(b); say(s, 'cat', 'out'); s.events.push({ k: 'meow' }); } return;
  }
  const fits = box && !box.held && box.sleep && upness(box) > .8 && len(flat(b.c, box.c)) < 9 && Math.abs(box.c[1] - b.c[1]) < 1.3 && clear(s, add(b.c, [0, .25, 0]), add(box.c, [0, .5, 0]));
  const tempt = block && !block.held && onPad(block) && len(block.v) < .3 && clear(s, add(b.c, [0, .3, 0]), add(block.c, [0, .45, 0]));
  if (fits && a.mode !== 'hop') { a.mode = 'tobox'; }
  if (a.mode === 'tobox') { if (!fits) { a.mode = 'idle'; a.t = .5; } else if (go(b, box.c, 2.6, .78, a, dt)) { a.mode = 'hop'; a.t = .34; a.from = [...b.c]; b.off = true; s.events.push({ k: 'hop' }); } return; }
  if (a.mode === 'hop') { const k = 1 - Math.max(0, a.t) / .34; b.c = add(add(mul(a.from, 1 - k), mul(add(box.c, [0, .1, 0]), k)), [0, Math.sin(k * Math.PI) * .7, 0]); if (a.t <= 0) { a.mode = 'box'; box.m = 1.2; box.full = true; wake(box); say(s, 'cat', 'box'); s.events.push({ k: 'purr' }); } return; }
  if (a.mode === 'idle') { b.want = [0, 0, 0]; const d = tempt ? flat(b.c, block.c) : flat(b.c, s.p.e); if (len(d) > .4) turn(b, d); if (tempt && a.t <= 0) { a.mode = 'stalk'; say(s, 'cat', 'stalk'); } }
  else if (a.mode === 'stalk') { if (!tempt) { a.mode = 'idle'; a.t = .6; } else if (go(b, block.c, 2.3, .72, a, dt)) { a.mode = 'push'; a.t = 2.7; a.n = 0; b.want = [0, 0, 0]; } }
  else if (a.mode === 'push') {
    b.want = [0, 0, 0]; if (!block || block.held) { a.mode = 'idle'; a.t = 1; return; } const d = norm(flat(b.c, block.c)); turn(b, d); const when = [2.0, 1.25, .35], j = [1.7, 1.9, 5.2]; a.paw = a.t;
    if (a.n < 3 && a.t < when[a.n]) { if (len(flat(b.c, block.c)) < 1.5) { block.shoved = 1.2; hit(block, add(block.c, [0, a.n < 2 ? .02 : .1, 0]), mul(d, j[a.n])); s.events.push({ k: 'nudge', n: a.n }); if (a.n === 2) say(s, 'cat', 'push'); } a.n++; }
    if (a.t <= 0) { a.mode = 'idle'; a.t = 1.6; }
  }
}
// walk toward something, hopping over what's in the way. True once close enough.
function go(b, to, speed, near, a, dt) {
  const d = flat(b.c, to), l = len(d); if (l < near) { b.want = [0, 0, 0]; return Math.abs(to[1] - b.c[1]) < 1; }
  const u = mul(d, 1 / l); b.want = mul(u, speed); turn(b, u); a.slow = flatLen(b.v[0], b.v[2]) < speed * .35 ? (a.slow || 0) + dt : 0; if (a.slow > .25 && b.touch && b.m < 4) { b.v[1] = 5.6; a.slow = -.4; } return false;
}

// ---------- Flop: anything within reach gets a slap ----------
export const REACH = 1.8;
function flop(s, a, dt) {
  a.cool -= dt; a.hit = Math.max(0, a.hit - dt); if (a.mode === 'idle' ? a.cool > 0 : a.t > 0) return; const near = (c, r) => { const x = c[0] - a.at[0], z = c[2] - a.at[2]; return x*x + z*z < r*r && Math.abs(c[1] - a.at[1] - 1) < 1.8; }, you = add(s.p.e, [0, -.8, 0]), things = s.bodies, onTee = b => !!LV.tee && inside(b.c, LV.tee.at);
  if (a.mode === 'idle' && a.cool <= 0) { const w = near(you, REACH) ? you : (things.find(b => !b.off && !b.held && (near(b.c, REACH + .1) || onTee(b)) && (!LV.tee || ((b.touch || b.sleep) && len(b.v) < 2.2))) || {}).c; if (w) { a.mode = 'wind'; a.t = .34; a.dir = norm(flat(a.at, w)); s.events.push({ k: 'windup' }); } }
  else if (a.mode === 'wind' && a.t <= 0) {
    a.mode = 'idle'; a.cool = .75; a.hit = .4; let got = false;
    // (a swing off the mat goes straight and really hard, whether it's a block on it or you)
    const T = LV.tee, big = T && inside(you, T.at);
    if (near(you, REACH + .35) || big) { let d = norm(flat(a.at, you)); const run = a.run || LV.runway; if (run && dot(d, run) > .5) d = norm(add(mul(d, .2), mul(run, .8))); if (big) d = T.dir; a.dir = d; const v = big ? T.speed : 16.5; s.p.v = [d[0] * v, 2.6, d[2] * v]; s.p.ground = false; s.p.air = 1; thrown(s.p); tumble(s, .7, [0, 0, dot(d, [Math.cos(s.p.yaw), 0, -Math.sin(s.p.yaw)]) > 0 ? -1 : 1]); s.events.push({ k: 'slapped' }); say(s, 'flop', 'you'); got = true; }
    for (const b of things) if (!b.off && !b.held && (near(b.c, REACH + .4) || onTee(b))) { let d = norm(flat(a.at, b.c)), v = 13.5 * (b.m > 3 ? .5 : 1), up = 3.6 * (b.m > 3 ? .5 : 1); if (onTee(b)) { a.dir = d = T.dir; v = T.speed; up = 2.4; } wake(b); b.shoved = 1; b.v = [d[0] * v, up, d[2] * v]; if (!b.upright) b.w = [Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6]; s.events.push({ k: 'slapped', who: b.name, tee: onTee(b) }); if (!got) say(s, 'flop', onTee(b) ? 'tee' : 'thing'); got = true; }
    if (!got) s.events.push({ k: 'miss' });
  }
}

// ---------- Tiny: nobody gets past, unless the floor goes missing ----------
export const FLAT = 12;
function tiny(s, a, dt) {
  const b = a.b, to = flat(b.c, s.p.e), far = len(to), level = Math.abs(s.p.e[1] - .75 - b.c[1]) < 1.7; a.cool -= dt; a.air = b.touch || b.sleep ? 0 : a.air + dt;
  a.grace = Math.max(0, (a.grace || 0) - dt); const knocked = !a.grace && ((b.trips || 0) !== a.trips || a.air > .35 || (a.mode === 'guard' && flatLen(b.v[0], b.v[2]) > 4.5)); a.trips = b.trips || 0;
  if (a.mode === 'down') { if (a.t <= 0) { a.mode = 'guard'; a.cool = .6; a.grace = 1.6; b.upright = true; b.grip = .12; b.v[1] = 2.5; wake(b); say(s, 'tiny', 'up'); s.events.push({ k: 'grunt' }); } else { if (knocked && a.t < FLAT - 1) a.t = Math.max(a.t, 6); if (b.touch && a.t < FLAT - .1 && a.t > 1 && upness(b) > .75 && len(b.w) < 1) { wake(b); b.w = mul(qRot(b.q, [1, 0, 0]), -3.6); b.v = add(b.v, [0, 1.6, 0]); } } return; }
  if (knocked) { a.mode = 'down'; a.t = FLAT; b.upright = false; b.want = [0, 0, 0]; b.grip = .03; wake(b); b.w = add(mul(qRot(b.q, [1, 0, 0]), -3.2), [0, (Math.random() - .5) * 5, 0]); say(s, 'tiny', 'fall'); s.events.push({ k: 'grunt' }); return; }
  if (a.mode === 'bump') { b.want = [0, 0, 0]; if (a.t < .2 && !a.done) { a.done = true; if (far < 2.1 && level) { const d = norm(to); s.p.v = [d[0] * 11.5, 5, d[2] * 11.5]; s.p.ground = false; s.p.air = 1; thrown(s.p); tumble(s, .85, [1, 0, 0]); s.events.push({ k: 'bump' }); say(s, 'tiny', 'bump'); } } if (a.t <= 0) { a.mode = 'guard'; a.cool = .5; } return; }
  const home = flat(b.c, a.post), near = far < 5 && level; if (near) turn(b, to); else b.face = a.postYaw;
  if (len(home) > .45 && Math.abs(a.post[1] - b.c[1]) < 1.4 && !(far < 2 && level)) { go(b, a.post, 1.5, .4, a, dt); if (near) turn(b, to); } else b.want = [0, 0, 0];
  if (far < 3.6 && level && !a.told) { a.told = true; say(s, 'tiny', 'no'); } if (far > 6) a.told = false;
  if (far < 1.75 && level && a.cool <= 0) { a.mode = 'bump'; a.t = .42; a.done = false; }
}

// ---------- Definitely a Block: holds still for as long as you're looking ----------
export const NERVE = .55; // how long you have to look away before he goes
// he can see a hole in the floor, and walks around it. (Falling in put him somewhere you'd never look for him)
function skirt(s, b, to) {
  const [p0, p1] = s.portals; if (!p0 || !p1) return to; const x = to[0] - b.c[0], z = to[2] - b.c[2], l = flatLen(x, z) || 1, ux = x / l, uz = z / l;
  for (const p of s.portals) { // off: how far to the side of his path the middle of it is
    if (p.n[1] < .5 || Math.abs(p.c[1] - b.c[1]) > 1.2) continue; const px = p.c[0] - b.c[0], pz = p.c[2] - b.c[2], ahead = px * ux + pz * uz, off = px * uz - pz * ux; if (ahead < -.4 || ahead > 2.6 || ahead > l + 1 || Math.abs(off) > 1.5) continue;
    const k = off >= 0 ? -2.1 : 2.1; return [p.c[0] + uz * k, to[1], p.c[2] - ux * k];
  } return to;
}
function fake(s, a, dt) {
  if (a.mode === 'home') return; const b = a.b; a.cool -= dt; if ((a.look -= dt) <= 0) { a.look = .05; a.seen = b.held || watched(s, b.c); } a.unseen = a.seen ? 0 : a.unseen + dt;
  if (a.mode === 'still') {
    a.blink = a.seen; const pad = s.pads.findIndex(q => q.things?.includes(b)); if (b.held || a.unseen < (LV.nerve || NERVE) || !b.touch && !b.sleep) return;
    if (LV.wide) { // outside he just follows you around, whenever you aren't looking
      const to = flat(b.c, s.p.e), far = len(to); if (far < 2.7 || far > 26 || Math.abs(s.p.e[1] - 1.3 - b.c[1]) > 2.5) return; a.mode = 'sneak'; a.t = 14; a.slow = -1; a.dir = norm(to); b.upright = true; b.face = Math.atan2(-a.dir[0], -a.dir[2]); b.grip = .12; wake(b); if (!(a.hush > s.time)) { a.hush = s.time + 9; s.events.push({ k: 'sprout', at: [...b.c] }); } return;
    }
    const P = pad >= 0 && LV.pads[pad]; if (!P && len(flat(b.c, a.post)) < 1.2) return; // nobody asked him to do anything
    a.mode = 'sneak'; a.t = 9; a.slow = 0; a.dir = P ? norm(flat([(P.min[0] + P.max[0]) / 2, 0, (P.min[2] + P.max[2]) / 2], a.post)) : [0, 0, 0]; b.upright = true; b.face = Math.atan2(-a.dir[0], -a.dir[2]); b.grip = .12; b.nograb = false; b.v[1] = 1.6; b.c = add(b.c, [0, .12, 0]); s.events.push({ k: 'sprout', at: [...b.c] });
  } else {
    if (a.seen && (b.touch || b.held)) { a.mode = 'still'; b.upright = false; b.want = [0, 0, 0]; b.v = [0, Math.min(0, b.v[1]), 0]; b.w = [0, 0, 0]; b.grip = undefined; wake(b); s.events.push({ k: 'freeze' }); if (a.cool <= 0) { a.cool = 4; say(s, 'fake', 'caught', b); } return; }
    const goal = LV.wide ? s.p.e : a.post, to = LV.wide ? goal : skirt(s, b, goal), there = go(b, to, LV.wide ? 3.7 : 3, to !== goal ? .15 : LV.wide ? 1.9 : .5, a, dt); if ((there && to === goal) || a.t <= 0) { a.mode = 'still'; b.upright = false; b.want = [0, 0, 0]; b.grip = undefined; wake(b); }
  }
}
