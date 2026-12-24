// The hotel look in the real page: walls have their pattern, and what hangs on a wall makes room for a door and comes back when it's gone
import { open, done } from './shots.mjs';
const { b, p, errs } = await open(390, 760); let bad = 0; const ok = (n, v, x = '') => { if (!v) { bad++; process.exitCode = 1; } console.log(v ? 'ok  ' : 'FAIL', n, x); };
await p.evaluate(() => {
  const t = __roomTest, S = t.S, c = document.getElementById('game'), g = c.getContext('webgl2'); t.load(0); t.go(); t.tick(1 / 60);
  // the colors around a spot in the room, as the camera sees it: [how many different ones, the average]
  window.spot = (at, r = 14) => { t.draw(); const s = t.s, d = S.qRot(S.qConj(S.eyeQuat(s)), S.sub(at, s.p.e)), x = Math.round((d[0] / -d[2] / S.VIEW[0] * .5 + .5) * c.width), y = Math.round((d[1] / -d[2] / S.VIEW[1] * .5 + .5) * c.height), a = new Uint8Array(r * r * 16), m = new Set(), sum = [0, 0, 0]; g.readPixels(x - r, y - r, r * 2, r * 2, g.RGBA, g.UNSIGNED_BYTE, a); for (let i = 0; i < a.length; i += 4) { m.add((a[i] >> 3) * 1024 + (a[i + 1] >> 3) * 32 + (a[i + 2] >> 3)); for (let k = 0; k < 3; k++) sum[k] += a[i + k]; } return [m.size, sum.map(v => Math.round(v / (a.length / 4)))]; };
  window.stand = (e, yaw, pitch = 0) => { const s = t.s; s.p.e = e; s.p.yaw = yaw; s.p.pitch = pitch; s.p.v = [0, 0, 0]; s.p.tilt = [0, 0, 0, 1]; s.p.flip = null; }; window.run = n => { for (let i = 0; i < n; i++) t.tick(1 / 60); };
  window.put = (w, c, n) => { const u = [0, 1, 0]; t.s.portals[w] = { c, n, u, r: S.cross(u, n), t: 0 }; };
});
const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
// the goat's picture on the far wall of room 1 hangs at [-2.95, 2, -11] and is 0.86 m wide. A door next to it covers its right half, so its left half would stick out.
// (The camera stands where the outline of the next door doesn't cross any of the spots we look at)
const r = await p.evaluate(() => { const look = () => stand([-2.88, 1.7, -8.2], 0, .02), bit = [-3.24, 2.33, -11], wall = [-3.75, 2.33, -11]; look(); const out = { wall: spot(wall, 12), bare: spot([-3.24, 3.1, -11], 12), before: spot(bit, 5) }; put(0, [-2.25, 1, -11], [0, 0, 1]); run(40); look(); out.during = spot(bit, 5); out.door = spot([-2.5, 1.6, -11], 5); __roomTest.s.portals[0] = null; run(40); look(); out.after = spot(bit, 5); return out; });
ok('the wallpaper has a pattern', r.wall[0] > 11 && r.bare[0] > 11, `${r.wall[0]} and ${r.bare[0]} colors`); ok('a picture hangs there', far(r.before[1], r.wall[1]) > 25, `${r.before[1]} next to ${r.wall[1]}`); ok('it makes room for a door', far(r.during[1], r.wall[1]) < 22 && far(r.during[1], r.before[1]) > 25, `${r.during[1]} next to ${r.wall[1]}`); ok('the door is yellow and shut', r.door[1][0] > 150 && r.door[1][2] < 150, String(r.door[1])); ok('and it comes back when the door is gone', far(r.after[1], r.before[1]) < 4, `${r.after[1]}, it was ${r.before[1]}`);
// the board along the floor would run right across an open door
const q = await p.evaluate(() => { const look = () => stand([-1.6, 1.2, 2.2], Math.PI / 2, -.4), low = [-3.98, .09, 2.2], side = [-3.98, .09, 1.28]; look(); const board = spot(low, 4), next = spot(side, 4); put(0, [-4, 1, 2.2], [1, 0, 0]); put(1, [4, 1, 2.2], [-1, 0, 0]); run(60); look(); return { board, next, through: spot(low, 4), side: spot(side, 4) }; });
ok('the board along the floor stops at a door', far(q.board[1], q.through[1]) > 25, `${q.board[1]} before, ${q.through[1]} through the door`); ok('and goes on next to it', far(q.side[1], q.next[1]) < 8, `${q.next[1]} before, ${q.side[1]} now`);
ok('no errors', !errs.length, errs.slice(0, 3).join(' | ')); console.log(bad ? bad + ' failed' : 'all good'); await b.close(); done();
