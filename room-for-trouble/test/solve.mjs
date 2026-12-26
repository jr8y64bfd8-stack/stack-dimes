// How every room is meant to be solved, as something a player does with two thumbs. SPOILERS.
// g is a Player (player.mjs), so nothing in here can do what a thumb can't. The same scripts run without a screen
// (rooms.test, blocks.test, fly.test) and in the real page with touch events (thumbs.mjs).
import * as S from '../sim.js'; import { LEVELS } from '../levels.js'; import { around } from '../bodies.js';
import { f1 } from './player.mjs';
const mid = P => [(P.min[0] + P.max[0]) / 2, (P.min[2] + P.max[2]) / 2];
const pad = (g, i = 0) => g.s.pads[i].on, glassGone = () => S.LV.crack[0].gone;
// run at a spot, jump, and land on whatever is there
const hop = (g, x, z, top, from = 1.75) => { let jumped = false; const ok = g.until(() => jumped && g.p.ground && Math.abs(g.feet - top) < .12, 4, () => { const d = Math.hypot(g.at[0] - x, g.at[2] - z); if (!jumped && d < from && g.p.ground) { g.jump(); jumped = true; } return { ...g.toward(x, z, d > .1 ? Math.min(1, d * 2.2) : 0), ...g.swipe([x, top, z]) }; }); if (!ok) g.fail('jumped and missed, feet at ' + g.feet.toFixed(2)); g.settle(1); };
// jump and keep pushing one way until you're up on something
const climb = (g, dir, high) => { g.look(S.add(g.at, S.mul(dir, 3))); g.jump(); g.until(() => g.p.ground && g.feet > high, 2, () => g.toward(g.at[0] + dir[0], g.at[2] + dir[2])); if (g.feet < high) g.fail('did not get up there, feet at ' + g.feet.toFixed(2)); g.settle(1); };

// the loop: put him in the floor, let him fall round and round, then tap the wall you want him to come out of
export const loopAt = (g, b, floor, roof, wall, rounds = 4) => {
  g.portal(0, floor); g.portal(1, roof); g.take(b); const k = g.s.portals[0].c, side = Math.abs(g.at[0] - k[0]) > Math.abs(g.at[2] - k[2]) ? [Math.sign(g.at[0] - k[0]), 0] : [0, Math.sign(g.at[2] - k[2])]; g.dropIn(0, side); const n = b.trips;
  g.need(g.until(() => b.trips >= n + rounds, 9), `he fell out of the loop after ${b.trips - n} rounds, at ${f1(b.c)}`); g.tap(wall);
  g.need(g.until(glassGone, 4), `the glass held. Lamps ${g.tink?.lamps ?? 'none'}, he is at ${f1(b.c)}`); g.wait(.8);
};

// flying: every time the marker shows up on the hot floor, tap it. think: how long it takes you to react, in seconds of your own time
const fly = (g, { taps = 9, think = .22, then } = {}) => {
  let seen = 0, done = 0; const G = S.LV.goal, x = (G.min[0] + G.max[0]) / 2, z = (G.min[2] + G.max[2]) / 2, H = S.LV.hall, across = H.max[0] - H.min[0] > H.max[2] - H.min[2] ? 0 : 2;
  for (let i = 0; i < 60 * 14 && !g.won; i++) {
    const m = g.hands.mark, open = m && m.land.hot && m.land.portal < 0 && !g.s.fly.length; if (g.s.burn > 0) g.fail('burned');
    seen = open ? seen + 1 / 60 : 0; if (open && done < taps && seen > think) { g.tap(m.land.p); done++; seen = 0; then?.(g, done); continue; }
    if (g.p.ground && g.s.trips) { const inLine = across ? Math.abs(g.at[0] - x) < .6 : Math.abs(g.at[2] - z) < .6; g.frame({ ...(inLine ? g.toward(x, z) : across ? g.toward(x, g.at[2]) : g.toward(g.at[0], z)) }); continue; }
    g.frame();
  }
  g.need(g.won, 'never got to the end, ' + done + ' taps');
};
// get a running start at the portal in the floor below the ledge
const dive = (g, max = 4) => { const k = g.s.portals[1].c, n = g.s.trips; g.need(g.until(() => g.s.trips > n, max, () => (g.p.ground ? { ...g.toward(k[0], k[2]), ...g.swipe([k[0], g.at[1] - 1, k[2] - 1]) } : g.toward(k[0], k[2], .3))), 'missed the portal below the ledge'); };
// the fence she's behind
const PEN = { 'Gertie': { min: [-7, 0, -6], max: [7, 9, 6] }, 'Everyone at once': { min: [-7, 0, -3.5], max: [7, 9, 7] } };
// butted over the fence? There are steps to get back in. A spot in front of them, and one behind them
const STEPS = { 'Gertie': [[-9.2, 3.2], [-5, 3.2]], 'Everyone at once': [[1.6, 9], [1.6, 4.9]] };
const home = g => {
  const L = PEN[S.LV.name], [a, b] = STEPS[S.LV.name], side = () => (g.at[0] < L.min[0] ? -1 : g.at[0] > L.max[0] ? 1 : 0), left = a[0] < L.min[0], z = L.max[2] + 2; if (g.feet > 2.2 || (!side() && g.at[2] < L.max[2])) return;
  g.settle(2); if (side() > 0) g.walk(L.max[0] + 2, z, { near: .6 }); if (left ? side() >= 0 : side() < 0) g.walk(L.min[0] - 2, z, { near: .6 }); g.walk(...a, { near: .3 }); g.walk(...b, { near: .4 });
};
// Gertie runs at you. Stand so the pad is between you and her, and shoot the floor next to her when she's on it
const lure = (g, goat, P, shot, max = 70) => {
  const [px, pz] = mid(P), L = PEN[S.LV.name], on = () => { const k = around(goat.b, .9); return k.min[0] < P.max[0] - .15 && k.max[0] > P.min[0] + .15 && k.min[2] < P.max[2] - .15 && k.max[2] > P.min[2] + .15; };
  for (let i = 0; i < max * 60; i++) {
    if (g.p.ground) home(g); if (on() && goat.mode !== 'out' && g.p.ground) { shot(); g.until(() => !g.s.fly.length, .5); g.wait(.1); if (goat.mode === 'out') { g.wait(.7); if (on()) return true; } }
    const c = goat.b.c, d = S.norm([px - c[0], 0, pz - c[2]]), wx = Math.max(L.min[0] + .6, Math.min(L.max[0] - .6, px + d[0] * 2.3)), wz = Math.max(L.min[2] + .6, Math.min(L.max[2] - .6, pz + d[2] * 2.3)), k = Math.min(1, 9.5 / Math.hypot(wx - c[0], wz - c[2])), tx = c[0] + (wx - c[0]) * k, tz = c[2] + (wz - c[2]) * k, far = Math.hypot(tx - g.at[0], tz - g.at[2]); // (she doesn't see you from more than 11 m away)
    g.frame({ ...(far > .3 && goat.mode !== 'charge' ? g.toward(tx, tz) : {}), ...g.swipe([c[0], .6, c[2]]) });
  }
  return false;
};
// stand between Flop and the portal on the low wall, and let him swing
const slapped = (g, wallX, z) => { const flop = g.who('flop'); for (let i = 0; i < 3; i++) { if (PEN[S.LV.name]) home(g); if (g.walk(wallX - .6, z + 2.6, { near: .2, max: 5 })) break; } const n = g.s.trips; g.walk(wallX - .62, z, { near: .12, max: 4, face: [0, 2, -8], stop: () => g.s.trips > n }); return g.until(() => g.s.trips > n, 4, () => (g.at[0] > flop.at[0] + 1.7 && flop.mode !== 'wind' ? g.toward(flop.at[0], z, .5) : {})); };
// bouncing: on the way up, fly into the broken board. Tells you if that was the first hit or the last one
export const boardHit = (g, max = 14) => { let up = false; const hits = () => (g.seen.half || 0) + (g.seen.bang || 0), n = hits(); g.until(() => hits() > n || (g.p.ground && g.feet > 6.9), max, () => { if (g.p.v[1] > 14) up = true; else if (g.p.ground || (g.p.v[1] < 0 && g.at[1] < 7)) up = false; if (up || (g.at[1] > 8.6 && g.at[2] < -3)) return g.at[1] > 5 ? { ...g.toward(0, -6), ...g.swipe([0, g.at[1], -8]) } : {}; return g.p.ground ? {} : g.toward(0, 2, Math.min(1, Math.hypot(g.at[0], g.at[2] - 2))); }); return hits() > n ? (g.seen.bang ? 'on' : 'half') : g.feet > 6.9 ? 'over' : 'missed'; };
// flying up out of the floor: steer for the ledge until you're standing on it
const ledge = (g, x, z, high, max = 5) => g.until(() => g.p.ground && g.feet > high, max, () => ({ ...g.toward(x, z), ...g.swipe([x, g.at[1], z - 1]) }));

export const SOLVE = {
  // ---------- learning ----------
  'Mind the gap'(g) { g.settle(); g.portal(0, [-2.6, 1, -11]); g.portal(1, [4, 1, 3]); g.into(1); g.settle(); g.go(0, -9.6); g.exit(); },
  'Look up'(g) { g.wait(.3); g.portal(0, [2.5, 8, -4.3]); g.portal(1, [2, 0, 2.5]); g.into(1); g.settle(); g.need(g.feet > 4.4, 'not on the shelf'); g.go(0, -5); g.exit(); },
  'Fall fast'(g, { high = 7.6 } = {}) {
    g.wait(.3); g.go(1.2, 2.15, { near: .06, slow: true }); g.portal(0, [1.2, -16, -1.2], 1.6); g.go(1.2, 3, { near: .2 }); g.portal(1, [-1, high, 5], 1.6); const k = g.s.portals[0].c;
    const up = g.until(() => g.s.trips && g.p.ground, 7, () => (g.s.trips ? { ...g.toward(0, -8), ...g.swipe([0, g.at[1] - .5, -9]) } : g.toward(k[0], k[2], g.p.ground ? 1 : .2))); g.need(up && g.feet > 2.9, 'fell short'); g.exit();
  },
  'Heavy lifting'(g) {
    const b = g.body('block'); g.wait(.3); g.need(b.off, 'he should be stuck in the machine'); g.walk(-1.5, -5, { stop: () => g.seen.bang, max: 4 }); g.need(g.seen.bang && !b.off, 'the machine never gave him up'); g.go(-1.5, -2.6, { near: .4 }); g.still(b); g.portal(0, [4.7, 11, -3.6]); g.portal(1, [-3.4, 0, .6]); g.take(b); g.dropIn(1, [1, 0]);
    g.need(g.until(() => pad(g), 4), 'block missed the pad, it is at ' + f1(b.c)); g.go(-5.5, -1.5, { near: .4 }); g.go(-5.5, -5); g.exit();
  },
  'Boing'(g, { x = 0, z = 2 } = {}) { // (the fall you come in with is good for one of the two hits, if you're quick. This is the way for everybody else)
    g.until(() => g.s.time > .5 && g.p.ground, 25, () => (Math.abs(g.at[0] + 4) > .5 ? g.toward(-4, 2.4) : {})); g.settle(); g.portal(0, [x, 14, z]); g.portal(1, [-3.7, 0, 2.4]); const hits = () => (g.seen.half || 0) + (g.seen.bang || 0); let got = '';
    for (let i = 0; i < 8 && !(g.seen.bang && g.feet > 6.9); i++) {
      if (g.feet > 6.9) { const n = hits(); g.go(0, -6.6, { near: .3, max: 4 }); g.walk(0, -4.3, { near: .1, max: 3, stop: () => hits() > n || g.feet < 6 }); g.until(() => g.p.ground, 4); continue; } // up on the platform, behind the board
      g.go(-2.9, 4.9, { near: .4, max: 5 }); g.into(1); got = boardHit(g); g.until(() => g.p.ground, 5);
    } g.need(g.seen.bang && g.feet > 6.9, 'never got up to the ledge with the board fixed, last try: ' + got); g.exit();
  },

  // ---------- the troublemakers ----------
  'Gertie'(g) {
    const goat = g.who('goat'), b = g.body('block'), P = S.LV.pads, [x, z] = mid(P[1]); g.wait(.2);
    for (let i = 0; i < 6 && !pad(g, 1); i++) { try { g.take(b); g.put(x, z, [0, 1.6]); } catch (e) { if (i === 5) throw e; g.settle(); } } g.need(pad(g, 1), 'could not get the block onto the pad past the goat');
    while (g.s.time < 400) { // she wakes up after ten seconds, so it can take a few goes
      const up = [6.2, 3.6, -6], [px, pz] = mid(P[0]); if (!g.s.portals[0] || S.len(S.sub(g.s.portals[0].c, up)) > 1.6) { g.walk(0, 3, { near: .5, max: 4 }); if (g.at[2] < 1) continue; try { g.portal(0, up, 1.6); } catch { g.settle(); continue; } } if (!lure(g, goat, P[0], () => { const e = g.at; g.look([e[0] + (px - e[0]) * .5, 0, e[2] + (pz - e[2]) * .5], .1); g.press(1); })) continue; const n = g.s.trips; if (!g.walk(g.s.portals[1].c[0], g.s.portals[1].c[2], { near: .05, max: 4, stop: () => g.s.trips > n }) || g.s.trips === n) continue; g.settle(1); if (g.feet < 2.4) continue;
      g.walk(4, -5, { near: .3, max: 3 }); g.walk(4, -9, { near: .1, max: 4 }); if (g.won) return; g.walk(4, -4, { near: .4, max: 2 }); g.walk(2, 2, { near: .5, max: 4 });
    }
    g.fail('she never held still for long enough');
  },
  'Duchess'(g) {
    const box = g.body('carton'), b = g.body('block'), cat = g.who('cat'), P = S.LV.pads, A = mid(P[0]), B = mid(P[1]); g.wait(.3); g.portal(0, [-4.6, 4.3, -6]); g.go(3.2, -2.6, { near: .4 }); g.portal(1, [3.2, 1, -6]); g.into(1); g.settle(); g.need(g.feet > 3.1, 'not up on the stand');
    g.take(box); g.go(0, 0, { near: .6 }); g.settle(); if (g.s.held !== box) g.take(box); g.put(A[0], A[1], [-1.6, 0]); g.need(!pad(g, 0), 'an empty box should not be enough'); g.need(g.until(() => cat.mode === 'box', 25), 'she never got in the box: ' + cat.mode); g.wait(.8); g.need(pad(g, 0), 'a cat in a box should be enough');
    g.take(b); g.put(B[0], B[1], [1.6, 0]); g.need(g.until(() => g.s.door >= 1, 6), 'the door stayed shut'); g.go(0, -5, { near: .4 }); g.exit();
  },
  'Flop'(g, { z = 1.4 } = {}) { g.wait(.3); g.go(1, 4.6, { near: .4 }); g.portal(0, [6, 1, z]); g.portal(1, [0, 0, -2.3]); g.need(slapped(g, 6, z), 'he never got you through'); g.need(ledge(g, 0, -5.5, 5.5), 'did not land on the ledge'); g.exit(); },
  'Tiny'(g) { const a = g.who('tiny'); g.wait(.3); g.go(-4.5, -.5, { near: .4 }); g.portal(0, [4.3, 6.5, 3.4]); g.look([0, 0, -4.4]); g.press(1); g.need(g.until(() => a.mode === 'down' && pad(g), 5), 'he is not on the pad: ' + a.mode + ' at ' + f1(a.b.c)); g.look([-6, 1, 1]); g.press(1); g.go(-1.6, -4, { near: .4 }); g.go(0, -6.4, { near: .4 }); g.exit(); },
  'Everyone at once'(g) {
    const P = S.LV.pads, goat = g.who('goat'), cat = g.who('cat'), box = g.body('carton'), [cx, cz] = mid(P[0]); g.wait(.2);
    for (let i = 0; i < 8 && !(cat.mode === 'box' && pad(g, 0)); i++) { try { if (cat.mode !== 'box' || !pad(g, 0)) { g.take(box); g.put(cx, cz, [0, 1.6]); } g.until(() => cat.mode === 'box' && pad(g, 0), 14); } catch (e) { if (i === 7) throw e; g.settle(); } } g.need(pad(g, 0), 'no cat in the box on the pad: ' + cat.mode);
    for (let i = 0; i < 12; i++) {
      home(g); g.walk(2, 5.8, { near: .4, max: 6 }); try { g.portal(0, [7, 1, 3]); } catch { g.settle(); continue; }
      if (!lure(g, goat, P[1], () => { g.look([-.3, 0, -2.5], .1); g.press(1); })) continue; if (!g.s.portals[1] || g.s.portals[1].c[2] > -1.2) continue;
      g.walk(2.4, 5.4, { near: .4, max: 5 }); if (!slapped(g, 7, 3)) continue; if (!ledge(g, 0, -5.5, 5.5, 4)) continue; g.walk(0, -9.2, { near: .1, max: 5 }); if (g.won) return; g.walk(0, -3, { near: .5, max: 2 }); g.settle();
    }
    g.fail('ran out of goes');
  },

  // ---------- flying ----------
  'Hot floor'(g, { high = 7.5, taps } = {}) { g.wait(.3); g.portal(0, [.3, high, 3], 1.6); g.go(0, .5, { near: .15 }); g.portal(1, [0, 0, -1.4]); dive(g); fly(g, { taps }); },
  'Fall forever'(g, { high = 12, rounds = 3 } = {}) {
    g.until(() => g.s.time > .5 && g.p.ground, 6); g.settle(); g.portal(1, [0, 4, 1]); g.portal(0, [0, 15, .6]); g.go(g.s.portals[1].c[0], g.s.portals[1].c[2], { near: .05, stop: () => g.s.trips > 0 }); g.need(g.until(() => g.s.trips >= rounds, 12), 'fell out of the loop');
    for (let i = 0; i < 200 && g.s.portals[0].n[1] < -.5; i++) { g.frame(g.swipe([g.at[0], high, 3])); const xy = g.screen([g.at[0], high, 3]); if (xy && !g.busy(xy) && Math.abs(xy[0] - 198) < 60 && !g.s.fly.length) g.tap([g.at[0], high, 3]); } g.need(g.s.portals[0].n[1] > -.5, 'the top portal never moved'); fly(g, { taps: 0 });
  },
  'Keep going'(g, { high = 9.4 } = {}) {
    g.wait(.3); g.portal(1, [0, 12, -12], 1.6); g.portal(0, [-4, high, -12], 1.6); let hop = false; g.need(g.until(() => g.p.ground && g.at[2] < -15.5, 20, () => { if (g.p.ground && g.at[2] < .5 && !hop) { hop = true; g.jump(); } return g.seen.boing ? {} : { ...g.toward(0, -4), ...g.swipe([0, 1, -6]) }; }), 'never got to the far side'); g.exit();
  },
  'Flop Airlines'(g, { high = 3 } = {}) { const flop = g.who('flop'); g.wait(.3); g.portal(0, [-1.5, high, 3], 1.6); g.go(-3, -2.7, { near: .25 }); g.go(-1.5, -2.8, { near: .15, slow: true }); g.need(g.until(() => g.seen.slapped, 5, () => (flop.mode === 'wind' ? {} : g.toward(0, -2.6, .5))), 'he never swung'); g.wait(.15); fly(g, { taps: 1, think: .15 }); },
  'Frequent flyer'(g, { high = 6.5, high2 = 6 } = {}) {
    g.wait(.3); g.portal(0, [-2, high, 3], 1.6); g.go(-2, .5, { near: .15 }); g.portal(1, [-2, 0, -1.4]); dive(g);
    fly(g, { taps: 1, then: g => { const to = [-8, high2, -4.5]; g.until(() => g.at[2] < -2.6, 2, () => g.swipe(to)); g.tap(to); } });
  },

  // ---------- all about the block ----------
  'Step stool'(g) {
    const b = g.body('block'); g.wait(.3); g.take(b); g.put(.4, -1.55, [0, 1.6]); g.need(b.c[2] < -.9, 'block is at ' + f1(b.c)); g.go(b.c[0], b.c[2] + 2.4, { near: .15, slow: true }); hop(g, b.c[0], b.c[2], b.c[1] + .3); climb(g, [0, 0, -1], 2.1);
    g.go(6.5, -4.3); g.portal(0, [6.6, 3.3, -2]); g.go(Math.max(-3.4, Math.min(3.4, b.c[0])), -2.35, { near: .15, slow: true }); g.tap([b.c[0], 0, b.c[2]]); g.need(g.until(() => b.c[1] > 2, 3), 'the block did not come up, it is at ' + f1(b.c)); g.still(b);
    g.take(b); g.put(8.4, -4, [-1.6, 0]); g.go(b.c[0] - 2.3, b.c[2], { near: .15, slow: true }); hop(g, b.c[0], b.c[2], b.c[1] + .3); climb(g, [1, 0, 0], 4.3); g.exit();
  },
  'Special delivery'(g, { high = 15.7 } = {}) {
    const b = g.body('block'); g.wait(.3); g.go(0, 2.5, { near: .1, slow: true }); g.portal(0, [0, 0, -.7]); g.portal(1, [0, high, 8]); g.take(b); g.go(0, 2.3, { near: .08, slow: true }); g.look([0, 11.6, 0], .03); g.wait(.3); g.grabButton();
    g.need(g.until(() => pad(g), 7), 'he landed at ' + f1(b.c)); g.wait(.8); g.go(-5, 5, { near: .4 }); g.go(-6.5, 3.5, { near: .3 }); g.exit();
  },
  'Knock knock'(g, { rounds = 3 } = {}) { const b = g.body('block'); g.wait(.3); loopAt(g, b, [-1.5, 0, .6], [-1.5, 10, .6], [0, 3.4, 6], rounds); g.go(0, -4); g.exit(); },
  'Catapult'(g, { spot = -2.9 } = {}) {
    const b = g.body('block'); g.wait(.3); g.go(0, 4.4, { near: .5 }); g.go(2.4, 1.2, { near: .4 }); g.portal(0, [0, 10.5, 2]); g.go(2.2, -3.6, { near: .4 }); g.go(0, spot, { near: .12, slow: true }); g.wait(.5); g.need(S.LV.rides[0].k < -.9, 'the wrong end is down'); g.tap([b.c[0], 0, b.c[2]]);
    const up = g.until(() => g.p.ground && g.feet > 6.9, 5, () => (g.at[1] > 6 || (!g.p.ground && g.p.v[1] < 9 && g.at[1] > 5) ? { ...g.toward(0, -8), ...g.swipe([0, g.at[1] - .5, -9]) } : {})); g.need(up, 'did not get up there, block ' + f1(b.c)); g.exit();
  },
  'Good kitty'(g) {
    const b = g.body('block'), [x, z] = mid(S.LV.pads[0]); g.wait(.3); g.take(b); g.put(x, z, [1.6, -.4]); g.need(pad(g), 'block missed the pad, it is at ' + f1(b.c)); g.go(0, -3, { near: .4 }); g.go(0, -7, { near: .4 });
    g.need(g.until(() => g.s.door2 >= 1, 25), 'she never pushed it, she is busy with: ' + g.who('cat').mode); g.exit();
  },
  'Definitely a Block'(g) {
    const b = g.body('block'), [x, z] = mid(S.LV.pads[0]); g.wait(.3); g.portal(0, [-3.7, 7, -3.4]); g.portal(1, [3, 0, 3.6]); g.into(1); g.settle(); g.need(g.feet > 3.9, 'not on the shelf'); g.take(b); g.go(0, 1, { near: .5 }); g.settle(); g.go(4.2, z, { near: .4 }); g.put(x, z, [-1.6, 0]); g.need(pad(g), 'the real one missed the pad, it is at ' + f1(b.c)); g.go(4, z, { near: .4 }); g.go(0, -4, { near: .4 }); g.exit();
  },
  // the hall is too long to run once he can't feel you looking, so you watch him through a portal the whole way down
  'Keep an eye on him'(g) {
    const b = g.body('fake'), [x, z] = mid(S.LV.pads[0]); g.wait(.3); g.walk(-4.6, 1.6, { max: 4, stop: () => g.seen.bang }); g.need(g.seen.bang, 'the lights are still off'); g.go(-3.4, 2.6, { near: .4 }); g.go(3.6, 2.8, { near: .4 }); g.go(7, 2.4, { near: .4 }); g.portal(0, [x, 1, 5]); g.go(3.8, 2.4, { near: .4 }); g.go(0, 0, { near: .4 }); g.portal(1, [0, 1, 5]); g.take(b); g.go(3.8, z, { near: .4 }); g.put(x, z, [-1.6, 0]); g.need(pad(g), 'he missed the pad, he is at ' + f1(b.c));
    g.go(3.4, z, { face: () => b.c, near: .3 }); g.need(pad(g), 'lost him on the way out of the nook'); g.go(0, -.6, { face: () => b.c, near: .2 }); g.look([0, 1.1, 5], .1, 1); g.need(pad(g), 'lost him turning to the portal'); g.walk(0, -16.4, { face: [0, 1.1, 5], near: .1, max: 7 }); g.need(g.won, 'lost him in the hall, pad ' + pad(g));
  },
  'Batter up'(g) {
    const b = g.body('block'); g.wait(.3); g.go(-1, -.2, { near: .3 }); g.portal(0, [6, 1, 1.9]); g.go(-3, .6, { near: .3 }); g.portal(1, [-3, 3.4, 6]);
    for (let i = 0; i < 6 && !glassGone(); i++) { g.take(b); g.go(1.3, -.9, { near: .15, slow: true }); g.throwAt([4.1, .9, 2]); g.until(glassGone, 3.4); } g.need(glassGone(), 'the glass held. Best was ' + (g.best || 0).toFixed(1)); g.need(g.seen.slapped, 'Flop never swung'); g.wait(1.2);
    g.go(-3, -1.5, { near: .3 }); for (let i = 0; i < 4 && !g.won; i++) { // (he can land on the pad by himself, in a spot where you bump him off again on your way past)
      if (!pad(g)) { g.take(b); g.go(-3, -3.8, { near: .3 }); g.put(-3, -5.8, [0, 1.6]); } if (!pad(g)) continue; const side = b.c[0] > -3 ? -4.6 : -1.4; g.walk(side, -4, { near: .3 }); g.walk(side, -7, { near: .3 }); g.walk(-3, -7.6, { near: .3 }); g.walk(-3, -11.4, { near: .1, max: 5 }); if (!g.won) g.walk(-3, -7.4, { near: .4 });
    } g.need(g.won, 'did not get out, pad ' + pad(g) + ', block at ' + f1(b.c));
  },
  'Return to sender'(g) {
    const b = g.body('block'); g.wait(.3); g.take(b); g.go(1.5, -1.1, { near: .1, slow: true }); g.look([0, .4, -1.1], .03); g.wait(.4); g.grabButton(); g.still(b, 3); g.need(Math.abs(b.c[0]) < .85 && b.c[2] < 0, 'block is not on the low end, it is at ' + f1(b.c));
    g.go(3, 3.2, { near: .3 }); g.portal(0, [0, 17, 3.8]); g.portal(1, [3.4, 0, .6]); g.into(1); g.need(g.until(() => pad(g), 6), 'block ended up at ' + f1(b.c)); g.settle(); g.go(-3.9, 0, { near: .4 }); g.go(-3.4, -5, { near: .4 }); g.exit();
  },
  // The way through that the audit found: the pen can't be looked into, so the real block goes in alone, from the ceiling
  'Moving day'(g) {
    const k = g.body('fake'), b = g.body('block'), pen = mid(S.LV.pads[0]), [x, z] = mid(S.LV.pads[1]); g.until(() => g.s.time > .5 && g.p.ground, 8); g.settle(); loopAt(g, k, [0, 0, 1], [0, 10, 1], [-6, 5.2, -3]);
    g.go(2.4, -1, { near: .3 }); g.portal(0, [pen[0], 10, pen[1]]); g.portal(1, [-1.8, 0, -1.6]); g.go(4.5, -2.8, { near: .4 }); g.take(b); g.go(3.5, -2, { near: .4 }); g.dropIn(1, [1, 0]); g.need(g.until(() => pad(g), 5), 'the real one is not on the pad in the pen, it is at ' + f1(b.c));
    g.go(4.6, z - .3, { near: .4 }); g.go(7.4, z - .6, { near: .3 }); g.portal(0, [x, 1, 6]); g.go(4.4, z - .6, { near: .4 }); g.go(0, 0, { near: .4 }); g.portal(1, [0, 1, 6]);
    if (k.c[0] > 5.6 && k.c[2] < -.5) g.go(4.5, -3, { near: .4 }); g.take(k); if (g.at[0] > 5.5 && g.at[2] < 0) g.go(4.5, -3, { near: .4 }); g.go(3.6, 1.6, { near: .5 }); g.go(4.8, z, { near: .3 }); g.put(x, z, [-1.6, 0]); g.need(pad(g, 1), 'he is not on the second pad, he is at ' + f1(k.c)); g.need(g.s.padOn, 'the first pad came off');
    g.go(4.4, z, { face: () => k.c, near: .25 }); g.need(g.s.padOn, 'lost him on the way out of the nook'); g.go(0, -.4, { face: () => k.c, near: .2 }); g.look([0, 1.1, 6], .1, 1); g.need(g.s.padOn, 'lost him turning to the portal'); g.walk(0, -16.4, { face: [0, 1.1, 6], near: .1, max: 7 }); g.need(g.won, 'lost him in the hall, pads ' + g.s.pads.map(q => q.on));
  }
};
