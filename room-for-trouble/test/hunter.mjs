// A pushy player who hasn't read the hints. It grabs things, runs, throws them at whatever looks breakable, wedges doors,
// stands on pads and shoots portals at likely spots, over and over. If it gets out of a room without doing what the
// room is about, that's a shortcut, and it prints every move so somebody can repeat it.
//   node test/hunter.mjs [room or part of a name] [runs in each room] [seed]
import * as S from '../sim.js'; import { LEVELS, THICK } from '../levels.js'; import { Player } from './player.mjs'; import { dice } from './kit.mjs';

// what each room is about. g.seen counts what happened during the run
const did = (...ks) => g => ks.every(k => g.seen[k]);
export const IDEA = {
  'Mind the gap': g => g.s.trips > 0, 'Look up': g => g.s.trips > 0, 'Fall fast': g => g.s.trips > 0, 'Heavy lifting': did('bang', 'padon', 'bodywarp'), 'Boing': did('boing', 'bang'),
  'Gertie': did('faint', 'padon', 'warp'), 'Duchess': did('purr', 'padon'), 'Flop': did('slapped', 'warp'), 'Tiny': g => g.seen.padon && g.seen.bodywarp, 'Everyone at once': did('purr', 'faint', 'warp'),
  'Hot floor': g => g.air >= 1, 'Fall forever': g => g.s.top > 18, 'Keep going': did('boing', 'warp', 'smash'), 'Flop Airlines': g => g.seen.slapped && g.air >= 1, 'Frequent flyer': g => g.air >= 2,
  'Step stool': did('stand'), 'Special delivery': did('padon'), 'Knock knock': g => g.broke?.hard >= THICK, 'Catapult': g => g.seen.launched, 'Good kitty': g => g.seen.padon && g.seen.door2 && (g.seen.nudge || g.cat),
  'Definitely a Block': g => g.seen.padon, 'Keep an eye on him': g => g.seen.padon && g.s.trips + g.s.shots > 0, 'Batter up': g => g.swung, 'Return to sender': did('launched', 'padon'), 'Moving day': g => g.broke?.hard >= THICK && g.seen.padon > 1
};

// the step a shortcut would skip to, even if the hunter never finds its way out from there
export const STEP = { 'Knock knock': g => g.broke && g.broke.hard < THICK, 'Batter up': g => g.broke && !g.swung, 'Moving day': g => g.broke && g.broke.hard < THICK };

const R = (a, b) => a + Math.random() * (b - a), one = a => a[Math.random() * a.length | 0], mid = b => [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2);
// places worth aiming at: glass, pads, the door, the way out, and whatever flat spot is straight across or above them
function targets(L) {
  const t = []; for (const k of L.crack) if (!k.gone) t.push(mid(k)); for (const P of L.pads) { const c = mid(P); t.push(c, [c[0], c[1] + 9, c[2]]); } if (L.door) t.push(mid(L.door)); t.push(mid(L.goal)); if (L.tee) t.push(mid(L.tee.at)); for (const o of L.things || []) t.push(o.at); return t;
}
const box = (L, p) => L.air.some(b => S.inside(p, b, -.3));
const spot = L => { for (let i = 0; i < 40; i++) { const a = one(L.air), p = [R(a.min[0], a.max[0]), a.min[1] + .1, R(a.min[2], a.max[2])]; if (box(L, [p[0], p[1] + 1, p[2]]) && !S.inSolid([p[0], p[1] + .5, p[2]])) return p; } return L.start; };
const dir = () => S.norm([R(-1, 1), R(-1, 1), R(-1, 1)]);

const MOVES = {
  take(g) { const free = g.s.bodies.filter(b => !b.nograb && !b.off && !b.held && Math.abs(b.c[1] - g.at[1]) < 3); if (g.s.held || !free.length) return; g.take(one(free), 1); },
  // the big one: line up, run, maybe jump, throw. At an edge it throws just before it falls off
  hurl(g, L, aim) {
    if (!g.s.held) return MOVES.take(g); const at = aim || one(targets(L)), far = () => Math.hypot(at[0] - g.at[0], at[2] - g.at[2]);
    if (Math.random() < .7) { const back = R(1, 7), l = far() || 1, x = g.at[0] - (at[0] - g.at[0]) / l * back, z = g.at[2] - (at[2] - g.at[2]) / l * back; g.walk(x, z, { near: .4, max: 2.5 }); } else { const p = spot(L); g.walk(p[0], p[2], { near: .5, max: 3 }); }
    const up = Math.random() < .5 ? R(0, .6) * far() : at[1] - g.at[1] + R(-.1, .5) * far(); g.look([at[0], g.at[1] + up, at[2]], .06, 1.5);
    const run = Math.random() < .5 ? R(0, 1) : 3, jump = Math.random() < .35 ? R(.1, .6) : -1; let t = 0;
    const edge = () => { const f = S.forward(g.s), l = Math.hypot(f[0], f[2]) || 1; return g.p.ground && !S.castWalls([g.at[0] + f[0] / l * .45, g.at[1] - .5, g.at[2] + f[2] / l * .45], [0, -1, 0], 2.2); };
    g.until(() => t >= run || edge() || (t > .3 && Math.hypot(g.p.v[0], g.p.v[2]) < 1), 3, () => { if (jump >= 0 && t <= jump && t + 1 / 60 > jump) g.jump(); t += 1 / 60; return { y: 1 }; }); if (g.s.held) g.press(0); g.wait(R(.3, 2), Math.random() < .5 ? { y: -1 } : {});
  },
  // somebody who's good at basketball: standing, running or jumping, with the angle worked out so it comes down on the target, give or take a few degrees
  lob(g, L, aim) {
    if (!g.s.held) MOVES.take(g); if (!g.s.held) return; const at = aim || one(targets(L)), p = spot(L), run = Math.random() < .5 ? 4.4 : 0, up = Math.random() < .6 ? 5.4 : 0; g.walk(p[0], p[2], { near: .5, max: 3 });
    const far = Math.max(.3, Math.hypot(at[0] - g.at[0], at[2] - g.at[2]) - (run ? 2.2 : 0)), high = at[1] - g.at[1] - .3, miss = a => { const r = a * Math.PI / 180, t = far / (9.5 * Math.cos(r) + run); return Math.abs((9.5 * Math.sin(r) + 1.6 + up) * t - 8 * t * t - high); };
    let ways = []; for (let a = -10; a <= 84; a += 2) if (miss(a) < .5) ways.push(a); if (!ways.length) { let best = 0; for (let a = -10; a <= 84; a += 2) if (miss(a) < miss(best)) best = a; ways = [best]; }
    const a = (one(ways) + R(-3, 3)) * Math.PI / 180; g.look([g.at[0] + (at[0] - g.at[0]) * 9, g.at[1] + Math.tan(a) * Math.hypot(at[0] - g.at[0], at[2] - g.at[2]) * 9, g.at[2] + (at[2] - g.at[2]) * 9], .05, 1.5);
    if (run) g.wait(R(.4, .7), { y: 1 }); if (up && g.p.ground) { g.jump(); g.wait(R(.02, .12), { y: run ? 1 : 0 }); } if (g.s.held) g.press(0); g.wait(R(.8, 2.4), Math.random() < .5 ? { y: -1 } : {});
  },
  set(g, L) { if (!g.s.held) return MOVES.take(g); const at = one(targets(L).filter(t => t[1] < g.at[1] + .5)) || L.start; const a = R(0, 6.3); g.walk(at[0] + Math.sin(a) * 1.5, at[2] + Math.cos(a) * 1.5, { near: .2, max: 4 }); g.look([at[0], g.feet + .25, at[2]], .06, 1.5); if (g.s.held) g.grabButton(); g.wait(.8); },
  pair(g, L) { if (g.s.held) g.grabButton(); for (const k of [0, 1]) MOVES.shot(g, L, k); },
  shot(g, L, k = one([0, 1])) {
    if (g.s.held) return; const t = one(targets(L)), across = [t[0], R(.8, 4), one(L.air).max[2]], over = [t[0], t[1] + 20, t[2]], near = S.add(g.at, [R(-2, 2), -1.6, R(-2, 2)]), any = S.add(g.at, S.mul(dir(), 6)); g.look(one([t, across, over, near, any, any]), .1, 1.2); g.press(k); g.until(() => !g.s.fly.length, .4);
  },
  // both colors at the same spot, at the foot of a pane, a door or a post. If the second one opens behind it, take somebody along and go through
  sneak(g, L) {
    if (g.s.held) g.grabButton(); const b = one(S.extras(g.s, .95).filter(b => b.max[1] - b.min[1] > 1.2)); if (!b) return; const p = [R(b.min[0] - .9, b.max[0] + .9), b.min[1], R(b.min[2] - .9, b.max[2] + .9)]; g.walk(p[0], p[2], { near: R(1.2, 3), max: 4 });
    for (const k of [0, 1]) { g.look(p, .03, 1.2); g.press(k); g.until(() => !g.s.fly.length, .4); } if (Math.random() < .8) MOVES.take(g); MOVES.into(g); if (g.s.held) MOVES.set(g, L);
  },
  into(g) { const k = one([0, 1]); if (!S.openPair(g.s)) return; const c = g.s.portals[k].c, n = g.s.trips; g.walk(c[0] - g.s.portals[k].n[0] * .5, c[2] - g.s.portals[k].n[2] * .5, { near: .08, max: 4, stop: () => g.s.trips > n }); g.wait(R(0, 1)); },
  feed(g) { const k = one([0, 1]), p = g.s.portals[k]; if (!g.s.held || !S.openPair(g.s)) return MOVES.take(g); if (p.n[1] > .5) { try { g.dropIn(k, one([[0, 1], [1, 0], [0, -1], [-1, 0]])); } catch { return; } if (Math.random() < .7) { g.wait(R(0, 3)); MOVES.shot(g, S.LV, 1 - k); } } else { g.walk(p.c[0] + p.n[0] * 3, p.c[2] + p.n[2] * 3, { near: .5, max: 3 }); g.look(p.c, .05, 1); g.until(() => false, R(0, .5), { y: 1 }); if (g.s.held) g.press(0); g.wait(1); } },
  out(g, L) { const G = mid(L.goal); g.walk(G[0], G[2], { near: .1, max: R(1.5, 5) }); },
  door(g, L) { const D = mid(L.door || L.goal); g.walk(D[0], D[2] + R(-.6, .6), { near: .25, max: 4 }); if (g.s.held && Math.random() < .6) g.grabButton(); },
  onto(g, L) { if (!L.pads.length) return; const P = mid(one(L.pads)); g.walk(P[0], P[2], { near: .3, max: 4 }); g.wait(R(0, 1.5)); },
  roam(g, L) { const p = spot(L); if (Math.random() < .5) g.jump(); g.walk(p[0], p[2], { near: .4, max: R(.5, 3) }); },
  stay(g) { g.wait(R(.2, 2.5)); },
  leap(g) { const a = R(0, 6.3); g.look(S.add(g.at, [Math.sin(a), 0, Math.cos(a)]), .2, 1); let t = 0; g.until(() => (t += 1 / 60) > .5, .6, () => { if (t > .2 && t < .23) g.jump(); return { y: 1 }; }); g.wait(.5); }
};
// one idea, over and over, a bit different every time. Most people play like this
const STUBBORN = {
  throwing(g, L) { const at = one(targets(L)); for (let i = 0; i < 5 && !news(g); i++) { MOVES.take(g); MOVES.hurl(g, L, at); } },
  lobbing(g, L) { const at = one(targets(L)); for (let i = 0; i < 5 && !news(g); i++) MOVES.lob(g, L, at); },
  stacking(g, L) { for (let i = 0; i < 3 && !news(g); i++) { MOVES.take(g); MOVES.set(g, L); } },
  sneaking(g, L) { for (let i = 0; i < 6 && !g.won; i++) { try { MOVES.sneak(g, L); } catch (e) { if (/CHEAT/.test(e.message)) throw e; } MOVES.out(g, L); } },
  looping(g, L) { if (g.s.held) g.grabButton(); g.look(S.add(g.at, [R(-1, 1), -2, R(-1, 1)]), .1, 1); g.press(0); g.look(S.add(g.at, [.01, 4, 0]), .1, 1); g.press(1); g.wait(.4); for (let i = 0; i < 3 && !news(g); i++) { MOVES.take(g); MOVES.feed(g, L); } }
};
// something just opened or broke: go and see
const news = g => { const n = (g.seen.smash || 0) + (g.seen.padon || 0) + (g.seen.door2 || 0); if (n === g.old) return false; g.old = n; return true; };
const BAG = ['take', 'take', 'hurl', 'hurl', 'lob', 'lob', 'set', 'set', 'pair', 'pair', 'sneak', 'shot', 'into', 'into', 'feed', 'feed', 'out', 'out', 'out', 'door', 'onto', 'roam', 'stay', 'leap'];

// one run. Hands back the player: g.won, and g.told is the story
export function hunt(room, seed, seconds = 50) {
  dice(seed); const g = new Player(room, { wobble: 8 }); g.air = 0; g.swung = false; g.old = 0;
  g.watch = () => { const n = g.seen.launch || 0; if (!g.p.ground) g.air += n - (g.shotsWas || 0); g.shotsWas = n; if (S.LV.tee && g.seen.slapped && !g.swung) g.swung = true; if (g.who('cat')?.mode === 'stalk') g.cat = true; };
  while (g.s.time < seconds && !g.won) { const t0 = g.s.time; try { const k = Math.random(); if (k < .45) STUBBORN[one(['throwing', 'throwing', 'lobbing', 'lobbing', 'stacking', 'looping', 'sneaking', 'sneaking'])](g, S.LV); else MOVES[one(BAG)](g, S.LV); if (Math.random() < .5) MOVES.out(g, S.LV); } catch (e) { if (/CHEAT/.test(e.message)) throw e; } if (g.s.time === t0) g.wait(.1); }
  g.wise = g.won && !!IDEA[S.LV.name](g); g.early = !!STEP[S.LV.name]?.(g); return g;
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const [want = '', runs = '40', seed = '1'] = process.argv.slice(2); let short = 0;
  LEVELS.forEach((l, i) => { if (want && !l.name.toLowerCase().includes(want.toLowerCase()) && String(i + 1) !== want) return; let wins = 0, tricks = [], early = 0; const t0 = Date.now(); for (let r = 0; r < +runs; r++) { const g = hunt(l.name, +seed * 7919 + i * 1009 + r * 13); wins += g.won; early += g.early; if ((g.won && !g.wise) || g.early) tricks.push(g); } short += tricks.length;
    console.log(`${String(i + 1).padStart(2)} ${l.name.padEnd(20)} got out ${wins}/${runs}, without the idea ${tricks.length}${early ? ` (${early} got past the glass)` : ''}   ${((Date.now() - t0) / 1000).toFixed(0)} s`); for (const g of tricks.slice(0, 2)) console.log('       ' + g.told.slice(-9).join(' > ') + (g.won ? ' > out at ' + g.s.time.toFixed(0) + ' s' : ' > past the glass')); });
  console.log(short ? short + ' shortcuts' : 'no shortcuts'); if (short) process.exitCode = 1;
}
