// Room for Trouble: leaves out whatever can't be seen. A door is another look at the whole place, so with two of them up
// that saves more work than anything else in here.
import * as THREE from 'three';

// cuts one big shape into pieces that lie close together, none of them with many more than this many triangles. Corners that are the same get shared
export function inPieces(g, most = 2600, smallest = 3) {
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

// keeps a list of things that stand still, and hides the ones outside the opening you look through
const VP = new THREE.Matrix4(), PL = new Float64Array(24); // up to six planes to be on the right side of, four numbers each
export class Culler {
  constructor() { this.list = []; }
  // max: from how far away it isn't worth drawing anymore. two: what it's made of [with a door near it, without]
  // face: [axis, sign, slack] if all of it looks the same way. From behind there's nothing to see of it. slack: how far it sticks out
  add(m, { max = 1e9, two = null, face = null } = {}) {
    const s = m.geometry.boundingSphere; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, h = { m, c: s.center, r: s.radius, lo: b.min, hi: b.max, max, two, ax: -1, sg: 0, lim: 0 }; if (face) { const p = m.geometry.attributes.position; [h.ax, h.sg] = face; h.lim = 1e9; for (let i = 0; i < p.count; i++) h.lim = Math.min(h.lim, h.sg * p.array[i * 3 + h.ax]); h.lim -= face[2] || 0; }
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
    for (const h of this.list) {
      const { x, y, z } = h.c; let ok = h.ax < 0 || h.sg * f[12 + h.ax] > h.lim; if (ok && h.max < 1e8) { const a = x - f[12], b = y - f[13], c = z - f[14]; ok = Math.sqrt(a * a + b * b + c * c) - h.r < h.max; }
      for (let i = 0, { lo, hi } = h; ok && i < n; i += 4) { const a = PL[i], b = PL[i + 1], c = PL[i + 2], d = PL[i + 3]; if (a * x + b * y + c * z + d < -h.r || a * (a > 0 ? hi.x : lo.x) + b * (b > 0 ? hi.y : lo.y) + c * (c > 0 ? hi.z : lo.z) + d < -.02) ok = false; } // (the ball around it, then its box: some pieces are a hundred meters long and flat)
      h.m.visible = ok;
      if (ok && h.two) { let near = 1; if (doors) for (let i = 0; i < 2; i++) { const p = doors[i]; if (!p) continue; const a = x - p.c[0], b = y - p.c[1], c = z - p.c[2], r = h.r + 1.7; if (a * a + b * b + c * c < r * r) near = 0; } h.m.material = h.two[near]; h.m.renderOrder = near ? 0 : 1; } // (the kind with holes goes last, when most of it is already hidden)
    }
  }
  all() { for (const h of this.list) h.m.visible = true; }
}
