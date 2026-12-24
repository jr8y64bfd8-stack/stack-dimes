// Stack Dimes: picks up a work order, runs the weld, grades it. The metal is sim.js and bead.js, the same math the game has always used.
import { $, G, store, mc, save, path, keepPath, records, book, pics, PLAN, X0, X1, fr, cupNow } from './state.js?v=10';
import { ORDERS, FREE, PASS, TEST, isFull, finish as score, test as testScore, help, passed, count, cups, tools } from './path.js?v=10';
import { live, liveWeave, liveTube, liveFree, fault, faultTube, noteFree, praise, FAST } from './coach.js?v=10';
import * as hands from './hands.js?v=10';
import * as paper from './paper.js?v=10';
import * as machine from './machine.js?v=10';
import { sell, openTill } from './buy.js?v=10';
import { Rhythm, medals, record } from './trials.js?v=10';
import { Scene3D } from './scene3d.js?v=10';
import { SHAPE, toYZ } from './joints.js?v=10';
import { CUPS, walks } from './cups.js?v=10';
import { Tube, AROUND } from './tube.js?v=10';
import { snd } from './sound.js?v=10';

const { Weld, Bot, JOINTS, PLATES } = window.TIG, { arc, hand, tilt, setAmps, letGo, playing } = hands, NEUTRAL = .102, PITCH = .085, calm = matchMedia('(prefers-reduced-motion: reduce)');
let V, m, bot;

/* ---------- picture sharpness: gives up a little detail when the phone falls behind, and takes it back when it catches up ---------- */
const sharp = {
  q: .8, avg: 1 / 60, cap: 0, at: 0, wait: 4000, from: 0, probe: 0, raised: -1e9,
  reset(now) { this.avg = 1 / 60; this.cap = 0; this.at = now + 1500; this.wait = 4000; this.from = this.probe = 0; },
  step(raw, now) {                                            // raw = seconds since the last frame, now = ms. Returns the sharpness to use, 0.5 to 1
    if (!this.at) this.at = now + 1500;
    if (raw <= 0) return this.q; if (raw > .25) { if ((this.hang = (this.hang || 0) + 1) < 4) return this.q; raw = .25; } else this.hang = 0;   // one long gap is a tab switch, a run of them is a slow phone
    this.avg += (raw - this.avg) * Math.min(.2, raw * 3); const a = this.avg, since = now - this.at;
    if (this.cap && a < this.cap * .7) this.cap = 0;
    const lag = Math.max(1 / 50, this.cap * 1.2), set = q => { this.q = q; this.at = now; };
    if (this.probe) {                                         // just dropped: did it help?
      if (since < 1100) return this.q;
      if (a < this.from * .88) { this.probe = 0; if (a > lag && this.q > .5) { this.from = a; this.probe = 1; set(Math.max(.5, this.q * .82)); } }
      else if (this.q > .5) set(.5);
      else { this.probe = 0; this.cap = a; this.wait = 4000; set(1); }
      return this.q;
    }
    if (a > lag && since > 1500 && this.q > .5) { if (now - this.raised < 5000) this.wait = Math.min(60000, this.wait * 2); this.from = a; this.probe = 1; set(Math.max(.5, this.q * .82)); }
    else if (this.q < 1 && a < Math.max(1 / 56, this.cap * 1.12) && since > this.wait) { this.raised = now; set(this.q > .79 ? 1 : this.q / .82); }
    else if (now - this.raised > 12000 && this.q === 1) this.wait = 4000;
    return this.q;
  }
};

/* ---------- words over the weld ---------- */
let sayT = 0;
const lean = t => tilt.on ? t.replace(/push the stick left/i, s => (s[0] === 'P' ? 'Lean' : 'lean') + ' the phone left').replace('Rock the stick up and down', 'Rock the phone away and back').replace('Pull the stick down', 'Hold it level') : t;
const say = (t = '', w) => { t = lean(t); const n = performance.now(), e = $('say'); if (n - sayT < 500 || e.textContent === t) return; sayT = n; e.textContent = t; e.className = w ? 'warn' : ''; };
const tell = t => { if (G.mode !== 'play' || G.spec.kind === 'test') return; $('say').textContent = t; $('say').className = 'warn'; sayT = performance.now() + 1200; };
function coach(dt) {
  const mph = m.v * 60; if (m.joint && FAST[m.joint]) G.quick = m.on && mph > (m.tube ? 8.5 : FAST[m.joint]) ? G.quick + dt : Math.max(0, G.quick - dt * 2); else G.quick = m.tube && mph > 8.5 ? G.quick + dt : 0;
  if (G.spec.kind === 'test') return say(m.everOn ? '' : 'Tap Strike');
  const PW = m.pulse ? G.pws : m.pw, c = { PW, blow: m.J?.blow, near: X1 - m.x, lesson: G.help, amps: G.amps, cold: G.cold && G.amps < m.ask * .9, marks: G.marks, wait: G.wait, chain: G.beat.chain, quick: G.quick, moved: G.moved, swung: G.swung, fed: G.fed, pace: G.pace };
  if (G.free) { const n = hands.near(); return say(...liveFree(m, { ...c, live: arc.a > 1, lines: G.lines.length, onLine: n && n[0] < .07 })); }
  if (m.tube) return say(...liveTube(m, { ...c, left: m.X0 + AROUND - m.x })); if (m.kind === 'weave') { $('dab').classList.toggle('call', !m.noRod && m.on && arc.on && !m.dab && m.pw > .12 && (!m.dabs.length || m.t - G.fed > .9)); c.close = G.close = m.risk > (G.close ? .82 : .9); return say(...liveWeave(m, c)); } say(...live(m, c));
}

/* ---------- getting a part on the bench ---------- */
const ask = (j, way, n) => { const J = JOINTS[j], heat = k => k === 1 ? J.amps : Math.round(J.amps * k / 5) * 5; return way === 'line' ? J.amps : n ? ['tee', 'lap', 'corner'].includes(j) ? heat(n > .10 ? 1.2 : 1.15) : J.amps : paper.told(j, way); };
function style(way) {                                           // stringer, weave or walking the cup. A cap gets a wider swing, up to what still ties in, and a little more heat
  if (m.tube) { m.walk = null; m.ask = m.J.amps; return; } if (G.free) { m.walk = null; m.ask = 110; return; }
  const J = JOINTS[m.joint], wv = way !== 'line', n = V.d && V.d.m === m ? V.d.layers.length : 0, t = n ? V.d.toes() : [0, 0], sw = Math.max(J.swing, Math.min(.14, Math.max(-t[0], t[1]) - .05));
  m.kind = wv ? 'weave' : 'line'; m.J = wv && n ? { ...J, swing: sw } : J; m.walk = way === 'walk' ? { step: .07, swing: sw } : null; m.ask = ask(m.joint, way, n ? sw : 0);
}
const layout = k => { const L = PLATES.free.L, l = k === 'square' ? [[[1.4, .4], [3.6, .4], [3.6, 2.6], [1.4, 2.6], [1.4, .4]]] : window.TIG.layout(k, (mc.word || '').toUpperCase().replace(/[^A-Z0-9&\- ]/g, '').trim().slice(0, 6) || 'TIG'); return l.map(p => p.map(q => [L - q[0], q[1]])); };      // the model runs right to left, the way a right hander travels
function chalk(k) {
  G.lines = layout(k); G.segs = []; for (const l of G.lines) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > 1e-4) G.segs.push([a[0], a[1], (b[0] - a[0]) / d, (b[1] - a[1]) / d, d]); }
  const s = G.lines[0] ? G.lines[0][0] : [m.L / 2, m.YC]; m.x = m.ax = m.mx = s[0]; m.y = m.ay = m.my = m.frontY = s[1]; m.front = m.x + .03;
}
const cupFor = (j, way) => { const k = cupNow(); if (way !== 'walk' || walks(JOINTS[j], CUPS[k])) return k; const mine = cups(path.p); return ['big', 'lava', 's8', 'std'].find(c => mine.includes(c) && walks(JOINTS[j], CUPS[c])) || k; };      // glass isn't for walking
const only = id => { for (const k of ['deck', 'slip', 'look']) $(k).hidden = k !== id; };
const stats = () => ({ t: 0, d: 0, a: 0, f: 0, gap: 0, last: [], slow: 9 });

function begin(spec, watch, aim, way2) {                        // aim: undefined = a new part, otherwise another pass on this one
  if (!V) return; const more = aim !== undefined, o = spec.order || null, way = way2 || spec.way || 'line'; letGo(); if ($('paused').open) $('paused').close();
  Object.assign(G, { spec, watch: !!watch, mode: watch ? 'watch' : 'play', help: watch || more || !o ? {} : help(path.p, o), beat: new Rhythm(), wait: false, hold: false, there: false, quick: 0, pace: 0, pws: 0, moved: 0, swung: 0, fed: 0, st: stats(), nrev: 0, close: false, pass: more, saved: null });
  G.trial = !more && spec.kind === 'trial' ? { rhythm: G.beat, day: paper.today(), trim: 0, nextTrim: 0 } : null; hand.reset();
  if (!more) { m = G.m = way === 'free' ? new Weld('free') : spec.joint === 'tube' ? new Tube() : new Weld(way === 'line' ? 'line' : 'weave', spec.joint); G.lines = []; G.segs = []; G.gaps = []; G.run = 0; if (way === 'free') chalk(watch && spec.plan === 'blank' ? 'word' : spec.plan); }
  const plain = G.trial || spec.kind === 'test' || Object.keys(G.help).length, cup = CUPS[spec.joint === 'free' || m.tube ? cupNow() : cupFor(spec.joint, way)]; G.cup = cup; m.gasR = cup.gas; V.kit(cup, mc.cap); style(way);
  m.pulse = plain ? null : machine.pulseOf(); m.noRod = !plain && path.p.open && mc.fill === 'None'; G.full = m.pulse ? mc.weld : m.tube ? 100 : m.ask > 130 || way === 'free' ? 200 : 150; V.flash = mc.flash || 'Soft'; V.shop.busy = mc.shop !== 'Quiet';
  if (more) V.next(aim); else { V.inspect(false); V.load(m); if (m.tube) m.tackUp(V.d); if (way === 'free') { V.chalk(watch && spec.plan === 'blank' ? null : G.lines, true); V.d.gaps = G.gaps; } V.reset(); }
  // red marks: on until you pass that order, unless you've said otherwise. Never on a test or a medal run
  G.marks = !more && way === 'line' && !m.tube && !m.noRod && !watch && !G.trial && spec.kind === 'order' && (mc.marks === 'On' || mc.marks === 'Auto' && !passed(path.p, o.id)); G.next = 0;
  if (m.J && !m.tube) { const x = []; if (G.marks) for (let q = X0 + .115; q < X1 + .05; q += PITCH) x.push(q); G.at = x; V.pencil(x, X1); }
  // the machine
  arc.kill(); arc.taper = way === 'free' ? .7 : 1.6; const h = G.help, key = m.tube ? 'tube' : way === 'free' ? 'free' : spec.joint + (way === 'line' ? '' : '+'); G.cold = !more && o?.cold && !passed(path.p, o.id);
  $('dab').hidden = m.noRod; $('heat').hidden = !!h.heat; $('pad').hidden = !!h.torch; $('arc').hidden = !!h.torch; $('row').className = h.torch ? 'solo' : h.heat ? 'nohot' : m.noRod ? 'norod' : ''; $('top').style.display = h.torch ? 'block' : ''; $('rA').lastChild.textContent = m.pulse ? 'peak' : 'amps';
  tilt.wire(!watch && mc.steer === 'Tilt' && !h.torch); hands.stickLabels(way); G.way = way; hands.onHeat(a => { if (!m.pulse && !G.cold) { mc.heat[key] = Math.round(a); save(); } });
  // the screen
  $('home').hidden = $('fin').hidden = true; $('weld').inert = false; $('stage').className = ''; $('dims').innerHTML = ''; for (const k of ['count', 'meter', 'view']) $(k).hidden = true; $('meter').hidden = !G.trial; $('pause').hidden = false; $('trip').hidden = !m.tube; $('fin').hidden = way !== 'free' || watch; $('say').textContent = ''; sayT = 0; $('saw').hidden = $('aim').hidden = true;
  only(watch ? '' : 'deck'); fit(); W.n = W.t = 0; W.low = 999; W.b = [0, 0]; clock();
  if (watch) { bot = drivers(way); say('Watch this one'); } else { hands.ticks(); setAmps(m.pulse ? G.full : h.heat ? m.ask : G.cold ? o.cold : Math.min(G.full, mc.heat[key] ?? m.ask)); hands.torch(0, 0); $('arc').classList.toggle('call', !G.cold); $('dab').classList.remove('call'); }
  if (h.torch) { G.lit = 1.1; }
  hands.wakeSound();
}
function drivers(way) {                                         // the demo
  if (m.tube) return new Bot({ lines: [[[m.X0, m.YC], [m.X1, m.YC]]], ipm: 5, pitch: m.noRod ? 9 : PITCH, width: .20, amps: m.ask }); if (G.free) return new Bot({ lines: G.lines, ipm: 7, pitch: .10, width: .20 });
  if (m.kind === 'weave') return new Bot({ joint: m.joint, amps: m.pulse ? mc.weld : m.ask, ipm: 3.2, hz: m.walk ? 1.15 : 1, jitter: .1, ...(m.noRod ? { pitch: 0 } : {}) });
  const b = new Bot({ joint: m.joint, amps: m.J.amps, jitter: m.pulse && mc.hz <= 6 ? .04 : .12 }); if (m.pulse && mc.hz <= 6) { const st = Math.min(5, b.o.ipm) / 60 / mc.hz; b.o.pitch = (Math.max(1, Math.round(PITCH / st)) - .4) * st / .55; } return b;
}
// First bead: somebody who knows how runs the torch. He waits for the puddle, waits for your first dab, then walks along and slows up if you fall behind
function foreman(dt) {
  m.sit = 0;                                                    // he can hold a puddle all day, so take as long as you want
  if (!m.everOn) { G.lit -= dt; if (G.lit <= 0 && !arc.on) arc.strike(); m.vt = 0; m.zt = NEUTRAL; return; }
  const last = m.dabs[m.dabs.length - 1], behind = last == null ? 0 : m.front - last, go = m.on && m.dabs.length && arc.on && m.x < X1 - .01 ? behind > PITCH * 3.4 ? 0 : behind > PITCH * 2.2 ? 2 : 4.8 : 0;
  G.go = (G.go || 0) + (go - (G.go || 0)) * (1 - Math.exp(-dt * 7)); m.vt = G.go / 60; m.zt = NEUTRAL; G.wait = m.on && m.dabs.length > 0 && go === 0 && m.x < X1 - .02;
  if (arc.on) { const want = m.ask * Math.max(.45, Math.min(1, 1 - (m.pw - .235) * 6)); G.amps += (want - G.amps) * (1 - Math.exp(-dt * 3)); }
  $('dab').classList.toggle('call', m.on && m.pw > .15 && (!m.dabs.length || G.wait));
}

/* ---------- one sixtieth of a second ---------- */
function tick(dt) {
  const { mode, st } = G; if ($('paused').open || mode === 'idle' || G.hold) return;
  if (mode === 'watch') { bot.drive(m, dt); if (m.noRod) m.dab = false; }
  else if (mode === 'play') {
    if (tilt.on && !m.done) tilt.steer(dt); V.o.enabled = !(tilt.on && m.on); hands.keyHeat(dt); if (G.help.torch) foreman(dt); else if (!m.done) hands.steer(dt); arc.step(dt);
    if (G.help.stop && arc.on && m.x >= X1 - .012) arc.stop(); if (G.help.stop && !arc.on && m.everOn && m.x > X1 - .1) m.vt = 0;
  }
  if (G.trial && mode !== 'done') { if (mode === 'watch') { if (m.on && m.t >= G.trial.nextTrim) { const e = .1 - m.gap; if (Math.abs(e) > .012) G.trial.trim = Math.max(-.03, Math.min(.03, G.trial.trim + Math.sign(e) * .012)); G.trial.nextTrim = m.t + .2; } m.zt = NEUTRAL + G.trial.trim; } hand.step(m, dt, tilt.on ? tilt : null); }
  const q = hands.quickTap(); if (q) m.dab = true; m.step(); m.step(); if (q) m.dab = false;
  if (mode !== 'done' && m.kind === 'line') G.beat.sample(m); m.surface(dt); V.d.step(dt);
  if (!G.there && m.on && !G.free && (m.tube ? m.weldFar : m.x) >= (m.tube ? m.X1 : X1) - .03) { G.there = true; if (mode === 'play') snd.click(); }      // made it to the line, or tied in on the tube
  G.pace += ((m.on ? m.v * 60 : 0) - G.pace) * Math.min(1, dt / .9); if (G.free) G.run += Math.hypot(m.v, m.vy) * dt; G.pws += (m.pw - G.pws) * Math.min(1, dt * 4); if (m.v > .01) G.moved = m.t; if (m.rod > .8 || !m.dabs.length) G.fed = m.t; if (m.bead.rv.length !== G.nrev) { G.nrev = m.bead.rv.length; G.swung = m.t; if (mode === 'play') hands.buzz('toe'); } if (m.noRod ? m.path < .05 : !m.dabs.length) G.swung = m.t;
  if (m.on && (mode === 'watch' || arc.on) && (m.dabs.length || m.noRod)) { st.t += dt; st.d += Math.max(0, m.v) * dt; st.a += m.amps * dt; if (m.dab) st.f += dt; st.last.push(m.v); if (st.last.length > 70) st.last.shift(); }
  for (const e of m.events) event(e); m.events.length = 0;
  if (mode === 'play') coach(dt);
  if (mode !== 'done' && m.everOn && !m.on && (G.free ? (m.done ? m.offT > .9 : mode === 'watch' && bot.over && m.offT > 1.4) : m.offT > (m.done ? 2 : m.tube && m.x < m.X1 - .2 ? 9 : G.help.stop ? 1.7 : 2.4))) { m.done = true; done(); }
}
function event(e) {
  let n = e.n; const b = G.beat, play = G.mode === 'play';
  if (n === 'dab') {
    const x = m.dabs[m.dabs.length - 1]; if (m.kind === 'line') { const was = b.chain; b.mark(x); if (play && !m.noRod && G.spec.kind !== 'test') { const c = $('count'); if (b.chain >= 3) { c.firstChild.textContent = b.chain; c.hidden = false; if (!calm.matches) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } } else if (was >= 3) c.hidden = true; } }
    if (G.marks) V.hit(x); if (play) hands.buzz('dab'); snd.drop(m, m.kind === 'line' ? b.chain : 0); if (G.gaps.length && G.free) G.gaps[G.gaps.length - 1].push(G.run); return;
  }
  if (['restart', 'dip', 'stuck'].includes(n)) b.breakRun();
  if (n === 'strike' || n === 'restart') { $('arc').classList.remove('call'); if (G.free) G.gaps.push([]); }
  if (n === 'blow') { G.st.slow = G.st.last.slice(-55).reduce((p, c) => p + c, 0) / Math.max(1, Math.min(55, G.st.last.length)) * 60; V.spill(); arc.kill(); if (G.free) tell('Blew through. Move over and keep going'); else { tell('Blew through'); m.done = true; } }
  if (n === 'dip') { if (G.cup.glass && m.gasR > .34) { m.gasR = .34; V.crack(); n = 'glass'; tell('Dipped it and cracked the glass'); } else tell('Dipped the tungsten'); }
  snd.ev(n, m); if (play) hands.buzz(n);
}

/* ---------- finished: grade it, take its picture, stamp the order ---------- */
const frac = v => fr(v).replace('"', ''); const nice = () => G.free ? 'whole' : m.tube && !m.hole ? 'back' : 'bead';      // where the camera goes on a finished weld. A hole gets looked at up close
let slipNow = null, primary = () => { }, second = () => { };
function done() {
  const { spec, watch, st, pass } = G, n = V.d.layers.length, beat = G.beat; letGo(); arc.kill(); $('dab').classList.remove('call'); V.pencil(null); V.d.finish(); G.mode = 'done'; V.o.enabled = true;
  const r = G.free ? V.d.trace(G.lines) : V.d.grade(), o = spec.order; for (const k of ['count', 'meter', 'trip', 'fin', 'pause', 'view']) $(k).hidden = true; $('say').textContent = '';
  const c = m.J ? { ask: m.ask, amps: st.t ? st.a / st.t : m.ask, ipm: st.t > .5 ? st.d / st.t * 60 : 0, fed: st.t > .5 ? st.f / st.t : 1, gas: G.cup.gas, bigger: cups(path.p).some(k => CUPS[k].gas > G.cup.gas + .02), joint: m.joint, way: G.way, dabs: m.dabs, len: X1 - X0, held: G.help.arc || tilt.on, slow: st.slow, size: m.J.spec.size, prof: m.J.spec.prof, fillet: m.J.kind === 'fillet', around: m.tube ? (m.weldFar - m.X0) / AROUND : 0 } : {};
  const f = G.free ? null : m.tube ? faultTube(r, c) : fault(r, c); let note = f ? f.text : praise(r.total), good = !f, stamp, best = '', open = '', next = 'Weld it again', again = 'Clipboard', key = null; primary = () => begin(spec); second = home;
  const whole = !r.hole && r.part >= .94, line = m.kind === 'line' && !m.tube && !m.noRod;
  if (watch) { stamp = ['Demo', 'blue']; note = spec.locked ? 'That’s what you’re working toward.' : 'That’s how it’s done. Your turn.'; good = true; next = 'Weld it'; if (spec.locked) { next = 'Back to the clipboard'; again = ''; primary = () => home(); } }
  else if (pass) { stamp = [r.hole ? 'Scrap' : r.total >= PASS ? 'Good' : 'Rework', r.total >= PASS && !r.hole ? '' : 'no']; best = `Pass ${n}. Practice`; next = 'Back to the clipboard'; primary = home; again = ''; }
  else if (spec.kind === 'order') {
    const ok = m.tube ? r.pass : whole && !r.starved && !r.bare, s = ok ? r.total : Math.min(r.total, PASS - 1), t = score(path.p, o.id, s), all = path.p.open; keepPath(t.p);
    if (whole && !G.help.torch && !m.tube && G.way === 'line' && !(records[m.joint] >= r.total) && !r.starved) { records[m.joint] = r.total; store.set('records', records); }
    const won = s >= PASS; stamp = r.hole ? ['Scrap', 'no'] : won ? ['Passed', ''] : !m.tube && !whole ? ['Not done', 'no'] : ['Rework', 'no']; best = t.better ? t.was ? `New best, up from ${t.was}` : won ? 'Your first one' : `${m.tube ? 75 : PASS} to pass` : `Best is ${t.was}`; if (t.better || won && !pics.get(o.id)) key = o.id;      // an empty frame takes any good one
    if (r.bare && !r.starved && whole) { note = 'Clean fusion weld, but this order calls for rod.'; good = false; }
    if (t.opened.length) { open = paper.unlocked(t.opened); const c2 = ['big', 'lava'].find(k => t.opened.includes(k)); if (c2 && !mc.picked) { mc.cup = c2; save(); open += ` I put the ${CUPS[c2].name.split(' ')[0]} on your torch.`; } }
    if (won) { const last = count(path.p) === ORDERS.length; if (t.first && last) { stamp = ['Journeyman', 'blue']; open = 'All ten orders passed. Now go get the gold on each joint.'; } next = !last && (t.first || !all) ? 'Next order' : 'Back to the clipboard'; again = 'Weld it again'; primary = () => home(t.first); second = () => begin(spec); }
    if (m.joint === 'vee' && won && V.d.slice((X0 + X1) / 2).low < -.010 && good) note = 'Root’s in. Look closer to run a cap over it.';
  } else if (spec.kind === 'trial') {
    const rank = record(book, m.joint, r, beat, G.trial.day), day = G.trial.day.key === m.joint; if (rank) store.set('trials', book); stamp = rank ? [medals[rank], rank === 3 ? '' : 'blue'] : ['No medal', 'no']; best = `${beat.longest} in a row, arc steady ${beat.hold}%`;
    if (whole && !r.starved && !(records[m.joint] >= r.total)) { records[m.joint] = r.total; store.set('records', records); }
    if (whole && !r.starved) { const q = ORDERS.find(x => x.joint === m.joint && !x.way && x.id !== 'first'), t = score(path.p, q.id, r.total); keepPath(t.p); if (t.better || t.first || r.total >= PASS && !pics.get(q.id)) key = q.id; }      // a good medal run counts on the order and goes on the wall too
    if (whole) { const [a, b, t] = [[65, 3, 'Bronze'], [80, 6, 'Silver'], [90, 10, 'Gold'], [101, 99, '']][rank], say = rank === 3 ? 'Gold. Nothing left to prove on this one.' : beat.longest < b ? `${b} even dabs in a row gets you ${t}.` : r.total < a ? '' : r.dips ? 'Keep the tungsten clean for Gold.' : beat.hold < 85 ? 'For Gold, hold that arc steady 85% of the way.' : ''; if (say) { note = say; good = rank === 3; } }
    if (rank && day) open = `Rush order done. ${book.streak === 1 ? 'Come back tomorrow to start a streak.' : `That’s ${book.streak} days in a row.`}`; if (rank) { next = 'Back to the clipboard'; again = 'Weld it again'; primary = home; second = () => begin(spec); }
  } else if (spec.kind === 'test') {
    const t = testScore(path.p, m.joint, whole && !r.starved ? r.total : Math.min(r.total, TEST - 1)); keepPath(t.p); const won = whole && r.total >= TEST; stamp = won ? ['Passed', ''] : r.hole ? ['Scrap', 'no'] : ['Not yet', 'no']; best = `Weld test, ${TEST} to pass`;
    if (t.hired) { stamp = ['Hired', 'blue']; open = isFull() ? 'You’re in. Every order, cup and trick is open.' : `You’re in. Skip around orders 1 to ${FREE} all you want. The full shop has the rest.`; next = 'See the orders'; again = ''; primary = () => home(true); if (!mc.picked) { mc.cup = 'big'; save(); } }
    else if (won) { const j = t.left[0]; next = `Now the ${paper.nameOf(j)}`; primary = () => begin({ ...spec, joint: j }); }
  } else {
    const has = G.segs.length && spec.plan !== 'blank', [t, g] = noteFree(r, has, m.noRod); note = t; good = !!g; const ok = has && !r.holes && r.cov >= .9, was = records[spec.plan]; stamp = r.holes ? ['Holes', 'no'] : ok ? r.total >= 80 ? ['Nice', ''] : ['Good', 'blue'] : has ? ['Not done', 'no'] : ['Scrap', 'blue'];
    if (ok && !(was >= r.total)) { records[spec.plan] = r.total; store.set('records', records); key = spec.plan; best = was ? `New best, up from ${was}` : 'Your first one'; } else best = was != null ? `Best is ${was}` : has ? 'Cover the line to set a best' : `${r.inches.toFixed(1)} inches of weld`; if (ok && !pics.get(spec.plan)) key = spec.plan; if (!has) { r.total = r.inches.toFixed(0) + '"'; if (r.inches > 1 && !r.holes) key = 'blank'; } if (r.cov > .9 || !has) V.chalk(null);
  }
  G.report = () => paper.report(r, spec.plan ? PLAN[spec.plan] : o ? o.name : paper.nameOf(m.joint), G.trial ? beat : null);
  V.inspect(true); $('stage').classList.add('looking', 'seen'); slipNow = { score: r.total, name: o ? o.name : spec.plan ? PLAN[spec.plan] : paper.nameOf(m.joint), best, stamp, note, good, open, next, again, dabs: line && !pass && m.dabs.length > 1 ? m.dabs : null }; only('slip'); fit();
  V.view(nice()); V.glide(5.5); paper.slip(slipNow); if (!watch) { const t = calm.matches ? 0 : .68; snd.stamp(t); setTimeout(() => hands.buzz('stamp'), t * 1000); }
  if (key) { const u = V.photo(480, 320, true); if (u.length > 2000) pics.set(key, u); }
}
$('dNext').onclick = () => primary(); $('dAgain').onclick = () => second();
function home(flip) {                                           // back to the clipboard
  letGo(); arc.kill(); if ($('paused').open) $('paused').close(); if (G.mode !== 'idle') snd.tick(m, false); G.mode = 'idle'; G.hold = false; $('stage').classList.remove('looking'); if (flip === true) paper.toCurrent(); $('weld').inert = true; $('home').hidden = false; paper.draw(flip === true ? 'flip' : ''); $('go').focus({ preventScroll: true }); if (V && tools(path.p).size && (path.p.open || passed(path.p, 'walk'))) V.prep(true);
}

/* ---------- look closer: views, saw cut, another pass ---------- */
const views = k => { const on = (v, t) => { $('views').querySelector(`[data-v=${v}]`).textContent = t; }; $('views').querySelector('[data-v=cut]').hidden = !!k; on('end', k === 'tube' ? 'Tie-in' : k ? 'Top' : 'End'); on('back', k === 'tube' ? 'Spin' : 'Back'); on('under', k === 'tube' ? 'Inside' : 'Under'); };
const see = n => $('views').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === n)), put = (b, t) => { $('res').innerHTML = ''; const e = document.createElement('b'); e.textContent = b + ' '; $('res').append(e, t); };
const plainText = () => put(typeof slipNow.score === 'number' ? `${slipNow.score}.` : slipNow.score, slipNow.note), aimBox = on => { $('aim').hidden = !on; $('views').hidden = on; $('more').setAttribute('aria-pressed', on); };
$('dLook').onclick = () => { only('look'); $('stage').classList.remove('seen'); views(m.tube ? 'tube' : G.free ? 'free' : ''); $('more').hidden = !m.J || m.tube || !!m.hole || G.watch || !!G.trial || G.spec.kind === 'test' || V.d.layers.length > 5; aimBox(false); plainText(); fit(); const v = m.tube ? 'back' : 'whole'; V.view(v); see(v); };
$('lookX').onclick = () => { cutOff(); aimBox(false); only('slip'); $('stage').classList.add('seen'); fit(); V.view(nice()); };
$('report').onclick = () => G.report();
$('views').querySelectorAll('button').forEach(b => { b.onclick = () => { if (b.dataset.v === 'cut') cutOn(); else { cutOff(); V.view(b.dataset.v); } see(b.dataset.v); }; });
$('more').onclick = () => { if (!$('aim').hidden) { aimBox(false); return plainText(); } cutOff(); const t = V.d.toes(), n = V.d.layers.length + 1, on = tools(path.p), names = SHAPE[m.joint].aims; aimBox(true); put(`Pass ${n}.`, 'Where do you want to lay it?'); $('aim').querySelectorAll('button').forEach(b => { if (b.dataset.s === 'w') { b.hidden = !on.has('weave'); b.textContent = on.has('walk') && walks(JOINTS[m.joint], G.cup) ? 'Walk it' : 'Weave it'; return; } const s = +b.dataset.s; b.textContent = names[s + 1]; b.hidden = !names[s + 1]; b.disabled = s !== 0 && Math.abs(t[s < 0 ? 0 : 1]) > .25; }); };
$('aim').querySelectorAll('button').forEach(b => { b.onclick = () => { const w = b.dataset.s === 'w', way = b.textContent === 'Walk it' ? 'walk' : 'weave'; aimBox(false); begin(G.spec, false, w ? 0 : +b.dataset.s, w ? way : 'line'); }; });
// The saw cut: slide it along the weld, read it like a real macro
const cut = $('cutx'), legs = s => `${frac(s.wall)} x ${frac(s.plate)}`, thou = v => `${Math.round(v * 1000)} thou`, proud = s => { const h = m.joint === 'vee' ? Math.max(s.throat, s.low) : s.throat; return h > .004 ? `${thou(h)} proud` : h < -.004 ? `${thou(-h)} low` : 'flush'; }; let sx = 1.75;
function readCut() {
  const s = V.d.slice(sx), low = Math.min(s.wall, s.plate); if (s.hole) return put('Blown out.', 'Nothing left here to cut.'); if (!s.weld) return put('No weld here.', 'Slide it over.');
  const J = m.joint, ck = s.crack ? 'Cracked here. ' : '', cap = t => t.replace(/^./, c => c.toUpperCase()), back = s.drop[1] > .012 ? `, ${frac(s.drop[1] * 2)} showing on the back.` : ', but nothing’s showing on the back. A little more heat.'; if (m.J.kind !== 'fillet') return put(`Face ${frac(s.face)} wide.`, ck + (J === 'corner' ? (s.throat < .02 ? 'Next to no throat. ' : `Throat ${frac(s.throat)}. `) + (s.root ? `Full pen${back}` : 'The inside corner never melted. More heat or slower.') : J === 'edge' ? (s.root ? `${thou(s.deep)} down the seam, ${proud(s)}.` : `Only ${thou(s.deep)} down the seam. More heat or slower.`)
    : J === 'vee' ? (s.low < -.010 ? `Groove’s still ${thou(-s.low)} low. ` : `${cap(proud(s))}. `) + (s.root ? `Root’s in${back}` : 'The root never melted. More heat or slower.') : `${cap(proud(s))}. ` + (s.root ? `Full pen${back}` : `Only ${Math.round(Math.min(.118, s.deep) * 1000)} thou of 120 deep. More heat or slower.`)));
  put(`Legs ${legs(s)}.`, ck + (!s.crack && s.throat < .02 ? 'Next to no throat. ' : `Throat ${frac(s.throat)}. `) + (s.root ? `Root’s in, ${Math.round(s.deep * 1000)} thou past the corner.` : 'The corner never melted. More heat or slower.') + (s.root && low < .109 ? ' Small for 11 gauge.' : ''));
}
function cutOn() { aimBox(false); sx = m.hole ? Math.max(X0 + .1, m.x - .28) : (X0 + Math.min(X1, m.x)) / 2; const a = X0 + .02, b = Math.max(a + .2, Math.min(X1 + .05, m.x + .10)); cut.min = a; cut.max = b; cut.value = a + b - sx; $('saw').hidden = false; fit(); V.saw(sx); V.view('cut'); readCut(); }      // left on the slider = the stop end, same as on screen
function cutOff() { if ($('saw').hidden) return; $('saw').hidden = true; V.saw(null); $('dims').innerHTML = ''; plainText(); fit(); }
cut.oninput = () => { sx = +cut.min + +cut.max - +cut.value; V.saw(sx, true); readCut(); dims(); };
function dims() {                                               // leg sizes drawn right on the cut face, like on a print
  const g = $('dims'); if ($('saw').hidden || Math.abs(V.at - sx) > .02 || V.facing() < .35) { if (g.innerHTML) g.innerHTML = ''; return; } const s = V.d.slice(sx); if (!s.weld || s.hole) { g.innerHTML = ''; return; }
  const P = (y, z) => V.spot(y, z, []).map(v => v.toFixed(1)), line = (a, b, c = '') => `<path class="${c}" d="M${a}L${b}"/>`, zo = s.plate + .085, yo = -.165, k = .018, arrow = (a, b) => line(a, b, 'a'), txt = (p, t, an) => `<text x="${p[0]}" y="${p[1]}" text-anchor="${an}">${t}"</text>`;
  if (m.J.kind !== 'fillet') { const J = m.joint, S = SHAPE[J], Q = (u, z) => P(...toYZ(S, u, z)), over = Math.max(.02, s.top) + .085, zE = u => J === 'edge' ? Math.max(-.06, m.J.zb(u)) : m.J.zb(u), wide = (l, r, z, zl, zr, t) => line(Q(l, zl), Q(l, z + Math.sign(z) * k), 'e') + line(Q(r, zr), Q(r, z + Math.sign(z) * k), 'e') + arrow(Q(l, z), Q(r, z)) + txt(Q((l + r) / 2, z + Math.sign(z) * .036), t, 'middle');
    let h = wide(s.a, s.b, over, Math.max(0, zE(s.a)) + .012, Math.max(0, zE(s.b)) + .012, frac(s.face)); const [c, w] = s.drop, T = J === 'corner' ? 0 : S.flat; if (S.flat && w > .02) h += wide(c - w, c + w, -T - .085, -T - .012, -T - .012, frac(w * 2));
    if (J === 'corner' && s.throat > .03 || J === 'edge' && s.deep > .02) { const u = Math.max(.12, s.b) + .085, lo = J === 'corner' ? 0 : -s.deep, hi = J === 'corner' ? s.throat : 0; h += line(Q(J === 'corner' ? .17 : .135, lo), Q(u + k, lo), 'e') + line(Q(J === 'corner' ? .03 : .135, hi), Q(u + k, hi), 'e') + arrow(Q(u, lo), Q(u, hi)) + txt(Q(u + .024, (lo + hi) / 2 - .004), frac(hi - lo), 'start'); } g.innerHTML = h; return; }
  g.innerHTML = line(P(s.wall, .01), P(s.wall, zo + k), 'e') + line(P(.004, s.plate + .012), P(.004, zo + k), 'e') + arrow(P(0, zo), P(s.wall, zo)) + txt(P(s.wall / 2 - .008, zo + .022), frac(s.wall), 'start') + line(P(-.13, 0), P(yo - k, 0), 'e') + line(P(-.13, s.plate), P(yo - k, s.plate), 'e') + arrow(P(yo, 0), P(yo, s.plate)) + txt(P(yo - .052, s.plate / 2), frac(s.plate), 'middle');
}
{ const c = $('gl'), on = new Set(); let t = null; c.addEventListener('pointerdown', e => { on.add(e.pointerId); t = G.mode === 'done' && on.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; }); c.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - t[0], e.clientY - t[1]) > 9) { t = null; if ($('saw').hidden) see(''); $('stage').classList.add('seen'); } });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { on.delete(e.pointerId); if (n === 'pointerup' && t && performance.now() - t[2] < 350) { const r = c.getBoundingClientRect(); if (V.pick(e.clientX - r.left, e.clientY - r.top) && $('saw').hidden) see(''); } t = null; }); }
$('view').onclick = () => { V.reset(); $('view').hidden = true; };

/* ---------- strike, stop, done, pause ---------- */
hands.onArc(() => { hands.wakeSound(); if (arc.on) return arc.stop(); if (G.amps < 20) return tell('Slide the heat up first'); if (G.help.stop && m.everOn && m.x > X1 - .1) return; arc.strike(); G.run = 0; });
$('fin').onclick = () => { arc.stop(); if (!m.everOn) return home(); m.done = true; };
function clock() { last = performance.now(); acc = 0; sharp.reset(last); F.length = 0; if (V) V.rest = 0; }
const muteText = () => { $('mute').textContent = `Sound: ${mc.sound}`; };
function pause() {                                              // time and sound stop together. The heat and the arc stay as they were, so a break doesn't end the weld
  if ($('paused').open || G.mode !== 'play' && G.mode !== 'watch') return; letGo(); snd.sleep(); muteText(); $('swap').hidden = $('over').hidden = G.mode !== 'play';
  $('pauseHint').textContent = G.mode === 'watch' ? 'The demo picks up right here.' : m.on ? 'It’ll wait until your hands are back on it.' : 'It’ll pick up right here.'; $('paused').showModal();
}
$('pause').onclick = pause; $('paused').oncancel = e => e.preventDefault(); $('resume').onclick = () => {                                      // the arc waits until you touch something, so a phone call can't burn a hole in it
  $('paused').close(); clock(); snd.wake(); if (G.mode !== 'play' || !m.on) return; G.hold = true; $('say').className = ''; $('say').textContent = G.help.torch || tilt.on ? (m.kind === 'weave' ? 'Hold' : 'Tap') + ' Filler to pick it back up' : 'Grab the stick to pick it back up';
}; $('over').onclick = () => begin(G.spec); $('leave').onclick = () => home(); $('swap').onclick = hands.swapSides;
$('mute').onclick = () => { mc.sound = { Low: 'High', High: 'Off', Off: 'Low' }[mc.sound]; snd.set(mc.sound); save(); muteText(); };
addEventListener('blur', pause); addEventListener('pagehide', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.sleep(); } else if (!$('paused').open) snd.wake(); clock(); }); addEventListener('pointerup', () => { if (!$('paused').open) snd.wake(); });
$('gl').addEventListener('webglcontextlost', () => pause()); $('gl').addEventListener('webglcontextrestored', () => { if (V) { V.fresh = 3; V.sh = 2; V.rest = 0; } clock(); });

/* ---------- readouts ---------- */
const el = ['rA', 'rV', 'rG'].map($), fit = () => { const r = $('stage').getBoundingClientRect(); if (r.width && r.height && V) V.size(r.width, r.height); };
function read() {
  if (G.trial && G.mode !== 'done') { const b = G.trial.rhythm, gap = b.distance(m), t = !m.on ? '' : m.gap < .085 ? 'Raise it' : m.gap > .115 ? 'Lower it' : 'Arc’s good', e = $('meter').lastChild; $('meter').style.setProperty('--p', Math.max(0, Math.min(99, Math.round(gap / .15 * 100))) + '%'); if (e.textContent !== t) { e.textContent = t; e.className = /it$/.test(t) ? 'adjust' : ''; } }
  if (m.tube) { const t = Math.max(0, Math.min(1, (m.weldFar - m.X0) / AROUND)), p = G.there ? 'Tied' : Math.round(t * 100) + '%'; $('trip').classList.toggle('tied', G.there); if ($('trip').textContent !== p) { $('trip').firstChild.textContent = p; $('trip').style.setProperty('--t', t * 360 + 'deg'); } }
  $('view').hidden = !V.man || G.mode === 'done'; if ($('deck').hidden) return;
  const set = (e, t, bad) => { t = String(t).replace(/"/g, ''); if (e.firstChild.textContent !== t) e.firstChild.textContent = t; const c = bad ? 'bad' : ''; if (e.className !== c) e.className = c; }, go = m.on && (m.dabs.length || m.noRod && m.path > .2), pu = m.pulse, ipm = (G.free ? Math.hypot(m.v, m.vy) : m.v) * 60;
  set(el[0], !m.everOn || !m.on && !arc.on && arc.a < 1 ? Math.round(G.amps) : pu ? Math.round(m.at) : Math.round(m.amps)); set(el[1], ipm.toFixed(1), go && ipm > (m.kind === 'weave' ? 4.6 : G.free ? 11 : m.tube ? 8.5 : FAST[m.joint] || 7.5)); set(el[2], fr(m.gap), m.on && (m.gap > .16 || m.gap < .035));
}
// Hidden frame counter: tap the green readout three times
const F = [], W = { n: 0, t: 0, low: 999, b: [0, 0] }; let hudT = 0, taps = []; const show = (a, b, bad) => { $('fps').textContent = a; $('sub').textContent = b; $('hud').classList.toggle('low', bad); };
const hudTap = () => { const n = performance.now(); taps = [...taps.filter(t => n - t < 900), n]; if (taps.length > 2) { taps = []; $('hud').hidden = !$('hud').hidden; } }; $('leds').addEventListener('pointerdown', hudTap); $('dScore').addEventListener('pointerdown', hudTap); if (/fps/.test(location.hash)) $('hud').hidden = false;
function hud(raw, now, ms, drew) {
  if (m.on && raw < .5) { W.n++; W.t += raw; W.b[0]++; W.b[1] += raw; if (W.b[1] > .5) { W.low = Math.min(W.low, W.b[0] / W.b[1]); W.b = [0, 0]; } } if ($('hud').hidden) { F.length = 0; return; }
  if (G.mode === 'done') { if (now - hudT > 400) { hudT = now; if (W.t > 1) show(Math.round(W.n / W.t) + ' FPS', `whole weld, low ${Math.round(Math.min(W.low, W.n / W.t))}, sharp ${Math.round(sharp.q * 100)}%`, W.n / W.t < 40); } return; } if (!drew) return;
  F.push([now, raw, ms]); while (F.length && now - F[0][0] > 2000) F.shift(); if (now - hudT < 400 || F.length < 5) return; hudT = now; const fps = F.length / F.reduce((a, q) => a + q[1], 0), worst = 1 / Math.max(...F.map(q => q[1])), cpu = F.reduce((a, q) => a + q[2], 0) / F.length; show(Math.round(fps) + ' FPS', `low ${Math.round(worst)}, sharp ${Math.round(V.q * 100)}%, cpu ${cpu.toFixed(0)} ms, weld ${tickMs.toFixed(1)}`, fps < 40);
}

/* ---------- the loop ---------- */
let last = performance.now(), acc = 0, drew = true, tickMs = 3, rt = 0;
function frame(now) {
  const raw = (now - last) / 1000; last = now; const t0 = performance.now(); if (document.hidden || $('paused').open || G.mode === 'idle') return;
  const still = G.mode === 'done' && V.rest > 1, q = still ? 1 : drew ? sharp.step(raw, now) : sharp.q; if (q !== V.q) { V.q = q; V.ratio(); if (still) V.rest = 1; }      // full sharpness once the finished weld sits still. Resizing wipes the canvas, so it has to draw once more
  const most = tickMs < 4 ? 8 : tickMs < 7 ? 5 : 3; acc += G.mode === 'done' && m.offT > 6 ? 0 : Math.min(most / 60, Math.max(0, raw)); let n = 0; const c0 = performance.now(); while (acc >= 1 / 60 - 1e-4 && n < most) { n++; tick(1 / 60); acc -= 1 / 60; } if (n) tickMs += ((performance.now() - c0) / n - tickMs) * .1; if (n >= most) acc = 0;      // a slow picture still runs at real speed as long as the math is quick
  drew = V.draw(Math.min(.05, Math.max(.001, raw)), now / 1000, G.mode === 'done'); if (drew && G.mode === 'done' && !$('saw').hidden) dims(); if (now - rt > (G.trial ? 50 : 100)) { rt = now; read(); } if (m.pulse && G.mode !== 'done') el[0].classList.toggle('pk', m.on && (m.pulse.pps > 30 || m.peak)); snd.tick(m, G.mode !== 'done' && !G.hold); hud(raw, now, performance.now() - t0, drew);
}

/* ---------- the clipboard's buttons ---------- */
let queued = null; const start = (spec, watch) => {
  if (!V || !V.ready) { queued = [spec, watch]; $('go').textContent = 'One second'; return; }
  hands.wakeSound(); if (!watch && mc.steer === 'Tilt' && !(spec.order && help(path.p, spec.order).torch) && performance.now() - tilt.at > 400) tilt.start().then(ok => { if (ok) return; mc.steer = 'Stick'; save(); tilt.wire(false); hands.stickLabels(G.way); tell('No motion from the phone. Use the stick'); }); begin(spec, watch);
};
$('go').onclick = () => { const { spec, other } = paper.pressed(); spec ? start(spec) : other && other(); }; paper.onWatch(() => { const { see } = paper.pressed(); if (see) start(see, true); });
paper.onSell(sell); openTill(done => { if (G.mode === 'idle') paper.draw(done ? 'flip' : ''); machine.redraw(); });
$('bLog').onclick = paper.wall; $('bSet').onclick = () => { const { spec } = paper.pressed(); machine.open(spec?.joint === 'free' || !spec ? 110 : paper.told(spec.joint, spec.way || 'line'), () => { paper.draw(); $('bSet').focus({ preventScroll: true }); }); };
export const P = window.__sd = { G, begin, home, tick, read, sharp, frame, fit, hands, paper, machine, path, mc, records, book, get V() { return V; }, get m() { return m; }, get mode() { return G.mode; } };

/* ---------- open the shop ---------- */
snd.set(mc.sound); $('go').dataset.hold = 'Opening the shop'; paper.draw();
const boot = async () => {
  try {
    V = new Scene3D($('gl'), './'); G.V = V; m = G.m = new Weld('line', 'butt'); m.ask = m.J.amps; V.shop.busy = mc.shop !== 'Quiet'; V.flash = mc.flash || 'Soft'; V.kit(CUPS[cupNow()], mc.cap); fit(); V.load(m); new ResizeObserver(fit).observe($('stage'));
    document.fonts?.load('40px Hand').catch(() => { }); await Promise.race([V.warm(), new Promise(r => setTimeout(r, 9000))]).catch(() => { }); V.ready = true; delete $('go').dataset.hold; $('go').textContent = $('go').dataset.t; if (!/manual/.test(location.hash)) V.r.setAnimationLoop(frame); if (queued) { const q = queued; queued = null; start(...q); }
  } catch (e) { console.error(e); $('go').dataset.hold = 'This browser can’t run the 3D view'; $('go').textContent = $('go').dataset.hold; $('go').disabled = true; }
};
requestAnimationFrame(() => setTimeout(boot, 30));
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /sw/.test(location.hash))) navigator.serviceWorker.register('sw.js').catch(() => { });      // keeps a copy on the phone so it opens with no signal
