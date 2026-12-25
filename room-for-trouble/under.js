// What the stops sound like when nobody is talking: air moving through the tunnels, water that never stops dripping, trains behind the wall
// that never stop here either, pipes, lamps, and rats who don't get along. The music is for outside.
//
// All of it is made up as it goes, a couple of seconds ahead, so it never repeats. No page in here: give it somewhere to play (out) and a
// big empty room to echo in (hall). plan(t) puts everything in place up to t.
// every line of five stops has its own mix. drip: how many places it drips, and what onto. The rest: seconds between two of them, from and to
export const LINES = [
  { drip: ['pool', 'tile', 'pool'], train: [26, 46], rats: [17, 34], pipe: [30, 60], lamp: [12, 30], air: .8 }, // the first stops: a bit of everything
  { drip: ['pool', 'pool', 'tile', 'tile'], train: [30, 52], rats: [13, 26], pipe: [34, 70], lamp: [18, 40], air: .7 }, // wet, and full of rats
  { drip: ['tile', 'pipe'], train: [18, 32], rats: [26, 50], pipe: [24, 50], lamp: [5, 14], air: 1.25 }, // live rails and long tunnels
  { drip: ['pipe', 'pipe', 'pool'], train: [28, 50], rats: [20, 40], pipe: [12, 26], lamp: [14, 34], air: .8 }, // pipes everywhere
  { drip: ['pool', 'tile'], train: [24, 44], rats: [18, 32], pipe: [16, 36], lamp: [16, 40], air: 1.1, deep: true } // as far down as it goes
];

const HUM = .1; // how loud the tunnels are when nothing happens

// tell: hears about everything that gets put in place, and when
export function makeUnder(ac, out, hall, { dice = Math.random, tell = null } = {}) {
  const rnd = (a, b) => a + dice() * (b - a), pick = a => a[Math.floor(dice() * a.length)], sr = ac.sampleRate;
  const hiss = ac.createBuffer(1, sr * 3, sr); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = dice() * 2 - 1; }
  const G = v => { const g = ac.createGain(); g.gain.value = v; return g; }, F = (type, f, q = .7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const bed = G(0), far = G(0); bed.connect(out); far.connect(hall); const fade = (v, t, k) => { for (const [g, a] of [[bed, v], [far, v * .9]]) g.gain.setTargetAtTime(a, t, k); }; // (far: what goes into the big empty room)
  // a tunnel throws a sound back a few times, duller every time
  const slap = ac.createDelay(1), dull = F('lowpass', 1500), again = G(.4), back = G(.5); slap.delayTime.value = .27; slap.connect(dull); dull.connect(again); again.connect(slap); dull.connect(back); back.connect(bed); back.connect(far);

  let mix = null, on = false, tones = null, slow = 1, trains = [], sites = [], air = 0; const next = {};

  // a place for a sound: how far left or right, how far away (0 to 1)
  const spot = (pan, away, to = bed) => { const p = ac.createStereoPanner(), g = G(1 - away * .55), w = G(.35 + away * .75); p.pan.value = pan; p.connect(g); g.connect(to); p.connect(w); w.connect(far); return p; };
  // one short thing: a tone or a burst of noise, up and down again
  const env = (t, atk, dur, v, to) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.setTargetAtTime(0, t + atk, Math.max(.004, (dur - atk) / 4)); g.connect(to); return g; };
  const tone = (t, f0, f1, dur, v, to, { type = 'sine', atk = .002, bend = dur } = {}) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0 * slow, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1 * slow, t + bend); o.connect(env(t, atk, dur, v, to)); o.start(t); o.stop(t + dur * 1.7 + .03); };
  const puff = (t, f0, f1, dur, v, to, { type = 'bandpass', q = .8, atk = .002 } = {}) => { const b = ac.createBufferSource(), f = F(type, f0 * slow, q); b.buffer = hiss; b.loop = true; f.frequency.setValueAtTime(f0 * slow, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1 * slow, t + dur); b.connect(f); f.connect(env(t, atk, dur, v, to)); b.start(t, dice() * 2.6); b.stop(t + dur * 1.7 + .03); };

  // ---------- water ----------
  // a drop into water is a bubble: a note that jumps up as it closes. On tile it's more of a tick, on a pipe it rings
  function drop(t, s) {
    const k = rnd(.94, 1.07), v = s.v * rnd(.65, 1.1), p = s.at;
    if (s.on === 'pool') { tone(t, s.f * k, s.f * k * 1.75, .085, .3 * v, p, { bend: .045 }); tone(t + .012, s.f * k * 1.9, s.f * k * 2.7, .04, .11 * v, p, { bend: .03 }); puff(t, 2400, 1500, .012, .16 * v, p); if (dice() < .3) tone(t + rnd(.09, .16), s.f * k * 1.5, s.f * k * 2.3, .05, .12 * v, p, { bend: .03 }); }
    else if (s.on === 'tile') { puff(t, 2100 * k, 1300, .02, .5 * v, p, { q: 1.4 }); tone(t, s.f * 1.5 * k, s.f * 1.1 * k, .045, .2 * v, p); for (let i = 0; i < 2; i++) if (dice() < .5) puff(t + rnd(.03, .1), 2600, 1800, .01, .13 * v, p, { q: 1.6 }); }
    else { for (const [m, a, d] of [[1, .2, .34], [2.76, .1, .2], [5.4, .035, .1]]) tone(t, s.f * 1.2 * m * k, s.f * 1.196 * m * k, d, a * v, p, { type: 'triangle', atk: .001 }); puff(t, 3000, 2000, .008, .14 * v, p); }
  }

  // ---------- trains ----------
  // one goes by behind the wall. You hear it from far off, it never gets here, and then it's gone
  function train(t) {
    const L = rnd(11, 15.5), top = L * rnd(.42, .54), v = rnd(.75, 1), way = dice() < .5 ? -1 : 1, pan = ac.createStereoPanner(), wall = F('lowpass', 420, .5), g = G(.5), w = G(.42);
    pan.pan.setValueAtTime(-.75 * way, t); pan.pan.linearRampToValueAtTime(.75 * way, t + L); wall.frequency.setValueAtTime(260 * slow, t); wall.frequency.exponentialRampToValueAtTime(900 * slow, t + top); wall.frequency.exponentialRampToValueAtTime(240 * slow, t + L); wall.connect(pan); pan.connect(g); g.connect(bed); pan.connect(w); w.connect(far);
    const loud = x => { const q = x < top ? x / top : (L - x) / (L - top); return q <= 0 ? 0 : q * q * (3 - 2 * q); }, swell = (to, k) => { const e = ac.createGain(); e.gain.setValueAtTime(0, t); for (let i = 1; i <= 12; i++) e.gain.linearRampToValueAtTime(k * v * loud(L * i / 12), t + L * i / 12); e.connect(to); return e; };
    { const b = ac.createBufferSource(), f = F('lowpass', 600, .4); b.buffer = hiss; b.loop = true; b.playbackRate.value = .5 * slow; b.connect(f); f.connect(swell(wall, .34)); b.start(t, dice() * 2); b.stop(t + L + .1); } // the roar
    for (const [f, a] of [[49, .5], [98, .22], [147.5, .12]]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * .9 * slow, t); o.frequency.linearRampToValueAtTime(f * 1.1 * slow, t + top); o.frequency.linearRampToValueAtTime(f * .88 * slow, t + L); o.connect(swell(wall, a)); o.start(t); o.stop(t + L + .1); } // the motors
    if (dice() < .5) { const a = t + top + rnd(-1.4, .8), o = ac.createOscillator(), wob = ac.createOscillator(), wg = G(24); o.frequency.setValueAtTime(rnd(1250, 1500) * slow, a); o.frequency.linearRampToValueAtTime(rnd(1150, 1400) * slow, a + 1.6); wob.frequency.value = rnd(5, 8); wob.connect(wg); wg.connect(o.frequency); o.connect(env(a, .5, 1.7, .035 * v, pan)); for (const n of [o, wob]) { n.start(a); n.stop(a + 2.6); } } // brakes, a long way off
    if (dice() < .4) { const a = t + rnd(.6, 1.8); for (const f of pick([[220, 277], [196, 262], [233, 294, 349]])) tone(a, f, f * .985, rnd(.8, 1.2), .075 * v, wall, { type: 'triangle', atk: .07 }); }
    trains.push({ t, L, loud, v, wall, x: .8, beat: rnd(1.15, 1.4) });
  }
  // the wheels, over every joint in the rails: two and two, then a gap. (Not all at once: that would be a hundred sounds in one go)
  function wheels(q, until) {
    for (; q.x < q.L - .6 && q.t + q.x < until; q.x += q.beat) for (const [d, a] of [[0, 1], [.11, .75], [.27, .9], [.38, .65]]) { const x = q.x + d * q.beat, k = q.v * q.loud(x) * a; if (k > .04 && q.t + x > ac.currentTime) { puff(q.t + x, 980, 420, .055, 1.9 * k, q.wall, { q: .7 }); tone(q.t + x, 230, 130, .1, .75 * k, q.wall, { type: 'triangle' }); } }
  }

  // ---------- rats ----------
  const squeak = (t, f, d, v, to) => { const o = ac.createOscillator(), o2 = ac.createOscillator(), g = env(t, .008, d * 1.3, v, to), g2 = G(.35); o.type = 'triangle'; o2.type = 'sine'; for (const [x, m] of [[o, 1], [o2, 2.02]]) { x.frequency.setValueAtTime(f * m * slow, t); x.frequency.linearRampToValueAtTime(f * m * 1.36 * slow, t + d * .4); x.frequency.linearRampToValueAtTime(f * m * .92 * slow, t + d); } o.connect(g); o2.connect(g2); g2.connect(g); for (const x of [o, o2]) { x.start(t); x.stop(t + d * 2.4); } };
  // little claws: off they go, from one side to the other
  const scurry = (t, from, to, away, v) => { const p = spot(from, away), n = Math.floor(rnd(12, 26)), gap = rnd(.036, .05); p.pan.setValueAtTime(from, t); p.pan.linearRampToValueAtTime(to, t + n * gap * 1.1); for (let i = 0, x = 0; i < n; i++, x += gap * rnd(.75, 1.3)) puff(t + x, rnd(1700, 2600), 1500, .009, v * (1 - i / n * .7) * (i & 1 ? .7 : 1), p, { q: 1.1, atk: .001 }); return n * gap; };
  function rats(t) {
    const pan = rnd(-.85, .85), away = rnd(.2, .75), v = .25 * rnd(.8, 1.2), p = spot(pan, away), f = rnd(1500, 1900); let x = 0;
    if (dice() < .4) { // two of them don't agree about something
      const q = spot(Math.max(-1, Math.min(1, pan + pick([-.35, .35]))), away), n = Math.floor(rnd(3, 6)); for (let i = 0; i < n; i++) { const one = i & 1; for (let k = 0, m = 1 + Math.floor(dice() * 3); k < m; k++) { squeak(t + x, f * (one ? .74 : 1.08) * rnd(.95, 1.08) * (1 + i * .02), rnd(.05, .09), v * (one ? 1.1 : .9), one ? q : p); x += rnd(.09, .15); } x += rnd(.1, .28); } if (dice() < .7) scurry(t + x + .1, pan, pan > 0 ? -.7 : .7, away, .8);
    } else { for (let i = 0, n = 1 + Math.floor(dice() * 3); i < n; i++) { squeak(t + x, f * rnd(.96, 1.08), rnd(.05, .1), v, p); x += rnd(.11, .24); } if (dice() < .65) scurry(t + x + rnd(.05, .5), pan, Math.max(-1, Math.min(1, pan + rnd(-1.2, 1.2))), away, .75); }
  }

  // ---------- everything else that's old ----------
  const ring = (t, f, v, d, to) => { for (const [m, a] of [[1, 1], [1.47, .6], [2.09, .5], [2.9, .3]]) tone(t, f * m, f * m * .996, d * (1.15 - m * .2), v * a, to, { type: 'triangle', atk: .001 }); puff(t, 1500, 700, .03, v * .8, to); };
  function pipe(t) {
    const p = spot(rnd(-.9, .9), rnd(.35, .9)), what = dice(), z = G(1.6); z.connect(p); // (z: a bit louder)
   
    if (what < .5) { const f = rnd(120, 230); for (let i = 0, x = 0, n = 2 + Math.floor(dice() * 3); i < n; i++, x += rnd(.16, .5)) ring(t + x, f * rnd(.99, 1.01), .11 * rnd(.6, 1) * (1 - i * .15), .5, z); } // somebody is hitting it, or it's just the heating
    else if (what < .78) { const d = rnd(.7, 1.9); puff(t, 2300, 1500, d, .05, z, { type: 'highpass', q: .5, atk: .09 }); puff(t, 900, 600, d, .07, z, { q: .6, atk: .05 }); } // steam
    else { const d = rnd(1.4, 2.6), o = ac.createOscillator(), f = F('bandpass', 330, 3), w = ac.createOscillator(), wg = G(5); o.type = 'sawtooth'; o.frequency.setValueAtTime(78 * slow, t); o.frequency.linearRampToValueAtTime(rnd(58, 70) * slow, t + d); w.frequency.value = rnd(2, 3.4); w.connect(wg); wg.connect(o.frequency); f.frequency.linearRampToValueAtTime(rnd(420, 620), t + d); o.connect(f); f.connect(env(t, d * .5, d, .1, z)); for (const n of [o, w]) { n.start(t); n.stop(t + d * 1.8); } } // metal, giving a little
  }
  function lamp(t) { const p = spot(rnd(-.7, .7), .25), o = ac.createOscillator(), f = F('bandpass', 1250, .8), g = ac.createGain(); let x = t; o.type = 'sawtooth'; o.frequency.value = 100 * slow; g.gain.setValueAtTime(0, t); for (let i = 0, n = 2 + Math.floor(dice() * 4); i < n; i++) { g.gain.setValueAtTime(rnd(.04, .085), x); x += rnd(.03, .3); g.gain.setValueAtTime(0, x); puff(x, 2600, 1800, .006, .2, p, { atk: .001 }); x += rnd(.04, .22); } o.connect(f); f.connect(g); g.connect(p); o.start(t); o.stop(x + .05); }
  const KINDS = { train, rats, pipe, lamp };

  // ---------- what never stops ----------
  function hum() {
    const g = G(0), low = F('lowpass', 105, .5), mid = F('bandpass', 270, .5), mg = G(.3), wind = F('bandpass', 430, 1.7), wg = G(0), src = []; // (mid: the part a phone's speaker can play)
    for (const [rate, ...to] of [[.23, low, mid], [.71, wind]]) { const b = ac.createBufferSource(); b.buffer = hiss; b.loop = true; b.playbackRate.value = rate; for (const n of to) b.connect(n); b.start(ac.currentTime, dice() * 2); src.push([b, rate]); }
    low.connect(g); mid.connect(mg); mg.connect(g); wind.connect(wg); wg.connect(g); g.connect(bed); return { src, wind, wg, g };
  }

  const start = t => { for (const [k, first] of [['train', [7, 15]], ['rats', [4, 10]], ['pipe', [9, 25]], ['lamp', [2, 9]]]) if (!(next[k] > t)) next[k] = t + rnd(...first); air = t; };
  return {
    // you're at a stop on this line. The places it drips are different every time, the rest just goes on
    place(line) {
      const t = ac.currentTime, m = LINES[line] || LINES[0]; for (const s of sites) s.at.disconnect(); mix = m;
      sites = m.drip.map((w, i) => { const near = i === 0; return { on: w, f: w === 'pool' ? rnd(330, 560) : rnd(560, 820), v: near ? rnd(.85, 1.05) : rnd(.4, .7), gap: near ? rnd(1.5, 2.6) : rnd(3.2, 7.5), t: t + (near ? .5 : rnd(1, 5)), at: spot(near ? rnd(-.5, .5) : rnd(-.95, .95), near ? .3 : rnd(.55, .95)) }; }); if (sites[0]) { const e = G(.45); sites[0].at.connect(e); e.connect(slap); } // (the closest one comes back from down the tunnel)
      slap.delayTime.setTargetAtTime(m.deep ? .39 : .27, t, .1); again.gain.setTargetAtTime(m.deep ? .52 : .4, t, .1);
      if (!on) { on = true; tones = hum(); fade(1, t, .5); start(t); } tones.g.gain.setTargetAtTime(HUM * m.air, t, .8);
    },
    plan(until) {
      if (!on) return; const now = ac.currentTime + .03; if (air < now) air = now; trains = trains.filter(q => q.t + q.L > now);
      for (const s of sites) { if (s.t < now) s.t = now + dice() * .4; while (s.t < until) { drop(s.t, s); tell?.('drip', s.t); if (dice() < .1) drop(s.t + rnd(.13, .24), s); s.t += s.gap * rnd(.72, 1.35) / slow; } }
      for (const k in KINDS) { if (!mix[k]) continue; if (next[k] < now) next[k] = now + dice(); while (next[k] < until) { KINDS[k](next[k]); tell?.(k, next[k]); next[k] += rnd(...mix[k]); } }
      for (const q of trains) wheels(q, until);
      while (air < until) { const d = rnd(3, 8); tones.wg.gain.setTargetAtTime(rnd(0, 1) ** 1.7 * 3, air, d / 3); tones.wind.frequency.setTargetAtTime(rnd(300, 620) * slow, air, d / 2); air += d; } // the wind comes and goes
    },
    // slow motion drags all of it down
    time(k) { slow = .45 + .55 * k; if (tones) for (const [b, r] of tones.src) b.playbackRate.setTargetAtTime(r * slow, ac.currentTime, .08); },
    stop(over = 1) { if (!on) return; on = false; fade(0, ac.currentTime, over / 4); trains = []; for (const [b] of tones.src) b.stop(ac.currentTime + over * 1.5); tones = null; },
    // is one going by? 0 to 1. The room can shake a little
    passing(t = ac.currentTime) { let m = 0; for (const q of trains) if (t > q.t && t < q.t + q.L) m = Math.max(m, q.v * q.loud(t - q.t)); return m; },
    get on() { return on; }
  };
}
