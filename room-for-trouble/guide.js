// What the game tells you outside, and when. No page and no drawing, so a test can read along.
//
// The one trick that makes free roam work is leaving a portal at home, so it gets taught where it helps:
// first a block that's right in front of you, then the portal on the plaza, then everybody else.
import { gates } from './stunts.js';
import * as S from './sim.js';
import { PLAZA, NETS, LIFT, homeCount } from './world.js';
import { due } from './express.js';
import { lines } from './transit.js';

const activities = new Map(lines.flatMap(([, , stops]) => stops.map(([name,tip]) => [name,tip])));

export const COLORS = ['Yellow', 'Pink'];
// the places where there's something to know: on the roof over Track 2, and on the boards at The Deep End
const ROOF = { min: [4, 22.4, 99.6], max: [30.4, 28, 110.6] }, BOARDS = { min: [41.6, -5.2, 76], max: [56.4, 18, 84.4] };
const SEATS = [0, 1.6, -6], onPlaza = (p, e = 0) => S.inside(p, PLAZA, e);
// which portal was left at home. -1: none, or both
export const homePortal = s => { const at = [0, 1].filter(i => s.portals[i] && onPlaza(s.portals[i].c, .5)); return at.length === 1 ? at[0] : -1; };
// can you shoot the plaza from where you're standing?
const seesPlaza = s => [[0, .3, 4], [-6, .3, 10], [6, .3, 10]].some(c => { const d = S.sub(c, s.p.e), l = S.len(d); return !S.castWalls(s.p.e, S.mul(d, 1 / l), l - .6); });

const tips = {
  chain:'Throw a cone at the bags or other cones',
  flower:'Link the floor under a flowerpot to a wall',
  tow:'Plunger · Hold Stick to reel in 5 m',
  luggage:'Throw items into the yellow frame at Returns',
  passenger:'Give a goof a ride through a door',
  secret:'Try the other side of the parked train'
};
function prompt(s) {
  const c=s.out.club;
  if (!c?.pin) return '';
  const r=c.race;
  if (r) return r.next ? 'Last train · '+r.next+'/'+(gates.length-1)+' · '+r.time.toFixed(1)+' s'
    : 'Step into the gold ring to start · 3 min';
  if (c.pin==='tow' && !s.plunger) return 'Pause → Your gear → Plunger';
  if (c.pin==='luggage') return tips.luggage+' · '+s.out.returns%3+'/3';
  return tips[c.pin];
}

export class Guide {
  constructor() { this.shown = {}; this.held = 0; this.look = 0; this.sees = false; this.had = false; this.fired = false; }
  // A released catapult still has a destination. In midflight the nearest
  // walking path can be on the bank we just left.
  inFlight(s) {
    const r=this.ride;
    return !!(r?.launch && !r.landed && !s.p.ground && !s.rope && r.trips===s.trips &&
      s.out.ridingUntil && s.time<s.out.ridingUntil+3);
  }
  hideArrow(s, metres) {
    if (s.crossing || this.inFlight(s)) return true;
    if (s.held?.it?.lost) return onPlaza(s.held.c, -.4);
    return metres < (s.held?.name==='kevin' ? 13 : 4);
  }
  // show a line for so many seconds, once
  once(key, text, sec, dt) { const t = this.shown[key] || 0; if (t >= sec) return ''; this.shown[key] = t + dt; return text; }

  // dt: how much of your own time went by since the last picture. Seconds, not pictures, so a slow phone gets the same help
  line(s, hands, dt) {
    const o = s.out, n = homeCount(s), h = s.held, away = Math.hypot(s.p.e[0] - SEATS[0], s.p.e[2] - SEATS[2]), at = homePortal(s), other = at < 0 ? -1 : 1 - at;
    if (at >= 0) this.had = true; if (s.fly.length) this.fired = true;
    if (o.run) return `Hoop ${o.run.i + 1} of ${o.run.h.rings.length}`;

    if (s.crossing) {
      const {d,launch}=s.crossing;
      if (this.ride?.d!==d) this.ride = {d,launch,trips:s.trips};
      return d.kind+' → '+d.to+(launch?'':d.kind==='Rope swing'?' · Jump at the bottom':' · Jump to let go');
    }
    // A catapult lets go at takeoff. Keep its name until touchdown. Walking
    // onto the other bank shouldn't immediately suggest going straight back.
    if (this.ride) {
      const {d,trips}=this.ride;
      if (!o.ridingUntil || s.rope || trips!==s.trips) this.ride=null;
      else if (this.inFlight(s)) return d.kind+' → '+d.to;
      else if (Math.hypot(s.p.e[0]-d.b[0],s.p.e[2]-d.b[2])>6) this.ride=null;
      else this.ride.landed ??= s.time;
    }
    if (o.club?.pin && !h?.it?.lost && h?.name!=='kevin') return prompt(s);
    if (h?.it?.cargo==='cone') return 'Throw it near loose things to set off a chain';
    if (s.rope?.yank) return 'Incoming!';
    if (s.rope) return 'Hold to reel in · Tap to let go';
    if (!o.blitz && !h?.it?.lost && h?.name!=='kevin') {
      const d=o.dock, returning=this.ride?.d;
      const arriving=!h && !o.ridingUntil && s.time-o.arrivedAt<5;
      if (d) {
        // Someone stepping off the Express can be beside a ramp. Let them
        // read the activity until they step into the approach lane.
        const x=s.p.e[0]-d.a[0], z=s.p.e[2]-d.a[2];
        const inLane=Math.abs(x*d.dz-z*d.dx)<1.1 && x*d.dx+z*d.dz<-.5;
        const facing=-Math.sin(s.p.yaw)*d.dx-Math.cos(s.p.yaw)*d.dz;
        if ((!arriving || inLane) && (returning?.from!==d.to || facing>.4))
          return d.kind+' → '+d.to+' · Walk along the arrows';
      }
      if (arriving) return o.arrivalName+' · '+o.arrivalTip;
      if (returning && s.time-this.ride.landed<4) return returning.to+' · '+activities.get(returning.to);
    }
    if (s.plunger && !h && !o.blitz) {
      const tip = this.once('plunger', 'Stick yanks loose things · Hold on walls to reel', 7, dt);
      if (tip) return tip;
    }
    if (o.blitz) return 'Bloom Blitz · ' + Math.ceil(o.blitz.end - s.time) + ' s · Pots on target ' + o.blitz.score;
    if (o.zone === 'Bloom Depot' && !h?.it?.lost && h?.name !== 'kevin') {
      if (h?.it?.cargo === 'clock') return 'Throw the clock onto the target for a 30-second round';
      if (h?.it?.cargo === 'pot') return 'Throw the pot onto the glowing target';
      if (!h) return this.once('bloom', 'Paint behind the clock or link a door under a pot', 8, dt)
        || this.once('blitz', 'Land the clock on the target to start Bloom Blitz', 8, dt);
    }
    if (o.zone === 'Baggage Returns') {
      if (h?.it?.cargo) return 'Throw through the yellow frame from the dotted line';
      if (!h) return this.once('returns', 'Grab something from either counter', 7, dt);
    }
    if (h?.it?.cargo && away < 35) return 'Take it to Baggage Returns, right of the train';
    if (h?.name === 'kevin') return Math.hypot(s.p.e[0] - LIFT[0], s.p.e[2] + 15) < 14 && s.p.e[1] < 0 ? 'Set him down in front of the escalator' : 'Carry Kevin to the escalator';
    if (h?.name === 'righty') { const l = s.bodies.find(b => b.name === 'lefty'); return S.len(S.sub(l.c, s.p.e)) < 12 ? 'Put the two of them together' : 'Lefty misses him. He is at the shoe store'; }
    if (h && !h.upright) { const t = NETS.some(n => Math.hypot(n.c[0] - s.p.e[0], n.c[2] - s.p.e[2]) < 9) && this.once('dunk', 'Jump, look up a bit and let go over the hoop', 9, dt); if (t) return t; }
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

    if (!s.on && S.inside(s.p.e, ROOF)) { const n = Math.ceil(due(s.p.e, s.time)); if (n < 16 || n > 51) return n < 4 || n > 51 ? 'Now. Step onto the roof of the train' : `Train in ${n}. Step onto its roof when it goes by`; const t = this.once('train', 'The express goes by here. You can ride on its roof', 9, dt); if (t) return t; }
    if (s.p.ground && !s.on && S.inside(s.p.e, BOARDS)) { const t = this.once('dive', 'The harder you land in the pool, the better the ducks like it', 9, dt); if (t) return t; }

    // the ray gun has a trick out here
    if (s.ray && (n || s.time > 9)) { const t = this.once('ray', 'Jump, then shoot down. The ray gun kicks', 10, dt); if (t) return t; }
    if (!s.ray && s.p.ground && (n > 0 ? s.time > 25 : s.time > 80)) { const t = this.once('gear', 'The ray gun can do more than doors out here. It is in Your gear', 8, dt); if (t) return t; }

    if (!h && s.p.ground && away>40) {
      const [x,,z]=s.p.e;
      if (x>=-78 && x<=-39 && Math.abs(z-13.9)<2.5)
        return 'Suspension bridge → '+(Math.sin(s.p.yaw)>0?'Court':'Gum Garden');
      const tip=o.arrivedAt===undefined && this.once('islandRides','Follow the striped ramps to ride between islands',6,dt);
      if (tip) return tip;
    }

    // who else is out here
    if (!h && s.time > 26 && !((this.shown.folks || 0) >= 9) && s.bodies.some(b => b.it?.who && S.len(S.sub(b.c, s.p.e)) < 6)) { const t = this.once('folks', 'Goofs live out here. What they are up to is in the menu, under To do', 9, dt); if (t) return t; }

    // the portal at home
    if (at >= 0) { const t = this.once('stays', `${COLORS[at]} stays here. Shoot ${COLORS[other]} at another island, then step into ${COLORS[at]}`, 9, dt); if (t && away < 40) return t; }
    if (n > 0 && at < 0 && !this.had && away < 26) { const t = this.once('leave', 'The rest are far off. Paint the ground here and leave that door behind', 14, dt); if (t) return t; }
    if (n === 0 && at < 0 && this.fired && s.time > 1) { const t = this.once('shot', 'Leave one door on the plaza. Then every block is one step from home', 7, dt); if (t) return t; }

    if (o.club && !h && s.time>27 && away<40) {
      const msg=this.once('club','Pause → Stunt Club · Race your ghost or try a dare',5,dt);
      if (msg) return msg;
    }
    // the first minute
    if (n === 0) {
      const t = s.time; if (t < 5.5) return 'Sixteen blocks got lost out here. Bring them home';
      const pip = s.bodies.find(b => b.it?.lost?.name === 'Pip'), d = pip ? S.len(S.sub(pip.c, s.p.e)) : 99;
      if (d < 4) return 'Press Grab to pick Pip up'; if (t < 26 && d < 45 && (o.zone==='Home' || d<12)) return 'There is one. Walk over to him'; if (t < 60) return this.once('call', 'Call, and they shout back', 8, dt);
    }
    return '';
  }
}
