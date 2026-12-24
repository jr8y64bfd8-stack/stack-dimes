// The picture one hair before going through must match the picture one hair after.
import { open, done } from './shots.mjs';
const { b, p, errs } = await open(390, 760);
const r = await p.evaluate(() => {
  const t = __roomTest, S = t.S; t.go(); const c = document.getElementById('game'), g = c.getContext('webgl2'); const out = [];
  const grab = () => { t.draw(); const w = c.width, h = c.height, a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); return a; };
  const pairs = [['wall-wall', [1,0,.1], [-1,0,.2]], ['floor-wall', [.05,-1,0], [-1,0,.2]], ['wall-floor', [1,0,.1], [.05,-1,-.05]], ['ceiling-floor', [0,1,.1], [.2,-1,-.05]], ['floor-floor', [.05,-1,.2], [.3,-1,-.6]], ['ceiling-wall',[.1,1,0],[-1,0,.3]]];
  for (const [n, a, d] of pairs) {
    const s = t.s; s.portals = [null, null]; if (!S.shoot(s, 0, [0, 1.6, 1], S.norm(a)) || !S.shoot(s, 1, [0, 1.6, 1], S.norm(d))) { out.push(n + ' could not place'); continue; }
    s.portals.forEach(q => { q.t = 9; }); s.events.length = 0; const [A, B] = s.portals;
    // look a little off straight-in
    const f = S.norm(S.add(S.mul(A.n, -1), S.add(S.mul(A.r, .15), S.mul(A.u, .1)))); s.p.tilt = [0,0,0,1]; s.p.pitch = Math.asin(f[1]); s.p.yaw = Math.atan2(-f[0], -f[2]); s.p.v = [0,0,0]; s.p.h = 1.6;
    if (Math.abs(A.n[1]) > .5) { s.p.pitch *= .97; }
    s.p.e = S.add(A.c, S.add(S.mul(A.n, .0006), S.mul(A.u, .3))); const before = grab();
    const q = S.eyeQuat(s); s.p.e = S.mapPoint(A, B, S.add(A.c, S.add(S.mul(A.n, -.0006), S.mul(A.u, .3)))); s.p.yaw = 0; s.p.pitch = 0; s.p.tilt = S.qMul(S.mapQuat(A, B), q); const after = grab();
    let bad = 0; for (let i = 0; i < before.length; i += 4) if (Math.abs(before[i] - after[i]) + Math.abs(before[i+1] - after[i+1]) + Math.abs(before[i+2] - after[i+2]) > 36) bad++;
    out.push(n + ': ' + (bad / (before.length / 4) * 100).toFixed(2) + '% of pixels differ');
  }
  return out;
});
const off = r.filter(l => !(parseFloat(l.split(': ')[1]) < 5)); console.log(r.join('\n')); console.log(off.length ? 'FAIL ' + off.length + ' over 5%' : 'ok   all under 5%'); console.log('errors', errs); if (off.length || errs.length) process.exitCode = 1; await b.close(); done();
