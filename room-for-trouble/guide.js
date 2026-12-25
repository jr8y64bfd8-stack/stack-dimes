// What the game tells you outside, and when. No page and no drawing, so a test can read along.
//
// The one trick that makes free roam work is leaving a portal at home, so it gets taught where it helps:
// first a block that's right in front of you, then the portal on the plaza, then everybody else.
import * as S from './sim.js';
import { PLAZA, homeCount } from './world.js';

export const COLORS = ['Yellow', 'Pink'];
const SEATS = [0, 1.6, -6], onPlaza = (p, e = 0) => S.inside(p, PLAZA, e);
// which portal was left at home. -1: none, or both
export const homePortal = s => { const at = [0, 1].filter(i => s.portals[i] && onPlaza(s.portals[i].c, .5)); return at.length === 1 ? at[0] : -1; };
// can you shoot the plaza from where you're standing?
const seesPlaza = s => [[0, .3, 4], [-6, .3, 10], [6, .3, 10]].some(c => { const d = S.sub(c, s.p.e), l = S.len(d); return !S.castWalls(s.p.e, S.mul(d, 1 / l), l - .6); });

export class Guide {
  constructor() { this.shown = {}; this.held = 0; this.look = 0; this.sees = false; this.had = false; this.fired = false; }
  // show a line for so many seconds, once
  once(key, text, sec, dt) { const t = this.shown[key] || 0; if (t >= sec) return ''; this.shown[key] = t + dt; return text; }

  // dt: how much of your own time went by since the last picture. Seconds, not pictures, so a slow phone gets the same help
  line(s, hands, dt) {
    const o = s.out, n = homeCount(s), h = s.held, away = Math.hypot(s.p.e[0] - SEATS[0], s.p.e[2] - SEATS[2]), at = homePortal(s), other = at < 0 ? -1 : 1 - at;
    if (at >= 0) this.had = true; if (s.fly.length) this.fired = true;
    if (o.run) return `Hoop ${o.run.i + 1} of ${o.run.h.rings.length}`;

    if (h?.it?.lost) {
      const name = h.it.lost.name; this.held += dt;
      if (onPlaza(h.c, -.4)) return 'Set him down';
      if (at >= 0 && s.portals[other] && S.len(S.sub(s.portals[other].c, s.p.e)) < 30) return `Walk ${name} through ${COLORS[other]}. The other side is home`;
      if (at >= 0) return `Set ${name} down, shoot ${COLORS[other]} next to you, then carry him through`; // (your hands are full, so a shot right now would throw him)
      if (this.held > 1.2 && away > 34) { if ((this.look -= dt) <= 0) { this.look = .5; this.sees = seesPlaza(s); } if (this.sees) return this.held % 16 < 9 ? 'Quick way: set him down, paint one door on the plaza from here and one next to you' : `Carry ${name} to the light`; }
      return `Carry ${name} to the light`;
    }
    this.held = 0; // (put him down and it starts over)

    if (hands.mark && s.flying && s.trips && !n && s.trips <= 6) return 'Shoot the marker to keep flying';
    if (S.len(s.p.v) > 26 && S.LV.peek && S.inside(s.p.e, S.LV.peek, .5)) return 'Now. Shoot the pale wall';

    // the ray gun has a trick out here
    if (s.ray && (n || s.time > 9)) { const t = this.once('ray', 'Jump, then shoot down. The ray gun kicks', 10, dt); if (t) return t; }
    if (!s.ray && s.p.ground && (n > 0 ? s.time > 25 : s.time > 80)) { const t = this.once('gear', 'The ray gun can do more than doors out here. It is in Your gear', 8, dt); if (t) return t; }

    // the portal at home
    if (at >= 0) { const t = this.once('stays', `${COLORS[at]} stays here. Shoot ${COLORS[other]} at another island, then step into ${COLORS[at]}`, 9, dt); if (t && away < 40) return t; }
    if (n > 0 && at < 0 && !this.had && away < 26) { const t = this.once('leave', 'The rest are far off. Paint the ground here and leave that door behind', 14, dt); if (t) return t; }
    if (n === 0 && at < 0 && this.fired && s.time > 1) { const t = this.once('shot', 'Leave one door on the plaza. Then every block is one step from home', 7, dt); if (t) return t; }

    // the first minute
    if (n === 0) {
      const t = s.time; if (t < 5.5) return 'Twelve blocks got lost out here. Bring them home';
      const pip = s.bodies.find(b => b.it?.lost?.name === 'Pip'), d = pip ? S.len(S.sub(pip.c, s.p.e)) : 99;
      if (d < 4) return 'Press Grab to pick Pip up'; if (t < 26 && d < 45) return 'There is one. Walk over to him'; if (t < 60) return this.once('call', 'Call, and they shout back', 8, dt);
    }
    return '';
  }
}
