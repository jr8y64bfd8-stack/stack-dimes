// Room for Trouble: the doors. You spray one on the wall, and then it's a door.
//
// Alone it's only paint: an outline, some panels, a knob. The moment there's a second one, a slab of the wall comes loose behind the
// paint and swings open, with somewhere else behind it. On a floor or a ceiling it's a hatch. hinge.js decides which way it opens.
import * as THREE from 'three';
import * as S from './sim.js';
import { Kit, SHOT } from './gear.js';
import { grp } from './parts.js';
import { makeRoom } from './station.js';
import { REACH, ON_DOORS } from './paint.js';
import { LEAF, swing } from './hinge.js';

export const DOOR = SHOT, FRONT = .022; // FRONT: the hole is drawn this far in front of the wall, so whatever is painted on the wall stays behind it
const W = S.T.portalW, H = S.T.portalH, TALL = H - .03, THICK = .064;

// the bits of flat wall around a door that can take the paint: [left, bottom, right, top] of each, measured from the middle of the door.
// Paint stops at an edge, at a step and at anything that stands against the wall
export function flatBits(p) {
  const at = (a, b, d) => [0, 1, 2].map(i => p.c[i] + p.r[i] * a + p.u[i] * b + p.n[i] * d), lines = (d, lo, hi) => { const v = [lo, hi], i = d.findIndex(x => Math.abs(x) > .5), s = Math.sign(d[i]); for (const b of S.SOLIDS) { if ([0, 1, 2].some(k => b.min[k] > p.c[k] + 2.2 || b.max[k] < p.c[k] - 2.2)) continue; for (const e of [b.min[i], b.max[i]]) { const x = (e - p.c[i]) * s; if (x > lo + .004 && x < hi - .004) v.push(x); } } return v.sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > .003); };
  const A = lines(p.r, -REACH.x, REACH.x), B = lines(p.u, -REACH.down, REACH.up), out = []; for (let j = 0; j + 1 < B.length; j++) { let run = null; for (let i = 0; i + 1 < A.length; i++) { const a = (A[i] + A[i + 1]) / 2, b = (B[j] + B[j + 1]) / 2, ok = !S.inSolid(at(a, b, .03)) && S.inSolid(at(a, b, -.03)); if (ok && run) run[2] = A[i + 1]; else if (ok) out.push(run = [A[i], B[j], A[i + 1], B[j + 1]]); else run = null; } } return out;
}

const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-5.5 * t) * Math.cos(t * 9) * (1 - t); // heavy: it goes too far, and comes back
const QUAD = [0, 1, 2, 0, 2, 3];
// T: the materials (station.js). st: makes one draw only where it should. skin(p): what the wall looks like there
export function makeDoors(T, st, skin) {
  const draw = { value: [0, 0] }, paint = st(new THREE.MeshLambertMaterial({ map: T.art, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); paint.customProgramCacheKey = () => 'door paint';
  // the line goes up one side, over the top and down the other, as if somebody was in a hurry. spot: where on the door, and whose it is
  paint.onBeforeCompile = sh => { sh.uniforms.uDraw = draw; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 spot;varying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot=spot;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDraw[2];varying vec3 vSpot;').replace('#include <map_fragment>', '#include <map_fragment>\nvec3 raw=diffuseColor.rgb;{float a=vSpot.x,b=vSpot.y,s=b>5.?.4:b>1.2?.5+.18*(a+1.1):a<-.5&&b<.95?(b+1.3)*.17:a>.5&&b<.95?.65+(.95-b)*.17:.4+(a+.7)*.17;diffuseColor.a*=smoothstep(0.,.05,(vSpot.z<.5?uDraw[0]:uDraw[1])*1.14-s);}').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=raw*.2;'); };
  const attrs = (g, n, list) => { for (const [k, s] of list) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s)); return g; };
  const make = (_, i) => {
    const g = new THREE.Group(), frame = new THREE.Mesh(new THREE.BufferGeometry(), paint), kit = (to, f) => { const k = new Kit(); k.pin = [0, 0, 0, -1]; f(k); const m = new THREE.Mesh(k.one(), T.whole); m.receiveShadow = true; m.userData.own = Float32Array.from(m.geometry.attributes.color.array); to.add(m); return m; }; frame.renderOrder = 3; frame.receiveShadow = true; g.add(frame);
    let q = 71 + i * 9; const rnd = (a, b) => a + (b - a) * ((q = (q * 48271) % 2147483647) / 2147483647);
    // what's left of the wall around the hole, one set in tile and one in concrete
    const rims = [[0xd6d1bc, 0xb8b09a], [0x77736a, 0x5f5c55]].map(c => kit(g, k => { for (const s of [-1, 1]) for (let j = 0; j < 14; j++) if (rnd(0, 1) < .74) k.box(s * (W / 2 - rnd(0, .012)), -.93 + j * .143, .018, rnd(.02, .055), .062, .03, c[j & 1], 'shell', { b: .005, rz: rnd(-.08, .08) }); for (let j = 0; j < 8; j++) k.box(-.52 + j * .148, H / 2 - rnd(0, .01), .018, .13, rnd(.02, .05), .03, c[j & 1], 'shell', { b: .005, rz: rnd(-.05, .05) }); }));
    // the slab: broken brick around the edge, the wall itself on both faces, and the paint on top
    const hinge = grp(g), leaf = grp(hinge), body = kit(leaf, k => { k.box(0, 0, 0, LEAF - .012, TALL - .012, THICK - .008, 0x6f6a60, 'cloth', { b: .006 }); for (let j = 0; j < 12; j++) for (const s of [-1, 1]) k.box(s * (LEAF / 2 - .006), -.9 + j * .163, 0, rnd(.01, .03), .07, THICK * .9, j & 1 ? 0x7c4a34 : 0x8f5a40, 'cloth', { b: .006 }); });
    const F = attrs(new THREE.BufferGeometry(), 12, [['position', 3], ['normal', 3], ['uv', 2], ['row', 2], ['color', 3], ['flick', 1]]), K = attrs(new THREE.BufferGeometry(), 12, [['position', 3], ['normal', 3], ['uv', 2], ['spot', 3], ['color', 3]]), stuff = T.front(), wall = new THREE.Mesh(F, stuff), panels = new THREE.Mesh(K, paint); wall.receiveShadow = wall.castShadow = panels.receiveShadow = true; panels.renderOrder = 4; leaf.add(wall, panels);
    const X = [-LEAF / 2, LEAF / 2, LEAF / 2, -LEAF / 2], Y = [-TALL / 2, -TALL / 2, TALL / 2, TALL / 2], [l, b, r, t] = ON_DOORS.leaf[i]; for (const s of [0, 1]) for (let j = 0; j < 6; j++) { const o = QUAD[j], x = s ? -X[o] : X[o], a = s * 6 + j, z = (s ? -1 : 1) * THICK / 2; for (const [G, d] of [[F, z], [K, z + (s ? -.003 : .003)]]) { G.attributes.position.setXYZ(a, x, Y[o], d); G.attributes.normal.setXYZ(a, 0, 0, s ? -1 : 1); } K.attributes.uv.setXY(a, x < 0 ? l : r, Y[o] < 0 ? b : t); K.attributes.spot.setXYZ(a, 0, 9, i); }
    return { g, frame, rims, hinge, leaf, body, F, K, stuff, wall, panels, p: null, o: null, t: 0, way: { side: -1, open: 0, wide: 1 }, a: 0, seen: 0 };
  };
  const doors = DOOR.map(make);
  // a new spot: cut the paint to fit, and make the slab look like the piece of wall it's cut from
  function put(d, i, p) {
    const sk = skin(p), at = (a, b) => [0, 1, 2].map(k => p.c[k] + p.r[k] * a + p.u[k] * b), bits = flatBits(p), [l, b0, r, t] = ON_DOORS.frame[i], cut = []; for (const [x0, y0, x1, y1] of bits) { const nx = Math.max(1, Math.ceil((x1 - x0) / .6)), ny = Math.max(1, Math.ceil((y1 - y0) / .6)); for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) cut.push([x0 + (x1 - x0) * k / nx, y0 + (y1 - y0) * j / ny, x0 + (x1 - x0) * (k + 1) / nx, y0 + (y1 - y0) * (j + 1) / ny]); }
    const n = cut.length * 6, G = attrs(new THREE.BufferGeometry(), n, [['position', 3], ['normal', 3], ['uv', 2], ['spot', 3], ['color', 3]]), A = G.attributes, wet = v => v.map(x => .34 + x * .72); let o = 0; for (const [x0, y0, x1, y1] of cut) for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) { A.position.setXYZ(o, x, y, .012); A.normal.setXYZ(o, 0, 0, 1); A.uv.setXY(o, l + (r - l) * (x + REACH.x) / (REACH.x * 2), b0 + (t - b0) * (y + REACH.down) / (REACH.up + REACH.down)); A.spot.setXYZ(o, x, y, i); A.color.setXYZ(o++, ...wet(sk.light(at(x, y)))); } d.frame.geometry.dispose(); d.frame.geometry = G;
    const m = d.stuff; m.map = sk.map || T.surface(sk.kind); m.color.setHex(sk.tint ?? 0xffffff); if (m.userData.uni) { m.userData.uni.uSize.value = sk.size; m.userData.uni.uGrime.value = sk.grime; }
    const c = d.F.attributes, e = d.K.attributes; for (let a = 0; a < 12; a++) { const x = c.position.getX(a), v = at(x, c.position.getY(a)), y = sk.light(v); c.uv.setXY(a, ...sk.uv(v)); c.row.setXY(a, ...sk.row(v)); c.color.setXYZ(a, ...y); e.color.setXYZ(a, ...wet(y)); } for (const x of [c.uv, c.row, c.color, e.color]) x.needsUpdate = true;
    const mid = sk.light(p.c); for (const q of [d.body, ...d.rims]) { const a = q.geometry.attributes.color; for (let j = 0; j < a.array.length; j++) a.array[j] = q.userData.own[j] * mid[j % 3]; a.needsUpdate = true; } d.stone = sk.kind !== 'tile' && !sk.plain ? 1 : 0;
  }
  return { doors,
    // hands back true in the moment something changed, so the wet floor can have another look
    live(s, dt) {
      const pair = S.openPair(s); let news = false; doors.forEach((d, i) => {
        const p = s.portals[i]; if (!p) { if (d.p) news = true; d.p = null; makeRoom(i, null); return; } const o = s.portals[1 - i]; if (d.p !== p) { d.p = p; d.t = 0; d.seen = 0; d.fresh = true; news = true; put(d, i, p); } if (d.fresh || d.o !== o) { d.o = o; d.way = swing(s, p, o, d.fresh ? null : d.way); if (d.fresh) d.a = d.way.open; d.fresh = false; news = true; } // the other one moved: maybe this one opens the other way now
        d.seen = Math.min(1, d.seen + dt / .26); draw.value[i] = d.seen; d.t = pair ? Math.min(1, d.t + dt / .85) : 0; d.a += (d.way.open - d.a) * Math.min(1, dt * 12); const lid = Math.abs(p.n[1]) > .5, side = d.way.side, open = d.t > 0;
        // shut, the slab is flush with the wall. Then it comes loose, and then it swings
        d.hinge.position.set(side * (W / 2 - .015), 0, open ? .055 : .006 - THICK / 2); d.hinge.rotation.y = side * d.a * spring((d.t - .12) / .88); d.hinge.scale.x = 1 - (1 - d.way.wide) * Math.min(1, d.t * 2); d.leaf.position.x = -side * LEAF / 2; d.panels.scale.x = side < 0 ? 1 : -1; d.panels.rotation.y = 0; d.body.visible = d.wall.visible = open; d.rims.forEach((r, k) => { r.visible = open && k === d.stone; });
        const past = Math.max(.1, -Math.cos(d.a) * LEAF * d.way.wide) + .1, x = W / 2 + .24; makeRoom(i, p, [x + (side < 0 && open ? past : 0), x + (side > 0 && open ? past : 0), H / 2 + .05, H / 2 + (lid ? .1 : .5)], [W / 2 + .17, H / 2 + (lid ? .14 : .01), H / 2 + .18], Math.min(1, d.seen * 1.6));
      }); return news;
    } };
}
