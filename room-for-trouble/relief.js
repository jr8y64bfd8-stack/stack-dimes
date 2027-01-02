// Room for Trouble: what the walls feel like. paint.js says what color every spot is. This says how deep it is, how rough and how much it's in
// the shade of its own bumps, so a lamp can slide over the glaze of a tile, catch on a rivet and get lost in the rust.
//
// Most of it is read off the paint itself: cracks, grout and dirt are dark, and dark is deep and rough. What paint can't say (a rivet sticks out,
// a plate has an edge) gets drawn here once more, in gray: light is high, dark is low. No picture files, like everything else.
import * as THREE from 'three';
import { surface } from './paint.js';

const N = 512, PAINT = 1024, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const gray = v => { const c = Math.round(clamp(v) * 255); return `rgb(${c},${c},${c})`; }, box = (g, v, x, y, w, h) => { g.fillStyle = gray(v); g.fillRect(x, y, w, h); };
// a slab with edges that roll off
const pad = (g, x, y, w, h, top, low, e = 5, r = 5) => { for (let i = 0; i <= e; i++) { g.fillStyle = gray(low + (top - low) * smooth(0, e, i)); g.beginPath(); g.roundRect(x + i, y + i, w - i * 2, h - i * 2, r); g.fill(); } };
const dome = (g, x, y, r, top, low) => { const f = g.createRadialGradient(x, y, 0, x, y, r); for (let i = 0; i <= 5; i++) { const t = i / 5; f.addColorStop(t, gray(low + (top - low) * Math.sqrt(1 - t * t))); } g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
// deep: how strong the bumps are. ink: how much of the depth is read off the paint. rough: of a clean spot, and of a dirty one. dirt: how dark is dirty. rust: does it go blind where it's brown
// draw: the shapes, in the same places as in paint.js (MADE)
const M = PAINT, KIND = {
  tile: { deep: 5.5, ink: .3, rough: [.16, .8], dirt: [.1, .5], draw(g) { box(g, .2, 0, 0, M, M); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { if (x === -1 && !(y & 1)) continue; const q = ((x * 7 + y * 13) % 5 - 2) * .012; pad(g, x * 128 + (y & 1) * 64 + 2, y * 64 + 2, 124, 60, .78 + q, .25, 7, 7); } } },
  slab: { deep: 2.6, ink: .8, rough: [.42, .9], dirt: [.02, .16], draw(g) { box(g, .6, 0, 0, M, M); box(g, .15, 0, 0, M, 7); box(g, .15, 0, 0, 7, M); } },
  conc: { deep: 3.4, ink: .8, rough: [.72, .96], dirt: [.02, .18], draw(g) { box(g, .6, 0, 0, M, M); for (const y of [0, 341, 682]) { box(g, .28, 0, y, M, 6); box(g, .7, 0, y + 6, M, 4); } for (const x of [170, 853]) for (const y of [170, 512, 853]) dome(g, x, y, 14, .05, .6); } },
  block: { deep: 5, ink: .55, rough: [.8, .98], dirt: [.02, .2], draw(g) { box(g, .25, 0, 0, M, M); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) if (x !== -1 || y & 1) pad(g, x * 256 + (y & 1) * 128 + 4, y * 128 + 4, 248, 118, .7, .25, 8, 8); } },
  brick: { deep: 5.5, ink: .5, rough: [.78, .97], dirt: [.02, .2], draw: null },
  steel: { deep: 4, ink: .22, rough: [.34, .7], dirt: [.01, .09], rust: 1, draw(g) { box(g, .5, 0, 0, M, M); for (const v of [0, 512]) { box(g, .12, v, 0, 8, M); box(g, .12, 0, v, M, 8); } for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) for (const [x, y] of [[i * 128 + 64, j * 512 + 40], [i * 128 + 64, j * 512 + 482], [j * 512 + 40, i * 128 + 64], [j * 512 + 482, i * 128 + 64]]) dome(g, x, y, 15, .98, .5); } },
  clad: { deep: 4, ink: .22, rough: [.36, .72], dirt: [.01, .09], rust: 1, draw(g) { const W = M / 3, H = M / 2; box(g, .5, 0, 0, M, M); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) if ((i + j * 2) % 3 === 1) for (let v = i * W + 16; v < (i + 1) * W - 20; v += 32) { const f = g.createLinearGradient(v - 8, 0, v + 24, 0); for (let q = 0; q <= 8; q++) f.addColorStop(q / 8, gray(.5 - .26 * Math.cos((q / 8 - .4) * 6.283))); g.fillStyle = f; g.fillRect(v - 8, j * H + 24, 32, H - 48); }
    for (let i = 0; i < 3; i++) box(g, .1, i * W, 0, 6, M); for (let j = 0; j < 2; j++) box(g, .1, 0, j * H, M, 6); for (let i = 0; i < 3; i++) for (let q = 0; q < 8; q++) for (const s of [17, W - 14]) dome(g, i * W + s, q * 128 + 64, 8, .95, .5); for (let j = 0; j < 2; j++) for (let q = 0; q < 12; q++) for (const s of [18, H - 15]) dome(g, q * M / 12 + 42, j * H + s, 8, .95, .5); } },
  deck: { deep: 4.5, ink: .15, rough: [.34, .8], dirt: [.02, .12], rust: 1, draw(g) { box(g, .35, 0, 0, M, M); const Q = M / 14; for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { g.save(); g.translate((x + .5) * Q, (y + .5) * Q); g.rotate((x + y) & 1 ? .785 : -.785); for (let i = 0; i < 4; i++) { g.fillStyle = gray(.5 + i * .13); g.beginPath(); g.ellipse(0, 0, Q * (.43 - i * .03), Q * (.12 - i * .028), 0, 0, 7); g.fill(); } g.restore(); } } },
  hot: { deep: 2, ink: 1, rough: [.7, .95], dirt: [.05, .3], draw: null }, blank: { deep: 1.6, ink: .9, rough: [.5, .9], dirt: [.05, .4], draw: null },
  walk: { deep: 3.6, ink: .9, rough: [.62, .95], dirt: [.02, .2], draw: null }, road: { deep: 3, ink: 1, rough: [.6, .95], dirt: [.01, .1], draw: null }, grass: { deep: 3.4, ink: 1, rough: [.9, 1], dirt: [.02, .2], draw: null }, earth: { deep: 4, ink: 1, rough: [.9, 1], dirt: [.02, .2], draw: null }
};

// the average around every spot, r to each side. It joins up at the edges, like the paint does
function blur(a, n, r) { const b = new Float32Array(n * n), c = new Float32Array(n * n), k = 1 / (r * 2 + 1), m = n - 1; for (let y = 0; y < n; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * n + (x & m)]; for (let x = 0; x < n; x++) { b[y * n + x] = s * k; s += a[y * n + (x + r + 1 & m)] - a[y * n + (x - r & m)]; } } for (let x = 0; x < n; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[(y & m) * n + x]; for (let y = 0; y < n; y++) { c[y * n + x] = s * k; s += b[(y + r + 1 & m) * n + x] - b[(y - r & m) * n + x]; } } return c; }

// red and green: which way the spot leans. blue: how rough. alpha: how much light gets down there
export function work(kind, paint, shape, n = N) {
  const K = KIND[kind] || KIND.conc, H = new Float32Array(n * n), L = new Float32Array(n * n), out = new Uint8Array(n * n * 4), m = n - 1;
  for (let i = 0; i < n * n; i++) { const r = paint[i * 4] / 255, g = paint[i * 4 + 1] / 255, b = paint[i * 4 + 2] / 255; L[i] = r * .3 + g * .59 + b * .11; }
  for (let i = 0; i < n * n; i++) H[i] = (shape ? shape[i * 4] / 255 : .5) + K.ink * (L[i] - .5); const soft = blur(H, n, 5), wide = blur(soft, n, 9);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, j = ((n - 1 - y) * n + x) * 4, a = y * n, u = (y + 1 & m) * n, d = (y - 1 & m) * n, l = x - 1 & m, r = x + 1 & m, dx = (H[a + r] - H[a + l]) * K.deep, dy = (H[d + x] - H[u + x]) * K.deep, z = 1 / Math.sqrt(dx * dx + dy * dy + 1); // (the page counts from the top, the walls from the bottom)
    const R = paint[i * 4] / 255, B = paint[i * 4 + 2] / 255, G = paint[i * 4 + 1] / 255, lin = L[i] * L[i], dirty = 1 - smooth(K.dirt[0], K.dirt[1], lin), rust = K.rust ? smooth(.06, .22, R - G * .8) : 0, low = clamp(.5 + (H[i] - wide[i]) * 1.1 + (H[i] - soft[i]) * 1.6);
    out[j] = (.5 - .5 * dx * z) * 255; out[j + 1] = (.5 - .5 * dy * z) * 255; out[j + 2] = clamp(K.rough[0] + (K.rough[1] - K.rough[0]) * dirty + rust * .35 + (.5 - Math.min(.5, low)) * .5, .08, 1) * 255; out[j + 3] = clamp(.42 + low * 1.16) * 255;
  } return out;
}
const MADE = {}; export const relief = (kind, aniso = 4) => MADE[kind] ||= (() => {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(surface(kind).image, 0, 0, N, N); const paint = g.getImageData(0, 0, N, N).data, K = KIND[kind]; let shape = null; if (K?.draw) { g.setTransform(N / M, 0, 0, N / M, 0, 0); K.draw(g); g.setTransform(1, 0, 0, 1, 0, 0); shape = g.getImageData(0, 0, N, N).data; }
  const t = new THREE.DataTexture(work(kind, paint, shape), N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, aniso); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; c.width = 0; return t;
})();
export const kinds = Object.keys(KIND);

// ---------- for the shaders ----------
// turns the corner of a wall into the corner of a bump, without being told which way the paint runs. Needs: normal, vViewPosition, vMapUv
export const BUMPY = `vec3 bumpy(vec3 n,vec3 p,vec2 uv,vec2 b){vec3 q0=dFdx(p),q1=dFdy(p);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,n),c=cross(n,q0),T=a*s0.x+c*s1.x,B=a*s0.y+c*s1.y;float d=max(dot(T,T),dot(B,B));return d<=0.?n:normalize((T*b.x+B*b.y)*inversesqrt(d)+n);}`;
// what a lamp leaves on something that shines. n, v, l: where it faces, where you are, where the lamp is. r: how rough
export const GLINT = 'float glint(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=max(r*r,.03),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),nl=max(dot(n,l),0.),d=nh*nh*(a*a-1.)+1.;return nl*(a*a)/(d*d)*(.04+.96*pow(1.-min(vh,1.),5.))*.25/max(vh*vh*(a+.5),.05);}';
