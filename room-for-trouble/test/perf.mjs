// where does a frame's script time go, room by room? (GPU not included)
import { open, done } from './shots.mjs';
const { b, p } = await open(393, 760);
for (const n of (process.argv[2] || '0,3,5,7,8,9').split(',').map(Number)) console.log(n + 1, await p.evaluate(async n => { const t = __roomTest; t.load(n); t.go(); const S = t.S, s = t.s, e = s.p.e; for (let i = 0; i < 40; i++) t.tick(1 / 60);
  const dirs = [[0, -.15, -1], [.9, -.1, -1], [-.9, -.1, -1], [0, -1, -.4], [1, -.2, 0], [0, 1, -.3]]; for (const k of [0, 1]) for (const d of dirs) if (!s.portals[k]) S.shoot(s, k, s.p.e, S.norm(d)); for (let i = 0; i < 10; i++) t.tick(1 / 60);
  let ti = 0, dr = 0; const N = 60; for (let i = 0; i < N; i++) { let a = performance.now(); t.tick(1 / 60); let c = performance.now(); ti += c - a; t.draw(); dr += performance.now() - c; if (i % 10 == 9) await new Promise(r => requestAnimationFrame(r)); }
  return `physics+hud ${(ti / N).toFixed(2)} ms  draw script ${(dr / N).toFixed(2)} ms  ` + JSON.stringify(t.info()); }, n));
await b.close(); done();
