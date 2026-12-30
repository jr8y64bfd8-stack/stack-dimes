// Where portals are allowed to open. They slide to the nearest spot that fits, but never through a wall, a pane or a door, and never out of the room
import { strict as assert } from 'node:assert';
import * as S from '../sim.js'; import { LEVELS } from '../levels.js'; import * as W from '../world.js'; import { dice, suite, SEED, QUICK } from './kit.mjs';
const { test, end } = suite(), f1 = v => v.map(x => x.toFixed(2)).join(', '), rnd = (a, b) => a + Math.random() * (b - a), dir = () => S.norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]);
const stand = (s, eye) => { s.p.e = eye; s.p.v = [0, 0, 0]; s.p.ground = true; };
// what stands between where the shot landed and where the portal opened? Walk from one to the other and feel around at three heights off the surface. A rail only gets in the way of the lowest one
const IN = (p, b) => p[0] > b.min[0] && p[0] < b.max[0] && p[1] > b.min[1] && p[1] < b.max[1] && p[2] > b.min[2] && p[2] < b.max[2];
function between(things, hit, { c, n }) {
  const l = S.len(S.sub(c, hit)); if (l < .02) return null; const lo = [0, 1, 2].map(k => Math.min(hit[k], c[k]) - .7), hi = [0, 1, 2].map(k => Math.max(hit[k], c[k]) + .7);
  for (const b of things) { if (lo.some((v, k) => v > b.max[k] || hi[k] < b.min[k])) continue; for (let t = 0; t <= 1; t += .01 / l) if ([.03, .3, S.T.fence].every(up => IN([0, 1, 2].map(k => hit[k] + (c[k] - hit[k]) * t + n[k] * up), b))) return b; } return null;
}

test('both colors at the foot of a pane: the second one stays on your side', () => {
  let tries = 0; for (let n = 0; n < LEVELS.length; n++) {
    const s = S.newState(n), air = LEVELS[n].air; dice(SEED * 91 + n);
    for (const b of S.extras(s, .95, [...s.p.e])) { if (b.max[1] - b.min[1] < 1.2) continue; const t = b.max[0] - b.min[0] < b.max[2] - b.min[2] ? 0 : 2, o = 2 - t; if (b.max[t] - b.min[t] > .4) continue; // t: through the pane, o: along it
      for (let i = 0; i < (QUICK ? 300 : 1500); i++) {
        const side = Math.random() < .5 ? -1 : 1, p = [0, b.min[1], 0]; p[t] = (side < 0 ? b.min[t] : b.max[t]) + side * rnd(0, .9); p[o] = rnd(b.min[o] + 1.6, b.max[o] - 1.6); if (b.max[o] - b.min[o] < 3.3) p[o] = (b.min[o] + b.max[o]) / 2; const eye = [p[0], p[1] + S.T.eye, p[2]]; eye[t] += side * rnd(1, 4); eye[o] += rnd(-1.5, 1.5);
        if (!air.some(q => eye.every((v, k) => v > q.min[k] + .3 && v < q.max[k] - .1)) || S.inSolid(eye)) continue; stand(s, eye); s.portals = [null, null]; const d = S.norm(S.sub(p, eye)), a = S.aim(s, 0, eye, d); if (!a.spot || a.spot.n[1] < .9 || S.len(S.sub(a.hit.p, p)) > .4) continue;
        s.portals[0] = { ...a.spot, k: 0 }; const c = S.aim(s, 1, eye, d); tries++; if (!c.spot) continue; const at = (c.spot.c[t] - (b.min[t] + b.max[t]) / 2) * side; assert(at > 0 || Math.abs(c.spot.c[o] - (b.min[o] + b.max[o]) / 2) > (b.max[o] - b.min[o]) / 2, `room ${n + 1}, ${LEVELS[n].name}: standing at ${f1(eye)}, both shots at ${f1(a.hit.p)}. The second one opened at ${f1(c.spot.c)}, behind the pane`);
      } } }
  assert(tries > (QUICK ? 800 : 5000), 'only ' + tries + ' tries'); return tries + ' tries';
});

test('a portal never slides through anything, and never opens outside the room', () => {
  let shots = 0; for (let n = 0; n < LEVELS.length; n++) {
    const A = LEVELS[n].air, s = S.newState(n), vol = A.map(b => (b.max[0] - b.min[0]) * (b.max[1] - b.min[1]) * (b.max[2] - b.min[2])), all = vol.reduce((a, b) => a + b), things = [...S.SOLIDS, ...S.extras(s, .95)]; dice(SEED * 77 + n);
    const place = () => { for (;;) { let r = Math.random() * all, i = 0; while (r > vol[i] && i < A.length - 1) r -= vol[i++]; const p = [0, 1, 2].map(k => rnd(A[i].min[k] + .3, A[i].max[k] - .3)); if (!S.inSolid(p)) return p; } };
    for (let i = 0; i < (QUICK ? 1500 : 12000); i++) {
      const o = place(), d = dir(); stand(s, o); s.portals = [null, null]; const a = S.aim(s, 0, o, d); if (a.spot && i % 2) s.portals[0] = { ...a.spot, k: 0 };
      const near = a.hit && i % 5 ? S.norm(S.sub(S.add(a.hit.p, [rnd(-.7, .7), rnd(-.7, .7), rnd(-.7, .7)]), o)) : d, b = S.aim(s, 1, o, near); if (!b.spot) continue; shots++; const say = `room ${n + 1}, ${LEVELS[n].name}: a shot from ${f1(o)} landed at ${f1(b.hit.p)} and opened at ${f1(b.spot.c)}`;
      const front = S.add(b.spot.c, S.mul(b.spot.n, .02)); assert(A.some(q => front.every((v, k) => v > q.min[k] - .01 && v < q.max[k] + .01)), say + ', which is not in the room');
      const w = between(things, b.hit.p, b.spot); assert(!w, say + (w ? `, through ${f1(w.min)} .. ${f1(w.max)}` : ''));
    } } return shots + ' portals';
});

test('no doors in the train, in the corridor to it, or up the shaft you fell out of', () => {
  let shots = 0, zones = 0; for (let n = 0; n < LEVELS.length; n++) { const L = LEVELS[n], s = S.newState(n); dice(SEED * 41 + n); for (const k of ['hall', 'lobby', 'chute']) { const Z = L[k]; if (!Z) continue; zones++; for (let i = 0; i < (QUICK ? 60 : 300); i++) {
    const o = [0, 1, 2].map(q => rnd(Z.min[q] + .35, Z.max[q] - .35)); if (S.inSolid(o)) continue; stand(s, o); s.portals = [null, null]; const a = S.aim(s, 0, o, dir()); if (!a.hit || !S.inside(a.hit.p, Z, .03)) continue; shots++; assert(!a.spot || !S.inside(S.add(a.spot.c, S.mul(a.spot.n, .05)), Z), `stop ${n + 1}, ${L.name}: a door in the ${k} at ${f1(a.spot?.c || o)}`); } } }
  assert(zones > 30 && shots > zones * 25, `${zones} places, ${shots} shots`); return `${zones} places, ${shots} shots`;
});

test('16 the wall by the second ledge opens nowhere up high, and the hall floor nowhere at all', () => { const s = S.newState(15), o = [8.7, 3.86, -2.3]; stand(s, o); const a = S.aim(s, 0, o, S.norm([.39, .899, .198])); assert(a.hit && !a.spot, a.spot && 'it opened at ' + f1(a.spot.c));
  dice(SEED); let n = 0; for (let i = 0; i < 4000; i++) { const p = [rnd(-24, 4), 0, rnd(-2, 16)]; if (p[0] > -4.6 && p[2] < 6.6) continue; n++; const k = S.takes(s, p, [0, 1, 0]); assert(!k || k.c[0] > -4 && k.c[2] < 6, 'a door in the hall floor at ' + (k && f1(k.c))); } assert(n > 2000); return n + ' spots'; });

// no stop has one of these (station.test makes sure), so this is a room of its own
test('a slot exactly as wide as a door still counts as a place for one', () => {
  const box = (...v) => ({ min: v.slice(0, 3), max: v.slice(3) }), room = x => ({ name: 'A slot', start: [0, 0, 3, 0], air: [box(-4, 0, -4, 4, 5, 4)], add: [box(x - .25, 0, -4, x, 5, -3.8), box(x + S.T.portalW, 0, -4, x + S.T.portalW + .25, 5, -3.8)], hall: box(9, 0, 9, 10, 1, 10), goal: box(9, 0, 9, 10, 1, 10), say: [], hints: [] });
  dice(SEED); for (let i = 0; i < 60; i++) { const x = rnd(-3, 1.5), s = S.newState(room(x)), p = [x + rnd(.05, S.T.portalW - .05), rnd(.2, 4.6), -4], k = S.takes(s, p, [0, 0, 1]); assert(k, `nothing at ${f1(p)}, the slot starts at ${x.toFixed(3)}`); assert(Math.abs(k.c[0] - x - S.T.portalW / 2) < .006, 'not in the slot: ' + f1(k.c)); }
});

test('it still slides past a rail', () => { const B = (...v) => ({ min: v.slice(0, 3), max: v.slice(3) }), s = S.newState({ name: 'three rails under a ceiling', start: [0, 0, 3, 0], look: {}, say: [], air: [B(-4, 0, -4, 4, 10, 5), B(-1, 0, -7, 1, 2.6, -4)], add: [-2.2, -1, .2].map(z => B(-4, 9.7, z, 4, 10, z + .25)), hall: B(-1, 0, -7, 1, 2.6, -4), goal: B(-1, 0, -7, 1, 2.6, -5.3) }), o = [.4, 8.5, .05]; stand(s, o); const a = S.aim(s, 0, o, S.norm([0, 1, -.05])); assert(a.spot, 'nothing opened'); assert(S.len(S.sub(a.spot.c, a.hit.p)) > .6, 'it did not have to slide'); return `${f1(a.hit.p)} to ${f1(a.spot.c)}`; });

test('outside it never slides through a wall either', () => {
  const s = S.newState(W.WORLD); W.begin(s); dice(SEED * 53); let shots = 0, moved = 0; const all = [...S.SOLIDS, ...S.extras(s, .95)], big = S.SOLIDS.filter(b => [0, 1, 2].filter(k => b.max[k] - b.min[k] > 1).length > 1);
  for (let i = 0; i < (QUICK ? 40000 : 60000); i++) { // stand a few steps from something, and shoot both colors at it
    const b = big[Math.floor(Math.random() * big.length)], p = [0, 1, 2].map(k => rnd(b.min[k], b.max[k])), k = Math.floor(Math.random() * 3), up = Math.random() < .5; p[k] = up ? b.max[k] : b.min[k]; const o = S.add(p, S.mul(dir(), rnd(2, 7))); if (S.inSolid(o)) continue;
    stand(s, o); s.portals = [null, null]; const a = S.aim(s, 0, o, S.norm(S.sub(p, o))); if (a.spot) s.portals[0] = { ...a.spot, k: 0 }; const c = S.aim(s, 1, o, S.norm(S.sub(S.add(p, [rnd(-.7, .7), rnd(-.7, .7), rnd(-.7, .7)]), o))); if (!c.spot) continue;
    shots++; if (S.len(S.sub(c.hit.p, c.spot.c)) > .3) moved++; const w = between(all, c.hit.p, c.spot); assert(!w, `a shot from ${f1(o)} landed at ${f1(c.hit.p)} and opened at ${f1(c.spot.c)}` + (w ? `, through ${f1(w.min)} .. ${f1(w.max)}` : ''));
  } assert(shots > 5000, 'only ' + shots); return shots + ' portals, ' + moved + ' of them had to slide';
});
test('a thin wall inside the first five centimetres blocks the entire door',()=>{
  const s=S.newState(0),p=[4,2,2],n=[-1,0,0];
  assert(S.takes(s,p,n));
  S.LV.shy.push({min:[3.989,0,0],max:[3.991,4,4]});
  try {assert.equal(S.takes(s,p,n),null);} finally {S.LV.shy.pop();}
});
end();
