// Controls, coaching, sound and the score sheet.
{
  const $ = id => document.getElementById(id), { Weld, Bot, X0, X1, layout, JOINTS } = TIG;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('dimes.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('dimes.' + k, JSON.stringify(v)); } catch { } } };
  const set = { hand: store.get('hand', 'Right'), coach: store.get('coach', true), sound: store.get('sound', 'Low'), cup: store.get('cup', 'big'), cap: store.get('cap', 'long'), fin: store.get('fin', 'black'), joint: store.get('joint', 'tee'), jt: store.get('jt', 'line'), job: store.get('job', 'line'), tech: store.get('tech', 'hand'), plan: store.get('plan', 'heart'), word: store.get('word', 'TIG'), flash: store.get('flash', null), fill: store.get('fill', 'Rod') };
  // Machine settings, in weld order. Pulse amps is the background, as a share of weld amps.
  const HZ = [.5, .6, .8, 1, 1.2, 1.5, 1.8, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 18, 20, 25, 33, 50, 75, 100, 125, 150, 200, 300, 500];
  const SEQ = { pre: ['Pre-flow', 'S', 0, 5, .1], start: ['Start amps', 'A', 10, 200, 1], up: ['Up slope', 'S', 0, 10, .1], weld: ['Weld amps', 'A', 15, 250, 1], pon: ['Pulse time on', '%', 10, 90, 1], pamp: ['Pulse amps', '%', 5, 95, 1], hz: ['Pulse frequency', 'Hz', .5, 500, 0], down: ['Down slope', 'S', 0, 10, .1], end: ['End amps', 'A', 10, 200, 1], post: ['Post-flow', 'S', 0, 20, .5] };
  const BASE = { pre: .3, start: 40, up: .5, weld: 150, pon: 50, pamp: 27, hz: 1.5, down: 2, end: 15, post: 6, pulse: false, trig: 'Pedal' };
  const PROG = [null, ['Steady DC', {}], ['Slow dimes', { pulse: true }], ['Less heat', { pulse: true, weld: 180, pon: 35, pamp: 22 }], ['High speed pulse', { pulse: true, weld: 140, pamp: 43, hz: 100 }], ['4T, 105 A', { trig: '4T', weld: 105 }], ['11 pps weave', { pulse: true, weld: 150, pon: 50, pamp: 30, hz: 11 }], ['Yours', {}], ['Yours', {}], ['Yours', {}]];
  const saved = store.get('progs', {}), load = n => ({ ...BASE, ...PROG[n][1], ...(saved[n] || {}) }); set.prog = store.get('prog', 1); set.mc = { ...load(set.prog), ...store.get('mc', {}) };
  { const o = store.get('pulse', null); if (o && !store.get('mc', null)) Object.assign(set.mc, o.use ? { pulse: true, weld: Math.round(o.peak), pamp: Math.max(5, Math.min(95, Math.round(o.base / o.peak * 100))), hz: o.pps, pon: Math.round(o.on * 100) } : {}); }   // carry over the old pulse screen
  if (!store.get('heat1', false)) { store.set('heat1', true); if (set.mc.trig === '2T') { set.mc.trig = 'Pedal'; store.set('mc', set.mc); } }      // 2T means holding the switch the whole weld, too many thumbs for a phone. Put back to the heat slider once.
  const pulseOf = (p = set.mc) => p.pulse ? { peak: p.weld, base: Math.max(5, p.weld * p.pamp / 100), pps: p.hz, on: p.pon / 100 } : null;
  if (set.sound === true) set.sound = 'Low'; if (!set.sound) set.sound = 'Off';
  const PASS = 70, best = j => store.get(j === 'line' ? 'best' : 'best.' + j, 0), open = j => j === 'line' || store.get('all', false) || best(j === 'free' ? 'weave' : 'line') >= PASS;
  if (!open(set.job)) set.job = 'line';
  const { CUPS, CAPS, FINISH, torchSVG } = TorchKit, finOpen = f => !FINISH[f].need || store.get('all', false) || best(FINISH[f].need) >= 90;
  const NEUTRAL = 0.102; let FULL = 150;
  let view, m = new Weld(set.job), bot; m.bead = new TIG.Bead(m); let lines = [], mode = 'demo', hold = 0;

  const led = t => String(t).replace(/"/g, '').replace(/ /g, '');
  const fr = v => { const n = Math.round(v * 32); if (n <= 0) return '0"'; if (n >= 32) return '1"'; let a = n, b = 32; while (a % 2 === 0) { a /= 2; b /= 2; } return `${a}/${b}"`; };

  /* ---------- sound ---------- */
  const snd = {
    start() {
      if (set.sound === 'Off') return; if (this.ac) { this.ac.resume(); return; }
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const ac = this.ac = new A();
      const b = this.buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.out = ac.createGain(); this.vol(); this.out.connect(ac.destination);
      const loop = (type, f, q) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(0, Math.random()); return { g: g.gain, f: fl.frequency }; };
      this.arc = loop('bandpass', 4200, .7); this.low = loop('bandpass', 240, 1.2); this.gas = loop('highpass', 5200, .4);
      const o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.value = 0; o.connect(lp).connect(g).connect(this.out); o.start(); this.buzz = { g: g.gain, f: o.frequency }; ac.resume();
    },
    vol() { if (this.out) this.out.gain.value = { Off: 0, Low: .30, High: .80 }[set.sound]; },
    hit(type, f, q, vol, len, at = 0) { const ac = this.ac; if (!ac || set.sound === 'Off') return; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = this.buf; fl.type = type; fl.frequency.value = f * (.95 + Math.random() * .1); fl.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(fl).connect(g).connect(this.out); s.start(t, Math.random() * 1.5, len + .05); },
    tick(w, live) { const ac = this.ac; if (!ac) return; const t = ac.currentTime, v = live ? .6 : 0, I = w.on ? w.amps / 110 : 0, g = Math.max(0, w.gap - .05); this.arc.g.setTargetAtTime(v * I * (.030 + g * .34), t, .03); this.arc.f.setTargetAtTime(3400 + g * 9000, t, .05); this.low.g.setTargetAtTime(v * I * (.05 + g * .2), t, .04); const hp = w.pulse && w.pulse.pps > 30; this.buzz.g.setTargetAtTime(hp ? v * I * .035 : 0, t, .04); if (hp) this.buzz.f.setTargetAtTime(w.pulse.pps, t, .02); this.gas.g.setTargetAtTime(v * (w.on || (w.everOn && w.offT < 2.4) ? .008 : 0), t, .08); },
    click() { if (this.ac && set.sound !== 'Off') this.hit('bandpass', 2400, 5, .10, .018); },
    ev(n) { if (n === 'strike' || n === 'restart') for (let i = 0; i < 5; i++) this.hit('bandpass', 2600, 3, .22, .03, i * .022); if (n === 'dab') this.hit('bandpass', 1500, 1.1, .12, .13); if (n === 'stuck') this.hit('bandpass', 420, 4, .5, .12); if (n === 'cold') this.hit('bandpass', 2600, 9, .4, .06); if (n === 'dip') for (let i = 0; i < 9; i++) this.hit('bandpass', 1900, 1, .42, .06, i * .04 + Math.random() * .02); if (n === 'blow') { this.hit('lowpass', 260, 1, 1, .5); this.hit('bandpass', 1500, .7, .5, .4); } }
  };

  /* ---------- controls ---------- */
  const deck = $('deck'), pad = $('pad'), nub = $('nub'), ped = $('pedal'), foot = $('foot'), dabB = $('dab'), keys = {};
  let dir = -1, pd = null, amps = 0;
  const setHand = () => { dir = set.hand === 'Right' ? -1 : 1; deck.classList.toggle('lefty', dir > 0); if (view) view.dir = dir; };
  const FH = 68;                                                 // pedal pad height, px
  const setAmps = v => { amps = Math.max(0, Math.min(FULL, v)); if (amps < 8) amps = 0; m.at = amps; const h = ped.clientHeight - FH; foot.style.bottom = FH / 2 + h * amps / FULL + 'px'; foot.firstChild.textContent = Math.round(amps) || 'Off'; ped.setAttribute('aria-valuenow', Math.round(amps)); };
  let tx = 0, ty = 0;                                            // thumb offset from where it landed, px
  const torch = (dx, dy) => { tx = dx; ty = dy; const q = Math.hypot(dx, dy), k = q ? Math.min(30, q * .5) / q : 0; nub.style.transform = `translate(${dx * k}px,${dy * k}px)`; };
  function steer() {
    const f = tx * dir, a = Math.max(0, Math.abs(f) - 6) / 60;
    if (m.kind === 'free') {                                     // push any way; quick when the arc is off so you can reposition
      const q = Math.hypot(tx, ty), p = Math.max(0, q - 7) / 60, v = (m.on ? Math.min(14, 8 * Math.pow(p, 1.25)) : Math.min(60, 42 * Math.pow(p, 1.2))) / 60;
      m.vt = q ? f / q * v : 0; m.vyt = q ? ty / q * v : 0;
    } else {
      const ipm = m.kind === 'weave' ? Math.min(7, 3.8 * Math.pow(a, 1.2)) : Math.min(12, 6.6 * Math.pow(a, 1.3)); m.vt = (f < 0 ? -Math.min(4, ipm) : ipm) / 60;
      if (m.kind === 'weave') m.yt = ty / 46 * (m.J ? m.J.swing : .2);
      if (m.walk) m.walk.step = .07 * (1 + Math.max(-.7, Math.min(1.1, (f < 0 ? f + 6 : Math.max(0, f - 6)) / 60)));
    }
    m.zt = m.kind === 'line' || m.J && !m.walk && m.kind === 'line' ? Math.max(0, Math.min(.30, NEUTRAL - Math.sign(ty) * Math.max(0, Math.abs(ty) - 5) * .0017)) : NEUTRAL + (m.J ? 0 : Math.max(0, m.Hc(m.x)) * .55);
  }
  const marks = () => { const pu = m.pulse, stepA = pu ? FULL / 4 : 25; ped.querySelectorAll('i,span').forEach(e => e.remove()); const h = ped.clientHeight - FH; for (let a = 0; a <= FULL + .01; a += stepA) { const i = document.createElement('i'); i.style.bottom = FH / 2 - 1 + h * a / FULL + 'px'; ped.prepend(i); const q = Math.round(a / stepA); if (pu ? q % 2 === 0 : a % 50 === 0) { const s = document.createElement('span'); s.textContent = !a ? 'Off' : pu ? (q === 4 ? 'Max' : '50%') : a; s.style.bottom = FH / 2 - 1 + h * a / FULL - 7 + 'px'; s.style.transform = 'none'; ped.prepend(s); } } };
  const grab = (el, down, move, up) => {
    let id = null; el.addEventListener('pointerdown', e => { if (id !== null || mode !== 'play') return; id = e.pointerId; try { el.setPointerCapture(id); } catch { } e.preventDefault(); down(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { if (e.pointerId === id) { id = null; up(e); } });
  };
  grab(pad, e => { pd = [e.clientX, e.clientY]; torch(0, 0); }, e => torch(e.clientX - pd[0], e.clientY - pd[1]), () => { pd = null; torch(0, 0); });
  let off = 0; const pv = e => { const r = ped.getBoundingClientRect(); return (r.bottom - FH / 2 - e.clientY) / (r.height - FH) * FULL; };
  grab(ped, e => { const v = pv(e); off = Math.abs(v - amps) < 24 ? amps - v : 0; setAmps(v + off); }, e => setAmps(pv(e) + off), () => { });
  grab(dabB, () => { m.dab = true; dabB.classList.add('down'); }, () => { }, () => { m.dab = false; dabB.classList.remove('down'); });
  grab($('trig'), () => { sq.down = true; sq.press = true; $('trig').classList.add('down'); snd.click(); }, () => { }, () => { sq.down = false; $('trig').classList.remove('down'); });
  for (const n of ['contextmenu', 'selectstart', 'dblclick']) deck.addEventListener(n, e => e.preventDefault());
  deck.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  const kb = (e, d) => { const k = e.key === ' ' ? 'space' : e.key.toLowerCase(); if (mode !== 'play' || !['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 's', 'space'].includes(k)) return; e.preventDefault(); keys[k] = d; if (k === 'space') { m.dab = d; dabB.classList.toggle('down', d); } if (k.startsWith('arrow')) torch(((keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0)) * 45, ((keys.arrowdown ? 1 : 0) - (keys.arrowup ? 1 : 0)) * 28); };
  addEventListener('keydown', e => { if (!e.repeat || e.key === ' ') kb(e, true); }); addEventListener('keyup', e => kb(e, false));

  /* ---------- coaching ---------- */
  const say = $('say'); let sayT = 0, sayM = '';
  const SW = { 'Ease the heat off': 'Speed up or turn it down', 'Ease the heat down to zero': 'Tap the switch to slope out', 'then slide the heat up': 'then hit the switch' };
  function tell(t, warn, force) { if (t && set.mc.trig !== 'Pedal') for (const k in SW) t = t.replace(k, SW[k]); const now = performance.now(); if (t === sayM && !force) return; if (!force && now - sayT < 650) return; sayM = t; sayT = now; if (t) say.textContent = t; say.className = t ? (warn ? 'warn' : '') : 'off'; }
  let flashT = 0;
  function coach() {
    const PW = m.pulse ? pws : m.pw, pu = m.pulse;
    if (performance.now() < flashT) return;
    const wv = m.kind === 'weave', thumb = Math.abs(tx) + Math.abs(ty) > 8;
    if (m.kind === 'free') {
      if (m.area > .10 && m.on) return tell('About to blow through. Move or back off!', true);
      if (!set.coach) return tell('');
      if (!m.on) return tell(m.nl > 20 ? '' : lines.length ? 'Line up, then slide the heat up' : 'Pick a spot, then slide the heat up');
      if (PW < .13) return tell(m.arcT - arcAt > 1 && thumb ? 'Puddle’s small. Slow down or add amps' : 'Let the puddle wet out');
      if (m.gap < .03) return tell('Piling up. Less rod', true);
      if (PW > .27) return tell('Puddle’s wide. Ease the heat off', true);
      if (m.t - m.lastDab > 2.2 && m.rod < .5) return tell('Needs filler. Tap it in'); return tell('');
    }
    if (!m.everOn) return tell(m.wash && set.mc.trig === 'Pedal' ? 'No rod this time. Slide the heat all the way up' : set.mc.trig === '2T' ? 'Hold the torch switch to strike' : set.mc.trig === '4T' ? 'Tap the torch switch to strike' : pu ? 'Slide the heat all the way up to strike' : `Slide the heat up to ${m.J ? m.J.amps : 100} A to strike`);
    if (!m.on) return tell(m.done ? '' : 'Hold still. Gas is covering the crater');
    const near = X1 - m.x;
    if (m.J ? (wv ? m.area > m.J.blow * .34 : PW > m.J.blow * .88) : wv ? m.area > .132 : PW > .292) return tell('About to blow through. Back off!', true);
    if (m.gap < .032) return tell('Too tight. You’re about to dip it', true);
    if (!set.coach) return tell('');
    const bare = m.noRod, going = m.dabs.length || bare && m.path > .2, wash = m.wash, w0 = m.bead.w0;
    if (wv && near >= .03) {
      if (PW < .14) return tell(going ? 'Puddle’s dying. Slow down or add amps' : wash ? 'Hold still. Let the old bead melt in' : 'Hold it there. Let the puddle wet out', !!going);
      if (!m.dabs.length && !bare) return tell('Puddle’s ready. Hold Filler to lay it in');
      if (bare && m.path < .05) return tell(wash ? 'It’s melted in. Rock it and move' : 'Puddle’s ready. No rod, just rock it and move');
      if (m.t - swung > 1.6) return tell(m.walk ? 'Rock the stick. Each rock walks it ahead' : 'Rock the stick up and down to weave');
      if (!bare && m.t - fed > 1.2) return tell('Keep the wire in. Hold Filler');
      if ((m.walk ? m.v : m.vt) > 4.4 / 60) return tell(m.walk ? 'Walking too fast. Slower rocks' : 'Too fast for a weave', true);
      if (near < .22) return tell('Stop mark coming up'); return tell('');
    }
    if (near < .03) return tell('At the mark. Ease the heat down to zero');
    if (m.gap > .175) return tell('Long arc. Bring the torch down', true);
    if (PW > (wash ? Math.min((m.J ? m.J.blow : .345) * .86, Math.max(.25, w0 * 1.35)) : m.J ? m.J.blow * .76 : .262)) return tell('Puddle’s wide. Ease the heat off', true);
    if (wash && near > .12 && PW < w0 * .74) return tell(going ? 'Not reaching the edges. Slow down' : 'Hold still. Let the old bead melt in', !!going);
    if (PW < (m.J ? .085 : .13)) return tell(going ? 'Puddle’s dying. Slow down or add amps' : 'Hold it there. Let the puddle wet out', !!going);
    if (bare) { if (near < .22) return tell('Stop mark coming up'); if (m.vt > 8 / 60) return tell('Too fast', true); if (m.vt < .004 && m.t - moved > 1.6) return tell(m.path < .1 ? (wash ? 'It’s melted in. Move, one steady speed' : 'Puddle’s ready. No rod, just move') : 'Keep it moving'); return tell(''); }
    if (!m.dabs.length) return tell(pu && pu.pps <= 3 ? 'Puddle’s ready. Tap Filler on the high pulse' : 'Puddle’s ready. Tap Filler and move');
    if (near < .22) return tell('Stop mark coming up');
    if (m.t - m.lastDab > 2.1) return tell('Needs filler. Tap it in');
    if (m.vt > 8 / 60) return tell('Too fast', true);
    if (m.vt < .004 && m.t - moved > 2.2) return tell('Keep it moving');
    tell('');
  }
  let pws = 0, moved = 0, fed = 0, swung = 0, nrev = 0, arcAt = 0;
  function events(live) {
    for (const e of m.events) {
      if (live) snd.ev(e.n);
      const f = (t, ms) => { if (live) { tell(t, true, true); flashT = performance.now() + ms; } };
      if (e.n === 'dip') { view.trauma = 1; view.spark(22); const gl = CUPS[set.cup].glass && !view.broke; if (gl) { view.broke = true; m.gasR = .34; if (live) snd.hit('highpass', 5200, 2, .5, .16); } f(gl ? 'Dipped it and cracked the glass' : 'Dipped the tungsten', 1500); }
      if (e.n === 'stuck') { view.trauma = .45; f('Rod’s stuck. Wait for the puddle', 1000); }
      if (e.n === 'lost') f('Lost the arc. Too far away', 1200);
      if (e.n === 'crack') { view.all(); snd.hit('bandpass', 3200, 6, .35, .04); }
      if (e.n === 'strike' || e.n === 'restart') arcAt = m.arcT;
      if (e.n === 'blow') { view.trauma = 1; view.spark(30); view.all(); f('Blew through', 2200); if (live) setAmps(0); }
    }
    m.events.length = 0;
  }

  /* ---------- score sheet ---------- */
  const hue = hot => { const t = m.bead.hue(); if (hot > 670 && t < 985) return 'Going gray'; return t < 235 ? 'Silver' : t < 345 ? 'Straw' : t < 450 ? 'Gold' : t < 535 ? 'Bronze' : t < 590 ? 'Purple' : t < 715 ? 'Blue' : t < 785 ? 'Ice blue' : t < 985 ? 'Cream' : 'Gray'; };
  function fill(num, v, rows, tip, total, more) {
    $('cut').hidden = !m.J; const sm = $('smooth'); sm.hidden = m.kind === 'free' || !!m.hole || !!more || !(m.path > .5 || m.wash); sm.textContent = m.wash ? 'Smooth again' : 'Smooth it'; sm.parentNode.classList.toggle('two', !sm.hidden);
    const j = m.wash ? 'wash' : (m.J ? 'j.' + m.joint : m.kind) + (m.bead.bare ? '.bare' : ''), was = best(j), had = { weave: open('weave'), free: open('free') };
    $('num').textContent = num; $('verdict').textContent = v;
    if (total != null && !more && total > was) store.set(j === 'line' ? 'best' : 'best.' + j, total);
    $('best').textContent = more ? 'Let it cool, then run the cap.' : total == null ? 'Screenshot it if you like it.' : total > was ? (was ? `New best. Old one was ${was}.` : 'First one in the books.') : `Best so far: ${was}`;
    $('rows').replaceChildren(...rows.map(([n, s, a, b]) => { const li = document.createElement('li'), t = document.createElement('b'), d = document.createElement('span'), e = document.createElement('em'), i = document.createElement('i'); t.textContent = n; e.textContent = a; d.append(e, b ? '  ' + b : ''); i.textContent = s > .85 ? 'Good' : s > .5 ? 'Fair' : 'Fix'; i.className = s > .85 ? '' : s > .5 ? 'f' : 'n'; li.append(t, d, i); return li; }));
    const ok = total == null || more ? null : total >= PASS && !m.hole, sp = $('stamp'); sp.hidden = ok === null; sp.textContent = ok ? 'Accepted' : 'Rejected'; sp.className = ok ? 'y' : 'n';
    $('tip').textContent = tip;
    const nu = more ? 'pass' : !had.weave && open('weave') ? 'weave' : !had.free && open('free') ? 'free' : ''; $('next').hidden = !nu; $('next').dataset.to = nu; $('next').textContent = nu === 'pass' ? (set.mc.weld < 180 ? 'Run the cap at 180 A' : 'Run the cap') : nu === 'weave' ? 'Weave and joints unlocked' : 'Free weld unlocked. Try it';
  }
  function sheet() {
    if (m.kind === 'free') return plateSheet(); if (m.wash) return washSheet();
    if (m.J) return jointSheet();
    const wv = m.kind === 'weave', r = m.bead.score(m.score()), none = r.len < .12, p = Math.round(r.part * 100);
    const v = r.hole ? 'Blew through' : none ? 'No bead' : r.part < .94 ? 'Stopped short' : r.crater < .5 ? 'Cracked the crater' : r.total >= 90 ? (m.walk ? 'Walked it clean' : wv ? 'Clean weave' : r.bare ? 'Smooth fusion' : 'Stack of dimes') : r.total >= PASS ? 'That’ll pass' : r.total >= 55 ? 'It’ll hold, but it’s ugly' : 'Grind it out';
    const tips = [
      [r.hole, 0, 'Too much heat in one spot. Turn it down as the plate soaks, and don’t park.'],
      [r.part < .94 && !r.hole, 0, `You made it ${p}% of the way. Run it to the far mark before you taper.`],
      [1, r.sDimes + .001, wv ? (r.n < 8 ? 'Not much weave in that one. Keep rocking the whole way.' : 'Weave’s uneven. Same size swing, same beat.') : r.n < 6 ? 'No dimes. Dab about once a second.' : r.mg > .125 ? 'Dabs are too far apart. Tap faster or slow your travel.' : r.mg < .055 ? 'Dabs are piled up. Tap slower or move a little faster.' : m.pulse && m.pulse.pps <= 3 ? 'Dab spacing is uneven. Dab on the high side of the pulse and let it keep the beat.' : 'Dab spacing is uneven. Pick a beat and hold it.'],
      [1, r.sWidth + .002, wv ? (r.mw > .52 ? 'Too wide. Smaller swings or less amps.' : r.mw < .36 ? (m.walk ? 'Too narrow. Rock it farther, or use a bigger cup.' : 'Too narrow. Swing wider or slow down.') : 'Edges wander. Hit the same spot on each side.') : r.mw > .26 ? 'Bead’s too wide. Less amps or more travel.' : r.mw < .18 ? 'Bead’s too narrow. More amps or slow down.' : 'Width wanders. Trim the heat as the plate warms up.'],
      [1, r.sColor + .003, wv && CUPS[set.cup].gas < .5 ? 'Grayed it out. A weave needs more gas, so try a bigger cup.' : 'Cooked it. Drop some amps and keep moving.'],
      [1, r.crater * .9 + .1, 'Crater crack. Ease the heat down over a second or so instead of snapping it off.'],
      [1, r.sFill + .004, r.mh < .03 ? 'Underfilled. Feed it more rod.' : 'Too much rod. Feed it less.'],
      [r.dips > 0, .4, view.broke ? 'You dipped it and cracked the glass, so you lost gas coverage after that.' : 'You dipped the tungsten. Keep the torch up a hair when you dab.']];
    if (r.bare) for (const t of tips) { if (!wv && t[1] === r.sDimes + .001) t[2] = r.n < 6 ? 'Not enough bead to judge. Go mark to mark.' : r.ipm > 7.5 ? 'Too fast. Let each pulse overlap the last one.' : r.ipm < 1.6 ? 'Too slow. It’s just soaking up heat.' : 'Travel speed jumps around, so the ripples do too. Hold one steady speed.'; else if (/rod|Underfilled|Dab lighter/.test(t[2]) && !/Tungsten|tungsten/.test(t[2])) t[2] = m.J ? 'Undercut at the toes. With no filler, use less amps and a tighter arc.' : t[2]; }
    const worst = tips.filter(t => t[0] && t[1] < .93).sort((a, b) => a[1] - b[1])[0], pm = r.n > 7 ? `±${Math.round(r.cv * 100)}%, want ${wv ? 20 : 15}` : 'need more';
    fill(r.total, v, [['Width', r.sWidth, none ? 'none' : fr(r.mw), wv ? '3/8 to 1/2"' : r.bare ? '5/32 to 9/32"' : '3/16 to 1/4"'], wv ? ['Weave', r.sDimes, r.n + ' swings', pm] : r.bare ? ['Travel', r.sDimes, r.ipm ? r.ipm.toFixed(1) + ' in/min' : 'none', m.pulse && r.mg > .002 ? `pulses ${(r.mg * 1000).toFixed(0)} thou apart` : pm] : ['Dimes', r.sDimes, r.n > 2 ? fr(r.mg) + ' apart' : r.n + ' dabs', pm], r.bare ? ['Filler', 1, 'None', 'fused on its own'] : ['Fill', r.sFill, none ? 'none' : (r.mh * 1000).toFixed(0) + ' thou high', wv ? '22 to 78' : '28 to 78'], ['Color', none ? 0 : r.sColor, none ? 'none' : hue(r.hot), wv ? 'gray means cooked' : 'gray means cooked'], ['Crater', none ? 0 : r.crater, r.hole ? 'Hole' : r.crater > .95 ? 'Filled' : 'Cracked', 'taper it out'], ['Tungsten', r.sTung, r.dips ? `Dipped ${r.dips}x` : r.sticks ? `Rod stuck ${r.sticks}x` : 'Clean', '']], worst ? worst[2] : 'Nothing to pick at. Run another just like it.', r.total);
  }
  // Cross section, drawn the way it sits on the bench. P = the plates, turn = the joint stands at 45 degrees in the model.
  const SECT = { butt: { P: [[[-1, 0], [0, 0], [0, -.12], [-1, -.12]], [[0, 0], [1, 0], [1, -.12], [0, -.12]]], box: [-.36, -.22, .72, .34] }, vee: { P: [[[-1, 0], [-.119, 0], [0, -.155], [0, -.1875], [-1, -.1875]], [[.119, 0], [1, 0], [1, -.1875], [0, -.1875], [0, -.155]]], box: [-.36, -.26, .72, .38] }, tee: { turn: 1, P: [[[-1, 0], [1, 0], [1, -.12], [-1, -.12]], [[-.12, 0], [0, 0], [0, 1], [-.12, 1]]], box: [-.30, -.18, .78, .58] }, lap: { turn: 1, P: [[[-1, 0], [1, 0], [1, -.12], [-1, -.12]], [[-1, 0], [0, 0], [0, .12], [-1, .12]]], box: [-.46, -.18, .86, .40] }, corner: { turn: 1, P: [[[-1, 0], [0, 0], [0, .12], [-1, .12]], [[0, 0], [.12, 0], [.12, -1], [0, -1]]], box: [-.44, -.34, .72, .62] }, edge: { P: [[[-.12, 0], [0, 0], [0, -1], [-.12, -1]], [[0, 0], [.12, 0], [.12, -1], [0, -1]]], box: [-.30, -.42, .60, .56] } };
  function sect(j, pts) {
    const q = SECT[j], [x, y, w, h] = q.box, k = Math.SQRT1_2, W = p => q.turn ? [(p[0] + p[1]) * k, (p[1] - p[0]) * k] : p, n = v => +v.toFixed(3), path = a => 'M' + a.map(p => `${n(p[0])} ${n(-p[1])}`).join('L') + 'Z';
    const bead = pts && pts.length > 3 ? path([...pts.map(p => W([p[0], p[1]])), ...pts.slice().reverse().map(p => W([p[0], p[2]]))]) : '';
    return `<svg viewBox="${x} ${-(y + h)} ${w} ${h}" aria-hidden="true">${q.P.map((p, i) => `<path d="${path(p)}" fill="${i ? '#8d9294' : '#a7acad'}" stroke="#2b2d2e" stroke-width=".006"/>`).join('')}${bead ? `<path d="${bead}" fill="none" stroke="#5f4a2a" stroke-opacity=".35" stroke-width=".05" stroke-linejoin="round"/><path d="${bead}" fill="#e6e3da" stroke="#2b2d2e" stroke-width=".007" stroke-linejoin="round"/>` : `<path d="M${n(W(q.dot || [0, .05])[0])} ${n(-W(q.dot || [0, .05])[1])}h0" stroke="#e2541c" stroke-width="${n(h * .13)}" stroke-linecap="round"/>`}</svg>`;
  }
  function etch() { const J = m.J; $('cut').innerHTML = sect(m.joint, m.section((X0 + Math.min(X1, m.x)) / 2)); const cap = document.createElement('p'); cap.textContent = `Cut and etched at mid-bead.\n${J.name}, ${J.note}.`; $('cut').append(cap); }
  function washSheet() {                                          // smoothing pass: did it all melt back in, and did the ripples come down
    const r = m.bead.scoreWash(), wv = m.kind === 'weave', thou = v => Math.round(v * 1000), none = r.cover < .03, short = r.part < .94 && r.cover > r.part * .6, pm = r.n > 7 ? `±${Math.round(r.cv * 100)}%, want ${wv ? 20 : 15}` : 'need more';
    const tips = [[r.hole, 0, 'Too much heat in one spot. There’s no rod going in to cool it, so keep moving.'], [short && !r.hole, 0, `You made it ${Math.round(r.part * 100)}% of the way. Start on the first mark and run it to the far one.`], [1, r.sCover, 'The puddle didn’t reach the edges, so the old toes still show. Slow down or add heat.'],
      [1, r.sRip + .002, 'Ripples are still standing. Let each pulse melt all the way in before you step ahead.'], [1, r.sDimes + .001, wv ? 'Weave’s uneven. Same size swing, same beat.' : r.ipm > 7.5 ? 'Too fast. Let each pulse overlap the last one.' : 'Travel speed jumps around, so the rings do too. Hold one steady speed.'], [1, r.sColor + .003, 'Cooked it. Move a little faster or ease the heat off.'], [1, r.crater * .9 + .1, 'Crater crack. Ease the heat down over a second or so.'], [r.dips > 0, .4, 'You dipped the tungsten. The old bead stands up, so hold the torch a hair higher.']];
    const w = tips.filter(t => t[0] && t[1] < .93).sort((a, b) => a[1] - b[1])[0]; if (m.J) etch();
    fill(r.total, r.hole ? 'Blew through' : none ? 'Never melted in' : short ? 'Stopped short' : r.crater < .5 ? 'Cracked the crater' : r.total >= 90 ? 'Smooth as glass' : r.total >= PASS ? 'Cleaned it up' : 'Not smooth yet', [['Covered', r.sCover, Math.round(r.cover * 100) + '%', 'of the old bead'], ['Ripples', none ? 0 : r.sRip, thou(r.tall) + ' thou tall', r.was > r.tall + .001 ? 'was ' + thou(r.was) : 'want 6 or less'], wv ? ['Weave', r.sDimes, r.n + ' swings', pm] : ['Travel', r.sDimes, r.ipm ? r.ipm.toFixed(1) + ' in/min' : 'none', r.mg > .002 ? `pulses ${thou(r.mg)} thou apart` : pm], ['Color', none ? 0 : r.sColor, none ? 'none' : hue(r.hot), 'gray means cooked'], ['Crater', none ? 0 : r.crater, r.hole ? 'Hole' : r.crater > .95 ? 'Filled' : 'Cracked', 'taper it out'], ['Tungsten', r.sTung, r.dips ? `Dipped ${r.dips}x` : 'Clean', '']], w ? w[2] : 'Laid right back down. That’s how you want it.', r.total);
  }
  function jointSheet() {
    const r = m.bead.score(m.scoreJoint()), J = m.J, wv = m.kind === 'weave', none = r.len < .12, p = Math.round(r.part * 100), thou = v => Math.round(v * 1000), fil = J.kind === 'fillet', noun = fil ? 'leg' : 'bead';
    const v = r.hole ? 'Blew through' : none ? 'No bead' : r.part < .94 ? 'Stopped short' : r.more ? 'Root’s in' : r.crater < .5 ? 'Cracked the crater' : r.sRoot < .5 ? 'Didn’t fuse the root' : r.total >= 90 ? (m.walk ? 'Walked it clean' : wv ? 'Clean weave' : r.bare ? 'Smooth fusion' : 'Stack of dimes') : r.total >= PASS ? 'That’ll pass' : r.total >= 55 ? 'It’ll hold, but it’s ugly' : 'Grind it out';
    const [s0, s1] = J.spec.size, conv = r.over && r.sProf <= .85 ? 'Overfed' : r.sProf <= .85 && r.prof > J.spec.prof[1] ? 'Humped' : r.sProf <= .85 && r.prof < J.spec.prof[0] ? (fil ? 'Hollow' : 'Low') : fil ? (r.prof > .015 ? 'Slight crown' : r.prof < -.012 ? 'Slightly hollow' : 'Flat') : r.bare ? 'Flat' : 'Good crown', und = r.cut > (r.bare ? .019 : .011);
    const tips = [[r.hole, 0, 'Too much heat in one spot. Back off the amps as the joint soaks, and don’t park.'], [r.part < .94 && !r.hole, 0, `You made it ${p}% of the way. Run it to the far mark before you stop.`],
      [1, r.sRoot - .02, 'The root didn’t fuse. Keep the arc tight, aim it into the corner, and wait for both sides to wet in before you dab.'], [1, r.sDimes + .001, wv ? (r.n < 8 ? 'Not much weave in that one. Keep rocking the whole way.' : 'Weave’s uneven. Same size swing, same beat.') : r.n < 6 ? 'No dimes. Dab about once a second.' : r.mg > .13 ? 'Dabs are too far apart. Tap faster or slow your travel.' : r.mg < .05 ? 'Dabs are piled up. Tap slower or move a little faster.' : 'Dab spacing is uneven. Pick a beat and hold it.'],
      [1, r.sSize + .002, r.size > s1 ? `The ${noun} is too big. Less amps or more travel.` : r.size < s0 ? `The ${noun} is too small. More amps or slow down.` : `The ${noun} size wanders. Keep a steady speed.`], [1, r.sProf + .003, und ? 'Undercut at the toes. Less amps, tighter arc, or a little more rod.' : r.over || r.prof > J.spec.prof[1] ? 'Too much rod for the heat. Dab lighter or add amps.' : 'Not enough rod. Feed it more.'],
      [1, r.sColor + .004, 'Cooked it. Drop some amps, speed up, or run a bigger cup.'], [1, r.crater * .9 + .1, 'Crater crack. Slope the amps down over a second or so instead of snapping it off.'], [r.dips > 0, .4, 'You dipped the tungsten. Keep the torch up a hair when you dab.']];
    if (r.bare) for (const t of tips) { if (!wv && t[1] === r.sDimes + .001) t[2] = r.n < 6 ? 'Not enough bead to judge. Go mark to mark.' : r.ipm > 7.5 ? 'Too fast. Let each pulse overlap the last one.' : r.ipm < 1.6 ? 'Too slow. It’s just soaking up heat.' : 'Travel speed jumps around, so the ripples do too. Hold one steady speed.'; else if (/rod|Underfilled|Dab lighter/.test(t[2]) && !/Tungsten|tungsten/.test(t[2])) t[2] = m.J ? 'Undercut at the toes. With no filler, use less amps and a tighter arc.' : t[2]; }
    const worst = tips.filter(t => t[0] && t[1] < .93).sort((a, b) => a[1] - b[1])[0], pm = r.n > 7 ? `±${Math.round(r.cv * 100)}%, want ${wv ? 20 : 15}` : 'need more';
    const rows = [fil ? ['Legs', r.sSize, none ? 'none' : `${fr(r.l1)} x ${fr(r.l2)}`, `${fr(s0)} to ${fr(s1)}`] : ['Width', r.sSize, none ? 'none' : fr(r.size), `${fr(s0)} to ${fr(s1)}`], wv ? ['Weave', r.sDimes, r.n + ' swings', pm] : r.bare ? ['Travel', r.sDimes, r.ipm ? r.ipm.toFixed(1) + ' in/min' : 'none', m.pulse && r.mg > .002 ? `pulses ${(r.mg * 1000).toFixed(0)} thou apart` : pm] : ['Dimes', r.sDimes, r.n > 2 ? fr(r.mg) + ' apart' : r.n + ' dabs', pm], ['Profile', r.sProf, none ? 'none' : und ? 'Undercut' : conv, und ? thou(r.cut) + ' thou deep' : ''], ['Root', r.sRoot, Math.round(r.root * 100) + '%', 'fused'], ['Color', none ? 0 : r.sColor, none ? 'none' : hue(r.hot), wv ? 'gray means cooked' : 'gray means cooked'], ['Crater', none ? 0 : r.crater, r.hole ? 'Hole' : r.crater > .95 ? 'Filled' : 'Cracked', ''], ['Tungsten', r.sTung, r.dips ? `Dipped ${r.dips}x` : r.sticks ? `Rod stuck ${r.sticks}x` : 'Clean', '']];
    if (r.more) for (const k of ['Profile', 'Width']) rows.splice(rows.findIndex(q => q[0] === k), 1);
    etch();
    fill(r.more ? 'P' + r.pass : r.total, v, rows, r.more ? 'That’s the root. The groove still needs metal, so run a wider cap over it with more heat.' : worst ? worst[2] : 'Nothing to pick at. Run another just like it.', r.total, r.more);
  }
  function plateSheet() {
    const r = m.trace(lines), pct = v => Math.round(v * 100) + '%', has = lines.length > 0, n = r.total;
    const rows = [['Welded', Math.min(1, r.inches / 4), r.inches.toFixed(1) + '"', r.dabs + (r.dabs === 1 ? ' dab' : ' dabs')], ['Color', r.inches ? r.sColor : 0, r.inches ? hue(r.hot) : 'none', ''], ['Craters', r.cracks ? .3 : 1, r.cracks ? r.cracks + ' cracked' : 'Clean', r.cracks ? 'taper each one' : ''], ['Tungsten', r.dips ? .4 : 1, r.dips ? `Dipped ${r.dips}x` : 'Clean', '']];
    if (has) rows.unshift(['Traced', r.cov, pct(r.cov), 'of the chalk'], ['Stray', Math.max(0, 1 - r.off * 2.5), pct(r.off), 'landed off it']);
    if (r.holes) rows.push(['Holes', 0, String(r.holes), 'blown through']);
    fill(has ? n : r.inches.toFixed(0) + '"', !has ? 'Plate done' : n >= 90 ? 'Right on the line' : n >= 70 ? 'Reads clean' : n >= 45 ? 'Getting there' : 'Rough one', rows, r.holes ? 'Blew through. Corners soak up heat, so turn the heat down or keep moving.' : !has ? 'Pick a shape or a word in setup if you want chalk to follow.' : r.cov < .9 ? 'You missed some line. Start each stroke right on the chalk and run it to the end.' : r.off > .1 ? 'Wandering off the line. Slow down in the corners.' : 'Good trace. Try a longer word.', has ? n : null);
  }

  /* ---------- flow ---------- */
  const PAD = { line: ['Long arc', 'Tight arc', 'Travel'], weave: ['Swing', 'Swing', 'Travel'], free: ['Push any way', 'Arc holds itself', ''] };
  let panel = ''; const looks = () => { $('look').textContent = view.close ? 'Whole weld' : 'Close up'; };
  function show(s) {
    mode = s; if (s !== 'demo') panel = ''; $('start').hidden = s !== 'demo' || !!panel; $('gear').hidden = panel !== 'gear'; $('mach').hidden = panel !== 'mach'; $('app').classList.toggle('m', panel === 'mach'); $('end').hidden = s !== 'end'; deck.hidden = s !== 'play'; $('read').hidden = s !== 'play'; $('fin').hidden = s !== 'play' || m.kind !== 'free'; $('look').hidden = s !== 'end'; if (s !== 'demo') { view.close = true; looks(); } if (s === 'end') { m.bead.polish(); view.all(); }
    view.roam = s === 'demo' ? 4.2 : 2.3; view.size();
    if (s === 'play') { const pc = m.wash || set.mc; FULL = m.wash ? pc.weld : m.pass > 1 ? Math.max(set.mc.weld, 180) : set.mc.weld; if (m.pass > 1 && !m.wash && m.pulse) m.pulse = pulseOf({ ...set.mc, weld: FULL }); $('rA').lastChild.textContent = m.pulse ? `pulse ${fmt('hz', pc.hz)} Hz` : 'amps'; ped.setAttribute('aria-valuemax', FULL); const tg = set.mc.trig !== 'Pedal'; $('pedal').hidden = tg; $('trig').hidden = !tg; $('trigT').textContent = set.mc.trig === '2T' ? 'hold to weld' : 'tap on / off'; sq.st = 0; sq.down = false; const t = m.walk ? ['Rock', 'Rock', 'Step'] : PAD[m.kind]; $('pU').textContent = t[0]; $('pD').textContent = t[1]; $('pF').textContent = t[2]; $('pF').hidden = !t[2]; dabB.hidden = !!m.noRod; $('dabT').textContent = m.kind === 'weave' ? 'hold to feed' : 'tap to add'; pad.classList.toggle('side', m.kind !== 'free'); marks(); setAmps(0); torch(0, 0); m.dab = false; }
  }
  const press = (sel, key, v) => document.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === v));
  const canWalk = (c = set.cup, j = JOINTS[set.joint]) => j.walk && (CUPS[c].walk || (c === 'std' && j.cup6));      // a #6 only walks where the joint cradles it
  function gear() {                                               // torch setup: cup, back cap, color
    if (!CUPS[set.cup]) set.cup = 'big'; if (!CAPS[set.cap]) set.cap = 'long'; if (!FINISH[set.fin] || !finOpen(set.fin)) set.fin = 'black';
    if (!CUPS[set.cup].walk && set.tech === 'walk') { set.tech = 'hand'; store.set('tech', 'hand'); if (set.job === 'weave') setTimeout(demo); }
    if (set.jt === 'walk' && !canWalk()) { set.jt = 'weave'; store.set('jt', 'weave'); if (set.job === 'joint') setTimeout(demo); }
    for (const k of ['cup', 'cap', 'fin']) store.set(k, set[k]);
    Object.assign(view, { cup: set.cup, cap: set.cap, fin: set.fin, broke: false }); m.gasR = CUPS[set.cup].gas;
    const C = CUPS[set.cup]; const pic = (w, h, crop, cup = set.cup) => Torch3D.ok ? `<img alt="" src="${Torch3D.shot(cup, crop ? 'button' : set.cap, FINISH[crop ? 'black' : set.fin].c, w, h, crop)}">` : torchSVG(cup, set.cap, set.fin, crop);
    $('tArt').innerHTML = pic(520, 260); $('gArt').innerHTML = pic(640, 330);
    $('tName').textContent = C.name; $('tNote').textContent = `${CAPS[set.cap].name} cap, ${FINISH[set.fin].name.toLowerCase()}`; $('gName').textContent = C.name; $('gNote').textContent = C.note;
    press('#cups button', 'cup', set.cup); press('#caps button', 'cap', set.cap);
    document.querySelectorAll('#fins button').forEach(b => { const f = b.dataset.fin, o = finOpen(f); b.setAttribute('aria-pressed', f === set.fin); b.disabled = !o; b.lastChild.textContent = o ? FINISH[f].name : `90+ ${FINISH[f].need === 'line' ? 'straight' : 'weave'}`; });
  }
  /* ---------- machine ---------- */
  let par = 'weld'; const fmt = (k, v) => SEQ[k][4] && SEQ[k][4] < 1 ? v.toFixed(1) : k === 'hz' && v < 10 && v % 1 ? v.toFixed(1) : String(Math.round(v));
  function turn(n) {
    const p = set.mc, [, , lo, hi, st] = SEQ[par]; if (par === 'hz') { let i = HZ.findIndex(q => q >= p.hz); if (i < 0) i = HZ.length - 1; p.hz = HZ[Math.max(0, Math.min(HZ.length - 1, i + n))]; } else p[par] = +Math.max(lo, Math.min(hi, p[par] + n * st)).toFixed(2);
    mach();
  }
  const order = () => Object.keys(SEQ).filter(k => set.mc.pulse || !['pon', 'pamp', 'hz'].includes(k));
  function mach() {
    const p = set.mc; store.set('mc', p); store.set('prog', set.prog); m.pulse = pulseOf(); m.post = p.post; if (!order().includes(par)) par = 'weld';
    const [name, unit, lo, hi] = SEQ[par]; $('dig').textContent = fmt(par, p[par]); $('dName').textContent = name; document.querySelectorAll('#units span').forEach(e => e.classList.toggle('lit', e.textContent === unit));
    press('#seq [data-p]', 'p', par); document.querySelectorAll('#seq .pu').forEach(e => { e.disabled = !p.pulse; }); $('seq').classList.toggle('nopulse', !p.pulse);
    for (const [id, v] of [['tr', p.trig], ['pl', p.pulse ? 'On' : 'Off']]) document.querySelectorAll(`#${id} span`).forEach(e => e.classList.toggle('lit', e.textContent === v));
    $('pNo').textContent = set.prog; const same = JSON.stringify(load(set.prog)) === JSON.stringify({ ...load(set.prog), ...p }); $('pName').textContent = saved[set.prog] ? 'Program ' + set.prog + (same ? '' : ', changed') : PROG[set.prog][0] + (same ? '' : ', changed');
    const avg = Math.round(p.pulse ? p.weld * p.pon / 100 + p.weld * p.pamp / 100 * (1 - p.pon / 100) : p.weld), hint = { pre: 'Gas before the arc lights.', start: p.trig === 'Pedal' ? 'Only used in 2T and 4T.' : 'Where the arc starts.', up: p.trig === 'Pedal' ? 'Only used in 2T and 4T.' : 'Climb from start amps to weld amps.', weld: p.trig === 'Pedal' ? 'Top of the heat slider.' : 'Holds here until you stop.', pon: 'Share of each pulse at weld amps.', pamp: `Background, ${Math.round(p.weld * p.pamp / 100)} A. Averages ${avg} A.`, hz: p.hz > 3 && p.hz <= 30 && set.flash === 'Real' ? '\u26a0 Fast flashing at this speed.' : p.hz <= 33 ? 'Every pulse leaves a ripple.' : 'Tightens the arc. Too fast to see.', down: p.trig === 'Pedal' ? 'Only used in 2T and 4T.' : 'Fills the crater on the way out.', end: p.trig === 'Pedal' ? 'Only used in 2T and 4T.' : 'Where the slope stops.', post: 'Keeps gas on the crater.' }[par]; $('dHint').textContent = hint;
    const kn = $('knob'); kn.setAttribute('aria-label', name); kn.setAttribute('aria-valuemin', lo); kn.setAttribute('aria-valuemax', hi); kn.setAttribute('aria-valuenow', p[par]);
    const y = a => 50 - 42 * a / 250; $('mWave').setAttribute('d', `M2 52H14V${y(p.start)}H24L40 ${y(p.weld)}` + (p.pulse ? [0, 1, 2, 3].map(i => { const x = 40 + i * 18; return `H${x + 18 * p.pon / 100}V${y(p.weld * p.pamp / 100)}H${x + 18}V${y(p.weld)}`; }).join('') : 'H112') + `L128 ${y(p.end)}H136V52H148`);
    $('mName').textContent = p.pulse ? `${p.weld} A, ${p.pamp}% pulse` : `${p.weld} A steady`; $('mNote').textContent = p.pulse ? `${fmt('hz', p.hz)} Hz, ${p.pon}% on, ${p.trig}` : p.trig === 'Pedal' ? 'Heat slider' : p.trig + ' torch switch';
  }
  // 2T and 4T run the whole sequence off the torch switch
  const sq = { st: 0, t: 0, down: false, up: false, a: 0, from: 0 };
  function seqAmps(dt) {
    const p = set.mc; sq.t += dt; const go = s => { sq.st = s; sq.t = 0; sq.from = sq.a; };
    if (p.trig === 'Pedal') { if (amps < 8) { sq.t = 0; return 0; } return m.on || sq.t >= p.pre ? amps : 0; }
    const four = p.trig === '4T';
    if (m.done && sq.st) go(0);
    if (sq.st === 0) { sq.a = 0; if (sq.press) { sq.rel = false; go(1); } }
    else if (sq.st === 1) { if (!four && !sq.down) go(0); else if (sq.t >= p.pre) { sq.a = p.start; go(2); } }
    else if (sq.st === 2) { sq.a = p.start; if (four ? !sq.down : sq.t > .15) go(3); }
    else if (sq.st === 3) { const f = p.up ? Math.min(1, sq.t / p.up) : 1; sq.a = p.start + (FULL - p.start) * f; if (f >= 1) go(4); }
    else if (sq.st === 4) sq.a = FULL;
    if ((sq.st === 3 || sq.st === 4) && (four ? sq.press && sq.t > 0 : !sq.down)) go(5);
    else if (sq.st === 5) { const f = p.down ? Math.min(1, sq.t / p.down) : 1; sq.a = sq.from + (p.end - sq.from) * f; if (f >= 1) go(6); }
    else if (sq.st === 6) { sq.a = p.end; if (four ? !sq.down : sq.t > .15) { sq.a = 0; go(0); } }
    sq.press = false; return sq.a;
  }
  function fresh() {
    const kind = set.job === 'joint' ? (set.jt === 'line' ? 'line' : 'weave') : set.job, jt = set.job === 'joint' ? set.joint : '';
    if (m.kind === kind && m.joint === jt) m.reset(); else m = new Weld(kind, jt); m.gasR = CUPS[set.cup].gas; view.broke = false; m.pulse = pulseOf(); m.post = set.mc.post; m.pass = 1; m.wash = null; m.noRod = set.fill === 'None' && m.kind !== 'free';
    m.walk = m.kind === 'weave' && (m.J ? set.jt : set.tech) === 'walk' ? { step: .07, swing: .11 + CUPS[set.cup].prof[0][1] * .25 } : null;
    const Y = m.YC, tick = x => [[x, Y - .3], [x, Y + .3]]; let mk = [tick(X0), tick(X1)];
    if (m.J) { lines = []; mk = [[[X0, Y - .24], [X0, Y + .24]], [[X1, Y - .24], [X1, Y + .24]]]; } else if (m.kind === 'line') lines = [[[X0, Y], [X1, Y]]]; else if (m.kind === 'weave') lines = [[[X0, Y - .22], [X1, Y - .22]], [[X0, Y + .22], [X1, Y + .22]]];
    else { mk = []; lines = layout(set.plan, set.word).map(l => l.map(p => [dir < 0 ? m.L - p[0] : p[0], p[1]])); const s = lines[0] ? lines[0][0] : [m.L / 2, Y]; m.x = m.ax = m.mx = s[0]; m.y = m.ay = m.my = m.frontY = s[1]; m.front = m.x + .03; }
    m.bead = new TIG.Bead(m); view.plate(m, lines, mk); view.zoom = mode === 'end' ? 1 : 0; view.sparks.length = 0; pws = moved = fed = swung = nrev = arcAt = hold = flashT = 0; tell('', false, true);
  }
  function play() { snd.start(); fresh(); show('play'); }
  // Back over the same bead with a slow pulse and no rod. Keeps your own Hz, time on and background if they're already slow, and sets the
  // top of the heat slider so the average lands right for the joint.
  function smooth() {
    const p = set.mc, own = p.pulse && p.hz >= .8 && p.hz <= 4, q = own ? { ...p } : { ...p, pulse: true, hz: 1.5, pon: 50, pamp: 30 }, on = q.pon / 100, want = (m.J ? m.J.amps : 100) * (m.kind === 'weave' ? 1.12 : 1.05); q.weld = Math.min(250, Math.round(want / (on + q.pamp / 100 * (1 - on)) / 5) * 5);
    m.bead.wash(); m.wash = q; m.noRod = true; m.pulse = pulseOf(q); view.all(); view.zoom = 1; view.follow = undefined; pws = moved = fed = swung = nrev = arcAt = hold = flashT = 0; snd.start(); tell('', false, true); show('play');
  }
  function demo() { fresh(); const nf = m.noRod ? { pitch: 0 } : {}; bot = new Bot(m.J ? (m.kind === 'weave' ? { ...nf, joint: m.joint, amps: m.J.amps, ipm: 3.2, hz: 1.2 } : { ...nf, joint: m.joint, amps: m.J.amps, jitter: .08 }) : m.kind === 'weave' ? { ...nf, amps: 112, ipm: 2.4, hz: .55, swing: .17 } : m.kind === 'free' ? { lines, ipm: 9, pitch: .11, width: .2 } : { ...nf, jitter: 0.08 }); show('demo'); }
  function setJob(j) { if (!open(j)) return; set.job = j; store.set('job', j); picks(); demo(); }
  function picks() {
    const need = { weave: `${PASS}+ on bead`, joint: `${PASS}+ on bead`, free: `${PASS}+ on weave` };
    document.querySelectorAll('#joints button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.joint === set.joint); b.lastChild.textContent = best('j.' + b.dataset.joint) ? 'Best ' + best('j.' + b.dataset.joint) : `${JOINTS[b.dataset.joint].amps} A`; }); press('#jtech button', 'jt', set.jt); $('jtT').textContent = `${JOINTS[set.joint].name}: ${JOINTS[set.joint].note}. Start near ${JOINTS[set.joint].amps} A.`;
    document.querySelectorAll('#jobs button').forEach(b => { const j = b.dataset.job, o = open(j); b.setAttribute('aria-pressed', j === set.job); b.disabled = !o; b.lastChild.textContent = o ? (j !== 'joint' && best(j) ? 'Best ' + best(j) : j === 'joint' ? '6 kinds' : 'Open') : need[j]; });
    document.querySelectorAll('[data-for]').forEach(e => e.hidden = e.dataset.for !== set.job); document.querySelectorAll('#plans button').forEach(b => b.setAttribute('aria-pressed', b.dataset.plan === set.plan)); $('fills').hidden = set.job === 'free'; press('#fills button', 'fill', set.fill); press('#tech button', 'tech', set.tech); $('techT').textContent = set.tech === 'walk' ? 'The cup rides on the plate. Rock it and it steps ahead on its own.' : 'You steer it and swing it yourself.'; $('word').hidden = set.plan !== 'word'; $('all').hidden = store.get('all', false) || (open('weave') && open('free'));
  }
  const labels = () => { $('oHand').lastChild.textContent = set.hand; $('oCoach').lastChild.textContent = set.coach ? 'On' : 'Off'; $('oSound').lastChild.textContent = set.sound; $('oFlash').lastChild.textContent = set.flash === 'Real' ? 'Real' : 'Soft'; if (view) view.flash = set.flash || 'Soft'; };
  $('go').onclick = $('again').onclick = play; $('smooth').onclick = smooth; $('menu').onclick = () => { picks(); demo(); };
  $('next').onclick = () => { const j = $('next').dataset.to; if (j === 'pass') { m.nextPass(); m.gasR = CUPS[set.cup].gas; view.all(); view.zoom = 1; view.follow = undefined; pws = moved = fed = swung = nrev = arcAt = hold = flashT = 0; show('play'); return; } if (j) { set.job = j; store.set('job', j); } picks(); demo(); };
  document.querySelectorAll('#jobs button').forEach(b => b.onclick = () => setJob(b.dataset.job));
  document.querySelectorAll('#plans button').forEach(b => b.onclick = () => { set.plan = b.dataset.plan; store.set('plan', set.plan); picks(); demo(); });
  $('word').value = set.word; let wt; $('word').oninput = () => { clearTimeout(wt); wt = setTimeout(() => { set.word = $('word').value; store.set('word', set.word); if (mode === 'demo') demo(); }, 500); };
  $('all').onclick = () => { store.set('all', true); picks(); gear(); };
  const setFlash = v => { set.flash = v; store.set('flash', v); $('warn').hidden = true; labels(); mach(); }; $('wSoft').onclick = () => setFlash('Soft'); $('wReal').onclick = () => setFlash('Real');
  $('oFlash').onclick = () => { if (set.flash === 'Real') setFlash('Soft'); else { $('warn').hidden = false; $('wSoft').focus(); } };
  document.querySelectorAll('#fills button').forEach(b => b.onclick = () => { set.fill = b.dataset.fill; store.set('fill', set.fill); picks(); demo(); });
  $('look').onclick = () => { view.close = !view.close; looks(); };
  { const st = $('stage'); let id = null, lx = 0; st.addEventListener('pointerdown', e => { if (mode !== 'end' || e.target.closest('button')) return; id = e.pointerId; lx = e.clientX; view.held = true; try { st.setPointerCapture(id); } catch { } });
    st.addEventListener('pointermove', e => { if (e.pointerId !== id) return; view.pan -= (e.clientX - lx) * view.dir / view.S; lx = e.clientX; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(n, e => { if (e.pointerId === id) { id = null; view.held = false; } }); }
  $('fin').onclick = () => { setAmps(0); m.at = 0; m.vt = m.vyt = 0; m.done = true; m.offT = Math.max(m.offT, m.nl ? 0 : 3); };
  const tile = (attr, v, html, label) => `<button class="${attr === 'cup' ? 'plate' : 'key one'}" type="button" data-${attr}="${v}">${html}<span>${label}</span></button>`;
  $('cups').innerHTML = Object.keys(CUPS).map(k => tile('cup', k, Torch3D.ok ? `<img alt="" src="${Torch3D.shot(k, 'button', FINISH.black.c, 390, 270, true)}">` : torchSVG(k, 'long', 'black', true), CUPS[k].name)).join('');
  $('caps').innerHTML = Object.keys(CAPS).map(k => tile('cap', k, '', CAPS[k].name)).join('');
  $('fins').innerHTML = Object.keys(FINISH).map(k => tile('fin', k, `<i style="background:${FINISH[k].c.length > 1 ? `linear-gradient(100deg,${FINISH[k].c.join(',')})` : FINISH[k].c[0]}"></i>`, FINISH[k].name)).join('');
  for (const k of ['cup', 'cap', 'fin']) document.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => { set[k] = b.dataset[k]; gear(); });
  const pane = p => { panel = p; show('demo'); (p ? $(p) : $('start')).scrollTop = 0; };
  $('joints').innerHTML = Object.keys(JOINTS).map(k => `<button class="plate" type="button" data-joint="${k}">${sect(k)}<b>${JOINTS[k].name}</b><span></span></button>`).join('');
  document.querySelectorAll('#joints button').forEach(b => b.onclick = () => { set.joint = b.dataset.joint; store.set('joint', set.joint); if (set.jt === 'walk' && !canWalk()) { set.jt = 'line'; store.set('jt', 'line'); } picks(); demo(); });
  document.querySelectorAll('#jtech button').forEach(b => b.onclick = () => { const w = b.dataset.jt; let say2 = ''; if (w === 'walk' && !JOINTS[set.joint].walk) say2 = 'There’s nothing for the cup to ride on here. Run it as a stringer or a weave.'; else { set.jt = w; if (w === 'walk' && !canWalk()) { say2 = `Swapped your ${CUPS[set.cup].name} for the #10 lava. ${CUPS[set.cup].glass ? 'Glass isn’t for walking.' : 'This joint needs a #8 or bigger.'}`; set.cup = 'lava'; } store.set('jt', set.jt); gear(); } picks(); if (say2) $('jtT').textContent = say2; demo(); });
  document.querySelectorAll('#tech button').forEach(b => b.onclick = () => { set.tech = b.dataset.tech; let sw = ''; if (set.tech === 'walk' && !CUPS[set.cup].walk) { sw = CUPS[set.cup].name; set.cup = 'lava'; } store.set('tech', set.tech); gear(); picks(); if (sw) $('techT').textContent = `Swapped your ${sw} for the #10 lava. On flat plate you need a ceramic cup, #8 or bigger.`; demo(); });
  $('tTorch').onclick = () => pane('gear'); $('tMach').onclick = () => pane('mach'); $('gDone').onclick = $('mDone').onclick = () => pane('');
  const bump = f => () => { f(); snd.click(); mach(); };
  $('tr').onclick = () => { set.mc.trig = { 'Pedal': '4T', '4T': '2T', '2T': 'Pedal' }[set.mc.trig]; snd.click(); mach(); $('dHint').textContent = { Pedal: 'Heat slider. It stays where you leave it.', '4T': 'Tap on, tap off. Nothing to hold.', '2T': 'You hold the switch the whole weld.' }[set.mc.trig]; }; $('pl').onclick = () => { set.mc.pulse = !set.mc.pulse; if (set.mc.pulse) par = 'pamp'; snd.click(); mach(); demo(); };
  $('sel').onclick = bump(() => { const o = order(); par = o[(o.indexOf(par) + 1) % o.length]; }); document.querySelectorAll('#seq [data-p]').forEach(b => b.onclick = bump(() => { par = b.dataset.p; }));
  $('purge').onclick = () => { snd.start(); snd.hit('highpass', 5200, .4, .10, 2.2); };
  { const b = $('prog'); let t, held; b.addEventListener('pointerdown', () => { held = false; clearTimeout(t); t = setTimeout(() => { held = true; saved[set.prog] = { ...set.mc }; store.set('progs', saved); snd.click(); mach(); $('pName').textContent = 'Saved to ' + set.prog; }, 1500); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => clearTimeout(t)); b.addEventListener('click', () => { if (held) { held = false; return; } set.prog = set.prog % 9 + 1; set.mc = load(set.prog); snd.click(); mach(); }); b.addEventListener('contextmenu', e => e.preventDefault()); }
  { const kn = $('knob'); let id = null, last = 0, sum = 0, rot = 0; const ang = e => { const r = kn.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    kn.addEventListener('pointerdown', e => { id = e.pointerId; try { kn.setPointerCapture(id); } catch { } last = ang(e); sum = 0; e.preventDefault(); });
    kn.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const a = ang(e); let d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = a; rot += d; sum += d; kn.firstChild.style.transform = `rotate(${rot}deg)`; const st = par === 'hz' ? 22 : 9; while (Math.abs(sum) >= st) { const s = Math.sign(sum); sum -= s * st; turn(s); snd.click(); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) kn.addEventListener(n, e => { if (e.pointerId === id) id = null; });
    kn.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    const nudge = s => { turn(s); rot += s * 9; kn.firstChild.style.transform = `rotate(${rot}deg)`; snd.click(); };
    kn.addEventListener('keydown', e => { const s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); nudge(s); } });
    for (const [b, s] of [['up', 1], ['dn', -1]]) { let t; const stop = () => { clearTimeout(t); clearInterval(t); }; $(b).addEventListener('pointerdown', () => { nudge(s); stop(); t = setTimeout(() => { t = setInterval(() => nudge(s), 55); }, 380); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) $(b).addEventListener(n, stop); $(b).addEventListener('click', e => { if (!e.detail) nudge(s); }); } }
  $('oHand').onclick = () => { set.hand = set.hand === 'Right' ? 'Left' : 'Right'; store.set('hand', set.hand); setHand(); labels(); if (set.job === 'free') demo(); };
  $('oCoach').onclick = () => { set.coach = !set.coach; store.set('coach', set.coach); labels(); };
  $('oSound').onclick = () => { set.sound = { Low: 'High', High: 'Off', Off: 'Low' }[set.sound]; store.set('sound', set.sound); snd.vol(); labels(); };

  const el = { A: $('rA'), V: $('rV'), G: $('rG'), P: $('rP') }; let rt = 0;
  function read() { const w = (e, t, bad) => { t = led(t); if (e.firstChild.textContent !== t) e.firstChild.textContent = t; e.className = bad ? 'bad' : m.on ? 'ok' : ''; }; const go = m.on && (m.dabs.length || m.noRod && m.path > .2); const pu = m.pulse; w(el.A, pu ? `${Math.round(m.at)}/${Math.round(m.at * pu.base / pu.peak)}` : String(Math.round(m.amps))); if (pu && pu.pps <= 3 && m.peak) el.A.className = 'pk'; w(el.V, (Math.hypot(m.v, m.vy) * 60).toFixed(1), go && m.kind !== 'free' && m.v * 60 > (m.kind === 'weave' ? 4.6 : 7.5)); w(el.G, fr(m.gap), m.on && (m.gap > .16 || m.gap < .035)); w(el.P, fr(m.pw), go && (m.pw > (m.J ? m.J.blow * .78 : m.kind === 'weave' ? .36 : .262) || (pu ? pws : m.pw) < (m.J ? .085 : .14))); }

  // Sharpness. Drops when the phone can't keep up and comes back when it can. If dropping doesn't speed anything up, the phone
  // itself is holding the frame rate (Low Power Mode caps it at 30), so it goes straight back to sharp and stays there.
  const sharp = {
    q: 1, avg: 1 / 60, cap: 0, at: 0, wait: 4000, from: 0, probe: 0, raised: -1e9,
    reset(now) { this.avg = 1 / 60; this.cap = 0; this.at = now + 1500; this.wait = 4000; this.from = this.probe = 0; },
    step(raw, now) {                                            // raw = seconds since the last frame, now = ms. Returns the sharpness to use, 0.5 to 1
      if (!this.at) this.at = now + 1500;
      if (raw <= 0 || raw > .25) return this.q;
      this.avg += (raw - this.avg) * Math.min(.2, raw * 3); const a = this.avg, since = now - this.at;
      if (this.cap && a < this.cap * .7) this.cap = 0;
      const lag = Math.max(1 / 44, this.cap * 1.2), set = q => { this.q = q; this.at = now; };
      if (this.probe) {                                         // just dropped: did it help?
        if (since < 1100) return this.q;
        if (a < this.from * .88) { this.probe = 0; if (a > lag && this.q > .5) { this.from = a; this.probe = 1; set(Math.max(.5, this.q * .82)); } }
        else if (this.q > .5) set(.5);
        else { this.probe = 0; this.cap = a; this.wait = 4000; set(1); }
        return this.q;
      }
      if (a > lag && since > 1500 && this.q > .5) { if (now - this.raised < 5000) this.wait = Math.min(60000, this.wait * 2); this.from = a; this.probe = 1; set(Math.max(.5, this.q * .82)); }
      else if (this.q < 1 && a < Math.max(1 / 52, this.cap * 1.12) && since > this.wait) { this.raised = now; set(this.q > .8 ? 1 : this.q / .82); }
      else if (now - this.raised > 12000 && this.q === 1) this.wait = 4000;
      return this.q;
    }
  };
  let last = performance.now(), acc = 0;
  function tick(dt) {                                           // fixed 1/60 s of game time
    if (mode === 'demo') bot.drive(m, dt);
    if (mode === 'play') { if (keys.w) setAmps(Math.max(10, amps) + 75 * dt); if (keys.s) setAmps(amps - 75 * dt); if (!window.__game.auto) m.at = seqAmps(dt); else m.at = amps; if (!m.done && !window.__game.auto) steer(); if (Math.hypot(m.vt, m.vyt) > .004) moved = m.t; if (m.rod > .8) fed = m.t; if (m.bead.rv.length !== nrev) { nrev = m.bead.rv.length; swung = m.t; } if (!m.dabs.length) { fed = m.t; if (!m.noRod) swung = m.t; } if (m.noRod && m.path < .05) swung = m.t; }
    m.step(); m.step(); m.surface(dt); m.bead.step(dt); pws += (m.pw - pws) * .05; events(mode === 'play');
    if (mode === 'play') { coach(); if (m.kind === 'free' ? m.done && m.offT > 2 : m.everOn && !m.on && m.offT > (m.done ? 2.2 : 2.7)) { m.done = true; tell('', false, true); sheet(); show('end'); } }
    if (mode === 'demo' && (bot.over || (m.kind !== 'free' && m.everOn && !m.on)) && (hold += dt) > 7) demo();
  }
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(.05, Math.max(0, raw)); last = now;
    const q = mode === 'end' ? 1 : sharp.step(raw, now); if (q !== (view.q || 1)) { view.q = q; view.size(); } acc += dt; let n = 0;
    while (acc >= 1 / 60 - 1e-4 && n++ < 3) { tick(1 / 60); acc -= 1 / 60; } if (n >= 3) acc = 0;
    draw(dt, now / 1000); requestAnimationFrame(frame);
  }
  function draw(dt, t) { const wide = mode === 'end' || (mode === 'demo' && hold > 2); view.draw(m, dt, t, wide); snd.tick(m, mode === 'play'); if (mode === 'play') { if (t - rt > .1) { rt = t; read(); } const pu = m.pulse; if (pu) el.A.className = !m.on ? '' : pu.pps > 30 || m.peak ? 'pk' : 'ok'; } }      // the amps lamp blinks with the pulse
  document.addEventListener('visibilitychange', () => { last = performance.now(); acc = 0; sharp.reset(last); if (document.hidden && snd.ac) snd.ac.suspend(); else if (snd.ac) snd.ac.resume(); });

  try {
    $('warn').hidden = !!set.flash; view = new View($('gl'), $('top')); setHand(); labels(); gear(); mach(); picks(); demo();
    const ro = new ResizeObserver(() => { view.size(); if (mode === 'play') { marks(); setAmps(amps); } }); ro.observe($('stage'));
    window.__game = { get m() { return m; }, get mode() { return mode; }, view, tick, draw, play, demo, setAmps, torch, Bot, setMode: s => show(s), sheet, setJob, set, store, smooth, joint(j) { set.job = 'joint'; set.joint = j; set.jt = 'line'; play(); }, sq, sect, picks, gear, mach, pane, sharp, get lines() { return lines; }, get bot() { return bot; } };
    if (!/manual/.test(location.hash)) requestAnimationFrame(frame);
  } catch (e) { tell('This browser can’t draw the puddle. It needs WebGL 2.', true, true); console.error(e); }
}
