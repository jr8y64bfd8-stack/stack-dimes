// What a tap or a button does, and how time runs while you fly. No page and no drawing in here.
//
// The phone and the test players both go through this file. That's the point of it: a test player
// can only do what a thumb can do. If you're holding something, every shot is a throw, for both of them.
//
// Yellow and Pink shoot at the aiming mark. Touching the screen only looks around, unless somebody switches on
// "Touching a wall shoots" in Settings. Then a tap shoots right where it lands.
import * as S from './sim.js';
import { around } from './bodies.js';
const { T } = S;

const flat = v => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
const kind = n => n[1] > .5 ? 1 : n[1] < -.5 ? -1 : 0; // floor, ceiling or wall

export class Hands {
  // steer: the view may turn by itself while you fly. calm: no slow rolling back upright after a portal, you're just upright. touch: taps shoot
  constructor(s, { steer = true, calm = false, touch = false } = {}) { this.steer = steer; this.calm = calm; this.touch = touch; this.start(s); }

  start(s) { // walked into a room
    this.s = s; this.home = S.LV.plaza || null; this.next = 0; // home: the spot outside where a portal gets left on purpose. Taps never move that one
    this.speed = 1; this.land = null; this.mark = null; this.slowed = false; this.ease = 0;
    this.landT = 0; this.slowLeft = 0; this.slowT = 0; this.trip = -1; this.lastTrip = -1; this.shotsAt = 0; this.looked = 9; this.veer = 0;
  }

  // ---------- shooting, throwing, picking up ----------
  toss(d = S.forward(this.s)) { return S.letGo(this.s, d, T.throwSpeed); }

  // one of the two buttons, or a tap on a wall (d: where the tap points)
  fire(which, d) {
    const s = this.s, button = !d; if (s.held) { this.toss(d); return 'throw'; }
    d ||= S.forward(s); if (S.kicking(s)) return S.kick(s, d) ? 'kick' : 'click'; if (button && s.flying && (S.LV.fly || this.marked(d))) which = this.pick(d, which); // (no time to think about colors up there, so either button does the right thing)
    const m = this.marked(d) && this.land;
    // a shot at the marker always gets there, even if a fence is in the way: it comes in the way you're going to
    const from = m ? m.path[Math.max(0, m.path.length - 2)] : s.p.e;
    if (S.launch(s, which, from, m ? S.norm(S.sub(m.p, from)) : d, m ? S.len(S.sub(m.p, s.p.e)) : undefined)) this.next = this.after(which);
    return 'shot';
  }

  // the button that says Grab or Drop
  grab() { return S.grab(this.s); }

  // a finger came down and went up again. ray: where it points now. hit: the spot that was under it when it came down,
  // because the shot goes there even if you've moved since
  tap(ray, hit = null) {
    const s = this.s; let d = ray; if (!this.touch) return { did: 'nothing', d };
    if (hit) { const q = S.sub(hit, s.p.e); if (S.len(q) > .3) d = S.norm(q); }
    const b = S.canGrab(s);
    if (b) { const box = around(b, 1.2); if (S.rayBox(s.p.e, d, box) || S.rayBox(s.p.e, ray, box)) { S.grab(s); return { did: 'grab', d }; } }
    if (s.held) { this.toss(d); return { did: 'throw', d }; }
    if (S.LV.fly || (S.LV.wide && s.flying && this.land)) this.next = this.pick(d);
    else { const i = this.looping(d); this.next = i >= 0 ? i : this.free(this.next); }
    const which = this.next; this.fire(which, d); return { did: 'shot', which, d };
  }

  // a portal that was left at home stays there: taps move the other one. The Yellow and Pink buttons still do what they say
  parked() { const P = this.s.portals; if (!this.home) return -1; const at = [0, 1].filter(i => P[i] && S.inside(P[i].c, this.home, .5)); return at.length === 1 ? at[0] : -1; }
  free(which) { const i = this.parked(); return i < 0 ? which : 1 - i; }
  after(which) { return this.free(1 - which); }

  // which one a shot over there should move while you fly. or: the one to use when it doesn't matter
  pick(d, or = this.next) { const n = this.marked(d) ? [0, 1, 0] : S.look(this.s, this.s.p.e, d)?.n; return n ? this.colorFor(n, or) : or; }
  // flying: a floor shot moves the floor portal, a wall shot moves the wall one. Already dropping into one? Then it's always the other
  colorFor(n, or = this.next) {
    if (this.land && this.land.portal >= 0) return 1 - this.land.portal;
    const P = this.s.portals; if (!P[0] || !P[1]) return P[0] ? 1 : P[1] ? 0 : or;
    const same = [0, 1].filter(i => kind(P[i].n) === kind(n)); return same.length === 1 ? same[0] : or;
  }

  // is this shot meant for the marker? On it, a thumb's width off, or on the ground close by all count
  marked(d) {
    const { s, land } = this; if (!s.flying || !land || !(land.hot || (S.LV.wide && this.mark)) || land.portal >= 0) return false;
    const to = S.sub(land.p, s.p.e), far = S.len(to), along = S.dot(to, d);
    if (along > 0) { const miss = Math.sqrt(Math.max(0, far * far - along * along)); if (miss < 1.5 || miss < far * .08) return true; }
    const h = S.look(s, s.p.e, d); return !!h && h.n[1] > .5 && Math.hypot(h.p[0] - land.p[0], h.p[2] - land.p[2]) < 2.6;
  }

  // something is going round and round between floor and ceiling, and you shot a wall: that moves the top portal,
  // so whatever it is comes out sideways
  looping(d) {
    const s = this.s; if (!S.openPair(s)) return -1;
    const up = s.portals.findIndex(p => p.n[1] < -.5), dn = s.portals.findIndex(p => p.n[1] > .5); if (up < 0 || dn < 0) return -1;
    const f = s.portals[dn].c, falls = o => Math.abs(o[0] - f[0]) < 1.3 && Math.abs(o[2] - f[2]) < 1.3;
    if (!s.bodies.some(b => !b.held && !b.off && Math.abs(b.v[1]) > 7 && falls(b.c)) && !(Math.abs(s.p.v[1]) > 9 && falls(s.p.e))) return -1;
    const h = S.look(s, s.p.e, d); return h && Math.abs(h.n[1]) < .5 ? up : -1;
  }

  // ---------- how fast time runs ----------
  // works out where you'll come down (mark is what gets drawn there) and slows things down when you need a moment.
  // finger: somebody is looking around right now, so the view stays out of it
  flight(dt, turned, finger) {
    const { s } = this, L = S.LV; this.looked = turned ? 0 : this.looked + dt; this.veer += turned; this.mark = null; let want = 1;
    if (L.wide) want = this.outside(dt, finger);
    else if (L.fly) want = this.room(dt, finger);
    else { this.speed = 1; this.land = null; this.easeIn(dt); if (this.steer && s.ride && !finger && this.looked > .45 && Math.hypot(s.p.v[0], s.p.v[2]) > 3) this.toward(S.add(flat(s.p.v), [0, -.12, 0]), 1 - Math.exp(-4 * dt), -.6); return; } // (gum threw you: eyes on where you're going)
    if (want < .9 !== this.slowed) { this.slowed = want < .9; s.events.push({ k: this.slowed ? 'slow' : 'fast' }); }
    this.speed += (want - this.speed) * Math.min(1, dt * 13); this.easeIn(dt);
  }
  // coming back from a menu in mid-air: time starts slow, so you can get both thumbs down
  resume() { if (!this.s.p.ground) this.ease = 1; }
  easeIn(dt) { if (this.ease > 0) this.ease = Math.max(0, this.ease - dt / 1.6); }
  get rate() { return this.speed * (1 - .92 * this.ease * this.ease); }

  // turn the view a little toward a direction
  toward(to, k, low) {
    const p = this.s.p, yaw = Math.atan2(-to[0], -to[2]), pitch = Math.max(low, Math.atan2(to[1], Math.hypot(to[0], to[2])));
    let q = yaw - p.yaw; q -= Math.round(q / 6.28319) * 6.28319; p.yaw += q * k; p.pitch += (pitch - p.pitch) * k;
  }

  // the flying rooms
  room(dt, finger) {
    const { s } = this, L = S.LV, p = s.p; let want = 1;
    if (s.trips !== this.trip || p.ground) { this.trip = s.trips; this.slowLeft = L.turn ? 6 : 2.8; this.landT = 0; this.veer = 0; }
    if (!s.flying || s.burn > 0) { this.land = null; if (p.ground) this.shotsAt = s.shots; return want; }
    if ((this.landT -= dt) <= 0 || !this.land) { this.landT = .05; this.land = S.predict(s); }
    const land = this.land, [a, b] = s.portals, looping = a && b && Math.abs(a.n[1]) > .5 && Math.abs(b.n[1]) > .5, open = land.hot && land.portal < 0 && !s.fly.length;
    if ((open || (L.turn && land.portal >= 0 && s.shots < this.shotsAt + 2 && !looping)) && this.slowLeft > 0) { want = open ? .27 : .17; this.slowLeft -= dt; }
    else if (looping && land.portal >= 0 && S.len(p.v) > 16) want = .5;
    if (land.hot && land.portal < 0) this.mark = { land, clear: 3.6 };
    if (this.steer && this.looked > (this.veer > .12 ? 1.2 : .45) && !finger) { // eyes on where you're going, until you take over
      const to = open ? S.sub(land.p, p.e) : land.portal >= 0 ? null : S.add(flat(p.v), [0, -.12, 0]);
      if (to) this.toward(to, 1 - Math.exp(-(open ? 6 : 3) * dt), -1.3);
    }
    return want;
  }

  // outside: a marker where you'll come down. If you came out of a portal fast, time slows a little before you land,
  // so you can put a portal there and keep going
  outside(dt, finger) {
    const { s } = this, p = s.p, L = S.LV, v = S.len(p.v); let want = 1;
    if (p.ground) { this.trip = s.trips; this.slowT = 1.6; this.landT = 0; }
    const shot = s.trips !== this.trip; if (this.lastTrip !== s.trips) { this.lastTrip = s.trips; this.slowT = Math.min(1.6, this.slowT + .9); }
    if (s.on || s.crossing || (!s.flying && !(p.light && s.kicks < T.kicks))) { this.land = null; return want; } // (kicking yourself around with the ray gun: you want to know where that ends, too)
    if ((this.landT -= dt) <= 0 || !this.land) { this.landT = .05; this.land = S.predict(s, 4); }
    const land = this.land;
    if (land.n && land.n[1] > .5 && land.portal < 0 && land.t > .18) {
      this.mark = { land, clear: 5 };
      if (shot && land.t < .75 && v > 13 && this.slowT > 0 && !s.fly.length) { want = .4; this.slowT -= dt; }
    }
    if (v > 26 && S.inside(p.e, L.peek, .5)) want = .3; // the open part of the Well: time to look around and shoot
    // shot out of a wall: your eyes follow the way you're flying (or the next hoop), until you put a finger down to look around
    const run = s.out?.run, side = Math.hypot(p.v[0], p.v[2]);
    if (this.steer && shot && !finger && this.looked > .5 && (run || side > 11)) {
      let to = run ? S.sub(run.h.rings[run.i].c, p.e) : p.v; if (run && to[0] * p.v[0] + to[2] * p.v[2] <= 0) to = p.v;
      this.toward(to, 1 - Math.exp(-(run ? 5 : 2.6) * dt), -.85);
    }
    return want;
  }

  // ---------- one picture's worth of time ----------
  // inp: x and y are the walking stick, dyaw and dpitch how far the view turned, jump is the button
  frame(dt, inp, finger = false) {
    this.flight(dt, Math.abs(inp.dyaw || 0) + Math.abs(inp.dpitch || 0), finger);
    const run = dt * this.rate, n = Math.max(1, Math.ceil(run * 120)), h = run / n;
    const one = { hurry: this.calm ? 99 : 1 / this.rate, x: inp.x || 0, y: inp.y || 0, dyaw: (inp.dyaw || 0) / n, dpitch: (inp.dpitch || 0) / n };
    for (let i = 0; i < n; i++) S.step(this.s, { ...one, jump: !!inp.jump && i === 0 }, h);
  }
}
