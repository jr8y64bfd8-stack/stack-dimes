// TIG puddle model. Units: inches, seconds, deg C. No drawing in here, so it can be tested by itself.
(function (root) {
  const DT = 1 / 120, TS = 1420, LAT = 430, TL = TS + 17, T0 = 22;
  const X0 = 0.5, X1 = 3.0;                     // start mark, stop mark on the bead coupons
  // Plates. dc = heat grid, df = surface grid (cells per inch)
  const PLATES = { line: { L: 3.5, W: 1.5, dc: 56, df: 160 }, weave: { L: 3.5, W: 1.5, dc: 56, df: 160 }, free: { L: 5, W: 3, dc: 48, df: 128 } };

  // Tunable numbers, all in one place
  const K = {
    alpha: 0.0072,      // heat spread, in^2/s
    stir: 2.6,          // puddle stirs itself, so heat moves faster in liquid
    tau: 8.0,           // how fast the backing bar pulls heat out, s
    watt: 0.1059,       // deg C * in^2 / s per watt for 11 ga 304
    eff: 0.82,          // arc efficiency at a tight arc
    sigma: 0.050,       // arc footprint
    sigmaLen: 0.21,     // extra footprint per inch of arc length
    gas: 0.40,          // gas coverage radius, in
    dabMin: 3.4e-4, dabRate: 2.0e-3,   // filler volume, in^3 and in^3/s
    lay: 5.2e-4,        // held down, the rod feeds at a lay-wire pace, in^3/s
    park: 10, parkLine: 14, sag: .015, // sit still this many seconds, weave or stringer, and the puddle holds this much less every second after
    maxAmps: 250
  };
  // Joints. u = distance across the weld, z = height, both seen with the torch pointing straight down the middle.
  // zb is the bare metal before welding. A 90 degree inside corner is a V, an outside corner is a roof with a notch.
  const S2 = Math.SQRT1_2, T11 = 0.12, NT = T11 * S2;
  const JOINTS = {
    butt: { name: 'Butt', kind: 'butt', note: '11 ga, tight square butt', zb: () => 0, sink: 0, swing: .12, blow: .345, wire: 1, ky: .64, amps: 100, spec: { size: [.19, .30], prof: [.012, .066] }, walk: 1 },
    vee: { name: 'V-groove', kind: 'vee', note: '3/16" plate, 75° groove', zb: u => Math.min(0, -.155 + Math.abs(u) * 1.303), thick: 1.2, sink: 0, eff: 1.04, swing: .10, blow: .40, wire: 1.9, ky: .87, amps: 150, tint: 720, spec: { size: [.25, .42], prof: [-.012, .075] }, walk: 1, cup6: 1 },
    tee: { name: 'T joint', kind: 'fillet', note: '11 ga, 90° fillet', zb: u => Math.abs(u), sink: .35, sinkW: .07, eff: 1.15, swing: .085, blow: .36, wire: 1.9, ky: .94, up: 1, amps: 130, spec: { size: [.125, .215], prof: [-.032, .040] }, walk: 1, cup6: 1 },
    lap: { name: 'Lap', kind: 'fillet', note: '11 ga, fillet on the edge', zb: u => u > -NT ? Math.abs(u) : u + 2 * NT, sink: .30, sinkW: .06, eff: 1.08, swing: .075, blow: .34, wire: 1.5, ky: .94, up: 1, amps: 112, lay: .7, spec: { size: [.11, .20], prof: [-.03, .046] }, walk: 1, cup6: 1 },
    corner: { name: 'Corner', kind: 'corner', note: '11 ga, outside corner to corner', zb: u => NT - Math.abs(Math.abs(u) - NT), sink: 0, swing: .07, blow: .33, wire: 1.6, ky: .93, amps: 110, spec: { size: [.19, .31], prof: [.095, .19] } },
    edge: { name: 'Edge', kind: 'edge', note: '11 ga, two edges side by side', zb: u => -4 * Math.max(0, Math.abs(u) - T11), sink: 0, swing: .06, blow: .33, wire: 1, ky: .74, amps: 95, spec: { size: [.20, .275], prof: [.015, .085] } }
  };
  const tOf = h => h < TS ? h : h < TS + LAT ? TS + (h - TS) * 0.08 : TS + LAT * 0.08 + (h - TS - LAT);

  class Weld {
    constructor(kind = 'line', joint = '') {
      this.joint = joint; const J = this.J = JOINTS[joint] || null;
      const p = PLATES[kind]; this.kind = kind; this.L = p.L; this.W = p.W; this.DC = 1 / p.dc; this.DF = 1 / p.df; this.YC = p.W / 2;
      const NX = this.NX = Math.round(p.L * p.dc), NY = this.NY = Math.round(p.W * p.dc), FX = this.FX = Math.round(p.L * p.df), FY = this.FY = Math.round(p.W * p.df);
      for (const k of ['h', 'T', 'lap', 'ox', 'hot']) this[k] = new Float32Array(NX * NY); this.melt = new Uint8Array(NX * NY);
      for (const k of ['H', 'F', 'base', 'phi', 'dirtMap']) this[k] = new Float32Array(FX * FY); this.Lq = new Uint8Array(FX * FY); this.gone = new Uint8Array(FX * FY);
      // bare metal height per row, and how far apart rows really are along the plate, so heat runs down both legs properly
      const at = (q, d) => J ? J.zb((q + .5) * d - this.YC) : 0; this.zr = Float32Array.from({ length: FY }, (_, j) => at(j, this.DF));
      const ds = Float32Array.from({ length: NY }, (_, j) => { const e = this.DC * .5; return this.DC * Math.hypot(1, J ? (J.zb((j + .5) * this.DC - this.YC + e) - J.zb((j + .5) * this.DC - this.YC - e)) / this.DC : 0); }), D2 = this.DC * this.DC;
      this.cs = ds.map(q => this.DC / q); this.wu = ds.map((q, j) => j < NY - 1 ? D2 / (q * (q + ds[j + 1]) / 2) : 0); this.wd = ds.map((q, j) => j ? D2 / (q * (q + ds[j - 1]) / 2) : 0);
      this.snk = ds.map((q, j) => J && J.sink && Math.abs((j + .5) * this.DC - this.YC) < J.sinkW ? J.sink : 0); this.thick = J && J.thick || 1; this.wire = J ? J.wire : 1; this.pk = new Float32Array(NX * NY);
      this.cells = new Int32Array(60000); this.col = new Int16Array(FX); this.gasR = K.gas;
      this.reset();
    }
    reset() {
      this.h.fill(T0); this.T.fill(T0); for (const k of ['ox', 'hot', 'melt', 'pk', 'H', 'F', 'Lq', 'base', 'phi', 'dirtMap', 'gone']) this[k].fill(0);
      this.pass = 1; this.root = 0; this.fresh();
    }
    nextPass() {                                                  // same joint, cooled off, metal left where it is
      if (this.pass === 1) this.root = this.rootFused(); this.h.fill(60); this.T.fill(60); for (const k of ['hot', 'Lq', 'base', 'phi']) this[k].fill(0); for (let k = 0; k < this.F.length; k++) if (this.H[k] < -.06 && this.gone[k] !== 1) this.H[k] = 0;
      this.pass++; this.fresh();
    }
    fresh() {
      Object.assign(this, {
        t: 0, x: X0, y: this.YC, v: 0, vy: 0, ax: X0, ay: this.YC, z: 0.115, gap: 0.115, zh: 0, amps: 0, avg: 0, ph: 0, peak: false, pulses: 0, on: false, everOn: false, offT: 0, done: false,
        vt: 0, vyt: 0, yt: 0, zt: 0.115, at: 0, dab: false,                 // controls: travel in/s, torch height, amps, filler
        Vl: 0, lam: 0, lamV: 0, nl: 0, pw: 0, sinceRim: 0, tight: 1, front: X0, frontY: this.YC, back: X0, mx: X0, my: this.YC, rims: [], rimX: -9, rimY: -9, revs: [], ext: 0, extS: 0, path: 0, holes: 0, lq: null,
        rod: 0, rodHold: 0, stuck: 0, lastDab: -9, lastVol: 0, inPud: false, curVol: 0,
        dabs: [], vols: [], dips: 0, sticks: 0, dipCool: 0, lift: 0, burn: 0, xs: X0, fwd: 0, sit: 0, soft: 1, risk: 0, hole: null,
        work: 0, taper: 0, cracked: false, cracks: 0, endX: X0, endY: this.YC, offAmps: 0, longT: 0, arcT: 0, events: [], box: [0, 0, this.FX, this.FY], seed: 1
      });
    }
    ev(n, d) { this.events.push({ n, d, t: this.t }); }
    rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
    sampT(x, y) {
      const { NX, NY, T } = this; let u = x / this.DC - 0.5, v = y / this.DC - 0.5;
      u = u < 0 ? 0 : u > NX - 1.001 ? NX - 1.001 : u; v = v < 0 ? 0 : v > NY - 1.001 ? NY - 1.001 : v;
      const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
      return (T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + NX] * (1 - a) + T[k + NX + 1] * a) * b;
    }
    Zc(x, y = this.y) { const j = Math.min(this.FY - 1, Math.max(0, y / this.DF | 0)); return this.zr[j] + this.Hc(x, y); }
    Hc(x, y = this.y) { const i = Math.min(this.FX - 1, Math.max(0, x / this.DF | 0)), j = Math.min(this.FY - 1, Math.max(0, y / this.DF | 0)); return this.H[j * this.FX + i]; }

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
      for (let sub = 0; sub < 2; sub++) {
      for (let k = 0; k < NX * NY; k++) { const c = tOf(h[k]); T[k] = c > TL ? c + (c - TL) * m1 : c; }
      for (let j = 0; j < NY; j++) {
        const jm = j ? -NX : 0, jp = j < NY - 1 ? NX : 0;
        for (let i = 0, k = j * NX; i < NX; i++, k++) {
          const c = T[k];
          lap[k] = (i ? T[k - 1] : c) + (i < NX - 1 ? T[k + 1] : c) - 2 * c + (T[k + jp] - c) * wu[j] + (T[k + jm] - c) * wd[j];
        }
      }
      for (let k = 0; k < NX * NY; k++) {
        const c = h[k] > TS ? tOf(h[k]) : h[k]; h[k] += lap[k] * a - (c - T0) * loss * (c > 1900 ? 1 + (c - 1900) * 0.02 : 1);
      }
      if (J && J.sink) for (let j = 0; j < NY; j++) if (snk[j]) for (let i = 0, k = j * NX; i < NX; i++, k++) h[k] -= (T[k] < TL ? T[k] - T0 : TL - T0) * snk[j] * dt / 2;   // the plate that runs on behind the joint
      }
      let ax = this.x, ay = this.y;
      if (this.on) {
        const g = Math.max(0.01, this.gap), wob = this.dips * 0.012;
        if (wob) { ax += Math.sin(this.t * 31) * wob; ay += Math.sin(this.t * 23 + 1) * wob; }
        const volts = 9.2 + 0.012 * this.amps + 13 * g, eff = K.eff * (1 - Math.min(0.45, Math.max(0, g - 0.08) * 1.25));
        const s = (K.sigma + K.sigmaLen * g) * this.tight, q = this.amps * volts * eff * K.watt * (J && J.eff || 1) / this.thick * dt / (2 * Math.PI * s * s), r = 3.2 * s;
        const i0 = Math.max(0, (ax - r) / DC | 0), i1 = Math.min(NX - 1, (ax + r) / DC | 0), j0 = Math.max(0, (ay - r) / DC | 0), j1 = Math.min(NY - 1, (ay + r) / DC | 0);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const dx = (i + 0.5) * DC - ax, dy = (j + 0.5) * DC - ay; h[j * NX + i] += q * cs[j] * Math.exp(-(dx * dx + dy * dy) / (2 * s * s));
        }
      }
      this.ax = ax; this.ay = ay;
      this.filler(dt);

      // temperature + heat tint (how hot the steel is once it is out from under the gas)
      const { hot, melt, pk } = this, soak = this.kind === 'weave' ? 7 : 5.5, gas = (this.on || this.offT < (this.post ?? 2.6)) ? this.gasR * (1 - Math.min(0.5, Math.max(0, this.gap - 0.13) * 3)) : 0, g2 = gas * gas, ox = this.ox;
      for (let j = 0, k = 0; j < NY; j++) {
        const dy = (j + 0.5) * DC - this.y, dy2 = dy * dy;
        for (let i = 0; i < NX; i++, k++) {
          const c = T[k] = tOf(h[k]); if (c > pk[k]) pk[k] = c;
          if (c < 150) continue;
          if (c > 700) hot[k] += dt;
          if (c > TL) { ox[k] = 0; melt[k] = 1; continue; }
          const dx = (i + 0.5) * DC - this.x, d2 = dx * dx + dy2;
          // 300 = pale straw, 450 = gold, 550 = salmon, 620 = purple, 700 = blue, 780+ = gray
          const inn = melt[k] ? 0.40 : 0.56, q = g2 ? Math.max(0, Math.min(1, (Math.sqrt(d2) / gas - 0.55) / 0.6)) : 1;
          const e = c * (inn + (1 - inn) * q) * 1.1 - 377 + Math.max(0, hot[k] - soak) * 42 * (c > 420 ? 1 : 0);
          if (e > ox[k]) ox[k] += (e - ox[k]) * Math.min(1, dt * 5);
        }
      }
    }

    stain(x, y, r) {
      const { DF, FX } = this;
      const i0 = (x - r) / DF | 0, i1 = (x + r) / DF | 0, j0 = (y - r) / DF | 0, j1 = (y + r) / DF | 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot((i + .5) * DF - x, (j + .5) * DF - y) / r; if (d < 1) { const k = j * FX + i; this.dirtMap[k] = Math.max(this.dirtMap[k], (1 - d) * (0.6 + 0.8 * this.rnd())); }
      }
    }

    filler(dt) {
      if (this.stuck > 0) { this.stuck -= dt; this.rod = 1; if (this.stuck <= 0) { this.rodHold = 0; this.needUp = true; } return; }
      if (!this.dab) this.needUp = false;
      const go = (this.dab && !this.needUp && !this.done) || this.rodHold > 0;
      if (this.dab && !this.needUp && !this.wasDab) this.rodHold = 0.13;
      this.wasDab = this.dab; if (this.rodHold > 0) this.rodHold -= dt;
      this.rod = Math.max(0, Math.min(1, this.rod + (go ? dt / 0.055 : -dt / 0.09)));
      if (this.rod >= 1) {
        const px = this.front - 0.022, py = this.frontY, wet = this.nl * this.DF * this.DF > 0.0024 && this.pw > 0.095 && this.sampT(px, py) > TS && Math.hypot(this.x - this.mx, this.y - this.my) < 0.35;
        if (!this.inPud) {
          if (wet) {
            this.inPud = true; this.lastDab = this.t; this.curVol = 0; this.dabs.push(px); this.vols.push(0); this.held = 0;
            if (!(this.pulse && this.pulse.pps <= 6)) this.rim(5.5e-4); this.add(K.dabMin * this.wire, px, py); this.ev('dab', px);
          } else if (this.on && !this.coldFlag) {
            this.coldFlag = true;
            if (this.sampT(px, py) > 700) { this.stuck = 0.7; this.sticks++; this.ev('stuck'); } else this.ev('cold');
          }
        } else if (wet) { this.held += dt; this.add((this.held < 0.22 ? K.dabRate : K.lay * (this.J && this.J.lay || 1)) * this.wire * dt, px, py); }
      } else if (this.rod < 0.6) { this.inPud = false; this.coldFlag = false; }
    }
    rim(v) { this.sinceRim = 0;                                                      // a dime: where the puddle sat, and how big it was
      if (this.nl < 12) return; const r = Math.sqrt(this.nl / Math.PI) * this.DF * 0.97;
      this.rims.push({ x: this.mx, y: this.my, r, v, t: this.t }); if (this.rims.length > 60) this.rims.shift(); this.rimX = this.x; this.rimY = this.y;
    }
    add(v, px, py) {
      const { DC, NX } = this;
      this.Vl += v / (this.DF * this.DF); this.curVol += v; this.sinceRim += v; this.lastVol = this.curVol; this.vols[this.vols.length - 1] = this.curVol;
      const s = 0.035 + (this.wire - 1) * .012, q = v * 1750 / (0.12 * this.thick) / (2 * Math.PI * s * s), r = 0.09, h = this.h;   // cold wire chills the puddle
      const i0 = (px - r) / DC | 0, i1 = (px + r) / DC | 0, j0 = (py - r) / DC | 0, j1 = (py + r) / DC | 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1 && i < NX; i++) {
        const dx = (i + .5) * DC - px, dy = (j + .5) * DC - py; h[j * NX + i] -= q * Math.exp(-(dx * dx + dy * dy) / (2 * s * s));
      }
    }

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
      let n = 0, f = -1, fy = 0, fn = 0, b = 99, wmax = 0, sx = 0, sy = 0, l0 = 1e9, l1 = -1, m0 = 1e9, m1 = -1; col.fill(0, i0, i1 + 1);
      for (let j = j0; j <= j1; j++) {
        const y = (j + 0.5) * DF, zj = zr[j];
        for (let i = i0; i <= i1; i++) {
          const k = j * FX + i; if (gone[k] === 1) continue;
          const x = (i + 0.5) * DF, T = this.sampT(x, y), liq = T > TL;
          if (liq) {
            if (!Lq[k]) { Lq[k] = 1; gone[k] = 0; if (H[k] < -0.05) H[k] = 0; this.Vl += H[k]; base[k] = zj + H[k]; phi[k] = 0; }
            F[k] = 1; if (n < 59999) cells[n++] = k; if (++col[i] > wmax) wmax = col[i]; sx += x; sy += y;
            if (x > f + 1e-6) { f = x; fy = y; fn = 1; } else if (x > f - 1e-6) { fy += y; fn++; } if (x < b) b = x;
            if (i < l0) l0 = i; if (i > l1) l1 = i; if (j < m0) m0 = j; if (j > m1) m1 = j;
          } else {
            if (Lq[k]) { Lq[k] = 0; this.Vl -= H[k]; H[k] += (rip(x, y) + fine) * (this.J ? Math.min(1, Math.max(0, H[k] + .01) / 0.016) : Math.min(1, Math.max(0, H[k]) / 0.012)); phi[k] = 0; }
            if (T > TS - 30) F[k] = Math.max(F[k], (T - TS + 30) / 47);
          }
        }
      }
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
        for (let it = 0; it < 12; it++) for (let q = 0; q < n; q++) {
          const c = it & 1 ? cells[n - 1 - q] : cells[q]; let s = 0, p = 0;
          const jz = c / FX | 0; let m = c - 1; if (Lq[m]) { s += base[m]; p += phi[m]; } else s += zr[jz] + H[m];
          m = c + 1; if (Lq[m]) { s += base[m]; p += phi[m]; } else s += zr[jz] + H[m]; m = c - FX; if (Lq[m]) { s += base[m]; p += phi[m]; } else s += zr[jz - 1] + H[m]; m = c + FX; if (Lq[m]) { s += base[m]; p += phi[m]; } else s += zr[jz + 1] + H[m];
          base[c] += w * (s * 0.25 - base[c]); phi[c] += w * (p * 0.25 + 1 - phi[c]);
        }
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
    crack(x, y) {
      const { DF, FX } = this;
      for (let r = 0; r < 4; r++) {
        let a = r * 1.7 + 0.5, px = x, py = y; const len = 9 + 7 * this.rnd();
        for (let s = 0; s < len; s++) {
          const k = (py / DF | 0) * FX + (px / DF | 0); this.H[k] -= 0.07; this.gone[k] = 2; if (s < 4) { this.H[k + 1] -= 0.07; this.gone[k + 1] = 2; }
          a += (this.rnd() - 0.5) * 0.9; px += Math.cos(a) * DF; py += Math.sin(a) * DF * 0.8;
        }
      }
      this.ev('crack', x);
    }
    blow() {
      const { DF, FX, FY, DC, NX, NY } = this, x = this.mx, YC = this.my, r = 0.13; this.hole = { x, r }; this.holes++; this.burn = 0; this.on = false; this.done = this.kind !== 'free'; this.at = 0; this.offAmps = this.avg; this.ev('blow', x);
      for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) {
        const dx = (i + .5) * DF - x, dy = (j + .5) * DF - YC, a = Math.atan2(dy, dx), R = r * (1 + 0.10 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7)), d = Math.hypot(dx, dy);
        if (d < R) { const k = j * FX + i; if (this.Lq[k]) this.Vl -= this.H[k]; this.H[k] = -0.12; this.Lq[k] = 0; this.gone[k] = 1; }
      }
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) if (Math.hypot((i + .5) * DC - x, (j + .5) * DC - YC) < r) this.h[j * NX + i] = 600;
    }

    score() {
      const { DF, FX, FY, DC, NX, NY, H, F } = this, weave = this.kind === 'weave', w = [], ht = [], hue = [];
      let first = -1, last = -1;
      for (let i = 0; i < FX; i++) { let c = 0, m = 0; for (let j = 30; j < FY - 30; j++) { const k = j * FX + i; if (F[k] > 0.5) { c++; if (H[k] > m) m = H[k]; } } if (c > 6) { if (first < 0) first = i; last = i; } w.push(c * DF); ht.push(m); }
      const len = first < 0 ? 0 : (last - first) * DF, a = first + 18, b = last - 26, W1 = w.slice(a, b), H1 = ht.slice(a, b);
      const mean = r => r.length ? r.reduce((p, c) => p + c, 0) / r.length : 0, sd = r => { const m = mean(r); return Math.sqrt(mean(r.map(q => (q - m) ** 2))); };
      for (let i = a; i < b; i += 3) { const cx = Math.min(NX - 1, (i + .5) * DF / DC | 0); hue.push(this.ox[(NY >> 1) * NX + cx]); }
      const mw = mean(W1), sw = sd(W1), mh = mean(H1), D = weave ? this.revs.map(q => q.x) : this.dabs, gaps = []; for (let i = 1; i < D.length; i++) gaps.push(D[i] - D[i - 1]);
      const G = gaps.slice(1, -1), mg = mean(G), cv = G.length > 3 && mg > 0.004 ? sd(G) / mg : 1;
      const sorted = hue.slice().sort((p, q) => p - q), hot = sorted.length ? sorted[sorted.length * 0.5 | 0] : 0, gray = hue.filter(q => q > 740).length / Math.max(1, hue.length);
      const cl = q => Math.max(0, Math.min(1, q)), part = cl(len / (X1 - X0));
      const amp = weave && this.revs.length > 3 ? mean(this.revs.slice(1).map(q => Math.abs(q.y))) : 0;
      const r = { len, mw, sw, mh, n: D.length, mg, cv, hot, gray, amp, dips: this.dips, sticks: this.sticks, taper: this.taper, offAmps: this.offAmps, hole: !!this.hole, part };
      const off = (v, lo, hi, s) => v < lo ? (lo - v) / s : v > hi ? (v - hi) / s : 0;
      r.sWidth = weave ? cl(1 - off(mw, 0.36, 0.52, 0.10) - Math.max(0, sw / Math.max(mw, .01) - 0.08) * 4) : cl(1 - off(mw, 0.180, 0.260, 0.07) - Math.max(0, sw / Math.max(mw, .01) - 0.07) * 4.5);
      r.sDimes = weave ? (D.length < 8 ? 0 : cl(1 - Math.max(0, cv - 0.16) * 1.7 - off(mg, 0.012, 0.09, 0.06))) : D.length < 6 ? 0 : cl(1 - Math.max(0, cv - 0.09) * 2.1 - off(mg, 0.055, 0.125, 0.07));
      r.sFill = cl(1 - off(mh, weave ? 0.022 : 0.028, 0.078, 0.03));
      r.sColor = cl(1 - off(hot, 0, weave ? 660 : 610, 220) - gray * 0.4);
      r.crater = this.hole ? 0 : this.offAmps < 45 || this.taper > 0.8 ? 1 : cl(this.taper / 0.8) * 0.6;
      r.sTung = cl(1 - this.dips * 0.6 - this.sticks * 0.2);
      let s = 22 * r.sWidth + 26 * r.sDimes + 14 * r.sFill + 18 * r.sColor + 14 * r.crater + 6 * r.sTung - 12 * this.dips;
      s *= 0.65 + 0.35 * Math.min(r.sWidth, r.sDimes, r.sFill, r.sColor, 0.4 + 0.6 * r.crater);
      s *= part > 0.94 ? 1 : part; if (this.hole) s = Math.min(s * 0.5, 35); else if (r.crater < 0.5) s = Math.min(s, 60); r.total = Math.max(0, Math.round(s)); return r;
    }
    rootFused() {                                                 // share of the weld where the very bottom of the joint got hot enough to fuse
      const { NX, NY, DC, pk } = this, j = NY >> 1; let ok = 0, all = 0; const a = (X0 + .12) / DC | 0, b = Math.min(NX - 1, (Math.min(this.x, X1) - .12) / DC | 0);
      for (let i = a; i <= b; i++) { all++; if (Math.max(pk[j * NX + i], pk[(j - 1) * NX + i]) > TL + (this.J.hotRoot || 90)) ok++; } return all ? ok / all : 0;
    }
    scoreJoint() {
      const { DF, FX, FY, DC, NX, NY, H, F, zr, J } = this, wv = this.kind === 'weave', mid = FY >> 1, w = [], l1 = [], l2 = [], prof = [], cut = [], hue = []; let first = -1, last = -1;
      const cos = J.kind === 'fillet' ? S2 : 1, cl = q => Math.max(0, Math.min(1, q)), mean = r => r.length ? r.reduce((p, c) => p + c, 0) / r.length : 0, sd = r => { const m = mean(r); return Math.sqrt(mean(r.map(q => (q - m) ** 2))); }, off = (v, lo, hi, s) => v < lo ? (lo - v) / s : v > hi ? (v - hi) / s : 0;
      for (let i = 0; i < FX; i++) {
        let a = -1, b = -1; for (let j = 24; j < FY - 24; j++) if (F[j * FX + i] > .5) { if (a < 0) a = j; b = j; } if (a < 0) { w.push(0); l1.push(0); l2.push(0); prof.push(0); cut.push(0); continue; }
        if (first < 0) first = i; last = i; const u0 = (mid - a) * DF, u1 = (b + 1 - mid) * DF, Z = j => zr[j] + H[j * FX + i], mz = (Z(mid) + Z(mid - 1)) / 2; w.push(u0 + u1); l1.push(u1 / cos); l2.push(Math.min(u0 / cos, this.joint === 'lap' ? T11 * 1.15 : 9));
        let lo = 0; for (const e of [a, b]) for (let q = -7; q <= 7; q++) { const h = H[(e + q) * FX + i]; if (h < lo && h > -.06) lo = h; } cut.push(-lo);
        prof.push(J.kind === 'fillet' ? mz - Math.min(Z(a), Z(b)) * .5 - Math.max(Z(a), Z(b)) * .5 : J.kind === 'corner' || J.kind === 'vee' ? mz : H[mid * FX + i]);
      }
      const len = first < 0 ? 0 : (last - first) * DF, a = first + 20, b = last - 28, cutT = r => r.slice(a, b); for (let i = a; i < b; i += 3) hue.push(this.ox[(NY >> 1) * NX + Math.min(NX - 1, (i + .5) * DF / DC | 0)]);
      const size = J.kind === 'fillet' ? (mean(cutT(l1)) + mean(cutT(l2))) / 2 : mean(cutT(w)), W1 = J.kind === 'fillet' ? cutT(l1) : cutT(w), sw = sd(W1), m1 = mean(cutT(l1)), m2 = mean(cutT(l2)), pr = mean(cutT(prof)), uc = mean(cutT(cut));
      const D = wv ? this.revs.map(q => q.x) : this.dabs, gaps = []; for (let i = 1; i < D.length; i++) gaps.push(D[i] - D[i - 1]); const G = gaps.slice(1, -1), mg = mean(G), cv = G.length > 3 && mg > .004 ? sd(G) / mg : 1;
      const so = hue.slice().sort((p, q) => p - q), hot = so.length ? so[so.length >> 1] : 0, gray = hue.filter(q => q > 740).length / Math.max(1, hue.length), part = cl(len / (X1 - X0)), root = this.pass > 1 ? this.root : this.rootFused(), [s0, s1] = J.spec.size, [p0, p1] = J.spec.prof;
      const r = { joint: this.joint, kind: J.kind, len, part, size, sw, l1: m1, l2: m2, prof: pr, cut: uc, n: D.length, mg, cv, hot, gray, root, pass: this.pass, dips: this.dips, sticks: this.sticks, taper: this.taper, offAmps: this.offAmps, hole: !!this.hole };
      r.even = J.kind === 'fillet' && this.joint === 'tee' ? Math.abs(m1 - m2) / Math.max(.02, (m1 + m2) / 2) : 0; r.more = this.joint === 'vee' && !r.hole && part > .5 && (pr < p0 - .004 || r.size < J.spec.size[0] - .012);
      r.sSize = cl(1 - off(size, s0, s1, .06) - Math.max(0, sw / Math.max(size, .01) - .09) * 4 - Math.max(0, r.even - .18) * 1.6);
      r.sDimes = wv ? (D.length < 8 ? 0 : cl(1 - Math.max(0, cv - .16) * 1.7 - off(mg, .010, .09, .06))) : D.length < 6 ? 0 : cl(1 - Math.max(0, cv - .09) * 2.1 - off(mg, .05, .13, .07));
      r.sProf = cl(1 - off(pr, p0, p1, .035) - Math.max(0, uc - .010) * 45); r.sRoot = cl((root - .45) / .45); r.sColor = cl(1 - off(hot, 0, J.tint || (wv ? 660 : 620), 220) - gray * .4);
      r.crater = r.hole ? 0 : this.offAmps < 45 || this.taper > .8 ? 1 : cl(this.taper / .8) * .6; r.sTung = cl(1 - this.dips * .6 - this.sticks * .2);
      let s = 20 * r.sSize + 22 * r.sDimes + 16 * r.sProf + 12 * r.sRoot + 14 * r.sColor + 11 * r.crater + 5 * r.sTung - 12 * this.dips;
      s *= .62 + .38 * Math.min(r.sSize, r.sDimes, r.sProf, r.sRoot, r.sColor, .4 + .6 * r.crater); s *= part > .94 ? 1 : part; if (r.hole) s = Math.min(s * .5, 35); else if (r.crater < .5 || r.sRoot < .5) s = Math.min(s, 60); r.total = Math.max(0, Math.round(s)); return r;
    }
    section(x) {                                                  // slice through the weld for the etched cross section: [u, top, bottom of fusion]
      const { DF, FX, FY, DC, NX, H, F, zr, pk } = this, i = Math.min(FX - 1, x / DF | 0), ci = Math.min(NX - 1, x / DC | 0), out = [];
      for (let j = 20; j < FY - 20; j += 2) { const k = j * FX + i; if (F[k] > .5) { const y = (j + .5) * DF, p = pk[Math.min(this.NY - 1, y / DC | 0) * NX + ci], d = Math.max(.008, Math.min(.095, (p - TL) / 420 * .10)); out.push([y - this.YC, zr[j] + H[k], zr[j] - d]); } } return out;
    }
    // Free plate: how much of the chalk line got welded, and how much metal landed off it
    trace(lines) {
      const { DF, FX, FY, F, DC, NX } = this; let hit = 0, all = 0, fused = 0, stray = 0; const near = new Uint8Array(FX * FY), R = 0.17 / DF | 0, hue = [];
      for (const l of lines) for (let i = 1; i < l.length; i++) {
        const [x0, y0] = l[i - 1], [x1, y1] = l[i], n = Math.max(1, Math.hypot(x1 - x0, y1 - y0) / 0.02 | 0);
        for (let s = 0; s < n; s++) {
          const u = (x0 + (x1 - x0) * s / n) / DF | 0, v = (y0 + (y1 - y0) * s / n) / DF | 0; all++; if (F[v * FX + u] > 0.5) hit++;
          if (s % 3 === 0) for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (a * a + b * b <= R * R) { const q = (v + b) * FX + u + a; if (q >= 0 && q < near.length) near[q] = 1; }
        }
      }
      for (let k = 0; k < FX * FY; k++) if (F[k] > 0.5) { fused++; if (!near[k]) stray++; if (k % 37 === 0) hue.push(this.ox[(((k / FX | 0) + .5) * DF / DC | 0) * NX + ((k % FX + .5) * DF / DC | 0)]); }
      hue.sort((p, q) => p - q); const cov = all ? hit / all : 0, off = fused ? stray / fused : 0, hot = hue.length ? hue[hue.length >> 1] : 0;
      const sColor = Math.max(0, Math.min(1, 1 - Math.max(0, hot - 680) / 200));
      const total = Math.max(0, Math.round((100 * cov * (0.86 + 0.14 * sColor) - off * 60) - this.holes * 10 - this.dips * 3));
      return { cov, off, hot, sColor, inches: this.path, dabs: this.dabs.length, holes: this.holes, dips: this.dips, sticks: this.sticks, cracks: this.cracks, total };
    }
  }

  // A steady hand. Runs the weld behind the title screen and checks the model in tests.
  class Bot {
    constructor(o) { this.J = o && o.joint ? JOINTS[o.joint] : null; this.o = Object.assign({ ipm: 4.2, width: 0.215, pitch: 0.085, amps: 0, z: 0.115, taper: 1.6, dab: 0.10, jitter: 0, hz: 1.1, swing: 0.13, lines: null }, o); this.next = 0; this.t = 0; this.up = 0; this.a = 0; this.end = 0; this.s = 7; this.li = 0; this.d = 0; this.wait = 0; }
    r() { this.s = (this.s * 16807) % 2147483647; return this.s / 2147483647; }
    drive(w, dt) { this.t += dt; return w.kind === 'free' ? this.trace(w, dt) : this.bead(w, dt); }
    bead(w, dt) {
      const pu = w.pulse, up = pu && w.peak && !this.pk; this.pk = w.peak;
      const o = pu ? { ...this.o, amps: pu.peak } : this.o, wv = w.kind === 'weave'; w.zt = o.z;
      if (this.t < 0.6) return;
      if (w.x >= X1 - 0.02 || this.end) {
        this.end += dt; w.vt = 0; w.yt *= 0.95; w.at = o.taper ? Math.max(0, this.a * (1 - this.end / o.taper)) : 0; w.dab = this.end > 0.12 && this.end < 0.22 && o.pitch > 0 && !!o.taper; return;
      }
      if (o.amps) this.a = o.amps; else { const e = o.width - w.pw; const A = w.J ? w.J.amps : 105; this.a = this.t < 1 ? A : Math.max(45, Math.min(w.J ? 190 : 140, this.a + e * 420 * dt)); if (!w.J && w.pw < 0.12 && w.x < X0 + .05) this.a = 115; }
      w.at = this.a;
      if (w.pw > (w.J ? o.width * .8 : 0.16) || (o.amps && this.t > (w.J ? 6 : 3))) this.go = true;
      w.vt = this.go ? o.ipm / 60 : 0;
      if (wv) { if (this.go) { this.ph = (this.ph || 0) + dt * o.hz * 6.283 * (1 + o.jitter * (this.r() - .5)); w.yt = (w.J ? w.J.swing : o.swing) * Math.max(-1, Math.min(1, 1.25 * Math.sin(this.ph))); w.dab = o.pitch > 0; } return; }
      if (this.up > 0) { this.up -= dt; w.dab = this.up > 0; }
      else if (this.go && o.pitch > 0 && (pu && pu.pps <= 6 ? up && w.x >= this.next - o.pitch * .45 : w.x >= this.next)) { w.dab = true; this.up = o.dab; this.next = w.x + o.pitch * (1 + o.jitter * (this.r() - 0.5) * 2); }
    }
    trace(w, dt) {                                              // follow the chalk line, stroke by stroke
      const pu = w.pulse, o = pu ? { ...this.o, amps: pu.peak, ipm: Math.min(this.o.ipm, 5) } : this.o, l = o.lines && o.lines[this.li]; w.dab = false; w.zt = 0.1;
      if (!l) { w.vt = w.vyt = 0; w.at = 0; this.over = true; return; }
      if (!this.len) { this.len = 0; this.seg = []; for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); this.seg.push([this.len, d]); this.len += d; } this.d = 0; this.go = false; this.wait = 0; this.end = 0; this.next = 0; }
      const at = s => { s = Math.max(0, Math.min(this.len, s)); let i = this.seg.findIndex(q => s <= q[0] + q[1] + 1e-9); if (i < 0) i = this.seg.length - 1; const f = (s - this.seg[i][0]) / Math.max(1e-6, this.seg[i][1]); return [l[i][0] + (l[i + 1][0] - l[i][0]) * f, l[i][1] + (l[i + 1][1] - l[i][1]) * f]; };
      const p = at(this.d), ex = p[0] - w.x, ey = p[1] - w.y, e = Math.hypot(ex, ey);
      if (!this.go && !w.on) { const v = Math.min(0.8, e * 5); w.at = 0; w.vt = e > .004 ? ex / e * v : 0; w.vyt = e > .004 ? ey / e * v : 0; if (e < 0.02) { this.wait += dt; if (this.wait > 0.25 && w.nl < 5) { w.at = this.a = o.amps || 150; } } return; }
      if (this.d >= this.len) { this.end += dt; w.vt = w.vyt = 0; w.at = Math.max(0, this.a * (1 - this.end / 0.9)); if (!w.on && this.end > 1.2) { this.li++; this.len = 0; } return; }
      this.sit = this.go ? 0 : (this.sit || 0) + dt; if (w.pw > 0.13 || this.sit > 5) this.go = true;
      const tw = o.width - w.pw; if (!o.amps) this.a = Math.max(60, Math.min(200, this.a + tw * 620 * dt)); w.at = this.a;
      if (this.go) { const v = o.ipm / 60; this.d += v * dt; const q = at(this.d + 0.012); w.vt = (q[0] - w.x) * 9; w.vyt = (q[1] - w.y) * 9; if (this.up > 0) { this.up -= dt; w.dab = this.up > 0; } else if (this.d > this.next) { w.dab = true; this.up = 0.09; this.next = this.d + o.pitch; } } else w.vt = w.vyt = 0;
    }
  }

  // Chalk layouts. Letters are single strokes on a 4 x 6 grid: "~" rounds a stroke off, "o" closes it into a loop.
  const FONT = { A: '06 20 46|14 34', B: '00 06|~00 20 40 43 23 03|~03 23 43 46 26 06', C: '~41 30 10 01 05 16 36 45', D: '00 06|~00 20 40 46 26 06', E: '40 00 06 46|03 33', F: '40 00 06|03 33', G: '~41 30 10 01 05 16 36 45 43|43 23', H: '00 06|40 46|03 43', I: '20 26', J: '~40 44 45 36 16 05', K: '00 06|40 03 46', L: '00 06 46', M: '06 00 23 40 46', N: '06 00 46 40', O: 'o10 30 41 45 36 16 05 01', P: '00 06|~00 20 40 43 23 03', Q: 'o10 30 41 45 36 16 05 01|24 46', R: '00 06|~00 20 40 43 23 03|23 46', S: '~41 30 10 01 02 13 33 44 45 36 16 05', T: '00 40|20 26', U: '~00 04 05 16 36 45 44 40', V: '00 26 40', W: '00 16 22 36 40', X: '00 46|40 06', Y: '00 23 40|23 26', Z: '00 40 06 46', 0: 'o10 30 41 45 36 16 05 01', 1: '11 20 26', 2: '~01 10 30 41 42 24 06|06 46', 3: '~01 10 30 41 42 33 13|~13 33 44 45 36 16 05', 4: '36 30 04 44', 5: '40 00 02|~02 22 43 45 36 16 05', 6: '~40 20 02 05 16 36 45 44 33 13 04', 7: '00 40 16', 8: 'o10 30 41 42 33 13 02 01|o13 33 44 45 36 16 05 04', 9: '~42 33 13 02 01 10 30 41 44 36', '-': '03 43', '&': '~46 12 11 20 31 22 04 05 16 26 44' };
  const round = (p, loop) => { for (let n = 0; n < 3; n++) { const o = []; if (!loop) o.push(p[0]); for (let i = 0; i < p.length - (loop ? 0 : 1); i++) { const a = p[i], b = p[(i + 1) % p.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } if (!loop) o.push(p[p.length - 1]); p = o; } if (loop) p.push(p[0]); return p; };
  function layout(kind, word) {                                 // polylines in plate inches, x to the right as you read it
    const { L, W } = PLATES.free, cx = L / 2, cy = W / 2, loop = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i % n, i % n / n * 6.28318));
    if (kind === 'circle') return [loop(64, (i, a) => [cx + Math.sin(a), cy - Math.cos(a)])];
    if (kind === 'star') return [loop(10, (i, a) => { const r = i % 2 ? 0.50 : 1.22; return [cx + r * Math.sin(a), cy + .08 - r * Math.cos(a)]; })];
    if (kind === 'heart') return [loop(72, (i, a) => [cx + 1.18 * Math.sin(a) ** 3, cy - .06 - 0.074 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))])];
    if (kind !== 'word') return [];
    const t = String(word || '').toUpperCase().replace(/[^A-Z0-9&\- ]/g, '').trim().slice(0, 6), wide = [...t].map(c => c === 'I' ? 0.01 : c === '1' ? 2 : c === ' ' ? 1.6 : 4), tot = wide.reduce((a, b) => a + b, 0) + 1.9 * Math.max(0, t.length - 1);
    const s = Math.min(4.3 / Math.max(1, tot), 2.1 / 6), out = []; let x = cx - tot * s / 2;
    [...t].forEach((c, i) => { const ox = c === 'I' ? 2 : c === '1' ? 1 : 0; for (const st of (FONT[c] || '').split('|')) if (st) { const m = st[0] === '~' ? 1 : st[0] === 'o' ? 2 : 0; let p = (m ? st.slice(1) : st).split(' ').map(q => [+q[0], +q[1]]); if (m) p = round(p, m === 2); out.push(p.map(q => [x + (q[0] - ox) * s, cy + (q[1] - 3) * s])); } x += (wide[i] + 1.9) * s; });
    return out;
  }
  root.TIG = { Weld, Bot, K, PLATES, JOINTS, DT, X0, X1, TS, TL, layout };
})(typeof window !== 'undefined' ? window : globalThis);
