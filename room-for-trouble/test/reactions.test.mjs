// Check the poses on the real models at several refresh rates.
import assert from 'node:assert/strict';
import { withThree } from './kit.mjs';
const T = await withThree();
const { makeJudges } = await import('../folk.js');
const { makeOutside } = await import('../outside.js');
const { WORLD, begin, BIG, call, DUCKS } = await import('../world.js');
const { newState } = await import('../sim.js');

for (const fps of [24, 30, 45, 60, 120]) {
  const g = new T.Group(), tick = makeJudges(g);
  const count = () => {
    let boxes = 0;
    g.traverse(o => boxes += (o.boxes?.length || 0) / 9);
    return boxes;
  };
  const boxes = count(), peak = [0, 0, 0];
  const s = { p: { e: [49, -8.4, 68] }, out: { dive: { t: 0, marks: [6, 8, 4] } } };
  let shortest = 1;
  for (let n = 0; n <= 7 * fps; n++) {
    const t = n / fps;
    if (t > 6) s.out.dive = null;
    else s.out.dive.t = t;
    tick(1 / fps, s, t, 0);
    for (let i = 0; i < 3; i++) {
      const card = g.children[2 * i + 1];
      if (card.visible) peak[i] = Math.max(peak[i], card.position.y - DUCKS[i][1] - DUCKS[i][3] * .92);
      if (t > 3) assert.equal(card.rotation.z, 0);
      if (t > 6.5) assert(!card.visible);
    }
    if (t > 2.27 && t < 2.42) shortest = Math.min(shortest, g.children[4].children[0].scale.y);
  }
  assert(peak[0] < .4 && peak[1] < .4 && peak[2] > 2 && shortest < .74);
  assert.equal(count(), boxes);
}

for (const fps of [30, 45, 60, 120]) {
  const s = begin(newState(WORLD)), view = makeOutside(WORLD, m => m);
  s.p.e = [0, 60, -120];
  const face = view.g.children.find(o => o.position.z === BIG.c[2] && o.position.y === BIG.c[1]);
  const [left, right] = face.children;
  function advance(a, b) {
    for (let n = Math.round(a * fps); n < Math.round(b * fps); n++) {
      s.out.call = 7.5 - n / fps;
      view.live(1 / fps, s, n / fps);
    }
  }
  assert(call(s)); assert(!call(s));
  advance(0, .35); assert.equal(left.scale.y, 1);
  advance(.35, .7); assert(left.position.x > -4 && right.position.x > 6);
  advance(.7, 1.2); assert(right.position.x < 4 && left.position.x < -2.5);
  advance(1.2, 1.7); assert.equal(right.scale.y, .12);
  advance(1.7, 2.4); assert.equal(right.scale.y, 1); assert(right.position.x > 6.9);
}
console.log('Passed card flight, landing, reset and staggered eye response');
