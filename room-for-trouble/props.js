// Room for Trouble: things in the block rooms. The impostor, the seesaw, the cracked glass and the contrary door.
import * as THREE from 'three';
import { part, grp, bit, mir, dye } from './parts.js';
import { drawn, trinketModel } from './trinketart.js';

const O = 0xf58a35, OL = 0xffb566, OD = 0xc9651c, DK = 0x2b2320, WT = 0xfffaf0;
const edges = (k, z = .14) => { const l = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const w of [-1, 1]) l.push([x * .235, y * .235, w * .235, z, z, z, k]); return l; };
export const cubeList = [[0, 0, 0, .57, .57, .57, O], ...edges(OL), [-.1, .05, -.288, .07, .11, .02, DK], [.1, .05, -.288, .07, .11, .02, DK], [0, -.07, -.288, .1, .035, .02, DK], [0, 0, .288, .22, .22, .015, OD], [0, .288, 0, .22, .015, .22, OL]];
export const blockModel = () => { const g = new THREE.Group(), m = part(cubeList); m.scale.setScalar(.985); g.add(m); return { g }; };

export function goatModel(time, talking) { // Gertie and the others. She's on the title screen, too
  const g = new THREE.Group(), b = grp(g, 0, -.5, 0), BR = 0xb9774a, FW = 0xfbf4e6; b.rotation.y = Math.PI; b.scale.set(1, .97, 1);
  bit(b, [[0, .68, 0, .46, .44, .86, FW], [0, .72, -.2, .48, .38, .34, BR], [.1, .92, .16, .28, .02, .3, BR], [0, .84, -.47, .1, .2, .1, FW]]);
  const legs = [[-.15, .3], [.15, .3], [-.15, -.3], [.15, -.3]].map(([x, z]) => bit(b, [[0, -.2, 0, .13, .42, .13, FW], [0, -.45, 0, .14, .1, .15, 0x4a3a30]], x, .5, z)), h = grp(b, 0, .88, .36);
  bit(h, [[0, .02, .02, .26, .34, .24, FW], [0, .22, .14, .3, .3, .36, FW], [0, .3, .06, .31, .15, .22, BR], [0, .14, .36, .22, .18, .14, 0xf0bfae], ...mir([[.05, .17, .435, .03, .04, .01, 0x7d4a3c], [.08, .44, .02, .07, .18, .08, 0xd8c39a], [.08, .55, -.05, .06, .1, .14, 0xc4ab7c], [.23, .22, .04, .18, .07, .11, BR]]), [0, 0, .3, .1, .16, .07, 0xfffaf0]]);
  const eyes = [-1, 1].map(k => bit(h, [[0, 0, 0, .03, .12, .14, 0xffe07a], [k * .012, 0, 0, .02, .035, .11, DK]], k * .15, .27, .2)), mouth = bit(h, [[0, 0, 0, .16, .05, .1, 0x9a3b3b]], 0, .055, .37);
  return { g, b, legs, h, eyes, mouth, live(a, body) {
    const sp = Math.hypot(body.v[0], body.v[2]), t = time.value, out = a.mode === 'out', run = out ? 0 : Math.min(1, sp / 4), f = (this.f = (this.f || 0) + sp * .016 * 3.4), talk = talking(), kick = out && a.t < 1.4 ? Math.sin(t * 40) * .16 : 0;
    legs.forEach((l, i) => { l.rotation.x = out ? (i < 2 ? -.4 : .4) + kick : Math.sin(f + (i % 3 ? Math.PI : 0)) * .75 * Math.min(1, sp) + (a.mode === 'paw' && i === 1 ? -Math.abs(Math.sin(t * 9)) * .9 : 0); });
    h.rotation.set(out ? -.35 : a.mode === 'paw' ? .55 : a.mode === 'charge' ? .7 : a.mode === 'idle' && sp < .3 ? Math.max(0, Math.sin(t * .7)) * .9 : .15, 0, a.mode === 'dizzy' ? Math.sin(t * 14) * .4 : 0); b.position.y = -.5 + Math.abs(Math.sin(f)) * .05 * run; eyes.forEach(e => e.scale.set(1, out ? 1.5 : 1, out ? 1.35 : 1)); mouth.scale.y = talk ? 1 + Math.abs(Math.sin(t * 22)) * 3 : 1;
  } };
}
// Definitely a Block. Nearly the right color, nearly the right face, and legs when he thinks nobody is looking
export function fakeModel(time, talking) {
  const g = new THREE.Group(), b = grp(g), K = 0xe87a4c, KL = 0xffa98a;
  bit(b, [[0, 0, 0, .56, .56, .56, K], ...edges(KL), [0, 0, .286, .2, .2, .015, 0xc05a34], [0, .286, 0, .2, .015, .2, KL], ...mir([[.11, .06, -.284, .14, .13, .02, WT]]), [0, .165, -.29, .38, .035, .03, DK]]);
  const eyes = bit(b, mir([[.11, .055, -.3, .055, .075, .01, DK]])), lids = bit(b, mir([[.11, .1, -.299, .15, .06, .02, K]])), mouth = bit(b, [[0, 0, 0, .26, .045, .02, DK], ...mir([[.13, .022, 0, .045, .045, .02, DK]])], 0, -.1, -.288);
  const sweat = bit(b, [[0, 0, 0, .04, .07, .02, 0xaee6ff]], .24, .16, -.29), legs = [-1, 1].map(s => bit(g, [[0, -.1, 0, .07, .22, .07, K], [0, -.22, -.05, .13, .06, .21, DK]], s * .13, -.18, 0)), arms = [-1, 1].map(s => bit(b, [[s * .1, 0, -.06, .2, .06, .06, K], [s * .2, .05, -.06, .08, .12, .08, WT]], s * .28, -.04, -.1)); let out = 0, f = 0;
  return { g, live(a, bd) {
    const t = time.value, sp = Math.hypot(bd.v[0], bd.v[2]), go = a.mode === 'sneak'; out += ((go ? 1 : 0) - out) * (go ? .3 : .16); f += sp * .016 * 5.5; const mv = Math.min(1, sp);
    b.position.y = out * (.2 + Math.abs(Math.sin(f)) * .05 * mv); b.rotation.z = Math.sin(f) * .1 * out * mv; legs.forEach((l, i) => { l.visible = out > .08; l.scale.y = Math.max(.1, out); l.rotation.x = Math.sin(f + i * Math.PI) * .9 * mv; }); arms.forEach((m, i) => { m.visible = out > .08; m.rotation.x = Math.sin(f + i * Math.PI) * .5; });
    const q = (t * .37) % 1; eyes.position.x = go ? Math.sin(t * 6) * .03 : q < .3 ? 0 : q < .55 ? -.035 : q < .8 ? .035 : 0; eyes.position.y = 0; lids.visible = (t * .8) % 3 < .12; mouth.scale.y = talking() ? 1 + Math.abs(Math.sin(t * 21)) * 2.4 : 1; sweat.visible = !go && (t * .5) % 2 > 1.2; sweat.position.y = .16 - ((t * .5) % 1) * .3; // he's fine
  } };
}

// the seesaw. It tilts with q.k and shivers after a hard landing
export function sawModel(q) {
  const g = new THREE.Group(), h = q.H, y = .14 + h / 2 - .06, L = q.L, w = q.W * 2, TL = 0x3f9c93, TD = 0x2e7a73, CR = 0xf6e3bd, on = q.ax === 2; g.position.set(...q.at); if (on) g.rotation.y = -Math.PI / 2; // built along x
  bit(g, [[0, y * .2, 0, .9, y * .4, w * .7, 0x59626b], [0, y * .55, 0, .6, y * .4, w * .64, 0x6d7780], [0, y * .86, 0, .3, y * .3, w * .58, 0x87929b]]);
  const p = bit(g, [[0, 0, 0, L * 2, .11, w, CR], ...mir([[L * .5, .058, 0, .12, .01, w - .1, 0xe3cd9f], [L * .98, 0, 0, .1, .15, w + .02, TD]]), ...mir([[L * .8, .06, 0, 1, .012, w * .62, TL], [L * .8, .067, 0, .5, .012, w * .3, WT]]), [0, .07, 0, .24, .05, w, TD]], 0, y, 0), th = Math.atan(h / (1.6 * L)); let shake = 0;
  return { g, q, hit() { shake = 1; }, live(dt) { shake *= Math.exp(-7 * dt); p.rotation.z = -q.k * th + Math.sin(shake * 30) * .03 * shake; } };
}

// cracked glass: a pane with a web of cracks on it. One picture is drawn once and shared
let web = null;
function cracks() {
  if (web) return web; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let q = 11; const r = () => (q = (q * 48271) % 2147483647) / 2147483647; g.lineCap = 'round';
  for (const [cx, cy, n, R] of [[250, 230, 13, 330], [120, 400, 7, 130], [420, 110, 7, 120]]) {
    const arms = Array.from({ length: n }, (_, i) => { const a = (i + r() * .6) / n * 6.283, p = [[cx, cy]]; let x = cx, y = cy, b = a; for (let k = 0; k < 7; k++) { b = a + (r() - .5) * .7; x += Math.cos(b) * R / 7 * (.7 + r() * .6); y += Math.sin(b) * R / 7 * (.7 + r() * .6); p.push([x, y]); } return p; });
    const line = (p, w, o) => { g.strokeStyle = `rgba(255,255,255,${o})`; g.lineWidth = w; g.beginPath(); p.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); g.stroke(); };
    arms.forEach(p => { line(p, 3.4, .95); line(p.map(([x, y]) => [x + 2, y + 2]), 1.5, .5); }); for (const k of [1, 2, 4]) arms.forEach((p, i) => { if (r() < .82) line([p[k], arms[(i + 1) % n][k]], 2, .75); }); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); arms.forEach((p, i) => i ? g.lineTo(...p[1]) : g.moveTo(...p[1])); g.fill();
  }
  web = new THREE.CanvasTexture(c); web.colorSpace = THREE.SRGBColorSpace; web.wrapS = web.wrapT = THREE.RepeatWrapping; return web;
}
// thick glass: a bolted steel frame and five lamps on top. A hit lights them one by one, so you can see how close it was.
// out: which way the room is (1 or -1)
const LIT = 0xffd23f, UNLIT = 0x3b3431, WARM = 0x8a6a2c;
function thickFrame(k, g, ax, w, h, out) {
  const at = (side, y, off) => { const q = [0, y, 0]; q[2 - ax] = side; q[ax] = off * out; return q; }, size = (side, y, deep) => { const q = [0, y, 0]; q[2 - ax] = side; q[ax] = deep; return q; }, d = k.max[ax] - k.min[ax], ST = 0x59626b, BO = 0x9aa5ae;
  const frame = [[0, h / 2 - .07, w, .14], [0, -h / 2 + .07, w, .14], [-w / 2 + .07, 0, .14, h], [w / 2 - .07, 0, .14, h]].map(([x, y, a, b]) => [...at(x, y, 0), ...size(a, b, d + .16), ST]);
  for (const x of [-1, 1]) for (const y of [-1, 0, 1]) frame.push([...at(x * (w / 2 - .07), y * (h / 2 - .07), d / 2 + .09), ...size(.1, .1, .04), BO]);
  bit(g, frame); const top = new THREE.Group(); top.position.copy(g.position);
  bit(top, [[...at(0, h / 2 + .34, d / 2 + .03), ...size(2.05, .42, .1), 0x2b2f36]]);
  const lamps = [0, 1, 2, 3, 4].map(i => bit(top, [[0, 0, 0, ...size(.27, .27, .1), UNLIT]], ...at((i - 2) * .38 * (ax ? out : -out), h / 2 + .34, d / 2 + .1)));
  let n = 0, t = 9, best = 0;
  return { top, hit(k) { n = k; t = 0; best = Math.max(best, k); }, live(dt) { t += dt; const on = t < 3.2 ? Math.min(n, Math.floor(t / .09) + 1) : 0; lamps.forEach((m, i) => { const lit = k.gone || i < on; dye(m, lit ? LIT : i < best ? WARM : UNLIT); m.scale.setScalar(lit && t < 3.2 ? 1 + .25 * Math.max(0, 1 - Math.abs(t - i * .09 - .05) * 8) : 1); }); } };
}
// st: tags a material so it only draws inside the portal being filled. glass: the plain glass material
export function crackModel(k, st, glass, out = 1) {
  const v = [0, 1, 2].map(i => k.max[i] - k.min[i]), c = [0, 1, 2].map(i => (k.max[i] + k.min[i]) / 2), ax = v[0] < v[2] ? 0 : 2, w = v[2 - ax], g = new THREE.Group(); g.position.set(...c);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(...v), glass); pane.renderOrder = 3; g.add(pane); crackModel.mat ??= st(new THREE.MeshBasicMaterial({ map: cracks(), transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, opacity: .9 }));
  const geo = new THREE.PlaneGeometry(w, v[1]), uv = geo.attributes.uv, n = Math.max(1, Math.round(w / 3)), m = Math.max(1, Math.round(v[1] / 3)); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, uv.getY(i) * m); const lines = new THREE.Mesh(geo, crackModel.mat); if (!ax) lines.rotation.y = Math.PI / 2; lines.renderOrder = 4; g.add(lines);
  const e = .08, s = (x, y, a, b) => { const q = [0, 0, 0, 0, 0, 0]; q[2 - ax] = x; q[1] = y; q[3 + 2 - ax] = a; q[4] = b; q[3 + ax] = v[ax] + .03; return [...q, 0xf2fbff]; }; bit(g, [s(0, v[1] / 2 - e / 2, w, e), s(0, -v[1] / 2 + e / 2, w, e), s(-w / 2 + e / 2, 0, e, v[1]), s(w / 2 - e / 2, 0, e, v[1])]);
  const thick = k.need ? thickFrame(k, g, ax, w, v[1], out) : null; // (the lamps stay up after the glass is gone)
  return { g, k, top: thick?.top, hit: n => thick?.hit(n), live(dt = .016) { g.visible = !k.gone; thick?.live(dt); } };
}

// old greenhouse glass, for outside: a breath of green, streaks of light, a dirty edge, and one crack that tells you it breaks.
// All of that is one flat picture. Three layers of real glass, over the whole screen, was more work for a phone than everything behind it
let old = null;
function oldGlass() {
  if (old) return old; const W = 512, H = 832, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let q = 23; const r = (a = 0, b = 1) => a + (q = (q * 48271) % 2147483647) / 2147483647 * (b - a);
  g.fillStyle = 'rgba(176,214,204,.13)'; g.fillRect(0, 0, W, H); g.save(); g.transform(1, 0, -.42, 1, 210, 0); for (const [x, w, a] of [[40, 86, .15], [140, 20, .19], [330, 44, .1]]) { const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, `rgba(236,248,255,${a})`); f.addColorStop(.75, `rgba(236,248,255,${a * .5})`); f.addColorStop(1, 'rgba(236,248,255,0)'); g.fillStyle = f; g.fillRect(x, 0, w, H); } g.restore();
  for (let i = 0; i < 260; i++) { const e = r() < .55, x = e ? (r() < .5 ? r(0, 1) ** 2 * 90 : W - r(0, 1) ** 2 * 90) : r(0, W), y = e ? r(0, H) : H - r(0, 1) ** 2 * 190, s = r(7, 34), f = g.createRadialGradient(x, y, 0, x, y, s); f.addColorStop(0, `rgba(${r() < .6 ? '64,84,52' : '92,84,66'},${r(.1, .26)})`); f.addColorStop(1, 'rgba(70,84,56,0)'); g.fillStyle = f; g.fillRect(x - s, y - s, s * 2, s * 2); } // (moss)
  for (let i = 0; i < 16; i++) { const x = r(20, W - 20), y = r(0, 260), l = r(60, 330), f = g.createLinearGradient(0, y, 0, y + l); f.addColorStop(0, 'rgba(220,236,228,0)'); f.addColorStop(1, 'rgba(220,236,228,.2)'); g.fillStyle = f; g.fillRect(x, y, r(1.5, 4), l); } // (rain, years ago)
  g.lineCap = g.lineJoin = 'round'; const cx = 402, cy = 150, arms = Array.from({ length: 9 }, (_, i) => { const a = (i + r(0, .55)) / 9 * 6.283, l = r(70, 210), p = [[cx, cy]]; let x = cx, y = cy; for (let k = 0; k < 6; k++) { const b = a + r(-.4, .4); x += Math.cos(b) * l / 6; y += Math.sin(b) * l / 6; p.push([x, y]); } return p; }), line = (p, w, o) => { g.strokeStyle = `rgba(240,252,255,${o})`; g.lineWidth = w; g.beginPath(); p.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); g.stroke(); };
  arms.forEach(p => line(p, 2.6, .85)); for (const k of [1, 3]) arms.forEach((p, i) => { if (r() < .8) line([p[k], arms[(i + 1) % 9][k]], 1.7, .6); }); g.strokeStyle = 'rgba(196,226,214,.5)'; g.lineWidth = 7; g.strokeRect(2, 2, W - 4, H - 4);
  old = new THREE.CanvasTexture(c); old.colorSpace = THREE.SRGBColorSpace; old.anisotropy = 4; return old;
}
// lots of panes at once: one draw for the ones that break, one for the ones that don't
export function paneField(list, clear, st) {
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), g = new THREE.Group(), flat = { transparent: true, depthWrite: false }, size = k => [0, 1, 2].map(a => k.max[a] - k.min[a]), mid = k => v.set(...[0, 1, 2].map(a => (k.max[a] + k.min[a]) / 2)); let gone = -1;
  const panes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), paneField.old ??= st(new THREE.MeshBasicMaterial({ ...flat, map: oldGlass(), color: 0xc8d4d8, side: THREE.DoubleSide, forceSinglePass: true })), list.length), roof = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), paneField.clear ??= st(new THREE.MeshBasicMaterial({ ...flat, color: 0x8fa8a6, opacity: .1 })), clear.length);
  clear.forEach((k, i) => roof.setMatrixAt(i, M.compose(mid(k), q.identity(), w.set(...size(k))))); roof.computeBoundingSphere(); panes.renderOrder = roof.renderOrder = 3; g.add(roof, panes);
  return { g, live() { const n = list.filter(k => k.gone).length; if (n === gone) return; gone = n; list.forEach((k, i) => { const d = size(k), ax = d[0] < d[2] ? 0 : 2, s = k.gone ? 0 : 1; panes.setMatrixAt(i, M.compose(mid(k), q.setFromAxisAngle(up, ax ? 0 : Math.PI / 2), w.set(d[2 - ax] * s, d[1] * s, 1))); }); panes.instanceMatrix.needsUpdate = true; panes.computeBoundingSphere(); } };
}

// the contrary door: shut while there's a block on the pad
export function contraryDoor(D) {
  const w = D.max[0] - D.min[0], h = D.max[1] - D.min[1], d = part([[0, h / 2, 0, w, h, .22, 0x2f8f86], [0, h / 2, .115, w - .3, h - .3, .03, 0x43aba1], [0, 1.45, .14, 1.05, 1.05, .03, 0x1f625c]]), lamp = part([[0, 0, 0, .7, .7, .03, O], [-.12, .07, .025, .085, .13, .02, DK], [.12, .07, .025, .085, .13, .02, DK], [0, -.1, .025, .12, .04, .02, DK]], 0, 1.45, .165), bar = part([[0, 0, 0, 1.08, .11, .03, 0xf4efe2]], 0, 1.45, .2); bar.rotation.z = .785; d.add(lamp, bar); return d;
}

// What holds a clock or a suitcase up on a wall. It stays when somebody takes the thing off it.
export function shelfModel() {
  const wood=0x8a5a38, iron=0x2d3638, g=new THREE.Group();
  g.add(part([[0,-.02,-.292,.8,.74,.03,wood], [0,-.342,0,.8,.055,.6,wood], [0,-.342,.302,.8,.075,.025,0xb67c4e],
    ...mir([[.27,-.42,-.06,.05,.11,.46,iron], [.27,-.5,-.26,.05,.26,.05,iron]])]));
  return g;
}
// Packed into the same instanced box pool as loose blocks.
export function cargoModel(it) {
  const { cargo, color } = it;
  if (drawn(cargo)) return trinketModel(it);
  const g = new THREE.Group(), cream = 0xffefbe, ink = 0x202d39;
  const boxes = cargo === 'pot' ? [
    [0,-.18,0,.39,.24,.39,0xbf5332], [0,-.085,0,.48,.09,.48,0xff9252],
    [0,-.035,0,.4,.025,.4,0x4e2d24], [0,.08,0,.055,.22,.055,0x378c46],
    ...mir([[.11,.055,0,.17,.08,.14,0x7fca49]]),
    [0,.21,0,.34,.1,.15,color],[0,.21,0,.13,.21,.16,color],[0,.21,0,.11,.11,.19,cream]
  ] : cargo === 'clock' ? [
    [0,0,0,.57,.57,.45,color], [0,0,0,.47,.47,.48,cream],
    [0,.08,0,.035,.19,.5,ink], [.065,0,0,.16,.04,.51,ink],
    [0,0,0,.06,.06,.53,0xef4026]
  ] : cargo === 'cone' ? [
    [0,-.26,0,.59,.08,.59,ink], [0,-.14,0,.39,.17,.39,0xff6014],
    [0,.01,0,.29,.14,.29,cream], [0,.18,0,.19,.22,.19,0xff6014]
  ] : cargo === 'parcel' ? [
    [0,0,0,.58,.58,.58,0xc9864a], [0,0,0,.59,.095,.59,color],
    [0,0,0,.09,.595,.59,color], [.135,.298,.06,.16,.01,.21,cream]
  ] : [
    [0,-.06,0,.59,.46,.52,color], [0,.26,0,.32,.06,.09,ink],
    ...mir([[.14,.205,0,.05,.1,.09,ink]]),
    ...(cargo === 'radio' ? [
      [0,-.055,0,.5,.33,.54,ink], [0,.04,0,.42,.05,.55,cream],
      ...mir([[.115,-.12,0,.14,.14,.56,0x788899]])
    ] : mir([[.19,-.06,0,.06,.47,.54,cream], [.19,-.04,0,.09,.1,.56,ink]]))
  ];
  const shell=part(boxes);
  g.add(shell);
  if (cargo!=='case') return {g};
  // Swap eight suitcase boxes for seven duck boxes, sharing the same draw.
  const duck=part([[0,-.09,0,.48,.32,.52,0xffca18],[0,.14,.12,.36,.32,.32,0xffd326],
    [0,.1,.32,.3,.085,.16,0xff7014],...mir([[.11,.18,.28,.047,.064,.04,ink],
    [.24,-.07,0,.085,.18,.32,0xffed60]])]);
  duck.visible=false;
  g.add(duck);
  return {g,self(s,b){duck.visible=s.time<b.duckUntil; shell.visible=!duck.visible;}};
}
