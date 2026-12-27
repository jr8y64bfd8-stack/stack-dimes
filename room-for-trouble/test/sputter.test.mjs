import assert from 'node:assert/strict';
import { sputter } from '../sputter.js';
for (const fps of [24, 30, 60, 120]) {
  const g = sputter(), miss = t => g.hear({ k: 'fizzle' }, t);
  miss(0); miss(1); miss(4);
  assert.equal(g.tick(.6), 0);
  miss(4.5); miss(5);
  const y = Array.from({length: 2 * fps}, () => g.tick(1 / fps, false));
  assert(Math.min(...y) < -.2 && Math.max(...y) > .18);
  assert(y.slice(Math.ceil(fps * 1.16)).some(a => a > .08));
  assert.equal(y.at(-1), 0);
  for (const k of ['launch','grab','shoot','win','calm']) {
    g.reset(); miss(1); miss(2); miss(3);
    g.hear({k}, 3);
    assert.equal(g.tick(.6, k === 'calm'), 0);
  }
}
console.log('Delayed sputter, second kick and cancellation passed at four frame rates');
