// Room for Trouble: the locals. Twelve goofs live at the end of the line, and each of them has something going on: a cactus gives free hugs,
// a cone follows you around while you're not looking, a goldfish drives. Where they stand is in world.js, what they look like in goofs.js and
// what they say in lines.js.
//
// Everybody is a body in the physics. So you can pick him up and throw him, he drops through a door in the floor, bounces on the gum, and when
// he falls off the world he comes back out of the sky. What only one of them does is in MIND, everything else is the same for all.
// No drawing and no sounds: this only says what happened. (world.js and this file use each other, so nothing here may run before both are loaded)
import { mul, dot, flatLen, rayBox, look, thrown, tumble, watched, letGo, qRot } from './sim.js';
import { wake } from './bodies.js';
import { DUCKS, LIVES, feat, say } from './world.js';
import { throwTo } from './places.js';

const PI = Math.PI, TURN = PI * 2, abs = Math.abs, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
export const DELAY = .5; // how far Pete is behind you
const flat = (a, b) => [b[0] - a[0], 0, b[2] - a[2]], yawOf = d => Math.atan2(-d[0], -d[2]), ahead = yaw => [-Math.sin(yaw), 0, -Math.cos(yaw)], near2 = (a, b) => flatLen(a[0] - b[0], a[2] - b[2]);
const talk = (s, b, mood) => say(s, b.name, mood, b), tell = (s, k, b, more) => { s.events.push({ k, who: b.name, b, at: [...b.c], ...more }); };
const stop = b => { b.want[0] = b.want[2] = 0; };
const face = (b, yaw, dt, quick = 7) => { const k = Math.atan2(Math.sin(yaw - b.face), Math.cos(yaw - b.face)); b.face += k * Math.min(1, dt * quick); };
const stands = b => b.touch || b.rest, atHome = (q, b, r = 1.2) => near2(q.home, b.c) < r && abs(q.home[1] - b.c[1]) < 1;
const looksAt = b => { const f = qRot(b.q, [0, 0, -1]), l = flatLen(f[0], f[2]) || 1; return [f[0] / l, 0, f[2] / l]; }; // which way he's really facing right now

export const meet = b => ({ who: b.name, mode: 'up', t: 0, cool: .4, chat: b.name === 'righty' ? 1.5 : rnd(4, 8), met: false, wave: 0, air: 0, hop: .5, trips: 0, rest: 0, away: 0, stuck: 0, edge: 0, home: [...b.home], yaw: b.homeYaw, look: 0, seen: false, n: 0, hold: 0, hush: 0, act: 0, frozen: false });
export const settle = s => { s.out.crew = {}; for (const b of s.bodies) if (b.it?.who) s.out.crew[b.name] = meet(b); const f = s.out.feats, R = f.has('pair') && s.bodies.find(b => b.name === 'righty'), C = f.has('cousin') && s.bodies.find(b => b.name === 'crumbs'); if (R) { together(s, s.out.crew.righty, R); R.c = [...s.out.crew.righty.home]; } if (C) { const q = s.out.crew.crumbs; q.home = [...LIVES.cousin]; q.yaw = 0; C.c = [...q.home]; } };

// you're not walking, you're flying
function fling(s, v, T = .95, ax = [1, 0, 0]) { const p = s.p; if (s.held) letGo(s, [0, 0, 0], 0); p.v = v; p.ground = false; p.air = 1; thrown(p); p.e[1] += .05; tumble(s, T, ax); }

// ---------- walking ----------
// d: which way, however long. He stops where the ground does (unless he can't see it) and hops over what's in the way
function walk(s, b, q, d, speed, dt, blind = false) {
  const l = flatLen(d[0], d[2]); if (l < .02) { stop(b); return true; } const x = d[0] / l, z = d[2] / l; face(b, yawOf(d), dt, 9);
  if ((q.edge -= dt) <= 0) { q.edge = .12; q.drop = !look(s, [b.c[0] + x * .75, b.c[1], b.c[2] + z * .75], [0, -1, 0], b.half[1] + 1.4); } if (q.drop && !blind) { stop(b); q.stuck += dt; return false; }
  b.want[0] = x * speed; b.want[2] = z * speed; q.slow = b.touch && flatLen(b.v[0], b.v[2]) < speed * .35 ? (q.slow || 0) + dt : 0; if (q.slow > .3) { b.v[1] = 5.2; q.slow = -.5; q.stuck += .8; return false; } return true;
}
// back to where he lives. If there's no way to walk there, he waits until nobody looks
function homeward(s, q, b, dt, d) {
  const l = near2(q.home, b.c), dy = abs(q.home[1] - b.c[1]); if (l < .5 && dy < 1) { q.away = q.stuck = 0; stop(b); return true; } q.away += dt;
  const lost = l > 34 || dy > 1.4 || q.stuck > 3; if (q.away > (lost ? 7 : 45) && (q.look -= dt) <= 0) { q.look = .3; if (q.away > 60 || (d > 6 && !watched(s, b.c))) { if (d < 40) tell(s, 'poof', b); land(b, q); if (near2(q.home, s.p.e) < 40) tell(s, 'poof', b); return true; } }
  if (lost) stop(b); else walk(s, b, q, flat(b.c, q.home), 1.8, dt); return false;
}
const land = (b, q) => { b.c = [...q.home]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.face = q.yaw; b.q = [0, Math.sin(q.yaw / 2), 0, Math.cos(q.yaw / 2)]; b.good = [...q.home]; up(b, q); q.away = q.stuck = 0; };
const up = (b, q) => { b.upright = true; b.rest = b.pin = false; b.grip = .12; b.nograb = false; q.mode = 'up'; q.air = q.rest = 0; q.hop = .5; q.sky = false; stop(b); wake(b); };
const drop = (b, q, spin = 5) => { b.upright = b.rest = false; b.grip = undefined; q.mode = 'air'; q.rest = q.t = 0; stop(b); b.w = [rnd(-spin, spin), rnd(-2, 2), rnd(-spin, spin)]; wake(b); };

// ---------- what each of them does ----------
// live: he's on his feet. c: { to: from him to you, d: how far, up: how much higher you are, level, near }. True: he's busy, so he doesn't stand around and chat
// any: in every step, whatever happens to him. held: you're carrying him. shot: you hit him with paint
const MIND = {
  // a gumdrop with one move. Spin with him
  nub: { live(s, q, b, dt, { to, d, level }) {
    if (!atHome(q, b, 1.6)) return false; const p = s.p, near = d < 6 && level; let turn = near && q.was !== undefined ? p.yaw - q.was : 0; q.was = near ? p.yaw : undefined; if (abs(turn) > .6) turn = 0; // (that was a door, not a dance)
    if (abs(turn) > .002) { q.spun = (q.spun || 0) * turn < 0 ? turn : (q.spun || 0) + turn; q.still = 0; } else if ((q.still = (q.still || 0) + dt) > .9) q.spun = 0;
    const n = abs(q.spun || 0) / TURN; if (n < .3) q.n = 0; if (n > 1 && !q.n) { q.n = 1; talk(s, b, 'spin'); } if (n >= 3) { q.spun = q.n = 0; q.act = 7; feat(s, 'dance'); talk(s, b, 'spun'); }
    q.act = Math.max(0, q.act - dt); if ((q.beat = (q.beat || 0) - dt) <= 0) { q.beat = q.act ? .44 : .66; q.step = (q.step || 0) + 1; if (stands(b)) b.v[1] = q.act ? 3 : 2.1; if (q.act) s.events.push({ k: 'confetti', at: [b.c[0] + rnd(-1, 1), b.c[1] + 1.2, b.c[2] + rnd(-1, 1)] }); }
    stop(b); b.face = (near ? yawOf(to) : q.yaw) + (q.step & 1 ? .45 : -.45) + (q.spun || 0) + (q.act ? q.act * 9 : 0); chat(s, q, b, dt, near, d); return true;
  } },

  // a cone. He holds still for as long as you're looking
  detour: { live(s, q, b, dt, { to, d }) {
    const e = s.p.e, here = abs(e[1] - 1.8 - (q.home[1] - .74)) < 2.4 && abs(e[0]) < 46 && e[2] > -30 && e[2] < 42; if ((q.look -= dt) <= 0) { q.look = .05; q.seen = watched(s, b.c, .1); }
    q.frozen = q.seen; if (q.seen) { if (q.act > .3 && d < 15) { talk(s, b, 'caught'); tell(s, 'freeze', b); feat(s, 'cone'); } q.act = q.t = 0; stop(b); return true; }
    if (q.t < -.45 && here && d > 2.6 && d < 40) { if (walk(s, b, q, to, 3.9, dt)) q.act += dt; return true; } if (here && d <= 2.6) { stop(b); face(b, yawOf(to), dt); return true; } q.act = 0; return false;
  } },

  // a cactus. He gives the best hugs, and nobody stays for a second one
  hugs: { live(s, q, b, dt, { to, d, level }) {
    const p = s.p; if (q.act > 0) { q.act -= dt; stop(b); face(b, yawOf(to), dt, 12); if (d > 2.4) { q.act = 0; return true; } p.v[0] = p.v[2] = 0; if (q.act > 0) return true; q.act = 0; q.cool = 3.5; const w = d > .05 ? mul(to, 1 / d) : ahead(b.face); fling(s, [w[0] * 10, 10.5, w[2] * 10]); tell(s, 'prick', b); talk(s, b, 'after'); feat(s, 'hug'); return true; }
    if (d < 1.5 && level && p.ground && q.cool <= 0) { q.act = 1; tell(s, 'hug', b); talk(s, b, 'hug'); return true; } return false;
  }, held(s, q, b) { if (q.hold > 2.4) { letGo(s, [0, 0, 0], 0); tell(s, 'prick', b); talk(s, b, 'after'); } } },

  // a goldfish, driving. Four corners, and whoever stands in between
  gil: { live(s, q, b, dt, { to, d, level }) {
    const L = LIVES.lap, c = b.c, road = abs(c[1] - q.home[1]) < 1 && c[0] > L[2][0] - 5 && c[0] < L[0][0] + 5 && c[2] > L[1][1] - 4 && c[2] < L[0][1] + 5, f = looksAt(b), way = dot(to, f) / Math.max(d, .1);
    if (road) { const g = L[q.n % 4], w = [g[0] - c[0], 0, g[1] - c[2]]; if (flatLen(w[0], w[2]) < 1.1) q.n++; const l = flatLen(w[0], w[2]) || 1; face(b, yawOf(w), dt, 4); if (q.act <= 0) walk(s, b, q, [f[0] + w[0] / l * .9, 0, f[2] + w[2] / l * .9], 4.4, dt); else { q.act -= dt; stop(b); } q.away = 0; }
    else if (abs(c[1] - q.home[1]) < 1 && near2(c, q.home) < 34) homeward(s, q, b, dt, d); else { homeward(s, q, b, dt, d); if (q.mode === 'up') { b.face += dt * 1.2; const w = ahead(b.face); b.want[0] = w[0] * 3; b.want[2] = w[2] * 3; } } // (no idea where he is, so he goes in circles)
    if (level && d < 6.5 && way > .8 && q.cool <= 0 && d > 1.4) { q.cool = 3.4; tell(s, 'honk', b); talk(s, b, 'honk'); }
    if (level && d < 1.25 && way > .3 && s.p.ground && !(q.hit > s.time)) { q.hit = s.time + 2.5; q.act = .9; fling(s, [f[0] * 11, 7, f[2] * 11]); tell(s, 'bumped', b); talk(s, b, 'bump'); } return true;
  }, any(s, q, b) { if (b.trips) feat(s, 'fish'); } },

  // a tooth, next to a lot of gum. He counts
  moe: { live(s, q, b, dt, { d }) {
    for (const e of s.events) if (e.k === 'boing' && e.who === 'you' && !e.box.pool && !e.moe && d < 17) { e.moe = true; q.t = .3; q.n++; talk(s, b, 'b' + Math.min(5, q.n)); if (q.n === 5) { feat(s, 'sweet'); drop(b, q, 0); const f = looksAt(b); b.w = [-f[2] * 3.4, 0, f[0] * 3.4]; b.v = [-f[0] * 2.7, .4, -f[2] * 2.7]; q.faint = 4; return true; } }
    if (s.p.ground && q.n && q.t < 0) q.n = 0; return false;
  } },

  // a ghost who would like to be scary. He looks at the wall for a while, then at the room
  spooks: { live(s, q, b, dt, { to, d, level }) {
    if (q.act > 0) { q.act -= dt; walk(s, b, q, q.flee, 5, dt); return true; } if (!atHome(q, b, 1.6)) return false; stop(b); if ((q.turn = (q.turn ?? 4) - dt) <= 0) { q.side = !q.side; q.turn = q.side ? 2.4 : 5; }
    const knows = q.n > 0, f = looksAt(b), way = dot(to, f) / Math.max(d, .1); q.n -= dt; face(b, knows ? yawOf(to) : q.yaw + (q.side ? PI : 0), dt, 5);
    if (!level || d > 9.5) return true; if (knows) { q.n = Math.max(q.n, 3); return true; }
    if (way > .4) { q.n = 7; if (q.cool <= 0) { q.cool = 9; b.v[1] = 3.4; q.wave = 1.6; tell(s, 'boo', b); talk(s, b, 'boo'); } } else if (d < 2.2) { q.n = 14; q.act = 2.4; q.cool = 6; q.flee = room(s, b, mul(to, -1 / Math.max(d, .1))); b.v[1] = 6.4; q.hop = 1.2; tell(s, 'shriek', b); talk(s, b, 'scared'); feat(s, 'boo'); } return true;
  } },

  // two heads who do what you do, half a second later
  pete: { live(s, q, b, dt, { to, d, up }) {
    const p = s.p, N = 90, H = q.log ||= { t: new Float64Array(N), x: new Float64Array(N), z: new Float64Array(N), j: new Float64Array(N), i: 0 }; H.i = (H.i + 1) % N; H.t[H.i] = s.time; H.x[H.i] = p.v[0]; H.z[H.i] = p.v[2]; H.j[H.i] = s.jumps;
    let k = H.i; for (let n = 1; n < N && s.time - H.t[k] < DELAY; n++) { const m = (H.i - n + N) % N; if (!H.t[m]) break; k = m; } if (d > 16 || abs(up) > 6) { q.jumps = s.jumps; return false; }
    if (s.on) { stop(b); return true; } const x = H.x[k], z = H.z[k], v = flatLen(x, z), m = Math.min(1, 4.4 / Math.max(v, .1)); if (v > .4) { q.idle = 0; b.want[0] = x * m; b.want[2] = z * m; face(b, yawOf([x, 0, z]), dt); if (b.touch) q.led = s.time; } else if ((q.idle = (q.idle || 0) + dt) > 5 && !atHome(q, b, 1.5)) return false; else { stop(b); face(b, yawOf(to), dt); } // (you're just standing there, so he goes home)
    if (H.j[k] !== (q.jumps ?? H.j[k]) && stands(b)) { b.v[1] = 5.4; q.hop = .85; } q.jumps = H.j[k]; chat(s, q, b, dt, d < 7, d); return true;
  }, any(s, q, b) { if (b.held) q.led = -9; else if (s.time - (q.led ?? -9) < 2.6 && b.c[1] < q.home[1] - 5) { q.led = -9; feat(s, 'simon'); talk(s, b, 'led'); } } },

  // a kid with a bucket on his head. He goes wherever that is
  pail: { live(s, q, b, dt, { d }) {
    if (abs(b.c[1] - q.home[1]) > 1 || near2(b.c, q.home) > 24) return false; q.away = 0; if ((q.turn = (q.turn ?? 0) - dt) <= 0) { q.turn = rnd(2.5, 6); q.go = rnd(0, TURN); q.brave = Math.random() < .3; const r = Math.random(); if (r < .15) q.go = null; else if (r < .75) { const L = LIVES.bumps, [x, z] = L[Math.random() * L.length | 0]; q.go = yawOf([x - b.c[0], 0, z - b.c[2]]); q.turn = 14; } } if (q.go === null) { stop(b); chat(s, q, b, dt, d < 7, d); return true; }
    const w = ahead(q.go), v = b.v[0] * w[0] + b.v[2] * w[2]; if (q.drop && !q.brave) { q.go += PI + rnd(-.8, .8); q.drop = false; q.edge = .3; } walk(s, b, q, w, 1.5, dt, true); if (b.v[1] > 5) b.v[1] = 1.5; // (he doesn't hop over things. He doesn't know they're there)
    q.bump = b.touch && v < 1.2 ? (q.bump || 0) + dt : 0; if (q.bump > .28) { q.bump = -.3; q.go += PI + rnd(-1.1, 1.1); q.turn = rnd(2, 5); tell(s, 'bong', b, { v: .35 }); if (d < 14 && q.cool <= 0) { q.cool = 5; talk(s, b, 'bonk'); } } chat(s, q, b, dt, d < 7, d); return true;
  }, any(s, q, b) { for (const e of s.events) if (e.k === 'stand' && e.b === b && !e.pail && e.v > 3.4) { e.pail = true; const p = s.p; p.v[1] = clamp(e.v * .95, 9, 22); p.ground = false; p.air = 1; thrown(p); q.t = .4; tell(s, 'bong', b, { v: 1 }); talk(s, b, 'gong'); feat(s, 'bucket'); } }, shot(s, q, b) { tell(s, 'bong', b, { v: .6 }); } },

  // dressed for the pool. He gets as far as the end of the board
  floatie: { live(s, q, b, dt, { d }) {
    const [z0, z1] = LIVES.board; if (abs(b.c[1] - q.home[1]) > 1 || abs(b.c[0] - q.home[0]) > 1.6) return false; q.away = 0; b.face = q.act === 2 ? PI : 0; chat(s, q, b, dt, d < 7, d);
    if (q.act === 0) { b.want[0] = (q.home[0] - b.c[0]) * 2; b.want[2] = -.9; if (b.c[2] < z0) { q.act = 1; q.t = 2.8; stop(b); if (d < 26) talk(s, b, 'edge'); } } else if (q.act === 1) { stop(b); if (q.t < 0) q.act = 2; } else if (q.act === 2) { b.want[0] = (q.home[0] - b.c[0]) * 2; b.want[2] = 1.3; if (b.c[2] > z1) { q.act = 3; q.t = rnd(1, 3); } } else { stop(b); if (q.t < 0) q.act = 0; } return true;
  }, any(s, q, b, dt) { for (const e of s.events) if (e.k === 'splash' && e.who === 'floatie' && !e.wet) { e.wet = true; if (q.swim > 0) continue; q.swim = 9; talk(s, b, 'in'); feat(s, 'swim'); } if (q.swim > 0 && !b.held && (q.swim -= dt) <= 0) { tell(s, 'poof', b); land(b, q); q.act = 3; q.t = 3; tell(s, 'poof', b); talk(s, b, 'back'); } } },

  // a pigeon who went into the bread for a snack
  crumbs: { live(s, q, b, dt, { to, d, level }) { if (d < 2.5 && level && flatLen(s.p.v[0], s.p.v[2]) > 2.8 && q.cool <= 0) { flutter(s, q, b, to, d); return true; } return false; }, shot(s, q, b) { if (q.mode === 'up') flutter(s, q, b, flat(b.c, s.p.e), 1); },
    any(s, q, b) { if (s.out.feats.has('cousin') || near2(b.c, DUCKS[2]) > 5 || abs(b.c[1] - DUCKS[2][1]) > 4) return; feat(s, 'cousin'); q.home = [...LIVES.cousin]; q.yaw = 0; const [x, y, z, h] = DUCKS[2]; say(s, 'duck', 'cousin', { c: [x, y + h, z] }); } },

  // half of a pair
  lefty: { live(s, q, b, dt, { near, d }) { if (!s.out.feats.has('pair')) return false; if (!atHome(q, b, 1.4)) return false; stop(b); jig(q, b, dt); chat(s, q, b, dt, near, d, 'pair'); return true; } },
  // the other half. He hangs on the line until you take him down
  righty: { live(s, q, b, dt) { if (!atHome(q, b, 1.4)) return false; stop(b); jig(q, b, dt); return true; }, shot(s, q, b) { b.pin = false; wake(b); } },

  // a plunger, stuck to the floor. Come too close and he's stuck to you, too
  plunk: { live(s, q, b, dt, { to, d, up }) {
    const p = s.p; if (!atHome(q, b, 1.8)) { q.tied = false; b.m = 1.6; return false; } b.m = 60; b.nograb = true; stop(b); face(b, yawOf(to), dt, 10); if (!q.tied) { if (d < 1.2 && abs(up) < 1.5 && q.cool <= 0) { q.tied = true; q.n = 0; tell(s, 'plop', b); talk(s, b, 'stick'); } return false; }
    if (d > 9 || abs(up) > 7) { q.tied = false; q.cool = 1.5; return true; } const x = Math.max(0, d - 1.3), u = mul(to, 1 / Math.max(d, .1)), pull = x * 15 * dt * (p.ground ? 1 : .35); p.v[0] -= u[0] * pull; p.v[2] -= u[2] * pull; if (x > 1.5 && !q.n) { q.n = 1; tell(s, 'stretch', b); talk(s, b, 'pull'); }
    if (d > 4.5) { q.tied = false; q.cool = 2.5; q.act = 1; const home = -u[2] < -.25; fling(s, home ? throwTo([p.e[0], p.e[1] - p.h, p.e[2]], LIVES.gate, 7) : [-u[0] * 15, 11.5, -u[2] * 15], 1.2); tell(s, 'twang', b); talk(s, b, 'twang'); feat(s, 'twang'); } return true;
  }, any(s, q, b, dt) { if (q.mode !== 'up') { q.tied = false; b.m = 1.6; } q.act = Math.max(0, q.act - dt * .8); } }
};
// away from you, or to whichever side has more room
function room(s, b, a) { let best = a, far = 0; for (const w of [a, [-a[2], 0, a[0]], [a[2], 0, -a[0]]]) { const l = look(s, b.c, w, 9)?.dist ?? 9; if (l > far + (w === a ? 0 : 1.5)) { far = l; best = w; } } return best; }
function flutter(s, q, b, to, d, quiet) { const k = d > .1 ? 1 / d : 0, a = Math.random() < .5 ? .7 : -.7, x = -to[0] * k, z = -to[2] * k, c = Math.cos(a), n = Math.sin(a); q.cool = 2.6; q.hop = 1.4; b.v = [(x * c - z * n) * 3.3, 5.8, (x * n + z * c) * 3.3]; b.touch = false; tell(s, 'coo', b); if (!quiet) talk(s, b, 'flutter'); }
const jig = (q, b, dt) => { if ((q.beat = (q.beat ?? rnd(0, .3)) - dt) <= 0) { q.beat = .8; q.step = (q.step || 0) + 1; if (stands(b) && q.step % 5) b.v[1] = 1.9; } b.face = q.yaw + (q.step & 1 ? .3 : -.3); };
function together(s, q, b) { const L = s.out.crew.lefty; q.home = [L.home[0] - 1, L.home[1], L.home[2]]; q.yaw = L.yaw; land(b, q); b.nograb = true; }

// ---------- getting hit ----------
// Throw something at somebody and he does something about it. flat: it knocks him over. up: it bounces off him, way up. side: he sends it on, around the corner.
// keep: he holds on to it for a while. back: he catches it, thinks about it and throws it at you. The third one always comes back, whoever he is
const WAY = { nub: 'up', lefty: 'flat', righty: 'flat', detour: 'side', crumbs: 'up', plunk: 'back', moe: 'flat', hugs: 'keep', gil: 'back', spooks: 'up', pete: 'back', pail: 'flat', floatie: 'flat' };
function struck(s, q, b) {
  if (q.mode !== 'up' || q.has || s.time < (q.sore || 0)) return;
  for (let i = 0; i < s.out.inFlight.length; i++) {
    const o = s.out.inFlight[i];
    if (o === b || o.held || o.off || o.upright || o.pin) continue;
    const x = b.c[0] - o.c[0], y = b.c[1] - o.c[1], z = b.c[2] - o.c[2]; if (abs(x) > .85 || abs(z) > .85 || abs(y) > b.half[1] + .5 || o.fx * x + o.fz * z <= 0) continue;
    const l = flatLen(o.fx, o.fz) || 1, dx = o.fx / l, dz = o.fz / l; q.hits = s.time - (q.sore || -99) < 25 ? (q.hits || 0) + 1 : 1; q.sore = s.time + .9; q.hush = 2.2; const third = q.hits >= 3, way = third ? 'back' : WAY[q.who];
    tell(s, 'hit', b, { v: o.fast }); talk(s, b, third ? 'enough' : 'hit'); wake(o); if (b.pin) { b.pin = false; wake(b); } if (q.who === 'pail') tell(s, 'bong', b, { v: .8 });
    if (way === 'back' || way === 'keep') { q.has = o; q.hx = -dx; q.hz = -dz; o.v[0] = o.v[1] = o.v[2] = b.v[0] = b.v[2] = 0; q.keep = way === 'keep' ? 2.6 : .7; q.mine = way === 'keep'; tell(s, 'catch', b); if (third) q.hits = 0; }
    else if (way === 'up') { o.v = [dx * -1.2, 15, dz * -1.2]; if (stands(b)) b.v[1] = 3; if (q.who === 'crumbs') flutter(s, q, b, [-dx, 0, -dz], 1, true); }
    else if (way === 'side') { const k = Math.random() < .5 ? 1 : -1; o.v = [-dz * k * 10, 4, dx * k * 10]; if (stands(b)) b.v[1] = 2.4; }
    else { b.m > 9 || drop(b, q, 2); b.v = [dx * 5.5, 4.2, dz * 5.5]; b.w = [dz * 7, rnd(-2, 2), -dx * 7]; o.v = [-dx * 2, 3, -dz * 2]; }
    return;
  }
}
function carry(s, q, b, dt) {
  const o = q.has; if (!o) return; if (o.held || o.off || q.mode !== 'up') { q.has = null; return; }
  wake(o); o.v[0] = (b.c[0] + q.hx * .8 - o.c[0]) * 12; /* (on the side it came from) */ o.v[1] = (b.c[1] + .3 - o.c[1]) * 12; o.v[2] = (b.c[2] + q.hz * .8 - o.c[2]) * 12; o.w[0] *= .8; o.w[1] *= .8; o.w[2] *= .8;
  if ((q.keep -= dt) > 0) return; q.has = null; q.sore = s.time + 1.2; if (q.mine || len3(s.p.e, b.c) > 26) { o.v = [q.hx * 2, 2, q.hz * 2]; return; }
  o.v = throwTo(o.c, [s.p.e[0], s.p.e[1] - .3, s.p.e[2]], .5); o.w = [rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)]; o.yours = s.time + 2; tell(s, 'toss', b);
}
const len3 = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
// what he threw gets to you
function incoming(s, o) {
  const p = s.p, x = p.e[0] - o.c[0], z = p.e[2] - o.c[2]; if (o.held || s.time > o.yours) { o.yours = 0; return; } if (abs(x) > .75 || abs(z) > .75 || abs(p.e[1] - .7 - o.c[1]) > 1.2) return;
  o.yours = 0; const l = flatLen(o.v[0], o.v[2]) || 1, a = o.v[0] / l, c = o.v[2] / l; fling(s, [a * 7.5, 5.5, c * 7.5], .9); o.v = [-a * 2, 4, -c * 2]; s.events.push({ k: 'bonk', who: o.name, b: o });
}

// ---------- talking ----------
function chat(s, q, b, dt, near, d, mood = 'hi') {
  if (near && !q.met) { q.met = true; q.wave = 1.7; q.chat = rnd(8, 14); talk(s, b, s.look === q.who ? 'twin' : mood); } else if (near && (q.chat -= dt) <= 0) { q.chat = rnd(11, 19); talk(s, b, mood); } else if (d > 24) q.met = false;
}

// ---------- one step for everybody ----------
export function mingle(s, dt) {
  // Screen the previous frame's approach speeds once for the entire crew.
  const fast = s.out.inFlight ||= [];
  let count = 0;
  for (let i = 0; i < s.bodies.length; i++) {
    const o = s.bodies[i];
    if (o.fast > 4.5) fast[count++] = o;
  }
  fast.length = count;
  for (let i = 0; i < s.bodies.length; i++) {
    const b = s.bodies[i];
    if (!b.it?.who || b.idle || b.off) continue;
    const q = s.out.crew[b.name];
    if (count) struck(s, q, b);
    one(s, q, b, dt);
    carry(s, q, b, dt);
    if (b.upright && q.mode === 'up') doze(q, b, dt);
  }
  for (let i = 0; i < s.bodies.length; i++) {
    const o = s.bodies[i];
    if (o.yours) incoming(s, o);
    o.fx = o.v[0]; o.fz = o.v[2];
    o.fast = o.held || o.sleep ? 0 : Math.sqrt(o.v[0] * o.v[0] + o.v[1] * o.v[1] + o.v[2] * o.v[2]);
  }
}
// nothing to do for a moment: he stands there without the physics having to hold him up, and only turns his head around. Anything that touches or moves him gets him going again
function doze(q, b, dt) {
  const v = b.v, busy = b.want[0] || b.want[2] || abs(v[0]) > .06 || abs(v[2]) > .06 || abs(v[1]) > (b.rest ? 0 : .3); if (busy || b.held) { q.calm = 0; if (b.rest) { b.rest = false; wake(b); } return; }
  if (!b.rest && (q.calm = b.touch ? (q.calm || 0) + dt : 0) > .25) { b.rest = b.sleep = true; b.touch = false; v[0] = v[1] = v[2] = b.w[0] = b.w[1] = b.w[2] = 0; } if (b.rest) { b.q[0] = b.q[2] = 0; b.q[1] = Math.sin(b.face / 2); b.q[3] = Math.cos(b.face / 2); }
}
function one(s, q, b, dt) {
  const p = s.p, m = MIND[q.who], to = flat(b.c, p.e), d = flatLen(to[0], to[2]), up1 = p.e[1] - p.h - (b.c[1] - b.half[1]), level = abs(up1) < 1.5, trips = b.trips || 0, went = trips !== q.trips;
  q.trips = trips; q.t -= dt; q.cool -= dt; q.hush -= dt; q.wave = Math.max(0, q.wave - dt); q.air = b.touch || b.sleep || b.held ? 0 : q.air + dt; if (b.touch && q.air === 0 && q.hop !== .5 && b.v[1] < 1) q.hop = .5; m.any?.(s, q, b, dt);
  if (q.who === 'righty' && !s.out.feats.has('pair')) { // nobody has found him yet
    const L = s.bodies.find(o => o.name === 'lefty'), l = s.out.crew.lefty; if (L && l.mode === 'up' && near2(L.c, b.c) < 2.4 && abs(L.c[1] - b.c[1]) < 1.6) { if (b.held) letGo(s, [0, 0, 0], 0); tell(s, 'pair', b); together(s, q, b); feat(s, 'pair'); talk(s, L, 'found'); return; }
    if (!b.held && d < 15 && (q.chat -= dt) <= 0) { q.chat = rnd(9, 15); talk(s, b, 'hi'); } return;
  }
  if (went) { q.loop = s.time - (q.wentAt ?? -9) < 1.6 ? (q.loop || 0) + 1 : 1; q.wentAt = s.time; if (q.loop > 7 && !b.held) { const a = rnd(0, TURN); q.loop = 0; b.v[0] += Math.cos(a) * 3.6; b.v[2] += Math.sin(a) * 3.6; } } // up and down through two holes in the floor is funny seven times
  if (b.held) { if (q.mode !== 'held') { q.mode = 'held'; b.upright = false; b.grip = undefined; q.hold = 0; } q.hold += dt; m.held?.(s, q, b); return; } if (q.mode === 'held') { q.mode = 'air'; q.rest = 0; }
  if (q.mode === 'up' && (went || q.air > q.hop || flatLen(b.v[0], b.v[2]) > 8.5)) drop(b, q); // the floor went missing, or somebody hit him
  if (q.mode === 'air' && !q.sky && b.c[1] < q.home[1] - 18) { q.sky = true; b.good = [...q.home]; } // (down there is nothing. He comes back out of the sky over the place where he lives)
  if (q.mode === 'air') { q.rest = (b.touch || b.sleep) && flatLen(flatLen(b.v[0], b.v[2]), b.v[1]) < 1.8 ? q.rest + dt : 0; if (q.rest > .3 || (q.t < -9 && b.touch)) { q.mode = 'down'; q.t = q.faint || rnd(.4, 1); q.faint = 0; } return; }
  if (q.mode === 'down') { if (q.t < 0) { b.face = yawOf(to); up(b, q); b.v[1] = 2.6; } return; }
  const near = d < 7 && level; if (m.live(s, q, b, dt, { to, d, up: up1, level, near }) || q.mode !== 'up') return;
  if (homeward(s, q, b, dt, d)) face(b, near ? yawOf(to) : q.yaw, dt); chat(s, q, b, dt, near, d);
}

// a shot goes right through them, and they have something to say about it
export function pokes(s, o, d, far) {
  for (const b of s.bodies) { if (!b.it?.who || b.off || b.held || b.idle) continue; const h = rayBox(o, d, { min: [b.c[0] - .42, b.c[1] - b.half[1], b.c[2] - .42], max: [b.c[0] + .42, b.c[1] + b.half[1] + .1, b.c[2] + .42] }); if (!h || h.t > far + .2) continue;
    const q = s.out.crew[b.name]; if (!q) continue; tell(s, 'poke', b); if (q.mode === 'up' && stands(b) && b.m < 9) b.v[1] = 2.4; MIND[q.who].shot?.(s, q, b); if (q.hush <= 0) { q.hush = 2.2; talk(s, b, 'shot'); } }
}
