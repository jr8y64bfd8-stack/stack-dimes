// Materials for the machine face: painted once into small tiles, then used as CSS backgrounds.
{
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const noise = (P, seed) => { const r = rnd(seed), g = Float32Array.from({ length: P * P }, r); return (u, v) => { u *= P; v *= P; const i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), q = (x, y) => g[(y % P) * P + x % P]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; };
  const tile = (n, fn) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const q = fn(i / n, j / n, i, j); d.data[k] = q[0]; d.data[k + 1] = q[1]; d.data[k + 2] = q[2]; d.data[k + 3] = 255; } x.putImageData(d, 0, 0); return `url(${c.toDataURL()})`; };
  // bump: light a height field from the upper left
  const bump = (n, h, k) => { const H = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = h(i / n, j / n); return (i, j) => (H[((j + 1) % n) * n + (i + 1) % n] - H[((j + n - 1) % n) * n + (i + n - 1) % n]) * -k; };
  const set = (k, v) => document.documentElement.style.setProperty(k, v);
  try {
    { const a = noise(13, 11), b = noise(29, 5), c = noise(61, 8), n = 220, s = bump(n, (u, v) => { const w = a(u, v) * .5, x = Math.abs(b((u + w * .10) % 1, (v + w * .07) % 1) - .5) * 2; return Math.pow(x, .6) * .75 + c(u, v) * .22; }, 34); set('--coat', tile(n, (u, v, i, j) => { const q = s(i, j) + (a(u, v) - .5) * 4; return [31 + q, 32 + q, 34 + q]; })); }        // black wrinkle paint
    { const n = 256, r = rnd(3), row = Float32Array.from({ length: n }, () => r()), a = noise(16, 21), fine = Float32Array.from({ length: n * n }, r); set('--steel', tile(n, (u, v, i, j) => { let f = 0; for (let q = 0; q < 9; q++) f += fine[j * n + (i + q * 5) % n]; const q = (row[j] - .5) * 20 + (f / 9 - .5) * 46 + (a(u, (v * 4) % 1) - .5) * 10; return [178 + q, 178 + q, 174 + q]; })); }      // brushed stainless
    { const n = 120, a = noise(40, 31), s = bump(n, a, 13); set('--rub', tile(n, (u, v, i, j) => { const q = s(i, j); return [35 + q, 35 + q, 37 + q]; })); }                                                                        // rubber
    { const n = 240, a = noise(7, 41), b = noise(60, 43), r = rnd(9); set('--tag', tile(n, (u, v) => { const q = (a(u, v) - .5) * 14 + (b(u, (v * 2) % 1) - .5) * 9 + (r() - .5) * 6; return [229 + q, 211 + q, 165 + q * 1.1]; })); }            // manila tag stock
  } catch (e) { console.warn('plain finish', e); }
}
