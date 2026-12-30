// The station look in the real page: walls have their tiles, and what hangs on a wall makes room for a door and comes back when it's gone
import { open, done } from './shots.mjs';
const { b, p, errs } = await open(390, 760); let bad = 0; const ok = (n, v, x = '') => { if (!v) { bad++; process.exitCode = 1; } console.log(v ? 'ok  ' : 'FAIL', n, x); };
await p.evaluate(async () => {
  window.wallDoor=(await import('./test/pagefixtures.mjs')).wallDoor;
  const t = __roomTest, S = t.S, c = document.getElementById('game'), g = c.getContext('webgl2'); t.set.gear = { ...t.set.gear, look: 'writer' }; t.wear(); t.load(0); t.go(); t.tick(1 / 60); // (in the hoodie: a goof is so wide that his belly gets in the way of what we look at through the door)
  // the colors around a spot in the room, as the camera sees it: [how many different ones, the average]
  window.spot = (at, r = 14) => { t.draw(); const s = t.s, d = S.qRot(S.qConj(S.eyeQuat(s)), S.sub(at, s.p.e)), x = Math.round((d[0] / -d[2] / S.VIEW[0] * .5 + .5) * c.width), y = Math.round((d[1] / -d[2] / S.VIEW[1] * .5 + .5) * c.height), a = new Uint8Array(r * r * 16), m = new Set(), sum = [0, 0, 0]; g.readPixels(x - r, y - r, r * 2, r * 2, g.RGBA, g.UNSIGNED_BYTE, a); for (let i = 0; i < a.length; i += 4) { m.add((a[i] >> 3) * 1024 + (a[i + 1] >> 3) * 32 + (a[i + 2] >> 3)); for (let k = 0; k < 3; k++) sum[k] += a[i + k]; } return [m.size, sum.map(v => Math.round(v / (a.length / 4)))]; };
  window.stand = (e, yaw, pitch = 0) => { const s = t.s; s.p.e = e; s.p.yaw = yaw; s.p.pitch = pitch; s.p.v = [0, 0, 0]; s.p.tilt = [0, 0, 0, 1]; s.p.flip = null; }; window.run = n => { for (let i = 0; i < n; i++) t.tick(1 / 60); };
  window.put = (w, c, n) => { t.s.portals[w]=window.wallDoor(S,c,n); };
});
const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
// the line map on the wall behind you hangs at [.1, 1.86, 9] and is 2.1 m wide. A door next to it covers its edge, so the rest would stick out.
// (The camera stands where the outline of the next door doesn't cross any of the spots we look at)
const r = await p.evaluate(() => { const look = () => stand([0, 1.8, 3.5], Math.PI, 0), bit = [-.45, 1.75, 9], wall = [-1.35, 1.75, 9]; look(); const out = { wall: spot(wall, 10), before: spot(bit, 8) }; put(0, [1.55, 1, 9], [0, 0, -1]); run(40); look(); out.during = spot(bit, 8); out.door = spot([.98, 1.3, 9], 3); __roomTest.s.portals[0] = null; run(40); look(); out.after = spot(bit, 8); return out; });
ok('the wall has tiles', r.wall[0] > 11, `${r.wall[0]} colors`); ok('a map hangs there', far(r.before[1], r.wall[1]) > 25, `${r.before[1]} next to ${r.wall[1]}`); ok('it makes room for a door', far(r.during[1], r.before[1]) > 25 && far(r.during[1], r.wall[1]) < 30, `${r.during[1]} next to ${r.wall[1]}`); ok('the door is yellow paint', r.door[1][0] > 110 && r.door[1][0] - r.door[1][2] > 50, String(r.door[1])); ok('and it comes back when the door is gone', far(r.after[1], r.before[1]) < 4, `${r.after[1]}, it was ${r.before[1]}`);
// a pipe comes down the wall, right across an open door
const q = await p.evaluate(() => { const look = () => stand([-3.4, 1.7, 7.2], Math.PI, 0), low = [-3.4, 1.35, 8.9], high = [-3.4, 2.9, 8.9]; look(); const pipe = spot(low, 3), up = spot(high, 3), wall = spot([-3.65, 2.9, 9], 3); put(0, [-3.4, 1, 9], [0, 0, -1]); put(1, [4, 1, 3], [-1, 0, 0]); run(80); look(); return { pipe, up, wall, through: spot(low, 3), above: spot(high, 3) }; });
ok('a pipe comes down the wall', far(q.up[1], q.wall[1]) > 14, `${q.up[1]} next to ${q.wall[1]}`); ok('it stops at a door', far(q.pipe[1], q.through[1]) > 15, `${q.pipe[1]} before, ${q.through[1]} through the door`); ok('and goes on above it', far(q.above[1], q.up[1]) < 10, `${q.up[1]} before, ${q.above[1]} now`);
ok('no errors', !errs.length, errs.slice(0, 3).join(' | ')); console.log(bad ? bad + ' failed' : 'all good'); await b.close(); done();
