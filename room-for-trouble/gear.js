// Room for Trouble: what you hold and what you look like. Two spray cans, five stranger tools, twelve goofs (goofs.js), six people in costumes, and the colors to paint them.
import * as THREE from 'three';
import { bit, grp, mir, rgb } from './parts.js';
import { canLabel } from './paint.js';

export const SHOT = [0xffd23f, 0xff4d94]; // the two door colors never change
export const PAINT = [['White', 0xe8e7e2], ['Charcoal', 0x3b424d], ['Red', 0xd9412f], ['Orange', 0xf08a2c], ['Yellow', 0xf6c83e], ['Green', 0x57a64e], ['Blue', 0x3a72c8], ['Purple', 0x7d5bc4], ['Brown', 0x8f5e3b]];
export const SKIN = [0xf7d6ba, 0xe7b48c, 0xc68a5e, 0x94603c, 0x5e3b27];
// own: the color it comes in. face: you can see skin, so there's a skin tone to pick
export const GUNS = [{ id: 'cans', name: 'Spray cans', own: 3, seat: [-.018, -.134, .78] }, { id: 'halo', name: 'Halo', own: 0 }, { id: 'torch', name: 'Torch', own: 2 }, { id: 'twin', name: 'Twin', own: 6 }, { id: 'zapper', name: 'Ray gun', own: 5 }, { id: 'chicken', name: 'Chicken', own: 4 }, { id: 'plunger', name: 'Plunger', own: 4 }];
// the goofs. own: his color. say: what he is. does: the running gag. tall: how much bigger he gets out in the world, where he has to look you in the eye
export const GOOFS = [
  { id: 'nub', name: 'Nub', own: 0x5a93dd, tall: 1.4, say: 'A gumdrop with a serious underbite', does: 'Blinks one eye at a time. Waddles so hard he almost tips over.' },
  { id: 'lefty', name: 'Lefty', own: 0x3f9a5c, tall: 1.3, say: 'A lost sock', does: 'One googly eye, one button. A toe keeps wiggling out of the hole.' },
  { id: 'detour', name: 'Detour', own: 0xf0762c, tall: 1.36, say: 'Something living under a traffic cone', does: 'The cone is two sizes too big and wobbles a beat behind him.' },
  { id: 'crumbs', name: 'Crumbs', own: 0x8793a6, tall: 1.18, say: 'A subway pigeon stuck in a slice of bread', does: 'Head bobs with every step. Eyes never look the same way.' },
  { id: 'plunk', name: 'Plunk', own: 0xc8452f, tall: 1.25, say: 'A plunger, dragging toilet paper', does: 'The handle whips around when he runs. Squishes flat when he lands.' },
  { id: 'moe', name: 'Moe Lar', own: 0xf3efe2, tall: 1.42, say: 'A tooth who has teeth', does: 'Walks on his own roots. Very proud of the gold one.' },
  { id: 'hugs', name: 'Hugs', own: 0x5fae52, tall: 1.3, say: 'A cactus who just wants a hug', does: 'Holds his arms out every few seconds. Nobody ever comes.' },
  { id: 'gil', name: 'Gil', own: 0xf28a2c, tall: 1.42, say: 'A goldfish driving a fishbowl', does: 'The water sloshes when he runs. The fish always faces the wrong way.' },
  { id: 'spooks', name: 'Spooks', own: 0xf2c84b, tall: 1.4, say: 'A bedsheet ghost in big sneakers', does: 'Not scary. The sheet slips and he peeks out sideways.' },
  { id: 'pete', name: 'Pete and Repeat', own: 0x8d69cf, tall: 1.18, say: 'Two heads, one brain', does: 'Whatever Pete does, Repeat does half a second later.' },
  { id: 'pail', name: 'Pail', own: 0xd9412f, tall: 1.42, say: 'A kid with a bucket stuck on his head', does: 'The bucket slides around and he has to line the eyeholes back up.' },
  { id: 'floatie', name: 'Floatie', own: 0x5fc3b9, tall: 1.26, say: 'Dressed for the pool, wrong stop', does: 'Flippers slap, the duck ring bounces, and he never takes it off.' }
];
// (a goof's own color isn't one of the nine. hex: that one)
export const LOOKS = [...GOOFS.map(o => ({ id: o.id, name: o.name, hex: o.own, say: o.say, does: o.does, goof: true })), { id: 'writer', name: 'Hoodie', own: 1, face: true }, { id: 'astro', name: 'Astronaut', own: 0 }, { id: 'mech', name: 'Mechanic', own: 6, face: true }, { id: 'welder', name: 'Welder', own: 8 }, { id: 'robot', name: 'Robot', own: 0 }, { id: 'dino', name: 'Dino', own: 5, face: true }];

// ---------- materials ----------
export const MAT = {
  shell: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .02, envMapIntensity: .8 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: 1 }),
  dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25 }),
  cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, envMapIntensity: .75 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true })
};
const glass = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, roughness: .05, metalness: 0, transparent: true, opacity: .26, depthWrite: false });
// a small photo studio for the metal and plastic to reflect: big soft lights above and to the sides, dark floor
export function light(R) {
  const sc = new THREE.Scene(), slab = (x, y, z, w, h, d, v, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(v) })); m.position.set(x, y, z); sc.add(m); };
  sc.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7d8b99).multiplyScalar(.75), side: THREE.BackSide })));
  slab(0, -9.6, 0, 19, .5, 19, .16, 0x9aa6b8); slab(0, 9, -2, 8, .4, 9, 7); slab(-9, 4, 2, .4, 7, 7, 4.2, 0xfff2dc); slab(9, 2.5, -3, .4, 6, 5, 3, 0xdcecff); slab(0, 3.5, 9.4, 7, 2.4, .4, 2.4); slab(3, 5, -9.4, 5, 3, .4, 2.6);
  const g = new THREE.PMREMGenerator(R), env = g.fromScene(sc, .035).texture; g.dispose(); sc.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  for (const m of [...Object.values(MAT), glass]) if ('envMap' in m && !m.isMeshBasicMaterial) { m.envMap = env; m.needsUpdate = true; } return env;
}

// ---------- shapes ----------
export const tone = (hex, f) => { const c = new THREE.Color(hex); if (f <= 1) c.multiplyScalar(f); else c.lerp(new THREE.Color(1, 1, 1), f - 1); return c.getHex(); }; // under 1 is darker, over 1 is lighter
export const spot = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const V = a => new THREE.Vector3(...a);
// a box with its edges shaved off, so they catch the light. tx, ty: how wide and tall the front end is next to the back
function shaved(w, h, d, b = Math.min(w, h, d) * .2, tx = 1, ty = 1) {
  const P = (x, y, z, k) => { const p = [x * (w / 2 - (k === 0 ? 0 : b)), y * (h / 2 - (k === 1 ? 0 : b)), z * (d / 2 - (k === 2 ? 0 : b))], f = .5 - p[2] / d; return new THREE.Vector3(p[0] * (1 + (tx - 1) * f), p[1] * (1 + (ty - 1) * f), p[2]); }, out = [], S = [-1, 1];
  const face = (...v) => { const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])), c = v.reduce((a, q) => a.add(q), new THREE.Vector3()); if (n.dot(c) < 0) v.reverse(); for (let i = 1; i + 1 < v.length; i++) out.push(v[0], v[i], v[i + 1]); };
  for (const s of S) { face(P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)); face(P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1)); face(P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2)); }
  for (const a of S) for (const c of S) {
    face(P(a, c, -1, 0), P(a, c, 1, 0), P(a, c, 1, 1), P(a, c, -1, 1)); face(P(a, -1, c, 0), P(a, 1, c, 0), P(a, 1, c, 2), P(a, -1, c, 2)); face(P(-1, a, c, 1), P(1, a, c, 1), P(1, a, c, 2), P(-1, a, c, 2));
    for (const e of S) face(P(a, c, e, 0), P(a, c, e, 1), P(a, c, e, 2));
  }
  const g = new THREE.BufferGeometry().setFromPoints(out); g.computeVertexNormals(); return g;
}
const UP = new THREE.Vector3(0, 1, 0), BACK = new THREE.Vector3(0, 0, 1);
// how each finish takes the light: metal, rough. Under zero: it glows by itself
const FINISH = { shell: [.02, .36], metal: [1, .24], dark: [.25, .55], cloth: [0, .95], wood: [0, .46], glow: [-1, 1] };
export class Kit { // glue shapes together, one mesh for each material
  constructor() { this.bins = {}; this.pin = null; this.base = null; this.flick = 0; } // pin: what the next shapes hang on (station.js). base: where they get built. flick: how much of the broken lamp's light they give off
  put(geo, color, mat, m, flat) {
    const g = geo.index ? geo.toNonIndexed() : geo; if (flat) g.computeVertexNormals(); if (m) g.applyMatrix4(m); if (this.base) g.applyMatrix4(this.base); const b = this.bins[mat] ||= { p: [], n: [], c: [], h: [], f: [] }, c = rgb(color), n = g.attributes.position.count; if (this.pin) for (let i = 0; i < n; i++) { b.h.push(...this.pin); b.f.push(this.flick); }
    for (const x of g.attributes.position.array) b.p.push(x); for (const x of g.attributes.normal.array) b.n.push(x); for (let i = 0; i < n; i++) b.c.push(...c); g.dispose(); geo.dispose(); return this;
  }
  box(x, y, z, w, h, d, color, mat = 'shell', { b, tx, ty, rx, ry, rz } = {}) { return this.put(b === 0 ? new THREE.BoxGeometry(w, h, d) : shaved(w, h, d, b, tx, ty), color, mat, spot(x, y, z, rx, ry, rz)); } // b: how much comes off the edges. 0 is a plain box, a quarter of the work
  // a round bar from one point to another
  rod(a, c, r0, r1, color, mat = 'metal', { sides = 16, flat } = {}) { const d = V(c).sub(V(a)), l = d.length(); return this.put(new THREE.CylinderGeometry(r1, r0, l, sides), color, mat, new THREE.Matrix4().compose(V(a).add(V(c)).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1)), flat); }
  // a squared-off bar, thicker or thinner at the far end: arms
  limb(a, c, w0, h0, t, color, mat = 'cloth', b) { const d = V(c).sub(V(a)), l = d.length(), m = new THREE.Matrix4().lookAt(new THREE.Vector3(), d.clone().negate(), UP).setPosition(V(a).add(V(c)).multiplyScalar(.5)); return this.put(shaved(w0 * t, h0 * t, l, b ?? Math.min(w0, h0, l) * .22, 1 / t, 1 / t), color, mat, m); }
  // a band around one of those, with its corners cut to match
  hoop(a, c, w, color, mat = 'cloth') { const d = V(c).sub(V(a)), l = d.length(), H = w / 2, b = w * .24, q = H - b, m = new THREE.Matrix4().lookAt(new THREE.Vector3(), d.clone().negate(), UP).setPosition(V(a).add(V(c)).multiplyScalar(.5)); return this.put(new THREE.ExtrudeGeometry(new THREE.Shape([[H, q], [q, H], [-q, H], [-H, q], [-H, -q], [-q, -H], [q, -H], [H, -q]].map(p => new THREE.Vector2(...p))), { depth: l, bevelEnabled: false }).translate(0, 0, -l / 2), color, mat, m, true); }
  ball(x, y, z, r, color, mat = 'shell', { sx = 1, sy = 1, sz = 1, detail = 2, flat = false, rx, ry, rz } = {}) { return this.put(new THREE.IcosahedronGeometry(r, detail), color, mat, spot(x, y, z, rx, ry, rz).multiply(new THREE.Matrix4().makeScale(sx, sy, sz)), flat); }
  ring(x, y, z, R, r, color, mat = 'metal', { arc = Math.PI * 2, from = 0, rx, ry, rz, seg = 40 } = {}) { return this.put(new THREE.TorusGeometry(R, r, 8, Math.max(6, Math.round(seg * arc / 6.283)), arc).rotateZ(from), color, mat, spot(x, y, z, rx, ry, rz)); }
  pipe(pts, r, color, mat = 'dark', seg = 20, sides = 9) { return this.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), seg, r, sides), color, mat); }
  // a plain box from corner to corner
  slab(x0, y0, z0, x1, y1, z1, color, mat = 'shell') { return this.put(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, mat); }
  // everything as one shape, whatever it's made of. Every corner knows its own finish (mr), what it hangs on (pin) and if it flickers (flick)
  one() {
    const B = Object.entries(this.bins), n = B.reduce((a, [, b]) => a + b.p.length / 3, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), M = new Float32Array(n * 2), H = new Float32Array(n * 4), F = new Float32Array(n); let i = 0;
    for (const [k, b] of B) { const l = b.p.length / 3; P.set(b.p, i * 3); N.set(b.n, i * 3); C.set(b.c, i * 3); for (let j = 0; j < l; j++) M.set(FINISH[k], (i + j) * 2); if (b.h.length) { H.set(b.h, i * 4); F.set(b.f, i); } else for (let j = 0; j < l; j++) H[(i + j) * 4 + 3] = -1; i += l; }
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['mr', M, 2], ['pin', H, 4], ['flick', F, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, s)); return g;
  }
  done() { const g = new THREE.Group(); for (const [k, b] of Object.entries(this.bins)) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.add(new THREE.Mesh(q, MAT[k])); } return g; }
}
const kit = (to, f, x = 0, y = 0, z = 0) => { const k = new Kit(); f(k); const g = k.done(); g.position.set(x, y, z); to.add(g); return g; };
// something that lights up: its own material, so its color can change
const lamp = (to, geo, color, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); to.add(m); return m; };
const WHITE = new THREE.Color(1, 1, 1), shine = (m, hex, k) => m.material.color.setHex(hex).lerp(WHITE, Math.max(0, Math.min(1, k)));
const DARK = 0x272c35, STEEL = 0xc3cad3, sides = f => { f(-1); f(1); };

// ---------- the guns. Front is -z. hold: where each hand goes. tip: where the shot comes out ----------
// live(dt, f): f has kick [left, right], spin, next (0 or 1), t (seconds)
const BUILD = {
  cans(P) { // two cans, a handle, a lot of tape. The lever pushes whichever one is next
    const g = new THREE.Group(), b = grp(g, 0, -.012, 0), D = 0x222427, TAPE = 0xd2c498;
    kit(b, k => {
      k.limb([0, -.004, .03], [0, -.105, .068], .034, .046, .92, D, 'dark', .012); for (let i = 0; i < 4; i++) k.limb([0, -.03 - i * .02, .0445 + i * .0076], [0, -.04 - i * .02, .048 + i * .0076], .038, .05, .98, 0x2f3236, 'dark', .012);
      k.box(0, .008, -.02, .05, .034, .1, D, 'dark', { b: .01 }); k.box(0, -.004, -.075, .118, .012, .07, D, 'dark', { b: .004 }); k.pipe([[0, -.014, .0], [0, -.05, -.022], [0, -.062, .012], [0, -.05, .04]], .0048, D, 'dark', 18); k.limb([0, -.014, .004], [0, -.046, -.004], .012, .012, .8, P, 'shell', .003); k.limb([0, .0, -.1], [0, .1225, -.142], .014, .01, .9, D, 'dark', .003);
      for (const y of [.012, .093]) { for (const s of [-1, 1]) k.ring(s * .031, y, -.071 - y * .2, .0286, .0052, 0xc8b98c, 'cloth', { rx: Math.PI / 2 - .2, seg: 34 }); for (const z of [-1, 1]) k.box(0, y, -.071 - y * .2 + z * .0288, .062, .0125, .0016, TAPE, 'cloth', { b: .0005 }); }
    });
    const cans = SHOT.map((c, i) => { const s = i ? 1 : -1, q = grp(b, s * .031, .002, -.075), body = new THREE.Mesh(new THREE.CylinderGeometry(.0275, .0275, .098, 40, 1, true).rotateY(-Math.PI / 2 + (i ? -.12 : .12)), new THREE.MeshStandardMaterial({ map: canLabel(i), roughness: .3, metalness: .25, envMap: MAT.shell.envMap, envMapIntensity: .8 })); q.rotation.set(-.2, 0, s * -.03); body.position.y = .052; q.add(body);
      kit(q, k => { k.ring(0, .002, 0, .0275, .0028, 0xc3c8cc, 'metal', { rx: Math.PI / 2, seg: 36 }); k.rod([0, -.001, 0], [0, .001, 0], .026, .026, 0x9aa0a4, 'metal', { sides: 30 }); k.ring(0, .101, 0, .0272, .003, 0xc3c8cc, 'metal', { rx: Math.PI / 2, seg: 36 }); k.rod([0, .101, 0], [0, .111, 0], .0262, .0145, 0xb4babe, 'metal', { sides: 32 }); k.rod([0, .11, 0], [0, .1155, 0], .0125, .0125, 0x9aa0a4, 'metal', { sides: 24 }); k.rod([0, .114, 0], [0, .1295, 0], .0092, .0086, c, 'shell', { sides: 22 }); k.rod([0, .1225, -.007], [0, .1225, -.0135], .0036, .0032, 0xf4f4f0, 'shell', { sides: 10 }); for (const [x, z, l] of [[.012, .024, .03], [-.016, .021, .052], [.024, .012, .02]]) k.limb([x, .1, z], [x, .1 - l, z * 1.06], .005, .003, 1.2, c, 'shell', .0012); }); return q; });
    const lever = grp(b, 0, .1285, -.118); kit(lever, k => { k.box(0, 0, 0, .088, .0075, .05, P, 'shell', { b: .003 }); for (const s of [-1, 1]) k.box(s * .031, .003, .018, .02, .004, .02, 0xf4f4f0, 'shell', { b: .001 }); });
    const light = lamp(b, new THREE.IcosahedronGeometry(.0056, 1), SHOT[0], 0, .031, .012), mist = lamp(b, new THREE.IcosahedronGeometry(.011, 1), SHOT[0], 0, .124, -.15), tip = grp(b, 0, .122, -.14); let which = 0; // the little lamp by your thumb shows which color comes next
    return { g, tip, hold: { R: { at: [0, -.058, .05], rot: [-.32, 0, 0], elbow: [.17, -.27, .3] }, L: null }, live(dt, f) {
      const k = Math.max(...f.kick); if (f.kick[0] !== f.kick[1]) which = f.kick[1] > f.kick[0] ? 1 : 0; b.position.z = k * .012; b.rotation.z = Math.sin(f.t * 1.3) * .006; lever.rotation.z = (which ? -1 : 1) * k * .16; lever.position.y = .1285 - k * .003;
      cans.forEach((q, i) => { const up = f.next === i ? .0045 : 0; q.position.y += (.002 + up - f.kick[i] * .005 - q.position.y) * Math.min(1, dt * 14); }); shine(light, SHOT[f.next], .1); mist.visible = k > .12; mist.position.set((which ? 1 : -1) * .031, .124, -.105 - (1 - k) * .09); mist.scale.setScalar(.5 + (1 - k) * 2.6); shine(mist, SHOT[which], .35 * k);
    } };
  },
  halo(P) { // a slim body with two half-rings of light floating around the front
    const g = new THREE.Group(), lo = tone(P, .8);
    kit(g, k => {
      k.box(0, -.015, -.045, .05, .036, .2, DARK, 'dark', { b: .008, tx: .8 }); k.box(0, .017, -.05, .07, .044, .21, P, 'shell', { b: .014, tx: .7, ty: .78 });
      sides(s => { k.box(s * .036, .001, -.012, .01, .036, .11, lo, 'shell', { b: .0045, tx: .9 }); for (let i = 0; i < 3; i++) k.box(s * .0412, .002, .02 - i * .021, .003, .02, .009, DARK, 'dark', { b: .001, rx: .35 }); k.rod([s * .02, -.006, -.14], [s * .029, .0, -.205], .0045, .0035, STEEL); });
      k.rod([0, .008, -.145], [0, .008, -.185], .02, .013, STEEL); k.ring(0, .008, -.158, .021, .0035, STEEL); k.rod([0, .014, .052], [0, .014, .064], .027, .0245, STEEL); k.rod([0, .014, .058], [0, .014, .066], .0195, .0195, DARK, 'dark');
      k.box(0, -.072, .034, .036, .1, .048, DARK, 'dark', { b: .011, rx: -.28 }); k.ring(0, -.034, -.012, .02, .0032, STEEL, 'metal', { arc: Math.PI, from: Math.PI, ry: Math.PI / 2 }); k.box(0, -.124, .049, .04, .012, .052, P, 'shell', { b: .004, rx: -.28 });
    });
    const bar = lamp(g, shaved(.009, .004, .115, .0015), SHOT[0], 0, .0395, -.042), eye = lamp(g, new THREE.CylinderGeometry(.0145, .0145, .004, 20).rotateX(Math.PI / 2), SHOT[0], 0, .014, .066), core = lamp(g, new THREE.IcosahedronGeometry(.0125, 1), SHOT[0], 0, .008, -.205);
    const ring = grp(g, 0, .008, -.205), gyro = grp(ring); kit(ring, k => { k.ring(0, 0, 0, .061, .0036, STEEL); for (const y of [-1, 1]) k.box(0, y * .058, 0, .016, .018, .017, P, 'shell', { b: .004 }); }); kit(gyro, k => { k.ring(0, 0, 0, .034, .0026, STEEL); for (let i = 0; i < 3; i++) k.ball(Math.cos(i * 2.094) * .034, Math.sin(i * 2.094) * .034, 0, .0052, STEEL, 'metal', { detail: 1 }); });
    const arcs = [0, 1].map(i => lamp(ring, new THREE.TorusGeometry(.0505, .0048, 8, 26, 2.62).rotateZ(i ? -1.31 : Math.PI - 1.31), SHOT[i]));
    let a = 0; return { g, tip: core, hold: { R: { at: [0, -.076, .036], rot: [-.28, 0, 0], elbow: [.17, -.27, .3] }, L: { at: [0, -.036, -.085], rot: [.05, 0, 0], elbow: [-.2, -.24, .13], under: .026 } }, live(dt, f) {
      const k = Math.max(...f.kick); a += dt * (.55 + f.spinV * .55); ring.rotation.z = a; ring.scale.setScalar(1 + k * .26); ring.position.z = -.205 + k * .035 + Math.sin(f.t * 1.7) * .0016; gyro.rotation.set(f.t * 1.3 + a, f.t * .9 + a * .7, 0);
      core.scale.setScalar(.85 + Math.sin(f.t * 3.1) * .12 + k * 1.1); shine(core, SHOT[f.next], .25 + k); shine(bar, SHOT[f.next], .1 + k * .6); bar.scale.z = 1 - k * .75; bar.position.z = -.042 + k * .042; shine(eye, SHOT[f.next], .08); arcs.forEach((m, i) => shine(m, SHOT[i], f.kick[i] * .85 + (f.next === i ? .14 : 0)));
    } };
  },
  torch(P) { // a welding torch with a bottle of each color strapped on
    const g = new THREE.Group(), CU = 0xe39a63;
    kit(g, k => {
      k.rod([0, 0, .095], [0, 0, -.035], .0225, .0205, DARK, 'dark', { sides: 18 }); for (let i = 0; i < 5; i++) k.ring(0, 0, .078 - i * .0135, .0218, .0034, 0x1c2027, 'dark'); k.rod([0, 0, .008], [0, 0, -.03], .0262, .0245, P, 'shell', { sides: 18 }); k.ring(0, 0, .008, .0243, .0026, STEEL); k.ring(0, 0, -.031, .0225, .0026, STEEL);
      k.pipe([[0, 0, -.03], [0, .026, -.066], [0, .05, -.105], [0, .056, -.142], [0, .043, -.176], [0, .02, -.196]], .0112, STEEL, 'metal', 28); k.pipe([[0, .0165, -.052], [0, .038, -.083], [0, .0535, -.117], [0, .0555, -.136]], .0142, P, 'shell', 16);
      k.rod([0, .0215, -.1945], [0, .008, -.206], .0165, .0175, 0xf3e6d2, 'shell', { sides: 18 }); k.rod([0, .0095, -.2045], [0, -.019, -.2285], .0215, .0165, CU, 'metal', { sides: 20 }); k.ring(0, .009, -.205, .0205, .0028, CU, 'metal', { rx: -.87 });
      k.box(0, -.031, -.012, .012, .007, .05, P, 'shell', { b: .002, rx: .22 }); // trigger
      k.pipe([[0, 0, .09], [-.004, -.012, .14], [-.03, -.09, .19], [-.05, -.22, .2]], .0125, 0x1c2027, 'dark', 22); k.rod([0, 0, .088], [0, -.002, .108], .0185, .0145, STEEL);
      for (const z of [.06, .026]) k.box(0, .0205, z, .068, .008, .009, DARK, 'dark', { b: .002 });
      sides(s => { const c = s < 0 ? SHOT[0] : SHOT[1]; k.rod([s * .031, .021, .07], [s * .031, .021, .01], .0135, .0135, c, 'shell', { sides: 18 }); k.ball(s * .031, .021, .01, .0135, c, 'shell', { sz: .75 }); k.rod([s * .031, .021, .003], [s * .031, .021, -.01], .0052, .0052, STEEL); k.rod([s * .031, .0275, -.0085], [s * .031, .0145, -.0085], .0034, .0034, STEEL); k.rod([s * .031, .021, .069], [s * .031, .021, .0735], .0122, .011, STEEL); });
    });
    const spool = grp(g, .027, -.012, .02); kit(spool, k => { k.rod([-.004, 0, 0], [.001, 0, 0], .024, .024, P, 'shell', { sides: 22 }); k.rod([.001, 0, 0], [.0065, 0, 0], .0175, .0175, CU, 'metal', { sides: 22 }); k.rod([.0065, 0, 0], [.0095, 0, 0], .024, .024, P, 'shell', { sides: 22 }); for (let i = 0; i < 4; i++) k.ball(.0098, Math.cos(i * 1.571) * .015, Math.sin(i * 1.571) * .015, .0042, DARK, 'dark', { detail: 1, sx: .4 }); });
    const arc = grp(g, 0, -.0225, -.2315), core = lamp(arc, new THREE.IcosahedronGeometry(.0085, 1), SHOT[0]), star = lamp(arc, new THREE.OctahedronGeometry(.013, 0).scale(.32, 2.1, .32), SHOT[0]), star2 = lamp(arc, new THREE.OctahedronGeometry(.013, 0).scale(2.1, .32, .32), SHOT[0]);
    return { g, tip: arc, hold: { R: { at: [0, -.001, .045], rot: [-1.45, .1, 0], elbow: [.15, -.2, .4] }, L: null }, live(dt, f) {
      const k = Math.max(...f.kick), fl = .75 + .25 * Math.sin(f.t * 61) * Math.sin(f.t * 37); spool.rotation.x = f.spin * 1.2; core.scale.setScalar(.8 + fl * .35 + k * 1.3); star.scale.setScalar(.35 + fl * .3 + k * 2.6); star2.scale.setScalar(.3 + fl * .35 + k * 2.6); star.rotation.z = star2.rotation.z = f.t * 5; for (const m of [star, star2]) shine(m, SHOT[f.next], .3 + k * .5); shine(core, SHOT[f.next], .65);
    } };
  },
  twin(P) { // one barrel for each color, side by side
    const g = new THREE.Group(), lo = tone(P, .78);
    kit(g, k => {
      k.box(0, .004, .0, .088, .058, .135, P, 'shell', { b: .013, tx: .92 }); k.box(0, -.024, -.055, .06, .02, .2, DARK, 'dark', { b: .006, tx: .85 }); k.box(0, .034, -.002, .05, .012, .1, lo, 'shell', { b: .004, tx: .8 }); k.box(0, .006, .071, .07, .042, .012, DARK, 'dark', { b: .005 });
      sides(s => { k.box(s * .0455, .004, .004, .005, .03, .075, DARK, 'dark', { b: .002 }); for (let i = 0; i < 2; i++) k.rod([s * .044, .004, .026 - i * .046], [s * .0495, .004, .026 - i * .046], .0055, .0055, STEEL, 'metal', { sides: 6, flat: true }); });
      k.box(0, -.075, .03, .037, .1, .046, DARK, 'dark', { b: .011, rx: -.26 }); k.ring(0, -.038, -.014, .02, .0032, STEEL, 'metal', { arc: Math.PI, from: Math.PI, ry: Math.PI / 2 }); k.box(0, -.127, .044, .041, .012, .05, P, 'shell', { b: .004, rx: -.26 });
    });
    const pipes = SHOT.map((c, i) => { const b = grp(g, i ? .0235 : -.0235, .009, -.065); kit(b, k => { k.rod([0, 0, .0], [0, 0, -.118], .0185, .0175, c, 'shell', { sides: 20 }); k.rod([0, 0, -.116], [0, 0, -.15], .0215, .0225, STEEL, 'metal', { sides: 20 }); k.rod([0, 0, -.1495], [0, 0, -.1512], .0165, .0165, 0x14171c, 'dark', { sides: 20 }); for (const z of [-.012, -.052, -.092]) k.ring(0, 0, z, .0183, .0024, STEEL); k.box(0, .0232, -.134, .005, .008, .02, DARK, 'dark', { b: .001 }); }); return b; });
    const rings = SHOT.map((c, i) => lamp(pipes[i], new THREE.TorusGeometry(.0172, .0028, 8, 24), c, 0, 0, -.1505)), dial = [0, 1].map(i => lamp(g, shaved(.019, .013, .003, .003), SHOT[i], i ? .0145 : -.0145, .009, .0775));
    const crank = grp(g, .05, .004, .036); kit(crank, k => { k.rod([0, 0, 0], [.009, 0, 0], .01, .01, STEEL); k.box(.0105, .017, 0, .005, .04, .009, STEEL, 'metal', { b: .0015 }); k.rod([.01, .034, 0], [.028, .034, 0], .0062, .0068, P, 'shell'); });
    const tip = grp(g, 0, .009, -.225); return { g, tip, hold: { R: { at: [0, -.079, .031], rot: [-.26, 0, 0], elbow: [.17, -.27, .3] }, L: { at: [0, -.037, -.1], rot: [.03, 0, 0], elbow: [-.2, -.24, .12], under: .032 } }, live(dt, f) {
      pipes.forEach((b, i) => { b.position.z = -.065 + f.kick[i] * .055; tip.position.x = i === f.next ? 0 : tip.position.x; }); crank.rotation.x = -f.spin; rings.forEach((m, i) => { shine(m, SHOT[i], f.kick[i] + (f.next === i ? .35 : 0)); m.scale.setScalar(1 + f.kick[i] * .5); }); dial.forEach((m, i) => { m.material.color.setHex(SHOT[i]).multiplyScalar(f.next === i ? 1 : .22); });
    } };
  },
  zapper(P) { // straight off a 1950s magazine cover
    const g = new THREE.Group(), lo = tone(P, .78), LA = pts => new THREE.LatheGeometry(pts.map(([z, r]) => new THREE.Vector2(r, z)), 28).rotateX(-Math.PI / 2); // a turned shape: [distance forward, radius]
    kit(g, k => {
      k.put(LA([[-.062, 0], [-.06, .012], [-.05, .024], [-.03, .0355], [0, .041], [.028, .0385], [.055, .029], [.078, .0195], [.092, .0145]]), P, 'shell'); k.put(LA([[.088, .0165], [.1, .013], [.16, .0085], [.2, .0075]]), STEEL, 'metal'); k.ring(0, 0, 0, .0405, .0032, STEEL); k.ring(0, 0, .034, .0345, .0026, STEEL); k.rod([0, 0, .06], [0, 0, .078], .01, .0045, STEEL); k.ball(0, 0, .08, .0085, SHOT[1], 'shell');
      const fin = (a, len) => k.put(shaved(.0045, .03, .062, .0018, 1, .22), lo, 'shell', new THREE.Matrix4().makeRotationZ(a).multiply(spot(0, .044, .034 + len, -.32))); fin(0, 0); fin(2.2, 0); fin(-2.2, 0);
      k.box(0, -.078, .03, .033, .088, .04, DARK, 'dark', { b: .012, rx: -.34 }); k.box(0, -.122, .047, .036, .012, .046, P, 'shell', { b: .004, rx: -.34 }); k.ring(0, -.045, -.014, .018, .003, STEEL, 'metal', { arc: Math.PI, from: Math.PI, ry: Math.PI / 2 });
    });
    const discs = [[-.112, .03], [-.139, .0245], [-.166, .019]].map(([z, r]) => { kit(g, k => { k.rod([0, 0, z + .0028], [0, 0, z - .0028], r * .82, r * .82, P, 'shell', { sides: 26 }); }); return lamp(g, new THREE.TorusGeometry(r * .88, .0036, 8, 32), SHOT[0], 0, 0, z); }), ball = lamp(g, new THREE.IcosahedronGeometry(.0125, 2), SHOT[0], 0, 0, -.206);
    const dome = grp(g, 0, .036, -.012), bees = SHOT.map(c => lamp(dome, new THREE.IcosahedronGeometry(.0062, 1), c)); kit(dome, k => { k.rod([0, -.004, 0], [0, .004, 0], .0235, .0225, STEEL, 'metal', { sides: 24 }); }); const lid = new THREE.Mesh(new THREE.SphereGeometry(.0215, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass); lid.position.y = .003; lid.renderOrder = 5; dome.add(lid);
    let a = 0; return { g, tip: ball, hold: { R: { at: [0, -.08, .031], rot: [-.34, 0, 0], elbow: [.17, -.27, .3] }, L: null }, live(dt, f) {
      const k = Math.max(...f.kick); a += dt * (1.6 + f.spinV * .7); bees.forEach((m, i) => { m.position.set(Math.cos(a + i * Math.PI) * .0105, .011 + Math.sin(a * 1.7 + i * 2) * .003, Math.sin(a + i * Math.PI) * .0105); m.scale.setScalar(f.next === i ? 1.25 : .8); }); // the rings light one after another
      discs.forEach((m, i) => { const q = Math.max(0, Math.min(1, 1 - Math.abs((1 - k) * 4 - i))) * (k > .02 ? 1 : 0); shine(m, SHOT[f.next], q * .9 + .04 + Math.max(0, Math.sin(f.t * 3 - i * .9)) * .16); m.scale.setScalar(1 + q * .16); }); ball.scale.setScalar(.92 + Math.sin(f.t * 3 - 2.7) * .06 + k * .9); shine(ball, SHOT[f.next], .15 + k * .8);
    } };
  },
  plunger(P) {
    const g = new THREE.Group(), cup = grp(g,0,0,-.235);
    kit(g,k => {
      k.box(0,-.071,.025,.04,.13,.048,DARK,'dark',{b:.008,rx:-.25});
      k.rod([0,0,.065],[0,0,-.075],.046,.046,P,'shell',{sides:24});
      k.rod([0,0,-.074],[0,0,-.24],.016,.016,0xe0a65d,'shell');
      for (const x of [-1,1]) {
        k.rod([x*.04,0,0],[x*.06,0,0],.044,.044,STEEL,'metal');
        k.rod([x*.06,0,0],[x*.065,0,0],.032,.032,SHOT[x>0?1:0],'shell');
      }
      for(let i=0;i<6;i++) k.ring(0,0,-.08-i*.01,.024,.005,0xffd796,'shell');
    });
    kit(cup,k=>{
      k.rod([0,0,.037],[0,0,-.025],.019,.067,0xce332b,'shell',{sides:32});
      k.ring(0,0,-.025,.064,.009,0xef5141,'shell');
    });
    return {g,cup,tip:grp(g,0,0,-.26),hold:{R:{at:[0,-.08,.03],rot:[-.25,0,0],elbow:[.17,-.27,.3]},L:null},
      live(dt,f){ cup.position.z=-.235+.024*Math.max(...f.kick); }};
  },
  chicken(P) { // a rubber chicken. It works the same as the others
    const g = new THREE.Group(), OR = 0xf28a2a, RD = 0xdb3a34, lo = tone(P, .86), b = grp(g), n = grp(b, 0, .016, -.052), h = grp(n, 0, .03, -.088);
    kit(b, k => { k.ball(0, 0, 0, .046, P, 'shell', { sy: .98, sz: 1.5, detail: 3 }); k.ball(0, .022, .056, .025, P, 'shell', { sz: 1.1 }); for (let i = -1; i < 2; i++) k.box(i * .012, .052, .074, .0105, .042, .012, i ? lo : P, 'shell', { b: .003, rx: .3, rz: -i * .34 }); sides(s => { k.ball(s * .043, .004, .012, .028, lo, 'shell', { sx: .3, sy: .72, sz: 1.35, detail: 2, rx: -.12 }); for (let i = 0; i < 3; i++) k.ball(s * .046, -.003 - i * .002, .037 + i * .008, .009, lo, 'shell', { sx: .4, sz: 1.6, sy: .7 }); }); });
    kit(n, k => { k.rod([0, -.012, .012], [0, .026, -.082], .033, .0185, P, 'shell', { sides: 18 }); });
    kit(h, k => { k.ball(0, 0, 0, .0272, P, 'shell', { detail: 3 }); for (const [y, z, r] of [[.031, -.008, .0105], [.034, .006, .0125], [.028, .02, .0095]]) k.ball(0, y, z, r, RD, 'shell', { sx: .5 }); sides(s => k.ball(s * .006, -.03, -.021, .0085, RD, 'shell', { sx: .7, sy: 1.5 })); });
    const eyes = [-1, 1].map(s => { const e = grp(h, s * .0195, .0095, -.013); kit(e, k => { k.ball(0, 0, 0, .0105, 0xffffff, 'shell'); k.ball(s * .0052, .0012, -.0072, .0048, 0x15181d, 'dark'); }); return e; });
    const up = grp(h, 0, -.002, -.02), dn = grp(h, 0, -.007, -.02); kit(up, k => k.put(new THREE.ConeGeometry(.0135, .034, 12).rotateX(-Math.PI / 2).translate(0, 0, -.014).scale(1, .55, 1), OR, 'shell')); kit(dn, k => k.put(new THREE.ConeGeometry(.0112, .027, 12).rotateX(-Math.PI / 2).translate(0, 0, -.011).scale(1, .45, 1), tone(OR, .86), 'shell'));
    const core = lamp(h, new THREE.IcosahedronGeometry(.0072, 1), SHOT[0], 0, -.005, -.031), legs = [-1, 1].map(s => { const l = [grp(g, s * .04, -.018, .03)]; kit(l[0], k => k.rod([0, 0, 0], [0, -.044, 0], .0052, .0048, OR, 'shell', { sides: 10 })); l.push(grp(l[0], 0, -.044, 0)); kit(l[1], k => { k.rod([0, 0, 0], [0, -.04, 0], .0048, .0046, OR, 'shell', { sides: 10 }); for (const a of [-.5, 0, .5]) k.box(Math.sin(a) * .012, -.043, -Math.cos(a) * .012, .007, .006, .028, OR, 'shell', { b: .002, ry: -a }); }); return l; });
    const sw = { a: 0, v: 0 }; let was = null; return { g, tip: core, hold: { R: { at: [0, -.05, .012], rot: [.06, 0, 0], elbow: [.13, -.24, .33], under: .036, big: 1.1 }, L: null }, live(dt, f) {
      const k = Math.max(...f.kick), e = g.getWorldPosition(new THREE.Vector3()), push = was ? Math.max(-3, Math.min(3, (e.y - was.y) / Math.max(.004, dt) * 1.4 + (e.x - was.x) / Math.max(.004, dt) * 2)) : 0; was = e; sw.v += (-sw.a * 90 - sw.v * 5 + push * 30 + k * 60) * Math.min(.03, dt); sw.a = Math.max(-1.3, Math.min(1.3, sw.a + sw.v * Math.min(.03, dt)));
      legs.forEach((l, i) => { l[0].rotation.set(.1 + sw.a * (i ? 1 : .85), 0, (i ? 1 : -1) * (.5 + Math.abs(sw.v) * .02)); l[1].rotation.x = .25 - sw.a * .9 + sw.v * .03; }); b.scale.set(1 - k * .2, 1 - k * .24, 1 + k * .14); n.rotation.x = Math.sin(f.t * 2.2) * .05 + k * .32; h.rotation.set(-k * .5, Math.sin(f.t * .8) * .18 * (1 - k), Math.sin(f.t * 1.3) * .08); // squeeze it and the eyes pop
      up.rotation.x = .04 + k * .85; dn.rotation.x = -.04 - k * .75; core.scale.setScalar(.55 + k * 2.2); shine(core, SHOT[f.next], .1 + k * .6); eyes.forEach(o => o.scale.setScalar(1 + k * .85));
    } };
  }
};

// ---------- your hands on it ----------
const bare = (c, fat, o = {}) => ({ glove: c, tips: tone(c, 1.1), cuff: c, band: c, sleeve: c, fat, ...o }); // no gloves, no sleeves, all him
const SLEEVE = {
  writer: c => ({ glove: 0x26282b, tips: c.skin, cuff: tone(c.main, .8), band: tone(c.main, 1.3), sleeve: tone(c.main, 1.12), fat: 1.16 }),
  astro: c => ({ glove: 0x8b95a1, tips: 0x565f6b, cuff: STEEL, band: c.trim, sleeve: c.main, fat: 1.18 }),
  mech: c => ({ glove: 0xc58f4f, tips: 0x9a6b38, cuff: 0xe9e2d2, band: tone(c.main, .72), sleeve: c.main, fat: 1.02 }),
  welder: c => ({ glove: 0xd9a25a, tips: 0xc08a44, cuff: 0xd9a25a, band: 0x8a5a2c, sleeve: c.main, fat: 1.16, flare: 1.35 }),
  robot: c => ({ glove: 0x323944, tips: 0x9aa5b1, cuff: STEEL, band: 0x59f0d0, sleeve: c.main, fat: 1.0, hard: true }),
  dino: c => ({ glove: tone(c.main, .92), tips: 0xfffaf0, cuff: tone(c.main, .8), band: c.trim, sleeve: c.main, fat: 1.2, claws: true }),
  // the goofs: soft fat arms, most of them all one color
  nub: c => bare(c.main, 1.42, { band: tone(c.main, .78) }), pete: c => bare(c.main, 1.36, { band: tone(c.main, 1.3) }), floatie: c => bare(c.main, 1.36, { band: 0xf6c83e }), hugs: c => ({ ...bare(c.main, 1.44), spikes: 0xfff3cf }), detour: () => bare(0x3a3745, 1.34, { band: 0xf0762c }),
  lefty: c => bare(0xf3eee0, 1.26, { cuff: c.main, band: c.main }), moe: c => bare(c.main, 1.24, { glove: 0xffffff, tips: 0xffffff, cuff: tone(c.main, .86), shell: true }), plunk: c => bare(c.main, 1.34, { cuff: tone(c.main, .74), shell: true }), crumbs: c => bare(tone(c.main, 1.12), 1.4, { glove: tone(c.main, .84), tips: tone(c.main, .62), cuff: c.main, band: tone(c.main, .62) }),
  gil: () => ({ glove: 0x5b6675, tips: STEEL, cuff: 0x3a72c8, band: 0x59c7e8, sleeve: STEEL, fat: .96, hard: true }), spooks: c => ({ glove: 0xc68a5e, tips: tone(0xc68a5e, 1.12), cuff: tone(c.main, .84), band: tone(c.main, 1.6), sleeve: c.main, fat: 1.44, flare: 1.3 }), pail: c => ({ glove: 0xe7b48c, tips: tone(0xe7b48c, 1.12), cuff: tone(c.main, .78), band: 0xfffaf0, sleeve: c.main, fat: 1.34 })
};
export function makeArms(hold, look, main, skin) {
  const c = { main, trim: trimFor(main), skin }, st = SLEEVE[look](c), g = new THREE.Group(), cloth = st.hard || st.shell ? 'shell' : 'cloth';
  const arm = (h, s) => {
    const m = spot(...h.at, ...h.rot), W = new THREE.Vector3(), f = st.fat * (h.big || 1) ** .35, z = (h.big || 1), under = h.under;
    kit(g, k => {
      const put = (x, y, zz, w, hh, d, col, mat = cloth, o = {}) => k.put(shaved(w * f, hh * f, d * f, Math.min(w, hh, d) * .27 * f), col, mat, m.clone().multiply(spot(x * s, y, zz, o.rx, (o.ry || 0) * s, (o.rz || 0) * s)));
      if (under) { // from below, with the fingers up one side and the thumb up the other
        put(0, -.012, .002, .06, .026, .07, st.glove); for (let i = 0; i < 4; i++) { put(-(under + .008), .006, .028 - i * .0185, .015, .036, .0165, st.glove, cloth, { rz: -.12 }); put(-(under + .004), .025, .028 - i * .0185, .015, .014, .0155, st.tips, cloth, { rz: -.5 }); } put(under + .006, .006, .012, .017, .034, .021, st.glove, cloth, { rz: .2 }); put(under + .002, .024, .006, .016, .015, .019, st.tips, cloth, { rz: .5 });
        W.set(0, -.03, .03).applyMatrix4(m);
      } else { // a fist around a handle that runs up and down
        put(.004, 0, .024 * z, .044 * z ** .5, .078, .026, st.glove); for (let i = 0; i < 4; i++) { const y = .029 - i * .0192; put(.024 * z, y, -.004, .016, .0168, .046 * z ** .5, st.glove); put(.004 * z, y, -.0265 * z, .042 * z ** .6, .0168, .0165, st.tips); if (st.claws && i % 2 === 0) put(-.018 * z, y, -.03 * z, .009, .008, .016, 0xfffaf0, 'shell', { rx: .3 }); }
        put(-.022 * z, .031, .008, .0165, .019, .044, st.glove, cloth, { rx: -.22 }); put(-.0205 * z, .037, -.018, .0155, .0165, .02, st.tips, cloth, { rx: -.3 }); W.set(.006 * s, -.034, .036 * z).applyMatrix4(m);
      }
      const E = V(h.elbow), d = E.clone().sub(W).normalize(), at = q => W.clone().addScaledVector(d, q).toArray(), r = .05 * f;
      k.limb(at(-.004), at(.03), r * 1.0, r * 1.0, 1.04, st.glove, cloth); k.limb(at(.022), at(.05), r * 1.2 * (st.flare || 1), r * 1.2 * (st.flare || 1), st.flare ? .82 : 1, st.cuff, st.cuff === STEEL ? 'metal' : cloth); k.limb(at(.047), at(.32), r * 1.16, r * 1.16, 1.0 / 1.28, st.sleeve, cloth); k.hoop(at(.085), at(.1), r * 1.28, st.band, st.hard ? 'glow' : cloth); if (look === 'astro' || look === 'robot') k.hoop(at(.15), at(.165), r * 1.36, STEEL, 'metal');
      if (look === 'dino') for (let i = 0; i < 3; i++) k.put(new THREE.ConeGeometry(.011, .026, 4), c.trim, 'cloth', new THREE.Matrix4().setPosition(...at(.12 + i * .05)).multiply(spot(0, r * .72, 0)), true);
      if (st.spikes) for (let i = 0; i < 26; i++) { const a = i * 2.4, q = new THREE.Vector3(Math.cos(a), Math.sin(a) + .5, 0).normalize(), o = V(at(.07 + i * .0085)).addScaledVector(q, r * (1.1 - i * .009)); k.rod(o.toArray(), o.clone().addScaledVector(q, .02).toArray(), .0016, .0003, st.spikes, 'shell', { sides: 4 }); }
    });
  };
  arm(hold.R, 1); if (hold.L) arm(hold.L, -1); return g;
}
export const makeGun = (id, paint) => BUILD[id](paint);
export const trimFor = main => { const c = new THREE.Color(main), l = .3 * c.r + .59 * c.g + .11 * c.b; return main === 0xe8e7e2 ? 0xf08a2c : l > .38 ? 0xfffaf0 : 0xf6c83e; };

// ---------- you, as seen through a portal. Boxes, like everyone else in here. Feet at 0, facing -z ----------
const G1 = 0x9aa4af, G2 = 0x565f6b, WT = 0xfffaf0, DK = 0x211d1b, BROWN = 0x6b4a34;
const DRESS = {
  writer(b, A, T, SK) { // hood up, headphones on, paint on everything
    const M = tone(A, 1.12), D = tone(A, .74), SH = tone(SK, .84), JN = 0x35507d, JD = 0x283e63, BG = 0x6b7a3c;
    bit(b.chest, [[0, .3, 0, .5, .52, .3, M], [0, .52, 0, .56, .12, .26, M], [0, .06, 0, .52, .07, .32, D], [0, .2, -.155, .3, .15, .03, D], [0, .36, -.153, .014, .36, .008, 0x9aa5b1], ...mir([[.05, .44, -.158, .014, .13, .014, 0xf4f1e6]]), [0, .31, .22, .4, .46, .18, BG], [0, .2, .315, .28, .18, .03, tone(BG, .75)], [-.12, .58, .23, .07, .13, .07, SHOT[0]], [.02, .59, .24, .07, .14, .07, SHOT[1]], [.14, .56, .22, .07, .11, .07, 0x59c7e8], ...mir([[.17, .4, -.14, .05, .3, .03, tone(BG, .75)]]), [-.13, .5, -.156, .05, .04, .01, SHOT[0]], [.16, .28, -.156, .035, .06, .01, SHOT[1]]]);
    bit(b.head, [[0, .17, -.01, .29, .3, .26, SK], ...mir([[.07, .19, -.143, .05, .07, .012, DK], [.07, .25, -.143, .08, .018, .014, 0x4b3324]]), [0, .14, -.16, .055, .06, .04, SH], [0, .075, -.143, .1, .018, .012, 0x9a4b3b], [0, .21, .06, .37, .4, .25, M], [0, .39, -.03, .34, .08, .26, M], ...mir([[.165, .2, -.06, .045, .34, .2, M], [.2, .2, .0, .05, .13, .13, DARK], [.226, .2, .0, .012, .08, .08, SHOT[1]]]), [0, .435, .0, .42, .03, .05, DARK], ...mir([[.2, .32, .0, .03, .22, .05, DARK]]), [0, .35, -.21, .26, .025, .13, 0x22262a], [0, .02, -.03, .3, .07, .24, D]]);
    b.arms.forEach(([a, f], i) => { bit(a, [[0, -.12, 0, .17, .29, .19, M], [0, -.04, 0, .175, .02, .195, D]]); bit(f, [[0, -.1, 0, .16, .21, .175, M], [0, -.21, 0, .145, .04, .16, D], [0, -.28, 0, .125, .1, .14, 0x26282b], [0, -.335, -.01, .115, .035, .12, SK], [.0, -.29, -.074, .06, .05, .006, SHOT[i]]]); });
    b.legs.forEach(([a, f], i) => { bit(a, [[0, -.17, 0, .205, .36, .24, JN], [i ? .04 : -.05, -.2, -.122, .05, .06, .006, SHOT[i]]]); bit(f, [[0, -.13, 0, .2, .28, .23, JN], [0, -.26, 0, .21, .035, .24, JD], [0, -.315, -.03, .195, .1, .31, 0xf4f1e6], [0, -.372, -.03, .205, .035, .33, 0xe0344f], [0, -.3, -.16, .12, .05, .06, 0xffffff]]); });
  },
  astro(b, A, T) {
    bit(b.chest, [[0, .3, 0, .5, .5, .3, A], [0, .5, 0, .57, .15, .27, A], [0, .3, 0, .53, .3, .24, A], [0, .055, 0, .47, .1, .29, G2], [0, .055, -.15, .12, .07, .02, STEEL], [0, .3, -.17, .3, .19, .06, 0xd5dae0], [-.085, .335, -.205, .055, .055, .02, SHOT[0]], [0, .335, -.205, .055, .055, .02, SHOT[1]], [.085, .335, -.205, .055, .055, .02, 0x59c7e8], [0, .255, -.205, .2, .03, .012, G2], [0, .31, .24, .43, .54, .2, 0xd5dae0], [0, .31, .345, .3, .4, .02, G1], [0, .57, .24, .3, .05, .16, G1], [-.1, .52, .355, .06, .06, .02, SHOT[0]], [.1, .52, .355, .06, .06, .02, SHOT[1]], ...mir([[.24, .2, .2, .06, .2, .12, G2], [.2, .4, .0, .06, .34, .315, T]]), [0, .585, 0, .31, .06, .29, STEEL]]);
    bit(b.head, [[0, .22, 0, .43, .34, .42, A], [0, .22, 0, .37, .42, .36, A], [0, .22, 0, .48, .25, .33, A], [0, .22, .01, .36, .3, .46, A], [0, .22, -.2, .4, .29, .05, G2], [0, .22, -.215, .35, .24, .05, 0x18233f], [-.09, .275, -.242, .1, .055, .006, 0x9fd4ff], [-.012, .275, -.242, .03, .055, .006, 0x9fd4ff], [.1, .165, -.242, .07, .03, .006, 0x3c5a94], ...mir([[.245, .21, .0, .04, .17, .17, G1], [.27, .21, 0, .02, .1, .1, T]]), [.19, .41, -.06, .08, .07, .13, G1], [.19, .41, -.13, .055, .045, .012, 0xfff3c4], [0, .43, .02, .06, .02, .3, T]]);
    b.arms.forEach(([a, f]) => { bit(a, [[0, -.12, 0, .16, .28, .18, A], [0, -.05, 0, .17, .06, .19, T], [0, -.255, 0, .165, .05, .185, G2]]); bit(f, [[0, -.11, 0, .15, .2, .165, A], [0, -.215, 0, .165, .05, .18, STEEL], [0, -.29, 0, .135, .12, .15, G1]]); });
    b.legs.forEach(([a, f]) => { bit(a, [[0, -.15, 0, .205, .33, .24, A], [0, -.335, 0, .215, .06, .25, G2]]); bit(f, [[0, -.13, 0, .195, .24, .225, A], [0, -.06, 0, .2, .04, .235, T], [0, -.29, -.03, .215, .17, .32, G1], [0, -.372, -.03, .23, .04, .34, G2]]); });
  },
  mech(b, A, T, SK) {
    const D = tone(A, .74), SH = tone(SK, .84), HR = 0x4b3324;
    bit(b.chest, [[0, .3, 0, .46, .52, .27, A], [0, .52, 0, .53, .11, .24, A], [0, .3, -.139, .022, .46, .01, 0xd9dde2], [-.115, .42, -.14, .13, .055, .012, 0xf6e3bd], [-.115, .42, -.147, .09, .02, .004, 0xc23b52], [.115, .39, -.14, .13, .12, .014, D], [.13, .455, -.147, .015, .07, .012, SHOT[0]], [.095, .45, -.147, .015, .06, .012, 0xc23b52], [0, .05, 0, .49, .09, .3, BROWN], [0, .05, -.152, .08, .07, .015, STEEL], [.255, -.01, -.03, .07, .17, .16, BROWN], [.262, .1, -.05, .03, .1, .035, STEEL], [.262, .12, .0, .03, .13, .03, 0xc23b52], [-.255, .0, .02, .05, .15, .12, BROWN], [-.13, -.06, .15, .11, .2, .025, 0xd9412f], [0, .555, -.01, .25, .05, .23, D]]);
    bit(b.head, [[0, .17, 0, .31, .32, .3, SK], [0, .2, .09, .33, .24, .15, HR], ...mir([[.16, .17, .0, .03, .08, .07, SK], [.07, .19, -.153, .05, .07, .012, DK], [.07, .245, -.153, .075, .02, .014, HR]]), [0, .14, -.17, .055, .06, .04, SH], [0, .075, -.153, .16, .035, .02, HR], [0, .345, .01, .345, .11, .335, T === WT ? 0xf2efe6 : T], [0, .3, -.23, .29, .03, .16, D], [0, .36, -.162, .1, .06, .01, A], [0, .405, .01, .05, .02, .05, D]]);
    b.arms.forEach(([a, f]) => { bit(a, [[0, -.12, 0, .145, .28, .165, A], [0, -.25, 0, .16, .06, .18, D]]); bit(f, [[0, -.1, 0, .11, .2, .12, SK], [0, -.215, 0, .135, .06, .145, 0xe9e2d2], [0, -.29, 0, .125, .12, .14, 0xc58f4f]]); });
    b.legs.forEach(([a, f]) => { bit(a, [[0, -.17, 0, .195, .36, .23, A], [0, -.33, -.112, .13, .1, .012, D]]); bit(f, [[0, -.12, 0, .19, .26, .22, A], [0, -.235, 0, .2, .04, .23, D], [0, -.3, -.025, .195, .13, .3, 0x5a3d28], [0, -.372, -.03, .21, .036, .33, DK]]); });
  },
  welder(b, A) {
    const D = tone(A, .74), TN = 0xd9a25a, ST = 0xf0c46a, HD = 0x2b3038;
    bit(b.chest, [[0, .3, 0, .48, .52, .28, A], [0, .52, 0, .56, .12, .25, A], [0, .2, -.15, .36, .62, .025, D], [0, .5, -.166, .3, .012, .006, ST], [0, .1, -.166, .34, .012, .006, ST], ...mir([[.165, .2, -.166, .01, .6, .006, ST], [.12, .54, -.1, .05, .1, .15, D]]), [0, .57, -.02, .3, .09, .27, 0xd9412f], [0, .5, -.17, .12, .1, .02, 0xd9412f], [0, .05, 0, .5, .07, .3, BROWN], [0, .42, .145, .3, .012, .006, ST], [.0, .2, .145, .012, .44, .006, ST]]);
    bit(b.head, [[0, .22, -.01, .39, .42, .34, HD], [0, .22, -.02, .43, .3, .28, HD], [0, .39, .02, .3, .1, .3, HD], [0, .18, -.2, .35, .4, .06, tone(HD, 1.12)], [0, .01, -.16, .26, .1, .1, HD], [0, .25, -.238, .27, .12, .02, 0x14171c], [0, .25, -.25, .22, .075, .012, 0x2f9e58], [-.055, .262, -.258, .07, .03, .004, 0xb5ffcb], ...mir([[.225, .23, .03, .04, .11, .11, STEEL], [.25, .23, .03, .02, .05, .05, G2], [.1, .09, -.232, .05, .14, .008, 0xf08a2c], [.06, .06, -.234, .035, .1, .008, 0xf6c83e]]), [0, .22, .17, .3, .06, .04, G2]]);
    b.arms.forEach(([a, f]) => { bit(a, [[0, -.12, 0, .165, .29, .185, A], [0, -.16, 0, .17, .012, .19, ST]]); bit(f, [[0, -.05, 0, .15, .12, .165, A], [0, -.16, 0, .195, .14, .205, TN], [0, -.095, 0, .205, .02, .215, ST], [0, -.285, 0, .14, .13, .155, TN]]); });
    b.legs.forEach(([a, f]) => { bit(a, [[0, -.17, 0, .2, .36, .23, 0x35507d]]); bit(f, [[0, -.12, 0, .19, .26, .22, 0x35507d], [0, -.29, -.03, .21, .17, .32, 0x3a2b22], [0, -.33, -.17, .19, .07, .05, STEEL], [0, -.372, -.03, .225, .04, .34, DK]]); });
  },
  robot(b, A, T) {
    const D = tone(A, .72), CY = 0x59f0d0, K = 0x2a313b;
    bit(b.chest, [[0, .32, 0, .47, .44, .3, A], [0, .32, 0, .41, .5, .25, A], [0, .35, -.16, .35, .27, .03, D], [0, .35, -.178, .17, .17, .015, K], [0, .35, -.188, .12, .12, .01, CY], [0, .35, -.194, .05, .05, .01, WT], [0, .13, -.155, .27, .022, .012, K], [0, .17, -.155, .27, .022, .012, K], [0, .03, 0, .27, .12, .2, K], [0, .34, .17, .3, .3, .06, D], ...mir([[.27, .46, 0, .13, .17, .19, K], [.07, .4, .205, .05, .1, .02, CY], [.19, .51, -.13, .03, .03, .06, STEEL]]), [0, .57, 0, .16, .08, .16, K]]);
    const h = b.head, eyes = [-1, 1].map(s => bit(h, [[0, 0, 0, .075, .1, .012, SHOT[s < 0 ? 0 : 1]]], s * .075, .22, -.192)); bit(h, [[0, .21, 0, .4, .32, .33, A], [0, .21, 0, .34, .38, .29, A], [0, .21, -.17, .35, .24, .02, 0x10161d], [0, .125, -.186, .13, .02, .01, CY], ...mir([[.215, .21, 0, .04, .13, .13, D], [.24, .21, 0, .02, .06, .06, STEEL]]), [.11, .44, .02, .02, .12, .02, K]]); const bulb = bit(h, [[0, 0, 0, .065, .065, .065, 0xff5a4a]], .11, .52, .02);
    b.arms.forEach(([a, f]) => { bit(a, [[0, -.13, 0, .11, .26, .12, K], [0, -.12, 0, .13, .1, .14, A], [0, -.265, 0, .15, .1, .15, D]]); bit(f, [[0, -.11, 0, .155, .2, .17, A], [0, -.11, -.09, .07, .12, .01, CY], [0, -.225, 0, .1, .04, .11, K], [0, -.29, 0, .13, .11, .13, D]]); });
    b.legs.forEach(([a, f]) => { bit(a, [[0, -.16, 0, .13, .33, .14, K], [0, -.14, 0, .165, .16, .18, A], [0, -.345, 0, .17, .09, .18, D]]); bit(f, [[0, -.14, 0, .2, .27, .22, A], [0, -.14, -.115, .1, .16, .012, D], [0, -.32, -.045, .235, .13, .36, D], [0, -.376, -.045, .24, .028, .37, K]]); });
    return t => { const blink = (t % 3.4) < .12 ? .1 : 1; eyes.forEach(e => { e.scale.y = blink; }); bulb.visible = t % 1.1 < .6; };
  },
  dino(b, A, T, SK) {
    const D = tone(A, .8), L = tone(A, 1.5), SH = tone(SK, .84);
    bit(b.chest, [[0, .28, 0, .5, .54, .36, A], [0, .5, 0, .54, .14, .27, A], [0, .25, -.185, .34, .5, .02, L], [0, .36, -.197, .3, .012, .006, D], [0, .25, -.197, .32, .012, .006, D], [0, .14, -.197, .32, .012, .006, D], [0, .52, .19, .05, .11, .1, T], [0, .37, .205, .05, .12, .12, T], [0, .21, .215, .05, .12, .12, T]]);
    bit(b.head, [[0, .24, .03, .45, .42, .4, A], [0, .24, .05, .4, .48, .34, A], [0, .13, -.165, .29, .26, .04, SK], ...mir([[.07, .165, -.19, .045, .065, .012, DK], [.07, .21, -.19, .07, .018, .012, 0x4b3324], [.16, .13, -.17, .04, .3, .07, D], [.13, .49, -.1, .11, .11, .12, WT], [.13, .49, -.165, .045, .07, .012, DK], [.1, .37, -.422, .035, .025, .012, D]]), [0, .11, -.195, .05, .05, .03, SH], [0, .055, -.188, .1, .022, .012, 0x9a4b3b], [0, .355, -.24, .38, .13, .35, A], [0, -.005, -.17, .33, .05, .1, A], ...[-2, -1, 0, 1, 2].map(i => [i * .073, .272, -.385, .042, .05, .032, WT]), ...mir([[.172, .272, -.3, .032, .05, .042, WT], [.172, .272, -.22, .032, .05, .042, WT]]), [0, .5, .1, .05, .1, .11, T], [0, .42, .24, .05, .11, .1, T], [0, .27, .26, .05, .11, .09, T]]);
    b.arms.forEach(([a, f]) => { bit(a, [[0, -.12, 0, .175, .29, .2, A]]); bit(f, [[0, -.1, 0, .17, .22, .19, A], [0, -.27, 0, .165, .15, .18, D], ...[-.05, 0, .05].map(x => [x, -.355, -.05, .035, .05, .035, WT])]); });
    b.legs.forEach(([a, f]) => { bit(a, [[0, -.16, 0, .23, .36, .27, A]]); bit(f, [[0, -.13, 0, .22, .27, .25, A], [0, -.31, -.04, .25, .15, .36, D], ...[-.07, 0, .07].map(x => [x, -.35, -.235, .05, .06, .06, WT])]); });
    const tail = []; let at = grp(b.hips, 0, .07, .16); [[.25, .2, .2], [.21, .17, .2], [.16, .13, .2], [.11, .09, .2], [.07, .06, .16]].forEach(([w, h, l], i) => { bit(at, [[0, 0, l / 2, w, h, l + .02, A], [0, h / 2 + .03, l / 2, .04, .08, .09, T]]); tail.push(at); at = grp(at, 0, 0, l - .01); });
    return (t, go, air) => tail.forEach((o, i) => { o.rotation.y = Math.sin(t * (2 + go * 7 + air * 6) - i * .7) * (.1 + go * .1 + air * .12); o.rotation.x = -(.02 + .1 * i) * (1 - air) + (i ? .1 : .5) * air + (i ? 0 : .34); });
  }
};
// small box versions of the guns, for when you're seen from across the room
export const MINI = {
  cans: P => [...[-1, 1].map((x, i) => [x * .034, .06, -.07, .058, .12, .058, SHOT[i]]), ...mir([[.034, .125, -.07, .034, .02, .034, 0xc3c8cc]]), [0, .142, -.075, .1, .012, .055, P], [0, .0, -.03, .11, .016, .12, 0x222427], [0, -.05, .035, .04, .1, .05, 0x222427]],
  halo: P => [[0, .01, -.06, .07, .06, .24, P], [0, -.02, -.06, .05, .04, .22, DARK], [0, .01, -.2, .03, .03, .07, STEEL], [-.075, .01, -.23, .022, .12, .022, SHOT[0]], [.075, .01, -.23, .022, .12, .022, SHOT[1]], [0, .08, -.23, .13, .022, .022, STEEL], [0, -.06, -.23, .13, .022, .022, STEEL]],
  torch: P => [[0, 0, .0, .05, .05, .2, DARK], [0, 0, -.03, .058, .058, .04, P], [0, .01, -.14, .026, .026, .13, STEEL], [0, -.02, -.22, .045, .05, .06, 0xe39a63], [-.022, .045, .02, .035, .035, .1, SHOT[0]], [.022, .045, .02, .035, .035, .1, SHOT[1]]],
  twin: P => [[0, 0, 0, .12, .08, .17, P], [-.03, .005, -.16, .045, .045, .18, SHOT[0]], [.03, .005, -.16, .045, .045, .18, SHOT[1]], [-.03, .005, -.26, .055, .055, .04, STEEL], [.03, .005, -.26, .055, .055, .04, STEEL], [0, -.03, -.08, .08, .03, .24, DARK]],
  zapper: P => [[0, 0, 0, .1, .1, .14, P], [0, .06, .05, .012, .06, .08, P], [0, 0, -.13, .025, .025, .16, STEEL], [0, 0, -.1, .07, .07, .014, SHOT[0]], [0, 0, -.14, .055, .055, .014, SHOT[1]], [0, 0, -.22, .04, .04, .04, 0xfff3c4]],
  plunger: P => [[0,0,0,.1,.1,.15,P],[0,-.07,.03,.04,.1,.04,DARK],[0,0,-.14,.03,.03,.18,0xe0a65d],[0,0,-.24,.13,.13,.06,0xce332b]],
  chicken: P => [[0, 0, .02, .1, .1, .16, P], [0, .03, -.1, .055, .055, .12, P], [0, .06, -.18, .07, .07, .07, P], [0, .11, -.18, .02, .04, .06, 0xdb3a34], [0, .05, -.23, .035, .025, .05, 0xf28a2a], [-.03, -.09, .08, .016, .12, .016, 0xf28a2a], [.03, -.09, .08, .016, .12, .016, 0xf28a2a], [0, .03, .11, .05, .07, .05, P]]
};
const TWO = { halo: 1, twin: 1 }, THIGH = .35, SHIN = .39;
export function makeBody(look, main, skin, gun, paint) {
  const g = new THREE.Group(), hips = grp(g, 0, .74, 0), chest = grp(hips), head = grp(chest, 0, .57, 0), limb = (to, x, y, l) => { const a = grp(to, x, y, 0), f = grp(a, 0, -l, 0); a.rotation.order = 'YXZ'; return [a, f]; }, arms = [-1, 1].map(s => limb(chest, s * .315, .5, .265)), legs = [-1, 1].map(s => limb(hips, s * .125, 0, THIGH));
  const extra = DRESS[look]({ hips, chest, head, arms, legs }, main, trimFor(main), skin), hand = grp(arms[1][1], 0, -.3, -.02), mini = bit(hand, MINI[gun](paint), 0, 0, 0), two = TWO[gun]; hand.rotation.order = 'YXZ';
  // st: walk (distance), go (0 to 1), air (0 to 1), pitch, t, h (eye height above the feet). Returns how far the feet are below the eyes
  return { g, hand, mini, head, live({ walk = 0, go = 0, air = 0, pitch = 0, t = 0, h = 1.6 }) {
    const H = Math.max(1.02, Math.min(1.6, h)), L = Math.max(.16, .74 - (1.6 - H)), cs = q => Math.acos(Math.max(-1, Math.min(1, q))), a0 = cs((L * L + THIGH * THIGH - SHIN * SHIN) / (2 * L * THIGH)), b0 = cs((L * L + SHIN * SHIN - THIGH * THIGH) / (2 * L * SHIN)), f = walk * 3.2, ground = 1 - air, bob = Math.abs(Math.cos(f)) * .035 * go * ground;
    hips.position.y = L + bob; chest.rotation.set(-.06 * go - .1 * air, Math.sin(f) * .07 * go, 0); chest.scale.y = 1 + Math.sin(t * 1.9) * .006; head.rotation.set(pitch * .75 + .06 * go, 0, Math.sin(t * .7) * .02);
    legs.forEach(([a, k], i) => { const s = i ? -1 : 1, w = Math.sin(f) * s, kick = Math.sin(t * 5.2 + i * Math.PI) * .32 * air; a.rotation.set(a0 + w * .62 * go * ground + kick + .16 * air, 0, (i ? 1 : -1) * .1 * air); k.rotation.x = -(a0 + b0) - Math.max(0, -Math.cos(f) * s) * .95 * go * ground - (.45 + kick * .5) * air; });
    const up = pitch * .85, hold = .62 + up * .9; arms[1][0].rotation.set(hold, .12, 0); arms[1][1].rotation.x = .95; hand.rotation.set(-(hold + .95) + pitch + .02, -.12, 0);
    if (two) { arms[0][0].rotation.set(hold + .12, -.62, 0); arms[0][1].rotation.x = .82; } else { arms[0][0].rotation.set((-Math.sin(f) * .62 * go + .06) * ground + (2.2 + Math.sin(t * 7) * .4) * air, 0, -.09 - .5 * air); arms[0][1].rotation.x = .22 + .35 * go + .3 * air; }
    extra?.(t, go, air); return H;
  } };
}
