// Room for Trouble: how the locals look out there. What they do is in locals.js. Their bodies come from goofs.js, with fewer corners than the
// one you wear, and nobody gets built or moved before you're close enough to see him.
import * as THREE from 'three';
import { makeGoof, makeCoat } from './goofs.js';
import { GOOFS, tone } from './gear.js';
import { part } from './parts.js';

const FAR = 48, SOON = 70, SMOOTH = .3, CLOSE = 8, // meters: nobody is drawn beyond FAR, and past CLOSE it's the rough one
  clamp = (v, a, b) => v < a ? a : v > b ? b : v, N = 16;
export function makeCrowd(st, env, time) {
  const known = {}, g = new THREE.Group(), paper = Array.from({ length: N }, (_, i) => { const m = part([[0, 0, 0, 1, 1, 1, i & 1 ? 0xffffff : 0xeeeae0]]); m.visible = false; g.add(m); return m; }), A = new THREE.Vector3(), B = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1); let last = -1;
  // built once, then kept. one: only this many in one picture
  const build = who => { const sock = who === 'righty', o = GOOFS.find(o => o.id === (sock ? 'lefty' : who)), b = makeGoof(o.id, sock ? tone(o.own, 1.16) : o.own, { smooth: SMOOTH, far: true, coat: makeCoat(st, env), seed: 1 + Object.keys(known).length * 2.7 }); if (sock) b.g.scale.setScalar(.62); return known[who] = { b, walk: 0, t: 0, land: 0, look: [0, 0], fell: 0, fine: [...b.skin], plain: [...b.plain], at: null }; };
  const again = K => { const g = new THREE.Group(), all = new THREE.Group(); g.scale.copy(K.b.g.scale); all.scale.copy(K.b.g.children[0].scale); g.add(all); for (const [list, to] of [[K.b.skin, K.fine], [K.b.plain, K.plain]]) for (const m of list) { const n = new THREE.Mesh(m.geometry, m.material); to.push(n); n.castShadow = m.castShadow; n.receiveShadow = m.receiveShadow; n.customDepthMaterial = m.customDepthMaterial; n.renderOrder = m.renderOrder; all.add(n); } return g; }; // the same one again, for when he's half way through a door
  const model = twin => { const g = new THREE.Group(); let on = null; untie(); return { g, self(s, b) {
    const e = s.p.e, x = e[0] - b.c[0], y = e[1] - b.c[1], z = e[2] - b.c[2], d = Math.sqrt(x * x + y * y + z * z), who = b.it.who; let K = known[who]; if (!K) { if (d > SOON || last === time.value) return; last = time.value; K = build(who); }
    if (!on) { on = twin ? again(K) : K.b.g; on.position.y = -b.half[1]; g.add(on); } on.visible = d < FAR && !b.off; if (twin) return; K.at = on.visible ? b.c : null; if (!on.visible) { if (who === 'plunk') untie(); return; }
    // how he moves: what he's up to, how fast, and where he looks
    const q = s.out.crew[who], dt = clamp(time.value - K.t, 0, .1), v = Math.hypot(b.v[0], b.v[2]), loose = q.mode === 'held' || q.mode === 'air'; K.t = time.value; if (q.frozen) return; K.now = (K.now || 0) + dt; if (b.upright && b.touch) K.walk += v * dt;
    if (b.touch && K.fell > .18) K.land = Math.min(1, K.fell * 1.6); K.fell = b.touch || b.held ? 0 : K.fell + dt; K.land = Math.max(0, K.land - dt * 3.4);
    const c = Math.cos(b.face), n = Math.sin(b.face), side = Math.atan2(-(x * c - z * n), -(x * n + z * c)), near = d < 9 && Math.abs(side) < 1.5; K.look[0] = clamp(side, -.62, .62); K.look[1] = clamp(Math.atan2(y - .5, Math.hypot(x, z)), -.45, .5); const lean = who === 'floatie' && q.act === 1;
    K.b.live({ t: K.now, walk: K.walk, go: b.upright ? Math.min(1, v / 2.4) : 0, air: loose ? 1 : lean ? .16 : q.mode === 'down' ? 0 : Math.min(1, Math.max(0, q.air - .05) * 4), land: K.land, pitch: lean ? -.7 : 0, wave: q.wave > 0 ? Math.min(1, q.wave * 4, (1.7 - q.wave) * 6 + .1) : 0, look: near ? K.look : null, hug: who !== 'hugs' || loose || (!q.act && d > 8) ? undefined : q.act > 0 ? 1 : .8 });
    if (who === 'plunk') tie(s, q, b);
  } }; };
  // toilet paper, from his foot to yours. The farther you go, the straighter it gets
  function untie() { for (const m of paper) m.visible = false; }
  function tie(s, q, b) {
    if (!q.tied) return untie(); const p = s.p, dx = p.e[0] - b.c[0], dz = p.e[2] - b.c[2], l = Math.max(.01, Math.hypot(dx, dz)), X = dx / l, Z0 = dz / l, y0 = b.c[1] - b.half[1] + .03, y1 = p.e[1] - p.h + .03, slack = clamp(1 - l / 3.2, 0, 1), long = Math.max(.1, l - .24);
    const at = (u, o) => { const side = Math.sin(u * 10) * slack * .3 * Math.sin(u * Math.PI), along = .24 + long * u; o.set(b.c[0] + X * along - Z0 * side, y0 + (y1 - y0) * u + (.5 - .5 * Math.cos(u * 26)) * slack * .09 + Math.sin(u * Math.PI) * (1 - slack) * .16, b.c[2] + Z0 * along + X * side); };
    paper.forEach((m, i) => { m.visible = true; at(i / N, A); at((i + 1) / N, B); m.position.copy(A).add(B).multiplyScalar(.5); B.sub(A); const k = B.length(); m.quaternion.setFromUnitVectors(Z, B.multiplyScalar(1 / Math.max(k, 1e-4))); m.scale.set(.15 - .045 * Math.min(1, l / 4.5), .01, k * 1.04); });
  }
  // everybody has two shapes, and which one you see depends on where you look from. Through a door that's somewhere else. No eye: the rough one, that's good enough for a shadow
  const pick = e => { for (const who in known) { const K = known[who], c = K.at; if (!c) continue; const x = e ? e[0] - c[0] : 99, y = e ? e[1] - c[1] : 0, z = e ? e[2] - c[2] : 0, near = x * x + y * y + z * z < CLOSE * CLOSE; if (near === K.near) continue; K.near = near; for (const m of K.fine) m.visible = near; for (const m of K.plain) m.visible = !near; } };
  return { g, model: () => ({ a: model(false), b: model(true) }), pick, build, get known() { return known; } };
}
