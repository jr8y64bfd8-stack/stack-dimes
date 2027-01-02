// Room for Trouble: shared building pieces. A part is a list of boxes that moves as one: [x, y, z, width, height, depth, color]
import * as THREE from 'three';

const LIN = new THREE.Color();
export const rgb = k => { LIN.setHex(k); return [LIN.r, LIN.g, LIN.b]; };
// Nothing here is drawn by itself: a Pool puts every visible box it is given into one instanced mesh.
// boxes: one long row of numbers, nine for each box: where it is, how big, and its color
export const part = (list, x = 0, y = 0, z = 0) => { const m = new THREE.Object3D(); m.boxes = new Float64Array(list.length * 9); list.forEach(([a, b, c, w, h, d, k], i) => m.boxes.set([a, b, c, w, h, d, ...rgb(k)], i * 9)); m.position.set(x, y, z); return m; };
export const dye = (m, k) => { if (m.dyed !== k) { m.dyed = k; const c = rgb(k), b = m.boxes; for (let i = 6; i < b.length; i += 9) { b[i] = c[0]; b[i + 1] = c[1]; b[i + 2] = c[2]; } } };
const SHADE = new THREE.MeshDepthMaterial(); // the pools throw shadows with one of their own. Sharing it with ordinary meshes made three.js set up its shader again twice in every picture
export const grp = (to, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; };
export const bit = (to, list, x, y, z) => { const m = part(list, x, y, z); to.add(m); return m; };
export const mir = list => [...list, ...list.map(([x, ...r]) => [-x, ...r])]; // the same again on the other side

export class Pool {
  constructor(mat, many) {
    const m = this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, many); this.many = many; this.n = 0; this.lit = null; // lit: asks how much light there is at a spot. A box in a dark corner has to be dark
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(many * 3), 3); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = SHADE; m.matrixAutoUpdate = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60); m.count = 0;
    for (const a of [m.instanceMatrix, m.instanceColor]) a.setUsage(THREE.DynamicDrawUsage);
  }
  add(o) {
    if (!o.visible) return;
    if (o.boxes) {
      const e = o.matrixWorld.elements, M = this.mesh.instanceMatrix.array, C = this.mesh.instanceColor.array; let r = 1, g = 1, b = 1;
      if (this.lit) { const L = o.glow ||= { x: 1e9, y: 0, z: 0, to: null, c: null }, far = Math.abs(e[12] - L.x) + Math.abs(e[13] - L.y) + Math.abs(e[14] - L.z); if (far > .12) { L.x = e[12]; L.y = e[13]; L.z = e[14]; L.to = this.lit(L.x, L.y, L.z); if (!L.c || far > 3) L.c = [...L.to]; } for (let i = 0; i < 3; i++) L.c[i] += (L.to[i] - L.c[i]) * .18; r = L.c[0]; g = L.c[1]; b = L.c[2]; }
      for (let q = 0, B = o.boxes; q < B.length; q += 9) {
        if (this.n >= this.many) return; const i = this.n * 16, j = this.n++ * 3, x = B[q], y = B[q + 1], z = B[q + 2], w = B[q + 3], h = B[q + 4], d = B[q + 5];
        M[i] = e[0] * w; M[i + 1] = e[1] * w; M[i + 2] = e[2] * w; M[i + 4] = e[4] * h; M[i + 5] = e[5] * h; M[i + 6] = e[6] * h; M[i + 8] = e[8] * d; M[i + 9] = e[9] * d; M[i + 10] = e[10] * d;
        M[i + 12] = e[0] * x + e[4] * y + e[8] * z + e[12]; M[i + 13] = e[1] * x + e[5] * y + e[9] * z + e[13]; M[i + 14] = e[2] * x + e[6] * y + e[10] * z + e[14]; M[i + 15] = 1; C[j] = B[q + 6] * r; C[j + 1] = B[q + 7] * g; C[j + 2] = B[q + 8] * b;
      }
    }
    for (let i = 0, l = o.children; i < l.length; i++) this.add(l[i]);
  }
  fill(...list) { this.n = 0; for (const o of list) if (o) this.add(o); this.mesh.count = this.n; for (const [a, k] of [[this.mesh.instanceMatrix, 16], [this.mesh.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); a.needsUpdate = true; } }
}

// boxes glued into one ordinary mesh
export function blocks(list) {
  const p = [], n = [], c = [];
  for (const [x, y, z, w, h, d, k] of list) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z), q = rgb(k);
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) c.push(...q); g.dispose();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
