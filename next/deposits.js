// Carries the weld model and its freeze record (bead.js, the same file the game uses) over to the graphics chip.
const soft = v => v / Math.pow(1 + (v / .095) ** 4, .25);         // melt depth levels off before it gets through the plate
import { SHAPE } from './joints.js?v=10';
import { gradeTube, WALL } from './tube.js?v=10';
import { Holes } from './holes.js?v=10';
import { Braid } from './braid.js?v=10';
const m_holes = d => { const n = d.holes.seen; d.holes.step(); return d.holes.seen !== n; };      // just dropped out: redraw around it
function spill(c, k, a, N) { let v = c[k], t = c[k - a] - 72; if (t > v) v = t; t = c[k - N] - 72; if (t > v) v = t; t = c[k - N - 1] - 102; if (t > v) v = t; t = c[k - N + 1] - 102; if (t > v) v = t; t = c[k - N - 2] - 161; if (t > v) v = t; t = c[k - N + 2] - 161; if (t > v) v = t; t = c[k - N - N - 1] - 161; if (t > v) v = t; t = c[k - N - N + 1] - 161; if (t > v) v = t; c[k] = v; }      // heat color a cell gets from the eight around it that are already done
const cl = q => Math.max(0, Math.min(1, q)), off = (v, lo, hi, s) => v < lo ? (lo - v) / s : v > hi ? (v - hi) / s : 0;
const tally = r => { let s = 20 * r.sSize + 22 * r.sDimes + 16 * r.sProf + 12 * r.sRoot + 14 * r.sColor + 11 * r.crater + 5 * r.sTung - 12 * r.dips; s *= .62 + .38 * Math.min(r.sSize, r.sDimes, r.sProf, r.sRoot, r.sColor, .4 + .6 * r.crater); s *= r.part > .94 ? 1 : r.part; if (r.hole) s = Math.min(s * .5, 35); else if (r.crater < .5 || r.sRoot < .5) s = Math.min(s, 60); return Math.max(0, Math.round(s)); };
export class Deposits {
  constructor(m) { this.m = m; this.kind = m.kind; this.under = null; this.bead = m.bead = new window.TIG.Bead(m); this.b = new Float32Array(m.NX * m.NY * 4); this.holes = new Holes(m, SHAPE[m.joint || 'free']); this.layers = [{ pre: null, pk: null, aim: 0 }]; this.all(); this.box = this.pack(); this.all(); this.braid = new Braid(this); }
  get a() { return this.bead.R; }                       // along x across: [deposit count, pulse count and strength, fused, surface height]
  all() { this.m.box = [0, 0, this.m.FX, this.m.FY]; }
  step(dt) { if (m_holes(this)) this.all(); this.bead.step(dt); this.braid.step(dt); if (this.m.tube) this.m.carry(this); }
  finish() {                                            // weld's done: clean up the pulse lines, melt the corners off a hole, send the whole thing once
    this.layers[this.layers.length - 1].pk = this.m.pk.slice(); this.bead.polish(); this.all(); if (this.layers.length < 2) this.drop(); const { FX, FY, gone, hole } = this.m; if (!hole) return; const G = 6, t = new Uint16Array(FX * FY), c = this.cut = new Uint8Array(FX * FY), n2 = (2 * G + 1) ** 2 / 2;
    for (let j = 0; j < FY; j++) for (let i = G, s = 0; i < FX; i++) { const k = j * FX + i; if (i === G) { s = 0; for (let x = 0; x <= 2 * G; x++) s += gone[k - G + x] === 1; } else s += (i + G < FX && gone[k + G] === 1) - (gone[k - G - 1] === 1); t[k] = s; }
    for (let i = G; i < FX - G; i++) for (let j = G; j < FY - G; j++) { let s = 0; for (let y = -G; y <= G; y++) s += t[(j + y) * FX + i]; c[j * FX + i] = s > n2 ? 1 : 0; }
  }
  z(x, y) { const m = this.m, i = Math.min(m.FX - 1, Math.max(0, x / m.DF | 0)), j = Math.min(m.FY - 1, Math.max(0, y / m.DF | 0)); return m.zr[j] + this.bead.hl[j * m.FX + i]; }
  pack() {                                              // once per drawn frame, however many game ticks ran. Returns the part that changed
    const m = this.m, { T, h, NX, NY, dirtMap, DF, DC, FX, FY } = m, B = m.box, b = this.b, bead = this.bead, r = DC / DF, wv = this.kind === 'weave' || this.under; m.box = null;
    for (let k = 0; k < NX * NY; k++) { const o = k * 4; b[o] = T[k]; b[o + 1] = wv ? bead.shade(k) - this.coolBy(k) : bead.shade(k); b[o + 3] = h[k] - 1632; }       // heat grid: [temperature, color, dirt, stored heat]
    this.fade(); if (m.dips) for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) b[k * 4 + 2] = dirtMap[Math.min(FY - 1, (j + .5) * r | 0) * FX + Math.min(FX - 1, (i + .5) * r | 0)];
    if (!B) return null; const q = [Math.max(0, B[0]), Math.max(0, B[1]), Math.min(FX, B[2]), Math.min(FY, B[3])]; if (q[2] <= q[0] || q[3] <= q[1]) return null; bead.pack(q); this.even(q); if (this.holes.l.length) this.holes.heal(this.a, bead.hl, q); return q;
  }
  // The swing spreads the heat out, so a good weave comes out blue, purple and gold instead of cream down the middle. Cooked is still gray. Drawing only, the score reads the metal
  coolBy(k) {
    const o = this.m.ox[k], now = this.kind === 'weave' ? 170 * (1 - cl((o - 690) / 80)) : 0, u = this.under; if (!u) return now; const t = cl(Math.abs(o - u.ox[k]) / 40); return u.cut[k] * (1 - t) + now * t;      // what this pass didn't reheat keeps the color it had
  }
  // Steel that sat hot long enough to go gray fades out through blue, purple and straw over about a quarter inch. The model grays it cell by cell, which drew a hard outline around it. Drawing only
  fade() {
    const { NX, NY } = this.m, b = this.b, c = this.gray ||= new Float32Array(NX * NY); let i0 = NX, i1 = -1, j0 = NY, j1 = -1; for (let j = 0, k = 1; j < NY; j++) for (let i = 0; i < NX; i++, k += 4) if (b[k] > 900) { if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; j1 = j; }
    if (i1 < 0) return; i0 = Math.max(2, i0 - 13); i1 = Math.min(NX - 3, i1 + 13); j0 = Math.max(2, j0 - 13); j1 = Math.min(NY - 3, j1 + 13);
    for (let j = j0 - 2; j <= j1 + 2; j++) for (let k = j * NX + i0 - 2, e = j * NX + i1 + 2; k <= e; k++) { const v = b[k * 4 + 1]; c[k] = v > 900 ? 170 + (Math.min(v, 1060) - 170) * cl((v - 900) / 90) : 0; }
    for (let j = j0; j <= j1; j++) for (let k = j * NX + i0, e = j * NX + i1; k <= e; k++) spill(c, k, 1, NX); for (let j = j1; j >= j0; j--) for (let k = j * NX + i1, e = j * NX + i0; k >= e; k--) spill(c, k, -1, -NX);
    for (let j = j0; j <= j1; j++) for (let k = j * NX + i0, e = j * NX + i1; k <= e; k++) if (c[k] > b[k * 4 + 1]) b[k * 4 + 1] = c[k];
  }
  /* ---------- passes ---------- */
  toes() {                                              // how far the weld reaches up the wall (negative) and out on the plate (positive), middle value
    const m = this.m, { FX, FY, DF, YC, F } = m, A = [], B = []; for (let i = .4 / DF | 0; i < 3.1 / DF; i += 5) { let a = -1, b = -1; for (let j = 12; j < FY - 12; j++) if (F[j * FX + i] > .5) { if (a < 0) a = j; b = j; } if (a >= 0) { A.push(a * DF - YC); B.push((b + 1) * DF - YC); } }
    A.sort((p, q) => p - q); B.sort((p, q) => p - q); return A.length ? [A[A.length >> 1], B[B.length >> 1]] : [0, 0];
  }
  next(side) {                                          // same joint, cooled off, metal left where it is. side: -1 the wall toe, 0 the middle, 1 the plate toe
    const m = this.m, t = this.toes(), aim = side ? (side < 0 ? t[0] : t[1]) * .82 : 0; this.layers.push({ pre: m.H.slice(), pk: null, aim }); if (this.kind === 'weave' || this.under) this.under = { cut: Float32Array.from(m.ox, (_, k) => this.coolBy(k)), ox: m.ox.slice() }; this.kind = m.kind; this.braid.next(); m.nextPass(); m.pk.fill(60); m.y = m.ay = m.my = m.frontY = m.YC + aim; this.bead.was0 = m.noRod ? 1 : null; this.all();
  }
  trace(lines) {                                        // free weld: how much of the chalk got welded, how far it strayed, and how it looks
    const m = this.m, r = m.trace(lines), g = [], n = this.gaps || []; for (const l of n) for (let i = 1; i < l.length; i++) g.push(l[i] - l[i - 1]); const a = g.reduce((p, c) => p + c, 0) / Math.max(1, g.length); r.mg = a; r.cv = g.length > 4 && a > .0001 ? Math.sqrt(g.reduce((p, c) => p + (c - a) ** 2, 0) / g.length) / a : 1; r.sDimes = g.length < 5 ? .5 : cl(1 - Math.max(0, r.cv - .22) * 1.5); r.free = true; if (lines.length && !m.noRod) r.total = Math.max(0, Math.round(r.total * (.80 + .20 * r.sDimes))); return r;
  }
  // Filler is on the bench but none of it went in: that's a fusion pass, not the weld that was ordered. It used to score 100
  grade() {
    const r = this.measure(), m = this.m; if (!r.bare || m.noRod || this.layers.length > 1) return r;
    r.starved = true; r.sDimes = 0; r.total = Math.min(r.total, 35); if (r.tube) r.pass = false; return r;
  }
  measure() {                                           // pass 1 is graded like the game. Later passes, and every pass in a groove, are graded on their own metal
    const m = this.m, bead = this.bead; if (m.tube) return gradeTube(this, tally); const r = bead.score(m.scoreJoint()), vee = m.joint === 'vee'; r.passNo = this.layers.length; r.pileUp = { butt: .105, vee: .095, corner: .215, edge: .115 }[m.joint] || .085; if (vee) r.low = this.slice(1.75).low; const wv = m.kind === 'weave', J = m.J;
    if (r.passNo < 2 && !vee) {                          // a weave is allowed to run wider than a stringer, and to melt the top edge back on a lap
      if (wv && !r.bare) { const [s0, s1] = J.spec.size, [p0, p1] = J.spec.prof, lap = m.joint === 'lap' ? .012 : 0; r.sSize = cl(1 - off(r.size, s0, s1 * 1.2, .06) - Math.max(0, r.sw / Math.max(r.size, .01) - .09) * 4 - Math.max(0, r.even - .18) * 1.6); r.sProf = cl(1 - off(r.prof, p0, p1 + .010, .035) - Math.max(0, r.cut - .010 - lap) * 45); r.total = tally(r); } return r; }
    const { FX, FY, DF, DC, NX, YC, pk, ox } = m, { ph } = bead, n0 = r.passNo < 2 ? -1 : bead.old ? bead.old[0] : 1e9, TL = window.TIG.TL, { X0, X1 } = window.TIG, aim = this.layers[this.layers.length - 1].aim, jc = Math.min(m.NY - 1, (YC + aim) / DC | 0), side = wv ? [-.6, 0, .6].map(q => (YC + q * J.swing) / DC | 0) : [jc], mean = a => a.length ? a.reduce((p, c) => p + c, 0) / a.length : 0;
    const w = [], hue = []; let all = 0, tie = 0; for (let i = X0 / DF | 0; i < X1 / DF; i++) { let c = 0; for (let j = 12; j < FY - 12; j++) if (ph[j * FX + i] > n0) c++; all++; if (c < 5) continue; w.push(c * DF); const ci = Math.min(NX - 1, (i + .5) * DF / DC | 0); for (const q of side) if (Math.max(pk[q * NX + ci], pk[(q - 1) * NX + ci]) > TL + (wv ? 50 : 90)) tie += 1 / side.length; if (i % 3 === 0) hue.push(ox[jc * NX + ci]); }
    hue.sort((p, q) => p - q); const W = w.slice(20, -24), mw = mean(W), sw = Math.sqrt(mean(W.map(v => (v - mw) ** 2))), feed = r.bare || !w.length ? 0 : m.vols.reduce((p, c) => p + c, 0) / (w.length * DF) / (.0072 * m.wire), fil = m.J.kind === 'fillet';
    r.part = w.length / all; r.root = w.length ? tie / w.length : 0; r.sRoot = cl((r.root - .45) / .45); r.hot = hue.length ? hue[hue.length >> 1] : 0; r.gray = hue.filter(q => q > 740).length / Math.max(1, hue.length); r.sColor = cl(1 - off(r.hot, 0, vee ? 720 : wv ? 660 : 620, 220) - r.gray * .4);
    r.sSize = mw ? cl(1 - off(mw, .12, wv ? .50 : vee ? .36 : .31, .07) - Math.max(0, sw / mw - .10) * 4) : 0; const fat = wv ? 2.3 : 1.25; r.over = feed > fat + .05; r.high = r.prof > r.pileUp; r.sProf = Math.min(cl(1 - off(r.prof, fil ? -.12 : -9, r.pileUp, .05) - Math.max(0, r.cut - .012) * 45), cl(1 - (feed - fat) * (wv ? 1.6 : 3.2)));
    r.mw = mw; r.feed = feed; r.total = tally(r); return r;
  }
  /* ---------- how deep it went ---------- */
  dep(v, p, u) {                                        // v = degrees past melting at that spot on pass p, u = how far off the seam it is. A root hot enough to score as fused is drawn all the way through
    if (v <= 0) return 0; const j = this.m.joint; if (j === 'tube') return Math.min(.15, WALL * Math.sqrt(v / (1 + 355 * u * u) / 90)); return !p && j === 'butt' ? Math.min(.24, .12 * Math.sqrt(v / (1 + 355 * u * u) / 90)) : soft(v / (!p && j === 'vee' ? 2600 : 4200));
  }
  drop() {                                              // what came out the back on the first pass: [middle, half width, height] every 1/128"
    const m = this.m, S = SHAPE[m.joint], TL = window.TIG.TL, { NX, NY, DC, pk, FX, DF } = m; this.back = null; if (!S || !S.zb) return; const n = this.bn = Math.round(m.L * 128) + 1, raw = new Float32Array(n * 3), D = 1 / 256; let any = 0;
    for (let i = 0; i < n; i++) { const q = Math.max(0, Math.min(NX - 1.001, i / 128 / DC - .5)), c = q | 0, f = q - c; let a = 9, b = -9; if (!m.hole || Math.abs(i / 128 - m.hole.x) > .15) for (let u = -.25; u <= .25; u += D) { const y = Math.max(0, Math.min(NY - 1.001, (u + m.YC) / DC - .5)), j = y | 0, g = y - j, k = j * NX + c, v = (pk[k] * (1 - f) + pk[k + 1] * f) * (1 - g) + (pk[k + NX] * (1 - f) + pk[k + NX + 1] * f) * g - TL; if (v > 0 && m.J.zb(u) - this.dep(v, 0, u) < S.zb(u)) { a = Math.min(a, u); b = Math.max(b, u); } }
      if (b > a) { raw[i * 3] = (a + b) / 2; raw[i * 3 + 1] = (b - a) / 2; any = 1; } }
    if (!any) return; const o = this.back = new Float32Array(n * 3), K = 10; for (let i = 0; i < n; i++) { let c = 0, w = 0, k = 0, l = 0; for (let x = -K; x <= K; x++) { const j = Math.max(0, Math.min(n - 1, i + x)), g = K + 1 - Math.abs(x); l += g; w += raw[j * 3 + 1] * g; if (raw[j * 3 + 1]) { c += raw[j * 3] * g; k += g; } } w = raw[i * 3 + 1] ? w / l : 0; o[i * 3] = k ? c / k : 0; o[i * 3 + 1] = w; o[i * 3 + 2] = Math.min(.026, .006 + w * .20) * Math.min(1, w / .02); }
  }
  dropAt(x) { const b = this.back; if (!b) return [0, 0, 0]; const q = Math.max(0, Math.min(this.bn - 1.001, x * 128)), i = q | 0, f = q - i; return [0, 1, 2].map(k => b[i * 3 + k] * (1 - f) + b[i * 3 + 3 + k] * f); }
  /* ---------- saw cut ---------- */
  slice(x) {                                            // what a ruler and a glass would tell you at x
    const m = this.m, { FX, FY, DF, DC, NX, NY, F, H, zr, gone } = m, TL = window.TIG.TL, i = Math.max(1, Math.min(FX - 2, x / DF | 0)), mid = FY >> 1, ci = Math.min(NX - 1, x / DC | 0), o = {}; let a = -1, b = -1, h = 0, ck = 0; for (let j = 12; j < FY - 12; j++) { const k = j * FX + i; if (gone[k] === 1) h = 1; if (gone[k] === 2) ck = 1; if (F[k] > .5) { if (a < 0) a = j; b = j; } }
    o.hole = !!h; o.crack = !!ck; o.weld = a >= 0; o.wall = a < 0 ? 0 : Math.max(0, (mid - a) * DF * Math.SQRT2); o.plate = a < 0 ? 0 : Math.max(0, (b + 1 - mid) * DF * Math.SQRT2); if (m.joint === 'lap') o.wall = Math.min(o.wall, .12); const Z = j => zr[j] + H[j * FX + i]; o.throat = (Z(mid) + Z(mid - 1)) / 2;
    o.a = a < 0 ? 0 : (a - mid) * DF; o.b = a < 0 ? 0 : (b + 1 - mid) * DF; o.face = o.b - o.a; o.top = -9; o.low = 9; if (a >= 0) for (let j = a; j <= b; j++) o.top = Math.max(o.top, Z(j)); for (let j = mid - 17; j < mid + 17; j++) o.low = Math.min(o.low, (Z(j - 1) + Z(j) + Z(j + 1)) / 3);      // low = deepest spot left in a groove
    const p = (this.layers[0].pk || m.pk), g = Math.max(p[(NY >> 1) * NX + ci], p[((NY >> 1) - 1) * NX + ci]); o.root = g > TL + 90; o.deep = this.dep(g - TL, 0, 0); o.drop = this.dropAt(x); o.passes = this.layers.length; return o;
  }
  profile(x, out) {                                     // the same slice for the drawing, one row per pass. Returns how badly the corner was missed, 0 to 1
    const m = this.m, { FX, FY, DF, DC, NX, NY, zr, gone } = m, TL = window.TIG.TL, R = this.bead.R, i = Math.max(1, Math.min(FX - 2, x / DF | 0)), u = Math.max(0, Math.min(NX - 1.001, x / DC - .5)), ci = u | 0, cf = u - ci; let miss = 0;
    this.layers.forEach((l, p) => {
      const pk = l.pk || m.pk, at = j => { const q = Math.max(0, Math.min(NY - 1.001, (j + .5) * DF / DC - .5)), c = q | 0, f = q - c, k = c * NX + ci; return (pk[k] * (1 - cf) + pk[k + 1] * cf) * (1 - f) + (pk[k + NX] * (1 - cf) + pk[k + NX + 1] * cf) * f; };
      let s = 0, n = 0; for (let j = 0; j < FY; j++) if (at(j) > TL) { s += (j + .5) * DF - m.YC; n++; } const uc = n ? s / n : 0; if (!p && m.joint !== 'butt' && m.joint !== 'edge') { const g = Math.max(at(FY >> 1), at((FY >> 1) - 1)); miss = n ? Math.max(0, Math.min(1, (TL + 90 - g) / 160)) : 0; }
      for (let j = 0; j < FY; j++) { const k = j * FX + i, o = (p * FY + j) * 4, v = at(j) - TL, on = v > 0 ? 1 : 0, w = (j + .5) * DF - m.YC, near = !p && miss ? Math.exp(-w * w / .0032) : 0; out[o] = zr[j] + (l.pre ? (l.pre[k - 1] + l.pre[k] * 2 + l.pre[k + 1]) / 4 : 0); out[o + 1] = on ? Math.max(.004, this.dep(v, p, (j + .5) * DF - m.YC) * (1 - near)) : v / 4200; out[o + 2] = on; out[o + 3] = uc; }
    });
    for (let j = 0; j < FY; j++) { const k = j * FX + i, o = (7 * FY + j) * 4; out[o] = R[k * 4 + 3]; out[o + 1] = (this.cut ? this.cut[k] : gone[k] === 1) ? 1 : gone[k] === 2 ? -1 : 0; out[o + 2] = m.F[k] > .5 ? 1 : 0; out[o + 3] = 0; } return miss;
  }
  // The model's surface has a little grid chatter. A flat picture hides it, real reflections don't, so the weld metal is evened out here.
  // Cells are averaged in matched pairs, one each side, so slopes and toes keep their shape.
  even(q) {
    const m = this.m, { FX, FY, zr, gone } = m, bead = this.bead, { ph, hl, R, dt } = bead, cut = this.cut, K = [15, 6, 1], G = 3, i0 = Math.max(0, q[0] - G), i1 = Math.min(FX, q[2] + G), j0 = Math.max(0, q[1] - G), j1 = Math.min(FY, q[3] + G), w = i1 - i0, t = this.t && this.t.length >= w * FY ? this.t : (this.t = new Float32Array(w * FY)), ok = k => ph[k] >= 0 && !gone[k];
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const k = j * FX + i, z = zr[j] + hl[k]; let s = z * 20, n = 20; if (ok(k)) for (let x = 1; x <= G; x++) { if (i - x < 0 || i + x >= FX || !ok(k - x) || !ok(k + x)) break; s += (hl[k - x] + hl[k + x] + 2 * zr[j]) * K[x - 1]; n += 2 * K[x - 1]; } t[j * w + i - i0] = s / n; }
    for (let j = q[1]; j < q[3]; j++) for (let i = q[0]; i < q[2]; i++) { const k = j * FX + i; if (gone[k] || cut) R[k * 4 + 2] = gone[k] === 2 ? -2 : gone[k] ? 1 : R[k * 4 + 2]; if (!ok(k)) continue; const c = j * w + i - i0; let s = t[c] * 20, n = 20; for (let y = 1; y <= G; y++) { if (j - y < j0 || j + y >= j1 || !ok(k - y * FX) || !ok(k + y * FX)) break; s += (t[c - y * w] + t[c + y * w]) * K[y - 1]; n += 2 * K[y - 1]; } R[k * 4 + 3] = s / n; }
    // With several pulses to a ring the very edge melts and freezes on every one. That reads as a smooth wetted toe, not crumbs, so ripples fade out there.
    if (bead.rip > 0) for (let j = q[1]; j < q[3]; j++) for (let i = q[0]; i < q[2]; i++) { const k = j * FX + i; if (ph[k] < 0) continue; const e = Math.max(0, Math.min(1, (dt[k] - 2) / 6)); if (e < 1) { const o = k * 4 + 1, f = Math.floor(R[o]); R[o] = f + (R[o] - f) * e * e * (3 - 2 * e); } }
  }
}
