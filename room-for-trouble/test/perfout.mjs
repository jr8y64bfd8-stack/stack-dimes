// where does a frame's script time go outside? (GPU not included)
import { open, done } from './shots.mjs';
const { b, p, errs } = await open(393, 760);
for (const [n, at, a, c] of [['start', [0, 1.6, 32, 0]], ['plaza, two portals', [0, 1.6, 24, 0], [-2, 0, 14], [15, 38, -23]], ['goats', [27, 1.6, 10, -.6], [24, 0, 4], [12, 3, -21]], ['room 9', 8], ['room 15', 14]]) console.log(n.padEnd(20), await p.evaluate(async ({ at, a, c }) => { const t = __roomTest; if (typeof at === 'number') { t.load(at); at = null; } else if (!t.s.out) t.load('out'); t.go(); const S = t.S, s = t.s; if (at) { s.p.e = at.slice(0, 3); s.p.yaw = at[3]; s.p.pitch = -.1; } for (let i = 0; i < 40; i++) t.tick(1 / 60);
  if (a) { S.shoot(s, 0, s.p.e, S.norm(S.sub(a, s.p.e))); S.shoot(s, 1, s.p.e, S.norm(S.sub(c, s.p.e))); } else if (!at) for (const k of [0, 1]) for (const d of [[0, -.15, -1], [.9, -.1, -1], [-.9, -.1, -1], [0, -1, -.4]]) if (!s.portals[k]) S.shoot(s, k, s.p.e, S.norm(d)); for (let i = 0; i < 20; i++) t.tick(1 / 60);
  let ti = 0, dr = 0, w = 0; const N = 60; for (let i = 0; i < N; i++) { const a = performance.now(); t.tick(1 / 60); const c = performance.now(); ti += c - a; t.draw(); const d = performance.now() - c; dr += d; w = Math.max(w, d); t.time.value += 1 / 60; if (i % 10 == 9) await new Promise(r => requestAnimationFrame(r)); }
  return `physics+hud ${(ti / N).toFixed(2)} ms  draw script ${(dr / N).toFixed(2)} ms, worst ${w.toFixed(1)}  ` + JSON.stringify(t.info()); }, { at, a, c }));
console.log(errs.slice(0, 4)); await b.close(); done();
