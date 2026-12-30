// The station look: does what you see tell the truth, and is everything where it should be? No browser, just shapes
import { strict as assert } from 'node:assert';
import { dice, suite, withThree, SEED, QUICK } from './kit.mjs'; const THREE = await withThree();
import * as S from '../sim.js'; import { LEVELS, airOf } from '../levels.js'; import * as W from '../world.js'; import { SAY } from '../lines.js'; const { WORLD, FEATS } = W; import { cutTiles } from '../walls.js';
const { Culler, inPieces } = await import('../cull.js'), { station, mouth, gateAt, LINES } = await import('../station.js'), { STOPS } = await import('../stops.js'), { makeDoors, flatBits, RIM, FRONT } = await import('../doors.js'), { makeHaze, MANY, LASTS } = await import('../haze.js'), { REACH, TILE, TILES, SIZE, NAMES, RATIO, spotOf, sheetSize, ownSigns } = await import('../paint.js');
const { test, end } = suite(), f1 = v => v.map(x => x.toFixed(2)).join(', '), rnd = (a, b) => a + Math.random() * (b - a), SOFT = ['tile', 'slab', 'conc', 'block', 'hot', 'blank'], HARD = ['steel'], ghosts = () => S.SOLIDS.filter(b => b.ghost), air = q => airOf(S.LV).some(b => S.inside(q, b)) && !S.SOLIDS.some(b => !b.ghost && S.inside(q, b));
const DRESSED = LEVELS.map((l, i) => i).filter(i => STOPS[LEVELS[i].name]), BARE = { furnish() {} }; // rooms that have no dressing yet get built too: the steel in them has to be right the day they do
// builds one stop the way the game does, without a screen
const plain = () => new THREE.MeshBasicMaterial(), T = s => { const walls = {}, view = plain(); view.map = { offset: { x: 0, y: 0 } }; return { s, walls, wall: k => walls[k] ||= plain(), front: () => Object.assign(plain(), { userData: { uni: { uSize: { value: 1 }, uGrime: { value: 1 } } } }), surface: () => null, art: null, make: m => m, damp: () => null, aniso: 1, n: LEVELS.indexOf(S.LV), lux: plain(), whole: plain(), cards: plain(), mine: plain(), halo: plain(), air: plain(), dots: plain(), view }; };
// the steel comes in pieces. This is all of it again, every corner once
const glued = list => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'pin']) { const a = list.map(m => m.geometry.attributes[k]), all = new Float32Array(a.reduce((n, q) => n + q.array.length, 0)); let i = 0; for (const q of a) { all.set(q.array, i); i += q.array.length; } g.setAttribute(k, new THREE.BufferAttribute(all, a[0].itemSize)); } return g; };
function build(n) {
  const s = S.newState(n), L = S.LV, H = STOPS[L.name] || BARE, cell = H.cell || .5, tiles = cutTiles([...S.SOLIDS.filter(b => !b.ghost), ...L.rugs.filter(b => !b.soft).map(b => ({ ...b, prop: true, rug: true }))], air, cell, [L.hall, ...L.hot, ...(L.paint || [])]); for (const t of tiles) { t.k = [1, 1, 1, 1]; t.order = [0, 1, 2, 0, 2, 3]; t.lit = S.inside(t.probe, L.hall, .01); }
  const t = T(s), room = station(L, H, tiles, air, t), mesh = m => { let r = null; room.g.traverse(o => { if (o.material === m && !r) r = o; }); return r; }; return { s, L, H, tiles, room, T: t, trim: { geometry: glued(room.steel) }, cards: mesh(t.cards) };
}

test('every stop is a real room', () => { const ghost = Object.keys(STOPS).filter(k => !LEVELS.some(l => l.name === k)); assert(!ghost.length, 'dressing for a room that does not exist: ' + ghost); assert(DRESSED.length >= 1); for (const [k, h] of Object.entries(STOPS)) assert(h.furnish, k + ' has nothing in it'); return DRESSED.map(n => LEVELS[n].name).join(', '); });

// tile: something in front of it has to be able to open a door there. Steel: nothing may
test('a door fits wherever there is tile or concrete, and nowhere on steel', () => {
  let soft = 0, hard = 0, next = 0; for (const n of LEVELS.keys()) { // next: it opened, but right beside where you hit, because that was a little closer
    const { s, tiles } = build(n), name = LEVELS[n].name, full = DRESSED.includes(n), fits = t => S.takes(s, t.mid, t.n), crowd = p => ghosts().some(b => p.every((v, i) => v > b.min[i] - 1.3 && v < b.max[i] + 1.3)), grill = tiles.filter(t => t.kind === 'hot' && !(S.LV.jelly || []).some(j => S.inside(t.probe, j, .7)) && !crowd(t.mid)), grate = grill.filter(t => !fits(t)).length; dice(SEED * 31 + n); assert(grate < grill.length * .03 || grate === grill.length, `${name}: some of the hot floor takes a door and some does not`); // (12 has bars all the way across)
    const shot = (from, at) => { s.p.e = from; s.p.v = [0, 0, 0]; s.portals = [null, null]; const d = S.norm(S.sub(at, from)), a = S.aim(s, 0, from, d); return a.spot && S.dot(a.spot.n, a.hit.n) > .9 ? a.spot : null; };
    const covers = (k, t, slack = .01, drop = 0) => { const d = S.sub(t.mid, k.c); return S.dot(k.n, t.n) > .9 && Math.abs(S.dot(d, k.n)) < .02 && Math.abs(S.dot(d, k.r)) <= S.T.portalW / 2 + slack && Math.abs(S.dot(d, k.u)) <= S.T.portalH / 2 + slack + (Math.abs(t.n[1]) < .5 ? drop : 0); }; // (on a wall it settles down onto the floor, so it can end up a bit lower than where you hit)
    for (const t of tiles) { if (t.lit || t.b.prop || (t.kind === 'hot' && (grate || !grill.includes(t)))) continue; assert(SOFT.includes(t.kind) || HARD.includes(t.kind), `${name}: what is ${t.kind}?`); assert(HARD.includes(t.kind) || !(S.LV.steel || []).some(b => S.inside(t.probe, b)), `${name}: ${t.kind} at ${f1(t.mid)}, and that is supposed to be steel`);
      if (SOFT.includes(t.kind)) { soft++; const k = S.takes(s, t.mid, t.n); if (!k && crowd(t.mid)) continue; assert(k && covers({ ...k, r: S.cross(k.u, k.n) }, t), `${name}: ${t.kind} at ${f1(t.mid)}, but the rules say no door fits there`); if (!full || soft % (QUICK ? 67 : 13)) continue; // (rooms without dressing have a few slots where a door only fits by luck. See AUDIT.md)
        let ok = false, beside = false; for (const far of [.35, .8, 1.6]) for (const [x, y] of [[0, .02], [.02, 0], [.3, .1], [-.3, .1], [.1, -.3]]) { if (ok) break; const from = t.mid.map((v, q) => v + t.n[q] * far + (q === t.i ? x : q === t.j ? y : 0) * far); if (!air(from)) continue; const got = shot(from, t.mid); if (got && covers(got, t, .15, S.T.snapToFloor)) ok = true; else if (got && S.len(S.sub(got.c, t.mid)) < 1.25) beside = true; } if (!ok && (beside || crowd(t.mid))) { next++; continue; } assert(ok, `${name}: ${t.kind} at ${f1(t.mid)}, but a shot at it opens no door there`); }
      else { hard++; if (hard % (QUICK ? 19 : 5)) continue; for (let i = 0; i < 8; i++) { const j = S.add(t.mid, [rnd(-.8, .8), rnd(-.8, .8), rnd(-.8, .8)].map((v, q) => (q === t.ax ? 0 : v))), from = S.add(j, S.add(S.mul(t.n, rnd(.3, 4)), [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)].map((v, q) => (q === t.ax ? 0 : v)))); if (!air(from)) continue; const got = shot(from, j); assert(!got || !covers(got, t, -.012), `${name}: steel at ${f1(t.mid)}, but a door opened over it at ${got && f1(got.c)}`); } } }
    } assert(soft > 20000 && hard > 1000, `${soft} soft, ${hard} hard`); assert(next < soft / (QUICK ? 67 : 13) * .02, `${next} of them opened next to where the shot went`); return `${soft} soft bits, ${hard} hard ones, all 25 rooms. ${next} opened right next to it`;
});

// the outline is wider than the door, and the door can be right next to an edge
test('paint stops where the wall does, and covers all of it up to there', () => {
  let doors = 0, cut = 0; for (const n of [...LEVELS.keys(), 'out']) {
    const s = n === 'out' ? W.begin(S.newState(W.WORLD)) : S.newState(n), A = S.LV.air, big = S.SOLIDS.filter(b => [0, 1, 2].filter(k => b.max[k] - b.min[k] > 2).length > 1); dice(SEED * 71 + (n === 'out' ? 99 : n)); let got = 0;
    for (let i = 0; got < (QUICK ? 12 : 60) && i < 3000; i++) { let from, d = S.norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]); if (A) { const a = A[Math.random() * A.length | 0]; from = [0, 1, 2].map(q => rnd(a.min[q] + .3, a.max[q] - .3)); } else { const b = big[Math.random() * big.length | 0], at = [0, 1, 2].map(q => rnd(b.min[q], b.max[q])), q = Math.random() * 3 | 0; at[q] = Math.random() < .5 ? b.max[q] : b.min[q]; from = S.add(at, S.mul(d, rnd(1, 6))); d = S.mul(d, -1); }
      if (S.inSolid(from)) continue; s.portals = [null, null]; const p = S.aim(s, 0, from, d).spot; if (!p) continue; got++; doors++; const bits = flatBits(p), area = bits.reduce((a, [x0, y0, x1, y1]) => a + (x1 - x0) * (y1 - y0), 0), all = REACH.x * 2 * (REACH.up + REACH.down); if (area < all * .98) cut++; assert(area >= S.T.portalW * S.T.portalH * .99, 'less paint than door');
      for (let j = 0; j < 40; j++) { const a = rnd(.012 - REACH.x, REACH.x - .012), b = rnd(.012 - REACH.down, REACH.up - .012), q = o => [0, 1, 2].map(k => p.c[k] + p.r[k] * a + p.u[k] * b + p.n[k] * o), wall = !S.inSolid(q(.03)) && S.inSolid(q(-.03)), on = bits.filter(([x0, y0, x1, y1]) => a > x0 && a < x1 && b > y0 && b < y1).length, close = bits.some(([x0, y0, x1, y1]) => Math.min(Math.abs(a - x0), Math.abs(a - x1), Math.abs(b - y0), Math.abs(b - y1)) < .01); if (close) continue; assert(on === (wall ? 1 : 0), `${S.LV.name}: ${on} coats of paint at ${f1(q(0))}, and ${wall ? 'that is' : 'there is no'} wall`); } } }
  assert(doors > (QUICK ? 200 : 1200) && cut > doors * .1, `${cut} of ${doors}`); return `${doors} doors, ${cut} of them next to an edge`;
});

// everything that hangs somewhere, with the box it fills. pin: where it's fixed, and how big it is (see station.js)
function hung(trim) { const p = trim.geometry.attributes.position, h = trim.geometry.attributes.pin, by = new Map(); for (let i = 0; i < p.count; i++) { if (h.getW(i) <= 0) continue; const at = [h.getX(i), h.getY(i), h.getZ(i)], k = f1(at); if (!by.has(k)) by.set(k, { at, v: [], min: [9e9, 9e9, 9e9], max: [-9e9, -9e9, -9e9] }); const b = by.get(k), v = [p.getX(i), p.getY(i), p.getZ(i)]; b.v.push(v); v.forEach((v, q) => { b.min[q] = Math.min(b.min[q], v); b.max[q] = Math.max(b.max[q], v); }); } return [...by.values()]; }
const rock = p => S.inSolid(p) || S.inSolid(p.map(v => v + .004)); // (a point right on the seam between two pieces of rock is in neither)
const meet = (a, b, by) => [0, 1, 2].every(q => Math.min(a.max[q], b.max[q]) - Math.max(a.min[q], b.min[q]) > by), SIX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
test('signs and lamps hang on something, and never in each other or in the way out', () => {
  let all = 0; for (const n of DRESSED) {
    const { L, trim } = build(n), list = hung(trim), h = L.hall, m = mouth(L), way = { min: h.min.map((v, q) => v - (m.n[q] < 0 ? .4 : 0)), max: h.max.map((v, q) => v + (m.n[q] > 0 ? .4 : 0)) }, walls = S.SOLIDS.filter(b => !b.ghost); all += list.length; assert(list.length > 10, L.name + ': only ' + list.length + ' things on the walls');
    for (const [i, a] of list.entries()) {
      assert(SIX.some(d => rock(S.sub(a.at, S.mul(d, .03))) && air(S.add(a.at, S.mul(d, .03)))), `${L.name}: something is fixed to thin air at ${f1(a.at)}`);
      if (a.max.some((v, q) => v - a.min[q] < .3)) for (const b of walls) assert(!meet(a, b, .045), `${L.name}: what hangs at ${f1(a.at)} is stuck in ${f1(b.min)} .. ${f1(b.max)}`); // flat against a wall
      else for (const v of a.v) assert(!S.inSolid(v) || SIX.some(d => !S.inSolid(S.add(v, S.mul(d, .05)))), `${L.name}: what hangs at ${f1(a.at)} goes into a wall at ${f1(v)}`); assert(!meet(a, way, .01), `${L.name}: what hangs at ${f1(a.at)} is in the way out`);
      for (const b of list.slice(i + 1)) assert(!meet(a, b, .005), `${L.name}: what hangs at ${f1(a.at)} and at ${f1(b.at)} are in each other`);
    } } return all + ' things';
});
// the big stops (the ones where Doris follows you around) are full of furniture. None of it is just a picture
test('in the big stops you can not walk through anything', () => {
  let bits = 0, big = 0; for (const n of DRESSED) { if (!LEVELS[n].nosy) continue; big++; const { s, L, trim } = build(n), p = trim.geometry.attributes.position.array, by = new Map(), stuff = [...S.SOLIDS, ...S.extras(s, .95)].filter(b => !b.soft);
    for (let i = 0; i < p.length; i += 9) { bits++; const c = [0, 1, 2].map(q => (p[i + q] + p[i + 3 + q] + p[i + 6 + q]) / 3); if (S.inside(c, L.hall, .3) || !air(c) || S.inSolid(c) || L.hot.some(b => S.inside([c[0], b.max[1] - .05, c[2]], b))) continue; const h = S.castWalls(c, [0, -1, 0], 3)?.t; if (h === undefined || h < .4 || h > 1.75) continue; const y = c[1] - h, me = { min: [c[0] - .35, y + .1, c[2] - .35], max: [c[0] + .35, y + 1.7, c[2] + .35] }; if (stuff.some(b => meet(me, b, 0))) continue; const k = c.map(v => Math.round(v)).join(', '); by.set(k, (by.get(k) || 0) + 1); } // (nothing solid within 35 cm, so you can stand right in it)
    for (const [k, v] of by) assert(v < 8, `${L.name}: there is something at ${k}, and you can walk right through it`); } assert(big >= 5, 'only ' + big); return `${bits} bits of furniture in ${big} stops`;
});
test('what is written on a wall is on a wall, all of it, and none of it twice', () => {
  let all = 0; for (const n of DRESSED) { const { L, room } = build(n); assert(room.flat.length > 5, L.name + ' has bare walls'); for (const f of room.flat) { all++; const u = Math.abs(f.n[1]) > .5 ? [0, 0, -1] : [0, 1, 0], r = S.cross(u, f.n), c = Math.cos(f.spin), s = Math.sin(f.spin), at = (a, b, o) => [0, 1, 2].map(k => f.p[k] + r[k] * (a * c - b * s) + u[k] * (a * s + b * c) + f.n[k] * o);
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const a = (i / 8 - .5) * f.w * .94, b = (j / 8 - .5) * f.h * .94; assert(S.inSolid(at(a, b, -.03)) && !S.inSolid(at(a, b, .03)), `${L.name}: ${f.key} hangs over an edge at ${f1(at(a, b, 0))}`); }
    const back = room.flat.filter(o => o !== f && o.key !== 'grime' && f.key !== 'grime' && Math.abs(S.dot(S.sub(o.p, f.p), f.n)) < .02 && S.dot(o.n, f.n) > .9); for (const o of back) { const d = S.sub(o.p, f.p), x = Math.abs(S.dot(d, r)), y = Math.abs(S.dot(d, u)); assert(x > (f.w + o.w) / 2 * .8 || y > (f.h + o.h) / 2 * .72, `${L.name}: ${f.key} and ${o.key} are on top of each other at ${f1(f.p)}`); } } }
  return all + ' of them';
});
test('every sign has its place on the sheet, and nothing overlaps', () => { ownSigns(null); const [w, h] = sheetSize(); assert(w <= 4096 && h <= 4096, `${w} by ${h} is too much for a phone`); const box = NAMES.map(k => ({ k, b: spotOf(k) })); for (const [i, { k, b }] of box.entries()) { assert(b.every(v => v >= 0 && v <= 1) && b[2] > b[0] && b[3] > b[1], k + ' is off the sheet'); assert(Math.abs((b[2] - b[0]) * w / ((b[3] - b[1]) * h) / RATIO(k) - 1) < .06, k + ' is stretched'); for (const o of box.slice(i + 1)) assert(b[2] <= o.b[0] || o.b[2] <= b[0] || b[3] <= o.b[1] || o.b[3] <= b[1], `${k} and ${o.k} overlap`); } return `${NAMES.length} on ${w} by ${h}`; });
test('the signs only one stop has fit on one more sheet, and it uses all of them', () => { let most = 0, all = 0; for (const n of DRESSED) { const { H, room } = build(n); if (!H.art) continue; const art = H.art(LINES[Math.floor(n / 5)]), ks = Object.keys(art); all += ks.length; ownSigns(art); const at = ks.map(k => ({ k, b: spotOf(k) })), [w, h] = [Math.max(1024, ...ks.map(k => art[k][0] + 6)), 0]; for (const [i, { k, b }] of at.entries()) { assert(b.every(v => v >= 0 && v <= 1), `${LEVELS[n].name}: ${k} is off the sheet`); for (const o of at.slice(i + 1)) assert(b[2] <= o.b[0] || o.b[2] <= b[0] || b[3] <= o.b[1] || o.b[3] <= b[1], `${LEVELS[n].name}: ${k} and ${o.k} overlap`); } const px = art[ks[0]][1] / (at[0].b[3] - at[0].b[1]); most = Math.max(most, w * px); assert(w <= 2048 && px <= 4096, `${LEVELS[n].name}: ${w} by ${px | 0}`); void h; const used = new Set([...room.used]); for (const k of ks) assert(used.has(k), `${LEVELS[n].name}: nobody ever sees "${k}"`); } return `${all} signs, the biggest sheet is ${(most / 1e6).toFixed(1)} million dots`; });
test('whoever falls through a word can read it', () => { let n = 0; for (const i of LEVELS.keys()) { const L = LEVELS[i]; if (!L.crack?.some(k => k.kind === 'sheet')) continue; const { room } = build(i), on = [-Math.sin(L.start[3]), -Math.cos(L.start[3])]; room.g.traverse(m => { if (m.name !== 'paper') return; const p = m.geometry.attributes.position, u = m.geometry.attributes.uv; let lo = 0, hi = 0; for (let k = 1; k < p.count; k++) { if (u.getY(k) < u.getY(lo)) lo = k; if (u.getY(k) > u.getY(hi)) hi = k; } n++; const up = (p.getX(hi) - p.getX(lo)) * on[0] + (p.getZ(hi) - p.getZ(lo)) * on[1]; assert(up > .5, `${L.name}: a word is upside down`); }); } assert(n > 4, n + ' words'); return n + ' words'; });
test('you can see where you are going at every stop', () => { let low = 9, at = ''; for (const n of DRESSED) { const { L, H, tiles, room } = build(n), c = [0, 0, 0, 0]; for (const t of tiles) { if (t.lit || t.b.prop) continue; room.light(t.mid, t.n, c, true); const v = (c[0] + c[1] + c[2]) / 3 + (H.power ? c[3] : c[3] * .5); if (v < low) { low = v; at = `${L.name} ${f1(t.mid)}`; } } } assert(low > .16, `pitch dark at ${at}: ${low.toFixed(3)}`); return `darkest ${low.toFixed(2)} at ${at}`; });

test('a door is full of tiles until there is a second one, then they fly off', () => {
  const s = S.newState(0), D = makeDoors(T(s), m => m, () => ({ kind: 'tile', size: 1, grime: 1, uv: () => [0, 0], row: () => [0, 9], light: () => [1, 1, 1] })), at = (c, n, u) => ({ c, n, u, r: S.cross(u, n), t: 1 }), run = n => { let news = 0; for (let i = 0; i < n; i++) news += D.live(s, 1 / 60) ? 1 : 0; return news; };
  s.portals = [at([4, 1, 3], [-1, 0, 0], [0, 1, 0]), null]; assert(run(80) > 0, 'nobody told the wet floor'); assert.equal(D.doors[0].t, 0, 'alone, but open'); assert.equal(D.doors[0].seen, 1, 'never finished growing'); assert.equal(run(30), 0, 'the wet floor never gets a rest'); s.portals[1] = at([-2.6, 1, -11], [0, 0, 1], [0, 1, 0]); assert(run(80) > 1, 'the wet floor still shows the tiles'); assert(D.doors.every(d => d.t === 1), 'a pair, but shut');
  s.portals[1] = null; run(80); assert.equal(D.doors[0].t, 0, 'its partner is gone, but it stays open'); const M = D.doors[0].tiles.material; assert(M.side !== 2 || M.forceSinglePass, 'two passes: the shader gets put together again in every picture'); const n = D.doors[0].tiles.geometry.attributes; assert(TILES.length > 60 && n.position.count / 3 < 700, n.position.count / 3 + ' triangles'); return TILES.length + ' tiles';
});
test('the tiles fill the hole, the rim covers its corners, and both stay on the door', () => {
  const W = S.T.portalW / 2, H = S.T.portalH / 2; for (const [x, y] of TILES) assert(Math.abs(x) + TILE * .9 < W + .02 && Math.abs(y) + TILE * .87 < H + .02, 'a tile sticks out at ' + x + ', ' + y); assert(RIM > FRONT, 'the hole would hide the rim'); let miss = 0, all = 0; for (let x = -W + .13; x < W - .13; x += .03) for (let y = -H + .13; y < H - .13; y += .03) { all++; if (!TILES.some(t => Math.hypot(t[0] - x, t[1] - y) < TILE * 1.03)) miss++; } assert.equal(miss, 0, `${miss} of ${all} spots in the middle have no tile`);
});
test('repainting mid-flight leaves no haze past the cancelled shot', () => {
  const s = S.newState(0), h = makeHaze(m => m);
  const launch = which => {
    S.launch(s, which, s.p.e, S.norm([0, -.2, -1]));
    const f = s.fly.at(-1);
    f.from = [...s.p.e];
    h.add(f, 0xffff00);
    return f;
  };
  const first = launch(0), other = launch(1);
  S.step(s, {}, .01);
  h.tick(.01);
  const replacement = launch(0);
  assert.deepEqual(s.fly, [other, replacement]);
  assert.equal(h.uni.uTrip.value[0], first.t);
  assert.equal(h.uni.uTrip.value[1], other.T);
  const end = S.add(first.from, S.mul(S.sub(first.to, first.from), first.t / first.T));
  assert(S.len(S.sub(h.uni.uTo.value[0].toArray(), end)) < 1e-6);
  h.tick(2);
  assert(!h.mesh.visible);
});
test('every shot leaves haze behind, and it goes away', () => {
  const h = makeHaze(m => m), shot = z => ({ from: [0, 1, 0], to: [0, 1, z], t: 0, T: .2 }), f = shot(-9); assert(!h.mesh.visible); h.add(f, 0xffd23f); h.add(f, 0xffd23f); assert.equal(h.uni.uAge.value.filter(a => a < 9).length, 1, 'one shot, one trail'); assert(h.mesh.visible); assert.deepEqual(h.uni.uTo.value[0].toArray(), [0, 1, -9]); for (let i = 0; i < 6; i++) h.tick(1 / 60); assert(h.mesh.visible); for (let t = 0; t < .2 + LASTS; t += 1 / 60) h.tick(1 / 60); assert(!h.mesh.visible, 'it never goes away'); for (let i = 0; i < MANY + 3; i++) h.add(shot(-i - 1), 0xff4d94); assert.equal(h.uni.uAge.value.filter(a => a < 9).length, MANY); h.clear(); assert(!h.mesh.visible);
});
// every pack draws exactly the triangles of the pieces you can see: the ones that belong to it, all of them, and nothing twice
const drawsRight = (hide, who) => {
  let draws = 0; const got = new Map(), add = (m, k, n) => m.set(k, (m.get(k) || 0) + n), tri = (p, x, i) => [0, 1, 2].map(j => [p.getX(x.array[i + j]), p.getY(x.array[i + j]), p.getZ(x.array[i + j])].map(v => v.toFixed(3)).join()).join(' ');
  for (const { mesh, now } of hide.packs) { assert.equal(mesh.visible, now.n > 0, who + ': a pack with nothing in it gets drawn, or the other way around'); draws += mesh.visible; let sum = 0; for (let i = 0; i < now.n; i++) { sum += now.counts[i]; const x = mesh.geometry.index, at = now.starts[i] / x.array.BYTES_PER_ELEMENT; assert(Number.isInteger(at) && at + now.counts[i] <= x.count, who + ': a stretch runs off the end'); assert(at % 2 === 0 || x.array.BYTES_PER_ELEMENT === 4, who + ': a stretch starts in the middle of four bytes'); for (let k = 0; k < now.counts[i]; k += 3) { const [a, b, c] = x.array.subarray(at + k, at + k + 3); if (a === b && b === c) continue; add(got, mesh.material.id + ' ' + tri(mesh.geometry.attributes.position, x, at + k), 1); } } assert.equal(sum, now.sum); }
  for (const h of hide.list) if (h.m.visible) { const g = h.m.geometry; for (let k = 0; k < g.index.count; k += 3) add(got, h.m.material.id + ' ' + tri(g.attributes.position, g.index, k), -1); } for (const [k, n] of got) assert.equal(n, 0, `${who}: ${n > 0 ? 'drawn but nobody asked for it' : 'missing'}: ${k}`); return draws; };
const leaves = room => { const out = []; room.g.traverse(o => { if (o.name === 'train door') out.push(o); }); return out; };
test('what gets left out of the picture is out of sight, and steel at a door has a hole in it', () => {
  const lens = new THREE.PerspectiveCamera(86, 393 / 852, .01, 60), VP = new THREE.Matrix4(), v = new THREE.Vector4(), area = (g, a = 0) => { const p = g.attributes.position, x = g.index, n = x ? x.count : p.count, at = i => new THREE.Vector3().fromBufferAttribute(p, x ? x.getX(i) : i), A = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { const o = at(i); a += A.crossVectors(at(i + 1).sub(o), at(i + 2).sub(o)).length() / 2; } return a; }; let hidden = 0, all = 0, corners = 0, holes = 0;
  for (const n of [0, 4, 11, 16, 24]) { const { L, room } = build(n), list = room.hide.list, whole = new THREE.BoxGeometry(9, 4, 30, 20, 9, 60).toNonIndexed(), cut = inPieces(whole, 300), sum = cut.reduce((a, g) => a + area(g), 0); assert(Math.abs(sum - area(whole)) < .01, 'pieces got lost: ' + sum); assert(cut.length > 8 && cut.every(g => g.index.count / 3 <= 300)); assert(!room.g.children.some(o => list.some(h => h.m === o)), 'a piece gets drawn by itself');
    for (let k = 0; k < 60; k++) { const a = L.air[Math.random() * L.air.length | 0], e = [0, 1, 2].map(i => rnd(a.min[i] + .1, a.max[i] - .1)), cam = new THREE.Object3D(), doors = [0, 1].map(() => { const p = room.steel[Math.random() * room.steel.length | 0].geometry.attributes.position, i = Math.random() * p.count | 0; return { c: [p.getX(i), p.getY(i), p.getZ(i)], n: [0, 0, 1] }; }); cam.position.set(...e); cam.rotation.set(rnd(-.9, .9), rnd(-3.1, 3.1), 0, 'YXZ'); cam.updateMatrixWorld(); cam.matrixWorldInverse = cam.matrixWorld.clone().invert(); lens.updateProjectionMatrix(); VP.multiplyMatrices(lens.projectionMatrix, cam.matrixWorldInverse);
      const sc = k & 1 ? [0, 0, 393, 852] : [120, 300, 260, 610]; room.hide.look(lens.projectionMatrix, cam, sc, 393, 852, null, doors); if (k < 12) drawsRight(room.hide, L.name);
      for (const h of list) { all++; if (h.two) { const near = h.m.material === h.two[0], p = h.m.geometry.attributes.position; if (!near) for (let i = 0; h.m.visible && i < p.count; i += 7) for (const d of doors) { corners++; assert(Math.hypot(p.getX(i) - d.c[0], p.getY(i) - d.c[1], p.getZ(i) - d.c[2]) > 1.3, L.name + ': steel right in a door, and it has no hole'); } else holes++; }
        if (h.m.visible) continue; hidden++; const p = h.m.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.set(p.getX(i), p.getY(i), p.getZ(i), 1).applyMatrix4(VP); if (v.w < .05) continue; const x = (v.x / v.w * .5 + .5) * 393, y = (v.y / v.w * .5 + .5) * 852; assert(!(x > sc[0] + 1 && x < sc[2] - 1 && y > sc[1] + 1 && y < sc[3] - 1), `${L.name}: something you should see is left out, at ${x.toFixed(0)}, ${y.toFixed(0)}`); } } }
    room.hide.all(); assert(list.every(h => h.m.visible)); drawsRight(room.hide, L.name); assert(room.hide.packs.length < 20, `${L.name}: ${room.hide.packs.length} packs`); }
  assert(hidden > all * .3, 'hardly anything gets left out'); assert(holes > 20 && corners > 1000); return `${Math.round(hidden / all * 100)}% of the pieces left out on average`;
});
test('the train opens when the rules say so, and shuts behind you', () => {
  for (const n of LEVELS.keys()) { const { s, L, room } = build(n), list = leaves(room), gap = () => Math.abs(list[1].position.x - list[0].position.x), run = k => { for (let i = 0; i < k; i++) room.live(s, i / 60, 1 / 60); }; assert.equal(list.length, 2, L.name + ' has no train'); const gate = gateAt(L, mouth(L)); s.door2 = 0; run(80); if (L.door) { assert(gate, L.name + ': no gate at the train'); assert(gap() < .02, L.name + ': the train is open before it should be'); s[gate] = 1; run(80); } assert(gap() > 1.4, `${L.name}: open, but the doors are still in the way: ${gap().toFixed(2)}`); s.won = true; run(80); assert(gap() < .02, L.name + ': it leaves with its doors open'); }
});
test('at a stop everybody talks about doors and paint', () => { const said = o => typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(said) : []; for (const t of [...said(SAY), ...LEVELS.flatMap(l => [l.name, l.teach, ...l.say, ...l.hints]), ...WORLD.signs.map(q => q.text), ...FEATS.flat().filter(t => typeof t === 'string')]) assert(!/portal/i.test(t), 'still the old word: ' + t); for (const n of DRESSED) { const l = LEVELS[n]; for (const t of [l.name, l.teach, ...l.say, ...l.hints]) assert(!/portal|\bgun|\bkeys?\b|elevator|\blift\b|trunk/i.test(t), `${l.name} says: ${t}`); } });
test('wet floor captures all six faces before play',()=>{
  const {room}=build(0), floor=room.mirror;
  let count=0;
  const update=THREE.CubeCamera.prototype.update;
  THREE.CubeCamera.prototype.update=()=>{count++};
  try {
    const render=()=>floor.draw({getRenderTarget(){},setRenderTarget(){},setScissorTest(){}},{});
    render(); // shader rehearsal
    floor.prime(render);
    assert.equal(count,2);
    render(); assert.equal(count,2);
  } finally { THREE.CubeCamera.prototype.update=update; }
});
test('lamps hang on something outside the painted gap sign',()=>{
  const {room,trim}=build(0), sign=room.flat.find(f=>f.key==='trouble');
  for(const {at} of hung(trim)){
    const [x,y,z]=S.sub(at,sign.p);
    assert(Math.abs(z)>.01 || Math.abs(x)>sign.w/2 || Math.abs(y)>sign.h/2,
      'mount on sign at '+at);
  }
});
end();
