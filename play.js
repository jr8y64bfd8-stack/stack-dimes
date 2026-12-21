import { SteadyHand } from './motion.js?v=9';
import { Rhythm, medals, record, daily } from './trials.js?v=9';
import { logbook } from './logbook.js?v=9';
// 3D test page: controls, machine settings, frame counter and flow. The weld is sim.js and bead.js, the same files the game uses.
import { Scene3D } from './scene3d.js?v=9';
import { SHAPE, ORDER, toYZ } from './joints.js?v=9';
import { snd } from './sound.js?v=9';
import { CUPS, CAPS, walks } from './cups.js?v=9';
import { Tube, AROUND } from './tube.js?v=9';

// Sharpness, the same rule the game uses
const sharp = {
  q: .8, avg: 1 / 60, cap: 0, at: 0, wait: 4000, from: 0, probe: 0, raised: -1e9,
  reset(now) { this.avg = 1 / 60; this.cap = 0; this.at = now + 1500; this.wait = 4000; this.from = this.probe = 0; },
  step(raw, now) {                                            // raw = seconds since the last frame, now = ms. Returns the sharpness to use, 0.5 to 1
    if (!this.at) this.at = now + 1500;
    if (raw <= 0) return this.q; if (raw > .25) { if ((this.hang = (this.hang || 0) + 1) < 4) return this.q; raw = .25; } else this.hang = 0;   // one long gap is a tab switch, a run of them is a slow phone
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
    else if (this.q < 1 && a < Math.max(1 / 52, this.cap * 1.12) && since > this.wait) { this.raised = now; set(this.q > .79 ? 1 : this.q / .82); }
    else if (now - this.raised > 12000 && this.q === 1) this.wait = 4000;
    return this.q;
  }
};

const { Weld, Bot, X0, X1 } = TIG, $ = id => document.getElementById(id), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('dimes.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('dimes.' + k, JSON.stringify(v)); } catch { } } };
let FULL = 150; const FH = 68, NEUTRAL = .102, fr = v => { const n = Math.round(v * 32); if (n <= 0) return '0"'; let a = n, b = 32; while (a % 2 === 0 && b > 1) { a /= 2; b /= 2; } return b === 1 ? a + '"' : `${a}/${b}"`; };
let V, m, bot, mode = 'idle', amps = 0, tx = 0, ty = 0, moved = 0, pws = 0;

/* ---------- controls: the same pedal, dab and stick as the game ---------- */
const deck = $('deck'), pad = $('pad'), nub = $('nub'), ped = $('pedal'), foot = $('foot'), dabB = $('dab'), dir = store.get('hand', 'Right') === 'Left' ? 1 : -1; deck.classList.toggle('lefty', dir > 0); pad.classList.add('side');
const setAmps = v => { amps = Math.max(0, Math.min(FULL, v)); if (amps < 8) amps = 0; foot.style.bottom = FH / 2 + (ped.clientHeight - FH) * amps / FULL + 'px'; foot.firstChild.textContent = Math.round(amps) || 'Off'; ped.setAttribute('aria-valuenow', Math.round(amps)); };
const torch = (dx, dy) => { tx = dx; ty = dy; const q = Math.hypot(dx, dy), k = q ? Math.min(30, q * .5) / q : 0; nub.style.transform = `translate(${dx * k}px,${dy * k}px)`; };
const marks = () => { ped.querySelectorAll('i,span').forEach(e => e.remove()); const h = ped.clientHeight - FH, pu = m.pulse, st = pu ? FULL / 4 : 25; for (let a = 0; a <= FULL + .01; a += st) { const i = document.createElement('i'); i.style.bottom = FH / 2 - 1 + h * a / FULL + 'px'; ped.prepend(i); const q = Math.round(a / st); if (q % 2 === 0) { const s = document.createElement('span'); s.textContent = !a ? 'Off' : pu ? (q === 4 ? 'Max' : '50%') : a; s.style.bottom = FH / 2 - 8 + h * a / FULL + 'px'; ped.prepend(s); } } };
// The iPhone clicks when a real finger flips a switch, and that is the only buzz it gives a web page. So there is an invisible switch lying on the Filler button:
// every dab flips it. It only works if nothing cancels the touch. Other phones get a plain short vibration when the rod goes in
const tick1 = $('tick'), clicks = 'switch' in HTMLInputElement.prototype; if (!clicks && !/tick/.test(location.hash)) tick1.hidden = true;
const pauseBox = $('paused'), playing = () => mode === 'play' && !pauseBox.open && !document.hidden;
const releases = [];
const grab = (el, down, move, up) => {
  let id = null;
  const release = e => {
    if (id === null || (e && e.pointerId !== id)) return;
    const old = id;
    id = null;
    try { if (el.hasPointerCapture(old)) el.releasePointerCapture(old); } catch {}
    up(e);
  };
  releases.push(release);
  el.addEventListener('pointerdown', e => {
    if (!playing() || id !== null || e.button !== 0) return;
    id = e.pointerId;
    try { el.setPointerCapture(id); } catch {}
    if (e.target !== tick1) e.preventDefault();
    down(e);
  });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  // Window also receives releases outside the deck if capture failed.
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, release, true);
  el.addEventListener('lostpointercapture', e => { if (e.target === el) release(e); });
};
let pd = null, off = 0; const pv = e => { const r = ped.getBoundingClientRect(); return (r.bottom - FH / 2 - e.clientY) / (r.height - FH) * FULL; };
grab(pad, e => { if (tilt.on) return tilt.zero(); pd = [e.clientX, e.clientY]; torch(0, 0); }, e => { if (!tilt.on) torch(e.clientX - pd[0], e.clientY - pd[1]); }, () => { if (!tilt.on) torch(0, 0); });
grab(ped, e => { const v = pv(e); off = Math.abs(v - amps) < 24 ? amps - v : 0; setAmps(v + off); }, e => setAmps(pv(e) + off), () => { });
// Preserve a quick tap even if both events land between simulation frames.
let dabPending = false, fingerDown = false;
grab(dabB, () => { dabPending = fingerDown = m.dab = true; dabB.classList.add('down'); }, () => { }, e => {
  fingerDown = false;
  if (e?.type !== 'pointerup') dabPending = false;
  m.dab = !!keys.space;
  dabB.classList.remove('down');
});
for (const n of ['contextmenu', 'selectstart', 'dblclick']) deck.addEventListener(n, e => e.preventDefault()); deck.addEventListener('touchstart', e => { if (e.target !== tick1) e.preventDefault(); }, { passive: false });
const keys = {}, kb = (e, d) => { const k = e.key === ' ' ? 'space' : e.key.toLowerCase(); if (!playing() || (d && (e.metaKey || e.ctrlKey || e.altKey)) || !['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 's', 'space'].includes(k)) return; e.preventDefault(); if (d && e.repeat) return; keys[k] = d; if (k === 'space' && !m.noRod) { m.dab = d || fingerDown; if (d) dabPending = true; } if (k.startsWith('arrow')) torch(((keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0)) * 45, ((keys.arrowdown ? 1 : 0) - (keys.arrowup ? 1 : 0)) * (m.kind === 'weave' ? 46 : 28)); }; addEventListener('keydown', e => kb(e, true)); addEventListener('keyup', e => kb(e, false));
const steer = () => { if (tilt.on) return; if (free()) { const q = Math.hypot(tx, ty), p = Math.max(0, q - 7) / 60, v = m.on ? Math.min(12, 7.5 * Math.pow(p, 1.25)) : Math.min(60, 42 * Math.pow(p, 1.2)); return drive(q ? -tx / q * v : 0, q ? ty / q * v : 0); } const f = -tx, a = Math.max(0, Math.abs(f) - 6) / 60, v = Math.min(12, 6.6 * Math.pow(a, 1.3)); if (m.kind === 'weave') { const w = Math.min(7, 3.8 * Math.pow(a, 1.2)); m.vt = (f < 0 ? -Math.min(4, w) : w) / 60; m.yt = ty / 46 * m.J.swing; m.zt = NEUTRAL; if (m.walk) m.walk.step = .07 * (1 + Math.max(-.7, Math.min(1.1, (f < 0 ? f + 6 : Math.max(0, f - 6)) / 60))); return; } m.vt = (f < 0 ? -Math.min(4, v) : v) / 60; m.zt = Math.max(0, Math.min(.30, NEUTRAL - Math.sign(ty) * Math.max(0, Math.abs(ty) - 5) * .0017)); };   // sideways = travel, the way the torch moves on screen

/* ---------- tilt: the phone does one job at a time, so it can't run away from you ----------
   Stringer: lean left to travel, level to stop. How hard you lean sets the speed and the arc length holds itself. Lean right and it backs up, slower.
   Weave and walk the cup: rock the phone away and back. Every rock steps it ahead, or back if you're leaning well to the right. */
const R2 = Math.PI / 180, tilt = {
  on: false, at: 0, raw: null, lv: null, x: 0, y: 0, v: 0, s: 0, go: 0,
  hear(e) {
    if (e.beta == null || e.gamma == null) return; const b = e.beta * R2, g = e.gamma * R2, dx = Math.cos(b) * Math.sin(g), dy = -Math.sin(b), dz = -Math.cos(b) * Math.cos(g), a = (screen.orientation ? screen.orientation.angle : window.orientation || 0) * R2, x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a);      // down, as seen on the screen
    tilt.raw = [Math.asin(Math.max(-1, Math.min(1, x))) / R2, Math.atan2(-y, -dz) / R2]; tilt.at = performance.now();
  },
  zero() { if (this.raw) { this.lv = [...this.raw]; hand.level = this.raw[1]; hand.trim = 0; } },
  async start() {                                               // has to run straight from a tap: the iPhone asks for permission
    if (!('DeviceOrientationEvent' in window)) return false; try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return false; } catch { return false; }
    removeEventListener('deviceorientation', this.hear); addEventListener('deviceorientation', this.hear); this.at = 0; for (let i = 0; i < 30 && !this.at; i++) await new Promise(r => setTimeout(r, 50)); return !!this.at;
  },
  steer(dt) {
    if (!this.raw) { m.vt = 0; return; } const [r, p] = this.raw, L = this.lv ||= [0, p], wrap = v => (v + 540) % 360 - 180, ez = t => 1 - Math.exp(-dt / t), wet = m.on && (m.pw >= .12 || m.path > .03), lim = (v, a) => Math.max(-a, Math.min(a, v)); m.zt = NEUTRAL;
    if (free()) {                                    // roll the ball: both ways at once, flat is stop. Up and down is measured from how you held it when you started
      if ((this.age = (this.age || 0) + dt) < 1.2) L[1] += wrap(p - L[1]) * ez(.2); const a = r - L[0], b = -wrap(p - L[1]), q = Math.hypot(a, b), v = q < 4 ? 0 : m.on ? Math.min(8, (q - 4) * .5) : Math.min(34, (q - 4) * 2.4); this.vx = (this.vx || 0) + ((q ? -a / q * v : 0) - (this.vx || 0)) * ez(.09); this.vy = (this.vy || 0) + ((q ? -b / q * v : 0) - (this.vy || 0)) * ez(.09);
      this.x += (lim(a, 18) * 3.33 - this.x) * ez(.04); this.y += (lim(-b, 18) * 3.33 - this.y) * ez(.04); torch(this.x, this.y); return drive(Math.abs(this.vx) < .04 ? 0 : this.vx, Math.abs(this.vy) < .04 ? 0 : this.vy);
    }
    if (m.kind !== 'weave') {                                   // sideways is measured from true level, so level always means stop
      const a = r - L[0], want = wet ? Math.min(6, Math.max(0, -a - 4) * .5) - Math.min(4, Math.max(0, a - 5) * .4) : 0; this.v += (want - this.v) * ez(Math.abs(want) < Math.abs(this.v) ? .08 : want < 0 ? .22 : .16); m.vt = Math.abs(this.v) < .05 ? 0 : this.v / 60;
      this.x += (lim(a, 18) * 3.33 - this.x) * ez(.04); this.y += -this.y * ez(.1); torch(this.x, this.y); const t = Math.abs(a) < 4 ? 'level' : `${Math.round(Math.abs(a))}° ${a < 0 ? 'left' : 'right'}`; if ($('pD').textContent !== t) $('pD').textContent = t; return;
    }
    L[1] += wrap(p - L[1]) * ez(wet ? 2.5 : .25); const q = wet ? lim(wrap(p - L[1]) / 8, 1) : 0, was = this.s; this.s += (q - this.s) * ez(.05); m.yt = this.s * m.J.swing;      // the middle of the rock follows how you hold it, and a full rock is a full swing, so every one comes out the same width
    this.go += (Math.abs(this.s - was) / dt * .0133 - this.go) * ez(.5); const lean = r - L[0]; this.rev = lean > (this.rev ? 9 : 14); const way = this.rev ? -.7 : 1; if (m.walk) m.walk.step = .07 * way; else m.vt = wet ? Math.min(4 / 60, this.go) * way : 0; { const t = this.rev ? 'Backing up' : 'Rock'; if ($('pD').textContent !== t) $('pD').textContent = t; } this.x += -this.x * ez(.1); this.y = this.s * 44; torch(this.x, this.y);
  }
};
/* ---------- free weld: a plate, some soapstone and any direction you want ---------- */
const PLAN = { blank: 'Blank', circle: 'Circle', square: 'Square', heart: 'Heart', star: 'Star', word: 'Word' }, PLANT = { blank: 'A blank 5 x 3 plate. Weld anything you want on it.', circle: 'One loop. Keep the same speed all the way around.', square: 'Four straight runs and four corners.', heart: 'Two curves, a notch and a point.', star: 'Ten straights and ten sharp corners.', word: 'Up to 6 letters. Stop the arc between strokes.' };
let lines = [], segs = [], gaps = [], run = 0, zero = 0; const free = () => m.kind === 'free' && !m.tube, word = () => (mc.word || '').toUpperCase().replace(/[^A-Z0-9&\- ]/g, '').trim().slice(0, 6) || 'TIG';
const layout = k => { const L = TIG.PLATES.free.L, l = k === 'square' ? [[[1.4, .4], [3.6, .4], [3.6, 2.6], [1.4, 2.6], [1.4, .4]]] : TIG.layout(k, word()); return l.map(p => p.map(q => [L - q[0], q[1]])); };      // the model runs right to left, the way a right hander travels
function chalk(k) { lines = layout(k); segs = []; for (const l of lines) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > 1e-4) segs.push([a[0], a[1], (b[0] - a[0]) / d, (b[1] - a[1]) / d, d]); } const s = lines[0] ? lines[0][0] : [m.L / 2, m.YC]; m.x = m.ax = m.mx = s[0]; m.y = m.ay = m.my = m.frontY = s[1]; m.front = m.x + .03; }
const near = () => { let best = null; for (const [x, y, ux, uy, d] of segs) { const t = Math.max(0, Math.min(d, (m.x - x) * ux + (m.y - y) * uy)), ex = x + ux * t - m.x, ey = y + uy * t - m.y, e = Math.hypot(ex, ey); if (!best || e < best[0]) best = [e, ex, ey, ux, uy]; } return best; };
// gx, gy: which way and how fast, in/min. Along the chalk it leans you back onto the line a little, like dragging your hand on the plate. Push across it and it lets go
const drive = (gx, gy) => { const v = Math.hypot(gx, gy); m.zt = .10; if (m.on && v > .5) { const n = near(); if (n && n[0] < .16) { const al = ((gx * n[3] + gy * n[4]) / v) ** 2, k = al * al * Math.min(1, v / 3) * 26; gx += n[1] * k; gy += n[2] * k; } } m.vt = gx / 60; m.vyt = gy / 60; };
const trig = { on: false, a: 0, set(v) { if (this.on === v) return; this.on = v; $('trig').classList.toggle('on', v); $('trig').firstChild.textContent = v ? 'Stop' : 'Arc'; $('trig').lastChild.textContent = v ? 'arc is on' : 'tap to start'; }, step(dt) { if (this.on) this.a = amps; else this.a = Math.max(0, this.a - Math.max(60, amps) / .7 * dt); m.at = this.a; } };      // like the torch switch on 4T: taps on at the amps you set, tapers itself off when you stop
function coachFree() {
  const PW = m.pulse ? pws : m.pw; if (m.area > .10 && m.on) return say('About to blow through. Move or back off!', true);
  if (!m.on) { if (trig.a > 1) return say(''); const n = near(); if (!m.everOn) return say(lines.length ? 'You’re on stroke 1. Tap Arc to start' : 'Pick a spot, then tap Arc'); return say(m.offT < .8 ? '' : lines.length ? (n && n[0] < .07 ? 'On the chalk. Tap Arc' : 'Move to the next stroke, or tap Done') : 'Move anywhere and tap Arc, or tap Done'); }
  if (PW < .12) return say(m.t - moved < .5 && m.path > .2 ? 'Puddle’s small. Slow down or add amps' : 'Let the puddle wet out'); if (PW > .29) return say('Puddle’s wide. Move or ease the heat off', true);
  if (!m.noRod && m.t - m.lastDab > 2.4 && m.rod < .5) return say('Needs filler. Tap it in'); say('');
}
/* ---------- jobs: the part comes fit up and tacked, so all you do is weld it ---------- */
const JOBS = { exhaust: { joint: 'tube', name: 'Exhaust', what: '2" stainless exhaust tube, 16 gauge. Tacked, purged and on the positioner. One weld, all the way around.' } };
function coachTube() {
  const pu = m.pulse, PW = pu ? pws : m.pw, J = m.J, bare = m.noRod, left = m.X0 + AROUND - m.x;
  if (!m.everOn) return say(pu ? 'Slide the heat all the way up to strike' : `Slide the heat up to ${m.ask} A to strike`); if (!m.on) return say(m.done ? '' : m.x > m.X1 - .2 ? 'Hold still. Gas is covering the crater' : m.offT > .7 ? 'You’re not around yet. Heat back up and keep going' : '');
  if (m.done) return say(''); if (PW > J.max * .9) return say('About to blow through. Back off!', true); if (m.gap < .032) return say('Too tight. You’re about to dip it', true); if (m.x > m.X1 - .03) return say('Tied in. Ease the heat down to zero'); if (m.gap > .175) return say(trial && tilt.on ? 'Long arc. Tip down slightly' : 'Long arc. Pull the stick down', true); if (PW > J.max * .80) return say('Puddle’s wide. Ease the heat off', true);
  const going = m.dabs.length || bare && m.path > .2; if (PW < .085) return say(going ? 'Puddle’s dying. Slow down or add amps' : 'Hold it there. Let the puddle wet out', !!going);
  if (left < .02) return say('That’s your start. Run over it a little'); if (left < .45) return say('Here comes your start. Weld right over it'); if (!bare && !m.dabs.length) return say('Puddle’s ready. Tap Filler, then push the stick left'); if (bare && m.path < .1 && m.vt < .004) return say('Puddle’s ready. No rod, push the stick left');
  if (!bare && m.t - m.lastDab > 2.1) return say('Needs filler. Tap it in'); if (m.vt > 8.5 / 60) return say('Too fast', true); if (m.vt < .004 && m.t - moved > 2) return say('Keep it moving'); const tk = m.tacks.find(x => x > m.x) - m.x; say(tk > 0 && tk < .22 ? 'Tack coming up. Weld right over it' : '');
}
/* ---------- a little coaching ---------- */
let sayT = 0; const tell = t => { if (mode !== 'play') return; $('say').textContent = t; $('say').className = 'warn'; sayT = performance.now() + 1100; }, say = (t, w) => { t = ST(t); const n = performance.now(); if (n - sayT < 600 || $('say').textContent === t) return; sayT = n; $('say').textContent = t; $('say').className = w ? 'warn' : ''; };
const ST = (t, on = tilt.on) => on ? t.replace('push the stick left', 'lean the phone left').replace('Rock the stick up and down', 'Rock the phone away and back').replace('Ease the stick left to move ahead', 'Keep rocking. Each rock moves it ahead') : t;
function coach() {
  if (free()) return coachFree(); if (m.tube) return coachTube();
  const pu = m.pulse, PW = pu ? pws : m.pw, bare = m.noRod, near = X1 - m.x;
  const no = V.d.layers.length, pre = no > 1 ? `Pass ${no}. ` : ''; if (!m.everOn) return say(pre + (pu ? 'Slide the heat all the way up to strike' : `Slide the heat up to ${m.ask} A to strike`)); if (!m.on) return say('Hold still. Gas is covering the crater');
  if (trial && m.dabs.length === 1 && m.t - m.lastDab < .02) sayT = 0;
  if (m.kind === 'weave') return coachWeave(PW, bare, near);
  if (PW > m.J.blow * .88) return say('About to blow through. Back off!', true); if (m.gap < .032) return say('Too tight. You’re about to dip it', true);
  if (near < .03) return say('At the mark. Ease the heat down to zero'); if (m.gap > .175) return say(trial && tilt.on ? 'Long arc. Tip down slightly' : 'Long arc. Pull the stick down', true); if (PW > m.J.blow * .76) return say('Puddle’s wide. Ease the heat off', true);
  const going = m.dabs.length || bare && m.path > .2; if (PW < .085) return say(going ? 'Puddle’s dying. Slow down or add amps' : 'Hold it there. Let the puddle wet out', !!going);
  if (bare) { if (near < .22) return say('Stop mark coming up'); if (m.vt > 8 / 60) return say('Too fast', true); if (m.vt < .004 && m.t - moved > 1.6) return say(m.path < .1 ? 'Puddle’s ready. No rod, push the stick left' : 'Keep it moving'); return say(''); }
  if (!m.dabs.length) return say(pu && pu.pps <= 3 ? 'Puddle’s ready. Tap Filler on the high pulse, push the stick left' : 'Puddle’s ready. Tap Filler, then push the stick left'); if (near < .22) return say('Stop mark coming up');
  if (m.t - m.lastDab > 2.1) return say('Needs filler. Tap it in'); if (m.vt > 8 / 60) return say('Too fast', true); if (m.vt < .004 && m.t - moved > 2.2) return say('Keep it moving'); say('');
}

let swung = 0, fed = 0, nrev = 0;
function coachWeave(PW, bare, near) {
  const wk = m.walk, going = m.dabs.length || bare && m.path > .2; if (m.area > m.J.blow * .36) return say('About to blow through. Back off!', true); if (near < .03) return say('At the mark. Ease the heat down to zero');
  if (PW < .12) return say(going ? 'Puddle’s dying. Slow down or add amps' : 'Hold it there. Let the puddle wet out', !!going); if (!m.dabs.length && !bare) return say('Puddle’s ready. Hold Filler to lay it in'); if (bare && m.path < .05) return say('Puddle’s ready. No rod, just rock it and move');
  if (m.t - swung > 1.6) return say(wk ? 'Rock the stick up and down. Each rock walks it ahead' : 'Rock the stick up and down to weave'); if (!bare && m.t - fed > 1.2) return say('Keep the rod in. Hold Filler');
  if ((wk ? m.v : m.vt) > 4.4 / 60) return say(wk ? 'Walking too fast. Slower rocks' : 'Too fast for a weave', true); if (!wk && m.vt < .004 && m.t - moved > 1.8) return say('Ease the stick left to move ahead'); say(near < .22 ? 'Stop mark coming up' : '');
}

/* ---------- the machine: pulse and filler. Same numbers as the game ---------- */
const HZ = [.5, .6, .8, 1, 1.2, 1.5, 1.8, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 18, 20, 25, 33, 50, 75, 100, 125, 150, 200, 300, 500], LIM = { weld: [15, 250, 5], pon: [10, 90, 5], pamp: [5, 95, 5] };
const mc = Object.assign({ joint: 'tee', way: 'line', pulse: false, weld: 200, hz: 1.5, pon: 50, pamp: 30, fill: 'Rod', flash: null, sound: 'Low', cup: 'big', cap: 'long', shop: 'Busy', steer: 'Stick', job: 'joint', plan: 'word', word: '', task: 'exhaust', best: {} }, store.get('mc3', {})); if (!SHAPE[mc.joint]) mc.joint = 'tee'; const WAYS = { line: 'Stringer', weave: 'Weave', walk: 'Walk cup' }, WAYT = { weave: 'Rock the stick up and down to weave. Hold Filler.', walk: 'Rock the stick up and down and the cup walks itself. Hold Filler.' }; if (!WAYS[mc.way]) mc.way = 'line'; if (!CUPS[mc.cup]) mc.cup = 'big'; if (!CAPS[mc.cap]) mc.cap = 'long'; if (!PLAN[mc.plan]) mc.plan = 'word'; if (!JOBS[mc.task]) mc.task = 'exhaust'; const canTilt = self === top && 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches; if (!canTilt) mc.steer = 'Stick';      // a page inside another page isn't allowed to feel the phone move
const canWalk = j => walks(TIG.JOINTS[j], CUPS[mc.cup]), WAY = () => mc.way === 'walk' && !canWalk(mc.joint) ? 'weave' : mc.way, heat = (j, k) => k === 1 ? TIG.JOINTS[j].amps : Math.round(TIG.JOINTS[j].amps * k / 5) * 5, NEED = () => mc.job === 'free' ? 110 : mc.job === 'job' ? TIG.JOINTS[JOBS[mc.task].joint].amps : heat(mc.joint, mc.joint === 'lap' && WAY() !== 'line' ? 1.1 : 1), avg = () => mc.weld * (mc.pon / 100 + mc.pamp / 100 * (1 - mc.pon / 100));
const hzT = v => v % 1 ? v.toFixed(1) : String(v), pulseOf = () => mc.pulse ? { peak: mc.weld, base: Math.max(5, mc.weld * mc.pamp / 100), pps: mc.hz, on: mc.pon / 100 } : null;
let swap = '';
const hand = new SteadyHand(), book = store.get('trials', {});
const today = () => daily(new Date(), ORDER);
let choice = today().key, trial = null;
function trialMenu() {
  const active = mc.job === 'trial', d = today();
  $('trialPanel').hidden = !active;
  $('wy').parentElement.hidden = active;
  for (const button of document.querySelectorAll('#jt button')) {
    if (!active) { delete button.dataset.rank; continue; }
    const key = button.dataset.j;
    button.setAttribute('aria-pressed', key === choice);
    const best = book[key];
    button.dataset.rank = (d.key === key ? 'Today' : '') +
      (best ? (d.key === key ? ' · ' : '') + medals[best.rank] : d.key === key ? '' : '—');
  }
  if (!active) return;
  $('pu').hidden = $('avg').hidden = true;
  const streak = book.day >= d.day - 1 ? book.streak : 0;
  const best = book[choice];
  $('jn').textContent = TIG.JOINTS[choice].name + ' · ' + TIG.JOINTS[choice].note +
    (best ? ' · Best ' + best.score + ' · ×' + best.chain : '');
  $('daily').textContent = (book.day === d.day ? 'Daily earned' : 'Daily · ' + TIG.JOINTS[d.key].name) +
    (streak ? ' · ' + streak + 'd streak' : '');
  $('brief').textContent = 'Counter drift ' + (mc.steer === 'Tilt' ? 'by tipping forward or back' : 'with the stick') +
    '. Tap Filler in the green zone to chain even gaps. Finish the stringer with the score and chain below. Gold needs zero dips and 85% steady travel (0.080–0.120 in).';
}
function pace() {
  const gap = trial.rhythm.distance(m);
  const cue = !m.on ? 'Ready' : trial.rhythm.last == null ? (m.pw > .11 ? 'Dab' : 'Wait') : gap < .06 ? 'Travel' : gap <= .11 ? 'Dab' : 'Late';
  const trim = !m.on ? 'Arc gap' : m.gap < .085 ? 'Raise' : m.gap > .115 ? 'Lower' : 'Steady';
  const level = trim + (trial.rhythm.moving ? ' ' + trial.rhythm.hold + '%' : '');
  if ($('level').textContent !== level) {
    $('level').textContent = level;
    $('level').classList.toggle('adjust', trim === 'Raise' || trim === 'Lower');
  }
  const label = cue + ' ×' + trial.rhythm.chain;
  if ($('chain').textContent !== label) $('chain').textContent = label;
  $('pace').style.setProperty('--pos', Math.max(0,Math.min(99,Math.round(gap/.15*100)))+'%');
}
function dial() {                                               // show the settings and keep them for next time
  store.set('mc3', mc); const on = mc.pulse; $('pl').lastChild.textContent = on ? 'On' : 'Off'; $('pl').setAttribute('aria-pressed', on); $('fl').lastChild.textContent = mc.fill; $('fx').lastChild.textContent = mc.flash === 'Real' ? 'Real' : 'Soft'; $('fx').hidden = $('pu').hidden = $('avg').hidden = !on;
  for (const [k, v] of [['weld', mc.weld], ['hz', hzT(mc.hz)], ['pon', mc.pon], ['pamp', mc.pamp]]) document.querySelector(`.st[data-k=${k}] b`).textContent = v;
  const a = Math.round(avg()), d = a - NEED(), jn = SHAPE[mc.job === 'free' ? 'free' : mc.job === 'job' ? JOBS[mc.task].joint : mc.joint].noun; $('avg').textContent = `Averages ${a} A. ${Math.abs(d) <= 10 ? `Right for this ${jn}.` : `This ${jn} wants about ${NEED()}, so it’ll run ${d > 0 ? 'hot' : 'cold'}.`}`; document.querySelectorAll('#jt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.j === mc.joint)); const fr0 = mc.job === 'free', jb0 = mc.job === 'job'; $('jl').hidden = !jb0; document.querySelectorAll('#jl button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.t === mc.task); const n = mc.best[b.dataset.t]; if (b.dataset.t) b.lastChild.textContent = n ? `Best ${n}` : 'Ready to weld'; }); $('start').classList.toggle('tight', fr0 && mc.pulse); $('jt').hidden = $('wy').hidden = fr0 || jb0; $('fp').hidden = !fr0; $('word').hidden = !fr0 || mc.plan !== 'word'; document.querySelectorAll('#jb button').forEach(b => b.setAttribute('aria-pressed', b.dataset.j === mc.job)); document.querySelectorAll('#fp button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === mc.plan)); $('jn').textContent = jb0 ? JOBS[mc.task].what : fr0 ? PLANT[mc.plan] : TIG.JOINTS[mc.joint].note + (WAY() === 'line' ? '' : '. ' + ST(WAYT[WAY()], mc.steer === 'Tilt')); $('wy').lastChild.textContent = WAYS[WAY()]; $('avg').className = Math.abs(d) > 10 ? 'off' : ''; if (V) { V.flash = mc.flash || 'Soft'; V.shop.busy = mc.shop !== 'Quiet'; if (jb0 && V.U) V.prep(true); }
  $('cp').lastChild.textContent = `${CUPS[mc.cup].name}, ${CAPS[mc.cap].name.toLowerCase()}`; $('tl').hidden = !canTilt; $('tl').lastChild.textContent = mc.steer; $('sh').lastChild.textContent = mc.shop; trialMenu(); if (swap) { $('jn').textContent = swap; swap = ''; }
}
const hush = () => { const b = $('snd'); snd.set(mc.sound); mc.sound = snd.level; b.dataset.v = mc.sound; b.setAttribute('aria-label', `Sound: ${mc.sound}. Tap to change`); };
$('snd').onclick = () => { mc.sound = { Low: 'High', High: 'Off', Off: 'Low' }[mc.sound]; hush(); store.set('mc3', mc); snd.start(); if (mc.sound !== 'Off') setTimeout(() => snd.drop({ pw: .2 }), 60); };      // plays one dip so you can hear how loud it is
const beatN = () => .085 * mc.hz / (4 / 60);                     // pulses per dab at a normal 4 in/min
const fitAmps = () => { mc.weld = Math.max(15, Math.min(250, Math.round(NEED() / (mc.pon / 100 + mc.pamp / 100 * (1 - mc.pon / 100)) / 5) * 5)); };
$('pl').onclick = () => { mc.pulse = !mc.pulse; if (mc.pulse) { fitAmps(); if (!mc.flash) { $('warn').hidden = false; $('wSoft').focus(); } } dial(); }; $('fl').onclick = () => { mc.fill = mc.fill === 'Rod' ? 'None' : 'Rod'; dial(); };
$('wy').onclick = () => { const l = ['line', 'weave', ...(TIG.JOINTS[mc.joint].walk ? ['walk'] : [])]; mc.way = l[(l.indexOf(WAY()) + 1) % l.length]; if (mc.way === 'walk' && !canWalk(mc.joint)) { const c = CUPS[mc.cup]; swap = `Swapped your ${c.name} for the #10 lava. ${c.glass ? 'Glass isn’t for walking.' : 'A #6 only walks down in a groove or a corner.'} ${ST(WAYT.walk, mc.steer === 'Tilt')}`; mc.cup = 'lava'; } if (mc.pulse) fitAmps(); dial(); };
document.querySelectorAll('#jb button').forEach(b => { b.onclick = () => { if (mc.job === b.dataset.j) return; const prior = mc.job, wasTrial = prior === 'trial';
    mc.job = b.dataset.j;
    if (mc.job === 'trial') { choice = today().key; mc.priorJob = prior; }
    else if (mc.pulse && (!wasTrial || mc.job !== mc.priorJob)) fitAmps(); dial(); }; }); document.querySelectorAll('#fp button').forEach(b => { b.onclick = () => { mc.plan = b.dataset.p; dial(); if (mc.plan === 'word' && !mc.word) $('word').focus(); }; });
$('word').value = mc.word; $('word').oninput = () => { const v = $('word').value.toUpperCase().replace(/[^A-Z0-9&\- ]/g, '').slice(0, 6); if (v !== $('word').value) $('word').value = v; mc.word = v; store.set('mc3', mc); }; $('word').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('word').blur(); };
document.querySelectorAll('#jt button').forEach(b => { b.onclick = () => { if (mc.job === 'trial') { choice = b.dataset.j; dial(); return; } if (mc.joint === b.dataset.j) return; mc.joint = b.dataset.j; if (mc.pulse) fitAmps(); dial(); }; });
$('sh').onclick = () => { mc.shop = mc.shop === 'Quiet' ? 'Busy' : 'Quiet'; dial(); };
const noTilt = t => { tilt.on = false; mc.steer = 'Stick'; swap = t; dial(); }, NOPE = 'The phone didn’t share its motion, so you’re on the stick. Close the page, open it again and tap Allow.';
$('tl').onclick = async () => { if (mc.steer === 'Tilt') { mc.steer = 'Stick'; return dial(); } if (!await tilt.start()) return noTilt(NOPE); mc.steer = 'Tilt'; swap = `${mc.job === 'trial' ? 'Lean left to travel. Tip up to raise the torch or down to lower it.' : mc.job === 'job' ? 'Lean the phone left to travel, level to stop, right to back up.' : mc.job === 'free' ? 'Tip the phone any way and the torch rolls that way. Flat is stop.' : WAY() === 'line' ? 'Lean the phone left to travel, level to stop, right to back up.' : 'Rock the phone away and back. It moves ahead on its own.'} Turn on rotation lock first.`; dial(); };
const wire = on => { tilt.on = on; tilt.lv = null; tilt.x = tilt.y = tilt.v = tilt.s = tilt.go = tilt.age = tilt.vx = tilt.vy = 0; V.o.enabled = true; V.o._pointers.length = 0; V.o._pointerPositions = {}; V.o.state = -1; deck.classList.toggle('tilt', on); pad.setAttribute('aria-label', on ? 'Tilt. Tap to make how you are holding the phone the new middle' : 'Torch stick'); };
/* ---------- the torch: cups and back caps, with pictures taken by the same 3D view ---------- */
const pics = {}, kitText = t => { $('kN').textContent = t || CUPS[mc.cup].note; };
function kit(t) { document.querySelectorAll('#kit [data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === mc.cup)); document.querySelectorAll('#kit [data-b]').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === mc.cap)); const r = $('kP'), w = r.clientWidth, d = Math.min(3, devicePixelRatio || 1); r.src = V.shot(CUPS[mc.cup], mc.cap, w * d, r.clientHeight * d); kitText(t); dial(); }
$('kC').innerHTML = Object.keys(CUPS).map(k => `<button class="key" type="button" data-c="${k}" aria-pressed="false"><img alt="">${CUPS[k].name}</button>`).join(''); $('kB').innerHTML = Object.keys(CAPS).map(k => `<button class="key" type="button" data-b="${k}" aria-pressed="false">${CAPS[k].name}</button>`).join('');
$('cp').onclick = () => { $('kit').hidden = false; kit(); $('kD').focus({ preventScroll: true }); const todo = [...document.querySelectorAll('#kC button')].filter(b => !pics[b.dataset.c]), go = () => { const b = todo.shift(); if (!b) return; const i = b.firstChild, d = Math.min(3, devicePixelRatio || 1); pics[b.dataset.c] = i.src = V.shot(CUPS[b.dataset.c], 'button', i.clientWidth * d, i.clientHeight * d, true); setTimeout(go, 30); }; setTimeout(go, 30); };
document.querySelectorAll('#kit [data-c]').forEach(b => { b.onclick = () => { const wk = WAY() === 'walk'; mc.cup = b.dataset.c; let t = ''; if (wk && !canWalk(mc.joint)) { mc.way = 'weave'; t = `${CUPS[mc.cup].note} Set the torch to Weave.`; } kit(t); }; }); document.querySelectorAll('#kit [data-b]').forEach(b => { b.onclick = () => { mc.cap = b.dataset.b; kit(); }; }); $('kD').onclick = () => { $('kit').hidden = true; $('cp').focus({ preventScroll: true }); };
$('fx').onclick = () => { if (mc.flash === 'Real') { mc.flash = 'Soft'; dial(); } else { $('warn').hidden = false; $('wSoft').focus(); } }; const setFlash = v => { mc.flash = v; $('warn').hidden = true; dial(); }; $('wSoft').onclick = () => setFlash('Soft'); $('wReal').onclick = () => setFlash('Real');
function turn(k, n) { if (k === 'hz') { let i = HZ.findIndex(q => q >= mc.hz); if (i < 0) i = HZ.length - 1; mc.hz = HZ[Math.max(0, Math.min(HZ.length - 1, i + n))]; } else { const [lo, hi, st] = LIM[k]; mc[k] = Math.max(lo, Math.min(hi, mc[k] + n * st)); } dial(); }
document.querySelectorAll('.st').forEach(e => e.querySelectorAll('button').forEach((b, i) => { b.onclick = () => turn(e.dataset.k, i ? 1 : -1); }));

/* ---------- flow ---------- */
function style(way) {
  if (m.tube) { m.walk = null; m.ask = m.J.amps; return; } if (free()) { m.walk = null; m.ask = 110; return; }                                             // stringer, weave or walking the cup. A cap gets a wider swing, up to what still ties in, and a little more heat
  const J = TIG.JOINTS[m.joint], wv = way !== 'line', n = V.d && V.d.m === m ? V.d.layers.length : 0, t = n ? V.d.toes() : [0, 0], sw = Math.max(J.swing, Math.min(.14, Math.max(-t[0], t[1]) - .05)); m.kind = wv ? 'weave' : 'line'; m.J = wv && n ? { ...J, swing: sw } : J;
  m.walk = way === 'walk' ? { step: .07, swing: sw } : null; m.ask = heat(m.joint, !wv ? 1 : n ? ['tee', 'lap', 'corner'].includes(m.joint) ? (sw > .10 ? 1.2 : 1.15) : 1 : m.joint === 'lap' ? 1.1 : 1);
}
let lastWay = 'line'; const labels = () => { const way = lastWay, t = way === 'free' ? ['Push any way', '', ''] : tilt.on ? way === 'line' ? ['Ball on the ring', 'level', ''] : ['Rock', 'Rock', ''] : way === 'walk' ? ['Rock', 'Rock', 'Step'] : way === 'weave' ? ['Swing', 'Swing', 'Travel'] : ['Long arc', 'Tight arc', 'Travel']; ['pU', 'pD', 'pF'].forEach((k, i) => { $(k).textContent = t[i]; }); pad.classList.toggle('wv', way !== 'line'); $('dabT').textContent = way === 'line' ? 'tap to add' : way === 'free' ? 'tap or hold' : 'hold to feed'; if (tilt.on && way === 'free') $('pU').textContent = 'Roll the ball'; };
// Freeze simulation time and audio together. Leave the pedal and arc switch
// latched so taking a break doesn't terminate the pass or add a restart.
function clearInputs() {
  for (const release of releases) release();
  for (const k in keys) delete keys[k];
  fingerDown = dabPending = false;
  if (mode === 'play') m.dab = false;
  torch(0, 0);
  pd = null;
  felt = false;
  trigAt = -1e9;
}
function resetClock() {
  last = performance.now();
  acc = 0;
  sharp.reset(last);
  F.length = 0;
  if (V) V.rest = 0;
}
function pause() {
  if (pauseBox.open || (mode !== 'play' && mode !== 'watch')) return;
  clearInputs();
  snd.sleep();
  $('pauseHint').textContent = mode === 'watch' ? 'The demo will pick up here.'
    : m.on ? 'Arc live at ' + Math.round(m.amps) + ' A. Be ready to travel when you resume.'
    : 'Your settings and torch position are saved for this pass.';
  $('swapHands').hidden = mode !== 'play';
  pauseBox.showModal();
}
$('swapHands').onclick = () => {
  const left = deck.classList.toggle('lefty');
  store.set('hand', left ? 'Left' : 'Right');
  $('swapHands').textContent = 'Move heat to the ' + (left ? 'left' : 'right');
};
$('pause').onclick = pause;
pauseBox.oncancel = e => e.preventDefault();
$('resume').onclick = () => {
  pauseBox.close();
  resetClock();
  snd.wake();
};
$('leave').onclick = () => $('setup').onclick();
addEventListener('blur', pause);
addEventListener('pagehide', pause);
const report = logbook(store, ORDER, PLAN, mc.best);
let demoPart = false;
function ready(kind, aim, way) {                                 // aim: undefined = a new part, otherwise another pass on this one
  clearInputs();
  if (pauseBox.open) pauseBox.close();
  $('pause').hidden = false;
  resetClock();
  const more = aim !== undefined;
  if (!more) demoPart = kind === 'watch';
  trial = !more && mc.job === 'trial' ? { rhythm:new Rhythm(), day:today(), trim:0, nextTrim:0 } : null;
  hand.reset();
  $('trialResult').hidden = true;
  $('pace').hidden = !trial;
  $('hud').hidden = !!trial;
  if (trial) way = 'line';
  aimBox(false); cutOff(); $('start').hidden = true; mode = kind; W.n = W.t = 0; W.low = 999; W.b = [0, 0]; if (!way) way = more ? 'line' : mc.job === 'free' ? 'free' : mc.job === 'job' ? 'line' : WAY(); if (!more) { m = way === 'free' ? new Weld('free') : mc.job === 'job' ? new Tube() : new Weld(way === 'line' ? 'line' : 'weave', trial ? choice : mc.joint); lines = []; segs = []; gaps = []; run = 0; if (way === 'free') chalk(kind === 'watch' && mc.plan === 'blank' ? 'word' : mc.plan); } m.gasR = CUPS[mc.cup].gas; V.kit(CUPS[mc.cup], mc.cap); style(way);
  m.pulse = trial ? null : pulseOf(); m.noRod = !trial && mc.fill === 'None'; FULL = m.pulse ? mc.weld : m.tube ? 100 : m.ask > 130 || way === 'free' ? 200 : 150; swung = fed = nrev = 0; wire(kind === 'play' && mc.steer === 'Tilt'); lastWay = way; labels(); ped.setAttribute('aria-valuemax', FULL); dabB.hidden = m.noRod; $('trig').hidden = way !== 'free'; $('col').hidden = m.noRod && way !== 'free'; deck.classList.toggle('free', way === 'free'); $('fin').hidden = way !== 'free' || kind !== 'play'; trig.on = true; trig.set(false); trig.a = 0; pws = moved = 0; $('rA').lastChild.textContent = m.pulse ? `pulse ${hzT(mc.hz)} Hz` : 'amps'; V.flash = mc.flash || 'Soft';
  if (more) V.next(aim); else { V.inspect(false); V.load(m); if (m.tube) m.tackUp(V.d); if (way === 'free') V.chalk(kind === 'watch' && mc.plan === 'blank' ? null : lines, true); V.reset(); if (way === 'free') V.d.gaps = gaps; } $('view').hidden = false; $('stage').classList.remove('look'); $('trip').hidden = !m.tube; $('say').textContent = ''; $('bar').hidden = true; deck.hidden = kind !== 'play'; $('read').hidden = false; fit(); if (kind === 'play') { marks(); setAmps(way === 'free' ? (m.pulse ? FULL : m.ask) : 0); torch(0, 0); }
}
function begin(kind) {
  ready(kind); if (trial) pace(); if (m.tube) { bot = new Bot({ lines: [[[m.X0, m.YC], [m.X1, m.YC]]], ipm: 5, pitch: m.noRod ? 9 : .085, width: .20, amps: m.ask }); return; } if (free()) { bot = new Bot({ lines, ipm: 7, pitch: .10, width: .20 }); return; } if (m.kind === 'weave') { bot = new Bot({ joint: mc.joint, amps: m.pulse ? mc.weld : m.ask, ipm: 3.2, hz: m.walk ? 1.15 : 1, jitter: .1, ...(m.noRod ? { pitch: 0 } : {}) }); return; } bot = new Bot({ joint: m.joint, amps: m.J.amps, jitter: m.pulse && mc.hz <= 6 ? .04 : .12 }); if (m.pulse && mc.hz <= 6) { const st = Math.min(5, bot.o.ipm) / 60 / mc.hz; bot.o.pitch = (Math.max(1, Math.round(.085 / st)) - .4) * st / .55; }
}
function why(r) {                                                // the one thing that cost the most points
  if (m.hole) return 'Keep moving, or ease the heat off sooner.'; if (r.part < .94) return `You made it ${Math.round(r.part * 100)}% of the way.`; const n = Math.max(1, Math.round(beatN())), slow = m.pulse && mc.hz <= 3;
  const wv = m.kind === 'weave', l = [[r.sDimes, wv ? (r.n < 8 ? 'Not much weave in that one. Keep rocking the whole way.' : 'Weave’s uneven. Same size swing, same beat.') : r.bare ? (r.ipm > 7.5 ? 'Too fast. Let each pulse overlap the last one.' : 'Travel speed jumped around. Hold one steady speed.') : r.n < 6 ? 'Not enough filler. Dab about once a second.' : slow ? `Dabs were uneven. At ${hzT(mc.hz)} Hz, tap on every ${['', '', 'other ', 'third ', 'fourth '][n] || ''}pulse.` : 'Dabs were uneven. Pick a beat and hold it.'],
    [r.sSize, wv ? 'Width’s off. Same swing each side, and watch your travel.' : 'Bead size is off. Watch your travel speed and heat.'], [r.sProf, r.bare && r.passNo < 2 && !r.over ? 'Hollow with no rod in it. This joint wants filler.' : r.over ? (wv ? 'Too much metal for how fast you moved. Step ahead a little quicker.' : 'Too much rod for the heat. Dab lighter.') : r.high ? (wv ? 'Piling up in the middle. Hang on the toes and move quicker through the center.' : 'Piling up in the middle. Run the next one on a toe.') : 'Bead shape is off. Check your heat and rod.'], [r.sRoot, r.passNo > 1 ? 'Didn’t tie in to the last pass. More heat or slower.' : m.J.kind === 'fillet' ? 'Didn’t get all the way into the corner. More heat or slower.' : 'Didn’t fuse the root. More heat or slower.'], [r.sColor, CUPS[mc.cup].gas < .5 && (wv || r.sColor > .6) ? 'Grayed it out. A bigger cup covers more, or ease the heat off.' : 'Cooked it. Move faster or ease the heat off.'], [r.crater * .9 + .1, 'Crater crack. Ease the heat down over a second.'], [r.sTung, 'You dipped the tungsten.']].sort((a, b) => a[0] - b[0])[0];
  return l[0] < .93 ? l[1] : '';
}
const put = (b, t) => { $('res').innerHTML = ''; const e = document.createElement('b'); e.textContent = b + ' '; $('res').append(e, t); }; let verdict = ['', ''];
function finish() {
  clearInputs();
  $('pause').hidden = true;
  $('bar').scrollTop = 0;
  V.o.enabled = true; $('fin').hidden = $('trip').hidden = true; if (free()) return finishFree(); if (m.tube) return finishJob();
  V.d.finish(); const r = V.d.grade(), n = V.d.layers.length, no = n > 1 ? `Pass ${n}. ` : ''; mode = 'done'; deck.hidden = true; $('read').hidden = true; $('bar').hidden = false; $('say').textContent = ''; const w = why(r), s = V.d.slice((X0 + X1) / 2), low = !trial && m.joint === 'vee' && s.low < -.010 && !m.hole && r.part > .5 ? `Groove’s still ${thou(-s.low)} low. Run another pass.` : ''; verdict = [no + (m.hole ? 'Blew through.' : `Score ${r.total}.`), w ? w + (low && r.sRoot > .9 && w.length < 60 ? ' ' + low : '') : low ? (n < 2 ? 'Root’s in. ' : '') + low : n > 1 || m.joint === 'vee' ? (m.J.kind === 'fillet' ? `Legs are up to ${legs(s)}.` : `Face is ${frac(s.face)} wide, ${m.joint === 'corner' ? `throat ${frac(s.throat)}` : proud(s)}.`) : 'Nothing to pick on.']; put(...verdict);
  if (trial) {
    $('pace').hidden = true;
    $('hud').hidden = false;
    const { rhythm, day } = trial;
    const rank = demoPart ? 0 : record(book, m.joint, r, rhythm, day);
    if (rank) store.set('trials', book);
    if (!demoPart && !r.hole && r.part >= .94) {
      const next = rank === 0 ? [65, 3, 'Bronze'] : rank === 1 ? [80, 6, 'Silver'] : [90, 10, 'Gold'];
      const hint = rhythm.longest < next[1] ? 'Chain ' + next[1] + ' even gaps for ' + next[2] + '.' :
        r.total < next[0] ? '' : r.dips ? 'Keep the tungsten clear for Gold.' :
        rhythm.hold < 85 ? 'For Gold, keep the arc in range for 85% of travel.' : 'Gold earned. Try another joint.';
      if (hint) { verdict[1] = hint; put(...verdict); }
    }
    $('trialResult').hidden = false;
    $('trialResult').textContent = (demoPart ? 'Demo' : medals[rank]) + ' · Best chain ×' + rhythm.longest + ' · ' + rhythm.hold + '% steady' +
      (rank && day.key === m.joint ? ' · ' + book.streak + 'd streak' : '');
    trialMenu();
  }
  report(r, m.joint, demoPart, n > 1, undefined, trial?.rhythm);
  $('view').hidden = true; $('stage').classList.add('look'); $('more').hidden = !!trial || !!m.hole || n > 5; views(''); V.inspect(true); fit(); V.view('whole'); see('whole');
}
const views = k => { const on = (v, t) => { document.querySelector(`#views [data-v=${v}]`).textContent = t; }; document.querySelector('#views [data-v=cut]').hidden = !!k; on('end', k === 'tube' ? 'Tie-in' : k ? 'Top' : 'End'); on('back', k === 'tube' ? 'Spin' : 'Back'); on('under', k === 'tube' ? 'Inside' : 'Under'); $('views').classList.toggle('five', !!k); };
function finishJob() {
  V.d.finish(); const r = V.d.grade(), pc = v => Math.min(99, Math.round(v * 100)) + '%', mine = mode === 'play'; mode = 'done'; deck.hidden = true; $('read').hidden = true; $('bar').hidden = false; $('say').textContent = '';
  const l = [[r.sRoot, `Only got full pen on ${pc(r.root)} of it. More heat or slower.`], [r.sDimes, r.bare ? 'Travel speed jumped around. Hold one steady speed.' : r.n < 12 ? 'Not enough filler. Dab about once a second.' : 'Dabs were uneven. Pick a beat and hold it.'], [r.sSize, r.mw > .235 ? 'It ran wide. A little less heat, or keep it moving.' : r.mw < .15 ? 'It ran skinny. A little more heat, or slow down.' : 'Width wandered. Hold the same speed all the way around.'], [r.sProf, r.prof > .05 ? 'Too much rod for tube this thin. Dab lighter.' : 'Ran hollow. Feed it a little more.'], [r.sColor, CUPS[mc.cup].gas < .5 ? 'Grayed it out. A bigger cup covers more.' : 'Cooked it. Move faster or ease the heat off.'], [r.sTung, 'You dipped the tungsten.']].sort((a, b) => a[0] - b[0])[0];
  const w = r.hole ? 'Blew a hole in it. Tube this thin won’t take much, so keep it moving.' : r.part <= .985 ? `You made it ${pc(Math.min(r.part, (m.weldFar - m.X0) / AROUND))} of the way around.` : !r.tied ? 'It didn’t tie in. Run about 3/16 past where you started.' : r.cracks ? 'Crater crack. It’d leak right there. Ease the heat down over a second.' : r.crater < .9 ? "Ease off over a second to fill the crater." : l[0] < .93 ? l[1] : r.root < 1 ? `Full pen on ${pc(r.root)} of the weld.` : "Full pen along the weld.";
  report(r, mc.task, demoPart, false, mc.best[mc.task]);
  if (mine && r.pass && !(mc.best[mc.task] >= r.total)) { mc.best[mc.task] = r.total; dial(); } verdict = [r.pass ? `Passed, score ${r.total}.` : `Sent back, score ${r.total}.`, w]; put(...verdict); $('view').hidden = true; $('stage').classList.add('look'); $('more').hidden = true; views('tube'); V.inspect(true); fit(); const v = r.hole ? 'bead' : 'back'; V.view(v); see(v);
}
function finishFree() {
  V.d.finish(); const r = V.d.trace(lines), n = r.total, has = segs.length && mc.plan !== 'blank', pc = v => Math.round(v * 100) + '%'; mode = 'done'; deck.hidden = true; $('read').hidden = true; $('bar').hidden = false; $('say').textContent = ''; if (r.cov > .9 || !has) V.chalk(null);
  const w = r.holes ? `Blew through ${r.holes > 1 ? r.holes + ' times' : 'once'}. Corners soak up heat, so ease it down or keep moving.` : r.inches < .3 ? 'Barely got started on that one.' : !has ? (r.cracks ? 'Nice. A crater or two cracked, so let it taper before you move.' : 'Looks good from here.') : r.cov < .9 ? `You got ${pc(r.cov)} of the chalk. Start each stroke right on the line and run it to the end.` : r.off > .10 ? 'Wandered off the chalk some. Slow down in the corners.' : !m.noRod && r.sDimes < .75 ? 'Right on the line. Now even out the dabs.' : r.sColor < .8 ? 'Right on the line. It ran hot, so ease off or let it cool between strokes.' : r.dips ? 'Right on the line. Watch the tungsten.' : 'Right on the line.';
  report(r, mc.plan, demoPart, false);
  verdict = [has ? `Score ${n}.` : `${r.inches.toFixed(1)}" of weld.`, w]; put(...verdict); $('view').hidden = true; $('stage').classList.add('look'); $('more').hidden = true; views('free'); V.inspect(true); fit(); V.view('whole'); see('whole');
}
$('fin').onclick = () => { trig.set(false); if (!m.everOn) { $('setup').onclick(); return; } m.done = true; };
let trigAt = -1e9; const pull = () => { const n = performance.now(); if (n - trigAt < 300) return; trigAt = n; try { snd.start(); } catch { } if (!trig.on && amps < 20) return tell('Slide the heat up first'); trig.set(!trig.on); if (trig.on) run = 0; };      // one press, one change, however many events the phone sends for it
let felt = false; grab($('trig'), () => { felt = true; pull(); }, () => { }, () => { }); $('trig').addEventListener('touchstart', () => { if (!playing()) return; felt = true; pull(); }); $('trig').addEventListener('click', e => { if ((!felt || e.detail === 0) && playing()) pull(); felt = false; });      // a click on its own (keyboard, or a press the phone never reported) still counts
/* ---------- another pass on the same joint ---------- */
const AIM = () => SHAPE[m.joint].aims, aimBox = on => { $('aim').hidden = !on; $('views').hidden = on; $('more').setAttribute('aria-pressed', on); };
$('more').onclick = () => { if (!$('aim').hidden) { aimBox(false); return put(...verdict); } cutOff(); const t = V.d.toes(), n = V.d.layers.length + 1; aimBox(true); put(`Pass ${n}.`, 'Where do you want to lay it?'); document.querySelectorAll('#aim button').forEach(b => { if (b.dataset.s === 'w') { b.textContent = mc.way === 'walk' && canWalk(m.joint) ? 'Walk it' : 'Weave it'; return; } const s = +b.dataset.s; b.textContent = AIM()[s + 1]; b.hidden = !AIM()[s + 1]; b.disabled = s !== 0 && Math.abs(t[s < 0 ? 0 : 1]) > .25; }); };
document.querySelectorAll('#aim button').forEach(b => { b.onclick = () => { const w = b.dataset.s === 'w'; snd.start(); aimBox(false); m.noRod = mc.fill === 'None'; ready('play', w ? 0 : +b.dataset.s, w ? (mc.way === 'walk' && canWalk(m.joint) ? 'walk' : 'weave') : 'line'); }; });
/* ---------- saw cut: slide it along the weld, read it like a real macro ---------- */
const cut = $('cutx'), frac = v => fr(v).replace('"', ''), legs = s => `${frac(s.wall)} x ${frac(s.plate)}`, thou = v => `${Math.round(v * 1000)} thou`, proud = s => { const h = m.joint === 'vee' ? Math.max(s.throat, s.low) : s.throat; return h > .004 ? `${thou(h)} proud` : h < -.004 ? `${thou(-h)} low` : 'flush'; }; let sx = 1.75;
function readCut() {
  const s = V.d.slice(sx), low = Math.min(s.wall, s.plate); if (s.hole) return put('Blown out.', 'Nothing left here to cut.'); if (!s.weld) return put('No weld here.', 'Slide it over.');
  const J = m.joint, ck = s.crack ? 'Cracked here. ' : '', back = s.drop[1] > .012 ? `, ${frac(s.drop[1] * 2)} showing on the back.` : ', but nothing’s showing on the back. A little more heat.'; if (m.J.kind !== 'fillet') return put(`Face ${frac(s.face)} wide.`, ck + (J === 'corner' ? (s.throat < .02 ? 'Next to no throat. ' : `Throat ${frac(s.throat)}. `) + (s.root ? `Full pen${back}` : 'The inside corner never melted. More heat or slower.') : J === 'edge' ? (s.root ? `${thou(s.deep)} down the seam, ${proud(s)}.` : `Only ${thou(s.deep)} down the seam. More heat or slower.`)
    : J === 'vee' ? (s.low < -.010 ? `Groove’s still ${thou(-s.low)} low. ` : `${proud(s).replace(/^./, c => c.toUpperCase())}. `) + (s.root ? `Root’s in${back}` : 'The root never melted. More heat or slower.') : `${proud(s).replace(/^./, c => c.toUpperCase())}. ` + (s.root ? `Full pen${back}` : `Only ${Math.round(Math.min(.118, s.deep) * 1000)} thou of 120 deep. More heat or slower.`)));
  put(`Legs ${legs(s)}.`, (s.crack ? 'Cracked here. ' : s.throat < .02 ? 'Next to no throat. ' : `Throat ${frac(s.throat)}. `) + (s.root ? `Root’s in, ${Math.round(s.deep * 1000)} thou past the corner.` : 'The corner never melted. More heat or slower.') + (s.root && low < .109 ? ' Small for 11 gauge.' : ''));
}
function cutOn() { aimBox(false); sx = m.hole ? Math.max(X0 + .1, m.x - .28) : (X0 + Math.min(X1, m.x)) / 2; const a = X0 + .02, b = Math.max(a + .2, Math.min(X1 + .05, m.x + .10)); cut.min = a; cut.max = b; cut.value = a + b - sx; $('saw').hidden = false; fit(); V.saw(sx); V.view('cut'); readCut(); }      // left on the slider = the stop end, same as on screen
function cutOff() { if ($('saw').hidden) return; $('saw').hidden = true; V.saw(null); $('dims').innerHTML = ''; put(...verdict); }
cut.oninput = () => { sx = +cut.min + +cut.max - +cut.value; V.saw(sx, true); readCut(); dims(); };
function dims() {                                               // leg sizes drawn right on the cut face, like on a print
  const g = $('dims'); if ($('saw').hidden || Math.abs(V.at - sx) > .02 || V.facing() < .35) { if (g.innerHTML) g.innerHTML = ''; return; } const s = V.d.slice(sx); if (!s.weld || s.hole) { g.innerHTML = ''; return; }
  const P = (y, z) => V.spot(y, z, []).map(v => v.toFixed(1)), line = (a, b, c = '') => `<path class="${c}" d="M${a}L${b}"/>`, zo = s.plate + .085, yo = -.165, k = .018, arrow = (a, b) => line(a, b, 'a'), txt = (p, t, an) => `<text x="${p[0]}" y="${p[1]}" text-anchor="${an}">${t}"</text>`;
  if (m.J.kind !== 'fillet') { const J = m.joint, S = SHAPE[J], Q = (u, z) => P(...toYZ(S, u, z)), over = Math.max(.02, s.top) + .085, zE = u => J === 'edge' ? Math.max(-.06, m.J.zb(u)) : m.J.zb(u), wide = (l, r, z, zl, zr, t) => line(Q(l, zl), Q(l, z + Math.sign(z) * k), 'e') + line(Q(r, zr), Q(r, z + Math.sign(z) * k), 'e') + arrow(Q(l, z), Q(r, z)) + txt(Q((l + r) / 2, z + Math.sign(z) * .036), t, 'middle');
    let h = wide(s.a, s.b, over, Math.max(0, zE(s.a)) + .012, Math.max(0, zE(s.b)) + .012, frac(s.face)); const [c, w, dr] = s.drop, T = J === 'corner' ? 0 : S.flat; if (S.flat && w > .02) h += wide(c - w, c + w, -T - .085, -T - .012, -T - .012, frac(w * 2));
    if (J === 'corner' && s.throat > .03 || J === 'edge' && s.deep > .02) { const u = Math.max(.12, s.b) + .085, lo = J === 'corner' ? 0 : -s.deep, hi = J === 'corner' ? s.throat : 0; h += line(Q(J === 'corner' ? .17 : .135, lo), Q(u + k, lo), 'e') + line(Q(J === 'corner' ? .03 : .135, hi), Q(u + k, hi), 'e') + arrow(Q(u, lo), Q(u, hi)) + txt(Q(u + .024, (lo + hi) / 2 - .004), frac(hi - lo), 'start'); } g.innerHTML = h; return; }
  g.innerHTML = line(P(s.wall, .01), P(s.wall, zo + k), 'e') + line(P(.004, s.plate + .012), P(.004, zo + k), 'e') + arrow(P(0, zo), P(s.wall, zo)) + txt(P(s.wall / 2 - .008, zo + .022), frac(s.wall), 'start') + line(P(-.13, 0), P(yo - k, 0), 'e') + line(P(-.13, s.plate), P(yo - k, s.plate), 'e') + arrow(P(yo, 0), P(yo, s.plate)) + txt(P(yo - .052, s.plate / 2), frac(s.plate), 'middle');
}
/* ---------- inspecting: drag all the way around, pinch, or tap a spot to get close ---------- */
const see = n => document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === n)); document.querySelectorAll('#views button').forEach(b => { b.onclick = () => { if (b.dataset.v === 'cut') cutOn(); else { cutOff(); V.view(b.dataset.v); } see(b.dataset.v); }; });
{ const c = $('gl'), on = new Set(); let t = null; c.addEventListener('pointerdown', e => { on.add(e.pointerId); t = mode === 'done' && on.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; }); c.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - t[0], e.clientY - t[1]) > 9) { t = null; if ($('saw').hidden) see(''); $('stage').classList.add('seen'); } });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { on.delete(e.pointerId); if (n === 'pointerup' && t && performance.now() - t[2] < 350) { const r = c.getBoundingClientRect(); if (V.pick(e.clientX - r.left, e.clientY - r.top) && $('saw').hidden) see(''); } t = null; }); }
$('go').onclick = $('again').onclick = () => { snd.start(); if (mc.steer === 'Tilt' && performance.now() - tilt.at > 400) tilt.start().then(ok => { if (ok) return; noTilt(NOPE); wire(false); labels(); if (mode === 'play') tell('No motion from the phone. Use the stick'); }); begin('play'); }; $('watch').onclick = () => { snd.start(); begin('watch'); }; $('back').onclick = () => { $('start').hidden = true; V.rest = 0; }; $('setup').onclick = () => {
  const has = mode === 'done';
  trialMenu();
  if (!has) {
    clearInputs();
    mode = 'idle';
    $('pace').hidden = true; $('hud').hidden = false;
    $('pause').hidden = deck.hidden = $('fin').hidden = $('read').hidden = $('trip').hidden = true;
    trig.set(false);
    snd.tick(m, false);
    if (pauseBox.open) pauseBox.close();
  }
  $('back').hidden = !has; $('go').textContent = has ? 'Start a new part' : 'Weld it yourself'; $('back').textContent = `Back to this ${SHAPE[m.joint || 'free'].noun}`; $('start').hidden = false; $('go').focus({ preventScroll: true }); }; $('view').onclick = () => V.reset();
const fit = () => { const r = $('stage').getBoundingClientRect(); if (r.width && V) V.size(r.width, r.height); };
function tick(dt) {                                             // fixed 1/60 s of game time
  if (pauseBox.open || mode === 'idle') return;
  if (mode === 'watch') { bot.drive(m, dt); if (m.noRod) m.dab = false; } else if (mode === 'play') { if (tilt.on && !m.done && !P.auto) tilt.steer(dt); V.o.enabled = !(tilt.on && m.on); if (keys.w) setAmps(Math.max(10, amps) + 75 * dt); if (keys.s) setAmps(amps - 75 * dt); if (free()) trig.step(dt); else m.at = amps; if (!m.done && !P.auto) steer(); }
  if (trial && mode !== 'done') {
    // Teach the same small gap corrections a player makes on the stick.
    if (mode === 'watch') {
      if (m.on && m.t >= trial.nextTrim) {
        const error = .1 - m.gap;
        if (Math.abs(error) > .012) trial.trim = Math.max(-.03, Math.min(.03, trial.trim + Math.sign(error)*.012));
        trial.nextTrim = m.t + .2;
      }
      m.zt = NEUTRAL + trial.trim;
    }
    hand.step(m, dt, tilt.on ? tilt : null);
  }
  const quickTap = dabPending && !m.dab;
  if (quickTap) m.dab = true;
  m.step(); m.step();
  if (trial && mode !== 'done') trial.rhythm.sample(m);
  if (quickTap) m.dab = false;
  dabPending = false;
  m.surface(dt); V.d.step(dt); if (free()) run += Math.hypot(m.v, m.vy) * dt; pws += (m.pw - pws) * Math.min(1, dt * 4); if (m.v > .01) moved = m.t; if (m.rod > .8 || !m.dabs.length) fed = m.t; if (m.bead.rv.length !== nrev) { nrev = m.bead.rv.length; swung = m.t; } if (m.noRod ? m.path < .05 : !m.dabs.length) swung = m.t;
  for (const e of m.events) {
    if (trial && e.n === 'dab') trial.rhythm.mark(m.dabs[m.dabs.length - 1]);
    if (trial && ['restart','dip','stuck'].includes(e.n)) trial.rhythm.breakRun();
    if (e.n === 'blow') { V.spill(); if (!free() && !m.tube) tell('Blew through. Ease off sooner'); if (free()) { trig.set(false); trig.a = 0; tell('Blew through. Move over and keep going'); } else { setAmps(0); if (m.tube) { m.done = true; tell('Blew through'); } } } if (free()) { if (e.n === 'strike' || e.n === 'restart') gaps.push([]); if (e.n === 'dab' && gaps.length) gaps[gaps.length - 1].push(run); } let n = e.n; if (n === 'dip') { if (CUPS[mc.cup].glass && m.gasR > .34) { m.gasR = .34; V.crack(); n = 'glass'; tell('Dipped it and cracked the glass'); } else tell('Dipped the tungsten'); } if (n === 'dab' && !clicks && mode === 'play') try { navigator.vibrate?.(12); } catch { } snd.ev(n, m); } m.events.length = 0;
  if (mode === 'play') coach(); if (mode !== 'done' && m.everOn && !m.on && (free() ? (m.done ? m.offT > .9 : mode === 'watch' && bot.over && m.offT > 1.4) : m.offT > (m.done ? 2 : m.tube && m.x < m.X1 - .2 ? 9 : 2.7))) { m.done = true; finish(); }
}
const el = ['rA', 'rV', 'rG', 'rP'].map($); let rt = 0;
function read() { if (trial && mode !== 'done') pace(); if (m.tube) { const t = Math.max(0, Math.min(1, (m.weldFar - m.X0) / AROUND)), p = Math.round(t * 100) + '%'; if ($('trip').textContent !== p) { $('trip').firstChild.textContent = p; $('trip').style.setProperty('--t', t * 360 + 'deg'); } } const set = (e, t, bad) => { t = String(t).replace(/"/g, ''); if (e.firstChild.textContent !== t) e.firstChild.textContent = t; e.className = bad ? 'bad' : m.on ? 'ok' : ''; }, go = m.on && (m.dabs.length || m.noRod && m.path > .2), pu = m.pulse; set(el[0], pu ? `${Math.round(m.at)}/${Math.round(m.at * pu.base / pu.peak)}` : Math.round(m.amps)); const ipm = (free() ? Math.hypot(m.v, m.vy) : m.v) * 60; set(el[1], ipm.toFixed(1), go && ipm > (m.kind === 'weave' ? 4.6 : free() ? 11 : 7.5)); set(el[2], fr(m.gap), m.on && (m.gap > .16 || m.gap < .035)); set(el[3], fr(m.pw), go && (m.pw > (m.tube ? m.J.max : m.J ? m.J.blow : .37) * .78 || m.pw < .085)); }

/* ---------- frame counter ---------- */
const F = [], W = { n: 0, t: 0, low: 999, b: [0, 0] }; let hudT = 0;      // W = the whole weld: frames, seconds, slowest half second
const show = (a, b, bad) => { $('fps').textContent = a; $('sub').textContent = b; $('hud').classList.toggle('low', bad); };
function hud(raw, now, ms, drew) {
  if (m.on && raw < .5) { W.n++; W.t += raw; W.b[0]++; W.b[1] += raw; if (W.b[1] > .5) { W.low = Math.min(W.low, W.b[0] / W.b[1]); W.b = [0, 0]; } }
  if (!drew) { F.length = 0; if (now - hudT > 400) { hudT = now; if (W.t > 1) show(Math.round(W.n / W.t) + ' FPS', `while welding, low ${Math.round(Math.min(W.low, W.n / W.t))}, sharp ${Math.round(sharp.q * 100)}%`, W.n / W.t < 40); } return; }
  F.push([now, raw, ms]); while (F.length && now - F[0][0] > 2000) F.shift(); if (now - hudT < 400 || F.length < 5) return; hudT = now; const fps = F.length / F.reduce((a, q) => a + q[1], 0), worst = 1 / Math.max(...F.map(q => q[1])), cpu = F.reduce((a, q) => a + q[2], 0) / F.length;
  show(Math.round(fps) + ' FPS', `low ${Math.round(worst)}, sharp ${Math.round(V.q * 100)}%, cpu ${cpu.toFixed(0)} ms, weld ${tickMs.toFixed(1)}`, fps < 40);
}
let last = performance.now(), acc = 0, drew = true, tickMs = 3;
function frame(now) {
  const raw = (now - last) / 1000; last = now; const t0 = performance.now(); if (document.hidden || pauseBox.open || mode === 'idle' || !$('start').hidden) return;
  const still = mode === 'done' && V.rest > 1, q = still ? 1 : drew ? sharp.step(raw, now) : sharp.q; if (q !== V.q) { V.q = q; V.ratio(); if (still) V.rest = 1; }      // full sharpness once the finished weld sits still. Resizing wipes the canvas, so it has to draw once more
  const most = tickMs < 4 ? 8 : tickMs < 7 ? 5 : 3; acc += mode === 'done' && m.offT > 6 ? 0 : Math.min(most / 60, Math.max(0, raw)); let n = 0; const c0 = performance.now(); while (acc >= 1 / 60 - 1e-4 && n < most) { n++; tick(1 / 60); acc -= 1 / 60; } if (n) tickMs += ((performance.now() - c0) / n - tickMs) * .1; if (n >= most) acc = 0;      // a slow picture still runs at real speed as long as the math is quick
  drew = V.draw(Math.min(.05, Math.max(.001, raw)), now / 1000, mode === 'done'); if (drew && mode === 'done' && !$('saw').hidden) dims(); if (now - rt > (trial ? 50 : 100)) { rt = now; read(); } if (m.pulse && mode !== 'done') el[0].className = !m.on ? '' : m.pulse.pps > 30 || m.peak ? 'pk' : 'ok'; snd.tick(m, mode !== 'done'); hud(raw, now, performance.now() - t0, drew);
}
addEventListener('pointerup', () => { if (!pauseBox.open) snd.wake(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); snd.sleep(); }
  else if (!pauseBox.open) snd.wake();
  resetClock();
});
new ResizeObserver(() => {
  if (mode === 'play' && ped.clientHeight > FH) { marks(); setAmps(amps); }
}).observe(ped);
const P = window.__t3 = { free: { get lines() { return lines; } }, snd, tilt, wire, SHAPE, ORDER, get V() { return V; }, get m() { return m; }, get mode() { return mode; }, get bot() { return bot; }, begin, ready, finish, read, dims, mc, dial, tick, setAmps, torch, sharp, frame, auto: false };
dial(); hush();
try {
  V = new Scene3D($('gl'), './'); V.flash = mc.flash || 'Soft'; fit(); new ResizeObserver(fit).observe($('stage'));
  m = new Weld('line', mc.joint); V.shop.busy = mc.shop !== 'Quiet'; V.kit(CUPS[mc.cup], mc.cap); m.ask = m.J.amps; V.load(m); Promise.race([V.warm(), new Promise(r => setTimeout(r, 9000))]).catch(() => { }).then(() => { $('go').disabled = $('watch').disabled = false; $('go').textContent = 'Weld it yourself'; if (mc.job === 'job') V.prep(true); if (!/manual/.test(location.hash)) V.r.setAnimationLoop(frame); });
} catch (e) { $('go').textContent = 'This browser can’t run the 3D view'; console.error(e); }
