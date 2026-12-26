// Room for Trouble: the speed test. Tap the fps counter. It plays the same few seconds of free roam over and over, every time with something else
// switched off, so a phone that's slow can say what makes it slow. Only for testing: it goes when the counter goes.
//
// gap: how long most pictures stayed on the screen. own: what our own code needed. graphics: how long the graphics chip was busy with a picture,
// measured from the last stroke to the moment it says it's done.
export const STEPS = [
  { name: 'Nothing at all', rules: false, draw: false }, // as fast as the phone lets any page go right now
  { name: 'Rules, no picture', draw: false },
  { name: 'Everything, sharp', sharp: true },
  { name: 'Everything, 1x' }, // (from here on at 1x)
  { name: 'No goofs', off: G => { const l = G.s.bodies.filter(b => b.it?.who && !b.off); for (const b of l) b.off = true; return () => { for (const b of l) b.off = false; }; } },
  { name: 'No shadows', still: true },
  { name: 'No buttons', off: G => { G.hud.style.display = 'none'; return () => { G.hud.style.display = ''; }; } },
  { name: 'No sound', off: G => { G.snd.rest(true); return () => G.snd.rest(false); } },
  { name: 'No glow or glass', off: G => hide(G.scene, o => o.material?.transparent) },
  { name: 'Only the sky', off: G => hide({ traverse: f => G.scene.children.forEach(o => { if (o !== G.sky && !o.isLight && !o.isCamera) f(o); }) }, () => true) },
  { name: 'Nothing at all, again', rules: false, draw: false } // slower than the first time? Then the phone got warm
];
function hide(from, which) { const l = []; from.traverse(o => { if (o.visible && which(o)) l.push(o); }); for (const o of l) o.visible = false; return () => { for (const o of l) o.visible = true; }; }
const mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), mid = l => [...l].sort((a, b) => a - b)[l.length >> 1];

// G: what the test may touch (game.js hands it over). done gets the rows. Call step(now) once for every picture
export function speedTest(G, { secs = 2.5, settle = .6, tell, done }) {
  let i = -1, t0 = 0, last = 0, undo = null, rec = null, job = null; const rows = [], line = new MessageChannel(), gl = G.gl;
  // the chip only says "done" between two tasks, so keep asking, one task at a time
  line.port1.onmessage = () => { if (!job) return; const t = performance.now() - job.t, r = gl.clientWaitSync(job.f, 0, 0); if (r === gl.TIMEOUT_EXPIRED && t < 200) return line.port2.postMessage(0); if (r !== gl.WAIT_FAILED) job.to.push(t); gl.deleteSync(job.f); job = null; };
  const ask = to => { if (job) return; job = { f: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t: performance.now(), to }; gl.flush(); line.port2.postMessage(0); };
  const close = () => { undo?.(); undo = null; if (rec?.gaps.length) rows.push({ name: rec.name, fps: 1000 / mean(rec.gaps), gap: mid(rec.gaps), worst: Math.max(...rec.gaps), own: mean(rec.own), most: Math.max(...rec.own), chip: rec.chip.length ? mid(rec.chip) : null, n: rec.gaps.length }); rec = null; };
  return {
    get still() { return !!STEPS[i]?.still; },
    stop() { undo?.(); undo = rec = null; i = STEPS.length; line.port1.close(); done(null); },
    step(now) {
      if (i >= STEPS.length) return; if (i < 0 || now - t0 > (secs + settle) * 1000) { close(); if (++i >= STEPS.length) { line.port1.close(); return done(rows); } const q = STEPS[i]; G.sharp(!!q.sharp); undo = q.off?.(G) || null; rec = { name: q.name, gaps: [], own: [], chip: [] }; t0 = last = now; tell(i, STEPS.length); }
      const q = STEPS[i], gap = now - last, t = (now - t0) / 1000 - settle, a = performance.now(), p = G.s.p; last = now;
      if (q.rules !== false) G.tick(1 / 60); p.e = [0, 1.66, 32]; p.v = [0, 0, 0]; p.yaw = .9 * Math.sin(Math.max(0, t) / secs * 6.2832); p.pitch = -.04; G.time.value += 1 / 60; if (q.draw !== false) G.draw(); // (the same look around, every time)
      const own = performance.now() - a; if (t <= 0 || !gap) return; rec.gaps.push(gap); rec.own.push(own); if (q.draw !== false && rec.gaps.length % 6 === 3) ask(rec.chip);
    }
  };
}
// what goes on the screen. One screenshot has to be enough
export const table = rows => [['', 'fps', 'gap', 'worst', 'own', 'graphics'], ...rows.map(r => [r.name, r.fps.toFixed(0), r.gap.toFixed(0), r.worst.toFixed(0), `${r.own.toFixed(1)} (${r.most.toFixed(0)})`, r.chip === null ? '' : r.chip.toFixed(0)])];
