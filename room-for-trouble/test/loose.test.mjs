// A look through a door leaves out what that door can't show. Nothing it can show is allowed to go missing
import assert from 'node:assert/strict';
import { suite, withThree } from './kit.mjs';
const THREE = await withThree(), { Culler, Loose } = await import('../cull.js'), { test, end } = suite();
const cam = new THREE.PerspectiveCamera(64, 2, .05, 900); cam.position.set(3, 2, 10); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
const look = (sc, gate = null) => new Culler().look(cam.projectionMatrix, cam, sc, 800, 400, gate);
const ball = (x, y, z, r = .5) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 4)); m.position.set(x, y, z); m.updateMatrixWorld(); return m; };
const shown = (sc, things, sky = null, gate = null) => { const scene = new THREE.Scene(); things.forEach(m => scene.add(m)); if (sky) scene.add(sky); scene.updateMatrixWorld(true); const l = new Loose(); look(sc, gate); l.start(scene, sky); l.hide(cam); const out = things.map(m => m.visible); l.show(); assert(things.every(m => m.visible), 'something stayed hidden after the look'); return out; };
test('only what is inside the opening gets drawn', () => {
  assert.deepEqual(shown([0, 0, 800, 400], [ball(3, 2, 0), ball(9, 2, 0), ball(3, 2, 20)]), [true, true, false]);
  assert.deepEqual(shown([350, 150, 450, 250], [ball(3, 2, 0), ball(9, 2, 0), ball(-3, 2, 0)]), [true, false, false]);
});
test('something that only sticks in with its edge stays', () => assert.deepEqual(shown([400, 0, 800, 400], [ball(2.7, 2, 0), ball(1.5, 2, 0)]), [true, false]));
test('nothing from behind the door you look out of', () => assert.deepEqual(shown([0, 0, 800, 400], [ball(3, 2, 4), ball(3, 2, -4)], null, { c: [0, 0, 0], n: [0, 0, -1] }), [false, true]));
test('planets are endlessly far away, whoever moves', () => {
  const sky = new THREE.Group(), near = ball(0, 0, -5, 1), side = ball(5, 0, 0, 1), paper = ball(5, 0, 0, 1); near.renderOrder = side.renderOrder = 12; paper.renderOrder = 10; for (const m of [near, side, paper]) { m.frustumCulled = false; sky.add(m); }
  const scene = new THREE.Scene(); scene.add(sky); scene.updateMatrixWorld(true); const l = new Loose(); look([0, 0, 800, 400], { c: [0, 0, 300], n: [0, 0, 1] }); l.start(scene, sky); l.hide(cam); assert.deepEqual([near.visible, side.visible, paper.visible], [true, false, true]); l.show();
});
end();
