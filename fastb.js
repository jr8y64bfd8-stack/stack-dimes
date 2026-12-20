// The same bead picture as bead.js, number for number, in pieces Safari can keep fast. See fast.js.
(function (root) {
  const G = [1, 4, 6, 4, 1], D2 = 1.4142;
  function mark(dt, F, FX, a0, a1, c0, c1) { for (let j = c0; j < c1; j++) for (let k = j * FX + a0, e = j * FX + a1; k < e; k++) dt[k] = F[k] > .5 ? 99 : 0; }
  function reach(dt, FX, a0, a1, c0, c1) {                        // how far in from the toe, swept down and back up
    for (let j = c0 + 1; j < c1; j++) for (let k = j * FX + a0 + 1, e = j * FX + a1 - 1; k < e; k++) if (dt[k]) dt[k] = Math.min(dt[k], dt[k - 1] + 1, dt[k - FX] + 1, dt[k - FX - 1] + D2, dt[k - FX + 1] + D2);
    for (let j = c1 - 2; j >= c0; j--) for (let k = j * FX + a1 - 2, e = j * FX + a0; k > e; k--) if (dt[k]) dt[k] = Math.min(dt[k], dt[k + 1] + 1, dt[k + FX] + 1, dt[k + FX + 1] + D2, dt[k + FX - 1] + D2);
  }
  function crown(j, i0, i1, FX, DF, hs, ph, gone, hl, H, dt, fil) {      // steel can't stand up in a spike. fil: 0 on a flat joint
    for (let k = j * FX + i0, e = j * FX + i1; k < e; k++) { const h = hs[k]; if (ph[k] < 0 || gone[k]) { hl[k] = H[k]; continue; } if (h <= 0) { hl[k] = h; continue; } const d = dt[k] * DF, cap = .36 * Math.sqrt(d + .0015) + (fil ? d * fil : 0), x = h / cap; hl[k] = x < .75 ? h : cap * (.75 + .25 * Math.tanh((x - .75) / .25)); }
  }
  function blur(k, v, inside, FX, z, ph, pp, am, F, hl, R) {
    const o = k * 4; let f = v, pm = pp[k];
    if (v >= 0 && inside) { let s = 0, n = 0, sp = 0, np = 0; const p0 = pp[k]; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const e = k + y * FX + x, c = ph[e]; if (c < 0 || c - v > 1.1 || v - c > 1.1) continue; const g = G[x + 2] * G[y + 2], d = pp[e] - p0; s += c * g; n += g; if (d < 4 && d > -4) { sp += pp[e] * g; np += g; } } f = s / n; pm = sp / np; }
    R[o] = f; R[o + 1] = Math.round(pm * 64) + Math.min(.99, am[k] * .5); R[o + 2] = F[k]; R[o + 3] = z + hl[k];
  }
  root.TIG.slowB = root.TIG.Bead.prototype.pack;
  root.TIG.Bead.prototype.pack = {
    pack(b) {                                                     // b = the part of the plate that changed
      const m = this.m, { FX, FY, DF, F, H, gone, zr, J } = m, { ph, am, hs, hl, R, dt, pp } = this, P = 14, a0 = Math.max(0, b[0] - P), a1 = Math.min(FX, b[2] + P), c0 = Math.max(0, b[1] - P), c1 = Math.min(FY, b[3] + P);
      // Steel can't stand up in a spike, surface tension pulls it round. Distance in from the toe sets how high the crown can be.
      mark(dt, F, FX, a0, a1, c0, c1); reach(dt, FX, a0, a1, c0, c1);
      const mid = FY >> 1, deep = J && J.kind !== 'butt';
      const fil = deep ? (J.kind === 'fillet' ? 1 : 1.3) : 0; for (let j = b[1]; j < b[3]; j++) crown(j, b[0], b[2], FX, DF, hs, ph, gone, hl, H, dt, fil);
      for (let j = b[1]; j < b[3]; j++) { const edge = j > 1 && j < FY - 2, z = zr[j]; for (let i = b[0]; i < b[2]; i++) blur(j * FX + i, ph[j * FX + i], edge && i > 1 && i < FX - 2, FX, z, ph, pp, am, F, hl, R); }
    }
  }.pack;
})(typeof window !== 'undefined' ? window : globalThis);
