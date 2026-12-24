// The same step as sim.js, number for number, with the heavy loops cut into small pieces. Safari gives up on speeding up one giant function and runs it
// ten times slower, which is what a 5 x 3 plate or a whole tube needs least. fastck.mjs checks that every number still comes out identical to sim.js.
(function (root) {
  const { K, DT, TS, TL } = root.TIG, LAT = 430, T0 = 22, KNEE = TS + LAT, TOP = TS + LAT * 0.08;
  function melt2(h, T, n, m1) { for (let k = 0; k < n; k++) { const q = h[k], c = q < TS ? q : q < KNEE ? TS + (q - TS) * 0.08 : TOP + (q - TS - LAT); T[k] = c > TL ? c + (c - TL) * m1 : c; } }
  function row(T, lap, k, e, up, dn, u, d) {                     // one row across the weld: left + right + the rows either side
    let c = T[k]; lap[k] = c + T[k + 1] - 2 * c + (T[k + dn] - c) * u + (T[k + up] - c) * d;
    for (k++; k < e; k++) { c = T[k]; lap[k] = T[k - 1] + T[k + 1] - 2 * c + (T[k + dn] - c) * u + (T[k + up] - c) * d; }
    c = T[k]; lap[k] = T[k - 1] + c - 2 * c + (T[k + dn] - c) * u + (T[k + up] - c) * d;
  }
  function spread(T, lap, wu, wd, NX, NY) { for (let j = 0; j < NY; j++) row(T, lap, j * NX, j * NX + NX - 1, j ? -NX : 0, j < NY - 1 ? NX : 0, wu[j], wd[j]); }
  function cool(h, lap, n, a, loss) { for (let k = 0; k < n; k++) { const q = h[k], c = q > TS ? (q < KNEE ? TS + (q - TS) * 0.08 : TOP + (q - TS - LAT)) : q; h[k] = q + (lap[k] * a - (c - T0) * loss * (c > 1900 ? 1 + (c - 1900) * 0.02 : 1)); } }
  function soak2(h, T, snk, NX, NY, dt) { for (let j = 0; j < NY; j++) { const s = snk[j]; if (s) for (let i = 0, k = j * NX; i < NX; i++, k++) { const c = T[k]; h[k] -= (c < TL ? c - T0 : TL - T0) * s * dt / 2; } } }      // the plate that runs on behind the joint
  function warm(h, cs, NX, DC, i0, i1, j0, j1, ax, ay, q, s) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + 0.5) * DC - ax, dy = (j + 0.5) * DC - ay; h[j * NX + i] += q * cs[j] * Math.exp(-(dx * dx + dy * dy) / (2 * s * s)); } }
  // 300 = pale straw, 450 = gold, 550 = salmon, 620 = purple, 700 = blue, 780+ = gray
  function oxide(k, c, d2, hot, ox, melt, dt, soak, gas, g2) {
    if (c > 700) hot[k] += dt; if (c > TL) { ox[k] = 0; melt[k] = 1; return; }
    const inn = melt[k] ? 0.40 : 0.56, q = g2 ? Math.max(0, Math.min(1, (Math.sqrt(d2) / gas - 0.55) / 0.6)) : 1, e = c * (inn + (1 - inn) * q) * 1.1 - 377 + Math.max(0, hot[k] - soak) * 42 * (c > 420 ? 1 : 0);
    if (e > ox[k]) ox[k] += (e - ox[k]) * Math.min(1, dt * 5);
  }
  function peak(h, T, pk, n) { for (let k = 0; k < n; k++) { const q = h[k]; T[k] = q < TS ? q : q < KNEE ? TS + (q - TS) * 0.08 : TOP + (q - TS - LAT); const c = T[k]; if (c > pk[k]) pk[k] = c; } }
  function tint(h, T, pk, hot, ox, melt, NX, NY, DC, x, y, dt, soak, gas, g2) {
    peak(h, T, pk, NX * NY); for (let j = 0, k = 0; j < NY; j++) { const dy = (j + 0.5) * DC - y, dy2 = dy * dy; for (let i = 0; i < NX; i++, k++) { const q = h[k]; if (q < 150) continue; const dx = (i + 0.5) * DC - x; oxide(k, q < TS ? q : q < KNEE ? TS + (q - TS) * 0.08 : TOP + (q - TS - LAT), dx * dx + dy2, hot, ox, melt, dt, soak, gas, g2); } }
  }
  root.TIG.slow = root.TIG.Weld.prototype.step;                  // sim.js's own, kept for checking
  root.TIG.Weld.prototype.step = {
    step() {                                                     // one 1/120 s tick
      const dt = DT; this.t += dt;
      const want = Math.min(K.maxAmps, Math.max(0, this.at));
      const { NX, NY, DC, YC } = this, free = this.kind === 'free', x0 = this.x, y0 = this.y;
      if (!this.walk) this.v += ((this.done ? 0 : this.vt) - this.v) * Math.min(1, dt * 11);
      this.x = free ? Math.min(this.L - 0.12, Math.max(0.12, this.x + this.v * dt)) : Math.min(3.2, Math.max(0.3, this.x + this.v * dt));
      if (free) { this.vy += ((this.done ? 0 : this.vyt) - this.vy) * Math.min(1, dt * 11); this.y = Math.min(this.W - 0.12, Math.max(0.12, this.y + this.vy * dt)); }
      else if (this.kind === 'weave') {                           // side to side: torch follows the thumb, and each change of direction is logged
        const wk = this.walk, lim = this.J ? this.J.swing : wk ? wk.swing : 0.2;
        this.y += (YC + Math.max(-lim, Math.min(lim, this.yt)) - this.y) * Math.min(1, dt * (wk ? 11 : 14));
        if (wk) {                                                 // the cup sits on the plate: every rock steps it ahead, like walking a drum
          const q = this.on && !this.done ? Math.abs(this.y - y0) * wk.step * (this.J ? .15 / lim : 1) : 0; this.x = Math.min(3.2, x0 + q); this.v += (q / dt - this.v) * Math.min(1, dt * 2.2) - 0;
        }
        const o = this.y - YC; if (!this.extS) this.extS = o < 0 ? -1 : 1;
        if ((o - this.ext) * this.extS > 0) this.ext = o; else if (Math.abs(o - this.ext) > lim * .25) { if (this.on && this.dabs.length) this.revs.push({ x: this.x, y: this.ext }); this.extS *= -1; this.ext = o; }
      }
      if (this.lift > 0) this.lift -= dt;
      this.z += (this.zt + (this.lift > 0 ? 0.09 : 0) - this.z) * Math.min(1, dt * 16);
      const hc = Math.max(0, this.Hc(this.x));
      if (this.J) { this.zh += (hc - this.zh) * Math.min(1, dt * (hc > this.zh ? 30 : 5)); this.gap = this.z + this.zh * .94 - hc; }        // in a joint your hand follows the metal up as it fills
      else this.gap = this.z - hc * 0.7;

      // arc on / off
      if (!this.done) {
        if (!this.on && want >= 8 && this.gap < 0.28 && (this.nl < 20 || Math.hypot(this.x - this.mx, this.y - this.my) < 0.3)) { this.on = true; this.offT = 0; this.ev(this.everOn ? 'restart' : 'strike'); this.everOn = true; this.cracked = false; if (free) { this.work = 0; this.taper = 0; } }
        if (this.on && (want < 8 || this.gap > 0.34)) { this.on = false; this.offAmps = this.avg; this.offT = 0; this.ev(want < 8 ? 'off' : 'lost'); }
      } else this.on = false;
      // Pulse: the pedal sets peak amps and background follows in proportion, so full pedal gives both presets.
      const pu = this.pulse; let out = want, mean = want, fast = 13; this.tight = 1;
      if (pu) {
        const lo = want * pu.base / pu.peak; mean = want * pu.on + lo * (1 - pu.on);
        if (pu.pps > 30) { out = mean; this.peak = this.on; this.tight = 1 - 0.14 * Math.min(1, (pu.pps - 30) / 120); }   // too fast to see: steady heat, tighter arc
        else {
          if (this.on) this.ph += dt * pu.pps; else this.ph = 0;
          const was = this.peak; this.peak = this.on && this.ph % 1 < pu.on; out = this.peak ? want : lo; fast = 70;
          if (was && !this.peak && this.on) { this.pulses++; if (pu.pps <= 6) this.rim(Math.min(6.5e-4, 2.4e-4 + this.sinceRim * 0.7)); }
        }
      }
      this.amps += ((this.on ? out : 0) - this.amps) * Math.min(1, dt * fast);
      this.avg += ((this.on ? mean : 0) - this.avg) * Math.min(1, dt * 13);
      if (this.on) {
        this.arcT += dt; this.offT = 0;
        this.work += (this.avg - this.work) * dt * (this.avg > this.work ? 1.2 : 0.12);
        if (this.avg < this.work * 0.72) this.taper += dt; else this.taper = 0;
        if (this.gap > 0.17) this.longT += dt;
        this.path += Math.hypot(this.x - x0, this.y - y0);
      } else if (this.everOn) this.offT += dt;

      // tungsten dip
      if (this.dipCool > 0) this.dipCool -= dt;
      if (this.on && this.gap < 0.012 && this.dipCool <= 0 && this.nl > 20) {
        this.dips++; this.dipCool = 1.3; this.lift = 0.45; this.ev('dip', this.x);
        this.stain(this.x, this.y, 0.05);
      }

      // heat
      const { h, T, lap, wu, wd, snk, cs } = this, J = this.J, a = K.alpha * dt / 2 / (DC * DC), loss = dt / 2 / (this.kind === 'free' ? K.tau * 0.7 : K.tau), m1 = K.stir - 1;
      const sink = J && J.sink ? 1 : 0;
      for (let sub = 0; sub < 2; sub++) { melt2(h, T, NX * NY, m1); spread(T, lap, wu, wd, NX, NY); cool(h, lap, NX * NY, a, loss); if (sink) soak2(h, T, snk, NX, NY, dt); }
      let ax = this.x, ay = this.y;
      if (this.on) {
        const g = Math.max(0.01, this.gap), wob = this.dips * 0.012;
        if (wob) { ax += Math.sin(this.t * 31) * wob; ay += Math.sin(this.t * 23 + 1) * wob; }
        const volts = 9.2 + 0.012 * this.amps + 13 * g, eff = K.eff * (1 - Math.min(0.45, Math.max(0, g - 0.08) * 1.25));
        const s = (K.sigma + K.sigmaLen * g) * this.tight, q = this.amps * volts * eff * K.watt * (J && J.eff || 1) / this.thick * dt / (2 * Math.PI * s * s), r = 3.2 * s;
        const i0 = Math.max(0, (ax - r) / DC | 0), i1 = Math.min(NX - 1, (ax + r) / DC | 0), j0 = Math.max(0, (ay - r) / DC | 0), j1 = Math.min(NY - 1, (ay + r) / DC | 0);
        warm(h, cs, NX, DC, i0, i1, j0, j1, ax, ay, q, s);
      }
      this.ax = ax; this.ay = ay;
      this.filler(dt);

      // temperature + heat tint (how hot the steel is once it is out from under the gas)
      const { hot, melt, pk } = this, soak = this.kind === 'weave' ? 7 : 5.5, gas = (this.on || this.offT < (this.post ?? 2.6)) ? this.gasR * (1 - Math.min(0.5, Math.max(0, this.gap - 0.13) * 3)) : 0, g2 = gas * gas, ox = this.ox;
      tint(h, T, pk, hot, ox, melt, NX, NY, DC, this.x, this.y, dt, soak, gas, g2);
    }
  }.step;

  /* ---------- the puddle's edge, and leveling it out ---------- */
  function scan(w, j, i0, i1, y, zj, o, T, NX, NY, DC, DF, FX, H, F, Lq, base, phi, cells, gone, col, rip, fine) {
    let v = y / DC - 0.5; v = v < 0 ? 0 : v > NY - 1.001 ? NY - 1.001 : v; const jj = v | 0, b = v - jj, r = jj * NX;
    for (let i = i0; i <= i1; i++) {
      const k = j * FX + i; if (gone[k] === 1) continue; const x = (i + 0.5) * DF; let u = x / DC - 0.5; u = u < 0 ? 0 : u > NX - 1.001 ? NX - 1.001 : u; const ii = u | 0, a = u - ii, q = r + ii, t = (T[q] * (1 - a) + T[q + 1] * a) * (1 - b) + (T[q + NX] * (1 - a) + T[q + NX + 1] * a) * b;
      if (t > TL) wet(w, k, i, j, x, y, zj, o, H, F, Lq, base, phi, cells, gone, col); else { if (Lq[k]) { Lq[k] = 0; w.Vl -= H[k]; H[k] += (rip(x, y) + fine) * (w.J ? Math.min(1, Math.max(0, H[k] + .01) / 0.016) : Math.min(1, Math.max(0, H[k]) / 0.012)); phi[k] = 0; } if (t > TS - 30) F[k] = Math.max(F[k], (t - TS + 30) / 47); }
    }
  }
  function wet(w, k, i, j, x, y, zj, o, H, F, Lq, base, phi, cells, gone, col) {      // o = [count, front, its y sum, its count, back, widest, x sum, y sum, box]
    if (!Lq[k]) { Lq[k] = 1; gone[k] = 0; if (H[k] < -0.05) H[k] = 0; w.Vl += H[k]; base[k] = zj + H[k]; phi[k] = 0; }
    F[k] = 1; if (o[0] < 59999) { cells[o[0]] = k; o[0] += 1; } col[i] += 1; if (col[i] > o[5]) o[5] = col[i]; o[6] += x; o[7] += y;
    if (x > o[1] + 1e-6) { o[1] = x; o[2] = y; o[3] = 1; } else if (x > o[1] - 1e-6) { o[2] += y; o[3] += 1; } if (x < o[4]) o[4] = x;
    if (i < o[8]) o[8] = i; if (i > o[9]) o[9] = i; if (j < o[10]) o[10] = j; if (j > o[11]) o[11] = j;
  }
  function relax(back, n, cells, base, phi, Lq, H, zr, FX, w) {
    for (let q = 0; q < n; q++) {
      const c = back ? cells[n - 1 - q] : cells[q], jz = c / FX | 0; let s = 0, p = 0, m = c - 1; if (Lq[m]) { s += base[m]; p += phi[m]; } else s += zr[jz] + H[m];
      m = c + 1; if (Lq[m]) { s += base[m]; p += phi[m]; } else s += zr[jz] + H[m]; m = c - FX; if (Lq[m]) { s += base[m]; p += phi[m]; } else s += zr[jz - 1] + H[m]; m = c + FX; if (Lq[m]) { s += base[m]; p += phi[m]; } else s += zr[jz + 1] + H[m];
      base[c] += w * (s * 0.25 - base[c]); phi[c] += w * (p * 0.25 + 1 - phi[c]);
    }
  }
  root.TIG.slowS = root.TIG.Weld.prototype.surface;
  root.TIG.Weld.prototype.surface = {
    surface(dt) {                                               // once per drawn frame: melt, level and freeze the puddle
      const { H, F, Lq, base, phi, cells, gone, col, DF, FX, FY, YC, zr } = this, q0 = this.lq, line = this.kind === 'line';
      if (!line && this.on && this.nl > 20 && !(this.pulse && this.pulse.pps <= 6) && Math.hypot(this.x - this.rimX, this.y - this.rimY) > 0.042) this.rim(2.3e-4);
      // look around the torch and around whatever is still liquid
      let i0 = (this.x - 0.36) / DF | 0, i1 = (this.x + 0.36) / DF | 0, j0 = (this.y - 0.32) / DF | 0, j1 = (this.y + 0.32) / DF | 0;
      if (q0) { const p = 0.05 / DF | 0; i0 = Math.min(i0, q0[0] - p); i1 = Math.max(i1, q0[1] + p); j0 = Math.min(j0, q0[2] - p); j1 = Math.max(j1, q0[3] + p); }
      i0 = Math.max(1, i0); j0 = Math.max(1, j0); i1 = Math.min(FX - 2, i1); j1 = Math.min(FY - 2, j1);
      // Each dab leaves a round edge. Find the newest one that covers a freezing spot and how far inside it we are.
      const D = this.rims;
      const rip = (x, y) => {
        for (let q = D.length - 1, e = Math.max(0, q - 24); q >= e; q--) {
          const d = D[q], u = d.r - Math.hypot(x - d.x, y - d.y); if (u <= 0) continue;
          const amp = 0.0105 * Math.min(1.5, d.v / 5.5e-4) * (this.J ? .85 : 1);
          return amp * ((1 - Math.exp(-u / 0.006)) * Math.exp(-u / 0.045) * 1.25 - 0.38 * Math.exp(-u / 0.15));
        } return 0;
      };
      const fine = 0.0007 * Math.sin(this.t * 34);
      const o = this.so ||= new Float64Array(13); o.fill(0); o[1] = -1; o[4] = 99; o[8] = 1e9; o[9] = -1; o[10] = 1e9; o[11] = -1; col.fill(0, i0, i1 + 1);
      for (let j = j0; j <= j1; j++) { const y = (j + 0.5) * DF; scan(this, j, i0, i1, y, zr[j], o, this.T, this.NX, this.NY, this.DC, DF, FX, H, F, Lq, base, phi, cells, gone, col, rip, fine); }
      const n = o[0], f = o[1], fy = o[2], fn = o[3], b = o[4], wmax = o[5], sx = o[6], sy = o[7], l0 = o[8], l1 = o[9], m0 = o[10], m1 = o[11];
      this.nl = n; this.lq = n ? [l0, l1, m0, m1] : null; this.front = n ? f : this.x + 0.03; this.frontY = n ? fy / fn : this.y; this.back = n ? b : this.x;
      if (n) { this.mx = sx / n; this.my = sy / n; }
      this.area = n * DF * DF; this.pw = line ? wmax * DF : Math.sqrt(this.area * 4 / Math.PI) * 0.92;
      // The six joints. A puddle holds up as long as it keeps moving on. Park it and the steel around it goes soft, so it lets go sooner or later at any heat. A weave can run wider than a stringer while it moves, but parked it only holds what a stringer holds. risk = 1 is where a weave lets go
      if (this.J && this.kind !== 'free') {
        this.fwd += (Math.abs(this.x - this.xs) / dt - this.fwd) * dt / 1.2; this.xs = this.x; const parked = this.on && n > 60 && this.fwd < .010;
        this.sit = parked ? this.sit + dt : Math.max(0, this.sit - dt * 4); this.soft = parked ? 1 - Math.min(.35, Math.max(0, this.sit - (line ? K.parkLine : K.park)) * K.sag) : 1;
        if (!line) this.risk = Math.max(this.area / (this.J.blow * .40), parked ? Math.min(wmax * DF, this.front - this.back + DF) / (this.J.blow * this.soft) : 0);
      }
      if (n > 4) {
        const w = 1.72;
        for (let it = 0; it < 12; it++) relax(it & 1, n, cells, base, phi, Lq, H, zr, FX, w);
        let sb = 0, sp = 0; for (let q = 0; q < n; q++) { sb += base[cells[q]] - zr[cells[q] / FX | 0]; sp += phi[cells[q]]; }
        // Surface tension only lets a puddle crown so high. Rod past that doesn't go in, so a small cold puddle can't grow a spike.
        let pm = 1; for (let q = 0; q < n; q++) if (phi[cells[q]] > pm) pm = phi[cells[q]];
        const top = .80 * DF / Math.sqrt(pm), want = (this.Vl - sb) / Math.max(1, sp), goal = Math.min(top, want), om = 46;   // springy, so a dab makes the puddle surge
        if (want > top) this.Vl = sb + top * sp;
        for (let s = 0; s < 4; s++) { const d = dt / 4; this.lamV += (om * om * (goal - this.lam) - 2 * 0.32 * om * this.lamV) * d; this.lam += this.lamV * d; }
        if (Math.abs(this.lam - goal) > Math.abs(goal) * 2 + 1e-4) { this.lam = goal; this.lamV = 0; }
        for (let q = 0; q < n; q++) { const c = cells[q]; H[c] = Math.max(-.04, base[c] + this.lam * phi[c] - zr[c / FX | 0]); }
      } else { this.lam = 0; this.lamV = 0; if (n === 0) this.Vl = 0; }
      // snapped the arc off hot: the crater shrinks and cracks
      if (!n && this.everOn && !this.on && !this.cracked && !this.hole && this.dabs.length) {
        this.cracked = true; if (this.offAmps > 45 && this.taper < 0.5) { this.cracks = (this.cracks || 0) + 1; this.crack(this.endX, this.endY); }
      }
      if (n && !this.on) { this.endX = this.mx; this.endY = this.my; }
      // blow-through
      if (this.on && (this.J ? (line ? this.pw > this.J.blow * this.soft : this.kind === 'weave' ? this.risk > 1 : this.area > this.J.blow * .40) : line ? this.pw > 0.345 : this.area > (this.kind === 'weave' ? 0.155 : 0.12))) { this.burn += dt; if (this.burn > 0.6) this.blow(); } else this.burn = Math.max(0, this.burn - dt);
      const B = this.box; this.box = B ? [Math.min(B[0], i0 - 1), Math.min(B[1], j0 - 1), Math.max(B[2], i1 + 2), Math.max(B[3], j1 + 2)] : [i0 - 1, j0 - 1, i1 + 2, j1 + 2];   // changed area since it was last drawn
    }
  }.surface;
})(typeof window !== 'undefined' ? window : globalThis);
