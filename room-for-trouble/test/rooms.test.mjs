// Every room gets solved the way it's meant to be, by a player with two thumbs and nothing else (player.mjs), several times over.
// Then: what each character does, how far luck gets you, and six minutes of nonsense in every room.
import * as S from '../sim.js'; import { LEVELS } from '../levels.js'; import { upness } from '../bodies.js'; import assert from 'node:assert/strict';
import { Player, f1 } from './player.mjs'; import { SOLVE } from './solve.mjs'; import { suite, dice, SEED, QUICK } from './kit.mjs'; import { IDEA } from './hunter.mjs';
const { test, end } = suite(), DT = 1 / 120, N = +(process.env.N || (QUICK ? 1 : 5));

LEVELS.forEach((l, i) => test(`${i + 1} ${l.name}`, () => {
  const t = []; let shots = 0;
  for (let k = 0; k < N; k++) { dice(SEED * 1000 + k * 101 + i * 7); const g = new Player(l.name); try { SOLVE[l.name](g); } catch (e) { throw new Error(`run ${k + 1}: ${e.message}`); } assert(g.won); t.push(g.s.time); shots = Math.max(shots, g.s.shots); assert(IDEA[l.name](Object.assign(g, { air: 9, swung: !!g.seen.slapped })), 'it got out without doing what the room is about'); }
  return `${N} of ${N}, ${Math.min(...t).toFixed(0)}${Math.max(...t) - Math.min(...t) > 1 ? ' to ' + Math.max(...t).toFixed(0) : ''} s, ${shots} portals`;
}));
test('all 25 have a script', () => { assert.equal(LEVELS.length, 25); for (const l of LEVELS) assert(SOLVE[l.name] && IDEA[l.name], l.name); });

// ---------- the rooms that teach something ----------
test('1 falling in is not the end', () => { dice(SEED); const g = new Player('Mind the gap'); g.walk(0, -2, { max: 3 }); g.wait(1.5); g.need(g.feet < -3.5, 'did not fall in'); g.portal(0, [-2, 5, -8.4]); g.portal(1, [4, -3, g.at[2]]); g.into(1); g.settle(); g.need(g.feet > -.1, 'still down there'); g.go(0, -10); g.exit(); });
test('2 the strips really leave no room', () => { const g = new Player('Look up'); let n = 0; for (let x = -4.5; x <= 4.5; x += .25) for (let y = 4.8; y <= 7.8; y += .25) { const { hit, spot } = S.aim(g.s, 0, g.at, S.norm(S.sub([x, y, -6], g.at))); if (hit.p[2] > -5.7 || hit.n[2] < .5) continue; n++; assert(!spot, `a portal fits at ${x}, ${y}`); } assert(n > 100, 'only ' + n + ' shots got there'); return n + ' shots'; });
test('3 the higher the second portal, the farther you go', () => { const out = []; for (const high of [8.8, 7.6, 6.4]) { dice(SEED); const g = new Player('Fall fast'); SOLVE['Fall fast'](g, { high }); out.push(high + ' m'); } dice(SEED); const g = new Player('Fall fast'); assert.throws(() => SOLVE['Fall fast'](g, { high: 2 }), 'a low one should fall short'); return out.join(', ') + ' make it, 2 m does not'; });
test('3 there is a way back out of the pit', () => { dice(SEED); const g = new Player('Fall fast'); g.walk(0, -1, { max: 2 }); g.wait(2); g.need(g.feet < -9, 'not in the pit'); g.go(0, -3, { near: .4 }); g.portal(0, [1, 10, 3.6], 1.8); g.portal(1, [2, -10, -2], 1.8); g.into(1); g.settle(); g.need(g.feet > -.1, 'still in the pit'); });
test('5 plain hopping on the jelly gets you nowhere', () => { dice(SEED); const g = new Player('Boing'); g.go(0, 5, { near: .4 }); let hi = 0; g.jump(); g.until(() => false, 1, () => g.toward(0, 2)); for (let i = 0; i < 16; i++) { g.jump(); g.wait(1, g.toward(0, 2, .2)); hi = Math.max(hi, g.at[1]); } assert(hi < 5, 'reached ' + hi); return 'peak ' + hi.toFixed(1) + ' m'; });

// ---------- the troublemakers ----------
test('Gertie charges, hits, faints when a portal opens by her, and gets up again', () => { dice(SEED); const g = new Player('Gertie'), a = g.who('goat'); g.need(g.until(() => g.seen.butt, 16), 'never hit anybody'); g.settle(); g.go(-5, 4, { near: .6 }); g.portal(0, [5, 0, 4], 2); let ok = false; for (let i = 0; i < 6 && !ok; i++) { g.look(() => S.add(a.b.c, [0, -.5, .8]), .2); g.press(1); g.until(() => a.mode === 'out', .5); ok = a.mode === 'out'; } assert(ok, 'she never fainted'); g.wait(2); assert(upness(a.b) < .4, 'still standing'); g.wait(10); assert(upness(a.b) > .9, 'did not get up'); });
test('Duchess shoves a block off a pad, every time', () => { let off = 0; for (let r = 0; r < 8; r++) { dice(SEED * 50 + r); const g = new Player('Duchess'), b = g.body('block'), P = S.LV.pads[r % 2]; g.take(b); g.put((P.min[0] + P.max[0]) / 2, (P.min[2] + P.max[2]) / 2, [0, 1.6]); assert(g.s.pads[r % 2].on, 'block missed the pad'); off += g.until(() => !g.s.pads[r % 2].on, 30); } assert.equal(off, 8); return off + ' of 8'; });
test('Tiny bumps you, gets up after a fall and waddles home', () => { dice(SEED); const g = new Player('Tiny'), a = g.who('tiny'); g.walk(0, -3.2, { max: 6, stop: () => g.seen.bump }); g.need(g.until(() => g.seen.bump, 4), 'never bumped'); g.settle(); g.go(-4.5, -.5, { near: .4 }); g.portal(0, [-4, 6.5, 3], 1.6); g.look([0, 0, -4.4]); g.press(1); g.need(g.until(() => a.mode === 'down', 4), 'he did not fall'); g.portal(0, [-6, 1, 3], 1.6); g.wait(1); g.go(-5, 5, { near: .5 }); g.need(g.until(() => a.mode === 'guard' && Math.hypot(a.b.c[0], a.b.c[2] + 4.6) < 1, 40), `he is ${a.mode} at ${f1(a.b.c)}`); });

// ---------- luck ----------
// Somebody who understands nothing: two shots in any direction, walk into one, then push toward the way out.
// more: the most often that's allowed to work, out of 100. A room that isn't listed gets 2
const MORE = { 1: 30, 2: 15, 3: 5, 11: 8, 14: 5 };
test('blind luck does not solve the later rooms', () => {
  const out = [], runs = QUICK ? 8 : 120; LEVELS.forEach((l, n) => { let w = 0, how = ''; for (let r = 0; r < runs; r++) { dice(SEED * 77777 + n * 1000 + r); const g = new Player(n, { wobble: 8 }); try { for (let round = 0; round < 3 && !g.won; round++) { for (const k of [0, 1]) { g.look(S.add(g.at, S.norm([Math.random() - .5, Math.random() - .5, Math.random() - .5])), .3, .7); g.press(k); } g.until(() => !g.s.fly.length, .4); if (S.openPair(g.s)) { const k = Math.random() < .5 ? 0 : 1, c = g.s.portals[k].c, t = g.s.trips; g.walk(c[0], c[2], { near: .05, max: 4, stop: () => g.s.trips > t }); } const G = S.LV.goal; g.walk((G.min[0] + G.max[0]) / 2, (G.min[2] + G.max[2]) / 2, { near: .1, max: 4 }); } } catch (e) { if (/CHEAT/.test(e.message)) throw e; } if (g.won) { w++; how ||= g.told.join(' > '); } }
    const pct = w / runs * 100; if (w) out.push(`${n + 1}: ${pct.toFixed(0)}%`); assert(pct <= (MORE[n + 1] ?? 2), `room ${n + 1}, ${l.name}: ${pct.toFixed(0)}% by luck, ${MORE[n + 1] ?? 2}% allowed. One of them: ${how}`); }); return (out.join('  ') || 'none') + ', the rest 0';
});

// ---------- nonsense ----------
test('nobody gets lost: 6 minutes of nonsense in every room', () => {
  const out = []; for (let n = 0; n < LEVELS.length; n++) { dice(SEED * 31 + n); let bad = 0, lost = 0, w = ''; for (let g = 0; g < (QUICK ? 1 : 6); g++) { const s = S.newState(n); let inp = {}; for (let i = 0; i < 60 / DT; i++) { if (i % 40 === 0) inp = { x: Math.random() * 2 - 1, y: Math.random() * 1.6 - .5, dyaw: (Math.random() - .5) * .05, dpitch: (Math.random() - .5) * .03, jump: Math.random() < .2 }; if (Math.random() < .008) S.shoot(s, Math.random() < .5 ? 0 : 1, s.p.e, S.norm([Math.random() - .5, Math.random() - .5, Math.random() - .5])); if (Math.random() < .01) S.grab(s); const pre = s.bodies.map(b => b.lost); S.step(s, inp, DT); s.events.length = 0; const e = s.p.e; if (!LEVELS[n].air.some(b => e.every((v, k) => v >= b.min[k] - .06 && v <= b.max[k] + .06))) { bad++; w ||= f1(e); } s.bodies.forEach((b, k) => { if (pre[k] > .11 && !b.lost) lost++; if (!Number.isFinite(b.c[0])) bad += 1000; }); } } if (bad || lost) out.push(`room ${n + 1}: ${bad} outside, ${lost} rescued ${w}`); assert(bad <= 3, out.join('  ')); } return out.join('  ') || 'nobody outside, nobody rescued';
});
end();
