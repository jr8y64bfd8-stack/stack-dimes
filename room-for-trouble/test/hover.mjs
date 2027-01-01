// Nothing may stand in the air over an open door. This looks at everything that gets built in the 25 stops and finds what stands on a floor
// (or a ceiling) where a door fits, isn't solid, and would stay up. Something small like that belongs in trinkets.js, where it's loose.
// Something that's bolted down needs a pin: a spot it shrinks into when a door opens there (station.js, r.with).
import { open, done } from './shots.mjs';
const { b, p, errs } = await open(932, 430);
const bad = await p.evaluate(async () => {
  const t = __roomTest, S = t.S, { Kit } = await import('./gear.js'), { Shop } = await import('./station.js'), put = Kit.prototype.put, hang = Shop.prototype.with, rec = [], out = [], axes = [0, 1, 2];
  Kit.prototype.put = function (geo, color, mat, ...more) { const from = this.bins[mat]?.p.length || 0, r = put.call(this, geo, color, mat, ...more), p = this.bins[mat].p, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = from; i < p.length; i++) { const k = (i - from) % 3; lo[k] = Math.min(lo[k], p[i]); hi[k] = Math.max(hi[k], p[i]); } rec.push({ kit: this, lo, hi, pin: this.pin?.[3] }); return r; };
  Shop.prototype.with = function (...a) { this.k.shop = true; hang.apply(this, a); }; // (what moves by itself is built in kits of its own)
  for (let n = 0; n < 25; n++) {
    rec.length = 0; t.load(n); const list = rec.filter(r => r.kit.shop && r.pin === -1 && axes.every(i => r.hi[i] - r.lo[i] < 2.1)), seen = new Set(), ghosts = S.SOLIDS.filter(b => b.ghost);
    list.forEach((first, i) => {
      if (seen.has(i)) return; const c = { lo: [...first.lo], hi: [...first.hi] }, queue = [first]; seen.add(i); // everything that touches is one thing
      while (queue.length) { const a = queue.pop(); for (const k of axes) { c.lo[k] = Math.min(c.lo[k], a.lo[k]); c.hi[k] = Math.max(c.hi[k], a.hi[k]); } list.forEach((o, j) => { if (!seen.has(j) && axes.every(k => o.lo[k] < a.hi[k] + .025 && o.hi[k] > a.lo[k] - .025)) { seen.add(j); queue.push(o); } }); }
      const size = axes.map(k => c.hi[k] - c.lo[k]), mid = axes.map(k => (c.hi[k] + c.lo[k]) / 2); if (Math.max(...size) > 2.6 || size[1] < .09 || Math.max(size[0], size[2]) < .2) return; // (too big to overlook, flat on the floor, or a post in a corner)
      if (ghosts.some(b => mid.every((v, k) => v > b.min[k] - .05 && v < b.max[k] + .05))) return; // solid
      for (const [side, y] of [[1, c.lo[1]], [-1, c.hi[1]]]) { const hit = S.castWalls([mid[0], y + side * .05, mid[2]], [0, -side, 0], .17); if (hit && S.takes(t.s, [mid[0], y + side * (.05 - hit.t), mid[2]], [0, side, 0])) return out.push(`stop ${n + 1}, at ${mid.map(v => v.toFixed(1)).join(' ')}, ${size.map(v => v.toFixed(2)).join(' by ')}`); }
    });
  }
  return out;
});
// everything you can carry is drawn by one pool of boxes. When it's full, things go missing
const full = await p.evaluate(() => { const t = __roomTest, out = []; const boxes = () => { let most = null; t.scene.traverse(o => { if (o.isInstancedMesh && (!most || o.instanceMatrix.count > most.instanceMatrix.count) && o.geometry.type === 'BoxGeometry') most = o; }); return [most.count, most.instanceMatrix.count]; }; for (const n of [1, 9, 13, 14, 'out']) { t.load(n); t.go(); for (let i = 0; i < 30; i++) t.tick(1 / 60); const e = t.s.p.e; t.S.shoot(t.s, 0, [e[0], e[1], e[2] - .8], [0, -1, 0]); t.S.shoot(t.s, 1, [e[0], e[1], e[2] - 3.4], [0, -1, 0]); t.tick(1 / 60); t.draw(); const [n1, cap] = boxes(); out.push(`${typeof n === 'number' ? n + 1 : n}: ${n1}`); if (n1 > cap * .96) out.bad = true; } return { text: out.join(', '), bad: !!out.bad }; });
console.log(full.bad ? 'FAIL' : 'ok  ', 'room left in the pool of boxes', full.text); if (full.bad) bad.push('the pool');
// held upright, a tip can be three lines long. Whoever is talking moves down
await p.setViewportSize({ width: 430, height: 932 }); await p.addStyleTag({ content: '*{transition:none!important}' });
const hidden = await p.evaluate(() => { const t = __roomTest, out = []; t.load(1); t.go(); for (let i = 0; i < 420; i++) { t.time.value += 1 / 60; t.tick(1 / 60); } t.draw(); const tip = document.getElementById('coach').getBoundingClientRect(); for (const yaw of [0, .6, -.6, 3]) { t.s.p.yaw = yaw; t.s.events.push({ k: 'say', who: 'gus', mood: 'up2', b: { c: [-2.4, 7, 6.42] } }); for (let i = 0; i < 6; i++) { t.time.value += 1 / 60; t.tick(1 / 60); } t.draw(); const q = [...document.querySelectorAll('.say')].map(o => o.getBoundingClientRect()); if (!q.length) out.push('nobody talked'); for (const r of q) if (r.left < tip.right && r.right > tip.left && r.top < tip.bottom && r.bottom > tip.top) out.push(`turned ${yaw}: ${Math.round(tip.bottom - r.top)} px behind the tip`); } return tip.height > 30 ? out : ['no tip']; });
console.log(hidden.length ? 'FAIL' : 'ok  ', 'nobody talks behind the tip card', hidden.join(', ')); bad.push(...hidden);
for (const w of bad) console.log('FAIL', w); if (!bad.length) console.log('ok   nothing hangs in the air over a door'); if (errs.length) console.log('FAIL', errs[0]); console.log(bad.length || errs.length ? 'failed' : 'all good'); if (bad.length || errs.length) process.exitCode = 1;
await b.close(); done();
