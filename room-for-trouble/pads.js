// Room for Trouble: the raw tones the music is made from, worked out on the phone in the background. Nothing to download.
// Each tone is one 22 second loop. Every overtone is smeared across its neighbors, the way a whole string section
// never quite agrees on a note, so it shimmers by itself and there is no loop point to hear.
export const RATE = 24000, SIZE = 1 << 19;

// turn a list of how strong each frequency is into sound, in place
function unfold(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, a = 2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); // recomputed often enough to stay exact
    for (let k = 0; k < h; k++) { let c, s; if (k % 32 === 0) { c = Math.cos(a * k); s = Math.sin(a * k); unfold.c = c; unfold.s = s; } else { c = unfold.c * wr - unfold.s * wi; s = unfold.c * wi + unfold.s * wr; unfold.c = c; unfold.s = s; }
      for (let i = k; i < n; i += len) { const j = i + h, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } }
  }
}
// spread(k): adds [frequency, loudness, width in cents] for every overtone. air(f): loudness of plain hiss at that frequency
function tone(partials, air, seed) {
  const n = SIZE, re = new Float64Array(n), im = new Float64Array(n), amp = new Float64Array(n / 2), hz = RATE / n; let q = seed; const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647;
  for (const [f, a, w] of partials) { if (f > RATE * .46) continue; const s = Math.max(hz * 1.2, f * (2 ** (w / 1200) - 1)), lo = Math.max(1, Math.floor((f - s * 3.2) / hz)), hi = Math.min(n / 2 - 1, Math.ceil((f + s * 3.2) / hz)), g = a / Math.sqrt(s / hz); for (let k = lo; k <= hi; k++) { const x = (k * hz - f) / s; amp[k] += g * Math.exp(-x * x); } }
  if (air) for (let k = 2; k < n / 2; k++) amp[k] += air(k * hz);
  for (let k = 1; k < n / 2; k++) if (amp[k] > 1e-9) { const p = rnd() * 6.283185, x = amp[k] * Math.cos(p), y = amp[k] * Math.sin(p); re[k] = x; im[k] = y; re[n - k] = x; im[n - k] = -y; }
  unfold(re, im); let e = 0; for (let i = 0; i < n; i++) e += re[i] * re[i]; const g = .16 / Math.sqrt(e / n), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = re[i] * g; return out;
}
const bump = (f, at, w) => Math.exp(-(((f - at) / w) ** 2)), upTo = n => Array.from({ length: n }, (_, i) => i + 1);
export const PADS = {
  // the bed: nothing but octaves and fifths, so it's never happy or sad, just big. On A2
  deep: () => tone([[1, 1], [2, .8], [3, .5], [4, .5], [5, .04], [6, .34], [7, .02], [8, .3], [9, .1], [12, .17], [16, .1], [18, .05], [24, .045]].map(([n, a]) => [110 * n, a, 7 + n * .5]), null, 5),
  // a dark string section, on A2
  strings: () => tone(upTo(38).map(n => [110 * n, n ** -1.1 * (1 + .45 * Math.sin(n * 1.9 + .6)) * Math.exp(-((110 * n / 2900) ** 2)), 19 + n * .9]), null, 11),
  // a far-off choir with its mouth half shut, on A3
  voices: () => tone(upTo(18).map(n => { const f = 220 * n; return [f, n ** -.35 * (bump(f, 380, 260) + .5 * bump(f, 820, 240) + .13 * bump(f, 2500, 420) + .035), 30 + n * 1.5]; }), f => .7e-3 * (bump(f, 900, 700) + .5 * bump(f, 2600, 900)), 23),
  // the rim of a wine glass, on A4
  glass: () => tone([[1, 1, 7], [2.004, .3, 7], [3.01, .13, 9], [4.03, .07, 11], [5.41, .045, 13], [6.8, .02, 15]].map(([m, a, w]) => [440 * m, a, w]), null, 37),
  // a far horn with its bell in a pillow, on A3
  horn: () => tone(upTo(14).map(n => { const f = 220 * n; return [f, n ** -.55 * Math.exp(-((f / 1150) ** 1.6)) * (1 + .7 * bump(f, 560, 240)), 9 + n]; }), null, 61),
  // a singing bowl: notes that don't belong together, each one split in two so it beats, on A3
  bowl: () => tone([[1, 1], [2.74, .42], [5.18, .17], [8.2, .06], [2, .12]].flatMap(([m, a]) => [[220 * m - .32 * m, a, 2.2], [220 * m + .32 * m, a * .8, 2.2]]), null, 71),
  // solar wind
  wind: () => tone([], f => f < 40 ? 0 : f ** -.62 * (1 + .6 * Math.sin(f / 170) * Math.exp(-f / 1500)), 51)
};
// in a worker: make them all, one at a time
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) for (const k of Object.keys(PADS)) { const a = PADS[k](); postMessage({ k, a, of: Object.keys(PADS).length }, [a.buffer]); }
