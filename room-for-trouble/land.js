// Room for Trouble: draws the world outside. It takes the boxes in world.js and glues them into as few pieces as it can,
// so a phone only has to draw what's in front of you.
import * as THREE from 'three';
import * as S from './sim.js';
import { part, rgb } from './parts.js';

// each material: top, sides, underneath. The last number says what it looks like up close: 0 is ground (chunky speckles), 1 is built (tiles)
const TONE = {
  turf: [0x86dba6, 0x57b18e, 0x6a5f9e, 0], rock: [0x9d8fd0, 0x8a7cc2, 0x5b5192, 0], deep: [0x7c70b4, 0x6a5fa2, 0x463d78, 0], cliff: [0x86dba6, 0xa79bd6, 0x6a5f9e, 0], sand: [0xffe6b3, 0xe8c78d, 0x9b8f86, 0],
  stone: [0xfff0d8, 0xe7dcd0, 0xb3a9b8, 1], coral: [0xff8f73, 0xe8735a, 0xa94f4a, 1], teal: [0x55b8ac, 0x3f9c93, 0x2c6f72, 1], plum: [0x8a5fae, 0x6f4a94, 0x4b3269, 1], dark: [0x4a4f73, 0x383c5c, 0x272a44, 1], pale: [0xffffff, 0xffffff, 0xffffff, 1], orange: [0xf79a48, 0xf58a35, 0xd06c22, 1], peach: [0xffc583, 0xffb566, 0xe39443, 1],
  wood: [0xb98455, 0xa06d42, 0x7a5232], white: [0xffffff, 0xeef4fa, 0xc9d3e2], velvet: [0xa13a5e, 0x8c2f52, 0x6a2140], dance: [0x3a3560, 0x3a3560, 0x3a3560], gold: [0xffd97a, 0xf2c14e, 0xb98c2c], bell: [0xffd97a, 0xf2c14e, 0xc79532]
};
// what color it is where a door gets painted
export function toneOf(p) { const at = p.c.map((v, i) => v - p.n[i] * .05), b = S.SOLIDS.find(b => S.inside(at, b)), c = TONE[b?.m] || TONE.stone; return c[p.n[1] > .5 ? 0 : p.n[1] < -.5 ? 2 : 1]; }
const CELL = 4, SOFT = 1.3, REACH = 1.7, CHUNK = 32;
const RAYS = Array.from({ length: 12 }, (_, i) => { const r = Math.sqrt((i + .5) / 12), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });
const LIN = Object.fromEntries(Object.entries(TONE).map(([k, v]) => [k, v.slice(0, 3).map(rgb)]));
// slow patches of lighter and darker ground, so a big lawn isn't one flat color
const hash = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
const patch = (x, z) => { const X = Math.floor(x), Z = Math.floor(z), a = x - X, b = z - Z, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(X, Z) * (1 - u) + hash(X + 1, Z) * u) * (1 - v) + (hash(X, Z + 1) * (1 - u) + hash(X + 1, Z + 1) * u) * v; };

// a growing pile of triangles for one chunk
class Heap {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  quad(q, n, c, uv, back) { for (const o of back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { this.p.push(q[o][0], q[o][1], q[o][2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[o][0], c[o][1], c[o][2]); if (uv) this.u.push(uv[o][0], uv[o][1]); } }
  mesh(mat) {
    const g = new THREE.BufferGeometry(), N = this.n.length, n8 = new Int8Array(N), c8 = new Uint8Array(N); for (let i = 0; i < N; i++) { const v = this.c[i]; n8[i] = this.n[i] * 127; c8[i] = v >= 1 ? 255 : v <= 0 ? 0 : Math.sqrt(v) * 255 + .5; } // (colors squeezed into bytes: square root here, squared again in the shader)
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n8, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c8, 3, true)); if (this.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
  }
}
const key = p => Math.floor(p[0] / CHUNK) + ',' + Math.floor(p[2] / CHUNK) + ',' + Math.floor(p[1] / 48);

export function makeLand(R, st, W, SUN) {
  const all = new THREE.Group(), chunks = [], heaps = new Map();
  const heap = (kind, p) => { const k = kind + key(p); if (!heaps.has(k)) heaps.set(k, Object.assign(new Heap(), { kind })); return heaps.get(k); };

  // ---------- walls and ground, with soft shading in the corners ----------
  const hits = (o, d, list) => { let best = REACH; for (const b of list) { let t0 = 0, t1 = best, ok = true; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-7) { if (o[i] <= b.min[i] || o[i] >= b.max[i]) { ok = false; break; } continue; } let a = (b.min[i] - o[i]) / d[i], c = (b.max[i] - o[i]) / d[i]; if (a > c) { const x = a; a = c; c = x; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; } } if (ok && t0 < best) best = t0; } return best; };
  for (const b of W.solids) b.id = 0; W.solids.forEach((b, i) => { b.id = i + 1; });
  for (const b of W.solids) for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
    const i = (ax + 1) % 3, j = (ax + 2) % 3, at = sg > 0 ? b.max[ax] : b.min[ax], n = [0, 0, 0], tone = LIN[b.m] || LIN.stone, built = TONE[b.m]?.[3], base = tone[ax === 1 ? (sg > 0 ? 0 : 2) : 1], side = ax === 0 ? .94 : 1, tall = b.max[1] - b.min[1], ground = !built, lawn = ax === 1 && sg > 0 && (b.m === 'turf' || b.m === 'cliff'); n[ax] = sg;
    const cuts = q => { const v = [b.min[q]]; for (let x = Math.floor(b.min[q] / CELL + 1 + 1e-6) * CELL; x < b.max[q] - 1e-3; x += CELL) v.push(x); v.push(b.max[q]); return v; }, I = cuts(i), J = cuts(j), pt = (x, y) => { const v = [0, 0, 0]; v[ax] = at; v[i] = x; v[j] = y; return v; };
    const paint = (x, y, k, base) => { const p = pt(x, y); let s = k * side; if (lawn) s *= .9 + .2 * patch(p[0] / 7 + 40, p[2] / 7 + 40); else if (ground && ax !== 1) s *= .8 + .2 * Math.min(1, (p[1] - b.min[1]) / Math.max(1, tall)); return [base[0] * s, base[1] * s, base[2] * s]; };
    for (let a = 0; a + 1 < I.length; a++) for (let c = 0; c + 1 < J.length; c++) {
      const x0 = I[a], x1 = I[a + 1], y0 = J[c], y1 = J[c + 1], mid = pt((x0 + x1) / 2, (y0 + y1) / 2);
      const close = S.near(mid).filter(o => o !== b && o.min[i] < x1 + SOFT && o.max[i] > x0 - SOFT && o.min[j] < y1 + SOFT && o.max[j] > y0 - SOFT && (sg > 0 ? o.max[ax] > at - .001 && o.min[ax] < at + REACH : o.min[ax] < at + .001 && o.max[ax] > at - REACH));
      const uvOf = p => ax === 1 ? [p[0], p[2]] : ax === 0 ? [p[2], p[1]] : [p[0], p[1]], g = .003;
      const put = (u0, u1, v0, v1, k, tint = base) => { const q = [pt(u0 - g, v0 - g), pt(u1 + g, v0 - g), pt(u1 + g, v1 + g), pt(u0 - g, v1 + g)]; heap(built ? 'built' : 'ground', mid).quad(k[0] + k[2] > k[1] + k[3] ? q : [q[1], q[2], q[3], q[0]], n, (o => k[0] + k[2] > k[1] + k[3] ? o : [o[1], o[2], o[3], o[0]])([paint(u0, v0, k[0], tint), paint(u1, v0, k[1], tint), paint(u1, v1, k[2], tint), paint(u0, v1, k[3], tint)]), (k[0] + k[2] > k[1] + k[3] ? q : [q[1], q[2], q[3], q[0]]).map(uvOf), sg < 0); };
      const marks = W.marks.filter(o => o.min[ax] < at && o.max[ax] > at && o.min[i] < x1 && o.max[i] > x0 && o.min[j] < y1 && o.max[j] > y0); if (!close.length && !marks.length) { put(x0, x1, y0, y1, [1, 1, 1, 1]); continue; }
      const lines = (lo, hi, q) => { const hard = [lo, hi], out = []; for (const o of [...close, ...marks]) for (const x of [o.min[q], o.max[q]]) if (x > lo + 1e-3 && x < hi - 1e-3) hard.push(x); for (const o of close) for (const x of [o.min[q] - SOFT, o.max[q] + SOFT, o.min[q] - .35, o.max[q] + .35]) if (x > lo + .1 && x < hi - .1 && !hard.some(h => Math.abs(h - x) < .12) && !out.some(h => Math.abs(h - x) < .2)) out.push(x); return [...hard, ...out].sort((x, y) => x - y).filter((x, k, l) => !k || x - l[k - 1] > 1e-3); };
      const X = lines(x0, x1, i), Y = lines(y0, y1, j), twins = close.filter(o => Math.abs((sg > 0 ? o.max[ax] : o.min[ax]) - at) < .002 && o.id < b.id), memo = new Map();
      const shade = (x, y, mx, my) => {
        const m = Math.round(x * 100) + '_' + Math.round(y * 100) + (x < mx) + (y < my); let k = memo.get(m); if (k !== undefined) return k; const o = pt(x + Math.sign(mx - x) * .03, y + Math.sign(my - y) * .03); o[ax] += sg * .015; let sum = 0; const by = close.filter(b => o[0] > b.min[0] - REACH && o[0] < b.max[0] + REACH && o[1] > b.min[1] - REACH && o[1] < b.max[1] + REACH && o[2] > b.min[2] - REACH && o[2] < b.max[2] + REACH); if (!by.length) { memo.set(m, 1); return 1; }
        for (const [r, s, t] of RAYS) { const d = [0, 0, 0]; d[i] = r; d[j] = s; d[ax] = t * sg; sum += hits(o, d, by) / REACH; } k = .42 + .58 * Math.pow(sum / RAYS.length, .85); memo.set(m, k); return k;
      };
      for (let u = 0; u + 1 < X.length; u++) for (let v = 0; v + 1 < Y.length; v++) {
        const mx = (X[u] + X[u + 1]) / 2, my = (Y[v] + Y[v + 1]) / 2, probe = pt(mx, my); probe[ax] += sg * .02; if (close.some(o => S.inside(probe, o))) continue; if (twins.some(o => o.min[i] < mx && o.max[i] > mx && o.min[j] < my && o.max[j] > my)) continue;
        put(X[u], X[u + 1], Y[v], Y[v + 1], [shade(X[u], Y[v], mx, my), shade(X[u + 1], Y[v], mx, my), shade(X[u + 1], Y[v + 1], mx, my), shade(X[u], Y[v + 1], mx, my)], (o => o && LIN[o.m][ax === 1 ? 0 : 1])(marks.find(o => S.inside(probe, o))) || base);
      }
    }
  }

  // ---------- everything else: fences, trees, flowers, crystals ----------
  const brick = (h, c, s, [top, side, under], glow, small) => { for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) { if (small && ax === 1 && sg < 0) continue; const i = (ax + 1) % 3, j = (ax + 2) % 3, n = [0, 0, 0], pt = (x, y) => { const v = [0, 0, 0]; v[ax] = c[ax] + sg * s[ax] / 2; v[i] = c[i] + x * s[i] / 2; v[j] = c[j] + y * s[j] / 2; return v; }; n[ax] = sg; const q = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)], k = ax === 1 ? (sg > 0 ? top : under) : side, low = ax !== 1 && !glow; h.quad(q, n, q.map(v => { const f = (ax === 0 ? .94 : 1) * (low && v[1] < c[1] ? .86 : 1); return [k[0] * f, k[1] * f, k[2] * f]; }), null, sg < 0); } };
  for (const b of W.solid) if (b.m === 'glass') continue; else if (b.m === 'dance') { for (let x = b.min[0]; x < b.max[0] - .1; x += 1.7) for (let z = b.min[2]; z < b.max[2] - .1; z += 1.55) { const x1 = Math.min(b.max[0], x + 1.7), z1 = Math.min(b.max[2], z + 1.55), k = rgb([0xff6fae, 0x6fd6ff, 0xffd98a, 0xb79bff, 0x8af0c0][Math.floor(hash(x, z) * 5)]); brick(heap('glow', [x, b.max[1], z]), [(x + x1) / 2, (b.min[1] + b.max[1]) / 2, (z + z1) / 2], [x1 - x - .08, b.max[1] - b.min[1], z1 - z - .08], [k.map(v => v * .8), k, k], true); } }
    else brick(heap('plain', b.min), [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2), [0, 1, 2].map(i => b.max[i] - b.min[i]), LIN[b.m] || LIN.wood);
  for (const [x, y, z, w, h, d, k] of W.decor) { const c = rgb(Math.abs(k)), tiny = Math.max(w, h, d) < .5; brick(heap(k < 0 ? 'glow' : tiny ? 'fine' : 'plain', [x, y, z]), [x, y, z], [w, h, d], [c.map(v => v * (k < 0 ? 1 : 1.08)), c, c.map(v => v * .7)], k < 0, tiny); }

  // ---------- materials ----------
  const ground = document.createElement('canvas'); ground.width = ground.height = 128; { const g = ground.getContext('2d'); let q = 5; const r = () => (q = (q * 48271) % 2147483647) / 2147483647, big = Array.from({ length: 32 * 32 }, r); const img = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = 226 + (big[(y >> 2) * 32 + (x >> 2)] > .62 ? 14 : 0) + Math.floor(r() * 4) * 5 - (r() > .965 ? 24 : 0), at = (y * 128 + x) * 4; img.data[at] = img.data[at + 1] = img.data[at + 2] = v; img.data[at + 3] = 255; } g.putImageData(img, 0, 0); }
  const tile = document.createElement('canvas'); tile.width = tile.height = 256; { const g = tile.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#dadfe6'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 0, 5, 256); g.fillStyle = '#f1f3f6'; g.fillRect(5, 126, 251, 3); g.fillRect(126, 5, 3, 251); }
  const tex = (c, size, crisp) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / size); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (crisp) t.magFilter = THREE.NearestFilter; return t; };
  const far = { map: { value: null }, mat: { value: new THREE.Matrix4() } };
  // up close the shadows are sharp and follow you around. Farther off they come from one big picture of the whole world, drawn once
  const patchIn = (m, lit) => { m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb;'); if (!lit) return; sh.uniforms.farMap = far.map; sh.uniforms.farMat = far.mat;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 farMat; varying vec3 vFar;').replace('#include <shadowmap_vertex>', '#include <shadowmap_vertex>\nvFar = (farMat * vec4(worldPosition.xyz + shadowWorldNormal * .3, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DShadow farMap; varying vec3 vFar;').replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
      float blendFar(float near, vec4 c) { vec2 e = abs(c.xy / c.w - .5) * 2.; float k = smoothstep(.72, .97, max(e.x, e.y)); if (k <= 0.) return near; float f = 1.;
        if (all(greaterThan(vFar.xy, vec2(0.))) && all(lessThan(vFar.xy, vec2(1.)))) { const float o = .0006; f = (texture(farMap, vec3(vFar.xy + vec2(-o, -o), vFar.z)) + texture(farMap, vec3(vFar.xy + vec2(o, -o), vFar.z)) + texture(farMap, vec3(vFar.xy + vec2(-o, o), vFar.z)) + texture(farMap, vec3(vFar.xy + vec2(o, o), vFar.z))) * .25; } return mix(near, f, k); }`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\(\s*directionalShadowMap\[ i \][^;]*?vDirectionalShadowCoord\[ i \]\s*\)/, s => `blendFar( ${s}, vDirectionalShadowCoord[ i ] )`));
  }; m.customProgramCacheKey = () => 'land' + lit; return st(m); };
  const mats = { ground: patchIn(new THREE.MeshLambertMaterial({ map: tex(ground, 16, true), vertexColors: true }), true), built: patchIn(new THREE.MeshLambertMaterial({ map: tex(tile, 1), vertexColors: true }), true), plain: patchIn(new THREE.MeshLambertMaterial({ vertexColors: true }), true), glow: patchIn(new THREE.MeshBasicMaterial({ vertexColors: true }), false) }; mats.fine = mats.plain; for (const m of Object.values(mats)) m.shadowSide = THREE.FrontSide;
  let tris = 0; for (const h of heaps.values()) { const m = h.mesh(mats[h.kind]); m.castShadow = h.kind !== 'fine' && h.kind !== 'glow'; m.receiveShadow = h.kind !== 'glow'; m.matrixAutoUpdate = false; m.frustumCulled = true; tris += h.p.length / 9; all.add(m); const s = m.geometry.boundingSphere; chunks.push({ m, c: s.center, r: s.radius, max: h.kind === 'fine' ? 70 : 1e9 }); } heaps.clear();

  // ---------- signs ----------
  { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), p = [], n = [], u = []; g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
    W.signs.forEach((s, i) => { const x = i % 2 * 512, y = (i >> 1) * 128, [a, b] = s.text.split('|'), fit = (t, size, yy) => { g.font = `800 ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; const w = g.measureText(t).width; if (w > 470) g.font = g.font.replace(/\d+px/, Math.floor(size * 470 / w) + 'px'); g.fillText(t, x + 256, yy); }; g.fillStyle = '#7a4a2a'; g.strokeStyle = '#d9b98a'; g.lineWidth = 6; g.strokeRect(x + 7, y + 7, 498, 114); if (b) { fit(a, 50, y + 41); g.fillStyle = '#c4533d'; fit(b, 42, y + 90); } else fit(a, 64, y + 67);
      const cs = Math.cos(s.yaw), sn = Math.sin(s.yaw), w = .95 * s.k, h = .2375 * s.k, f = .05, at = (a, b) => [s.at[0] + a * cs + f * sn, s.at[1] + b, s.at[2] - a * sn + f * cs], q = [at(-w, -h), at(w, -h), at(w, h), at(-w, h)], uv = [[x, y + 128], [x + 512, y + 128], [x + 512, y], [x, y]]; for (const o of [0, 1, 2, 0, 2, 3]) { p.push(...q[o]); n.push(sn, 0, cs); u.push(uv[o][0] / 1024, 1 - uv[o][1] / 1024); } });
    const geo = new THREE.BufferGeometry(), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const m = new THREE.Mesh(geo, st(new THREE.MeshLambertMaterial({ map: t }))); m.receiveShadow = true; m.matrixAutoUpdate = false; all.add(m); }
  const boards = new THREE.Group(); for (const s of W.signs) { const m = part([[0, 0, 0, 1.98 * s.k, .56 * s.k, .09, 0xa06d42]]); m.position.set(...s.at); m.rotation.y = s.yaw; boards.add(m); } boards.updateMatrixWorld(true);

  // ---------- the big shadow picture ----------
  function shadows() {
    const N = Math.min(4096, R.capabilities.maxTextureSize, 2048), d = new THREE.DepthTexture(N, N, THREE.UnsignedIntType), rt = new THREE.WebGLRenderTarget(N, N, { depthTexture: d, format: THREE.RedFormat, generateMipmaps: false }); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    const box = new THREE.Box3(), v = new THREE.Vector3(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10); cam.position.copy(SUN).multiplyScalar(300); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); for (const b of W.solids) for (let i = 0; i < 8; i++) box.expandByPoint(v.set(i & 1 ? b.max[0] : b.min[0], i & 2 ? b.max[1] : b.min[1], i & 4 ? b.max[2] : b.min[2]).applyMatrix4(cam.matrixWorldInverse));
    cam.left = box.min.x - 1; cam.right = box.max.x + 1; cam.bottom = box.min.y - 1; cam.top = box.max.y + 1; cam.near = -box.max.z - 2; cam.far = -box.min.z + 2; cam.updateProjectionMatrix(); far.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5 - .0012, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const sc = new THREE.Scene(), flat = new THREE.MeshBasicMaterial({ colorWrite: false }); for (const c of chunks) if (c.m.castShadow) { const m = new THREE.Mesh(c.m.geometry, flat); m.matrixAutoUpdate = false; sc.add(m); } const was = R.getRenderTarget(), auto = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(rt); R.setScissorTest(false); R.clear(true, true, false); R.render(sc, cam); R.setRenderTarget(was); R.shadowMap.enabled = auto; far.map.value = d; flat.dispose();
  }
  shadows();

  const VP = new THREE.Matrix4(), PL = new Float64Array(24); // up to six planes to be on the right side of, four numbers each
  return {
    g: all, boards, tris, chunks,
    // hide every chunk that can't be seen through this opening. sc: the opening on screen. gate: the portal we're looking out of
    cull(proj, cam, sc, vw, vh, gate) {
      const e = VP.multiplyMatrices(proj, cam.matrixWorldInverse).elements, f = cam.matrixWorld.elements; let n = 0;
      for (let i = 0; i < 4; i++) { // left, right, bottom and top of the opening
        const q = i >> 1, s = i & 1 ? -1 : 1, k = -s * ((i & 1 ? sc[q ? 3 : 2] : sc[q]) / (q ? vh : vw) * 2 - 1), a = e[q] * s + e[3] * k, b = e[q + 4] * s + e[7] * k, c = e[q + 8] * s + e[11] * k, l = Math.sqrt(a * a + b * b + c * c);
        PL[n++] = a / l; PL[n++] = b / l; PL[n++] = c / l; PL[n++] = (e[q + 12] * s + e[15] * k) / l;
      }
      PL[n++] = e[3]; PL[n++] = e[7]; PL[n++] = e[11]; PL[n++] = e[15]; if (gate) { PL[n++] = gate.n[0]; PL[n++] = gate.n[1]; PL[n++] = gate.n[2]; PL[n++] = -S.dot(gate.n, gate.c); }
      for (const h of chunks) { const { x, y, z } = h.c, a = x - f[12], b = y - f[13], c = z - f[14]; let ok = h.max > 1e8 || Math.sqrt(a * a + b * b + c * c) - h.r < h.max; for (let i = 0; ok && i < n; i += 4) if (PL[i] * x + PL[i + 1] * y + PL[i + 2] * z + PL[i + 3] < -h.r) ok = false; h.m.visible = ok; }
    },
    showAll() { for (const c of chunks) c.m.visible = true; }
  };
}
