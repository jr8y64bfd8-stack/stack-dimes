// Welding around a tube on a positioner. The weld model in sim.js is a flat plate and stays that way: here the tube is unrolled flat, a little longer than one
// trip around, and the extra inch and a quarter at the end is the same metal as the first inch and a quarter. Heat is tied across every tick, so the start is
// still warm when you come back to it, and the bead you started with is there to weld over.
const { Weld, PLATES, JOINTS, TL } = window.TIG, OVER = 1.25, G = 4;
export const AROUND = 6.25, RAD = AROUND / (2 * Math.PI), WALL = .065;      // 2" tube, 16 gauge
PLATES.tube = { L: AROUND + OVER, W: 1.75, dc: 48, df: 128 }; PLATES.tack = { L: 1.25, W: 1.75, dc: 48, df: 128 };
JOINTS.tube = { name: 'Exhaust', kind: 'butt', note: '2" stainless tube, 16 gauge', zb: () => 0, thick: .54, sink: 0, swing: .06, blow: .205, max: .295, wire: .62, ky: .7, amps: 60, hotRoot: 90, spec: { size: [.15, .235], prof: [.006, .050] } };
const roll = (a, w, h, to, from, n) => { for (let j = 0, k = 0; j < h; j++, k += w) a.copyWithin(k + to, k + from, k + from + n); };

export class Tube extends Weld {
  constructor() { super('tube', 'tube'); this.kind = 'free'; this.tube = true; this.X0 = .5; this.X1 = this.X0 + AROUND + .1875; this.weldFar = this.far = this.X0; this.again = false; this.nh = Math.round(AROUND / this.DC); this.ns = Math.round(AROUND / this.DF); this.tacks = []; }
  step() {
    if (!this.done) { if (this.x < this.far - 1 && this.vt < 0) this.vt = 0; if (this.x > this.X1 + .10 && this.vt > 0) this.vt = 0; }
    super.step(); if (this.on && this.pw >= .085) this.weldFar = Math.max(this.weldFar, this.x); if (this.x > this.far) this.far = this.x; this.tie();
  }
  tie() {                                                       // the two ends are the same steel. Whichever copy the torch is on is the real one
    const { NX, NY, nh } = this, n = NX - nh; for (const a of [this.h, this.T, this.ox, this.hot, this.pk, this.melt]) this.same(a, NX, NY, nh, n);
  }
  same(a, w, h, C, n) { if (!this.again) { roll(a, w, h, 0, C, G); roll(a, w, h, C + G, G, n - G); } else { roll(a, w, h, 0, C, n - G); roll(a, w, h, w - G, n - G, G); } }
  carry(d) {                                                    // once a frame. The first stretch of bead has frozen by the time you're a couple inches away, so it gets laid down again at the far end
    const b = d.bead, { NX, NY, FX, FY, nh, ns } = this; for (const a of [b.tint, b.toe, b.was]) this.same(a, NX, NY, nh, NX - nh);
    if (this.again || this.far < 2.6 || this.lq && this.lq[0] * this.DF < OVER + .02) return false;
    for (const a of [this.H, this.F, this.gone, this.dirtMap, b.ph, b.am, b.hs, b.hl, b.pp, b.dt]) roll(a, FX, FY, ns, 0, FX - ns); this.again = true; d.all(); return true;
  }
  // Fit up and tacked before you ever strike an arc: one tack is welded for real on a scrap, then laid down four times around
  tackUp(d) {
    const t = new Weld('tack', 'tube'); t.kind = 'free'; t.x = t.ax = t.mx = .62; t.y = t.ay = t.my = t.YC; t.zt = .10; const b = new window.TIG.Bead(t); let w = 0, z = 0; for (let i = 0; i < 60 * 9; i++) { w = Math.max(w, t.pw); if (!z && t.pw > .135) z = i; const s = z ? (i - z) / 60 : -1; t.at = s < .35 ? 90 : Math.max(0, 90 * (1 - (s - .35) / .5)); t.dab = s > 0 && s < .10; t.vt = s > .05 && s < .45 ? .12 : 0; t.step(); t.step(); t.surface(1 / 60); b.step(1 / 60); if (s > .9 && !t.nl) break; }
    const { FX, FY, NX, NY } = this, B = d.bead, q = this.nh / 4; b.polish(); this.tacks = [0, 1, 2, 3].map(i => this.X0 + (i + .5) * AROUND / 4);
    const lay = (to, from, w, h, tw, at, flip, old) => { for (let j = 0; j < h; j++) for (let i = 0; i < tw; i++) { const s = (flip ? h - 1 - j : j) * tw + i, e = j * w + at + i; if (at + i < w && from[s] !== old) to[e] = from[s]; } };
    this.tacks.forEach((x, i) => { const c = Math.round((x - .64) / this.DC / 3) * 3, f = c / 3 * 8, v = i % 2 === 1; for (const k of ['H', 'F']) lay(this[k], t[k], FX, FY, t.FX, f, v, 0); for (const k of ['ph', 'am', 'hs', 'pp']) lay(B[k], b[k], FX, FY, t.FX, f, v, k === 'ph' ? -1 : 0); for (const k of ['tint', 'toe', 'was']) lay(B[k], b[k], NX, NY, t.NX, c, v, 0); for (const k of ['ox', 'melt']) lay(this[k], t[k], NX, NY, t.NX, c, v, 0); });
    B.n = b.n; B.P = b.P; B.pm = b.pm; B.rip = b.rip; B.hz = 10; this.pass++; d.all(); this.tackW = w; return this;                  // counts as a pass already laid, so the weld draws as its own bead over them
  }
  at360(x) { return x < OVER && this.again ? x + AROUND : x; }      // where to read the finished metal for a spot on the first trip around
}

const cl = q => Math.max(0, Math.min(1, q)), off = (v, lo, hi, s) => v < lo ? (lo - v) / s : v > hi ? (v - hi) / s : 0, mean = a => a.length ? a.reduce((p, c) => p + c, 0) / a.length : 0, sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };
export function gradeTube(d, tally) {                            // the whole way around, measured on this weld's own metal, not the tacks
  const m = d.m, b = d.bead, { FX, FY, NX, NY, DF, DC, pk, ox, H, J } = m, n0 = b.old ? b.old[0] : -1, mid = FY >> 1, jc = NY >> 1, w = [], pr = [], hue = []; let all = 0, got = 0, root = 0, gap = 0, run = 0;
  for (let s = 0; s < AROUND; s += 1 / 64) { const x = m.at360((m.X0 + s) % AROUND), i = Math.min(FX - 1, x / DF | 0), ci = Math.min(NX - 1, x / DC | 0); let c = 0; for (let j = 12; j < FY - 12; j++) if (b.ph[j * FX + i] > n0) c++; all++; if (c < 5) { run++; gap = Math.max(gap, run); continue; } run = 0; got++; w.push(c * DF); pr.push(H[mid * FX + i]); if (Math.max(pk[jc * NX + ci], pk[(jc - 1) * NX + ci]) > TL + J.hotRoot) root++; if (all % 3 === 0) hue.push(Math.max(ox[jc * NX + ci], ox[(jc - 3) * NX + ci] * .9)); }
  const W1 = w.slice(14, -14), mw = mean(W1), sw = sd(W1), dabs = m.dabs, g = []; for (let i = 1; i < dabs.length; i++) g.push(dabs[i] - dabs[i - 1]); const gs = g.slice(1, -1), mg = mean(gs), cv = gs.length > 3 && mg > .004 ? sd(gs) / mg : 1, so = hue.slice().sort((p, q) => p - q), hot = so.length ? so[so.length >> 1] : 0, sp = b.spd.slice(2, -2), bare = !dabs.length && m.path > .25;
  const r = { tube: true, part: got / Math.max(1, all), gap: gap / 64, tie: m.weldFar - m.X0 - AROUND, mw, sw, n: dabs.length, mg, cv, prof: mean(pr.slice(14, -14)), root: root / Math.max(1, got), hot, gray: hue.filter(q => q > 740).length / Math.max(1, hue.length), dips: m.dips, sticks: m.sticks, taper: m.taper, offAmps: m.offAmps, cracks: m.cracks || 0, hole: !!m.hole, bare, ipm: mean(sp) * 60 };
  const [s0, s1] = J.spec.size, [p0, p1] = J.spec.prof; r.sSize = mw ? cl(1 - off(mw, s0, s1, .06) - Math.max(0, sw / mw - .10) * 4) : 0; r.sProf = cl(1 - off(r.prof, bare ? -.02 : p0, p1, .030)); r.sRoot = cl((r.root - .45) / .45); r.sColor = cl(1 - off(hot, 0, 640, 220) - r.gray * .4);
  r.sDimes = bare ? (sp.length < 6 ? 0 : cl(1 - Math.max(0, sd(sp) / Math.max(.001, mean(sp)) - .18) * 2)) : dabs.length < 12 ? 0 : cl(1 - Math.max(0, cv - .13) * 1.9 - off(mg, .045, .135, .07)); r.crater = r.hole ? 0 : m.offAmps < 25 || m.taper > .8 ? 1 : cl(m.taper / .8) * .6; r.sTung = cl(1 - m.dips * .6 - m.sticks * .2);
  r.total = tally(r); r.tied = r.part > .985 && r.tie > .04; if (!r.tied && !r.hole) r.total = Math.min(r.total, 60); r.pass = r.tied && !r.hole && !r.cracks && r.total >= 75; return r;
}
