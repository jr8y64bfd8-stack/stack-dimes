// Keeps a record of the bead as it freezes: which deposit every spot belongs to, how much metal went in, how tall it stands and how hot it ran.
// It only reads the puddle model, never changes it. The drawing uses this record so each ripple has a real edge.
(function (root) {
  const G = [1, 4, 6, 4, 1], WASH = .34;
  class Bead {
    constructor(m) {
      this.m = m; const n = m.FX * m.FY, h = m.NX * m.NY; this.ph = new Float32Array(n).fill(-1); this.am = new Float32Array(n); this.hs = new Float32Array(n); this.hl = new Float32Array(n); this.R = new Float32Array(n * 4); this.pp = new Float32Array(n); this.P = 0; this.rip = 0; this.rv = []; this.ex = 0; this.es = 0; this.spd = []; this.td = this.tt = 0;
      this.tint = new Float32Array(h); this.was = new Uint8Array(h); this.toe = new Float32Array(h); this.dt = new Float32Array(n);
      this.n = 1; this.t = 9; this.per = .9; this.s = 0; this.bx = m.x; this.by = m.y; this.dabs = this.pulses = this.revs = this.taps = this.cool = 0; this.tapT = this.revT = -9; this.pass = m.pass; this.heat = 0; this.dx = 1; this.dy = 0; this.px = m.x; this.py = m.y; this.full = true; this.box = null; this.sp = 0; this.pm = 0; this.nl = 3; this.grp = 0;
    }
    beat(s, pulse) {                                              // a new deposit starts: a dab, a pulse, one side of a weave, or the puddle just moving on
      const m = this.m; if (!pulse && this.t < Math.min(.26, this.per * .34)) { this.s = Math.max(this.s, s); return; } 
      if (this.was0) s = Math.min(s, WASH); this.per = Math.max(.1, Math.min(2.4, this.t > 2.4 ? .9 : this.t)); this.n++; this.t = 0; this.s = s; this.bx = m.mx; this.by = m.my;
    }
    step(dt) {
      const m = this.m, { FX, DF, Lq, H, kind } = m, { ph, am, hs, pp } = this, pu = m.pulse, weave = kind === 'weave'; this.t += dt;
      if (m.pass !== this.pass) { this.pass = m.pass; this.old = [this.n + 20, this.pm, this.rip, this.hz || 10]; this.n = Math.ceil(this.n) + 40; this.t = 9; this.was.fill(0); this.dabs = this.pulses = 0; this.rv = []; this.spd = []; this.tapT = this.revT = -9; this.heat = 0; }
      const gx = m.x - this.px, gy = m.y - this.py; this.px = m.x; this.py = m.y; if (kind === 'free') { const q = Math.hypot(gx, gy); if (q > 1e-5) { const e = Math.min(1, q * 14); this.dx += (gx / q - this.dx) * e; this.dy += (gy / q - this.dy) * e; } }
      let sw = false; if (weave) { const lim = m.J ? m.J.swing : m.walk ? m.walk.swing : .2, o = m.y - m.YC; if (!this.es) this.es = o < 0 ? -1 : 1; if ((o - this.ex) * this.es > 0) this.ex = o; else if (Math.abs(o - this.ex) > lim * .25) { if (m.on && m.nl > 60) { this.rv.push({ x: m.x, y: this.ex }); this.revT = m.t; sw = true; } this.es *= -1; this.ex = o; } }
      if (m.on && Math.abs(gx) > 2e-4 && m.pw > .08) { this.td += Math.abs(gx); this.tt += dt; if (this.td > .06) { this.spd.push(this.td / this.tt); this.td = this.tt = 0; } }
      // Pulse. Slow enough to see, and each pulse freezes as its own ring, evenly spaced by travel speed and Hz. Too fast for that, and it
      // lays down tight even lines inside each deposit instead.
      const hz = pu ? pu.pps : 0, np = m.pulses - this.pulses; this.pulses = m.pulses; if (m.on) { const v = Math.hypot(gx, gy) / dt; this.sp += ((weave ? Math.abs(gx) / dt : v) - this.sp) * dt * .8; }
      if (hz !== this.hz) { this.hz = hz; this.k = 0; }
      if (!this.k || this.sp > .03) { const q = Math.max(1, .024 * hz / Math.max(.045, this.sp) - .25), w = Math.ceil(q); if (!this.k || w < this.k || q > this.k + .25) this.k = hz > 30 ? 9 : w; }      // pulses per ring, so rings never crowd tighter than about 1/40"
      const k = this.k, coin = hz > 0 && k <= 4 && !weave; this.P += dt * (m.on ? (hz > 44 ? 1 : hz) || (weave ? 10 * (1 + .45 * Math.sin(this.t * 5.1 + this.n * 2.3) * Math.sin(this.t * 2.3 + this.n)) : 0) : Math.min(this.hz || 7, 8));      // P counts pulses. With no pulse, a weave still freezes in faint uneven lines
      if (m.on) { this.pm = !hz ? 0 : coin ? 1 : weave ? 3 : 2; this.nl = coin ? k : 9; this.rip = coin ? k > 1 ? .55 : 0 : hz ? Math.max(0, Math.min(1, (44 - hz) / 14)) * (this.was0 ? .22 : 1) : weave ? .26 : 0; }
      if (coin) {
        if (np > 0) { this.grp += np; if (this.grp >= k) { this.grp = 0; this.beat(m.t - m.lastDab < 1.2 || m.inPud ? .95 : this.was0 ? WASH : .72, 1); this.per = k / hz; } }
        this.dabs = m.dabs.length; if (m.inPud) this.s = Math.max(this.s, .95);
      } else {
        if (m.dabs.length > this.dabs) { this.dabs = m.dabs.length; this.taps = m.t - this.tapT < 2 ? this.taps + 1 : 1; this.tapT = m.t; if (!weave || this.taps > 2) this.beat(.8); }
        if (weave && sw && !(this.taps > 2 && m.t - this.tapT < 2)) {    // a quick tight weave stacks one ripple per full swing, a slow one leaves a scale on each side
          const st = Math.abs(m.x - (this.rx ?? m.x)); this.rx = m.x; this.side = !this.side; if (st > .055 || this.side || Math.abs(m.mx - this.bx) > .075) this.beat(m.inPud || m.t - m.lastDab < 1.2 ? 1 : .6);
        }
        if (m.inPud && !weave) this.s = Math.max(this.s, .62 + .4 * Math.min(1.4, m.curVol / 5.5e-4));
        const go = Math.hypot(m.mx - this.bx, m.my - this.by);
        if (m.on) {                                               // feeding steady without swinging still freezes in even ripples as the puddle steps ahead
          if (weave) { if (m.t - this.revT > 1.5 && go > .052) { this.t = Math.max(this.t, .3); this.beat(m.inPud ? .85 : .4); } }
          else if (m.inPud && m.curVol > 9e-4 && go > .052) { this.t = Math.max(this.t, .3); this.beat(.75); }
          else if (m.t - m.lastDab > 1.7 && go > .034) { const t = this.t; this.t = 9; this.beat(.3); this.per = Math.max(.05, Math.min(1, t)); }
        }
      }
      if (!m.on && m.nl) { this.cool += dt; if (this.cool > .12) { this.cool = 0; this.t = 9; this.beat(.3); this.per = .12; } }
      const tau = this.t / this.per, f = this.n + (tau < .75 ? tau : .75 + .24 * (1 - Math.exp(-(tau - .75) / .24))), q = m.lq, P = this.P;
      if (q) for (let j = q[2]; j <= q[3]; j++) for (let i = q[0]; i <= q[1]; i++) { const k = j * FX + i; if (Lq[k]) { ph[k] = f; am[k] = this.s; hs[k] = H[k]; pp[k] = P; } }
      this.color(dt);
    }
    // Heat color. The middle of the bead runs hottest, so it goes cream and ice blue there, then blue, purple and gold out to the cool plate.
    color(dt) {
      const m = this.m, { T, NX, NY, DC, YC, ox } = m, { tint, toe, was } = this, TL = root.TL, free = m.kind === 'free', weave = m.kind === 'weave';
      if (m.on) this.heat += dt; if (weave) this.env = Math.max(Math.abs(m.y - YC), (this.env || 0) * (1 - dt * .12));      // how far out the swing reaches, so color is judged across the whole bead
      const gas = (m.on || m.offT < (m.post ?? 2.6)) ? m.gasR * (1 - Math.min(.5, Math.max(0, m.gap - .13) * 3)) : 0, rise = -165 + 250 * Math.min(1, this.heat / 24) + (weave ? -10 : free ? 30 : 0), hw = Math.max(.05, m.pw * .5 + (weave ? this.env : 0)), cx = free ? m.mx : 0, cy = free ? m.my : YC;
      for (let j = 0, k = 0; j < NY; j++) { const y = (j + .5) * DC, ey = y - m.y, oy = y - cy; for (let i = 0; i < NX; i++, k++) {
        const c = T[k]; if (c > TL) { was[k] = 1; toe[k] = Math.min(1, (free ? Math.abs(((i + .5) * DC - cx) * this.dy - oy * this.dx) : Math.abs(oy)) / hw); tint[k] = 0; continue; } if (c < 320) continue;
        const ex = (i + .5) * DC - m.x, d = Math.sqrt(ex * ex + ey * ey), q = gas ? Math.max(0, Math.min(1, (d / gas - .5) / .6)) : 1, w = was[k] ? Math.max(0, toe[k] - .35) / .65 : 1, inn = .74 - .18 * w;
        const e = c * (inn + (1 - inn) * q * .55) * 1.12 - 372 + rise * (1 - .55 * w) + Math.sin(i * .075 + j * .03 + 1.3) * 58 + Math.sin(i * .21 - j * .05) * 28; if (e > tint[k]) tint[k] += (e - tint[k]) * Math.min(1, dt * 5);
      } }
    }
    shade(k) { const o = this.m.ox[k], g = Math.max(0, Math.min(1, (o - 690) / 80)); return this.tint[k] * (1 - g) + (985 + (o - 690) * .6) * g; }      // cooked steel goes gray no matter what
    hue() { const m = this.m, l = []; for (let k = 0; k < this.was.length; k++) if (this.was[k] && this.toe[k] < .5) l.push(this.shade(k)); l.sort((a, b) => a - b); return l.length ? l[l.length >> 1] : 0; }
    get bare() { const m = this.m; return !m.dabs.length && m.path > .25; }
    // No filler: nothing to judge by dabs or build-up, so it goes by even travel (or even swings), width, color, crater and tungsten
    score(r) {
      const m = this.m, cl = q => Math.max(0, Math.min(1, q)), off = (v, lo, hi, s) => v < lo ? (lo - v) / s : v > hi ? (v - hi) / s : 0, mean = a => a.length ? a.reduce((p, c) => p + c, 0) / a.length : 0, sd = a => { const q = mean(a); return Math.sqrt(mean(a.map(v => (v - q) ** 2))); }; r.bare = this.bare;
      const tot = q => { let s = 20 * q.sSize + 22 * q.sDimes + 16 * q.sProf + 12 * q.sRoot + 14 * q.sColor + 11 * q.crater + 5 * q.sTung - 12 * q.dips; return s * (.62 + .38 * Math.min(q.sSize, q.sDimes, q.sProf, q.sRoot, q.sColor, .4 + .6 * q.crater)); };
      const end = s => { s *= r.part > .94 ? 1 : r.part; if (r.hole) s = Math.min(s * .5, 35); else if (r.crater < .5 || m.J && r.sRoot < .5) s = Math.min(s, 60); r.total = Math.max(0, Math.round(s)); return r; };
      if (!r.bare) {                                              // overfed: far more rod per inch than the joint needs, whether or not the puddle could take it
        const need = m.J && m.kind === 'line' && { butt: .0072, tee: .0137, lap: .0108, corner: .0115, edge: .0072 }[m.joint]; if (!need || r.len < .6) return r; const q = m.vols.reduce((p, c) => p + c, 0) / r.len / need;
        const s = cl(1 - (q - 1.25) * 3.2); r.over = q > 1.3; if (s >= r.sProf) return r; r.sProf = s; return end(tot(r));
      }
      const wv = m.kind === 'weave', J = m.J, hz = m.pulse ? m.pulse.pps : 0;
      if (wv) { const g = []; for (let i = 1; i < this.rv.length; i++) g.push(this.rv[i].x - this.rv[i - 1].x); const G = g.slice(1, -1); r.n = this.rv.length; r.mg = mean(G); r.cv = G.length > 3 && r.mg > .004 ? sd(G) / r.mg : 1; r.sDimes = r.n < 8 ? 0 : cl(1 - Math.max(0, r.cv - .16) * 1.7 - off(r.mg, .010, .13, .06)); }
      else { const G = this.spd.slice(2, -2); r.n = G.length; r.ipm = mean(G) * 60; r.mg = hz ? mean(G) / hz : 0; r.cv = G.length > 3 ? sd(G) / Math.max(.001, mean(G)) : 1; r.sDimes = G.length < 6 ? 0 : cl(1 - Math.max(0, r.cv - .15) * 2 - off(r.ipm, 1.6, 7.5, 2)); }
      let s; if (J) {
        const [s0, s1] = J.spec.size; r.more = false; if (J.kind !== 'vee') { r.sProf = cl(1 - Math.max(0, r.cut - .016) * 30); r.sSize = cl(1 - off(r.size, Math.min(s0, .10), s1 + .06, .06) - Math.max(0, r.sw / Math.max(r.size, .01) - .10) * 3); }
        s = tot(r);
      } else {
        r.sFill = 1; if (!wv) r.sWidth = cl(1 - off(r.mw, .15, .28, .07) - Math.max(0, r.sw / Math.max(r.mw, .01) - .08) * 4);
        s = 26 * r.sWidth + 32 * r.sDimes + 22 * r.sColor + 14 * r.crater + 6 * r.sTung - 12 * r.dips; s *= .65 + .35 * Math.min(r.sWidth, r.sDimes, r.sColor, .4 + .6 * r.crater);
      }
      return end(s);
    }
    // Smoothing pass: back over a finished bead with a slow pulse and no rod. Remember what was there, then run the normal second pass.
    wash() {
      const m = this.m, { FX, FY, DF, F } = m; this.was0 = Uint8Array.from(F, v => v > .5 ? 1 : 0); this.rip0 = this.tall(); const w = []; for (let i = (root.X0 + .3) / DF | 0; i < (root.X1 - .3) / DF; i += 4) { let c = 0; for (let j = 24; j < FY - 24; j++) c += this.was0[j * FX + i]; if (c) w.push(c * DF); }
      this.w0 = w.length ? w.reduce((p, c) => p + c, 0) / w.length : .2; if (!m.J) m.pass = Math.max(2, m.pass); m.nextPass();
    }
    tall() {                                                      // how tall the ripples stand down the middle of the bead, low to high, inches
      const m = this.m, { FX, FY, DF, H, F } = m, mid = FY >> 1, z = []; for (let i = (root.X0 + .2) / DF | 0; i < (root.X1 - .2) / DF; i++) { const k = mid * FX + i; z.push(F[k] > .5 ? (H[k] + H[k - FX] + H[k + FX]) / 3 : 0); }
      const w = Math.round(.06 / DF), d = []; for (let i = w; i < z.length - w; i += 2) { let lo = 9, hi = -9; for (let q = -w; q <= w; q++) { if (z[i + q] < lo) lo = z[i + q]; if (z[i + q] > hi) hi = z[i + q]; } d.push(hi - lo); } d.sort((a, b) => a - b); return d.length ? d[d.length >> 1] : 0;
    }
    scoreWash() {
      const m = this.m, { FX, FY, DF, DC, NX, NY, ox } = m, { ph, was0 } = this, n0 = this.old[0], cl = q => Math.max(0, Math.min(1, q)), off = (v, lo, hi, s) => v < lo ? (lo - v) / s : v > hi ? (v - hi) / s : 0, mean = a => a.length ? a.reduce((p, c) => p + c, 0) / a.length : 0, sd = a => { const q = mean(a); return Math.sqrt(mean(a.map(v => (v - q) ** 2))); };
      let a = 0, b = 0, cols = 0, all = 0; const hue = []; for (let i = root.X0 / DF | 0; i < root.X1 / DF; i++) { let c = 0; for (let j = 20; j < FY - 20; j++) { const k = j * FX + i; if (!was0[k]) continue; a++; if (ph[k] > n0) { b++; c++; } } all++; if (c > 4) { cols++; if (i % 3 === 0) hue.push(ox[(NY >> 1) * NX + Math.min(NX - 1, (i + .5) * DF / DC | 0)]); } }
      hue.sort((p, q) => p - q); const wv = m.kind === 'weave', hz = m.pulse ? m.pulse.pps : 0, hot = hue.length ? hue[hue.length >> 1] : 0, gray = hue.filter(q => q > 740).length / Math.max(1, hue.length), r = { wash: true, bare: true, part: cols / all, cover: a ? b / a : 0, tall: this.tall(), was: this.rip0, hot, gray, hole: !!m.hole, dips: m.dips, taper: m.taper, offAmps: m.offAmps };
      if (wv) { const g = []; for (let i = 1; i < this.rv.length; i++) g.push(this.rv[i].x - this.rv[i - 1].x); const G = g.slice(1, -1); r.n = this.rv.length; r.mg = mean(G); r.cv = G.length > 3 && r.mg > .004 ? sd(G) / r.mg : 1; r.sDimes = r.n < 8 ? 0 : cl(1 - Math.max(0, r.cv - .16) * 1.7 - off(r.mg, .010, .13, .06)); }
      else { const G = this.spd.slice(2, -2); r.n = G.length; r.ipm = mean(G) * 60; r.mg = hz ? mean(G) / hz : 0; r.cv = G.length > 3 ? sd(G) / Math.max(.001, mean(G)) : 1; r.sDimes = G.length < 6 ? 0 : cl(1 - Math.max(0, r.cv - .15) * 2 - off(r.ipm, 1.6, 7.5, 2)); }
      r.sCover = cl((r.cover - .35) / .5); r.sRip = cl(1 - (r.tall - .006) / .007); r.sColor = cl(1 - off(hot, 0, m.J && m.J.tint || (wv ? 660 : 620), 220) - gray * .4); r.crater = r.hole ? 0 : m.offAmps < 45 || m.taper > .8 ? 1 : cl(m.taper / .8) * .6; r.sTung = cl(1 - m.dips * .6);
      let s = 30 * r.sCover + 16 * r.sRip + 20 * r.sDimes + 18 * r.sColor + 11 * r.crater + 5 * r.sTung - 12 * r.dips; s *= .65 + .35 * Math.min(r.sCover, r.sRip, r.sDimes, r.sColor, .4 + .6 * r.crater); s *= r.part > .94 ? 1 : r.part; if (r.hole) s = Math.min(s * .5, 35); else if (r.crater < .5) s = Math.min(s, 60); r.total = Math.max(0, Math.round(s)); return r;
    }
    // Once the weld is done there is time to clean up the pulse record properly, so the ripples run smooth right into the seams
    polish() {
      const m = this.m, { FX, FY } = m, { ph, pp } = this, K = [1, 8, 28, 56, 70, 56, 28, 8, 1];
      for (let pass = 0; pass < 2; pass++) { const src = pp.slice(); for (let j = 4; j < FY - 4; j++) for (let i = 4; i < FX - 4; i++) { const k = j * FX + i, v = ph[k]; if (v < 0) continue; const st = pass ? FX : 1, p0 = src[k]; let s = 0, n = 0; for (let x = -4; x <= 4; x++) { const e = k + x * st, c = ph[e]; if (c < 0 || c - v > 1.1 || v - c > 1.1) continue; const d = src[e] - p0; if (d > 5 || d < -5) continue; s += src[e] * K[x + 4]; n += K[x + 4]; } pp[k] = s / n; } }
    }
    pack(b) {                                                     // b = the part of the plate that changed
      const m = this.m, { FX, FY, DF, F, H, gone, zr, J } = m, { ph, am, hs, hl, R, dt, pp } = this, P = 14, a0 = Math.max(0, b[0] - P), a1 = Math.min(FX, b[2] + P), c0 = Math.max(0, b[1] - P), c1 = Math.min(FY, b[3] + P);
      // Steel can't stand up in a spike, surface tension pulls it round. Distance in from the toe sets how high the crown can be.
      for (let j = c0; j < c1; j++) for (let i = a0; i < a1; i++) { const k = j * FX + i; dt[k] = F[k] > .5 ? 99 : 0; }
      const D2 = 1.4142; for (let j = c0 + 1; j < c1; j++) for (let i = a0 + 1; i < a1 - 1; i++) { const k = j * FX + i; if (dt[k]) dt[k] = Math.min(dt[k], dt[k - 1] + 1, dt[k - FX] + 1, dt[k - FX - 1] + D2, dt[k - FX + 1] + D2); }
      for (let j = c1 - 2; j >= c0; j--) for (let i = a1 - 2; i > a0; i--) { const k = j * FX + i; if (dt[k]) dt[k] = Math.min(dt[k], dt[k + 1] + 1, dt[k + FX] + 1, dt[k + FX + 1] + D2, dt[k + FX - 1] + D2); }
      const mid = FY >> 1, deep = J && J.kind !== 'butt';
      for (let j = b[1]; j < b[3]; j++) { const u = Math.abs(j + .5 - mid) * DF; for (let i = b[0]; i < b[2]; i++) {
        const k = j * FX + i, h = hs[k]; if (ph[k] < 0 || gone[k]) { hl[k] = H[k]; continue; } if (h <= 0) { hl[k] = h; continue; }
        const d = dt[k] * DF, cap = .36 * Math.sqrt(d + .0015) + (deep ? d * (J.kind === 'fillet' ? 1 : 1.3) : 0), x = h / cap; hl[k] = x < .75 ? h : cap * (.75 + .25 * Math.tanh((x - .75) / .25));
      } }
      for (let j = b[1]; j < b[3]; j++) for (let i = b[0]; i < b[2]; i++) {
        const k = j * FX + i, o = k * 4, v = ph[k]; let f = v, pm = pp[k];
        if (v >= 0 && i > 1 && j > 1 && i < FX - 2 && j < FY - 2) { let s = 0, n = 0, sp = 0, np = 0; const p0 = pp[k]; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const e = k + y * FX + x, c = ph[e]; if (c < 0 || c - v > 1.1 || v - c > 1.1) continue; const g = G[x + 2] * G[y + 2], d = pp[e] - p0; s += c * g; n += g; if (d < 4 && d > -4) { sp += pp[e] * g; np += g; } } f = s / n; pm = sp / np; }
        R[o] = f; R[o + 1] = Math.round(pm * 64) + Math.min(.99, am[k] * .5); R[o + 2] = F[k]; R[o + 3] = zr[j] + hl[k];
      }
    }
  }
  root.Bead = Bead;
})(window.TIG);
