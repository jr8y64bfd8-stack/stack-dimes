// Weave and walk the cup with one thumb. Rock it up and down and it moves ahead by itself, the way walking a cup does.
// Left goes quicker, right slows it down, hard right backs it up. The middle of the rock follows your thumb, so it doesn't matter where you put it down or if it creeps.
// No page in here, so tests/next.mjs can rock it.
export const REACH = { weave: 32, walk: 26 };           // how far from the middle is a full swing, in screen pixels. Go farther and it just waits at the toe
const PUSH = 58, STEP = .019, SLACK = .1, WALK = .1, TOP = 3.2 / 60, PACE = 3 / 60;      // a full push, inches ahead per half swing, wiggle that doesn't count, the cup's step, the quickest a weave goes on its own, and where quick little cup rocks start taking shorter steps
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const ready = m => m.on && (m.pw >= .12 || m.path > .03) && (m.dabs.length > 0 || m.noRod);      // there's a puddle with rod in it, so rocking while it forms doesn't run off

export class Rock {
  constructor() { this.reset(); }
  reset() { this.c = null; this.s = this.e = this.go = this.x = this.v = 0; this.k = 1; }
  // y: up and down, null when nobody's touching it. reach: how far is a full swing. x: sideways, 1 is a full push left. live: there's a puddle to move
  step(dt, y, reach, x, live) {
    const ez = t => 1 - Math.exp(-dt / t), was = this.e, off = y === null;
    if (off) { this.c = null; this.s -= this.s * ez(.12); } else { this.c = this.c === null ? y : clamp(this.c, y - reach, y + reach); this.s = (y - this.c) / reach; }
    this.e = clamp(this.e, this.s - SLACK, this.s + SLACK);        // a shaky hand isn't a rock
    this.go += ((off || !live ? 0 : Math.abs(this.e - was) / dt * STEP) - this.go) * ez(off ? .15 : .45);
    this.x += ((off || !live ? 0 : x) - this.x) * ez(.28);        // a thumb swings in an arc, so the sideways part of a rock has to cancel itself out
    const q = clamp(Math.sign(this.x) * Math.max(0, Math.abs(this.x) - .24) / .76, -1.1, 1); this.k = q < 0 ? 1 + 1.7 * q : 1 + .25 * q;
    const v = Math.min(this.go * (q > 0 ? 1 + .6 * q : 1), TOP * (q > 0 ? 1 + .12 * q : 1)) * (q < 0 ? this.k : 1); this.v = q > 0 ? Math.max(v, q * TOP) : v; return this;      // left brings slow rocks up to speed but won't outrun the root. A straight push left still moves it, rock or no rock
  }
  // the thumb stick
  drive(m, dt, tx, ty) {
    this.step(dt, tx === null ? null : ty, m.walk ? REACH.walk : REACH.weave, tx === null ? 0 : -tx / PUSH, ready(m));
    this.move(m);
  }
  move(m) { m.yt = this.s * m.J.swing; m.vt = m.walk ? 0 : this.v; if (m.walk) m.walk.step = m.x < .32 && this.k < 0 ? 0 : WALK * this.k * Math.sqrt(PACE / Math.max(PACE, this.go)); }      // can't walk back off the end of the plate
}
