// The picture one hair before going through must match the picture one hair after. And on the way in and out, the picture may never jump from one hair to the next.
import { open, done } from './shots.mjs';
const { b, p, errs } = await open(390, 760);
const r = await p.evaluate(() => {
  const t = __roomTest, S = t.S; t.set.gear = { ...t.set.gear, look: 'writer' }; t.wear(); t.go(); /* in the hoodie. You see yourself through the other door, and this test turns your head without your body */ const c = document.getElementById('game'), g = c.getContext('webgl2'); const out = [];
  const grab = () => { t.draw(); const w = c.width, h = c.height, a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); return a; };
  // from: where to shoot from. stand: where to wait for the doors to open. The camera outside can't see as close up as the one in a room, so there it gets its own check
  const near = [.0006, .005, .011, .014, .02, .024, .036, .1, .298], pairs = [['wall-wall', [1,0,.1], [-1,0,.2]], ['floor-wall', [.05,-1,0], [-1,0,.2]], ['wall-floor', [1,0,.1], [.05,-1,-.05]], ['ceiling-floor', [0,1,.1], [.2,-1,-.05]], ['floor-floor', [.05,-1,.2], [.3,-1,-.6]], ['ceiling-wall',[.1,1,0],[-1,0,.3]], ['outside, ground-ground', [-.35, -.6, -1], [.35, -.6, -1], [.01, .03, .06, .1]]];
  for (const [n, a, d, dist = near] of pairs) {
    const wide = n.startsWith('out'), from = wide ? [0, 1.6, 24] : [0, 1.6, 1]; if (wide) { t.load('out'); t.go(); } const s = t.s; s.portals = [null, null]; if (!S.shoot(s, 0, from, S.norm(a)) || !S.shoot(s, 1, from, S.norm(d))) { out.push(n + ' could not place'); continue; }
    s.events.length = 0; s.p.e = wide ? [0, 1.6, 27] : [0, 1.6, 3]; for (let i = 0; i < 75; i++) t.tick(1 / 60); const [A, B] = s.portals; // both doors swing all the way open first
    // look a little off straight-in
    const f = S.norm(S.add(S.mul(A.n, -1), S.add(S.mul(A.r, .15), S.mul(A.u, .1)))); s.p.tilt = [0,0,0,1]; s.p.pitch = Math.asin(f[1]); s.p.yaw = Math.atan2(-f[0], -f[2]); s.p.v = [0,0,0]; s.p.h = 1.6;
    if (Math.abs(A.n[1]) > .5) { s.p.pitch *= .97; }
    s.p.e = S.add(A.c, S.add(S.mul(A.n, .0006), S.mul(A.u, .3))); const before = grab();
    const q = S.eyeQuat(s); s.p.e = S.mapPoint(A, B, S.add(A.c, S.add(S.mul(A.n, -.0006), S.mul(A.u, .3)))); s.p.yaw = 0; s.p.pitch = 0; s.p.tilt = S.qMul(S.mapQuat(A, B), q); const after = grab();
    const off = (x, y) => { let bad = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i+1] - y[i+1]) + Math.abs(x[i+2] - y[i+2]) > 36) bad++; return bad / (x.length / 4) * 100; };
    out.push(n + ': ' + off(before, after).toFixed(2) + '% of pixels differ'); let most = 0, at = 0;
    for (const [way, k, look] of [['in', A, q], ['out', B, S.qMul(S.mapQuat(A, B), q)]]) for (const d of dist) { s.p.tilt = look; const two = [d, d + .003].map(d => { s.p.e = S.add(k.c, S.add(S.mul(k.n, d), S.mul(k.u, .3))); return grab(); }), v = off(...two); if (v > most) { most = v; at = way + ' at ' + d * 1000 + ' mm'; } }
    out.push(n + ' on the way: ' + most.toFixed(2) + '% at most, ' + at);
  }
  return out;
});
const off = r.filter(l => !(parseFloat(l.split(': ')[1]) < 5)); console.log(r.join('\n')); console.log(off.length ? 'FAIL ' + off.length + ' over 5%' : 'ok   all under 5%'); console.log('errors', errs); if (off.length || errs.length) process.exitCode = 1; await b.close(); done();
