// Room for Trouble: what every stop has. Lamps, pipes, its name on the wall, posters, thirty years of dirt.
//
// Nobody places these by hand. bare() finds the parts of a wall with nothing on them, and dress() hangs things there, the same way every time.
// What only one stop has is in stops.js.
import * as S from './sim.js';
import { RATIO } from './paint.js';
import { TUBE, RUST } from './station.js';

const ANY = ['tile', 'conc', 'block', 'steel'], UP = [0, 1, 0], DOWN = [0, -1, 0], C = .25, mid = b => [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2);
export const dice = seed => { let q = seed * 9973 + 17; return (a = 1, b) => { q = (q * 48271) % 2147483647; const r = q / 2147483647; return b === undefined ? r * a : a + r * (b - a); }; };

// ---------- bare wall ----------
export function bare(r, L) {
  const planes = new Map(); for (const t of r.tiles) {
    if (Math.abs(t.n[1]) > .5 || !t.kind) continue; const o = 2 - t.ax, id = [t.ax, t.sg, Math.round(t.mid[t.ax] * 50)].join(); let P = planes.get(id); if (!P) planes.set(id, P = { ax: t.ax, o, n: t.n, at: t.mid[t.ax], free: new Map() });
    const a = t.at.map(v => v[o]), b = t.at.map(v => v[1]); for (let x = Math.ceil(Math.min(...a) / C - .5); (x + .5) * C < Math.max(...a); x++) for (let y = Math.ceil(Math.min(...b) / C - .5); (y + .5) * C < Math.max(...b); y++) P.free.set(x * 4096 + y, t.kind);
  }
  const under = (P, x, y) => { const p = [0, y, 0]; p[P.ax] = P.at + P.n[P.ax] * .45; p[P.o] = x; return S.castWalls(p, DOWN, 40)?.t ?? 99; }, busy = [...S.SOLIDS.filter(b => b.ghost), ...(L.bangs || []), ...L.crack0, ...(L.glass || []), ...(L.jelly || []), ...(r.taken || [])];
  // w by h meters. y: how high its middle may be over the floor under it. near: the closer to this spot the better. kinds: which walls will do
  return function find(w, h, { y = [1.5, 1.9], near = null, n = null, kinds = ['tile'], keep = true, pad = .12 } = {}) {
    let best = null, score = 1e9; const W = Math.ceil((w + pad * 2) / C / 2 - 1e-6), H = Math.ceil((h + pad * 2) / C / 2 - 1e-6);
    for (const P of planes.values()) {
      if (n && S.dot(n, P.n) < .9) continue; const cols = new Set(), rows = new Set(); for (const k of P.free.keys()) { cols.add(Math.floor(k / 4096)); rows.add(((k % 4096) + 4096) % 4096); } const ok = (x, y) => { const k = P.free.get(x * 4096 + y); return k && kinds.includes(k); };
      for (const cx of cols) for (const cy of rows) { const yy = cy > 2048 ? cy - 4096 : cy; let fine = true; for (let i = -W; i < W && fine; i++) for (let j = -H; j < H; j++) if (!ok(cx + i, yy + j)) { fine = false; break; } if (!fine) continue; const X = cx * C + .002, Y = yy * C + .002, over = under(P, X, Y); if (over < y[0] || over > y[1]) continue;
        const p = [0, Y, 0]; p[P.ax] = P.at; p[P.o] = X; if (busy.some(b => p.every((v, i) => v > b.min[i] - (i === P.ax ? .9 : w / 2) && v < b.max[i] + (i === P.ax ? .9 : w / 2)))) continue; let room = 0; for (const s of [-1, 1]) { let q = 0; while (q < 14 && ok(cx + s * (W + q), yy)) q++; room += Math.min(q, 14); }
        const d = (near ? S.len(S.sub(p, near)) : 0) - room * .06 + Math.abs(over - (y[0] + y[1]) / 2) * .8; if (d < score) { score = d; best = { P, cx, yy, p, n: [...P.n], over, w }; } } }
    if (!best) return null; if (keep) for (let i = -W; i < W; i++) for (let j = -H; j < H; j++) best.P.free.delete((best.cx + i) * 4096 + best.yy + j); return best;
  };
}

// a tube needs a free strip of ceiling, as long as it is, and nothing between it and the floor right under it
function socket(p, top, drop, along) {
  for (const way of [along, 2 - along]) for (const a of [0, .16, -.16, .32, -.32, .48, -.48, .64, -.64]) for (const b of [0, .3, -.3, .6, -.6]) { const c = [p[0] + (way ? a : b), top, p[2] + (way ? b : a)], h = way ? [.13, .86] : [.86, .13], box = { min: [c[0] - h[0], top - drop - .12, c[2] - h[1]], max: [c[0] + h[0], top - .004, c[2] + h[1]] }; if (S.SOLIDS.some(o => box.min.every((v, i) => v < o.max[i] && box.max[i] > o.min[i]))) continue; if (S.inSolid([c[0], top + .03, c[2]]) && S.inSolid([c[0] + (way ? 0 : .6), top + .03, c[2] + (way ? .6 : 0)])) return { c, way }; } return null;
}

// ---------- everything a stop has ----------
// names: how many times its name is on the wall. posters: [sign, how wide, options for find]. tubes: false if the stop hangs its own. bulbs: how many cages. seed: its own dice
export function dress(r, L, { names = 2, posters = [], tubes = true, bulbs = 4, grime = 9, pipes = true, seed = 1, dust = 170, bright = 1, tag = 1.1, number = true, zap = true, power = false, clear = [] } = {}) {
  const R = dice(seed), find = r.find ||= bare(r, L), rooms = L.air.filter(a => a !== L.hall && !(L.hall && a.min.every((v, i) => Math.abs(v - L.hall.min[i]) < .01)) && !(L.lobby && Math.abs(a.min[0] - L.lobby.min[0]) < .01 && Math.abs(a.max[0] - L.lobby.max[0]) < .01)), start = [L.start[0], L.start[1] + 1.6, L.start[2]], face = [-Math.sin(L.start[3]), 0, -Math.cos(L.start[3])];
  // tubes under every ceiling, in rows
  if (tubes) { const on = [1, .5, 1, 1, .5, 1, 0, 1]; let i = Math.floor(R(8)), flick = zap ? 2 + Math.floor(R(3)) : -1, many = 0; for (const a of rooms) { const [w, h, d] = [0, 1, 2].map(k => a.max[k] - a.min[k]); if (h < 2.4 || w * d < 7) continue; const nx = Math.max(1, Math.round(w / 4.4)), nz = Math.max(1, Math.round(d / 4.6)), along = d >= w ? 2 : 0; for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) { const p = [a.min[0] + (x + .5) * w / nx + R(-.2, .2), a.max[1] - .08, a.min[2] + (z + .5) * d / nz + R(-.3, .3)], up = S.castWalls([p[0], a.max[1] - .45, p[2]], UP, 40)?.t ?? 0; if (up > .5 || (L.chute && S.inside([p[0], L.chute.min[1] + .2, p[2]], L.chute, 1))) continue; if (many >= 14 || clear.some(([X, Z, l = 1.4]) => Math.abs(p[0] - X) < l + .5 && Math.abs(p[2] - Z) < 1.1)) continue; const drop = Math.min(1.15, .62 + Math.max(0, h - 5) * .08), top = a.max[1], y = top - drop, fit = socket(p, top, drop, along); if (!fit) continue; p[0] = fit.c[0]; p[2] = fit.c[2]; const run = fit.way, low = S.castWalls([p[0], y - .1, p[2]], DOWN, 40)?.t ?? 9, state = power || i === flick ? 'zap' : on[i % 8]; i++; many++;
      r.tube([p[0], y, p[2]], run, 1.5, top, { on: state, k: bright * (1 + Math.max(0, low - 4.5) * .07) }); if (state === 1 || state === .5) for (const s of [-1, 1]) { const q = Math.min(4.2, low - .4), A = run ? [.06 * s, .75] : [.75, .06 * s], B = run ? [.7 * s, 1.5] : [1.5, .7 * s]; r.beam([p[0] - (run ? -A[0] : A[0]), y - .06, p[2] + (run ? -A[1] : A[1])], [p[0] + A[0], y - .06, p[2] + (run ? A[1] : A[1])], [p[0] + B[0], y - q, p[2] + B[1]], [p[0] + (run ? B[0] : -B[0]), y - q, p[2] + (run ? -B[1] : B[1])], TUBE, state === 1 ? .045 : .03); } } } }
  // its name, its number, its posters
  for (let i = 0; i < names; i++) { const w = i ? 2.6 : 3.2, at = i ? null : S.add(start, S.mul(face, 5)); const f = find(w, w / RATIO('name'), { y: [1.9, 2.9], near: at || S.add(start, S.mul(face, -2)) }) || find(2.1, 2.1 / RATIO('name'), { y: [1.7, 4.2], near: at || start, kinds: ANY }); if (f) r.tag('name', f.p, f.n, f.w, { lift: tag }); }
  if (number) { const f = find(.72, .72, { y: [2.2, 3.6], near: S.add(start, S.mul(face, 3)) }) || find(.6, .6, { y: [1.5, 5], near: start, kinds: ANY, pad: .05 }); if (f) r.tag('num', f.p, f.n, f.w, { lift: tag }); }
  posters.forEach(([key, w, o = {}], i) => { const f = find(w, w / RATIO(key), { y: [1.45, 1.95], near: S.add(start, S.mul(face, i * 1.5)), ...o }); if (f) (o.how === 'frame' ? r.frame(key, f.p, f.n, w, o) : o.how === 'enamel' ? r.enamel(key, f.p, f.n, w, o) : r.tag(key, f.p, f.n, w, { spin: o.spin ?? R(-.035, .035), lift: o.lift ?? 1.05, bright: o.bright })); });
  // bulbs in cages, where the tubes don't reach
  for (let i = 0; i < bulbs; i++) { const a = rooms[i % rooms.length], tall = a.max[1] - a.min[1] > 7.5, f = find(.4, .4, { y: tall && i & 1 ? [4.6, 7] : [2.5, 3.6], near: [R(a.min[0], a.max[0]), a.min[1] + R(2, 6), R(a.min[2], a.max[2])], kinds: ['tile', 'conc', 'block', 'steel'], pad: .12 }); if (f) r.bulb(f.p, f.n, { r: tall ? 1.7 : 1.35 }); }
  // water has been coming down here
  for (let i = 0; i < grime; i++) { const w = R(.8, 1.4), f = find(w, w / RATIO('grime'), { y: [2, 6], near: [R(-9, 9), start[1] + 3, R(-16, 6)], kinds: ['tile', 'conc', 'block'], keep: false, pad: .14 }); if (f) r.tag('grime', f.p, f.n, w); }
  // pipes along the ceiling, on the long walls
  if (pipes) for (const a of rooms) { const [w, h, d] = [0, 1, 2].map(k => a.max[k] - a.min[k]); if (h < 3 || w * d < 16) continue; const o = d >= w ? 2 : 0, k = 2 - o, y = a.max[1] - .5; for (const s of [0, 1]) { const p = [0, y, 0], q = [0, y, 0], at = s ? a.max[k] - .16 : a.min[k] + .16, m = mid(a); m[1] = y; m[k] = at + (s ? .3 : -.3); if (!S.inSolid(m)) continue; p[k] = q[k] = at; p[o] = a.min[o]; q[o] = a.max[o]; r.pipes([[p, q]], s ? .045 : .035, s ? 0x4a4d4c : RUST); if (s) r.pipes([[S.add(p, [0, -.14, 0]), S.add(q, [0, -.14, 0])]], .03, 0x4a4d4c); } }
  const big = rooms.reduce((a, b) => (vol(b) > vol(a) ? b : a), rooms[0]); if (dust) r.dust(dust, [big.min[0] + .3, big.min[1] + .3, big.min[2] + .3, big.max[0] - .3, Math.min(big.max[1] - .3, big.min[1] + 9), big.max[2] - .3]);
  return { find, R, rooms, big };
}
const vol = b => [0, 1, 2].reduce((a, i) => a * (b.max[i] - b.min[i]), 1);
// where the wet floor takes its picture, for a stop that doesn't say
export function mirrorFor(L, tiles, seed = 1) {
  const R = dice(seed + 5), y = L.start[1], a = L.air.find(b => S.inside([L.start[0], y + .5, L.start[2]], b)) || L.air[0], c = mid(a), floor = tiles.filter(t => t.kind === 'slab' && t.n[1] > .5), low = L.air.find(b => b !== a && b.min[1] < y - 1) || a, pools = []; for (let i = 0; i < 40 && pools.length < 6 && floor.length; i++) { const t = floor[Math.floor(R(floor.length))]; if (pools.some(p => Math.hypot(p[0] - t.mid[0], p[1] - t.mid[2]) < 2.4)) continue; pools.push([t.mid[0], t.mid[2], R(1, 1.8), R(.5, .9)]); }
  return { at: [c[0], y + 1.7, c[2]], low: y - .5, boxes: [[a.min, a.max], [low.min, low.max]], pools };
}
