// The exhaust job, already fit up: a tube in the pie jaws of a small positioner, V-band flange on the open end. Real inches. The tube runs along z, middle of the tube at 0,0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const lin = (r, g, b) => new THREE.Color(r, g, b), TAU = Math.PI * 2;
const merge = l => mergeGeometries(l.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal'].includes(k)) q.deleteAttribute(k); return q; }));
const spin = (pts, seg = 72) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateX(Math.PI / 2); return g; };      // [radius, z], going around the tube
const block = (w, h, d, x, y, z, r = .05, turn = 0) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, TAU); const g = new THREE.ExtrudeGeometry(s, { depth: d - .04, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelOffset: -.02, bevelSegments: 2, curveSegments: 4 }); g.translate(x, y, z + .02); if (turn) g.rotateZ(turn); return g; };
const peg = (r, len, x, y, z, seg = 18) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };

export function positioner(R, wall, drop) {                      // R = outside radius of the tube, drop = middle of the tube to the bench
  const fixed = new THREE.Group(), rot = new THREE.Group(), on = (g, m, to, shade = true) => { const q = new THREE.Mesh(g, m); q.castShadow = shade; q.receiveShadow = true; to.add(q); return q; };
  const std = (c, metalness, roughness) => new THREE.MeshStandardMaterial({ color: c, metalness, roughness, side: THREE.DoubleSide }), dull = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });      // only the parts next to the weld get real reflections
  const ss = std(lin(.50, .49, .475), .80, .36), alu = dull(lin(.36, .363, .37)), dark = dull(lin(.060, .061, .064)), paint = dull(lin(.018, .060, .105)), black = dull(lin(.012, .012, .013));
  /* turns with the job */
  const jaw = []; for (let i = 0; i < 3; i++) { const s = new THREE.Shape(), a0 = i * TAU / 3 + .05, a1 = (i + 1) * TAU / 3 - .05; s.absarc(0, 0, 1.46, a0, a1); s.absarc(0, 0, R + .002, a1, a0, true); const g = new THREE.ExtrudeGeometry(s, { depth: .70, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelOffset: -.03, bevelSegments: 2, curveSegments: 30 }); g.translate(0, 0, -1.52); jaw.push(g); }
  const far = [on(merge(jaw), alu, rot)]; const A = i => i * TAU / 3 + TAU / 6, bolts = []; for (let i = 0; i < 3; i++) for (const w of [-.42, .42]) { const a = A(i) + w; bolts.push(peg(.075, .05, Math.cos(a) * 1.23, Math.sin(a) * 1.23, -.785)); }
  for (let i = 0; i < 8; i++) { const a = (i + .5) * TAU / 8; bolts.push(peg(.09, .08, Math.cos(a) * 1.86, Math.sin(a) * 1.86, -2.30)); } on(merge(bolts), black, rot, false);
  far.push(on(merge([spin([[.60, -1.56], [1.60, -1.56], [1.66, -1.62], [1.66, -2.20], [1.62, -2.26], [.6, -2.26]]), spin([[.5, -2.30], [2.02, -2.30], [2.08, -2.36], [2.08, -2.52], [2.02, -2.58], [.5, -2.58]])]), dark, rot)); 
  const r = R - wall; on(spin([[R - .004, .775], [R + .035, .80], [R + .045, .88], [1.15, .945], [1.20, .965], [1.20, 1.03], [1.18, 1.05], [r + .02, 1.05], [r + .004, 1.035], [r + .004, .785], [R - .004, .775]]), ss, rot); on(spin([[r + .012, -.77], [r + .012, -1.3], [0, -1.3]]), black, rot, false);
  // what throws the tube's shadow. It sits just under the skin and is never seen
  const skin = new THREE.Mesh(spin([[R - .016, .80], [R - .016, -.82]], 90), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); skin.castShadow = true; rot.add(skin);
  /* stays put */
  far.push(on(merge([block(3.3, 3.5, 1.75, 0, -.05, -4.40, .34), block(2.5, drop - 1.5, 1.35, 0, -(drop + 1.5) / 2 - .04, -4.2, .10), block(4.2, .30, 2.6, 0, -drop + .15, -4.75, .10)]), paint, fixed));
  on(merge([spin([[.4, -2.62], [1.50, -2.62], [1.52, -2.66], [1.52, -2.70], [.4, -2.70]]), peg(.20, .20, 1.22, -1.36, -2.58), peg(.12, .16, .72, -1.44, -2.60), peg(.12, .16, -1.22, -1.40, -2.60)]), black, fixed, false);
  for (const g of [fixed, rot]) g.traverse(q => { q.frustumCulled = false; }); return { fixed, rot, skin, far };      // far = only throws a shadow from the shop light, not the arc
}
