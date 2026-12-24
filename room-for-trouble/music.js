// Room for Trouble: the music. Deep space, no beat, no tune. Every track is a bed that never quite stops, slow clouds of strings and
// voices that take ten seconds to arrive and longer to leave, and things that happen far away. Every note picks its own moment,
// so a track is never the same twice.
import { RATE } from './pads.js';

const hz = m => 440 * 2 ** ((m - 69) / 12);
// Notes are piano key numbers: 38 is a low D, 60 is middle C. In a mood, "notes" are the ones that may sound, in any octave (0 is C, 2 is D).
//   bed: [tone, key, loudness, seconds per breath, brightness]   sub: [key, quietest, loudest], felt more than heard   wind: [low, high, seconds, loudness, side]
//   moods: what's in the air. "bed" in a mood moves the ground under it. "chord" brings exact notes in together   change: seconds between moods
//   cloud: how often, how many at once, slow in, hold, slow out, how bright, chance of voices, where strings and voices may sit
//   far things, each with how often: glint (glass), bowl (struck), horn (a call), whale, dust (specks of ice), giant (something huge going past)
export const TRACKS = [
  { id: 'drift', name: 'Drift', bed: [['deep', 38, .36, 47, 520], ['deep', 45, .3, 61, 760], ['deep', 50, .27, 38, 1100]], sub: [26, .016, .045], wind: [[260, 900, 53, .3, -.5], [700, 2100, 37, .12, .55]],
    moods: { open: { notes: [2, 9, 4, 11] }, awe: { notes: [2, 9, 4, 6, 11, 1] }, dark: { notes: [2, 9, 4, 5, 0, 7] } }, path: ['open', 'awe', 'open', 'dark'], change: [44, 72],
    cloud: { every: [2.8, 6.2], count: [3, 3], in: [7, 11], hold: [3, 9], out: [11, 17], bright: [1500, 3400], voices: .42, strings: [50, 71], sing: [57, 67] }, glint: [13, 30], giant: [48, 82] },

  { id: 'dark', name: 'Long Dark', sub: [24, .022, .05], wind: [[90, 420, 71, .38, -.4], [300, 1100, 49, .16, .5]], tide: 150,
    moods: { void: { notes: [0, 7, 2, 3], bed: [36, 43, 48] }, under: { notes: [8, 3, 10, 0], bed: [32, 39, 44] }, cold: { notes: [5, 0, 7, 8], bed: [29, 41, 48] } }, path: ['void', 'under', 'void', 'cold'], change: [38, 58], bedTone: ['deep', .4, 640],
    cloud: { every: [5, 9], count: [2, 2], in: [10, 16], hold: [4, 10], out: [15, 22], bright: [700, 1900], voices: .3, strings: [43, 63], sing: [48, 60] }, bowl: { every: [22, 40], from: 48, to: 60, v: .2 }, giant: [28, 48], giantV: 1, level: 1 },

  { id: 'light', name: 'First Light', wind: [[500, 1700, 59, .13, -.5], [1200, 3000, 43, .07, .5]], tide: 120,
    moods: { rise: { notes: [7, 2, 11, 6, 9], bed: [43, 50, 55] }, glow: { notes: [2, 9, 6, 4], bed: [38, 50, 57] }, up: { notes: [0, 7, 4, 2, 11], bed: [36, 48, 55] }, wide: { notes: [4, 11, 7, 2, 6], bed: [40, 47, 52] } }, path: ['rise', 'glow', 'up', 'glow', 'wide', 'rise', 'up'], change: [26, 40], bedTone: ['deep', .3, 1000],
    cloud: { every: [2.4, 5], count: [4, 3], in: [6, 9], hold: [3, 7], out: [10, 15], bright: [2300, 4400], voices: .4, strings: [55, 77], sing: [60, 72] }, glint: [8, 17], horn: { every: [34, 58], from: 55, to: 67, v: .1 }, level: 1.02 },

  { id: 'choir', name: 'Cathedral', sub: [28, .012, .03], wind: [[200, 700, 67, .16, -.4]], tide: 170,
    moods: { a: { chord: [40, 52, 59, 64, 67, 71], notes: [4, 11, 7, 6] }, b: { chord: [36, 48, 55, 64, 67, 71], notes: [0, 7, 4, 11] }, c: { chord: [43, 50, 59, 62, 67, 69], notes: [7, 2, 11, 9] }, d: { chord: [38, 50, 57, 62, 64, 69], notes: [2, 9, 4] }, e: { chord: [45, 52, 57, 60, 64, 71], notes: [9, 4, 0, 11] }, f: { chord: [35, 47, 54, 62, 66, 69], notes: [11, 6, 2, 9] } }, path: ['a', 'b', 'c', 'd', 'a', 'e', 'b', 'f'], change: [17, 24],
    chord: { in: [6, 8.5], out: [9, 13], v: .3 }, bowl: { every: [30, 55], from: 64, to: 76, v: .09 }, glint: [26, 44], level: .72 },

  { id: 'ice', name: 'Ice Rings', wind: [[900, 2600, 47, .13, -.6], [1600, 3600, 31, .08, .6]], tide: 90,
    moods: { ring: { notes: [9, 4, 11, 1, 6], bed: [45, 57, 64] }, frost: { notes: [6, 1, 4, 8, 11], bed: [42, 54, 61] }, far: { notes: [2, 9, 6, 4, 1], bed: [38, 57, 62] } }, path: ['ring', 'frost', 'ring', 'far'], change: [34, 52], bedTone: ['deep', .2, 900],
    cloud: { every: [4, 7.5], count: [2, 2], in: [8, 12], hold: [2, 6], out: [12, 18], bright: [2000, 3800], voices: .55, strings: [57, 76], sing: [64, 74] }, glint: [4, 9], glintV: 1.25, dust: [6, 12], bowl: { every: [16, 30], from: 57, to: 73, v: .13 }, level: 1.25 },

  { id: 'whale', name: 'Whale Song', sub: [26, .02, .05], wind: [[220, 800, 57, .26, -.5], [600, 1800, 41, .1, .5]], tide: 130,
    moods: { sea: { notes: [2, 9, 4, 7, 11], bed: [38, 45, 50] }, swell: { notes: [7, 2, 9, 11], bed: [43, 50, 55] }, deep: { notes: [11, 6, 2, 9, 4], bed: [35, 47, 54] }, sky: { notes: [9, 4, 11, 2], bed: [33, 45, 52] } }, path: ['sea', 'swell', 'sea', 'deep', 'sky'], change: [32, 50], bedTone: ['deep', .34, 820],
    cloud: { every: [3.2, 6.5], count: [3, 3], in: [7, 11], hold: [3, 9], out: [11, 17], bright: [1400, 3200], voices: .3, strings: [50, 70], sing: [57, 67] }, whale: { every: [17, 34], v: .3 }, glint: [15, 30], giant: [70, 110], level: 1 }
];

export function makeMusic(ac, pads, out, { random = Math.random, tell, track = 'drift' } = {}) {
  const TR = TRACKS.find(t => t.id === track) || TRACKS[0], pick = a => a[random() * a.length | 0], span = (a, b) => a + random() * (b - a), of = r => span(r[0], r[1]), t0 = ac.currentTime + .05, live = new Set(), forever = [], buf = {};
  for (const [k, a] of Object.entries(pads)) { const b = buf[k] = ac.createBuffer(1, a.length, RATE); b.copyToChannel ? b.copyToChannel(a, 0) : b.getChannelData(0).set(a); }
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, filter = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  const pan = (v, to) => { if (!ac.createStereoPanner) return to; const p = ac.createStereoPanner(); p.pan.value = v; p.connect(to); return p; };

  // everything goes through one slow door that closes when time slows down
  const master = gain(0, out), door = filter('lowpass', 7000, .4, master), low = filter('highpass', 28, .5, door), mix = gain(TR.level || 1, low); master.gain.setValueAtTime(0, t0); master.gain.linearRampToValueAtTime(1, t0 + 7);
  // a space with no walls close by: four long echoes that feed each other until they blur together
  const hall = gain(1), back = gain(.62, mix), taps = [.613, .797, .971, 1.187].map((d, i) => { const l = ac.createDelay(2), f = filter('lowpass', 1900 - i * 260, .3), h = filter('highpass', 130, .3); l.delayTime.value = d; hall.connect(l); l.connect(f); f.connect(h); h.connect(pan([-.8, .75, -.35, .5][i], back)); return { l, h }; }); taps.forEach((a, i) => taps.forEach((b, j) => a.h.connect(gain((i === j ? .16 : (i + j) % 2 ? .33 : -.29), b.l))));

  // one tone, played twice from different places in its loop and spread left and right, which makes it wide
  let bend = 1; const ROOT = { glass: 440, voices: 220, horn: 220, bowl: 220 }; const tune = (src, rate, t) => { src.base = rate; src.playbackRate.setValueAtTime(rate * bend, t); live.add(src); src.onended = () => live.delete(src); }, tidy = (src, ...nodes) => src.addEventListener?.('ended', () => nodes.forEach(n => n?.disconnect())); // unplug everything when it's over, so it doesn't pile up
  function wide(name, note, t, end, to, spread = .85) { const rate = hz(note) / (ROOT[name] || 110); let last; for (const s of [-1, 1]) { const b = ac.createBufferSource(); b.buffer = buf[name]; b.loop = true; tune(b, rate * (1 + s * .0011), t); b.connect(pan(s * spread, to)); b.start(t, random() * 20); if (end) b.stop(end); else forever.push(b); last = b; } return last; }
  // a swell with no corners in it
  function swell(p, t, atk, hold, rel, v) { p.setValueAtTime(0, t); for (const [x, y] of [[.2, .07], [.4, .3], [.6, .66], [.8, .92], [1, 1]]) p.linearRampToValueAtTime(v * y, t + atk * x); p.setValueAtTime(v, t + atk + hold); for (const [x, y] of [[.15, .84], [.35, .5], [.55, .24], [.8, .06], [1, 0]]) p.linearRampToValueAtTime(v * y, t + atk + hold + rel * x); }
  // something struck a long way off: no attack to speak of, then a very long tail
  function ring(p, t, atk, rel, v) { p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + atk); for (const [x, y] of [[.08, .72], [.2, .46], [.4, .21], [.7, .06], [1, 0]]) p.linearRampToValueAtTime(v * y, t + atk + rel * x); }
  // something that wanders between two values forever, slower than you can follow
  function drift(p, lo, hi, period, phase = random()) { const o = ac.createOscillator(), g = gain((hi - lo) / 2); p.value = (lo + hi) / 2; o.frequency.value = 1 / period; o.connect(g); g.connect(p); o.start(t0); forever.push(o); if (phase) o.detune.value = (phase - .5) * 60; return o; }

  // ---- the bed: octaves and fifths, breathing in and out at different speeds
  for (const [tone, n, v, p, f] of TR.bed || []) { const g = gain(0, mix), l = filter('lowpass', f, .5, g); drift(g.gain, v * .45, v, p); drift(l.frequency, f * .6, f * 1.8, p * 1.7); wide(tone, n, t0, 0, l, .7); g.connect(gain(.12, hall)); }
  if (TR.sub) { const [n, a, b] = TR.sub, g = gain(0, mix), o = ac.createOscillator(), o2 = ac.createOscillator(); drift(g.gain, a, b, 73); o.frequency.value = hz(n); o2.frequency.value = hz(n) * 1.0024; o.connect(g); o2.connect(gain(.35, g)); o.start(t0); o2.start(t0); forever.push(o, o2); }
  for (const [f0, f1, p, v, s] of TR.wind || []) { const g = gain(0), b = filter('bandpass', f0, 1.1, g); g.connect(pan(s, mix)); g.connect(gain(.25, hall)); drift(b.frequency, f0, f1, p); drift(g.gain, v * .06, v, p * .73); const w = ac.createBufferSource(); w.buffer = buf.wind; w.loop = true; tune(w, 1, t0); w.connect(b); w.start(t0, random() * 20); forever.push(w); }

  // ---- everything that comes and goes
  let step = 0, mood = TR.path[0], M = TR.moods[mood], far = 0; const air = [], C = TR.cloud, tide = t => .5 + .5 * Math.sin((t - t0) / (TR.tide || 104) * 6.283 - .6); // the whole thing fills and empties over a couple of minutes
  // one long note: comes up out of nothing, crosses the room, and goes
  function cloud(t, name, n, atk, hold, rel, v, bright, ghost = n < 66) {
    const end = t + atk + hold + rel, g = gain(0), l = filter('lowpass', 420, .5, g), p = ac.createStereoPanner ? ac.createStereoPanner() : null, send = p && gain(.42, hall); swell(g.gain, t, atk, hold, rel, v); l.frequency.setValueAtTime(420, t); l.frequency.linearRampToValueAtTime(bright, t + atk + hold * .6); l.frequency.linearRampToValueAtTime(480, end);
    if (p) { const a = span(-.7, .7); p.pan.setValueAtTime(a, t); p.pan.linearRampToValueAtTime(-a * .6, end); g.connect(p); p.connect(mix); p.connect(send); } else g.connect(mix); tidy(wide(name, n, t, end + .1, l), g, p, send);
    if (ghost) { const up = gain(0, hall), s = t + atk * .5; swell(up.gain, s, atk, hold, rel, v * .3); tidy(wide('voices', n + 12, s, s + atk + hold + rel + .1, up), up); } // its own ghost, an octave up, only in the echo
    tell?.(name, n, t, end, mood);
  }
  const near = (r, from, to) => { const all = []; for (let n = from; n <= to; n++) if (r.includes(n % 12)) all.push(n); return pick(all.length ? all : [from]); };
  // the ground moves: the old one leaves while the new one is still arriving
  function ground(t, dur) { const [tone, v, f] = TR.bedTone; M.bed.forEach((n, i) => { const g = gain(0), l = filter('lowpass', f * (1 + i * .5), .5, g), send = gain(.14, hall), atk = 11, end = t + dur + 13; g.connect(mix); g.connect(send); swell(g.gain, t, atk, Math.max(1, dur - atk), 13, v * [1, .8, .7][i]); l.frequency.setValueAtTime(f * .6, t); l.frequency.linearRampToValueAtTime(f * (1 + i * .5) * span(1.1, 1.7), t + dur * .55); l.frequency.linearRampToValueAtTime(f * .6, end); tidy(wide(tone, n, t, end + .1, l, .7), g, send); }); }
  function chord(t, dur) { const K = TR.chord; M.chord.forEach((n, i) => { const at = t + (i ? span(0, 3.4) : 0), a = of(K.in), r = of(K.out), organ = n < 55; cloud(at, organ ? 'deep' : random() < .75 ? 'voices' : 'strings', n, a, Math.max(1, dur - (at - t) - a + 3), r, K.v * (organ ? .8 : n > 66 ? .62 : .9), organ ? 900 : span(1500, 2900), !organ && random() < .5); }); }

  // do one, and say how long until the next
  const DO = {
    mood(t) { M = TR.moods[mood = TR.path[step++ % TR.path.length]]; const dur = of(TR.change); if (M.bed) ground(t, dur); if (M.chord) chord(t, dur); return dur; },
    cloud(t) {
      for (let i = air.length - 1; i >= 0; i--) if (air[i].end < t) air.splice(i, 1); const k = tide(t), wait = of(C.every); if (air.length >= C.count[0] + Math.round(k * C.count[1])) return wait;
      for (let tries = 0; tries < 14; tries++) {
        const voices = random() < C.voices, n = Math.round(voices ? of(C.sing) : of(C.strings)); if (!M.notes.includes(n % 12) || air.some(a => Math.abs(a.n - n) < 2 || Math.abs(a.n - n) === 13 || (n < 56 && a.n < 56))) continue; // never two notes rubbing against each other, and only one low one at a time
        const atk = of(C.in), hold = of(C.hold), rel = of(C.out); cloud(t, voices ? 'voices' : 'strings', n, atk, hold, rel, (voices ? .3 : .27) * span(.7, 1) * (.65 + k * .35) * (n > 64 ? .72 : 1), of(C.bright) * (.7 + k * .5)); air.push({ n, end: t + atk + hold + rel * .6 }); break;
      } return wait;
    },
    glint(t) { const wait = of(TR.glint) / (1 + far * .5); let n = near(M.notes, 74, 90); for (let i = random() < .35 ? 2 : 1; i > 0; i--) { const g = gain(0), a = span(1.8, 3.2), r = span(7, 11), dry = gain(.3, mix); swell(g.gain, t, a, .3, r, .085 * span(.5, 1) * (1 + far * .4) * (TR.glintV || 1)); g.connect(dry); g.connect(hall); tidy(wide('glass', n, t, t + a + r + .5, g, .5), g, dry); t += span(2.2, 4.5); const m = near(M.notes, 74, 90); if (Math.abs(m - n) > 2) n = m; } return wait; },
    bowl(t) { const B = TR.bowl, n = near(M.notes, B.from, B.to), g = gain(0), dry = gain(.55, mix), r = span(11, 17); ring(g.gain, t, .05, r, B.v * span(.6, 1)); g.connect(dry); g.connect(hall); tidy(wide('bowl', n, t, t + r + .3, g, .6), g, dry); return of(B.every); },
    horn(t) { const B = TR.horn; let n = near(M.notes, B.from, B.to); for (const up of [0, 7]) { const m = n + up; if (!M.notes.includes(m % 12)) continue; const g = gain(0), dry = gain(.35, mix), a = span(2.4, 3.6), r = span(5, 8); swell(g.gain, t, a, 1.2, r, B.v * span(.7, 1)); g.connect(dry); g.connect(hall); tidy(wide('horn', m, t, t + a + 1.2 + r + .2, g, .4), g, dry); t += span(3.5, 5); } return of(B.every); },
    dust(t) { const many = 4 + random() * 7 | 0; for (let i = 0; i < many; i++) { const at = t + random() ** 1.4 * 5, n = near(M.notes, 86, 100), g = gain(0, hall), r = span(1.2, 2.6); ring(g.gain, at, .02, r, .05 * span(.3, 1)); tidy(wide('glass', n, at, at + r + .1, g, .9), g); } return of(TR.dust); },
    // a call that slides, bends and answers itself, from something the size of a town
    whale(t) {
      const B = TR.whale, n = near(M.notes, 48, 58), many = random() < .4 ? 2 : 1, side = random() < .5 ? -1 : 1; for (let i = 0; i < many; i++) {
        const a = span(1.6, 2.6), h = span(1, 2.4), r = span(4, 6.5), end = t + a + h + r, g = gain(0), l = filter('lowpass', 500, 1.2, g), dry = gain(.3, mix), k = pick([[0, 5, 3], [0, -4, 1], [2, 7, 0], [0, 3, -5]]), b = ac.createBufferSource(), v = ac.createOscillator(), vg = gain(9), p = ac.createStereoPanner ? ac.createStereoPanner() : null;
        swell(g.gain, t, a, h, r, B.v * (i ? .5 : 1) * span(.7, 1)); l.frequency.setValueAtTime(420, t); l.frequency.linearRampToValueAtTime(1500, t + a + h); l.frequency.linearRampToValueAtTime(380, end); b.buffer = buf.horn; b.loop = true; const base = hz(n + (i ? 5 : 0)) / 220;
        k.forEach((s, j) => { const f = base * 2 ** (s / 12), at = [t, t + a + h * .7, end][j]; j ? b.playbackRate.exponentialRampToValueAtTime(f, at) : b.playbackRate.setValueAtTime(f, at); }); v.frequency.value = span(3.2, 4.6); v.connect(vg); b.detune && vg.connect(b.detune); b.connect(l); g.connect(dry); if (p) { p.pan.value = side * span(.3, .8); g.connect(p); p.connect(hall); } else g.connect(hall);
        b.start(t, random() * 20); b.stop(end + .1); v.start(t); v.stop(end + .1); tidy(b, g, dry, p, vg); t = end - r * .5 + span(.5, 2);
      } return of(B.every);
    },
    giant(t) { // slides down as it passes, the way anything that big and that fast does
      const n = pick(M.bed ? [M.bed[0], M.bed[0] - 12 + 24 * (M.bed[0] < 34)] : mood === 'dark' ? [26, 31, 24] : [26, 33, 31]), a = span(7, 10), h = span(1, 3), r = span(12, 17), end = t + a + h + r, g = gain(0), l = filter('lowpass', 140, .7, g); swell(g.gain, t, a, h, r, .46 * (TR.giantV || 1)); l.frequency.setValueAtTime(140, t); l.frequency.linearRampToValueAtTime(620, t + a + h); l.frequency.linearRampToValueAtTime(110, end); const side = random() < .5 ? -1 : 1, p = ac.createStereoPanner ? ac.createStereoPanner() : null, send = p && gain(.3, hall); if (p) { p.pan.setValueAtTime(-.8 * side, t); p.pan.linearRampToValueAtTime(.8 * side, end); g.connect(p); p.connect(mix); p.connect(send); } else g.connect(mix);
      for (const m of [n, n + 12]) for (const d of [-.0016, .0019]) { const b = ac.createBufferSource(), rate = hz(m) / 110 * (1 + d); b.buffer = buf.strings; b.loop = true; b.playbackRate.setValueAtTime(rate * 1.012, t); b.playbackRate.linearRampToValueAtTime(rate * .972, end); b.connect(l); b.start(t, random() * 20); b.stop(end + .1); }
      const w = ac.createBufferSource(), f = filter('lowpass', 90, .4), wg = gain(.6, g); w.buffer = buf.wind; w.loop = true; f.frequency.setValueAtTime(90, t); f.frequency.linearRampToValueAtTime(340, t + a + h); f.frequency.linearRampToValueAtTime(70, end); w.connect(f); f.connect(wg); w.start(t, random() * 20); w.stop(end + .1); tidy(w, g, p, send); return of(TR.giant);
    }
  };
  const first = { mood: 0, cloud: 1.5, glint: span(12, 18), bowl: span(9, 16), horn: span(20, 30), dust: span(6, 10), whale: span(9, 15), giant: span(26, 40) }, at = {}; for (const k in DO) if (k === 'mood' || (k === 'cloud' ? C : TR[k])) at[k] = t0 + first[k];
  return {
    id: TR.id,
    // line up everything that starts before this time
    plan(until) {
      const now = ac.currentTime; for (const k in at) if (at[k] < now) at[k] = now + .1 + random() * 3; // been away a while: pick up from here
      for (;;) { const k = Object.keys(at).reduce((a, b) => at[b] < at[a] ? b : a), t = at[k]; if (t >= until) return; at[k] += DO[k](t); }
    },
    // k: how fast time runs, 1 is normal. Slow it down and the music sinks with you
    time(k) { const t = ac.currentTime, b = 1 - .2 * Math.min(1, (1 - k) / .75); if (Math.abs(b - bend) < .004) return; bend = b; for (const s of live) s.playbackRate.setTargetAtTime(s.base * b, t, .16); door.frequency.setTargetAtTime(900 + 6100 * Math.max(0, (b - .8) / .2) ** 2, t, .14); },
    far(v) { far = v; }, // 0 to 1: more glass in the open rooms
    // fade away, then let go of everything
    stop(fade = 1.1) { const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(0, t, fade); for (const o of [...forever, ...live]) try { o.stop(t + fade * 6); } catch {} setTimeout(() => { for (const n of [master, door, low, mix, back, hall, ...taps.flatMap(q => [q.l, q.h])]) n.disconnect(); }, fade * 7000); }
  };
}
