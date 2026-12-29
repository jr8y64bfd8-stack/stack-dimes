// A pretend player: one thumb on the stick, one finger that looks around, and the buttons.
// With touch: true somebody has switched on "Touching a wall shoots", and that finger taps too.
//
// It goes through hands.js, the same file the phone uses, one picture at a time. In between, nothing is allowed
// to change. If a spot, a speed, a portal, a block or a character is different from how the last picture left it,
// the run stops: somebody reached in and moved it. So a run that ends in a win is a run a person could do.
//
// It isn't perfect on purpose: the view turns at a human speed, and taps land a few points off.
import * as S from '../sim.js'; import { LEVELS } from '../levels.js'; import { Hands } from '../hands.js';
import * as W from '../world.js';
import { ride } from '../transit.js';

export const FRAME = 1 / 60, TURN = 5.5; // radians a second, about as fast as a quick swipe
export const roomNo = n => { const i = typeof n === 'number' ? n : LEVELS.findIndex(l => l.name === n); if (i < 0) throw new Error('no room called ' + n); return i; };
export const f1 = v => v.map(x => x.toFixed(1)).join(', ');
const flatTo = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2]);

export class Stuck extends Error {}
export class Player {
  constructor(room, { steer = true, saved, wobble = 4, touch = false, ray = false } = {}) { this.touch = touch; this.zap = ray; this.size = [396, 755]; this.wobble = wobble; // size: of the screen, in points
    this.seen = {}; this.told = []; this.watch = null; this.open(room, steer, saved); this.sign(); }
  travel(name) { this.check(); this.need(ride(this.s,name),'no arrival at '+name); this.hands.start(this.s); this.sign(); return this; }
  open(room, steer, saved) { this.s = room === 'out' ? W.begin(S.newState(W.WORLD), saved) : S.newState(roomNo(room)); this.s.ray = this.zap; this.hands = new Hands(this.s, { steer, touch: this.touch }); }
  get p() { return this.s.p; } get won() { return this.s.won; } get at() { return this.s.p.e; } get feet() { return this.s.p.e[1] - this.s.p.h; }
  body(name) { return this.s.bodies.find(b => b.name === name || b.it?.lost?.name === name); }
  who(kind) { return this.s.actors.find(a => a.kind === kind); }
  note(what) { this.told.push(`${this.s.time.toFixed(1)}s ${what}`); }
  fail(why) { throw new Stuck(`${why} | at ${f1(this.at)} after ${this.s.time.toFixed(0)} s | ${this.told.slice(-7).join(' > ')}`); }
  need(ok, why) { if (!ok) this.fail(why); }

  // ---------- the referee ----------
  state() {
    const s = this.s, p = s.p, out = [...p.e, ...p.v, p.h, p.yaw, p.pitch, ...p.tilt, s.trips, s.shots, s.fly.length, s.door, s.door2, s.held ? s.bodies.indexOf(s.held) + 1 : 0, +s.won, s.burn || 0];
    for (const k of s.portals) out.push(...(k ? [...k.c, ...k.n] : [0]));
    for (const b of s.bodies) out.push(...b.c, ...b.v, ...b.q, ...b.w, +!!b.held, +!!b.off, b.trips || 0, b.m);
    for (const a of s.actors) out.push(a.t, a.mode.length);
    for (const k of S.LV.crack) out.push(+!!k.gone);
    return out;
  }
  sign() { this.last = this.state(); }
  check() { const now = this.state(); if (now.length !== this.last.length || now.some((v, i) => v !== this.last[i] && !(Number.isNaN(v) && Number.isNaN(this.last[i])))) throw new Error('CHEAT: something moved without an input'); }

  // ---------- one picture ----------
  play(inp) { this.hands.frame(FRAME, { ...inp, jump: !!this.jumping }, !!inp.dyaw || !!inp.dpitch || !!this.finger); }
  frame(inp = {}) {
    this.check(); if (this.won) { this.heard().length = 0; return this; }
    if (Math.hypot(inp.x || 0, inp.y || 0) > 1.0001) throw new Error('CHEAT: the stick only goes to 1');
    if (Math.abs(inp.dyaw || 0) > TURN * FRAME + 1e-9 || Math.abs(inp.dpitch || 0) > TURN * FRAME + 1e-9) throw new Error('CHEAT: nobody turns that fast');
    this.play(inp); this.jumping = false; this.listen(); this.watch?.(this); this.sign(); return this;
  }
  heard() { return this.s.events; }
  listen() { for (const e of this.heard()) { this.seen[e.k] = (this.seen[e.k] || 0) + 1; this.ear?.(e); if (e.k === 'smash' && !e.kind) this.broke = e; if (e.k === 'tink') { this.tink = e; this.best = Math.max(this.best || 0, e.v); } if (process.env.V && !['thud', 'say', 'land', 'jump', 'tink'].includes(e.k)) console.log('     ', this.s.time.toFixed(2), e.k, e.who || '', e.v ? e.v.toFixed(1) : ''); } this.heard().length = 0; }
  wait(sec, inp = {}) { for (let i = 0; i < sec / FRAME && !this.won; i++) this.frame(inp); return this; }
  // run until something is true. False if it never was
  until(ok, max = 6, inp = {}) { for (let i = 0; i < max / FRAME; i++) { if (ok()) return true; if (this.won) return ok(); this.frame(typeof inp === 'function' ? inp() : inp); } return ok(); }

  // ---------- looking ----------
  // how far the view still has to turn to have this spot in the middle
  off(at) { const d = S.norm(S.sub(at, this.at)); let y = Math.atan2(-d[0], -d[2]) - this.p.yaw; y -= Math.round(y / 6.28319) * 6.28319; return [y, Math.max(-1.5, Math.min(1.5, Math.asin(d[1]))) - this.p.pitch]; }
  swipe(at) { const m = TURN * FRAME, [y, x] = this.off(at), k = v => Math.max(-m, Math.min(m, v * .45)); return { dyaw: k(y), dpitch: k(x) }; }
  look(at, tight = .012, max = 3) { const spot = typeof at === 'function' ? at : () => at; if (!this.until(() => { const [y, x] = this.off(spot()); return Math.abs(y) < tight && Math.abs(x) < tight && this.p.tilt[3] > .9995; }, max, () => this.swipe(spot()))) this.fail('could not look at ' + f1(spot())); return this; }
  // where a spot is on the screen, in points from the top left. Null if it's behind you or off the edge
  screen(at) { const [WIDE, TALL] = this.size, d = S.qRot(S.qConj(S.eyeQuat(this.s)), S.sub(at, this.at)); if (d[2] > -.05) return null; const x = (d[0] / -d[2] / S.VIEW[0] * .5 + .5) * WIDE, y = (.5 - d[1] / -d[2] / S.VIEW[1] * .5) * TALL; return x < 6 || x > WIDE - 6 || y < 6 || y > TALL - 6 ? null : [x, y]; }
  ray([x, y]) { const [WIDE, TALL] = this.size; return S.qRot(S.eyeQuat(this.s), S.norm([(x / WIDE - .5) * 2 * S.VIEW[0], (.5 - y / TALL) * 2 * S.VIEW[1], -1])); }
  busy([x, y]) { const [WIDE, TALL] = this.size; return (x > WIDE - 170 && y > TALL - 180) || (y < 60 && x > WIDE - 60); } // under the buttons

  // ---------- the buttons ----------
  jump() { this.jumping = true; return this; }
  press(which) { this.check(); const did = this.hands.fire(which); this.note(did === 'throw' ? 'throw' : which ? 'Pink button' : 'Yellow button'); this.listen(); this.sign(); return did; }
  grabButton() { this.check(); const had = this.s.held, ok = this.hands.grab(); this.note(had ? 'Drop' : ok ? 'Grab ' + this.s.held.name : 'Grab, nothing there'); this.listen(); this.sign(); return ok; }

  // ---------- one shot at a spot, in whatever color belongs there ----------
  // With the buttons: turn until it's under the aiming mark, then press. The mark shows the color, and something that's looping needs the one on the ceiling
  aimAndPress(at, inp = {}) {
    const step = () => ({ ...(typeof inp === 'function' ? inp() : inp), ...this.swipe(at) }), on = () => { const [y, x] = this.off(at); return Math.hypot(y, x) < .03 && this.p.tilt[3] > .99; };
    if (!this.until(on, 3, step)) this.fail('could not turn to ' + f1(at)); const d = S.forward(this.s), i = this.hands.looping(d), which = i >= 0 ? i : this.hands.free(this.hands.next);
    const did = this.press(which); return { did, which, d };
  }
  // With touch: down, a moment, up. The shot goes where the finger came down
  tap(at, inp = {}) {
    if (!this.touch) return this.aimAndPress(at, inp);
    let xy = this.screen(at); if (!xy || this.busy(xy)) { this.look(at, .25); xy = this.screen(at); }
    if (!xy || this.busy(xy)) this.fail('can not reach that spot on the screen: ' + f1(at));
    xy = xy.map(v => v + (Math.random() - .5) * 2 * this.wobble); this.check(); const hit = S.look(this.s, this.at, this.ray(xy))?.p, trip = this.s.trips;
    this.finger = true; for (let i = 0; i < 4; i++) this.frame(typeof inp === 'function' ? inp() : inp); this.finger = false;
    this.check(); const r = this.hands.tap(this.ray(xy), trip === this.s.trips ? hit : null); this.note(`tap ${f1(at)} (${r.did === 'shot' ? (r.which ? 'pink' : 'yellow') : r.did})`); this.listen(); this.sign(); return r;
  }
  // put one certain portal on a spot: look at it and press its button. near: how far off it's allowed to land
  portal(which, at, near = 1.3) {
    if (this.s.held) this.fail('can not shoot while holding something'); this.look(at, Math.min(.012, 1.3 / S.len(S.sub(at, this.at)))); this.press(which); // (a wall on another island is small, so you take your time)
    this.need(this.until(() => !this.s.fly.length, 1), 'the shot never landed'); const k = this.s.portals[which];
    if (!k || S.len(S.sub(k.c, at)) > near) this.fail(`${which ? 'pink' : 'yellow'} landed at ${k ? f1(k.c) : 'nowhere'} instead of ${f1(at)}`); return this;
  }

  // ---------- walking ----------
  // which way to push the stick to go straight at a spot, whichever way you're looking
  toward(x, z, hard = 1) { const dx = x - this.at[0], dz = z - this.at[2], l = Math.hypot(dx, dz) || 1, a = Math.sin(this.p.yaw), c = Math.cos(this.p.yaw); return { x: (c * dx - a * dz) / l * hard, y: (-a * dx - c * dz) / l * hard }; }
  // face: true looks where you're going, false keeps the view still, a spot keeps looking at that
  walk(x, z, { near = .2, max = 9, face = true, hard = 1, slow = false, stop } = {}) {
    const trips = this.s.trips, far = () => Math.hypot(this.at[0] - x, this.at[2] - z);
    const ok = this.until(() => far() < near || this.s.trips !== trips || stop?.(), max, () => ({ ...this.toward(x, z, slow ? Math.min(1, far() * 1.6 + .2) : hard), ...(face === true ? (far() > .4 ? this.swipe([x, this.at[1] - .02, z]) : {}) : face ? this.swipe(typeof face === 'function' ? face() : face) : {}) }));
    if (!ok) this.stuck = true; return ok;
  }
  go(x, z, o) { if (!this.walk(x, z, o)) this.fail(`could not walk to ${x.toFixed?.(1) ?? x}, ${z.toFixed?.(1) ?? z}`); return this; }
  // walk into a portal, or step onto the one in the floor
  into(which, max = 6) {
    const k = this.s.portals[which], n = this.s.trips; if (!k) this.fail('that portal is not there'); const to = S.add(k.c, S.mul(k.n, Math.abs(k.n[1]) > .5 ? 0 : -.6));
    if (!this.until(() => this.s.trips !== n, max, () => ({ ...this.toward(to[0], to[2]), ...(flatTo(this.at, to) > .5 ? this.swipe([to[0], this.at[1] - .3, to[2]]) : {}) }))) this.fail(`never got through the ${which ? 'pink' : 'yellow'} one`); this.note('through ' + (which ? 'pink' : 'yellow')); return this;
  }
  settle(max = 5) { this.until(() => this.p.ground && Math.hypot(...this.p.v) < .3 && this.p.tilt[3] > .999, max); return this; }

  // ---------- holding things ----------
  still(b, max = 6) { this.until(() => b.sleep || (b.touch && S.len(b.v) < .15), max); return this; }
  take(b, tries = 4) {
    for (let i = 0; i < tries; i++) { this.still(b, 4); if (flatTo(this.at, b.c) > 1.75) this.walk(b.c[0], b.c[2], { near: 1.7, max: 8 }); this.look(() => b.c, .05); this.grabButton(); if (this.s.held === b) return this.wait(.35); if (this.s.held) this.grabButton(); this.wait(.3); }
    this.fail('could not pick up ' + b.name + ' at ' + f1(b.c));
  }
  // set it down so it ends up on a spot: stand back from it, look at it, press Drop
  put(x, z, from = [0, 1.6]) { const b = this.s.held; this.go(x + from[0], z + from[1], { near: .1, slow: true }); this.look([x, this.feet + .25, z], .03); this.wait(.35); this.grabButton(); this.still(b, 3); return b; }
  // hold it over a portal in the floor and let go. side: which side of the portal you stand on
  dropIn(which, side = [0, 1]) {
    const k = this.s.portals[which], b = this.s.held, n = b.trips || 0; this.need(k && k.n[1] > .5, 'no portal in the floor to drop him in'); const long = Math.abs(k.u[0] * side[0] + k.u[2] * side[1]) > .5, d = long ? 1.42 : 1.3;
    this.go(k.c[0] + side[0] * d, k.c[2] + side[1] * d, { near: .1, slow: true }); this.look([k.c[0], k.c[1] + .1, k.c[2]], .03); this.wait(.35); this.grabButton();
    this.need(this.until(() => (b.trips || 0) > n, 2), 'he did not fall in, he is at ' + f1(b.c)); return b;
  }
  // throw it straight ahead with the Throw button
  throwAt(at) { this.look(at, .03); this.need(this.s.held, 'nothing to throw'); this.press(0); return this; }

  exit(max = 9) { const G = S.LV.goal; this.walk((G.min[0] + G.max[0]) / 2, (G.min[2] + G.max[2]) / 2, { near: .1, max }); if (!this.won) this.fail('did not get out'); return this.s.time; }
}
