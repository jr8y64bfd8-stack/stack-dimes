// Room for Trouble: every sound is made on the spot, nothing to download. Big, low and heavy.
import { makeMusic } from './music.js'; import { makeUnder } from './under.js';
const rnd = (a = .97, b = 1.03) => a + Math.random() * (b - a);
const LOW = .84; // everything sits this much lower than the first Deep set

// given: somewhere else to play, with nothing going on by itself (the tests). pads: the music's tones, if you have them already. tell: see under.js
export function makeSound(given, { pads = null, tell = null } = {}) {
  let ac = given || null, dry, wet, main, noise, air = null, hum = null, vol = .6, band = null, stage = null, tones = pads, loud = 0, bend = 1, open = 0, under = null, line = null, moved = false, echo = [], tail = null, big = false; // line: which five stops you're in. null: outside, and that's the only place with music

  function build() {
    const squash = tail = ac.createDynamicsCompressor(); squash.threshold.value = -16; squash.ratio.value = 5; squash.attack.value = .004; squash.release.value = .18;
    main = ac.createGain(); main.gain.value = vol; squash.connect(main);
    // big hits round off here instead of crackling in the speaker
    const pre = ac.createGain(), soft = ac.createWaveShaper(), N = 2049, c = new Float32Array(N); pre.gain.value = 1 / 3; for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 3, m = Math.abs(x); c[i] = Math.sign(x) * (m < .6 ? m : .6 + .36 * Math.tanh((m - .6) / .36)); } soft.curve = c; soft.oversample = '2x'; main.connect(pre); pre.connect(soft); soft.connect(ac.destination); stage = ac.createGain(); stage.gain.value = loud / .6; stage.connect(pre); // the music skips the squash, so a shot doesn't make it pump
    dry = ac.createGain(); dry.gain.value = 1.5; dry.connect(squash);
    // a stone room, darker as it fades. The big halls ring for longer, and the first echo takes a moment to come back
    const stone = (sec, gap) => { const n = Math.floor(ac.sampleRate * sec), skip = Math.floor(ac.sampleRate * gap), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .42 - .36 * t; lp += (Math.random() * 2 - 1 - lp) * k; d[i] = i < skip ? 0 : lp * Math.pow(1 - t, 3); } } const rev = ac.createConvolver(); rev.buffer = ir; return rev; };
    echo = [stone(1.6, .006), stone(2.8, .032)]; wet = ac.createGain(); wet.gain.value = 1; ring();
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const ring = () => { if (!wet) return; for (const e of echo) e.disconnect(); wet.disconnect(); const e = echo[big ? 1 : 0]; wet.connect(e); e.connect(tail); }; // (one at a time: each of them is work for the phone)
  if (ac) build();

  const env = (t, atk, dur, v, room, to = dry) => {
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.setTargetAtTime(0, t + atk, Math.max(.01, (dur - atk) / 4.5));
    g.connect(to); if (room) { const s = ac.createGain(); s.gain.value = room; g.connect(s); s.connect(wet); } return g;
  };
  const osc = (f0, f1, dur, v, { type = 'sine', wait = 0, atk = .004, room = .3, bend = dur } = {}) => {
    const t = ac.currentTime + wait, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0 * LOW, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1 * LOW, t + bend);
    o.connect(env(t, atk, dur, v, room)); o.start(t); o.stop(t + dur * 1.6 + .05);
  };
  const wind = (f0, f1, dur, v, { type = 'lowpass', q = .9, wait = 0, atk = .02, room = .3 } = {}) => {
    const t = ac.currentTime + wait, b = ac.createBufferSource(), f = ac.createBiquadFilter(); b.buffer = noise; b.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0 * LOW, t); f.frequency.exponentialRampToValueAtTime(f1 * LOW, t + dur);
    b.connect(f); f.connect(env(t, atk, dur, v, room)); b.start(t, Math.random()); b.stop(t + dur * 1.6 + .05);
  };
  const knock = (f, v, o = {}) => { for (const [m, a, d] of [[1, 1, .11], [1.62, .55, .07], [2.71, .3, .045]]) osc(f * m, f * m * .94, d, v * a, { atk: .001, room: .25, ...o }); wind(f * 5, f * 3, .018, v * .7, { atk: .001, room: .15, type: 'bandpass', ...o }); };
  // phone speakers play little below 200 Hz, so low hits carry some body above it
  const thump = (f, v, dur = .28, o = {}) => { osc(f * 2.2, f, dur, v, { bend: .06, atk: .002, room: .35, ...o }); osc(f * 6.5, f * 4, dur * .6, v * .5, { type: 'triangle', bend: .07, atk: .002, room: .4, ...o }); wind(1100, 380, .07, v * .7, { atk: .001, ...o }); };
  const swell = (fs, dur, v, o = {}) => { for (const f of fs) for (const d of [.996, 1.004]) osc(f * d, f * d, dur, v / fs.length, { type: 'triangle', atk: dur * .35, room: .8, ...o }); };
  // sheet metal: a handful of notes that don't agree with each other
  const clank = (f, v, dur, o = {}) => { for (const [m, a] of [[1, 1], [1.47, .7], [2.09, .6], [2.56, .4], [3.9, .25]]) osc(f * m, f * m * .995, dur * (1.2 - m * .2), v * a * .6, { type: 'triangle', atk: .001, room: .5, ...o }); wind(2600, 900, .04, v * .5, { atk: .001, ...o }); };

  // a buzzy throat through two mouth shapes: goats, cats
  const mouth = (f, dur, v, wait, a, b) => { const t = ac.currentTime + wait, o = ac.createOscillator(), e = env(t, .012, dur * 1.5, v, .3); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * .94, t + dur); for (const [hz, q, g0] of [[a, 5, 1], [b, 7, .6]]) { const m = ac.createBiquadFilter(), g = ac.createGain(); m.type = 'bandpass'; m.frequency.value = hz; m.Q.value = q; g.gain.value = g0; o.connect(m); m.connect(g); g.connect(e); } o.start(t); o.stop(t + dur * 2.2); };
  const AFTER = {
    cans: k => { knock(900 * k, .13, { room: .1 }); knock(860 * k, .1, { wait: .045, room: .1 }); wind(3800, 3200, .34, .34, { type: 'bandpass', q: .55, wait: .02, atk: .02, room: .25 }); }, // the ball in the can, then paint
    twin: k => { for (const [t, f, v] of [[.15, 430, .3], [.21, 480, .26], [.275, 380, .34]]) knock(f * k, v, { wait: t }); }, // the crank ratchets round for the next one
    halo: k => { let t = .1, gap = .052; for (let i = 0; i < 8; i++) { wind(700 * k * (1 - i * .06), 300 * k, gap * 1.5, 1.5 * (1 - i / 9), { type: 'bandpass', q: 1.1, wait: t, atk: gap * .5, room: .3 }); t += gap; gap *= 1.17; } osc(236 * k, 128 * k, .62, .2, { type: 'triangle', wait: .08, atk: .05, room: .5 }); }, // the ring spins down
    torch: k => { for (let i = 0; i < 17; i++) wind(rnd(1300, 2500) * k, 700, .014, rnd(.8, 2.1) * (1 - i / 21), { type: 'bandpass', q: .8, wait: .05 + i * .0167 + rnd(0, .006), atk: .001, room: .12 }); osc(143 * k, 139 * k, .32, .24, { type: 'sawtooth', wait: .04, atk: .01, room: .1 }); }, // bacon frying
    zapper: k => { const t = ac.currentTime + .07, o = ac.createOscillator(), e = env(t, .008, .6, .5, .3); o.type = 'triangle'; for (let i = 0, f = 210 * k, d = .5; i < 9; i++, d *= .74) { o.frequency.setValueAtTime(f * (1 - d * .5), t + i * .062); o.frequency.exponentialRampToValueAtTime(f * (1 + d * .6), t + i * .062 + .04); } o.connect(e); o.start(t); o.stop(t + 1); }, // a spring settling down
    chicken: k => { const p = k * rnd(.94, 1.08); mouth(300 * p, .05, 1.5, .08, 620, 1300); mouth(560 * p, .085, 2.3, .165, 950, 2100); mouth(400 * p, .11, 1.5, .25, 760, 1700); } // it has opinions
  };
  const SET = {
    // A broken tuner scanning one empty band. The aerial bends in a door.
    static: warp=>{
      wind(warp?4000:1300,warp?200:1750,.32,.36,{type:'bandpass',q:4});
      osc(warp?1900:412,warp?80:390,.24,.06,{type:'sawtooth'});
    },
    alarm: ()=>{
      for(let i=0;i<6;i++) clank(950+(i%2)*140,.21,.14,{wait:i*.095});
    },
    // the shot: a fat cork pop, a slap of air, a kick in the chest. Then whatever that gun does afterwards
    launch: (w, gun = 'twin') => {
      const k = (w ? .8 : 1) * rnd(.98, 1.02);
      osc(980 * k, 190 * k, .13, 1.5, { type: 'triangle', bend: .05, atk: .001, room: .5 }); osc(520 * k, 120 * k, .2, 1.1, { bend: .08, atk: .001, room: .4 });
      wind(2300 * k, 620 * k, .17, 1.5, { type: 'bandpass', q: .7, atk: .001, room: .6 }); thump(84 * k, .8, .24);
      AFTER[gun]?.(k);
    },
    shoot: w => { const f = w ? 82 : 104; osc(f * 6, f, .42, .24, { bend: .15, room: .6, type: 'triangle' }); osc(f, f * .8, .45, .24, { atk: .02 }); wind(1800, 380, .26, .16, { atk: .01, room: .7 }); osc(f * 4, f * 4.04, .5, .07, { atk: .06, type: 'triangle', room: .8 }); },
    spray: w => { const k = w ? .88 : 1; for (const [t, d] of [[0, .11], [.12, .07], [.2, .13]]) wind(3600 * k, 2700 * k, d, .24, { type: 'bandpass', q: .6, wait: t, atk: .012, room: .35 }); }, // up one side, over the top, down the other
    slab: w => { const k = w ? .92 : 1; knock(210 * k, .18, { wait: .02 }); wind(900, 2600, .4, .16, { type: 'bandpass', q: .7, wait: .03, atk: .04, room: .6 }); for (let i = 0; i < 14; i++) { const t = .03 + i * .032 + Math.random() * .03, f = rnd(1300, 3100) * k; osc(f, f * .97, .11, .035, { type: 'triangle', wait: t, atk: .002, room: .6 }); knock(f * .5, .035, { wait: t }); } }, // the tiles come off, one after the other
    // the doors shut, and off it goes
    depart: () => { for (const [f, t] of [[620, 0], [494, .22]]) for (const [m, a, d] of [[1, .15, 1.1], [2.76, .04, .5]]) osc(f * m, f * m * .999, d, a, { atk: .002, wait: t, room: .9 }); wind(300, 520, .36, .5, { wait: .12, atk: .1, room: .6 }); thump(72, .4, .3, { wait: .46 }); knock(190, .24, { wait: .47 });
      osc(34, 58, 1.6, .5, { type: 'triangle', wait: .5, atk: .7, room: .5 }); osc(86, 148, 1.5, .12, { type: 'sawtooth', wait: .6, atk: .8, room: .5 }); wind(160, 620, 1.6, .7, { wait: .5, atk: .8, room: .7 }); for (const [t, v] of [[1.02, .2], [1.12, .16], [1.5, .22], [1.58, .17], [1.86, .2]]) { knock(230, v, { wait: t }); thump(54, v * .9, .14, { wait: t }); } },
    warp: v => { osc(147, 294 + v * 90, .45, .28, { atk: .05, room: .6, type: 'triangle' }); osc(110, 220, .45, .15, { atk: .05, type: 'sawtooth', room: .3 }); wind(380, 1300 + v * 1300, .44 + v * .15, .34 + v * .2, { atk: .09, room: .9 }); },
    land: v => { thump(46, .42 + v * .45, .4); wind(900, 260, .24, .13 + v * .24, { room: .6 }); },
    thud: v => { thump(66 * rnd(), .3 + v * .4, .3); wind(900, 260, .05, .14 + v * .2, { room: .5 }); },
    clang: v => { clank(170 * rnd(), .4 + v * .2, .7); thump(60, .4, .3); },
    step: () => { thump(58 * rnd(), .15, .12, { room: .2 }); wind(700, 300, .06, .11, { room: .3 }); },
    jump: () => { osc(140, 240, .16, .15, { atk: .02, type: 'triangle' }); wind(420, 1000, .17, .32, { atk: .04 }); },
    // outside you hang up there for a while, and so does this
    float: () => { osc(140, 260, .3, .17, { atk: .02, type: 'triangle' }); wind(320, 1050, .5, .34, { type: 'bandpass', q: .7, atk: .09, room: .6 }); for (const [f, v] of [[294, .1], [440, .07], [587, .035]]) osc(f, f * 1.012, 1.5, v, { type: 'triangle', atk: .55, room: 1 }); wind(900, 420, 1.1, .1, { type: 'bandpass', q: 1.4, wait: .5, atk: .4, room: .8 }); },
    // the ray gun, pushing back. left: how many more before you have to land. Every one sits a little lower, and the last one coughs
    kick: left => { const k = .8 + left * .07, t = ac.currentTime; { const o = ac.createOscillator(), e = env(t, .003, .34, 1.1, .5); o.type = 'triangle'; o.frequency.setValueAtTime(1500 * k * LOW, t); for (let i = 1; i < 6; i++) o.frequency.exponentialRampToValueAtTime(1500 * k * LOW * .66 ** i * (i & 1 ? 1 : 1.35), t + i * .045); o.connect(e); o.start(t); o.stop(t + .5); } thump(64, 1.05, .4); wind(520, 2600, .42, 1.1, { type: 'bandpass', q: .6, atk: .012, room: .6 }); wind(2400, 500, .5, .3, { wait: .12, atk: .05, room: .8 }); if (!left) for (let i = 0; i < 4; i++) wind(700 - i * 90, 300, .07, .9 - i * .2, { wait: .3 + i * .11, atk: .004 }); },
    click: () => { knock(310, .34); knock(250, .28, { wait: .07 }); wind(700, 260, .16, .5, { wait: .02, atk: .006 }); }, // nothing left in it
    grab: () => { osc(196, 294, .2, .28, { atk: .01, type: 'triangle' }); knock(240, .2); },
    drop: () => { osc(233, 139, .22, .26, { atk: .01, type: 'triangle' }); knock(150, .12); },
    throw: () => { wind(300, 1500, .24, .42, { atk: .05, type: 'bandpass', q: .7 }); osc(130, 220, .16, .2, { type: 'triangle', atk: .02 }); },
    bonk: () => { knock(300, .5); knock(200, .4, { wait: .02 }); osc(420, 300, .3, .1, { type: 'triangle', wait: .04 }); },
    on: () => { thump(55, .5, .4); swell([110, 165, 220], .9, .3, { wait: .08 }); }, off: () => { thump(49, .45, .4); swell([98, 117], .8, .26, { wait: .06 }); },
    door: () => { for (let i = 0; i < 6; i++) wind(520 * rnd(.7, 1.3), 260, .13, .3, { wait: i * .1, room: .7 }); thump(50, .4, .4, { wait: .62 }); },
    fizzle: () => { osc(208, 96, .26, .3, { type: 'sawtooth', atk: .01 }); wind(900, 260, .2, .24, {}); knock(130, .2, { wait: .16 }); },
    tock: v => { knock(430 * rnd(), .3 + v * .4); knock(640 * rnd(), .2 + v * .3, { wait: .012 }); },
    pat: v => { thump(120 * rnd(), .14 + v * .2, .1); wind(900, 420, .06, .16 + v * .2, { atk: .002 }); },
    butt: () => { thump(64, .85, .4); knock(190, .6); knock(150, .4, { wait: .03 }); wind(1600, 300, .22, .4, { atk: .002 }); },
    bleat: () => { const p = rnd(.9, 1.12); for (let i = 0; i < 9; i++) mouth((330 + Math.sin(i * 2.4) * 26) * p * (1 - i * .018), .075, .8 * (1 - i * .06), i * .062, 760, 1900); }, // meh-eh-eh-eh
    faint: () => { osc(620, 170, .5, .26, { type: 'triangle', atk: .01 }); thump(58, .5, .4, { wait: .62 }); knock(210, .3, { wait: .64 }); knock(160, .22, { wait: .78 }); },
    twitch: () => { for (let i = 0; i < 4; i++) knock(240, .12, { wait: i * .09 }); },
    nudge: n => { wind(1500, 600, .16, n > 1 ? .55 : .5, { atk: .02 }); if (n > 1) knock(260, .3, { wait: .05 }); },
    hop: () => { osc(300, 620, .16, .16, { type: 'triangle', atk: .02 }); },
    meow: () => { for (let i = 0; i < 6; i++) mouth(480 + Math.sin(i / 5 * Math.PI) * 240, .1, .6, i * .07, 700 + i * 160, 1500 + i * 120); },
    purr: () => { for (let i = 0; i < 26; i++) wind(420, 220, .035, .8 * Math.sin(Math.PI * (i + 1) / 27), { wait: i * .052, atk: .004, room: .1 }); },
    windup: () => { wind(260, 1500, .3, .7, { atk: .2, type: 'bandpass', q: 1.2 }); for (let i = 0; i < 4; i++) wind(700, 420, .05, .3, { wait: i * .07, atk: .004, room: .1 }); }, // cloth filling up
    slapped: v => { wind(2600, 500, .12, 1.6, { type: 'bandpass', q: .6, atk: .001, room: .6 }); osc(640, 150, .14, 1.1, { type: 'triangle', bend: .05, atk: .001 }); thump(62, .95, .4); wind(900, 240, .5, .4, { wait: .05, atk: .05, room: .6 }); },
    miss: () => { wind(500, 1700, .16, .45, { type: 'bandpass', q: 1, atk: .06 }); wind(1300, 300, .2, .3, { wait: .14, atk: .02 }); },
    // jelly: the note dives, then wobbles back up. The harder you hit it the bigger it gets
    boing: v => { const d = .35 + v * .4, f = 250 - v * 70; osc(f * 1.7, f * .7, .12, .3 + v * .9, { type: 'triangle', bend: .09 }); for (let i = 0; i < 4; i++) osc(f * (.75 + i * .22), f * (1.15 + i * .3), d * .3, (.25 + v * .75) * (1 - i * .2), { type: 'triangle', wait: .09 + i * d * .22, atk: .015, bend: d * .26, room: .4 }); wind(700, 260, .1, .3 + v * .3, { atk: .002 }); thump(60, .25 + v * .5, .3); },
    bump: () => { osc(230, 90, .22, 1, { type: 'triangle', bend: .12, atk: .002 }); osc(120, 300, .26, .5, { type: 'triangle', wait: .06, atk: .03 }); thump(50, .95, .45); wind(700, 240, .14, .5, { atk: .002 }); },
    grunt: () => { mouth(118 * rnd(.92, 1.08), .16, .9, 0, 420, 1050); mouth(96, .22, .8, .15, 360, 900); },
    splat: v => { wind(1500, 260, .09, .7 + v * .5, { atk: .001, room: .4 }); osc(330, 120, .12, .6 + v * .3, { type: 'triangle', bend: .06, atk: .001 }); thump(56, .5 + v * .5, .3); wind(420, 180, .3, .25, { wait: .1, atk: .06 }); }, // you, meeting a wall
    ouch: () => { wind(5200, 2400, .5, .55, { type: 'highpass', atk: .01, room: .2 }); osc(300, 900, .3, .5, { type: 'triangle', atk: .02 }); osc(900, 420, .35, .3, { type: 'triangle', wait: .3, atk: .02 }); thump(80, .5, .2); }, // sizzle, then you leaving
    // glass: a hard crack, a rush of pieces, then bits still landing
    smash: () => { wind(5200, 1500, .16, 2, { type: 'bandpass', q: .5, atk: .001, room: .7 }); thump(70, .8, .35); for (let i = 0; i < 26; i++) { const t = .02 + (i / 26) ** 1.7 * .95, f = 900 + Math.random() * 1500; osc(f, f * .97, .05 + Math.random() * .1, .2 * (1 - i / 34), { type: 'triangle', wait: t, atk: .001, room: .5 }); wind(3600, 2200, .03, .42 * (1 - i / 32), { type: 'bandpass', q: 1.4, wait: t, atk: .001, room: .4 }); } },
    // paper: one long rip, then it flaps a little
    rip: v => { for (let i = 0; i < 9; i++) wind(rnd(2200, 3400), 1200, .035, (.55 + v * .5) * (1 - i / 14), { type: 'bandpass', q: .8, wait: i * .022, atk: .002, room: .3 }); thump(74, .5 + v * .3, .26); for (let i = 0; i < 5; i++) wind(900, 500, .06, .22 * (1 - i / 6), { wait: .3 + i * .1 + rnd(0, .03), atk: .015, room: .4 }); },
    card: i => { knock(540, .34); wind(1600, 700, .06, .36, { atk: .002 }); const f = 262 * 2 ** ([0, 4, 7][i % 3] / 12); osc(f, f, .5, .26, { type: 'triangle', wait: .03, atk: .004, room: .7 }); osc(f * 2, f * 2, .3, .08, { wait: .03, atk: .004, room: .7 }); }, // a judge holds up a number
    crunch: v => { for (let i = 0; i < 8; i++) { knock(rnd(120, 230), (.5 + v * .3) * (1 - i / 10), { wait: i * .03 + rnd(0, .02) }); wind(1500, 420, .07, .5 * (1 - i / 10), { wait: i * .035, atk: .002 }); } thump(62, .6, .3); },
    // something that hasn't worked in years, working
    clunk: v => { clank(118 * rnd(), .35 + v * .4, .3); thump(66, .4, .2); }, bang: v => { clank(150, .8, .7); clank(97, .6, .9, { wait: .02 }); thump(52, .9, .4); wind(2400, 500, .12, .8, { atk: .001, room: .6 }); },
    flaps: () => { for (let i = 0; i < 26; i++) knock(rnd(620, 980), .1 + .05 * Math.sin(i), { wait: .12 + i * .034 + rnd(0, .01), room: .2 }); knock(420, .3, { wait: 1.05 }); osc(392, 392, .7, .2, { type: 'triangle', wait: 1.1, atk: .004, room: .8 }); osc(523, 523, .9, .2, { type: 'triangle', wait: 1.24, atk: .004, room: .8 }); },
    vend: () => { for (const [t, f] of [[.25, 1500], [.33, 1900], [.39, 1650], [.52, 2100], [.6, 1500]]) for (const m of [1, 2.7]) osc(f * m, f * m * .99, .18, .09 / m, { type: 'triangle', wait: t, atk: .001, room: .5 }); clank(140, .5, .3, { wait: .7 }); thump(70, .6, .3, { wait: .74 }); },
    fuse: () => { for (let i = 0; i < 7; i++) wind(4200, 2600, .03, .7, { type: 'bandpass', q: 1.5, wait: i * .05 + rnd(0, .02), atk: .001 }); for (let i = 0; i < 5; i++) { clank(210 + i * 18, .24, .3, { wait: .35 + i * .17 }); osc(120, 120, .3, .16, { type: 'sawtooth', wait: .35 + i * .17, atk: .02 }); } },
    // Doris: ding, dong
    pa: () => { for (const [f, t] of [[659.3, .03], [523.3, .42]]) for (const [m, a, d] of [[1, .15, .95], [2.76, .05, .4]]) osc(f * m, f * m, d, a, { type: 'sine', wait: t, atk: .005, room: .7 }); }, // ding, dong. Doris waits for it (CHIME in speech.js)
    tink: v => { for (const [m, a] of [[1, .5], [1.51, .3], [2.32, .2]]) osc(760 * m, 750 * m, .3, a * (.5 + v * .5), { type: 'triangle', atk: .001, room: .5 }); wind(3000, 1600, .03, .5, { type: 'bandpass', atk: .001 }); },
    lamp: n => { const f = 262 * 2 ** ([0, 3, 5, 7, 12][n] / 12); osc(f, f, .22, .2, { type: 'triangle', wait: .06 + n * .09, atk: .004, room: .5 }); knock(f * 1.4, .1, { wait: .06 + n * .09 }); }, // one more lamp on the thick glass, one step higher
    slam: v => { thump(48, .7 + v * .4, .45); knock(150, .9); knock(108, .8, { wait: .015 }); wind(1300, 260, .16, .6, { atk: .001, room: .5 }); osc(210, 330, .3, .3, { type: 'triangle', wait: .03, atk: .01 }); }, // a big plank slapping down
    creak: () => { for (let i = 0; i < 9; i++) osc(rnd(150, 170) + i * 7, rnd(140, 160) + i * 7, .05, .13, { type: 'sawtooth', wait: i * .042 + rnd(0, .012), atk: .004, room: .2 }); },
    // somewhere behind you, legs come out and somebody giggles
    sprout: () => { for (const t of [0, .09]) osc(210, 560, .06, .4, { type: 'triangle', bend: .03, atk: .001, wait: t }); for (let i = 0; i < 5; i++) mouth(330 - i * 14, .06, .5, .24 + i * .095, 620, 1500); for (let i = 0; i < 8; i++) knock(260, .16 * (1 - i / 9), { wait: .8 + i * .1 }); },
    freeze: () => { osc(520, 240, .09, .4, { type: 'triangle', atk: .001 }); knock(170, .5, { wait: .04 }); },
    poof: () => { wind(500, 2000, .2, .7, { type: 'bandpass', q: .7, atk: .02, room: .5 }); osc(180, 420, .16, .25, { type: 'triangle', atk: .01 }); }, door2: () => { for (let i = 0; i < 6; i++) wind(520 * rnd(.7, 1.3), 260, .13, .3, { wait: i * .1, room: .7 }); thump(44, .4, .4, { wait: .62 }); },
    slow: () => { osc(420, 90, .5, .3, { type: 'triangle', atk: .02, room: .6 }); wind(1200, 180, .5, .35, { atk: .03, room: .5 }); }, fast: () => { osc(110, 330, .22, .2, { type: 'triangle', atk: .03, room: .4 }); wind(260, 1400, .22, .28, { atk: .08 }); },
    // outside
    pop: n => { wind(3200, 700, .07, 1.7, { type: 'bandpass', q: .5, atk: .001, room: .5 }); osc(700, 110, .1, 1, { type: 'triangle', bend: .035, atk: .001, room: .4 }); thump(84, .5, .16); wind(900, 2200, .14, .3, { type: 'bandpass', wait: .05, atk: .03 }); const f = 220 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][(n - 1) % 10] / 12); osc(f, f, .4, .2, { type: 'triangle', wait: .06, atk: .01, room: .8 }); }, // each one a step higher
    home: n => { const k = 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][(n - 1) % 12] / 24); thump(58, .5, .3); [[131, 0], [196, .1], [262, .2], [330, .34]].forEach(([f, w]) => { osc(f * k, f * k, .9, .26, { type: 'triangle', wait: w, atk: .02, room: .9 }); osc(f * k * 2, f * k * 2, .5, .08, { wait: w, atk: .02, room: .9 }); }); },
    whistle: () => { for (const [a, b, d, w] of [[900, 1500, .16, 0], [1500, 1040, .34, .17]]) { osc(a, b, d, .5, { wait: w, atk: .03, room: 1 }); wind(a * 2, b * 2, d, .3, { type: 'bandpass', q: 6, wait: w, atk: .03, room: .9 }); } },
    hoop: n => { const f = 196 * 2 ** (n * 2 / 12); wind(500, 2600, .2, .7, { type: 'bandpass', q: .8, atk: .05, room: .6 }); for (const m of [1, 1.5, 2]) osc(f * m, f * m, .7, .3 / m, { type: 'triangle', atk: .006, room: .9 }); thump(70, .4, .2); },
    course: () => { [196, 262, 330, 392, 523].forEach((f, i) => { osc(f, f, 1.1, .24, { type: 'triangle', wait: i * .09, atk: .01, room: 1 }); osc(f / 2, f / 2, 1.3, .2, { wait: i * .09, atk: .02, room: .9 }); }); thump(52, .7, .5); swell([98, 147, 196], 1.8, .4, { wait: .4 }); },
    bell: () => { for (const [m, a, d] of [[.5, .5, 4.4], [1, .8, 3.6], [1.19, .42, 2.6], [1.5, .3, 2.1], [2, .5, 2.4], [2.52, .22, 1.3], [3.01, .2, 1], [4.1, .12, .6]]) osc(174 * m, 173.6 * m, d, a * .8, { type: m < 2 ? 'triangle' : 'sine', atk: .002, room: 1 }); knock(420, .8); thump(60, .6, .3); },
    wrap: () => { wind(260, 2400, .8, .9, { type: 'bandpass', q: .6, atk: .45, room: 1 }); osc(70, 260, .8, .4, { type: 'triangle', atk: .4, room: .8 }); osc(300, 90, .7, .25, { type: 'triangle', wait: .75, atk: .05, room: .9 }); },
    ring: v => { for (let i = 0; i < 22; i++) osc(i & 1 ? 1240 : 990, i & 1 ? 1230 : 984, .1, .2 * v + .03, { type: 'triangle', wait: i * .046 + (i > 10 ? .24 : 0), atk: .002, room: .7 }); },
    pickup: () => { clank(310, .2, .14); knock(240, .34, { wait: .03 }); wind(2400, 1900, .5, .14, { type: 'bandpass', q: 1.2, wait: .1, atk: .02 }); },
    // the express goes by: you hear it before you see it. v: how close it gets
    express: v => { wind(110, 330, 10.5, .8 * v, { atk: 5.4, room: .8 }); osc(41, 52, 10, .3 * v, { type: 'triangle', atk: 5.4, room: .5 }); for (const f of [233, 294]) for (const [t, d] of [[2.6, 1.3], [4.1, .6]]) osc(f, f * .985, d, .1 * v, { type: 'triangle', wait: t, atk: .12, room: 1 }); for (let t = 1.4; t < 9.6; t += .62) for (const u of [0, .13]) { const a = v * (1 - Math.abs(t - 5.4) / 4.6); osc(190, 88, .1, .34 * a, { type: 'triangle', wait: t + u, atk: .002, room: .6 }); wind(1100, 500, .05, .3 * a, { wait: t + u, atk: .002, room: .6 }); } },
    // onto the roof of it: the wind takes your ears. Off again, and it goes on without you
    aboard: () => { wind(300, 1500, .5, .8, { type: 'bandpass', q: .6, atk: .12, room: .5 }); clank(104, .5, .5); thump(50, .7, .35); wind(1500, 420, 1.2, .4, { type: 'bandpass', q: .7, wait: .3, atk: .3, room: .5 }); },
    alight: () => { wind(1500, 260, .8, .7, { type: 'bandpass', q: .6, atk: .04, room: .8 }); osc(150, 70, .6, .16, { type: 'triangle', atk: .1, room: .6 }); },
    rails: () => { for (const t of [0, .1]) { osc(172, 82, .1, .2, { type: 'triangle', wait: t, atk: .002, room: .4 }); wind(1000, 460, .05, .2, { wait: t, atk: .002, room: .4 }); } wind(420, 560, .42, .16, { type: 'bandpass', q: .6, atk: .16, room: .3 }); }, // clack-clack, right under your feet
    whack: () => { thump(48, 1, .5); clank(88, .8, .6); osc(700, 130, .2, .8, { type: 'triangle', bend: .06, atk: .001 }); for (const f of [233, 294]) osc(f, f * .97, .9, .26, { type: 'triangle', wait: .12, atk: .03, room: 1 }); },
    // into the gelatin: a slap, a gulp, and then it can't stop shaking. v: how hard
    splosh: v => { wind(1900, 260, .12, .8 + v, { atk: .001, room: .5 }); osc(210 - v * 60, 60, .3, .6 + v * .5, { type: 'triangle', bend: .1, atk: .002 }); thump(46, .5 + v * .6, .5); for (let i = 0; i < 9; i++) osc(118 + (i & 1 ? 26 : 0) - i * 3, 98 + (i & 1 ? 30 : 0) - i * 3, .09, (.4 + v * .3) * (1 - i / 10), { type: 'triangle', wait: .16 + i * .085, atk: .02, room: .4 }); for (let i = 0; i < 5; i++) osc(rnd(260, 420), rnd(480, 700), .06, .14, { wait: .3 + i * .11 + rnd(0, .05), atk: .008, room: .4 }); },
    // a duck, squeezed. n: what she gives you
    squeak: n => { const k = (.82 + n * .045) * rnd(.98, 1.03); osc(760 * k, 1420 * k, .075, .5, { type: 'triangle', atk: .006, room: .4 }); osc(1420 * k, 900 * k, .13, .42, { type: 'triangle', wait: .07, atk: .004, room: .5 }); wind(2600, 1700, .1, .22, { type: 'bandpass', q: 3, wait: .02, atk: .01 }); knock(420, .22); },
    swish: hi => { wind(3000, 1300, .2, .9, { type: 'bandpass', q: .7, atk: .02, room: .5 }); wind(1700, 700, .16, .5, { type: 'bandpass', q: .8, wait: .12, atk: .02 }); for (const [f, t] of hi ? [[262, .1], [330, .18], [392, .26], [523, .34]] : [[262, .1], [392, .2]]) osc(f, f, .5, .24, { type: 'triangle', wait: t, atk: .006, room: .8 }); },
    wrench: () => { clank(rnd(260, 330), .5, .2); wind(2400, 1600, .06, .4, { type: 'bandpass', q: 1.4, wait: .06, atk: .004 }); knock(240, .24, { wait: .1 }); },
    // it runs again. Then it throws you
    lift: () => { osc(60, 420, .5, .36, { type: 'sawtooth', atk: .06, room: .4 }); wind(300, 2600, .6, .8, { type: 'bandpass', q: .6, atk: .3, room: .7 }); clank(130, .5, .5); thump(48, .6, .4, { wait: .04 }); osc(520, 1100, .5, .24, { type: 'triangle', wait: .1, atk: .1, room: .8 }); },
    // the locals. poke: paint goes right through somebody soft
    poke: () => { osc(340 * rnd(.88, 1.12), 180, .09, .4, { type: 'triangle', atk: .002, room: .2 }); wind(1500, 600, .06, .3, { atk: .002 }); },
    honk: () => { for (const [t, d] of [[0, .12], [.2, .3]]) for (const f of [349, 440]) osc(f * rnd(.99, 1.01), f * .98, d, .2, { type: 'sawtooth', wait: t, atk: .012, room: .4 }); for (const t of [.08, .3, .44]) osc(190, 480, .07, .2, { wait: t, atk: .01 }); }, // under water
    hug: () => { osc(210, 128, .55, .36, { type: 'triangle', atk: .14, room: .3 }); wind(520, 220, .7, .4, { atk: .2 }); for (let i = 0; i < 4; i++) osc(150 + i * 9, 138 + i * 9, .06, .14, { type: 'sawtooth', wait: .2 + i * .11, atk: .008, room: .2 }); },
    prick: () => { osc(980, 1750, .05, .6, { type: 'triangle', atk: .001 }); osc(320, 110, .18, .8, { type: 'triangle', wait: .03, bend: .06, atk: .001 }); wind(3000, 800, .08, 1.1, { type: 'bandpass', q: .6, atk: .001, room: .5 }); thump(66, .7, .3); },
    plop: () => { osc(150, 560, .08, .8, { type: 'triangle', bend: .05, atk: .002, room: .3 }); wind(700, 2300, .05, .6, { type: 'bandpass', q: 1, wait: .03, atk: .004 }); thump(88, .45, .16); },
    stretch: () => { for (let i = 0; i < 12; i++) osc(112 + i * 10, 122 + i * 11, .06, .16, { type: 'sawtooth', wait: i * .085 + rnd(0, .02), atk: .01, room: .2 }); },
    twang: () => { osc(76, 340, .1, 1, { type: 'triangle', bend: .06, atk: .001 }); for (let i = 0; i < 9; i++) osc(214 + (i & 1 ? 64 : 0) - i * 5, 184 + (i & 1 ? 74 : 0) - i * 5, .08, .5 * (1 - i / 10), { type: 'triangle', wait: .06 + i * .07, atk: .004, room: .4 }); thump(58, .9, .4); wind(400, 2700, .5, .8, { type: 'bandpass', q: .7, wait: .04, atk: .2, room: .7 }); },
    bong: v => { for (const [m, a, d] of [[1, .5, 1.1], [1.34, .3, .8], [2.1, .26, .6], [2.9, .16, .4], [4.2, .08, .2]]) osc(330 * m, 327 * m, d * (.45 + v * .7), a * (.3 + v * .9), { type: m < 2 ? 'triangle' : 'sine', atk: .001, room: .5 }); knock(520, .25 + v * .4); if (v > .9) thump(56, .9, .35); }, // a bucket with somebody in it
    coo: () => { for (let i = 0; i < 6; i++) wind(900, 420, .05, .4 * (1 - i / 9), { wait: i * .06, atk: .012, room: .3 }); for (const [t, a, b, d] of [[.1, 300, 372, .14], [.28, 392, 330, .3], [.62, 340, 306, .2]]) osc(a, b, d, .34, { type: 'triangle', wait: t, atk: .03, room: .5 }); },
    boo: () => { osc(196, 262, .45, .34, { type: 'triangle', atk: .1, room: 1 }); osc(262, 160, .8, .34, { type: 'triangle', wait: .4, atk: .1, room: 1 }); wind(600, 300, 1.2, .3, { type: 'bandpass', q: 4, atk: .3, room: 1 }); },
    shriek: () => { for (let i = 0; i < 11; i++) osc(640 + i * 62 + (i & 1 ? 130 : 0), 660 + i * 62 + (i & 1 ? 100 : 0), .05, .36, { type: 'triangle', wait: i * .045, atk: .004, room: .5 }); mouth(620, .4, .9, .46, 900, 1900); },
    bumped: () => { thump(54, .95, .4); knock(300, .6); osc(430, 150, .18, .9, { type: 'triangle', bend: .08, atk: .001 }); for (let i = 0; i < 5; i++) osc(180 + (i & 1 ? 60 : 0), 150, .08, .24 * (1 - i / 6), { wait: .1 + i * .1, atk: .02, room: .3 }); }, // and the water keeps going
    pair: () => { [262, 330, 392, 523].forEach((f, i) => { osc(f, f, .8, .26, { type: 'triangle', wait: i * .11, atk: .01, room: .9 }); osc(f * 1.5, f * 1.5, .6, .1, { wait: i * .11 + .02, atk: .01, room: .9 }); }); },
    place: () => { swell([73, 110, 165, 196], 2.4, .7); swell([330, 440], 2, .2, { wait: .35 }); thump(44, .4, .6); }, // somewhere new
    feat: () => { [[165, 0], [220, .11], [330, .22]].forEach(([f, w]) => { osc(f, f, .8, .3, { type: 'triangle', wait: w, atk: .008, room: .8 }); knock(f * 1.5, .22, { wait: w }); }); thump(58, .5, .3, { wait: .22 }); },
    star: i => { wind(3600, 2700, .2, .5, { type: 'bandpass', q: .6, atk: .015, room: .4 }); const f = [196, 247, 330][i] || 196; for (const [m, a] of [[1, .5], [2, .2], [3.01, .07]]) osc(f * m, f * m, .75, a, { type: 'triangle', wait: .06, atk: .006, room: .8 }); thump(66, .3, .2, { wait: .05 }); }, // one more, sprayed on
    win: () => { [[73, 110], [82, 123], [110, 165]].forEach((c, i) => { thump(c[0] / 1.5, .4, .4, { wait: i * .34 }); swell([...c, c[0] * 2], i === 2 ? 2 : .6, .34, { wait: i * .34 }); }); }
  };

  // two sounds that never stop: rushing air when you move fast, a low note near an open portal
  function loops() {
    if (air || !ac) return; const g = () => { const x = ac.createGain(); x.gain.value = 0; x.connect(dry); return x; };
    const b = ac.createBufferSource(), f = ac.createBiquadFilter(); b.buffer = noise; b.loop = true; f.type = 'bandpass'; f.Q.value = .5; f.frequency.value = 220; const ag = g(); b.connect(f); f.connect(ag); b.start(); air = { f, g: ag };
    const hg = g(); for (const [f0, t] of [[92, 'triangle'], [184, 'sine']]) { const o = ac.createOscillator(); o.type = t; o.frequency.value = f0; o.connect(hg); o.start(); } hum = { g: hg };
  }
  const live = () => ac && vol > 0 && (given || ac.state !== 'suspended');

  // the music. Its tones get made off to the side while the page loads, then it plays by itself, worked out a few seconds ahead
  let brewing = false, song = 'drift'; const got = {};
  function brew() {
    if (brewing || given) return; brewing = true; const here = async () => { const { PADS } = await import('./pads.js'); for (const k in PADS) { got[k] ??= PADS[k](); await new Promise(r => setTimeout(r, 80)); } tones = got; };
    try { const w = new Worker(new URL('./pads.js', import.meta.url), { type: 'module' }); let n = 0; w.onmessage = e => { got[e.data.k] = e.data.a; if (++n === e.data.of) { tones = got; w.terminate(); conduct(); } }; const plan = () => { if (n || tones) return; w.onerror = null; n = 1; w.terminate(); here(); }; w.onerror = plan; setTimeout(plan, 8000); } catch { here(); }
  }
  // down there it's drips, trains and rats (under.js). Outside it's music
  function conduct(until) {
    if (!ac || (!given && ac.state !== 'running')) return; const t = ac.currentTime;
    if (line !== null) { if (band) { band.stop(1.4); band = null; } if (!(vol > 0)) { under?.stop(.3); moved = true; return; } if (!under) { under = makeUnder(ac, dry, wet, { tell }); under.time(bend); moved = true; } if (moved || !under.on) { moved = false; under.place(line); } under.plan(until ?? t + 2.6); return; }
    under?.stop(2.4); if (!(loud > 0)) { band?.stop(.6); band = null; return; } brew(); if (!band && tones) { band = makeMusic(ac, tones, stage, { track: song }); band.far(open); band.time(bend); } band?.plan(until ?? t + 3.5);
  }
  if (!given && typeof setInterval === 'function') setInterval(() => conduct(), 900);
  return {
    get awake() { return !!ac; },
    get context() { return ac; },
    warm() { if (line === null) brew(); }, // somebody opened the settings: have the tones ready before the slider moves
    // where you are: 0 to 4 for the five lines of stops, null for outside. Every stop drips somewhere else
    scene(k, hall = false) { line = k; moved = true; if (hall !== big) { big = hall; ring(); } conduct(); }, // hall: it's a big one, so it echoes like one
    plan(until) { conduct(until); }, // (for listening to it without waiting)
    get under() { return under; }, get rumble() { return under?.on ? under.passing() : 0; }, // rumble: is a train going by behind the wall? 0 to 1
    // phones only allow sound after a touch
    wake() { if (!ac) try { ac = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); build(); } catch { ac = null; return; } if (ac.state !== 'running') ac.resume?.().catch(() => {}); if (!given) { loops(); conduct(); } },
    play: (k, a = 0, b) => { if (live() && SET[k]) SET[k](a, b); },
    // grumbling in no language at all: a buzzy throat through two mouth shapes, one blip per syllable
    talk(text, pitch = 120, v = .5, tin = false) { // tin: out of an old loudspeaker
      if (!live()) return; const n = Math.min(14, Math.max(3, Math.round(text.length / 3.2))), loud = text === text.toUpperCase() ? 1.35 : 1;
      for (let i = 0; i < n; i++) {
        const t = ac.currentTime + i * .098 * rnd(.85, 1.15), o = ac.createOscillator(), f = pitch * loud * (1 + Math.sin(i * 1.9) * .12) * rnd(.94, 1.06) * (i > n - 3 ? .88 : 1); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.exponentialRampToValueAtTime(f * .92, t + .09);
        const e = env(t, .012, .1, v * loud, .25); for (const [hz, q, a] of tin ? [[700 + Math.random() * 260, 9, 1], [1500 + Math.random() * 900, 8, 1.1]] : [[330 + Math.random() * 380, 5, 1], [900 + Math.random() * 900, 7, .7]]) { const b = ac.createBiquadFilter(), g = ac.createGain(); b.type = 'bandpass'; b.frequency.value = hz; b.Q.value = q; g.gain.value = a; o.connect(b); b.connect(g); g.connect(e); } o.start(t); o.stop(t + .2);
      }
    },
    volume(v) { const was = vol; vol = v; if (main) main.gain.setTargetAtTime(v, ac.currentTime, .03); if (!was !== !v) conduct(); },
    music(v) { loud = v; if (stage) stage.gain.setTargetAtTime(v / .6, ac.currentTime, .08); conduct(); },
    track(id) { song = id; if (band && band.id !== id) { band.stop(1.4); band = null; conduct(); } }, // the old one drifts off while the new one comes up
    time(k) { if (k === bend) return; bend = k; band?.time(k); under?.time(k); }, // slow motion drags the music down with it
    far(v) { open = v; band?.far(v); },
    // the phone went to another app, or came back
    rest(v) { if (!ac || given) return; (v ? ac.suspend() : ac.resume())?.catch?.(() => {}); },
    get band() { return band; },
    hush() { if (air) { air.g.gain.setTargetAtTime(0, ac.currentTime, .05); hum.g.gain.setTargetAtTime(0, ac.currentTime, .05); } },
    // speed in m/s, near is 0 to 1 for how close the nearest open portal is
    air(speed, near) {
      if (!air) return; const t = ac.currentTime, v = Math.max(0, Math.min(1, (speed - 6) / 18));
      air.g.gain.setTargetAtTime(v * v * .5, t, .08); air.f.frequency.setTargetAtTime(200 + v * 760, t, .1); hum.g.gain.setTargetAtTime(near * near * .06, t, .15);
    }
  };
}
