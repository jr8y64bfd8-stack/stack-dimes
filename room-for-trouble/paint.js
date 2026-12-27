// Room for Trouble: the paint. Tile, concrete, thirty years of dirt, the signs, and everything people wrote on the walls.
// All of it gets painted here, once, while the game starts. There are no picture files.
//
// surface(kind): what a wall, floor or ceiling is made of. SIZE says how many meters one picture covers.
// signs(): one big sheet with every sign, poster and tag. spotOf(name) says where on the sheet, RATIO(name) its shape.
// doorArt(): the doors you spray, two outlines and what goes on the piece of wall that swings open.
import * as THREE from 'three';
import { SHOT } from './gear.js';

// ---------- tools ----------
let q = 7; export const rnd = (a = 1, b) => { q = (q * 48271) % 2147483647; const r = q / 2147483647; return b === undefined ? r * a : a + r * (b - a); }, reseed = n => { q = n; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f?.(c.getContext('2d'), w, h); return c; };
const css = (c, a = 1, k = 1) => `rgba(${[c >> 16, c >> 8 & 255, c & 255].map(v => clamp(Math.round(v * k), 0, 255)).join()},${a})`;
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, round = (g, c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export const FONTS = ['400 40px Marker', '800 40px Transit', '400 40px Bungee'];
const MARKER = 'Marker,"Marker Felt","Comic Sans MS",cursive', TRANSIT = 'Transit,"Helvetica Neue",Arial,sans-serif', BLOCK = 'Bungee,Impact,"Arial Black",sans-serif';

// clouds that repeat without a seam, 0 to 1. The same ones get asked for again and again, so the last few are kept
const KEPT = new Map(); function noise(w, h, cells, oct = 5, seed = 1, gain = .55) {
  const key = [w, h, cells, oct, seed, gain].join(); if (KEPT.has(key)) return KEPT.get(key); const out = new Float32Array(w * h); let amp = 1, sum = 0, z = seed * 7919 + 13; const next = () => (z = (z * 48271) % 2147483647) / 2147483647;
  for (let o = 0; o < oct; o++) { const n = cells << o, m = Math.max(1, Math.round(n * h / w)), G = Float32Array.from({ length: n * m }, next), X0 = new Int32Array(w), X1 = new Int32Array(w), SX = new Float32Array(w); for (let x = 0; x < w; x++) { const f = x / w * n, i = Math.floor(f), t = f - i; X0[x] = i % n; X1[x] = (i + 1) % n; SX[x] = t * t * (3 - 2 * t); }
    for (let y = 0; y < h; y++) { const f = y / h * m, i = Math.floor(f), t = f - i, sy = t * t * (3 - 2 * t), a = i % m * n, b = (i + 1) % m * n, at = y * w; for (let x = 0; x < w; x++) { const s = SX[x], i0 = X0[x], i1 = X1[x], u = G[a + i0], v = G[b + i0], p = u + (G[a + i1] - u) * s; out[at + x] += amp * (p + (v + (G[b + i1] - v) * s - p) * sy); } }
    sum += amp; amp *= gain; }
  let lo = 9, hi = -9; for (let i = 0; i < out.length; i++) { const v = out[i] /= sum; if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  if (KEPT.size > 12) KEPT.delete(KEPT.keys().next().value); KEPT.set(key, out); return out;
}
// blotches of one color. lo to hi: where the clouds start to count. Wide soft ones are worked out at half the size
function dirt(g, w, h, { cells = 4, oct = 5, seed = 1, lo = .45, hi = .7, c = [40, 28, 20], a = .6, op = 'source-over', gain = .55 } = {}) {
  const D = w * h > 9e4 && hi - lo > .05 ? 2 : 1, W = Math.ceil(w / D), H = Math.ceil(h / D), n = noise(W, H, cells, D > 1 ? Math.min(oct, 5) : oct, seed, gain), k = canvas(W, H), kg = k.getContext('2d'), im = kg.createImageData(W, H), d = new Uint32Array(im.data.buffer), rgb = c[0] | c[1] << 8 | c[2] << 16;
  for (let i = 0; i < n.length; i++) d[i] = (rgb | Math.round(smooth(lo, hi, n[i]) * a * 255) << 24) >>> 0; kg.putImageData(im, 0, 0); g.save(); g.globalCompositeOperation = op; g.drawImage(k, 0, 0, w, h); g.restore(); k.width = 0; // (phones are slow to let go of a canvas)
}
const runs = (g, w, h, n, { c = '30,20,14', a = .5, len = [60, 420], wide = [2, 12] } = {}) => { for (let i = 0; i < n; i++) { const x = rnd(w), y = rnd(h), l = rnd(...len), d = rnd(...wide); for (const o of y + l > h ? [0, -h] : [0]) { const z = g.createLinearGradient(0, y + o, 0, y + o + l); z.addColorStop(0, `rgba(${c},${a * (.4 + .6 * (i * .618 % 1))})`); z.addColorStop(1, `rgba(${c},0)`); g.fillStyle = z; g.fillRect(x, y + o, d, l); if (x + d > w) g.fillRect(x - w, y + o, d, l); } } }; // water has been coming down here for a while
const specks = (g, w, h, n, c, s = [1, 4]) => { for (let i = 0; i < n; i++) { const d = rnd(...s); R(g, c[i % c.length], rnd(w), rnd(h), d * rnd(.6, 2), d); } };
const scratches = (g, w, h, n, c = 'rgba(255,255,255,.1)', l = [10, 90]) => { g.strokeStyle = c; for (let i = 0; i < n; i++) { const x = rnd(w), y = rnd(h), a = rnd(6.3), d = rnd(...l); g.lineWidth = rnd(.6, 2.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); g.stroke(); } };
const cracks = (g, w, h, n, c = 'rgba(20,16,14,.8)') => { for (let i = 0; i < n; i++) { let x = rnd(w), y = rnd(h), a = rnd(6.3); g.strokeStyle = c; g.lineWidth = rnd(1.4, 3.4); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < rnd(14, 46); k++) { a += rnd(-.7, .7); x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); if (rnd() < .09) { g.stroke(); g.lineWidth *= .7; } } g.stroke(); } };
// text on one or more lines, made smaller until it fits
function words(g, t, x, y, size, font, { fill = '#111', gap = 1.04, max = 0 } = {}) { const L = t.split('\n'); let z = size; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill; const set = () => { g.font = `${font === TRANSIT ? 800 : 400} ${z}px ${font}`; }; set(); while (max && z > 8 && Math.max(...L.map(l => g.measureText(l).width)) > max) { z -= 2; set(); } L.forEach((l, i) => g.fillText(l, x, y + (i - (L.length - 1) / 2) * z * gap)); }
// a soft edge. Not every phone's canvas can blur, so there it's the shadow of something drawn far off the side of the picture
let can = null; const soft = (g, b, color, f) => { can ??= 'filter' in CanvasRenderingContext2D.prototype; g.save(); if (can) { g.filter = `blur(${b}px)`; f(g); } else { const m = g.getTransform(), far = 6000; g.setTransform(1, 0, 0, 1, -far, 0); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); g.shadowColor = color; g.shadowBlur = b * 2; g.shadowOffsetX = far; f(g); } g.restore(); };
// a line out of a spray can: a soft edge, a hard middle, stray dots, and drips where it sat too long
function spray(g, pts, w, c, { a = 1, fuzz = .5, dots = 40, drip = 0, k = 1 } = {}) {
  const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); }; g.save(); g.lineCap = g.lineJoin = 'round'; for (const [s, b, o] of [[1.7, w * fuzz * .8, .28], [1.2, w * fuzz * .34, .6], [.86, w * .06, 1]]) soft(g, b, css(c, 1, k), () => { g.strokeStyle = css(c, a * o, k); g.lineWidth = w * s; path(); g.stroke(); }); g.restore();
  let L = 0; const seg = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); L += l; return l; }), at = t => { let v = t * L, i = 0; while (i < seg.length - 1 && v > seg[i]) v -= seg[i++]; const f = v / (seg[i] || 1); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };
  for (let i = 0; i < dots * L / 200; i++) { const p = at(rnd()), r = w * (.5 + rnd() ** 2 * 1.3), h = rnd(6.3); g.fillStyle = css(c, rnd(.2, .8), k); dot(g, p[0] + Math.cos(h) * r, p[1] + Math.sin(h) * r, rnd(.6, 2.6)); }
  for (let i = 0; i < drip; i++) { const p = at(rnd()), l = rnd(w * 1.2, w * 6), d = rnd(w * .1, w * .2); R(g, css(c, 1, k), p[0] - d / 2, p[1], d, l); dot(g, p[0], p[1] + l, d * .85); }
}

// ---------- what the place is made of ----------
export const SIZE = { tile: 1.44, slab: 2.6, conc: 3, block: 1.6, steel: 1.5, clad: 4.8, deck: 1.4, hot: 1.6, blank: 4, brick: 1.8, walk: 2.4, road: 5, grass: 4, earth: 7 };
const N = 1024, MADE = {
  tile(g) { // white tile, once
    reseed(101); const W = 128, H = 64; R(g, '#4a443a', 0, 0, N, N);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const r = rnd(), k = rnd(.9, 1.06), X = x * W + (y & 1) * W / 2, Y = y * H, gone = rnd() < .035; if (x === -1 && !(y & 1)) continue;
      if (gone) { R(g, '#5d5244', X + 3, Y + 3, W - 6, H - 6); for (let i = 0; i < 4; i++) R(g, 'rgba(0,0,0,.3)', X + 6, Y + 8 + i * 13, W - 12, 5); continue; }
      const c = (r < .05 ? [178, 174, 154] : r < .1 ? [200, 204, 194] : [222, 222, 210]).map(v => Math.round(v * k)); round(g, `rgb(${c})`, X + 3, Y + 3, W - 6, H - 6, 5); R(g, 'rgba(255,255,250,.5)', X + 7, Y + 5, W - 14, 3); R(g, 'rgba(255,255,250,.5)', X + 5, Y + 7, 3, H - 14); R(g, 'rgba(60,50,30,.28)', X + 7, Y + H - 8, W - 14, 4);
      if (r > .94) { g.strokeStyle = 'rgba(50,42,30,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X + rnd(20, 60), Y + 4); g.lineTo(X + rnd(40, 80), Y + rnd(20, 40)); g.lineTo(X + rnd(50, 110), Y + H - 4); g.stroke(); } }
    dirt(g, N, N, { cells: 3, seed: 5, lo: .42, hi: .9, c: [40, 40, 34], a: .4 }); dirt(g, N, N, { cells: 2, seed: 9, lo: .5, hi: .95, c: [16, 17, 15], a: .26 }); dirt(g, N, N, { cells: 6, seed: 14, lo: .66, hi: .8, c: [110, 72, 34], a: .4 }); runs(g, N, N, 54, { c: '34,28,18', a: .46, len: [90, 560], wide: [3, 18] }); runs(g, N, N, 16, { c: '110,62,26', a: .4, len: [80, 360], wide: [3, 10] });
  },
  slab(g) { // the platform: ground stone, thirty years of chewing gum
    reseed(111); R(g, '#65625a', 0, 0, N, N); specks(g, N, N, 9000, ['rgba(255,250,236,.09)', 'rgba(0,0,0,.12)', 'rgba(150,120,80,.1)', 'rgba(60,80,76,.12)'], [1, 5]); dirt(g, N, N, { cells: 4, seed: 6, lo: .4, hi: .8, c: [36, 33, 28], a: .7 }); dirt(g, N, N, { cells: 2, seed: 9, lo: .5, hi: .9, c: [18, 17, 15], a: .7 });
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(20,19,18,${rnd(.4, .85)})`; g.beginPath(); g.ellipse(rnd(N), rnd(N), rnd(5, 14), rnd(5, 12), rnd(3), 0, 7); g.fill(); } cracks(g, N, N, 9); R(g, 'rgba(14,13,12,.9)', 0, 0, N, 7); R(g, 'rgba(14,13,12,.9)', 0, 0, 7, N); scratches(g, N, N, 60, 'rgba(230,226,214,.1)', [20, 160]);
  },
  conc(g) { // concrete, with the marks of the boards it was poured in
    reseed(121); R(g, '#6d6b64', 0, 0, N, N); specks(g, N, N, 2600, ['rgba(255,250,236,.06)', 'rgba(0,0,0,.14)'], [1, 6]); dirt(g, N, N, { cells: 3, seed: 5, lo: .3, hi: .9, c: [18, 17, 16], a: .58 }); for (const y of [0, 341, 682]) { R(g, 'rgba(10,10,10,.6)', 0, y, N, 6); R(g, 'rgba(255,255,240,.06)', 0, y + 6, N, 3); } for (const x of [170, 853]) for (const y of [170, 512, 853]) { g.fillStyle = 'rgba(10,10,10,.75)'; dot(g, x, y, 13); g.fillStyle = 'rgba(255,255,240,.07)'; dot(g, x + 2, y + 4, 12); g.fillStyle = 'rgba(14,14,14,.8)'; dot(g, x, y, 10); }
    runs(g, N, N, 56, { c: '12,11,10', a: .56, len: [120, 700], wide: [4, 22] }); runs(g, N, N, 14, { c: '190,186,170', a: .22, len: [100, 420], wide: [3, 9] }); cracks(g, N, N, 4, 'rgba(12,11,10,.7)');
  },
  block(g) { // cinder blocks, laid in a hurry
    reseed(131); const W = 256, H = 128; R(g, '#3f3d38', 0, 0, N, N); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { if (x === -1 && !(y & 1)) continue; const X = x * W + (y & 1) * W / 2, Y = y * H, k = rnd(.84, 1.08), j = rnd(-2, 2); round(g, `rgb(${[118, 115, 106].map(v => Math.round(v * k))})`, X + 5, Y + 5 + j, W - 10, H - 11, 6); R(g, 'rgba(255,255,240,.1)', X + 10, Y + 7 + j, W - 20, 4); R(g, 'rgba(0,0,0,.24)', X + 10, Y + H - 14 + j, W - 20, 6); for (let i = 0; i < 3; i++) R(g, 'rgba(190,186,172,.5)', X + rnd(8, W - 60), Y + H - 9 + j, rnd(18, 56), rnd(5, 13)); }
    specks(g, N, N, 7000, ['rgba(255,250,236,.09)', 'rgba(0,0,0,.2)'], [1, 5]); dirt(g, N, N, { cells: 3, seed: 5, lo: .35, hi: .9, c: [20, 20, 18], a: .7 }); runs(g, N, N, 40, { c: '14,14,12', a: .5, len: [120, 560], wide: [4, 20] });
  },
  steel(g) { // painted once, rusted since, and greased where it moves. Nothing sticks to it
    reseed(141); R(g, '#2f5a4a', 0, 0, N, N); dirt(g, N, N, { cells: 3, seed: 12, lo: .3, hi: .8, c: [20, 14, 10], a: .45 }); specks(g, N, N, 900, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.12)'], [1, 6]); dirt(g, N, N, { cells: 5, oct: 6, seed: 14, lo: .5, hi: .53, c: [122, 62, 30], a: 1, gain: .68 }); dirt(g, N, N, { cells: 5, oct: 6, seed: 14, lo: .56, hi: .66, c: [66, 34, 22], a: .9, gain: .68 }); dirt(g, N, N, { cells: 30, oct: 3, seed: 20, lo: .55, hi: .8, c: [176, 98, 48], a: .28 });
    for (const v of [0, 512]) { R(g, 'rgba(8,8,8,.8)', v, 0, 7, N); R(g, 'rgba(8,8,8,.8)', 0, v, N, 7); R(g, 'rgba(255,240,210,.12)', v + 7, 0, 4, N); R(g, 'rgba(255,240,210,.12)', 0, v + 7, N, 4); } for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) for (const [x, y] of [[i * 128 + 64, j * 512 + 40], [i * 128 + 64, j * 512 + 482], [j * 512 + 40, i * 128 + 64], [j * 512 + 482, i * 128 + 64]]) { g.fillStyle = 'rgba(0,0,0,.6)'; dot(g, x + 3, y + 5, 15); g.fillStyle = '#4a4038'; dot(g, x, y, 13); g.fillStyle = 'rgba(255,230,200,.22)'; dot(g, x - 4, y - 5, 5); } runs(g, N, N, 40, { c: '70,34,18', a: .6, len: [60, 380], wide: [3, 12] }); runs(g, N, N, 18, { c: '8,8,8', a: .7, len: [140, 700], wide: [10, 40] });
  },
  clad(g) { // whole walls of it: big plates, some of them ribbed, and the rust starts where the water stays. It repeats a lot later than steel does
    reseed(147); const W = N / 3, H = N / 2, rust = (x, y, w, h, seed, side) => { // thick at the bottom (or along the seam), and gone a bit higher up
      const c = canvas(N, N, q => { dirt(q, N, N, { cells: 6, oct: 5, seed, lo: .43, hi: .56, c: [118, 60, 30], a: .95, gain: .62 }); dirt(q, N, N, { cells: 7, oct: 5, seed: seed + 3, lo: .56, hi: .7, c: [62, 32, 22], a: .85, gain: .62 }); q.globalCompositeOperation = 'destination-in'; const f = side ? q.createLinearGradient(x, 0, x + w, 0) : q.createLinearGradient(0, y, 0, y + h); if (side) { f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(.5, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); } else { f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(.75, '#000'); } q.fillStyle = f; q.fillRect(0, 0, N, N); }); g.drawImage(c, x, y, w, h, x, y, w, h); }; R(g, '#2f5a4a', 0, 0, N, N);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const x = i * W, y = j * H, k = rnd(-.2, .14); R(g, k < 0 ? `rgba(0,0,0,${-k})` : `rgba(255,255,255,${k * .5})`, x, y, W, H); if ((i + j * 2) % 3 === 1) for (let v = x + 16; v < x + W - 20; v += 32) { R(g, 'rgba(0,0,0,.2)', v, y + 24, 10, H - 48); R(g, 'rgba(255,255,255,.08)', v + 10, y + 24, 6, H - 48); } }
    dirt(g, N, N, { cells: 3, seed: 12, lo: .3, hi: .8, c: [20, 14, 10], a: .42 }); specks(g, N, N, 700, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.12)'], [1, 5]); rust(0, H - 200, W, 200, 31); rust(W, N - 280, W * 2, 280, 33); rust(W * 2, H - 120, W, 120, 35); rust(W - 90, H, 180, H, 37, true); rust(W * 2 - 80, 0, 160, H, 39, true);
    for (let i = 0; i < 3; i++) { R(g, 'rgba(8,8,8,.75)', i * W, 0, 5, N); R(g, 'rgba(255,240,210,.1)', i * W + 5, 0, 3, N); } for (let j = 0; j < 2; j++) { R(g, 'rgba(8,8,8,.75)', 0, j * H, N, 5); R(g, 'rgba(255,240,210,.1)', 0, j * H + 5, N, 3); }
    const rivet = (x, y) => { g.fillStyle = 'rgba(0,0,0,.55)'; dot(g, x + 1.5, y + 2.5, 7.5); g.fillStyle = '#3f4a42'; dot(g, x, y, 6.5); g.fillStyle = 'rgba(255,240,220,.25)'; dot(g, x - 2, y - 2.5, 2.4); }; for (let i = 0; i < 3; i++) for (let q = 0; q < 8; q++) for (const s of [17, W - 14]) rivet(i * W + s, q * 128 + 64); for (let j = 0; j < 2; j++) for (let q = 0; q < 12; q++) for (const s of [18, H - 15]) rivet(q * N / 12 + 42, j * H + s);
    runs(g, N, N, 22, { c: '70,34,18', a: .5, len: [60, 300], wide: [2, 8] }); runs(g, N, N, 12, { c: '8,8,8', a: .55, len: [120, 500], wide: [6, 22] });
  },
  deck(g) { // steel you walk on: little bars, one way and the other, so nobody slips
    reseed(149); R(g, '#4d5254', 0, 0, N, N); dirt(g, N, N, { cells: 3, seed: 22, lo: .3, hi: .8, c: [24, 20, 16], a: .5 }); const S = N / 14; for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const cx = (x + .5) * S, cy = (y + .5) * S; g.save(); g.translate(cx, cy); g.rotate((x + y) & 1 ? .785 : -.785); g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(2, 4, S * .44, S * .13, 0, 0, 7); g.fill(); g.fillStyle = '#6d7375'; g.beginPath(); g.ellipse(0, 0, S * .42, S * .11, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(-1, -3, S * .36, S * .045, 0, 0, 7); g.fill(); g.restore(); }
    dirt(g, N, N, { cells: 5, oct: 5, seed: 26, lo: .52, hi: .8, c: [92, 56, 32], a: .55, gain: .6 }); for (const v of [0]) { R(g, 'rgba(8,8,8,.8)', v, 0, 8, N); R(g, 'rgba(8,8,8,.8)', 0, v, N, 8); R(g, 'rgba(255,255,255,.1)', v + 8, 0, 4, N); R(g, 'rgba(255,255,255,.1)', 0, v + 8, N, 4); } specks(g, N, N, 700, ['rgba(255,255,255,.06)', 'rgba(0,0,0,.16)'], [1, 5]);
  },
  hot(g) { // the heating. It works now
    reseed(151); R(g, '#ff7a20', 0, 0, N, N); dirt(g, N, N, { cells: 5, seed: 5, lo: .3, hi: .8, c: [255, 214, 110], a: .95 }); dirt(g, N, N, { cells: 4, seed: 9, lo: .5, hi: .9, c: [150, 24, 6], a: .85 }); for (let i = 0; i < 700; i++) { g.fillStyle = ['rgba(60,10,4,.6)', 'rgba(255,240,190,.55)', 'rgba(120,20,6,.6)'][i % 3]; g.beginPath(); g.ellipse(rnd(N), rnd(N), rnd(6, 26), rnd(5, 18), rnd(3), 0, 7); g.fill(); }
    for (let i = 0; i < 8; i++) { const v = i * 128 + 44; R(g, 'rgba(30,8,4,.5)', 0, v - 8, N, 52); R(g, '#241a18', 0, v, N, 36); R(g, 'rgba(255,170,90,.5)', 0, v, N, 3); R(g, 'rgba(255,120,50,.35)', 0, v + 33, N, 3); } for (let i = 0; i < 4; i++) { const v = i * 256 + 110; R(g, '#2b1f1c', v, 0, 26, N); R(g, 'rgba(255,170,90,.4)', v, 0, 3, N); for (let j = 0; j < 8; j++) { g.fillStyle = '#120c0b'; dot(g, v + 13, j * 128 + 62, 8); } } specks(g, N, N, 1600, ['rgba(0,0,0,.25)', 'rgba(255,200,120,.1)'], [1, 6]);
  },
  blank(g) { // a billboard nobody has rented. New white paper over a lot of old paper
    reseed(161); R(g, '#ece8dc', 0, 0, N, N); for (let i = 0; i < 4; i++) { R(g, 'rgba(120,110,90,.32)', i * 256, 0, 3, N); R(g, 'rgba(255,255,255,.6)', i * 256 + 3, 0, 4, N); R(g, 'rgba(120,110,90,.24)', 0, i * 256 + 90, N, 3); } dirt(g, N, N, { cells: 3, seed: 5, lo: .45, hi: .95, c: [150, 138, 110], a: .34 }); dirt(g, N, N, { cells: 9, seed: 12, lo: .62, hi: .7, c: [255, 255, 250], a: .4 }); scratches(g, N, N, 90, 'rgba(120,110,90,.22)', [20, 200]); runs(g, N, N, 14, { c: '120,104,76', a: .2, len: [120, 500], wide: [3, 12] });
  },
  // the rest is only outside: what was up on the street the night the line came loose
  brick(g) { // laid by people who had time. Soot since
    reseed(171); const W = 128, H = N / 24; R(g, '#3a342e', 0, 0, N, N); for (let y = 0; y < 24; y++) for (let x = -1; x < 8; x++) { if (x === -1 && !(y & 1)) continue; const X = x * W + (y & 1) * W / 2, Y = y * H, r = rnd(), k = rnd(.8, 1.12), c = r < .12 ? [92, 66, 54] : r < .2 ? [150, 96, 72] : r < .24 ? [66, 56, 50] : [126, 72, 54]; if (rnd() < .012) { R(g, 'rgba(12,10,9,.8)', X + 3, Y + 3, W - 6, H - 6); continue; } round(g, `rgb(${c.map(v => Math.round(v * k))})`, X + 4, Y + 4 + rnd(-1, 1), W - 8, H - 8, 4); R(g, 'rgba(255,220,190,.13)', X + 8, Y + 5, W - 16, 3); R(g, 'rgba(0,0,0,.26)', X + 8, Y + H - 9, W - 16, 4); }
    specks(g, N, N, 5200, ['rgba(255,230,210,.08)', 'rgba(0,0,0,.18)'], [1, 5]); dirt(g, N, N, { cells: 3, seed: 5, lo: .4, hi: .9, c: [20, 17, 15], a: .72 }); dirt(g, N, N, { cells: 5, seed: 9, lo: .6, hi: .8, c: [196, 184, 164], a: .16 }); runs(g, N, N, 46, { c: '14,12,10', a: .5, len: [120, 640], wide: [4, 22] }); runs(g, N, N, 12, { c: '206,196,176', a: .18, len: [80, 380], wide: [3, 9] });
  },
  walk(g) { // paving stones, sixty centimeters each
    reseed(181); const W = N / 4; R(g, '#2b2925', 0, 0, N, N); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const k = rnd(.82, 1.08), X = x * W, Y = y * W; g.save(); g.translate(X + W / 2, Y + W / 2); g.rotate(rnd(-.006, .006)); round(g, `rgb(${[120, 115, 104].map(v => Math.round(v * k))})`, -W / 2 + 5, -W / 2 + 5, W - 10, W - 10, 7); R(g, 'rgba(255,250,236,.12)', -W / 2 + 10, -W / 2 + 6, W - 20, 4); R(g, 'rgba(0,0,0,.2)', -W / 2 + 10, W / 2 - 11, W - 20, 5); g.restore(); }
    specks(g, N, N, 8000, ['rgba(255,250,236,.08)', 'rgba(0,0,0,.14)', 'rgba(150,120,80,.08)'], [1, 5]); dirt(g, N, N, { cells: 8, seed: 6, lo: .4, hi: .9, c: [34, 31, 27], a: .5 }); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(22,21,20,${rnd(.35, .8)})`; g.beginPath(); g.ellipse(rnd(N), rnd(N), rnd(5, 13), rnd(5, 11), rnd(3), 0, 7); g.fill(); } cracks(g, N, N, 8, 'rgba(18,16,14,.75)'); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(74,92,52,${rnd(.25, .6)})`; const a = rnd() < .5, v = Math.floor(rnd(4)) * W; dot(g, a ? v + rnd(-5, 5) : rnd(N), a ? rnd(N) : v + rnd(-5, 5), rnd(3, 9)); }
  },
  road(g, n) { // asphalt, patched, and patched again
    reseed(191); R(g, '#48474a', 0, 0, n, n); specks(g, n, n, 9000, ['rgba(255,250,244,.16)', 'rgba(0,0,0,.22)', 'rgba(170,160,150,.12)'], [1, 3]); dirt(g, n, n, { cells: 7, seed: 6, lo: .35, hi: .9, c: [20, 20, 22], a: .42 }); for (let i = 0; i < 2; i++) { const w = rnd(60, 150), h = rnd(44, 90), x = rnd(n - w), y = rnd(n - h); R(g, 'rgba(26,26,29,.3)', x, y, w, h); g.strokeStyle = 'rgba(10,10,11,.5)'; g.lineWidth = 2; g.strokeRect(x, y, w, h); } for (let i = 0; i < 3; i++) { const x = rnd(40, n - 40), y = rnd(40, n - 40), r = rnd(14, 38), f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(8,8,10,.7)'); f.addColorStop(1, 'rgba(8,8,10,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); } g.save(); g.scale(.6, .6); cracks(g, n / .6, n / .6, 12, 'rgba(10,10,11,.85)'); g.restore();
  },
  grass(g, n) { // nobody has mowed since Tuesday
    reseed(201); R(g, '#424d2c', 0, 0, n, n); dirt(g, n, n, { cells: 7, seed: 6, lo: .3, hi: .8, c: [32, 40, 24], a: .62 }); dirt(g, n, n, { cells: 9, seed: 14, lo: .55, hi: .85, c: [128, 118, 66], a: .34 }); dirt(g, n, n, { cells: 11, seed: 9, lo: .68, hi: .8, c: [58, 46, 34], a: .55 }); const C = ['110,128,62', '70,92,44', '148,146,84', '40,54,28', '92,116,58']; for (let i = 0; i < 7600; i++) { const x = rnd(n), y = rnd(n), a = rnd(-.7, .7) - 1.57, l = rnd(4, 13); g.strokeStyle = `rgba(${C[i % 5]},${rnd(.3, .8)})`; g.lineWidth = rnd(.8, 1.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  },
  earth(g, n) { // what a city stands on: fill, clay, bits of the city before it
    reseed(211); R(g, '#4a4038', 0, 0, n, n); dirt(g, n, n, { cells: 3, seed: 6, lo: .3, hi: .8, c: [26, 21, 18], a: .8 }); for (let y = 0; y < 7; y++) { const v = y * n / 7 + rnd(-14, 14), c = ['110,84,60', '60,58,60', '92,62,44'][y % 3]; for (let x = 0; x < n; x += 8) R(g, `rgba(${c},${rnd(.12, .4)})`, x, v + Math.sin(x / n * 12.566) * 9, 9, rnd(8, 30)); } for (let i = 0; i < 260; i++) { const k = rnd(.6, 1.2), s = rnd(3, 13); g.fillStyle = `rgba(${[126, 118, 106].map(v => Math.round(v * k))},.75)`; g.beginPath(); g.ellipse(rnd(n), rnd(n), s, s * rnd(.5, .9), rnd(3), 0, 7); g.fill(); } for (let i = 0; i < 26; i++) R(g, `rgba(140,78,58,${rnd(.4, .8)})`, rnd(n), rnd(n), rnd(10, 22), rnd(5, 9)); specks(g, n, n, 5000, ['rgba(255,240,220,.08)', 'rgba(0,0,0,.22)'], [1, 5]); cracks(g, n, n, 5, 'rgba(10,8,7,.6)');
  }
}, HALF = new Set(['road', 'grass', 'earth']), READY = {}; // HALF: nobody ever stands with his nose against these
const rep = (c, aniso) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
export const surface = (kind, aniso = 8) => READY[kind] ||= rep(canvas(HALF.has(kind) ? N / 2 : N, HALF.has(kind) ? N / 2 : N, MADE[kind]), aniso);
// its color from far away
export const mean = kind => { const half = canvas(64, 64); half.getContext('2d').drawImage(surface(kind).image, 0, 0, 64, 64); const d = half.getContext('2d').getImageData(0, 0, 64, 64).data, s = [0, 0, 0], one = new THREE.Color(); for (let i = 0; i < d.length; i += 4) { one.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace); s[0] += one.r; s[1] += one.g; s[2] += one.b; } return new THREE.Color(...s.map(v => v / 4096)); };
// the green line that runs along the bottom of the tile walls, and the thin one over your head. Little squares, 8 cm each. One picture is 2.56 m
export const band = (aniso = 8) => READY.band ||= rep(canvas(1024, 128, g => { reseed(5); R(g, '#231f18', 0, 0, 1024, 128); for (let y = 0; y < 4; y++) for (let x = 0; x < 32; x++) { const k = rnd(.75, 1.2), c = (x + y) % 8 === 3 ? [178, 130, 52] : [44, 86, 70]; if (rnd() < .02) continue; R(g, `rgb(${c.map(v => Math.round(v * k))})`, x * 32 + 2, y * 32 + 2, 28, 28); R(g, 'rgba(255,255,255,.24)', x * 32 + 4, y * 32 + 3, 24, 2); } dirt(g, 1024, 128, { cells: 14, seed: 5, lo: .45, hi: .9, c: [16, 14, 10], a: .6 }); }), aniso);
// where the floor is wet: red for the big puddles, green for the ripples
export const damp = () => READY.damp ||= (() => { const M = 512, a = noise(M, M, 3, 5, 11, .5), b = noise(M, M, 12, 3, 14), c = canvas(M, M), g = c.getContext('2d'), im = g.createImageData(M, M); for (let i = 0; i < M * M; i++) { im.data[i * 4] = a[i] * 255; im.data[i * 4 + 1] = b[i] * 255; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); const t = rep(c, 1); t.colorSpace = THREE.NoColorSpace; return t; })(); // (soft clouds: looking at them up close costs a phone a lot and shows nothing more)

// ---------- signs, posters and tags ----------
const paper = (g, w, h, c = '#efe8d2') => { R(g, c, 0, 0, w, h); }, old = (g, w, h, a = .5) => dirt(g, w, h, { cells: 3, seed: 5, lo: .5, hi: .95, c: [70, 56, 32], a });
const enamel = (t, sub) => (g, w, h) => { reseed(3); round(g, '#e8e2cc', 0, 0, w, h, h * .12); round(g, '#1f4a3c', h * .06, h * .06, w - h * .12, h * .88, h * .08); words(g, t, w / 2, h * (sub ? .4 : .54), h * (sub ? .5 : .66), TRANSIT, { fill: '#efe8d2', max: w - h * .5 }); if (sub) words(g, sub, w / 2, h * .76, h * .24, TRANSIT, { fill: '#e0b23a', max: w - h * .5 }); dirt(g, w, h, { cells: 3, seed: 3, lo: .5, hi: .95, c: [20, 20, 14], a: .5 }); g.save(); g.globalCompositeOperation = 'source-atop'; for (const [x, y, r] of [[.08, .82, .1], [.93, .2, .08], [.61, .95, .07]]) { g.fillStyle = '#2a211a'; dot(g, w * x, h * y, h * r * 1.3); g.fillStyle = '#6b3a20'; dot(g, w * x, h * y, h * r); } g.restore(); }; // enamel chips when somebody throws a goat at it
const tag = (t, size, c, { drip = 4, seed = 2, rot = 0, font = MARKER, gap = 1 } = {}) => (g, w, h) => { reseed(seed * 19 + 1); g.translate(w / 2, h / 2); g.rotate(rot); g.translate(-w / 2, -h / 2); const o = { fill: css(c), max: w - 40, gap }; soft(g, size * .08, css(c), () => { g.globalAlpha = .4; words(g, t, w / 2, h / 2, size, font, o); }); words(g, t, w / 2, h / 2, size, font, o); for (let i = 0; i < w / 9; i++) { g.fillStyle = css(c, rnd(.15, .6)); dot(g, rnd(w * .06, w * .94), rnd(h * .1, h * .9), rnd(.7, 2.4)); } const n = t.split('\n').length; for (let i = 0; i < drip; i++) { const x = rnd(w * .15, w * .85), y = h / 2 + (n - 1) / 2 * size * gap + size * .22, l = Math.min(h - y - 5, rnd(14, h * .34)); R(g, css(c, .9), x, y, 4, l); dot(g, x + 2, y + l, 3.4); } };
// a proper piece: a white cloud, a dark block, a fade, a shine
const piece = (t, size, { top = '#3fe0ff', low = '#7a3cff', out = '#17122a', cloud = '#f4fbff', seed = 3 } = {}) => (g, w, h) => {
  reseed(seed); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let z = size; const L = t.split(''), set = () => { g.font = `${z}px ${BLOCK}`; }, wide = () => L.map(c => g.measureText(c).width * .9); set(); while (wide().reduce((a, b) => a + b) > w - z * .5) { z -= 2; set(); }
  const ws = wide(), all = ws.reduce((a, b) => a + b), each = f => { let x = w / 2 - all / 2; L.forEach((c, i) => { g.save(); g.translate(x + ws[i] / 2, h * .47 + Math.sin(i * 1.7 + 1) * z * .07); g.rotate(Math.sin(i * 2.3 + .5) * .1); g.scale(1, 1.18 + Math.sin(i * 1.3) * .08); f(c, i); g.restore(); x += ws[i]; }); };
  soft(g, z * .035, cloud, () => { g.globalAlpha = .85; each(c => { g.strokeStyle = cloud; g.lineWidth = z * .42; g.strokeText(c, 0, 0); }); }); each(c => { g.strokeStyle = out; g.lineWidth = z * .2; for (let i = 0; i < 9; i++) g.strokeText(c, i * z * .012, i * z * .014); });
  each(c => { const f = g.createLinearGradient(0, -z * .42, 0, z * .42); f.addColorStop(0, top); f.addColorStop(.48, '#f2fbff'); f.addColorStop(.52, low); f.addColorStop(1, low); g.fillStyle = f; g.fillText(c, 0, 0); g.lineWidth = z * .028; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(c, 0, 0); });
  each(() => { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-z * .16, -z * .24, z * .055, z * .03, -.5, 0, 7); g.fill(); for (let i = 0; i < 2; i++) { const x = rnd(-z * .25, z * .25), l = rnd(z * .15, z * .46); R(g, out, x, z * .3, z * .028, l); dot(g, x + z * .014, z * .3 + l, z * .024); } }); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(244,251,255,${rnd(.2, .8)})`; dot(g, rnd(w), clamp(h * .5 + rnd(-1, 1) * z * .8, 3, h - 3), rnd(.6, 3)); } dirt(g, w, h, { cells: 3, seed: 6, lo: .5, hi: .95, c: [30, 26, 20], a: .5, op: 'source-atop' });
};
// letters laid in little square tiles. W by H: how many of them
const mosaic = (t, W, H, size, base = [38, 74, 60]) => (g, w, h) => { const cell = w / W, d = canvas(W, H, k => { R(k, '#000', 0, 0, W, H); words(k, t, W / 2, H / 2 + 1, size, TRANSIT, { fill: '#fff', max: W - 12 }); }).getContext('2d').getImageData(0, 0, W, H).data; reseed(4); R(g, '#2a2620', 0, 0, w, h); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.min(x, y, W - 1 - x, H - 1 - y), on = d[(y * W + x) * 4] > 110, k = rnd(.8, 1.14), c = e === 0 || e === 2 ? [196, 148, 58] : e === 1 ? ((x + y) & 1 ? [150, 58, 40] : [196, 148, 58]) : on ? [232, 226, 204] : base; if (rnd() < .012) continue; R(g, `rgb(${c.map(v => Math.min(255, Math.round(v * k)))})`, x * cell + .7, y * cell + .7, cell - 1.4, cell - 1.4); } dirt(g, w, h, { cells: 3, seed: 6, lo: .45, hi: .95, c: [26, 22, 14], a: .5 }); };
const px = (g, L, x, y, s) => { for (const [a, b, w, h, c] of L) R(g, c, x + a * s, y + b * s, w * s, h * s); };
const poster = (t, sub, bg, fg, art) => (g, w, h) => { const k = w / 420; g.scale(k, k); reseed(t.length); R(g, bg, 0, 0, 420, 600); g.save(); art(g); g.restore(); words(g, t, 210, 70, 78, TRANSIT, { fill: fg, max: 380, gap: 1 }); words(g, sub, 210, 540, 40, MARKER, { fill: fg, max: 380 }); scratches(g, 420, 600, 20, 'rgba(255,255,255,.35)', [30, 150]); g.setTransform(1, 0, 0, 1, 0, 0); };
const worn = f => (g, w, h) => { f(g, w, h); old(g, w, h, .6); g.globalCompositeOperation = 'destination-out'; for (const p of [[0, h, w * .17, h, 0, h * .85], [w, 0, w * .86, 0, w, h * .14]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.fill(); } }; // two corners have come off
const goat = g => px(g, [[2, 6, 12, 6, '#fbf4e6'], [10, 6, 4, 4, '#b9774a'], [2, 12, 2, 5, '#fbf4e6'], [11, 12, 2, 5, '#fbf4e6'], [-3, 1, 6, 7, '#fbf4e6'], [-5, 5, 3, 3, '#f0bfae'], [-2, 3, 1.6, 1.6, '#ffe07a'], [-1.4, 3.3, .8, .9, '#211d1b'], [-1, -2, 1.3, 3, '#c4ab7c'], [1, -2.4, 1.3, 3.4, '#c4ab7c']], 128, 210, 15);
const cat = g => px(g, [[0, 6, 8, 11, '#7a8492'], [2, 8, 4, 8, '#fffaf0'], [-1, -2, 10, 8, '#7a8492'], [-1, -5, 3, 3, '#7a8492'], [6, -5, 3, 3, '#7a8492'], [.6, .6, 2.6, 2.2, '#c6ec5e'], [4.8, .6, 2.6, 2.2, '#c6ec5e'], [1.6, .6, .8, 2.2, '#211d1b'], [5.8, .6, .8, 2.2, '#211d1b'], [3.4, 3, 1.2, .9, '#f09aa0'], [8, 13, 6, 2, '#58616e']], 146, 196, 16);
const stairs = g => { g.strokeStyle = '#efe8d2'; g.lineWidth = 16; g.beginPath(); g.moveTo(60, 400); for (let i = 0; i < 5; i++) { g.lineTo(110 + i * 60, 400 - i * 46); g.lineTo(110 + i * 60, 354 - i * 46); } g.stroke(); px(g, [[0, 0, 3, 4, '#ffd23f'], [-1.4, -3, 2.6, 2.6, '#f0bfae'], [3, .4, 4, 1.3, '#ffd23f'], [-1, 3.6, 1.5, 4, '#2f5a9a'], [2, 3.8, 4, 1.4, '#2f5a9a']], 250, 132, 13); };
// the line map. You are somewhere on it
const lineMap = (g, w) => { const k = w / 1100; g.scale(k, k); reseed(7); R(g, '#e9e3cc', 0, 0, 1100, 760); g.fillStyle = '#b9d0cc'; g.beginPath(); g.moveTo(0, 560); g.bezierCurveTo(300, 420, 500, 720, 1100, 480); g.lineTo(1100, 760); g.lineTo(0, 760); g.fill(); g.lineCap = g.lineJoin = 'round'; const hub = [610, 372];
  for (const [c, pts] of [['#d0402a', [[60, 130], [260, 130], [430, 300], hub]], ['#2f7ac0', [[90, 470], [330, 470], [470, 372], hub]], ['#3c9a50', [[1040, 110], [820, 110], [720, 240], hub]], ['#e0a020', [[1040, 420], [840, 420], hub]], ['#7a4aa0', [[520, 60], [520, 200], [640, 260], hub]], ['#e0703a', [[180, 640], [420, 640], [560, 500], hub]], ['#3a3a40', [[980, 660], [760, 660], [680, 520], hub]]]) { g.strokeStyle = c; g.lineWidth = 20; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); for (const p of pts.slice(0, -1)) { g.fillStyle = '#1b1c1e'; dot(g, ...p, 14); g.fillStyle = '#fff'; dot(g, ...p, 9); } }
  g.fillStyle = '#fff'; dot(g, ...hub, 45); g.fillStyle = '#c62a1c'; dot(g, ...hub, 36); R(g, '#c62a1c', 660, 316, 330, 108); words(g, 'YOU ARE HERE', 825, 352, 48, TRANSIT, { fill: '#fff', max: 300 }); words(g, 'sorry', 825, 398, 42, MARKER, { fill: '#fff' }); for (const [t, x, y] of [['Up', 90, 92], ['Also Up', 110, 518], ['Elsewhere', 970, 72], ['The Good One', 950, 464], ['Not This', 520, 28], ['Goat St.', 180, 690], ['Closed', 980, 710]]) words(g, t, x, y, 34, TRANSIT, { fill: '#1b1c1e' }); scratches(g, 1100, 760, 30, 'rgba(255,255,255,.35)', [30, 160]); g.setTransform(1, 0, 0, 1, 0, 0); };
// letters on little flaps
const flaps = (rows, n) => (g, w, h) => { reseed(6); R(g, '#17191a', 0, 0, w, h); const W = (w - 20) / n, H = (h - 26) / rows.length; rows.forEach(([t, c], r) => { for (let i = 0; i < n; i++) { const x = 11 + i * W, y = 10 + r * (H + 3); round(g, '#25282a', x, y, W - 4, H - 4, 5); R(g, 'rgba(255,255,255,.05)', x, y, W - 4, H / 2); if (t[i] && t[i] !== ' ') words(g, t[i], x + W / 2 - 2, y + H * .53, H * .86, TRANSIT, { fill: c }); R(g, 'rgba(0,0,0,.75)', x, y + H / 2 - 2, W - 4, 3); } }); dirt(g, w, h, { cells: 4, seed: 6, lo: .55, hi: .95, c: [60, 54, 40], a: .35 }); };
const face = (g, x, y, k) => { round(g, '#ffb566', x - 58 * k, y - 58 * k, 116 * k, 116 * k, 14 * k); round(g, '#f58a35', x - 48 * k, y - 48 * k, 96 * k, 96 * k, 8 * k); for (const s of [-1, 1]) R(g, '#2b2320', x + s * 20 * k - 7 * k, y - 22 * k, 14 * k, 22 * k); R(g, '#2b2320', x - 11 * k, y + 14 * k, 22 * k, 7 * k); };
const weight = (g, x, y, k) => { g.strokeStyle = '#d8d2c0'; g.lineWidth = 12 * k; g.beginPath(); g.arc(x, y - 34 * k, 16 * k, 0, 7); g.stroke(); g.fillStyle = '#d8d2c0'; g.beginPath(); g.moveTo(x - 32 * k, y - 22 * k); g.lineTo(x + 32 * k, y - 22 * k); g.lineTo(x + 54 * k, y + 54 * k); g.lineTo(x - 54 * k, y + 54 * k); g.fill(); words(g, 'BIG', x, y + 20 * k, 36 * k, BLOCK, { fill: '#17130f' }); };
const INK = 0x15161c, HOT = 0xe8541c, TIP = 0x2fd0e8; // TIP: whoever writes in this blue means well
const ART = {
  trouble: [1320, 500, piece('TROUBLE', 330)], gertie: [820, 350, piece('GERTIE', 214, { top: '#ffd23f', low: '#ff5a2a', out: '#1a1220', seed: 5 })], baa: [420, 312, piece('BAA', 178, { top: '#a0ff5a', low: '#1a9a7a', out: '#10201a', seed: 8 })],
  here: [560, 300, (g, w, h) => { tag('DRAW A\nDOOR HERE', 118, TIP, { seed: 4, drip: 3, gap: .92 })(g, w, h - 40); }], too: [420, 260, tag('AND ONE\nHERE', 100, TIP, { seed: 6, drip: 3, gap: .94 })],
  // a door somebody already sketched, in dashes. All it needs is paint
  sketch: [330, 540, (g, w, h) => { reseed(12); const dash = pts => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], l = Math.hypot(c - a, d - b), n = Math.round(l / 46), at = t => [a + (c - a) * t + rnd(-3, 3), b + (d - b) * t + rnd(-3, 3)]; for (let k = 0; k < n; k++) spray(g, [at((k + .16) / n), at((k + .84) / n)], 15, TIP, { dots: 26, fuzz: .5, drip: rnd() < .12 ? 1 : 0 }); } }; dash([[30, h - 18], [30, 30], [w - 30, 30], [w - 30, h - 18]]); spray(g, [[w - 74, 290], [w - 73, 291]], 34, TIP, { dots: 120, fuzz: .5, drip: 1 }); }],
  gap: [900, 168, enamel('MIND THE GAP')], aboard: [420, 92, enamel('ALL ABOARD')], out: [300, 92, enamel('WAY OUT')], name: [936, 171, mosaic('MIND THE GAP', 104, 19, 15)], one: [216, 216, mosaic('1', 27, 27, 25)],
  lost: [300, 429, worn(poster('LOST GOAT', 'NOT LOOKING', '#d8a524', '#17130f', goat))], missing: [300, 429, worn(poster('MISSING CAT', 'she knows where\nshe is', '#a8c4b8', '#17181a', cat))], fly: [300, 429, worn(poster('LEARN TO FLY', 'use the stairs\nonce', '#c4452a', '#efe8d2', stairs))], map: [660, 456, lineMap],
  board: [780, 256, flaps([['NEXT TRAIN', '#f4efdc'], ['47 YEARS', '#ffc63a']], 10)],
  news: [230, 306, (g, w, h) => { reseed(6); paper(g, w, h, '#cfc7ae'); words(g, 'THE DAILY BLEAT', w / 2, 26, 24, TRANSIT, { fill: '#1b1714', max: w - 16 }); R(g, '#1b1714', 10, 43, w - 20, 2); words(g, 'GOAT\nNOT LOST', w / 2, 92, 46, TRANSIT, { fill: '#1b1714', gap: .94, max: w - 16 }); R(g, '#8a8474', 13, 152, 96, 74); for (let i = 0; i < 14; i++) { R(g, 'rgba(40,36,30,.6)', 118, 154 + i * 10, rnd(74, 98), 3); R(g, 'rgba(40,36,30,.6)', 13, 236 + i * 5, rnd(74, 96), 2.4); } words(g, 'baa', 61, 190, 24, MARKER, { fill: '#e8e2cc' }); old(g, w, h, .5); }],
  wet: [250, 180, (g, w, h) => { paper(g, w, h); words(g, 'WET\nPAINT', w / 2, h * .54, 78, MARKER, { fill: '#1b1714', max: w - 24, gap: .96 }); old(g, w, h, .4); R(g, 'rgba(210,200,160,.8)', w * .34, 0, w * .32, 22); }],
  tuesday: [640, 190, (g, w, h) => { reseed(8); words(g, 'NO TRAINS\nSINCE TUESDAY', w / 2, h * .52, 92, TRANSIT, { fill: 'rgba(236,230,208,.86)', max: w - 20, gap: .98 }); dirt(g, w, h, { cells: 13, oct: 5, seed: 11, lo: .66, hi: .72, c: [0, 0, 0], a: .9, op: 'destination-out', gain: .7 }); }],
  wuz: [360, 110, tag('gertie wuz here', 62, 0x1a1a22, { seed: 7 })], nope: [210, 130, tag('NOPE', 84, HOT, { seed: 9 })], lick: [330, 92, (g, w, h) => { R(g, '#d8a524', 0, 0, w, h); words(g, 'DO NOT LICK', w / 2, h * .55, 52, TRANSIT, { fill: '#17130f', max: w - 26 }); old(g, w, h); }],
  // bumpy yellow squares, so you know where the platform ends. Half a meter each, no two the same
  ...Object.fromEntries([0, 1, 2, 3].map(n => ['bump' + n, [160, 160, g => { reseed(3 + n * 17); R(g, '#a88828', 0, 0, 160, 160); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const X = x * 32 + 16, Y = y * 32 + 16; g.fillStyle = 'rgba(40,28,4,.5)'; dot(g, X + 2, Y + 3, 10); g.fillStyle = '#c8a63c'; dot(g, X, Y, 9); g.fillStyle = 'rgba(255,246,200,.5)'; dot(g, X - 2, Y - 3, 4); } dirt(g, 160, 160, { cells: 3, seed: 5 + n, lo: .3, hi: .85, c: [24, 20, 14], a: .8 }); dirt(g, 160, 160, { cells: 4, seed: 8 + n, lo: .7, hi: .74, c: [0, 0, 0], a: 1, op: 'destination-out', gain: .7 }); }]])),
  // things a rule hangs on. A red ring means: hit this. A face means: put a block here
  hit: [300, 300, (g, w) => { reseed(44); for (const [r, c] of [[146, '#fbf6e8'], [136, '#d8301e'], [104, '#fbf6e8'], [72, '#d8301e'], [40, '#fbf6e8']]) { g.fillStyle = c; dot(g, w / 2, w / 2, r); } g.save(); g.translate(w / 2, w / 2); g.rotate(-.12); round(g, 'rgba(251,246,232,.94)', -124, -40, 248, 80, 8); words(g, 'HIT HERE', 0, 4, 62, MARKER, { fill: '#17130f', max: 232 }); g.restore(); dirt(g, w, w, { cells: 3, seed: 5, lo: .5, hi: .95, c: [70, 56, 32], a: .4, op: 'source-atop' }); }],
  again: [300, 300, (g, w) => { reseed(45); for (const [r, c] of [[146, '#fbf6e8'], [136, '#d8301e'], [104, '#fbf6e8'], [72, '#d8301e'], [40, '#fbf6e8']]) { g.fillStyle = c; dot(g, w / 2, w / 2, r); } g.save(); g.translate(w / 2, w / 2); g.rotate(.1); round(g, 'rgba(251,246,232,.94)', -124, -40, 248, 80, 8); words(g, 'HARDER', 0, 4, 62, MARKER, { fill: '#17130f', max: 232 }); g.restore(); dirt(g, w, w, { cells: 3, seed: 5, lo: .5, hi: .95, c: [70, 56, 32], a: .4, op: 'source-atop' }); }],
  icPad: [128, 128, g => face(g, 64, 64, 1)], icHeavy: [128, 128, g => weight(g, 64, 64, 1)], icHit: [128, 128, g => { for (const [r, c] of [[60, '#fbf6e8'], [52, '#d8301e'], [36, '#fbf6e8'], [20, '#d8301e']]) { g.fillStyle = c; dot(g, 64, 64, r); } }],
  pad: [320, 320, (g, w, h) => { reseed(45); g.save(); g.globalAlpha = .92; face(g, 160, 128, 1.7); g.restore(); words(g, 'BLOCK\nGOES HERE', w / 2, 262, 50, TRANSIT, { fill: '#f6efdb', max: 300, gap: .95 }); dirt(g, w, h, { cells: 5, seed: 8, lo: .6, hi: .72, c: [0, 0, 0], a: .9, op: 'destination-out', gain: .7 }); }],
  heavy: [320, 320, (g, w, h) => { reseed(46); g.save(); g.globalAlpha = .92; weight(g, 160, 120, 1.6); g.restore(); words(g, 'REALLY HEAVY\nTHINGS ONLY', w / 2, 262, 48, TRANSIT, { fill: '#f6efdb', max: 306, gap: .95 }); dirt(g, w, h, { cells: 5, seed: 8, lo: .6, hi: .72, c: [0, 0, 0], a: .9, op: 'destination-out', gain: .7 }); }],
  shut: [360, 150, (g, w, h) => { R(g, '#d8301e', 0, 0, w, h); R(g, '#fbf6e8', 10, 10, w - 20, h - 20); words(g, 'NOT YET', w / 2, h * .54, 92, TRANSIT, { fill: '#d8301e', max: w - 40 }); old(g, w, h, .5); }],
  // where somebody landed. It's you-shaped
  dent: [300, 430, (g, w, h) => { reseed(52); const p = () => { g.beginPath(); g.arc(w / 2, 92, 38, 0, 7); g.fill(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 52; g.beginPath(); g.moveTo(w / 2, 150); g.lineTo(w / 2, 236); g.stroke(); g.lineWidth = 27; g.beginPath(); g.moveTo(58, 96); g.lineTo(w / 2 - 14, 152); g.moveTo(w - 58, 96); g.lineTo(w / 2 + 14, 152); g.stroke(); g.lineWidth = 32; g.beginPath(); g.moveTo(w / 2 - 12, 240); g.lineTo(88, 366); g.moveTo(w / 2 + 12, 240); g.lineTo(w - 88, 366); g.stroke(); };
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd(-.1, .1); let x = w / 2 + Math.cos(a) * 60, y = 200 + Math.sin(a) * 90; g.strokeStyle = `rgba(14,12,10,${rnd(.45, .9)})`; g.lineWidth = rnd(2, 5); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < rnd(3, 8); k++) { x += Math.cos(a + rnd(-.6, .6)) * 17; y += Math.sin(a + rnd(-.6, .6)) * 21; g.lineTo(x, y); } g.stroke(); }
    soft(g, 9, 'rgba(220,214,196,.8)', () => { g.save(); g.translate(5, 7); g.fillStyle = g.strokeStyle = 'rgba(220,214,196,.8)'; p(); g.restore(); }); g.fillStyle = g.strokeStyle = '#1c1a17'; p(); g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(7, 9); g.fillStyle = g.strokeStyle = '#0c0b0a'; p(); g.restore(); dirt(g, w, h, { cells: 6, seed: 5, lo: .4, hi: .9, c: [90, 84, 74], a: .5, op: 'source-atop' }); }],
  // gum: a chalk arrow for the way it throws you
  gumGo: [240, 300, (g, w, h) => { reseed(47); for (const [k, a] of [[34, .35], [22, .95]]) { g.strokeStyle = `rgba(255,244,250,${a})`; g.lineWidth = k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(w / 2, h - 34); g.lineTo(w / 2, 46); g.moveTo(w / 2 - 74, 120); g.lineTo(w / 2, 40); g.lineTo(w / 2 + 74, 120); g.stroke(); } dirt(g, w, h, { cells: 7, seed: 9, lo: .6, hi: .7, c: [0, 0, 0], a: .7, op: 'destination-out', gain: .7 }); }],
  gumUp: [300, 300, tag('UP', 210, 0xfff2f8, { seed: 11, drip: 0, font: BLOCK })],
  yourAd: [760, 210, (g, w, h) => { reseed(48); words(g, 'YOUR AD HERE', w / 2, 76, 104, TRANSIT, { fill: 'rgba(30,28,24,.8)', max: w - 20 }); words(g, 'or a door. we are not picky', w / 2, 166, 52, MARKER, { fill: 'rgba(200,60,30,.9)', max: w - 40 }); dirt(g, w, h, { cells: 13, oct: 5, seed: 8, lo: .68, hi: .74, c: [0, 0, 0], a: .8, op: 'destination-out', gain: .7 }); }],
  boardMix: [780, 256, flaps([['N3XT Q%AIN', '#f4efdc'], ['4? #EARK', '#ffc63a']], 10)], boardSoon: [780, 256, flaps([['NEXT TRAIN', '#f4efdc'], [' 5 MINUTES', '#ffc63a']], 10)], boardNow: [780, 256, flaps([['NEXT TRAIN', '#f4efdc'], ['   NOW    ', '#7dff8a']], 10)],
  snacks: [560, 116, (g, w, h) => { R(g, '#ffd23f', 0, 0, w, h); words(g, 'SNACKS', w * .36, h * .54, 92, BLOCK, { fill: '#b0342a', max: w * .62 }); words(g, 'allegedly', w * .82, h * .56, 44, MARKER, { fill: '#17130f' }); old(g, w, h, .3); }],
  broken: [320, 200, (g, w, h) => { reseed(49); paper(g, w, h, '#f4eeda'); words(g, 'BROKEN\nSINCE LUNCH', w / 2, h * .46, 62, MARKER, { fill: '#17130f', max: w - 26, gap: 1 }); words(g, '(not today\'s lunch)', w / 2, h * .84, 28, MARKER, { fill: '#8a3a20' }); old(g, w, h, .4); R(g, 'rgba(210,200,160,.8)', w * .36, 0, w * .28, 20); }],
  volts: [200, 180, (g, w, h) => { g.fillStyle = '#17130f'; g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w - 4, h - 6); g.lineTo(4, h - 6); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(w / 2, 24); g.lineTo(w - 24, h - 18); g.lineTo(24, h - 18); g.fill(); words(g, 'OW', w / 2, h * .7, 66, BLOCK, { fill: '#17130f' }); }],
  down: [240, 300, (g, w, h) => { reseed(50); words(g, 'DOWN', w / 2, 56, 84, TRANSIT, { fill: '#ffd23f', max: w - 10 }); g.strokeStyle = '#ffd23f'; g.lineWidth = 26; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(w / 2, 120); g.lineTo(w / 2, 262); g.moveTo(w / 2 - 60, 206); g.lineTo(w / 2, 268); g.lineTo(w / 2 + 60, 206); g.stroke(); dirt(g, w, h, { cells: 7, seed: 9, lo: .6, hi: .7, c: [0, 0, 0], a: .8, op: 'destination-out', gain: .7 }); }],
  paw: [72, 72, g => { g.fillStyle = css(SHOT[0]); g.beginPath(); g.ellipse(36, 45, 15, 12, 0, 0, 7); g.fill(); for (const [x, y] of [[18, 28], [29, 18], [43, 18], [54, 28]]) { g.beginPath(); g.ellipse(x, y, 5.6, 7.4, 0, 0, 7); g.fill(); } }],
  grime: [256, 420, (g, w, h) => { reseed(21); for (let i = 0; i < 46; i++) { const x = rnd(8, w - 24), l = rnd(h * .2, h), d = rnd(4, 22), z = g.createLinearGradient(0, 0, 0, l), a = .5 * Math.sin(Math.PI * (x + d / 2) / w); z.addColorStop(0, `rgba(12,11,9,${a})`); z.addColorStop(1, 'rgba(12,11,9,0)'); g.fillStyle = z; g.fillRect(x, 0, d, l); } g.globalCompositeOperation = 'destination-in'; const f = g.createLinearGradient(0, 0, 0, 90); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, 0, w, h); }],
  // inside the train
  ad1: [320, 110, (g, w, h) => { R(g, '#2f7ac0', 0, 0, w, h); words(g, 'TIRED OF STAIRS?', w / 2, 38, 34, BLOCK, { fill: '#fff', max: w - 20 }); words(g, 'try falling', w / 2, 80, 30, MARKER, { fill: '#ffd23f' }); old(g, w, h, .35); }], ad2: [320, 110, (g, w, h) => { R(g, '#ffd23f', 0, 0, w, h); words(g, 'EAT HAY', w / 2, 42, 56, BLOCK, { fill: '#17130f', max: w - 20 }); words(g, 'paid for by a goat', w / 2, 88, 22, MARKER, { fill: '#17130f' }); old(g, w, h, .35); }], ad3: [320, 110, (g, w, h) => { R(g, '#c62a5a', 0, 0, w, h); words(g, 'LOST SOMETHING?', w / 2, 38, 36, BLOCK, { fill: '#fff', max: w - 20 }); words(g, 'good', w / 2, 82, 32, MARKER, { fill: '#ffe9f0' }); old(g, w, h, .35); }],
  line: [640, 74, (g, w, h) => { R(g, '#efe8d2', 0, 0, w, h); R(g, '#2f7a56', 22, 26, w - 44, 9); for (let i = 0; i < 25; i++) { const x = 30 + i * (w - 60) / 24; g.fillStyle = '#17181a'; dot(g, x, 30, 9); g.fillStyle = i ? '#fff' : css(SHOT[1]); dot(g, x, 30, 6); } words(g, 'YOU ARE HERE', 74, 56, 16, TRANSIT, { fill: '#17181a' }); words(g, 'the surface, allegedly', w - 104, 56, 17, MARKER, { fill: '#17181a' }); old(g, w, h, .3); }]
};
export const NAMES = Object.keys(ART), RATIO = k => { const a = own?.art[k] || ART[k]; if (!a) throw new Error('no such sign: ' + k); return a[0] / a[1]; };
// pack them all onto one sheet, the tallest first, each as far up as it goes
const WIDE = 2048, GAP = 6; let AT = null, TALL = 0, own = null; function layOut(art, WIDE) { const AT = {}, sky = [[0, 0, WIDE]]; let TALL = 0; // [x, how far down it's taken, how wide]
  for (const k of Object.keys(art).sort((a, b) => art[b][1] - art[a][1] || art[b][0] - art[a][0])) { const w = art[k][0] + GAP, h = art[k][1] + GAP; let best = null; for (let i = 0; i < sky.length; i++) { const x = sky[i][0]; if (x + w > WIDE) break; let y = 0; for (let j = i; j < sky.length && sky[j][0] < x + w; j++) y = Math.max(y, sky[j][1]); if (!best || y < best.y) best = { x, y }; } const { x, y } = best; AT[k] = [x, y]; TALL = Math.max(TALL, y + h);
    const cut = []; for (const s of sky) { const [a, d, l] = s, b = a + l; if (b <= x || a >= x + w) { cut.push(s); continue; } if (a < x) cut.push([a, d, x - a]); if (b > x + w) cut.push([x + w, d, b - x - w]); } cut.push([x, y + h, w]); sky.splice(0, sky.length, ...cut.sort((a, b) => a[0] - b[0])); } return { AT, TALL: Math.ceil(TALL / 4) * 4 }; }
function pack() { if (!AT) ({ AT, TALL } = layOut(ART, WIDE)); }
export const spotOf = k => { pack(); const o = own?.art[k] ? own : null, [x, y] = (o ? o.AT : AT)[k], [w, h] = (o ? o.art : ART)[k], W = o ? o.W : WIDE, T = o ? o.TALL : TALL, e = 1; return [(x + e) / W, 1 - (y + h - e) / T, (x + w - e) / W, 1 - (y + e) / T]; }; // left, bottom, right, top
// what's only written at one stop. It gets a sheet of its own, painted when you walk in and thrown away when you leave
export const isOwn = k => !!own?.art[k];
export function ownSigns(art, aniso = 8) {
  own?.t?.dispose(); own = null; if (!art) return null; let W = Math.max(1024, ...Object.values(art).map(a => a[0] + GAP)), fit = layOut(art, W); if (fit.TALL > 3000 && W < 2048) fit = layOut(art, W = 2048); const o = own = { art, W, ...fit }; if (typeof document === 'undefined') return null; const c = canvas(W, o.TALL), t = o.t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const paint = () => { if (own !== o) return; const g = c.getContext('2d'); g.clearRect(0, 0, W, o.TALL); for (const [k, [w, h, f]] of Object.entries(art)) { const [x, y] = o.AT[k], s = canvas(w, h); f(s.getContext('2d'), w, h); g.drawImage(s, x, y); s.width = 0; } t.needsUpdate = true; };
  if (document.fonts?.check(FONTS[0]) && document.fonts.check(FONTS[1]) && document.fonts.check(FONTS[2])) paint(); else Promise.race([Promise.all(FONTS.map(f => document.fonts.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]).then(paint); return t;
}
export const ownSize = () => own && [own.W, own.TALL], sheetSize = () => { pack(); return [WIDE, TALL, NAMES.reduce((a, k) => a + ART[k][0] * ART[k][1], 0) / WIDE / TALL]; };
let sheet = null; export function signs(aniso = 8) {
  if (sheet) return sheet; pack(); const c = canvas(WIDE, TALL), t = sheet = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const paint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, WIDE, TALL); for (const k of NAMES) { const [w, h, f] = ART[k], [x, y] = AT[k], s = canvas(w, h); f(s.getContext('2d'), w, h); g.drawImage(s, x, y); s.width = 0; } t.needsUpdate = true; signs.done = true; };
  const fonts = document.fonts ? Promise.all(FONTS.map(f => document.fonts.load(f))).catch(() => {}) : Promise.resolve(); Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(paint); return t; // the walls are up right away. What's written on them comes a moment later, when the lettering is here
}

// what the stops use to write their own signs
export const BRUSH = { R, dot, round, words, spray, dirt, runs, specks, scratches, cracks, enamel, tag, piece, mosaic, poster, worn, flaps, px, old, paper, goat, cat, stairs, face, weight, soft, css, reseed, rnd, MARKER, TRANSIT, BLOCK, TIP, HOT };

// ---------- the doors you spray ----------
// PAINT: how far the paint reaches around the middle of a door, in meters: left and right, up, down. LEAFS: where the swinging piece's paint is on the sheet
export const REACH = { x: 1.15, up: 1.6, down: 1.3 }; const DW = REACH.x * 2, DH = REACH.up + REACH.down, P = 400, DS = 2048;
// Express and local. A painted route diagram runs around the jamb. The two
// passengers are on the swinging leaf, so neither can obscure the view through.
const ink = '#17242a';
const outline = i => g => {
  reseed(31 + i * 7);
  const c = SHOT[i], route = css(c), x = DW * P / 2, y = REACH.up * P;
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  const path = [[-278,410],[-278,-402],[-236,-442],[236,-442],[278,-402],[278,410]];
  spray(g, path, 91, c, { dots: 84, fuzz: .4, drip: 3 });
  for (const [width, color] of [[74,ink],[56,route], ...(i ? [[9, ink]] : [])]) {
    g.beginPath(); path.forEach(([a,b]) => g.lineTo(a,b));
    g.strokeStyle = color; g.lineWidth = width; g.stroke();
  }
  for (const side of [-1,1]) {
    for (const at of [-335,-80,170,379]) {
      g.fillStyle = ink; dot(g, side*278, at, 24);
      g.fillStyle = '#fff6db'; dot(g, side*278, at, 13);
    }
    for (let j=0; j<4; j++) R(g, route, side*319, 206+j*21, side*rnd(8,42), 8);
  }
  g.fillStyle = ink; g.beginPath(); g.roundRect(-169,-568,338,139,45); g.fill();
  for (const dx of [-131,131]) { g.fillStyle = route; dot(g,dx,-501,15); }
  for (const dx of i ? [-46,46] : [0]) {
    g.save(); g.translate(dx,-502); g.rotate(i ? Math.PI/4 : 0);
    g.fillStyle = route;
    if (i) g.fillRect(-32,-32,64,64); else dot(g,0,0,51);
    g.restore();
  }
  g.restore();
};
const LW = 480, LH = 800, panels = i => g => {
  const route = css(SHOT[i]);
  function panel(x,y,w,h,r,c) {
    g.fillStyle = c; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
  }
  g.strokeStyle = route; g.lineWidth = 24; g.strokeRect(18,18,444,764);
  panel(51,75,378,365,74,ink); panel(71,94,338,325,57,route);
  panel(87,110,306,292,46,'#24474b');
  g.save(); g.clip();
  // The express rider is pressed against the glass. The local rider is asleep.
  g.translate(240,i ? 381 : 299); g.rotate(i ? .28 : -.14);
  panel(-105,-113,210,270,65,'#fff0c4');
  for (const side of [-1,1]) {
    panel(side*50-17,-45,34,i ? 11 : 58,10,ink);
    panel(side*120-34,50,68,75,30,route);
  }
  panel(-17,30,34,i ? 12 : 50,16,ink);
  g.restore();
  for (let j=0;j<3;j++) {
    panel(116,576+j*47,248,28,14,ink); panel(120,576+j*47,240,13,6,route);
  }
  panel(348,469,96,44,20,ink); panel(353,473,84,28,12,route);
};
const FW = DW * P, FH = DH * P; export const ON_DOORS = { frame: [0, 1].map(i => [i * (FW + 8) / DS, 1 - FH / DS, (i * (FW + 8) + FW) / DS, 1]), leaf: [0, 1].map(i => [i * (LW + 8) / DS, 1 - (FH + 8 + LH) / DS, (i * (LW + 8) + LW) / DS, 1 - (FH + 8) / DS]) };
let doors = null; export function doorArt(aniso = 8) {
  if (doors) return doors; const c = canvas(DS, DS), t = doors = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const paint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, DS, DS); for (const i of [0, 1]) { g.drawImage(canvas(FW, FH, outline(i)), i * (FW + 8), 0); g.drawImage(canvas(LW, LH, panels(i)), i * (LW + 8), FH + 8); } t.needsUpdate = true; };
  paint(); document.fonts?.load(FONTS[0]).then(paint, () => {}); return t;
}

// ---------- odds and ends ----------
// what's outside the train's windows. It joins up left to right, because the train goes places
export const space = (aniso = 8) => READY.space ||= (() => { const W = 1536, H = 614, t = new THREE.CanvasTexture(canvas(W, H, g => {
  reseed(91); const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#0b0d26'); f.addColorStop(.5, '#2a2360'); f.addColorStop(1, '#0f1636'); g.fillStyle = f; g.fillRect(0, 0, W, H); const three = (x, f) => { for (const o of [-W, 0, W]) { g.save(); g.translate(x + o, 0); f(); g.restore(); } };
  for (let i = 0; i < 14; i++) { const x = rnd(W), y = rnd(H), r = rnd(80, 260), c = i % 3 ? '210,110,200' : '100,160,255'; three(x, () => { const p = g.createRadialGradient(0, y, 0, 0, y, r); p.addColorStop(0, `rgba(${c},.2)`); p.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = p; g.fillRect(-r, 0, r * 2, H); }); } for (let i = 0; i < 900; i++) { const s = rnd() < .07 ? 3.4 : rnd(1, 2); R(g, `rgba(255,250,235,${rnd(.3, 1)})`, rnd(W), rnd(H), s, s); }
  three(1010, () => { for (const [r, c, d] of [[104, '#a8654c', 0], [92, '#cf8a68', -8], [62, '#e2a987', -20]]) { g.fillStyle = c; dot(g, d, 236 + d, r); } g.strokeStyle = 'rgba(244,220,170,.85)'; g.lineWidth = 11; g.beginPath(); g.ellipse(0, 236, 178, 32, -.24, .12, Math.PI - .12); g.stroke(); g.lineWidth = 4; g.beginPath(); g.ellipse(0, 236, 204, 40, -.24, .1, Math.PI - .1); g.stroke(); });
  const isle = (x, y, k, extra) => three(x, () => { g.translate(0, y); g.scale(k, k); g.fillStyle = '#5a4048'; g.beginPath(); g.moveTo(-74, 0); g.lineTo(74, 0); g.lineTo(46, 38); g.lineTo(12, 74); g.lineTo(-22, 50); g.lineTo(-56, 32); g.fill(); R(g, '#2f7a56', -78, -10, 156, 14); extra?.(); });
  isle(430, 330, 1, () => { R(g, '#6b4a34', -40, -52, 10, 44); round(g, '#3c9a5e', -66, -96, 62, 50, 8); R(g, '#fbf4e6', 18, -34, 34, 18); R(g, '#fbf4e6', 44, -46, 16, 18); R(g, '#fbf4e6', 20, -18, 6, 10); R(g, '#fbf4e6', 44, -18, 6, 10); R(g, '#211d1b', 54, -41, 3, 4); }); isle(1330, 420, .62, () => { R(g, '#e7c39a', -30, -60, 60, 50); R(g, '#9c2436', -36, -70, 72, 12); for (const x of [-18, 6]) R(g, '#ffd483', x, -46, 12, 16); }); isle(90, 180, .42);
})); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; })();
// words for a sign made of little lamps, 16 lamps high
export function ticker(text) {
  if (typeof document === 'undefined') return null; const font = `800 14px ${TRANSIT}`, c = canvas(8, 16), t = new THREE.CanvasTexture(c), draw = () => { let g = c.getContext('2d'); g.font = font; const w = Math.max(8, Math.ceil(g.measureText(text).width)); if (c.width === w && t.drawn) return; c.width = w; g = c.getContext('2d'); R(g, '#000', 0, 0, w, 16); g.font = font; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text, 0, 9); };
  t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; draw(); document.fonts?.load(FONTS[1]).then(() => { draw(); t.dispose(); t.needsUpdate = true; t.fresh?.(c.width); }, () => {}); return t;
}
// what it says on the cans
const LABEL = []; export function canLabel(i) {
  if (LABEL[i]) return LABEL[i]; const c = canvas(512, 420), t = LABEL[i] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const paint = () => { const g = c.getContext('2d'), k = SHOT[i]; reseed(9 + i); R(g, i ? '#2a1020' : '#231c08', 0, 0, 512, 420); R(g, css(k), 0, 0, 512, 70); g.fillRect(0, 330, 512, 90); g.beginPath(); g.moveTo(0, 250); g.quadraticCurveTo(130, 180, 256, 262); g.quadraticCurveTo(390, 340, 512, 250); g.lineTo(512, 340); g.lineTo(0, 340); g.fill(); for (const x of [0, 256]) { words(g, 'DOOR', x + 128, 140, 92, BLOCK, { fill: '#fff', max: 172 }); words(g, i ? 'PINK, WET' : 'YELLOW, WET', x + 128, 196, 27, TRANSIT, { fill: css(k), max: 160 }); words(g, 'DOES NOT\nCOME OFF', x + 128, 372, 26, TRANSIT, { fill: '#1b1714', max: 160 }); }
    for (let n = 0; n < 9; n++) { const x = n % 2 * 256 + (rnd() < .5 ? rnd(4, 30) : rnd(222, 246)), l = rnd(90, 330), d = rnd(8, 16); R(g, css(k, 1, .95), x, 0, d, l); dot(g, x + d / 2, l, d * .7); R(g, 'rgba(255,255,255,.4)', x + 2, 4, 2, l - 8); } dirt(g, 512, 420, { cells: 3, seed: 5, lo: .55, hi: .95, c: [40, 30, 20], a: .35 }); t.needsUpdate = true; };
  paint(); document.fonts && Promise.all([FONTS[2], FONTS[1]].map(f => document.fonts.load(f))).then(paint, () => {}); return t;
}
