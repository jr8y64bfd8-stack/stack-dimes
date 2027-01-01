// Takes the App Store pictures from the real game, at the size of a 6.9-inch iPhone held sideways (956 x 440 points, 3 pixels each).
// Then run captions.py. ONLY=2 does just the second one. SMALL=1 takes quick small ones.
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { mkdirSync } from 'node:fs';
const here = dirname(fileURLToPath(import.meta.url)), raw = join(here, 'raw'); mkdirSync(raw, { recursive: true }); process.env.WAIT ||= '600000';
const { open, done } = await import('../../room-for-trouble/test/shots.mjs'), { b, p, errs } = await open(956, 440, { dpr: process.env.SMALL ? 1 : 3, seed: 7 });
const want = process.env.ONLY && process.env.ONLY.split(',').map(Number), take = async (n, name, f, arg) => { if (want && !want.includes(n)) return; await p.evaluate(f, arg); await p.evaluate(() => { const t = __roomTest; t.draw(); t.draw(); }); await p.screenshot({ path: join(raw, `${n}-${name}.png`) }); console.log('took', n, name); };
await p.evaluate(async () => {
  for (const [k, v] of Object.entries({ '--sl': '59px', '--sr': '59px', '--sb': '21px' })) document.documentElement.style.setProperty(k, v);
  const c = document.createElement('style'); c.textContent = '#fps,#title,#hint,#pa,#toast,#coach,#aim,#finger,#way,#stub,#talk{display:none!important}'; document.head.append(c); dispatchEvent(new Event('resize'));
  window.CR = await import('./crossings.js'); window.run = (k, f) => { const t = __roomTest; for (let i = 0; i < k; i++) { f?.(i); t.tick(1 / 60); t.time.value += 1 / 60; t.moveBits(1 / 60); } };
  window.stop = n => { __roomTest.load(n); __roomTest.go(); run(200); };
  window.door = (i, from, to) => { const { s, S } = __roomTest, d = S.norm(S.sub(to, from)); S.shoot(s, i, from, d); if (s.portals[i]) s.portals[i].t = 1; };
  window.stand = (x, y, z, look, flat = 0) => { const { s } = __roomTest, p = s.p; p.e = [x, y, z]; p.v = [0, 0, 0]; const d = [look[0] - x, look[1] - y, look[2] - z], l = Math.hypot(...d); p.yaw = Math.atan2(-d[0], -d[2]); p.pitch = flat || Math.asin(d[1] / l); };
});
const OUTSIDE = async () => { if (await p.evaluate(() => !!__roomTest.s.out)) return; await p.evaluate(() => { __roomTest.load('out'); __roomTest.go(); run(300); }); };
// two doors on the walls around you, five meters or so away, looking in between them
await take(1, 'doors', () => {
  stop(17); const { s, S } = __roomTest, p = s.p; let best = null;
  for (let a = 0; a < 24; a++) {
    const y = a / 24 * 6.283, d = q => S.norm([-Math.sin(y + q), 0, -Math.cos(y + q)]), L = S.look(s, p.e, d(.42), 40), R = S.look(s, p.e, d(-.42), 40); if (!L || !R) continue;
    const m = Math.abs(L.dist - 5) + Math.abs(R.dist - 5); s.portals[0] = s.portals[1] = null; S.shoot(s, 0, p.e, d(.42)); S.shoot(s, 1, p.e, d(-.42));
    if (s.portals[0] && s.portals[1] && Math.abs(s.portals[0].n[1]) < .5 && Math.abs(s.portals[1].n[1]) < .5 && (!best || m < best.m)) best = { m, y, P: [...s.portals] };
  }
  [s.portals[0], s.portals[1]] = best.P; for (const k of s.portals) k.t = 1; run(50); p.yaw = best.y; p.pitch = -.04;
});
// somebody from a stop, close up: on his left at eye height
const near = (n, kind, r, turn, up) => ({ n, kind, r, turn, up }), meet = o => {
  stop(o.n); const { s, S } = __roomTest, a = s.actors.find(a => a.kind === o.kind), c = a.b ? a.b.c : a.at; let e = null;
  for (let q = 0; q < 24 && !e; q++) { const w = q * .262 + (o.from || 0), g = [c[0] + Math.sin(w) * o.r, c[1] + 1, c[2] + Math.cos(w) * o.r], f = S.castWalls(g, [0, -1, 0], 4); if (f && !S.inSolid(g) && !S.look(s, g, S.norm(S.sub([c[0], c[1] + .8, c[2]], g)), o.r - .7)) e = [g[0], g[1] - f.t + 1.62, g[2]]; }
  if (e) s.p.e = e; s.p.v = [0, 0, 0]; const d = [c[0] - s.p.e[0], c[1] + o.up - s.p.e[1], c[2] - s.p.e[2]]; s.p.yaw = Math.atan2(-d[0], -d[2]) + o.turn; s.p.pitch = Math.asin(d[1] / Math.hypot(...d)); run(o.still ? 1 : 6);
};
await take(2, 'flop', meet, near(7, 'flop', 3.6, -.18, 1.1));
await take(3, 'goat', meet, { ...near(5, 'goat', 3.3, -.16, .35), still: true });
if (!want || want.some(n => n > 3)) await OUTSIDE();
await take(4, 'outside', () => { const { s } = __roomTest; s.p.e = [-6, 1.6, 9]; s.p.v = [0, 0, 0]; run(330); s.p.yaw = -.25; s.p.pitch = .2; });
if (!want || want.includes(5)) {
  await p.evaluate(() => { const { s } = __roomTest, d = CR.docks[6]; s.crossing = null; s.out.ridingUntil = 0; Object.assign(s.p, { e: [d.a[0] - d.dx * 2, d.a[1] + 1.62, d.a[2] - d.dz * 2], v: [0, 0, 0], ground: true, h: 1.6, yaw: Math.atan2(-d.dx, -d.dz) }); run(3); });
  await p.keyboard.down('w'); await p.evaluate(() => run(75)); await p.keyboard.up('w');
  await take(5, 'catapult', () => { const { s } = __roomTest, d = CR.docks[6]; s.p.yaw = Math.atan2(-d.dx, -d.dz) + .12; s.p.pitch = -.16; });
}
if (!want || want.includes(6)) {
  await p.tap('#menuBtn'); await p.tap('#gearBtn'); await p.waitForTimeout(600); await p.tap('#tabYou'); await p.waitForTimeout(600); await p.evaluate(() => document.querySelectorAll('#styles button')[6]?.click());
  for (let i = 0; i < 14; i++) await p.evaluate(() => { const l = __roomTest.locker(), g = document.getElementById('gearBar').getBoundingClientRect(); for (let k = 0; k < 6; k++) l.tick(.05); __roomTest.faces?.(); l.draw(innerWidth, innerHeight, { right: g.width, bottom: 0 }); });
  await p.evaluate(() => { document.getElementById('gearTip').style.display = 'none'; }); await p.screenshot({ path: join(raw, '6-gear.png') }); console.log('took 6 gear');
}
console.log(errs.slice(0, 3)); await b.close(); done();
