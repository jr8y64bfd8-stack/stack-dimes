// Every sound is made on the spot, no audio files. The arc hiss follows your amps and arc length, pulse is heard as pulse, and each dab makes a light dip.
const VOL = { Off: 0, Low: .30, High: .80 };
export const snd = {
  level: 'Low',
  start() {                                                    // phones only allow sound after a tap, so this runs from a button
    if (this.level === 'Off') return; if (this.ac) return this.wake();
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { }      // plays along with your music, and the silent switch still mutes it
    const ac = this.ac = new A(), b = this.buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.out = ac.createGain(); this.out.gain.value = VOL[this.level]; this.out.connect(ac.destination);
    const loop = (type, f, q) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(0, Math.random()); return { g: g.gain, f: fl.frequency }; };
    this.arc = loop('bandpass', 4200, .7); this.low = loop('bandpass', 240, 1.2); this.gas = loop('highpass', 5200, .4); this.rub = loop('bandpass', 2300, 1.6);
    const o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.value = 0; o.connect(lp).connect(g).connect(this.out); o.start(); this.buzz = { g: g.gain, f: o.frequency }; this.wake();
  },
  wake() { const a = this.ac; if (a && a.state !== 'running' && !document.hidden) a.resume().catch(() => { }); },
  sleep() { const a = this.ac; if (a) a.suspend().catch(() => { }); },
  set(v) { this.level = VOL[v] === undefined ? 'Low' : v; if (this.out) this.out.gain.setTargetAtTime(VOL[this.level], this.ac.currentTime, .02); },
  hit(type, f, q, vol, len, at = 0) {                          // a short burst of filtered noise
    const ac = this.ac; if (!ac || this.level === 'Off') return; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = this.buf; fl.type = type; fl.frequency.value = f * (.95 + Math.random() * .1); fl.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(fl).connect(g).connect(this.out); s.start(t, Math.random() * 1.5, len + .05);
  },
  drop(w, run = 0) {                                                    // rod into the puddle: a small liquid plip. A big puddle sounds deeper than a small one, and no two are quite the same
    const ac = this.ac; if (!ac || this.level === 'Off') return; const t = ac.currentTime + .002, f = 640 * Math.pow(.20 / Math.max(.09, Math.min(.40, w.pw || .2)), .45) * (.95 + Math.random() * .10) * (1 + Math.min(12, run) * .02), o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(f * .68, t); o.frequency.exponentialRampToValueAtTime(f * 1.30, t + .060); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.085, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + .115); o.connect(g).connect(this.out); o.start(t); o.stop(t + .13); this.hit('bandpass', 1500, 1.1, .030, .07);
  },
  stamp(at) { this.hit('lowpass', 210, 1.2, .55, .10, at); this.hit('bandpass', 900, .8, .10, .05, at + .004); },      // the rubber stamp coming down on the work order
  page() { this.hit('bandpass', 3000, .5, .035, .13); },
  click() { this.hit('bandpass', 2400, 5, .10, .018); },
  tick(w, live) {
    const ac = this.ac; if (!ac) return; const t = ac.currentTime, v = live ? .6 : 0, I = w.on ? w.amps / 110 : 0, g = Math.max(0, w.gap - .05), hp = w.pulse && w.pulse.pps > 30, side = Math.abs(w.y - (this.y ?? w.y)) * 60; this.y = w.y;
    this.arc.g.setTargetAtTime(v * I * (.030 + g * .34), t, .03); this.arc.f.setTargetAtTime(3400 + g * 9000, t, .05); this.low.g.setTargetAtTime(v * I * (.05 + g * .2), t, .04); this.buzz.g.setTargetAtTime(hp ? v * I * .035 : 0, t, .04); if (hp) this.buzz.f.setTargetAtTime(w.pulse.pps, t, .02); this.gas.g.setTargetAtTime(v * (w.on || w.everOn && w.offT < 2.4 ? .008 : 0), t, .08);
    this.rub.g.setTargetAtTime(w.walk && w.on ? v * Math.min(.030, side * .035) : 0, t, .03);      // ceramic scuffing along while you walk it
  },
  ev(n, w) {
    if (n === 'strike' || n === 'restart') for (let i = 0; i < 5; i++) this.hit('bandpass', 2600, 3, .22, .03, i * .022); if (n === 'dab') this.drop(w); if (n === 'stuck') this.hit('bandpass', 420, 4, .5, .12); if (n === 'cold') this.hit('bandpass', 2600, 9, .4, .06); if (n === 'crack') this.hit('bandpass', 3200, 6, .35, .04);
    if (n === 'glass') { this.hit('highpass', 5200, 2, .5, .16); this.hit('bandpass', 3400, 6, .4, .05, .03); } if (n === 'dip' || n === 'glass') for (let i = 0; i < 9; i++) this.hit('bandpass', 1900, 1, .42, .06, i * .04 + Math.random() * .02); if (n === 'blow') { this.hit('lowpass', 260, 1, 1, .5); this.hit('bandpass', 1500, .7, .5, .4); }
  }
};
