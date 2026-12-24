// Room for Trouble: how each hotel room is dressed. Only looks, no rules: the shape of a room is in levels.js.
//
// inks: up to four colors for each pattern (prints.js). paper, carpet: which pattern. runner: a long rug along the floor.
// air: how bright it is away from the lamps. lift: how the way out looks. furnish: what hangs where.
// Whatever hangs on a wall steps aside for a door. wood: gets every panel where no door fits, so that's where windows go.
import { bedstead } from './hotel.js';
const box = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1] }), N = [0, 0, 1], S = [0, 0, -1], E = [1, 0, 0], W = [-1, 0, 0]; // which way a wall looks
const G = 0xe2b04a;

export const SUITES = {
  // the lobby. Most of its floor is missing
  'Mind the gap': {
    inks: { keys: [0x1d5257, 0x25686c, 0xecc46c, 0x1f5b60], diamonds: [0x861f33, 0xa62a40, 0xd99b3d, 0x22324f], runner: [0x9c2436, 0xb23246, G, 0x22324f] }, paper: 'keys', carpet: 'diamonds',
    runner: [box(-1, -.1, 0, 1, .1, 6), box(-1, -.1, -11, 1, .1, -6)],
    furnish(r) {
      r.chandelier([0, 5, -3], 1.35, 1.1, 10); r.bowl([0, 5, 3.4]); r.sign('gap', [0, 3.72, -.4], N, 2.3, 5);
      for (const x of [-1.85, 1.85]) r.sconce([x, 2.05, -11], N); for (const z of [2.6, -8.5]) { r.sconce([-4, 2.05, z], E); r.sconce([4, 2.05, z], W); }
      r.picture('goat', [-2.95, 2, -11], N, .86); r.picture('cat', [2.95, 2, -11], N, .86); r.picture('view', [-4, 2.35, -3], E, 2); r.picture('tiny', [4, 2.1, -3], W, .95); r.picture('trunk', [-4, 2, 4.5], E, .8); r.picture('flop', [4, 2, .9], W, .8);
      r.picture('fake', [0, 2.05, 6], S, .95); for (const x of [-1.9, 1.9]) r.sconce([x, 2.05, 6], S);
    }
  },
  // the ballroom, with a gallery nobody built stairs for
  'Look up': {
    inks: { fans: [0x4a1f3d, 0x5f2b4f, 0xd9a94e, 0], shells: [0x1f2f57, 0x28477a, 0xd9a94e, 0x7a2140] }, paper: 'fans', carpet: 'shells', lift: { dial: .44, r: .3, bare: true },
    furnish(r) {
      r.chandelier([0, 8, 2.1], 1.9, 1.25, 10); r.picture('view', [0, 2.15, -2.5], N, 2.5); r.plate('up', [0, 3.75, -2.5], N, 2.1); for (const x of [-2.35, 2.35]) r.sconce([x, 2.2, -2.5], N);
      for (const z of [4.3, .1]) { r.sconce([-5, 2.2, z], E); r.sconce([5, 2.2, z], W); } r.picture('cat', [-5, 2.15, 2.2], E, 1); r.picture('fake', [5, 2.15, 2.2], W, 1); r.picture('goat', [-3.9, 2.1, -2.5], N, .8); r.picture('trunk', [3.9, 2.1, -2.5], N, .8); for (const x of [-2.32, 2.32]) r.sconce([x, 6.35, -6], N);
      r.picture('tiny', [0, 2.2, 6], S, 1.1); r.picture('flop', [-3.7, 2.1, 6], S, .8); r.picture('trunk', [3.7, 2.1, 6], S, .8); for (const x of [-2, 2]) r.sconce([x, 2.2, 6], S);
    },
    wood(r, all) { all.forEach(p => { if (p.ax === 0 && p.w[p.i === 1 ? 1 : 0] > .7) r.window(p.lo[2] < -4 ? 'sky2' : 'sky1', mid(p, 6.35), p.sg > 0 ? E : W, .58); }); }
  },
  // the lift shaft. The lift itself is somewhere else
  'Fall fast': {
    inks: { arrows: [0x1f2f57, 0x283d6b, 0xdcae52, 0], steps: [0x5a3a22, 0x7c5230, 0xdcae52, 0x233457] }, paper: 'arrows', carpet: 'steps', lift: { dial: .72, r: .34, bare: true },
    furnish(r) {
      for (const x of [-4, 4]) { r.sconce([x, 2.1, 3.5], x < 0 ? E : W); for (const y of [-1.2, -4.8, -8.2]) r.sconce([x, y, -1], x < 0 ? E : W); } r.plate('down', [0, 1.7, -4], N, 2.4); ['b1', 'b2', 'b3'].forEach((k, i) => { const y = -1.2 - i * 3.5; r.plate(k, [0, y, -4], N, 1.3); for (const x of [-2.4, 2.4]) r.sconce([x, y, -4], N); });
      r.picture('flop', [-2.6, 1.7, -4], N, .85); r.picture('goat', [2.6, 1.7, -4], N, .85); r.chandelier([0, 10, -7.4], 1.7, 1, 8); r.bowl([0, 10, 3.6]); for (const x of [-1.62, 1.62]) r.sconce([x, 5, -9], N);
      r.picture('tiny', [0, 2, 5], S, .95); for (const x of [-1.8, 1.8]) for (const y of [2.05, 6.9]) r.sconce([x, y, 5], S);
    },
    wood(r, all) { all.forEach(p => { if (p.w[p.i === 1 ? 1 : 0] < .7) return; if (p.ax === 0 && p.lo[1] < 6.4 && p.hi[1] > 7) r.window(Math.round(p.lo[2] * 2) & 1 ? 'sky1' : 'sky2', mid(p, 6.6), p.sg > 0 ? E : W, .56); if (p.ax === 2 && p.sg > 0 && Math.abs(p.lo[0] + p.hi[0]) > 5 && p.lo[1] < 7.1 && p.hi[1] > 7.1) r.window('sky2', mid(p, 7.1), N, .56); }); }
  },
  // the telephone hall. The booths got a little big
  'Heavy lifting': {
    inks: { bells: [0x1f4a38, 0x285c46, 0xe0b557, 0], diamonds: [0x6e1f33, 0x8e2c40, 0xd99b3d, 0x1f4a38] }, paper: 'bells', carpet: 'diamonds',
    furnish(r) {
      for (const x of [-3.4, 3.6]) r.chandelier([x, 7.5, 2.4], 2, 1.15); for (const z of [.3, 4.6]) r.sconce([-7, 2.2, z], E); r.sconce([7, 2.2, 4.9], W); for (const x of [-3.5, 3.2]) r.sconce([x, 2.2, 6], S); for (const x of [-3.55, -.25, 4.6]) r.sconce([x, 2.2, -6], N); r.sconce([7, 2.2, -3.6], W);
      for (const z of [1, 2.1, 3.2]) r.phone([7, 1.45, z], W); r.plate('phones', [7, 2.55, 2.1], W, 2); r.picture('view', [-7, 2.3, 2.4], E, 2.1); r.picture('tiny', [0, 2.1, 6], S, .95); r.picture('trunk', [1.25, 2, -6], N, .8); r.picture('fake', [-1.7, 2, -6], N, .8); for (const x of [3.2, 6]) r.picture(x < 5 ? 'cat' : 'flop', [x, 2, -6], N, .8);
    }
  },
  // the bridal suite. Please don't jump on the bed
  'Boing': {
    inks: { moons: [0x7f3f4e, 0x95525d, 0xf0c983, 0xf7dcc0], shells: [0x2b3a66, 0x35508a, 0xd9a94e, 0x8a3a4e] }, paper: 'moons', carpet: 'shells', lift: { dial: .5, r: .3, bare: true },
    furnish(r, L) {
      bedstead(r, L.jelly[0]); r.plate('bed', [0, 1.45, -4], N, 1.9); for (const x of [-1.75, 1.75]) r.sconce([x, 1.45, -4], N); r.picture('goat', [-3.1, 1.35, -4], N, .78); r.picture('cat', [3.1, 1.35, -4], N, .78);
      for (const z of [-1.4, 4.4]) { r.sconce([-5, 1.9, z], E); r.sconce([5, 1.9, z], W); } r.picture('view', [-5, 2, 1.5], E, 1.9); r.picture('tiny', [5, 1.95, 1.5], W, .95); r.picture('trunk', [0, 1.9, 6], S, .9); for (const x of [-2.6, 2.6]) r.sconce([x, 1.9, 6], S); for (const x of [-3.3, 3.3]) r.bowl([x, 12, -.675], .4); r.chandelier([0, 12, -5.4], 1.1, .8);
    },
    wood(r, all) { let n = 0; all.forEach(p => { if (p.w[p.i === 1 ? 1 : 0] < .7) return; if (p.ax === 2) { const c = mid(p, 5), q = Math.round((c[0] + 4.5) / 1.2); if (p.lo[2] > -5 && p.lo[1] < 5 && p.hi[1] > 5 && q % 2) r.window(q % 4 === 1 ? 'sky2' : 'sky1', c, p.sg > 0 ? N : S, .56); return; } const y = p.lo[2] < -4 ? 9.9 : 6.3; if (p.lo[1] > y || p.hi[1] < y) return; if (n++ % 2) r.window(n % 4 ? 'sky1' : 'sky2', mid(p, y), p.sg > 0 ? E : W, .56); else r.sconce(mid(p, y - .2), p.sg > 0 ? E : W); }); }
  }
};
// the middle of a panel, at a height
const mid = (p, y) => [0, 1, 2].map(i => i === 1 ? y : (p.lo[i] + p.hi[i]) / 2);
