// The hotel look: does what you see tell the truth, and does everything hang where it should? No browser, just shapes
import { strict as assert } from 'node:assert';
import { dice, suite, withThree, SEED, QUICK } from './kit.mjs'; const THREE = await withThree();
import * as S from '../sim.js'; import { LEVELS } from '../levels.js'; import * as W from '../world.js'; import { cutTiles } from '../walls.js'; import { swing, onLeaf, LEAF } from '../hinge.js';
const { NAMES } = await import('../prints.js'), hotel = await import('../hotel.js'), { SUITES } = await import('../suites.js'), { makeDoors } = await import('../doors.js');
const { test, end } = suite(), f1 = v => v.map(x => x.toFixed(2)).join(', '), rnd = (a, b) => a + Math.random() * (b - a), air = q => S.LV.air.some(b => S.inside(q, b)) && !S.inSolid(q);
const ROOMS = Object.keys(SUITES).map(name => LEVELS.findIndex(l => l.name === name)), SOFT = 'keys fans arrows bells moons diamonds shells steps runner tin'.split(' '), HARD = ['wood', 'parquet'];
// builds one hotel room the way the game does, without a screen
const plain = () => new THREE.MeshBasicMaterial(), T = s => ({ s, ink: { value: Array.from({ length: NAMES.length * 4 }, () => new THREE.Color()) }, skin: plain(), lux: plain(), cards: plain(), halo: plain(), glass: plain(), glow: () => plain() });
function build(n) {
  const s = S.newState(n), L = S.LV, H = SUITES[L.name], tiles = cutTiles(S.SOLIDS, air, .5, [L.hall, ...L.hot, ...(H.runner || [])]); for (const t of tiles) { t.k = [1, 1, 1, 1]; t.order = [0, 1, 2, 0, 2, 3]; t.lit = S.inside(t.probe, L.hall, .01); }
  const t = T(s), room = hotel.suite(L, H, tiles, air, t), mesh = m => { let r = null; room.g.traverse(o => { if (o.material === m && !r) r = o; }); return r; }; return { s, L, H, tiles, room, trim: mesh(t.lux), cards: mesh(t.cards) };
}

test('every hotel room is a real room', () => { assert.equal(ROOMS.length, 5); assert(ROOMS.every(n => n >= 0), 'a suite for a room that does not exist: ' + Object.keys(SUITES).filter(k => !LEVELS.some(l => l.name === k))); return Object.keys(SUITES).join(', '); });

// paper: something in front of it has to be able to open a door there. Wood: nothing may
test('a door fits wherever there is paper, carpet or plaster, and nowhere on wood', () => {
  let paper = 0, wood = 0; for (const n of ROOMS) {
    const { s, tiles } = build(n), name = LEVELS[n].name; dice(SEED * 31 + n);
    const shot = (from, at) => { s.p.e = from; s.p.v = [0, 0, 0]; s.portals = [null, null]; const d = S.norm(S.sub(at, from)), a = S.aim(s, 0, from, d); return a.spot && S.dot(a.spot.n, a.hit.n) > .9 ? a.spot : null; };
    const covers = (k, t, slack = .01) => { const d = S.sub(t.mid, k.c); return S.dot(k.n, t.n) > .9 && Math.abs(S.dot(d, k.n)) < .02 && Math.abs(S.dot(d, k.r)) <= S.T.portalW / 2 + slack && Math.abs(S.dot(d, k.u)) <= S.T.portalH / 2 + slack; }; // (it settles down onto the floor, so it can end up a bit lower than where you hit)
    for (const t of tiles) { if (t.lit || t.b.prop) continue; const soft = SOFT.includes(t.kind); assert(soft || HARD.includes(t.kind), `${name}: what is ${t.kind}?`);
      if (soft) { paper++; const k = S.takes(s, t.mid, t.n); assert(k && covers({ ...k, r: S.cross(k.u, k.n) }, t), `${name}: ${t.kind} at ${f1(t.mid)}, but the rules say no door fits there`); if (paper % (QUICK ? 23 : 7)) continue;
        let ok = false; for (const far of [.35, .8, 1.6]) for (const [x, y] of [[0, .02], [.02, 0], [.3, .1], [-.3, .1], [.1, -.3]]) { if (ok) break; const from = t.mid.map((v, q) => v + t.n[q] * far + (q === t.i ? x : q === t.j ? y : 0) * far); if (!air(from)) continue; const got = shot(from, t.mid); if (got && covers(got, t, .22)) ok = true; } assert(ok, `${name}: ${t.kind} at ${f1(t.mid)}, but a shot at it opens no door there`); }
      else { wood++; for (let i = 0; i < (QUICK ? 3 : 14); i++) { const j = S.add(t.mid, [rnd(-.8, .8), rnd(-.8, .8), rnd(-.8, .8)].map((v, q) => (q === t.ax ? 0 : v))), from = S.add(j, S.add(S.mul(t.n, rnd(.3, 4)), [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)].map((v, q) => (q === t.ax ? 0 : v)))); if (!air(from)) continue; const got = shot(from, j); assert(!got || !covers(got, t), `${name}: wood at ${f1(t.mid)}, but a door opened over it at ${got && f1(got.c)}`); } }
    } } return `${paper} soft tiles, ${wood} hard ones`;
});

test('an open door never goes through a wall or a pane', () => {
  let doors = 0, flat = 0, small = 0; const places = [...LEVELS.keys(), 'out']; for (const n of places) {
    const s = n === 'out' ? W.begin(S.newState(W.WORLD)) : S.newState(n), A = S.LV.air, name = S.LV.name, big = S.SOLIDS.filter(b => [0, 1, 2].filter(k => b.max[k] - b.min[k] > 1).length > 1); dice(SEED * 53 + (n === 'out' ? 99 : n)); let last = null, got = 0;
    for (let i = 0; got < (QUICK ? 60 : 400) && i < 20000; i++) {
      let from, d = S.norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]); if (A) { const a = A[Math.random() * A.length | 0]; from = [0, 1, 2].map(q => rnd(a.min[q] + .3, a.max[q] - .3)); } else { const b = big[Math.random() * big.length | 0], at = [0, 1, 2].map(q => rnd(b.min[q], b.max[q])), q = Math.random() * 3 | 0; at[q] = Math.random() < .5 ? b.max[q] : b.min[q]; from = S.add(at, S.mul(d, rnd(1, 6))); d = S.mul(d, -1); } // (outside: a few steps from something)
      if (S.inSolid(from)) continue; s.portals = [null, null]; s.p.e = from; s.p.v = [0, 0, 0]; const hit = S.aim(s, 0, from, d); if (!hit.spot) continue; got++; doors++;
      const p = hit.spot, way = swing(s, p, i & 1 ? last : null); last = p; if (way.open > 3) flat++; if (way.wide < .999) small++; const hinge = S.add(p.c, S.add(S.mul(p.r, way.side * (S.T.portalW / 2 - .03)), S.mul(p.n, .055)));
      for (const across of [.5, 1]) for (let up = -.9; up <= .91; up += .15) { const q = onLeaf(p, way, across, up), h = S.add(hinge, S.mul(p.u, up * (S.T.portalH - .03) / 2)), l = S.len(S.sub(q, h)), w = S.look(s, h, S.norm(S.sub(q, h)), l); if (!w || w.box?.soft && !w.box.saw && Math.abs(p.n[1]) < .5) continue;
        assert(l - w.dist < .05, `${name}: a door at ${f1(p.c)} facing ${p.n.map(Math.round)} opens ${Math.round(way.open * 57.3)} degrees to the ${way.side > 0 ? 'right' : 'left'}, ${(l - w.dist).toFixed(2)} m into something at ${f1(w.p)}`); }
    } } assert(doors > (QUICK ? 1300 : 8000), 'only ' + doors); assert(small < doors * .06, `${small} of ${doors} have no room to open`); return `${doors} doors, ${flat} lying flat, ${small} without room for a whole leaf`;
});

// everything that hangs somewhere, with the box it fills. pin: where it's fixed, and how big it is (see hotel.js)
function hung(trim) { const p = trim.geometry.attributes.position, h = trim.geometry.attributes.pin, by = new Map(); for (let i = 0; i < p.count; i++) { if (h.getW(i) <= 0) continue; const at = [h.getX(i), h.getY(i), h.getZ(i)], k = f1(at); if (!by.has(k)) by.set(k, { at, v: [], min: [9e9, 9e9, 9e9], max: [-9e9, -9e9, -9e9] }); const b = by.get(k), v = [p.getX(i), p.getY(i), p.getZ(i)]; b.v.push(v); v.forEach((v, q) => { b.min[q] = Math.min(b.min[q], v); b.max[q] = Math.max(b.max[q], v); }); } return [...by.values()]; }
const meet = (a, b, by) => [0, 1, 2].every(q => Math.min(a.max[q], b.max[q]) - Math.max(a.min[q], b.min[q]) > by), SIX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
test('a hatch lies down on real floor, and never over the other one', () => {
  let pairs = 0, flat = 0; for (const n of LEVELS.keys()) { const s = S.newState(n), A = S.LV.air; dice(SEED * 67 + n); let got = 0; for (let i = 0; got < (QUICK ? 25 : 120) && i < 4000; i++) {
    const a = A[Math.random() * A.length | 0], from = [0, 1, 2].map(q => rnd(a.min[q] + .3, a.max[q] - .3)); if (S.inSolid(from)) continue; s.portals = [null, null]; s.p.e = from; s.p.v = [0, 0, 0]; const one = S.aim(s, 0, from, S.norm([rnd(-.8, .8), -1, rnd(-.8, .8)])).spot; if (!one || one.n[1] < .9) continue; s.portals[0] = { ...one, t: 1 };
    const two = S.aim(s, 1, from, S.norm(S.sub(S.add(one.c, [rnd(-2.6, 2.6), 0, rnd(-2.6, 2.6)]), from))).spot; if (!two || two.n[1] < .9 || Math.abs(two.c[1] - one.c[1]) > .1) continue; got++; pairs++; s.portals[1] = { ...two, t: 1 };
    for (const [p, o] of [[one, two], [two, one]]) { const way = swing(s, p, o); if (way.open < 3) continue; flat++; for (const across of [.12, .4, .7, 1]) for (const up of [-.97, -.5, 0, .5, .97]) { const q = onLeaf(p, way, across, up), d = S.sub(q, o.c); assert(!(Math.abs(S.dot(d, o.r)) < S.T.portalW / 2 - .03 && Math.abs(S.dot(d, o.u)) < S.T.portalH / 2 - .03), `${LEVELS[n].name}: the hatch at ${f1(p.c)} lies over the one at ${f1(o.c)}`); assert(S.look(s, q, [0, -1, 0], .4), `${LEVELS[n].name}: the hatch at ${f1(p.c)} lies over a hole at ${f1(q)}`); } }
  } } assert(pairs > (QUICK ? 300 : 1500), 'only ' + pairs); return `${pairs} pairs, ${flat} lying flat`;
});
test('pictures and lamps hang on something, and never in each other or in the way out', () => {
  let all = 0; for (const n of ROOMS) {
    const { L, trim } = build(n), list = hung(trim), h = L.hall, mouth = { min: h.min.map((v, q) => v - (q === 1 ? 0 : .28)), max: h.max.map((v, q) => v + (q === 1 ? .2 : .28)) }; all += list.length; assert(list.length > 10, L.name + ': only ' + list.length + ' things on the walls');
    for (const [i, a] of list.entries()) {
      assert(SIX.some(d => S.inSolid(S.sub(a.at, S.mul(d, .03))) && air(S.add(a.at, S.mul(d, .03)))), `${L.name}: something is fixed to thin air at ${f1(a.at)}`);
      if (a.max.some((v, q) => v - a.min[q] < .3)) for (const b of S.SOLIDS) assert(!meet(a, b, .045), `${L.name}: what hangs at ${f1(a.at)} is stuck in ${f1(b.min)} .. ${f1(b.max)}`); // flat against a wall
      else for (const v of a.v) assert(!S.inSolid(v) || SIX.some(d => !S.inSolid(S.add(v, S.mul(d, .05)))), `${L.name}: what hangs at ${f1(a.at)} goes into a wall at ${f1(v)}`); assert(!meet(a, mouth, .01), `${L.name}: what hangs at ${f1(a.at)} is in the way out`);
      for (const b of list.slice(i + 1)) assert(!meet(a, b, .005), `${L.name}: what hangs at ${f1(a.at)} and at ${f1(b.at)} are in each other`);
    } } return all + ' things';
});
test('windows are only in walls that no door goes on, because they do not make room for one', () => {
  let seen = 0; for (const n of ROOMS) { const { s, L, cards } = build(n), p = cards.geometry.attributes.position, h = cards.geometry.attributes.pin, m = cards.geometry.attributes.normal; for (let i = 0; i < p.count; i += 6) { if (h.getW(i) !== 0) continue; const c = [0, 1, 2].map(q => (p.array[i * 3 + q] + p.array[i * 3 + 6 + q]) / 2), d = [m.getX(i), m.getY(i), m.getZ(i)].map(Math.round); if (S.inside(c, L.hall, .01)) continue; seen++; const on = S.sub(c, S.mul(d, .016)); assert(S.inSolid(S.sub(on, S.mul(d, .02))) && air(S.add(on, S.mul(d, .02))), `${L.name}: a window floats at ${f1(c)}`); assert(!S.takes(s, on, d), `${L.name}: a door fits over the window at ${f1(c)}`); } } assert(seen > 20, 'only ' + seen); return seen + ' windows';
});

test('a door stays shut until there is a second one, then both swing open', () => {
  const s = S.newState(0), D = makeDoors(plain()), at = (c, n, u) => ({ c, n, u, r: S.cross(u, n), t: 1 }), turn = i => { const d = D.doors[i], k = d.kinds.find(q => q.o.visible); return Math.max(...k.leaves.filter(l => l.visible).map(l => Math.abs(l.rotation.y))); }, run = n => { for (let i = 0; i < n; i++) D.live(s, 1 / 60); };
  s.portals = [at([4, 1, 3], [-1, 0, 0], [0, 1, 0]), null]; run(60); assert(turn(0) < .001, 'alone, but open'); s.portals[1] = at([-2.6, 1, -11], [0, 0, 1], [0, 1, 0]); run(60); assert(turn(0) > 1.5 && turn(1) > 1.5, 'a pair, but shut: ' + turn(0).toFixed(2) + ' ' + turn(1).toFixed(2));
  assert.equal(D.doors[0].kinds.filter(k => k.o.visible).length, 1); s.portals[1] = at([0, 0, 3], [0, 1, 0], [0, 0, -1]); run(60); assert(D.doors[1].kinds[1].o.visible && !D.doors[1].kinds[0].o.visible, 'a door in the floor should be a hatch'); s.portals[1] = null; run(60); assert(turn(0) < .001, 'its partner is gone, but it stays open');
});
test('the elevator opens when the rules say so, and the bell goes down', () => {
  const n = LEVELS.findIndex(l => l.name === 'Heavy lifting'), { s, L, room } = build(n), leaves = [], gap = () => Math.min(...leaves.map(q => Math.abs(q.position.x))); room.g.traverse(o => { if (o.userData.s) leaves.push(o); }); const w = L.hall.max[0] - L.hall.min[0], run = k => { for (let i = 0; i < k; i++) room.live(s, i / 60, 1 / 60); }; assert.equal(leaves.length, 2);
  run(30); assert(Math.abs(gap() - w / 4) < .01, 'shut, but there is a gap'); s.door = 1; run(30); assert(gap() > w * .7, 'open, but the doors are still in the way');
  const low = () => { let y = 9; room.g.traverse(o => { if (o.geometry?.boundingBox === null) o.geometry.computeBoundingBox(); if (o.isMesh && o.position.y && o.geometry.boundingBox.max.y > .2 && o.geometry.boundingBox.max.x < 1.2 && o.position.y < .2) y = Math.min(y, o.position.y); }); return y; }, up = low(); s.pads[0].on = true; s.pads[0].t = 1; run(60); assert(up - low() > .15, 'the bell did not go down: ' + up + ' ' + low());
});
test('hotel rooms talk about doors, bells, trunks and beds', () => { for (const n of ROOMS) { const l = LEVELS[n]; for (const t of [l.name, l.teach, ...l.say, ...l.hints]) assert(!/portal|block|jelly|\bpads?\b|\bgun|\blift\b/i.test(t), `${l.name} says: ${t}`); } });
end();
