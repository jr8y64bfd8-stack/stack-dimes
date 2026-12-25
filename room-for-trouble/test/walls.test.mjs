// what gets drawn: no two surfaces in the same place, and the far shadows still fit into this three.js. V=1 shows the numbers for every room
import assert from 'node:assert/strict'; import * as S from '../sim.js'; import { LEVELS } from '../levels.js'; import { cutTiles } from '../walls.js'; import { suite, withThree } from './kit.mjs'; await withThree();
const { test, end } = suite(); let was = 0; const bad = [];
for (let n = 0; n < LEVELS.length; n++) {
  S.newState(n); const L = S.LV, open = q => L.air.some(b => S.inside(q, b)) && !S.inSolid(q), marks = [L.hall, ...L.hot, ...(L.paint || [])];
  const count = t => { const by = new Map(); t.forEach(q => { const k = q.ax + '' + q.sg + Math.round(q.at[0][q.ax] * 200); if (!by.has(k)) by.set(k, []); by.get(k).push(q); }); let hits = 0, area = 0; for (const g of by.values()) for (let a = 0; a < g.length; a++) for (let c = a + 1; c < g.length; c++) { const w = Math.min(g[a].x1, g[c].x1) - Math.max(g[a].x0, g[c].x0), h = Math.min(g[a].y1, g[c].y1) - Math.max(g[a].y0, g[c].y0); if (w > .003 && h > .003) { hits++; area += w * h; } } return [hits, area]; };
  const t0 = performance.now(), tiles = cutTiles(S.SOLIDS, open, L.fly ? 1 : .5, marks), ms = performance.now() - t0, [hits] = count(tiles);
  // the old way, for comparison: every box draws all of its own surface
  const old = []; const cell = L.fly ? 1 : .5; for (const b of S.SOLIDS) for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) { const i = (ax + 1) % 3, j = (ax + 2) % 3; for (let a = b.min[i]; a < b.max[i] - 1e-6; a += cell) for (let c = b.min[j]; c < b.max[j] - 1e-6; c += cell) { const x1 = Math.min(a + cell, b.max[i]), y1 = Math.min(c + cell, b.max[j]), p = [0, 0, 0]; p[ax] = (sg > 0 ? b.max[ax] : b.min[ax]) + sg * .02; p[i] = (a + x1) / 2; p[j] = (c + y1) / 2; if (open(p)) { const v = [0, 0, 0]; v[ax] = sg > 0 ? b.max[ax] : b.min[ax]; old.push({ ax, sg, at: [v], x0: a, x1, y0: c, y1 }); } } }
  const [oh, oa] = count(old); was += oh > 0; if (hits) bad.push(`room ${n + 1}: ${hits}`); if (process.env.V) console.log(String(n + 1).padStart(2), L.name.padEnd(18), 'before:', String(oh).padStart(3), 'overlaps', oa.toFixed(2).padStart(6), 'm2   now:', hits, '  tiles', old.length, '->', tiles.length, '  ' + ms.toFixed(0) + ' ms');
}
test('no two surfaces in the same place, in any room', () => { assert(!bad.length, 'overlaps in ' + bad.join(', ')); return `drawn the simple way, ${was} rooms would flicker`; });
// the far shadows outside (land.js) are swapped into three.js's own shader text. If a new three.js words it differently, say so here
const { ShaderChunk, ShaderLib } = await import('../vendor/three.module.min.js'), found = [...ShaderChunk.lights_fragment_begin.matchAll(/getShadow\(\s*directionalShadowMap\[ i \][^;]*?vDirectionalShadowCoord\[ i \]\s*\)/g)].length;
const gone = [['vertexShader', ['color_vertex', 'common', 'shadowmap_vertex']], ['fragmentShader', ['common', 'shadowmap_pars_fragment', 'lights_fragment_begin']]].flatMap(([k, l]) => l.filter(n => !ShaderLib.lambert[k].includes(`#include <${n}>`)));
test('the far shadows still fit into this three.js', () => { assert.equal(found, 1, found + ' places to put them'); assert(!gone.length, 'missing ' + gone); });
// the five spots a soft shadow looks at, turned one by one (three.js) and all at once (cull.js)
const { quickShadows } = await import('../cull.js');
test('soft shadows look at the same five spots', () => {
  const before = ShaderChunk.shadowmap_pars_fragment, was = [...before.matchAll(/vogelDiskSample\( (\d), 5, phi \) \* radius/g)].map(m => +m[1]); quickShadows(); const now = ShaderChunk.shadowmap_pars_fragment, got = [...now.matchAll(/turn \* vec2\( (-?[\d.]+), (-?[\d.]+) \)/g)].map(m => [+m[1], +m[2]]); assert.deepEqual(was, [0, 1, 2, 3, 4]); assert.equal(got.length, 5, 'nothing got swapped');
  const [, cs, sn] = now.match(/float cs = (\w+)\( phi \) \* radius, sn = (\w+)\( phi \) \* radius; mat2 turn = mat2\( cs, sn, - sn, cs \);/) || []; assert.deepEqual([cs, sn], ['cos', 'sin']); for (const phi of [0, 1, 2.5, 4.4, 6]) for (const i of was) { const r = Math.sqrt((i + .5) / 5), a = i * 2.399963229728653 + phi, [x, y] = got[i], c = Math.cos(phi), s = Math.sin(phi); assert(Math.hypot(r * Math.cos(a) - (c * x - s * y), r * Math.sin(a) - (s * x + c * y)) < 1e-5, `spot ${i} moved`); }
});
end();
