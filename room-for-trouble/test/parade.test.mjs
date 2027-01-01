// The title screen (parade.js): the way from the pink door to the yellow one
import assert from 'node:assert/strict'; import { suite, withThree } from './kit.mjs'; await withThree();
const { spot, WAY } = await import('../parade.js'), { LETTERS } = await import('../letters.js'), { test, end } = suite();
test('nobody jumps on the way, and nobody turns on the spot', () => { let was = spot(0), most = 0, bend = 0; for (let d = .01; d <= WAY; d += .01) { const now = spot(d); most = Math.max(most, Math.hypot(now[0] - was[0], now[1] - was[1])); bend = Math.max(bend, Math.abs(now[2] - was[2])); was = now; } assert(most < .011 && most > .009, 'step ' + most); assert(bend < .02, 'turn ' + bend); });
test('he starts behind the pink door, ends behind the yellow one, and is in front of the wall in between', () => { const a = spot(0), b = spot(WAY); assert(a[1] < -.6 && b[1] < -.6); assert(a[0] > .5 && b[0] < -3); for (let d = 1; d < WAY - 1; d += .05) { const [x, z] = spot(d); assert(z > 0 && z < 1.31 && x <= a[0] + 1e-9 && x >= b[0] - 1e-9, d + ' ' + x + ' ' + z); } });
test('he comes out facing you and goes in with his back to you', () => { assert.equal(spot(.1)[2], 0); assert(Math.abs(spot(WAY - .1)[2] - Math.PI) < 1e-9); });
test('the title has all its letters', () => { for (const c of 'ROOMFORTROUBLE') { const [w, path] = LETTERS[c]; assert(w > 500 && w < 900 && /^M/.test(path) && !/[^MLQ\d\s-]/.test(path), c); } });
end();
