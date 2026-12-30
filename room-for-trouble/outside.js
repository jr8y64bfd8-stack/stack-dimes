// Room for Trouble: everything outside that moves or glows. Balloons, hoops, the lights over lost blocks, the Big Block's face, and a whale.
import * as THREE from 'three';
import * as S from './sim.js';
import { part, grp, bit, mir, dye, Pool } from './parts.js';
import { RING, BIG, BELL, lostOnes, homeCount } from './world.js';
import { rider } from './crossingArt.js';
import { makeJudges, makeBoards } from './folk.js';

const PARTY = [0xff6f61, 0xffd23f, 0xff7fb1, 0x55d6c2, 0xa98bff, 0xffa04d, 0x7fc8ff];
export function makeOutside(W, st, talk = () => 0) {
  const g = new THREE.Group(), glow = new Pool(st(new THREE.MeshBasicMaterial()), 420), lights = new THREE.Group(); glow.mesh.castShadow = glow.mesh.receiveShadow = false; glow.mesh.frustumCulled = false;

  const grip = rider(g);
  const air = W.balloons.map((c, i) => { const k = PARTY[i % PARTY.length], m = bit(g, [[0, 0, 0, 1.02, .84, 1.02, k], [0, 0, 0, .8, 1.16, .8, k], [0, .02, 0, .84, .84, .84, k], [-.3, .28, .3, .2, .24, .2, 0xffffff], [0, -.66, 0, .18, .16, .18, k], [0, -1.35, 0, .035, 1.3, .035, 0xfff3dc]], ...c); m.at = c; return m; });

  // hoops: four bars each. The next one to fly through is gold
  const rings = W.hoops.flatMap(h => h.rings.map((r, i) => { const w = RING * 2 + .6, m = part([[0, RING + .15, 0, w, .3, .3, 0xffffff], [0, -RING - .15, 0, w, .3, .3, 0xffffff], [RING + .15, 0, 0, .3, w, .3, 0xffffff], [-RING - .15, 0, 0, .3, w, .3, 0xffffff]]); m.position.set(...r.c); if (r.n[0]) m.rotation.y = Math.PI / 2; m.h = h; m.i = i; lights.add(m); return m; }));

  // his eyes are bigger than your house, and they are on you
  const face = grp(g, ...BIG.c), Z = BIG.S, eyes = [-1, 1].map(k => bit(face, [[0, 0, 0, .07 * Z, .11 * Z, .02 * Z, 0x2b2320], [-.014 * Z, .028 * Z, .011 * Z, .02 * Z, .022 * Z, .004 * Z, 0xfffaf0]], k * .1 * Z, .05 * Z, .29 * Z)), lids = [-1, 1].map(k => bit(face, [[0, 0, 0, .15 * Z, .06 * Z, .03 * Z, 0xe07a26]], k * .1 * Z, .12 * Z, .288 * Z));

  // a mirror ball for a party nobody else was invited to
  const ball = grp(lights, 65, 17.6, -88); { const k = [0xffffff, 0xff9fd0, 0x9fe8ff, 0xffe39a, 0xc9b0ff]; let i = 0; for (let y = -2; y <= 2; y++) { const r = Math.sqrt(1 - (y / 2.7) ** 2) * .5, n = Math.max(5, Math.round(r * 20)); for (let a = 0; a < n; a++) { const m = part([[0, 0, r, .15, .16, .04, k[i++ % 5]]]); m.position.y = y * .19; m.rotation.y = a / n * 6.2832; ball.add(m); } } }

  // the whale. Nobody knows how old
  const whale = new THREE.Group(), BL = 0x35508f, BD = 0x2a3f75, BE = 0xb9cdf5, spine = [], spots = []; g.add(whale); {
    let at = grp(whale); const size = [[11, 9.4, 8.5], [13, 11, 9], [12.4, 10.4, 8.5], [10, 8.4, 8], [7, 5.8, 7.5], [4.2, 3.4, 7], [2.6, 2, 5]]; size.forEach(([w, h, d], i) => { spine.push(at); bit(at, [[0, 0, -d / 2, w, h, d, i % 2 ? BD : BL], [0, -h * .3, -d / 2, w * 1.02, h * .42, d * .98, BE], [0, h * .5, -d / 2, w * .5, h * .06, d, BD], ...(i < 4 ? [-.32, -.1, .12, .34].map(x => [x * w, -h * .515, -d / 2, w * .06, .3, d * .97, 0x8ea6d8]) : [])]); for (let q = 0; q < 5 - i * .5; q++) { const s = (q % 2 ? 1 : -1), a = [s * (w / 2 + .05), h * (.05 + (q * .37 + i * .21) % .38), -d * ((q * .29 + i * .17) % .85 + .08)]; const m = part([[0, 0, 0, .25, .55, .55, 0x9ff3ff]], ...a); lights.add(m); spots.push({ m, on: at }); } if (i < size.length - 1) at = grp(at, 0, 0, -d * .94); });
    const h = spine[0]; bit(h, [[0, 1, 2.4, 9.4, 6.6, 5, BL], [0, -2.6, 2.6, 10, 3, 5.6, BE], [0, -1.05, 5, 9.6, .3, .7, 0x1b2a55], ...mir([[5, .9, .6, .5, 1.1, 1.3, 0x10182f], [5.15, 1.2, .9, .4, .4, .4, 0xffffff]])]); }
  const fins = [-1, 1].map(k => { const f = grp(spine[1], k * 6, -3, -3); bit(f, [[k * 3.6, 0, 0, 7.5, .9, 4.2, BD], [k * 8.4, 0, -1.4, 3.6, .7, 3, BL]]); return f; }), fluke = [-1, 1].map(k => { const f = grp(spine[6], 0, 0, -4.4); bit(f, [[k * 3, 0, -1, 6, .6, 3.6, BD], [k * 6.6, 0, -2.6, 2.6, .5, 2.8, BL]]); return f; });

  // a light in the sky over every block that's still lost, while they're calling back
  const beamMat = st(new THREE.MeshBasicMaterial({ color: 0xffb566, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), beams = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), beamMat, W.seats.length); beams.frustumCulled = false; beams.count = 0; beams.renderOrder = 6;
  // and one over the seats while you're carrying somebody, so you know which way home is
  const homeMat = st(new THREE.MeshBasicMaterial({ color: 0x7ff0d8, transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), home = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), homeMat); home.renderOrder = 6; home.frustumCulled = false; home.visible = false; let glowing = 0;
  // an empty seat has the outline of a block on it
  const E = .27, bars = []; for (const a of [-E, E]) for (const b of [-E, E]) bars.push([a, b, 0, .035, .035, E * 2 + .035, 0xfff3dc], [a, 0, b, .035, E * 2, .035, 0xfff3dc], [0, a, b, E * 2, .035, .035, 0xfff3dc]);
  const empty = W.seats.map(c => bit(g, bars, ...c));
  const seats = W.seats.map((c, i) => { const k = i & 1 ? 0xe0a52e : 0xd9722e; bit(g, [[0, -.07, -.4, .76, .52, .07, k], [0, -.29, 0, .5, .05, .5, 0x3a3e40]], ...c); return bit(g, [[0, -.262, 0, .78, .07, .78, k]], ...c); }), M = new THREE.Matrix4(), v = new THREE.Vector3(), V = new THREE.Vector3(), q = new THREE.Quaternion(), wave = part([[0, 0, 0, 1, .12, .12, 0xffe08a], [0, 0, 0, .12, .12, 1, 0xffe08a]]), rim = [0, 1, 2, 3].map(() => { const m = part([[0, 0, 0, 1, .14, .14, 0xffe08a]]); lights.add(m); return m; }); let ding = 9, blink = 3; const judges = makeJudges(g), boards = makeBoards(lights);
  return {
    g, lights, glow, beams, home, ring() { ding = 0; },
    live(dt, s, t) {
      grip(s);
      const o = s.out, e = s.p.e; ding += dt; blink -= dt; if (blink < 0) blink = 2.5 + Math.random() * 4;
      air.forEach((m, i) => { m.visible = !o.pops.has(i); if (m.visible) { m.position.set(m.at[0] + Math.sin(t * .5 + i * 1.7) * .18, m.at[1] + Math.sin(t * .9 + i * 2.3) * .22, m.at[2]); m.rotation.set(Math.sin(t * .7 + i) * .07, i, Math.sin(t * .8 + i * 3) * .07); } });
      for (const m of rings) { const run = o.run?.h === m.h ? o.run : null, next = run ? run.i === m.i : m.i === 0, done = run && m.i < run.i; dye(m, done ? 0x9be36a : next ? 0xffd23f : o.feats.has(m.h === W.hoops[0] ? 'jump' : 'well') ? 0x8fd8c4 : 0x9fb8ff); const k = 1 + (next ? Math.sin(t * 6) * .05 + .03 : 0); m.scale.set(k, k, next ? 1.5 : 1); }
      // Call is for the little blocks. It takes the big one a beat to check
      // whether you meant him. His other eye gets the message half a beat later.
      const d = S.norm(S.sub(e, BIG.c)), up = Math.max(-1, Math.min(1, d[1] * 1.6));
      const heard = 7.5 - o.call, listening = heard >= .43 && heard < 2.1;
      for (let i = 0; i < 2; i++) {
        const eye = eyes[i], brow = lids[i], side = i ? 1 : -1;
        const glance = listening && heard >= .43 + i * .36 && heard < 1.56;
        const shut = listening ? heard >= 1.56 && heard < 1.72 : blink < .16;
        const ease = Math.min(1, dt * (listening ? 16 : 4));
        const x = glance ? side * .043 : side * .1 + d[0] * .055;
        const y = glance ? .041 : .05 + up * .035;
        eye.position.x += (x * Z - eye.position.x) * ease;
        eye.position.y += (y * Z - eye.position.y) * ease;
        eye.scale.y = shut ? .12 : glance ? 1.28 : 1;
        brow.position.y = (glance ? .155 : .125 + up * .02) * Z;
        brow.rotation.z = side * (glance ? -.32 : up > .8 ? -.12 : .06);
      }
      const a = t * .021, R = 185, P = b => [Math.cos(b) * R + 10, 34 + Math.sin(b * 2.3) * 26, Math.sin(b) * R - 70], p0 = P(a), p1 = P(a + .02); whale.position.set(...p0); v.set(...p1); M.lookAt(v, whale.position, V.set(0, 1, 0)); whale.quaternion.setFromRotationMatrix(M); spine.forEach((n, i) => { if (i) { n.rotation.x = Math.sin(t * .85 - i * .55) * .035 * i; n.rotation.y = -.03; } }); fins.forEach((f, i) => { f.rotation.z = (i ? 1 : -1) * (Math.sin(t * .85 + .6) * .3 - .12); }); fluke.forEach(f => { f.rotation.x = Math.sin(t * .85 - 4.2) * .3; });
      whale.updateMatrixWorld(true); for (const k of spots) { k.w ??= k.m.position.clone(); k.m.position.copy(k.w).applyMatrix4(k.on.matrixWorld); k.on.getWorldQuaternion(k.m.quaternion); }
      const show = Math.min(1, o.call * 1.4, (7.5 - o.call) * 2.5); let n = 0; if (o.call > 0) for (const b of lostOnes(s)) if (!b.homed && !b.ride && !b.held) { const w = .9 + Math.sin(t * 5 + n) * .1, far = S.len(S.sub(b.c, e)); M.makeScale(w + far * .013, 170, w + far * .013).setPosition(b.c[0], b.c[1] + .4, b.c[2]); beams.setMatrixAt(n++, M); } beams.count = n; if (n) beams.instanceMatrix.needsUpdate = true; beamMat.opacity = .5 * show;
      ball.visible = Math.abs(e[0] - 65) + Math.abs(e[2] + 86) < 70; ball.rotation.y = t * .5; const on = ding < .9; rim.forEach((m, i) => { m.visible = on; if (!on) return; const k = 1 + ding * 9, x = (BELL.min[0] + BELL.max[0]) / 2, z = (BELL.min[2] + BELL.max[2]) / 2, side = i % 2 ? 1 : -1; m.position.set(x + (i < 2 ? 0 : side * k), 7.3, z + (i < 2 ? side * k : 0)); m.rotation.y = i < 2 ? 0 : Math.PI / 2; m.scale.set(k * 2, 1 - ding, 1 - ding); });
      const full = homeCount(s); empty.forEach((m, i) => { m.visible = i >= full && !s.bodies.some(b => b.ride?.n === i + 1); });
      glowing += ((s.held?.it?.lost ? 1 : 0) - glowing) * Math.min(1, dt * 5); home.visible = glowing > .02; if (home.visible) { const far = Math.hypot(e[0], e[2] + 5), w = 5 + far * .012 + Math.sin(t * 2.4) * .3; home.position.set(0, 1.5, -7); home.scale.set(w, 190, w); homeMat.opacity = .34 * glowing * Math.min(1, Math.max(.15, (far - 6) / 14)); }
      seats.forEach((m, i) => dye(m, o.call > 0 ? 0xffd23f : i & 1 ? 0xe0a52e : 0xd9722e));
      judges(dt, s, t, talk('duck')); boards(s); lights.updateMatrixWorld(true); glow.fill(lights);
    }
  };
}
