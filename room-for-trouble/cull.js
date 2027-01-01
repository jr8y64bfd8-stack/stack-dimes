// Room for Trouble: leaves out whatever can't be seen. A door is another look at the whole place, so with two of them up
// that saves more work than anything else in here.
//
// What can be seen gets drawn in as few goes as possible. Everything made of the same stuff lies behind each other in one long shape (a pack),
// and a look only draws the stretches of it that matter, all at once. The pieces themselves never get drawn, they just know if they can be seen.
import * as THREE from 'three';

// Soft shadows look at five spots around each pixel, turned a bit differently every time. three.js turns them one by one, with a sine and a
// cosine each. Turning all five at once is the same picture
export function quickShadows() {
  const C = THREE.ShaderChunk, was = C.shadowmap_pars_fragment, line = /(float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;)/; if (!line.test(was) || !was.includes('vogelDiskSample( 4, 5, phi ) * radius')) return console.warn('three.js words this differently now: soft shadows');
  C.shadowmap_pars_fragment = was.replace(line, '$1 float cs = cos( phi ) * radius, sn = sin( phi ) * radius; mat2 turn = mat2( cs, sn, - sn, cs );').replace(/vogelDiskSample\( (\d), 5, phi \) \* radius/g, (_, i) => { const r = Math.sqrt((+i + .5) / 5), a = i * 2.399963229728653; return `turn * vec2( ${(r * Math.cos(a)).toFixed(6)}, ${(r * Math.sin(a)).toFixed(6)} )`; });
}

// cuts one big shape into pieces that lie close together. A piece bigger than `smallest` (meters) has no more than this many triangles. Corners that are the same get shared
// (small pieces are good: they all get drawn in one go anyway, and less of what you can't see comes along)
export function inPieces(g, most = 400, smallest = 1.5) {
  const P = g.attributes.position.array, T = P.length / 9, mid = new Float32Array(T * 3); for (let t = 0; t < T; t++) for (let i = 0; i < 3; i++) mid[t * 3 + i] = (P[t * 9 + i] + P[t * 9 + 3 + i] + P[t * 9 + 6 + i]) / 3;
  const out = [], cut = list => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], sum = [0, 0, 0]; for (let k = 0; k < list.length; k++) for (let i = 0; i < 3; i++) { const v = mid[list[k] * 3 + i]; sum[i] += v; if (v < lo[i]) lo[i] = v; if (v > hi[i]) hi[i] = v; } const w = lo.map((v, i) => hi[i] - v), ax = w.indexOf(Math.max(...w)), at = sum[ax] / list.length;
    if (list.length <= most || w[ax] < smallest) return out.push(weld(g, list)); const one = new Uint32Array(list.length); let a = 0, b = list.length; for (let k = 0; k < list.length; k++) if (mid[list[k] * 3 + ax] < at) one[a++] = list[k]; else one[--b] = list[k]; cut(one.subarray(0, a)); cut(one.subarray(a)); }; // (in two along the longest side)
  cut(Uint32Array.from({ length: T }, (_, i) => i)); return out;
}
function weld(g, list) {
  const names = Object.keys(g.attributes), src = names.map(n => g.attributes[n]), wide = src.reduce((a, s) => a + s.itemSize, 0), N = list.length * 3, all = new Float32Array((N + 1) * wide), raw = new Int32Array(all.buffer), index = N > 65535 ? new Uint32Array(N) : new Uint16Array(N), size = 1 << Math.ceil(Math.log2(N * 1.6)), slots = new Int32Array(size).fill(-1); let n = 0;
  for (let k = 0; k < N; k++) { // every corner is written at the end of the list, and only stays there if it's a new one
    const v = list[k / 3 | 0] * 3 + k % 3, mine = n * wide; let o = mine, h = 0; for (let j = 0; j < src.length; j++) { const { array, itemSize } = src[j]; for (let i = v * itemSize, e = i + itemSize; i < e; i++) { all[o] = array[i] + 0; h = Math.imul(h ^ raw[o++], 0x9e3779b1); h ^= h >>> 15; } }
    let at = h & size - 1; for (;;) { const q = slots[at]; if (q < 0) { slots[at] = index[k] = n++; break; } let i = 0; for (const a = q * wide; i < wide && raw[a + i] === raw[mine + i]; i++); if (i === wide) { index[k] = q; break; } at = at + 1 & size - 1; }
  }
  const out = new THREE.BufferGeometry(); let o = 0; for (let j = 0; j < names.length; j++) { const s = src[j].itemSize, a = new src[j].array.constructor(n * s); for (let i = 0; i < n; i++) for (let q = 0; q < s; q++) a[i * s + q] = all[i * wide + o + q]; o += s; out.setAttribute(names[j], new THREE.BufferAttribute(a, s, src[j].normalized)); }
  out.setIndex(new THREE.BufferAttribute(index, 1)); out.computeBoundingSphere(); return out;
}

// the stretches for the draw that's about to happen: where each one starts (in bytes) and how many corners it has
let many = null;
export function drawPacks(R) { // once, for a new renderer
  const gl = R.getContext(), all = gl.getExtension('WEBGL_multi_draw'), one = gl.drawElements.bind(gl);
  gl.drawElements = (mode, count, type, at) => { if (!many) return one(mode, count, type, at); const { n, starts, counts } = many; if (all && n > 1) all.multiDrawElementsWEBGL(mode, counts, 0, type, starts, 0, n); else for (let i = 0; i < n; i++) one(mode, counts[i], type, starts[i]); };
}
const stretch = n => ({ n: 0, sum: 0, starts: new Int32Array(n), counts: new Int32Array(n) }), none = q => { q.n = q.sum = 0; }, more = (q, h) => { const at = h.at * h.bytes, k = q.n - 1; if (k >= 0 && q.starts[k] + q.counts[k] * h.bytes === at) q.counts[k] += h.many; else { q.starts[q.n] = at; q.counts[q.n++] = h.many; } q.sum += h.many; };

// keeps a list of things that stand still, and hides the ones outside the opening you look through
const VP = new THREE.Matrix4(), PL = new Float64Array(24), SH = new THREE.Frustum(); // PL: up to six planes to be on the right side of, four numbers each
let planes = 0; // how many numbers of PL are in use. The first sixteen are the sides of the opening
// Is any of this ball inside the opening? sky: it's endlessly far away, so only the sides count
export function seen(x, y, z, r, sky) {
  for (let i = 0, n = sky ? 16 : planes; i < n; i += 4) if (PL[i] * x + PL[i + 1] * y + PL[i + 2] * z + PL[i + 3] < -r) return false;
  return true;
}
// The shapes that aren't in a pack: props, gum, planets. three.js leaves out what's beside the screen, but a look
// through a door is a small part of the screen. Call find once a picture, then hide and show around every look.
export class Loose {
  constructor() { this.list = []; this.gone = []; this.at = new THREE.Vector3(); }
  find(o, sky, far = o === sky) {
    if (!o.visible) return;
    if (o.isMesh || o.isPoints) {
      const whole = o.isInstancedMesh || Object.hasOwn(o, 'onBeforeRender'), paper = far && (o.renderOrder < 12); // (a pack picks its own, and the night itself is everywhere)
      if (!whole && !paper && (far || o.frustumCulled)) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); this.list.push(o, far); }
    }
    for (let i = 0, l = o.children; i < l.length; i++) this.find(l[i], sky, far || l[i] === sky);
  }
  start(scene, sky) { this.list.length = 0; this.find(scene, sky); }
  hide(cam) {
    const e = cam.matrixWorld.elements, v = this.at;
    for (let i = 0; i < this.list.length; i += 2) {
      const o = this.list[i], far = this.list[i + 1], b = o.geometry.boundingSphere; if (!o.visible) continue;
      v.copy(b.center).applyMatrix4(o.matrixWorld); const r = b.radius * o.matrixWorld.getMaxScaleOnAxis() * 1.05 + .02;
      if (!seen(v.x + (far ? e[12] : 0), v.y + (far ? e[13] : 0), v.z + (far ? e[14] : 0), r, far)) { o.visible = false; this.gone.push(o); }
    }
  }
  show() { for (let i = 0; i < this.gone.length; i++) this.gone[i].visible = true; this.gone.length = 0; }
}

export class Culler {
  constructor() { this.list = []; this.packs = []; }
  // puts the pieces behind each other. put: hangs a shape up, given what it's made of and how it wants to be drawn
  pack(put) {
    const bins = new Map(); for (const h of this.list) { const m = h.m, k = [(h.two || [m.material]).map(q => q.id), m.renderOrder, m.receiveShadow, m.castShadow, h.max < 1e8, Object.keys(m.geometry.attributes)].join('|'); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(h); }
    for (const list of bins.values()) {
      const { m, two, max } = list[0], src = m.geometry.attributes, corners = list.reduce((a, h) => a + h.m.geometry.attributes.position.count, 0), even = n => n + n % 2 * 3, total = list.reduce((a, h) => a + even(h.m.geometry.index.count), 0), g = new THREE.BufferGeometry(), index = new (corners > 65535 ? Uint32Array : Uint16Array)(total); let v = 0, i = 0;
      for (const n in src) g.setAttribute(n, new THREE.BufferAttribute(new src[n].array.constructor(corners * src[n].itemSize), src[n].itemSize, src[n].normalized)); g.setIndex(new THREE.BufferAttribute(index, 1));
      for (const h of list) { const q = h.m.geometry, X = q.index.array, c = q.attributes.position.count; for (const n in src) { const to = g.attributes[n].array, s = src[n].itemSize; to.set(q.attributes[n].array, v * s); q.attributes[n].array = to.subarray(v * s, (v + c) * s); } for (let k = 0; k < X.length; k++) index[i + k] = X[k] + v; const all = even(X.length); index.fill(v, i + X.length, i + all); h.at = i; h.many = all; h.bytes = index.BYTES_PER_ELEMENT; v += c; i += all; } // (from here on a piece only borrows its corners from the pack. An odd one gets one more triangle, too flat to see: stretches have to start at a whole four bytes, or an iPhone makes its own copy of the list)
      g.computeBoundingSphere(); const packs = (two || [m.material]).map((mat, k) => {
        const mesh = put(g, mat, { renderOrder: two ? 1 - k : m.renderOrder, receiveShadow: m.receiveShadow, castShadow: m.castShadow }), p = { mesh, now: stretch(list.length), far: max > 1e8 }, use = q => { g.setDrawRange(0, q.sum); many = q; }, off = () => { many = null; }; mesh.onBeforeRender = () => use(p.now); mesh.onAfterRender = off;
        if (m.castShadow) { const cast = stretch(list.length); mesh.onBeforeShadow = (R, o, cam, sun) => { none(cast); SH.setFromProjectionMatrix(VP.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse)); for (const h of list) if (SH.intersectsSphere(h.m.geometry.boundingSphere)) more(cast, h); use(cast); }; mesh.onAfterShadow = off; } return p; });
      for (const h of list) h.packs = packs; this.packs.push(...packs);
    }
    this.all();
  }
  // max: from how far away it isn't worth drawing anymore. two: what it's made of [with a door near it, without]
  // face: [axis, sign, slack] if all of it looks the same way. From behind there's nothing to see of it. slack: how far it sticks out
  add(m, { max = 1e9, two = null, face = null } = {}) {
    const s = m.geometry.boundingSphere; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, h = { m, c: s.center, r: s.radius, lo: b.min, hi: b.max, max, two, ax: -1, sg: 0, lim: 0, near: 1 }; if (face) { const p = m.geometry.attributes.position; [h.ax, h.sg] = face; h.lim = 1e9; for (let i = 0; i < p.count; i++) h.lim = Math.min(h.lim, h.sg * p.array[i * 3 + h.ax]); h.lim -= face[2] || 0; } if (two) m.material = two[1];
    this.list.push(h); return m;
  }
  // sc: the opening on screen. gate: the door we're looking out of. doors: where they are
  look(proj, cam, sc, vw, vh, gate, doors = null) {
    const e = VP.multiplyMatrices(proj, cam.matrixWorldInverse).elements, f = cam.matrixWorld.elements; let n = 0;
    for (let i = 0; i < 4; i++) { // left, right, bottom and top of the opening
      const q = i >> 1, s = i & 1 ? -1 : 1, k = -s * ((i & 1 ? sc[q ? 3 : 2] : sc[q]) / (q ? vh : vw) * 2 - 1), a = e[q] * s + e[3] * k, b = e[q + 4] * s + e[7] * k, c = e[q + 8] * s + e[11] * k, l = Math.sqrt(a * a + b * b + c * c);
      PL[n++] = a / l; PL[n++] = b / l; PL[n++] = c / l; PL[n++] = (e[q + 12] * s + e[15] * k) / l;
    }
    PL[n++] = e[3]; PL[n++] = e[7]; PL[n++] = e[11]; PL[n++] = e[15]; if (gate) { PL[n++] = gate.n[0]; PL[n++] = gate.n[1]; PL[n++] = gate.n[2]; PL[n++] = -(gate.n[0] * gate.c[0] + gate.n[1] * gate.c[1] + gate.n[2] * gate.c[2]); }
    planes = n; for (const p of this.packs) none(p.now);
    for (const h of this.list) {
      const { x, y, z } = h.c; let ok = h.ax < 0 || h.sg * f[12 + h.ax] > h.lim; if (ok && h.max < 1e8) { const a = x - f[12], b = y - f[13], c = z - f[14]; ok = Math.sqrt(a * a + b * b + c * c) - h.r < h.max; }
      for (let i = 0, { lo, hi } = h; ok && i < n; i += 4) { const a = PL[i], b = PL[i + 1], c = PL[i + 2], d = PL[i + 3]; if (a * x + b * y + c * z + d < -h.r || a * (a > 0 ? hi.x : lo.x) + b * (b > 0 ? hi.y : lo.y) + c * (c > 0 ? hi.z : lo.z) + d < -.02) ok = false; } // (the ball around it, then its box: some pieces are a hundred meters long and flat)
      h.m.visible = ok;
      if (ok && h.two) { let near = 1; if (doors) for (let i = 0; i < 2; i++) { const p = doors[i]; if (!p) continue; const a = x - p.c[0], b = y - p.c[1], c = z - p.c[2], r = h.r + 1.7; if (a * a + b * b + c * c < r * r) near = 0; } h.near = near; h.m.material = h.two[near]; } // (the kind with holes goes last, when most of it is already hidden)
      if (ok && h.packs) more(h.packs[h.two ? h.near : 0].now, h);
    }
    for (const p of this.packs) p.mesh.visible = p.now.n > 0;
  }
  all() { for (const p of this.packs) none(p.now); for (const h of this.list) { h.m.visible = true; if (h.packs) more(h.packs[h.two ? h.near : 0].now, h); } for (const p of this.packs) p.mesh.visible = p.now.n > 0; }
}
