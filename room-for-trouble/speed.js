// Room for Trouble: the speed test. Tap the fps counter. Outside it plays the same few seconds of free roam over and over, every time with something
// else switched off, so a phone that's slow can say what makes it slow. At a stop it looks around in all five stops of that line instead.
// Only for testing: it goes when the counter goes.
//
// load: how long it took to build the stop.
// gap: how long most pictures stayed on the screen. own: what our own code needed. graphics: how long the graphics chip was busy with a picture,
// measured from the last stroke to the moment it says it's done.
export const STEPS = [
  { name: 'Nothing at all', rules: false, draw: false }, // as fast as the phone lets any page go right now
  { name: 'Rules, no picture', draw: false },
  { name: 'Everything, sharp', sharp: true },
  { name: 'Sharp, no lens or shade', sharp: true, off: G => { const was = G.film.rich; G.film.rich = 0; return () => { G.film.rich = was; }; } },
  { name: 'Sharp, no lit air', sharp: true, off: G => { G.air.uAirOn.value = 0; return () => { G.air.uAirOn.value = 1; }; } },
  { name: 'Everything, 1x' }, // (from here on at 1x)
  { name: 'No goofs', off: G => { const l = G.s.bodies.filter(b => b.it?.who && !b.off); for (const b of l) b.off = true; return () => { for (const b of l) b.off = false; }; } },
  { name: 'No shadows', still: true },
  { name: 'No buttons', off: G => { G.hud.style.display = 'none'; return () => { G.hud.style.display = ''; }; } },
  { name: 'No glow or glass', off: G => hide(G.scene, o => o.material?.transparent) },
  { name: 'Only the sky', off: G => hide({ traverse: f => G.scene.children.forEach(o => { if (o !== G.sky && !o.isLight && !o.isCamera) f(o); }) }, () => true) },
  { name: 'Nothing at all, again', rules: false, draw: false } // slower than the first time? Then the phone got warm
];
// the five stops of a line, with nothing before and after them: is the phone warmer at the end?
export const tour = (levels, n) => { const a = Math.floor(n / 5) * 5; return [STEPS[0], ...levels.slice(a, a + 5).map((l, i) => ({ name: `${a + i + 1} ${l.name}`, stop: a + i, sharp: true })), ...STEPS.filter(q => q.sharp && q.off).map(q => ({ ...q, here: true })), STEPS.at(-1)]; };
function hide(from, which) { const l = []; from.traverse(o => { if (o.visible && which(o)) l.push(o); }); for (const o of l) o.visible = false; return () => { for (const o of l) o.visible = true; }; }
const mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), mid = l => [...l].sort((a, b) => a - b)[l.length >> 1];

// G: what the test may touch (game.js hands it over). done gets the rows. Call step(now) once for every picture
export function speedTest(G, { steps = STEPS, secs = 2.5, settle = .6, tell, done }) {
  let i = -1, t0 = 0, last = 0, built = 0, undo = null, rec = null, job = null; const rows = [], line = new MessageChannel(), gl = G.gl;
  // the chip only says "done" between two tasks, so keep asking, one task at a time
  line.port1.onmessage = () => { if (!job) return; const t = performance.now() - job.t, r = gl.clientWaitSync(job.f, 0, 0); if (r === gl.TIMEOUT_EXPIRED && t < 200) return line.port2.postMessage(0); if (r !== gl.WAIT_FAILED) job.to.push(t); gl.deleteSync(job.f); job = null; };
  const ask = to => { if (job) return; job = { f: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t: performance.now(), to }; gl.flush(); line.port2.postMessage(0); };
  const close = () => { undo?.(); undo = null; if (rec?.gaps.length) rows.push({ name: rec.name, fps: 1000 / mean(rec.gaps), gap: mid(rec.gaps), worst: Math.max(...rec.gaps), own: mean(rec.own), most: Math.max(...rec.own), chip: rec.chip.length ? mid(rec.chip) : null, n: rec.gaps.length, load: rec.load }); rec = null; };
  return {
    get still() { return !!steps[i]?.still; },
    stop() { undo?.(); undo = rec = null; i = steps.length; line.port1.close(); done(null); },
    step(now) {
      if (i >= steps.length) return; if (i < 0 || now - t0 - built > (secs + settle) * 1000) { close(); if (++i >= steps.length) { line.port1.close(); return done(rows); } const q = steps[i], a = performance.now(); G.sharp(!!q.sharp); if (q.stop !== undefined) G.load(q.stop); built = q.stop === undefined ? 0 : performance.now() - a; undo = q.off?.(G) || null; rec = { name: q.name, gaps: [], own: [], chip: [], load: built || null }; t0 = last = now; tell(i, steps.length); if (built) return; }
      const q = steps[i], gap = now - last, t = (now - t0 - built) / 1000 - settle, a = performance.now(), p = G.s.p, at = q.stop === undefined && !q.here ? [0, 1.66, 32, 0] : [G.start[0], G.start[1] + 1.6, G.start[2], G.start[3]]; last = now;
      if (q.rules !== false) G.tick(1 / 60); p.e = at.slice(0, 3); p.v = [0, 0, 0]; p.yaw = at[3] + .9 * Math.sin(Math.max(0, t) / secs * 6.2832); p.pitch = -.04; G.time.value += 1 / 60; if (q.draw !== false) G.draw(); // (the same look around, every time)
      const own = performance.now() - a; if (t <= 0 || !gap) return; rec.gaps.push(gap); rec.own.push(own); if (q.draw !== false && rec.gaps.length % 6 === 3) ask(rec.chip);
    }
  };
}
// what goes on the screen. One screenshot has to be enough
export const table = rows => { const built = rows.some(r => r.load); return [['', 'fps', 'gap', 'worst', 'own', 'graphics', ...(built ? ['load'] : [])], ...rows.map(r => [r.name, r.fps.toFixed(0), r.gap.toFixed(0), r.worst.toFixed(0), `${r.own.toFixed(1)} (${r.most.toFixed(0)})`, r.chip === null ? '' : r.chip.toFixed(0), ...(built ? [r.load ? r.load.toFixed(0) : ''] : [])])]; };
