// Your two hands: filler, heat, strike and stop, the torch stick, and tilt.
import { $, G, store } from './state.js?v=10';
import { SteadyHand } from './motion.js?v=10';
import { Rock, ready } from './rock.js?v=10';
import { snd } from './sound.js?v=10';

const NEUTRAL = .102, deck = $('deck'), pad = $('pad'), nub = $('nub'), heat = $('heat'), cap = $('cap'), dabB = $('dab'), arcB = $('arc');
export const hand = new SteadyHand(); const rock = new Rock();
export const playing = () => G.mode === 'play' && !$('paused').open && !document.hidden;
deck.classList.toggle('lefty', store.get('hand', 'Right') === 'Left');
export const swapSides = () => store.set('hand', deck.classList.toggle('lefty') ? 'Left' : 'Right');

/* ---------- heat: stays where you set it ---------- */
const room = () => { const h = heat.clientHeight, c = cap.offsetHeight || 48; return [h - c, c]; };
export function setAmps(v) {
  G.amps = Math.max(0, Math.min(G.full, v)); if (G.amps < 8) G.amps = 0; const [h, c] = room(), n = Math.round(G.amps);
  cap.style.bottom = c / 2 + h * G.amps / G.full + 'px'; cap.firstChild.firstChild.textContent = n || 'Off'; heat.setAttribute('aria-valuenow', n);
}
export function ticks() {                                       // a line every 25 amps, and a green one at the number on the work order
  heat.querySelectorAll('i').forEach(e => e.remove()); const [h, c] = room(); if (h < 20) return;
  const line = (a, k) => { const i = document.createElement('i'); if (k) i.className = k; i.style.bottom = c / 2 - 1 + h * a / G.full + 'px'; heat.prepend(i); };
  for (let a = 0; a <= G.full + .01; a += G.m.pulse ? G.full / 4 : 25) line(a); if (!G.m.pulse && !G.free) line(G.m.ask, 'told'); heat.setAttribute('aria-valuemax', G.full);
}
new ResizeObserver(() => { if (G.mode === 'play' && heat.clientHeight > 70) { ticks(); setAmps(G.amps); } }).observe(heat);

/* ---------- strike and stop: like the switch on the torch, set to taper off by itself ---------- */
export const arc = {
  on: false, a: 0, from: 0, taper: 1.6,
  show() { arcB.classList.toggle('on', this.on); arcB.textContent = this.on ? 'Stop' : 'Strike'; },
  strike() { this.on = true; this.a = this.from = G.amps; this.show(); },
  stop() { if (!this.on) return; this.on = false; this.from = this.a; this.show(); },
  kill() { this.on = false; this.a = this.from = 0; this.show(); },
  step(dt) {
    if (this.on) { this.a = G.amps; if (!G.amps) { this.on = false; this.show(); } }      // easing the heat all the way out puts it out too
    else this.a = Math.max(0, this.a - Math.max(40, this.from) / this.taper * dt);
    G.m.at = this.a;
  }
};
let pulledAt = -1e9, felt = false, pull = () => { };
export const onArc = f => { pull = () => { const n = performance.now(); if (n - pulledAt < 280) return; pulledAt = n; f(); }; };      // one press, one change, however many events the phone sends for it

/* ---------- touches ---------- */
// The iPhone clicks when a real finger flips a switch, and that's the only buzz it gives a web page. So there's an invisible switch lying on the Filler button and
// every dab flips it. It only works if nothing cancels the touch. Other phones get a plain short vibration when the rod goes in.
// The iPhone app has the real thing, so there the switch comes off and every dab, strike, dip and stamp has its own weight. On a weave or a walk you feel each rock land.
const motor = window.Capacitor?.Plugins?.Haptics, FEEL = { dab: 'LIGHT', toe: 'LIGHT', strike: 'MEDIUM', restart: 'MEDIUM', dip: 'HEAVY', glass: 'HEAVY', stuck: 'HEAVY', blow: 'HEAVY', stamp: 'MEDIUM' };
const tick = $('tick'); export const clicks = !motor && 'switch' in HTMLInputElement.prototype; if (!clicks) tick.hidden = true;
const releases = [];
function grab(el, down, move, up) {
  let id = null;
  const release = e => {
    if (id === null || e && e.pointerId !== id) return; const o = id; id = null;
    try { if (el.hasPointerCapture(o)) el.releasePointerCapture(o); } catch { }
    up(e);
  };
  releases.push(release);
  el.addEventListener('pointerdown', e => { if (!playing() || id !== null || e.button !== 0) return; G.hold = false; id = e.pointerId; try { el.setPointerCapture(id); } catch { } if (e.target !== tick) e.preventDefault(); down(e); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, release, true);
  el.addEventListener('lostpointercapture', e => { if (e.target === el) release(e); });
}
let pd = null, held = false, off = 0, pending = false, finger = false;
export const torch = (dx, dy) => { G.tx = dx; G.ty = dy; const q = Math.hypot(dx, dy), k = q ? Math.min(30, q * .5) / q : 0; nub.style.transform = `translate(${dx * k}px,${dy * k}px)`; };
grab(pad, e => { if (tilt.on) return tilt.zero(); held = true; pd = [e.clientX, e.clientY]; torch(0, 0); }, e => { if (!tilt.on) torch(e.clientX - pd[0], e.clientY - pd[1]); }, () => { held = false; if (!tilt.on) torch(0, 0); });
const pv = e => { const r = heat.getBoundingClientRect(), [h, c] = room(); return (r.bottom - c / 2 - e.clientY) / h * G.full; };
let keep = () => { }; export const onHeat = f => { keep = f; };
const notch = v => !G.m.pulse && !G.free && Math.abs(v - G.m.ask) < 3.5 ? G.m.ask : v;      // it settles on the printed number when you get right next to it
grab(heat, e => { const v = pv(e); off = Math.abs(v - G.amps) < 34 ? G.amps - v : 0; setAmps(v + off); }, e => setAmps(notch(pv(e) + off)), () => { if (G.amps >= 20) keep(G.amps); });
grab(dabB, () => { pending = finger = G.m.dab = true; dabB.classList.add('down'); }, () => { }, e => { finger = false; if (e?.type !== 'pointerup') pending = false; G.m.dab = !!keys.space; dabB.classList.remove('down'); });
grab(arcB, () => { felt = true; pull(); }, () => { }, () => { });
arcB.addEventListener('touchstart', () => { if (!playing()) return; felt = true; pull(); }, { passive: true });
arcB.addEventListener('click', e => { if ((!felt || e.detail === 0) && playing()) pull(); felt = false; });      // a click on its own (keyboard, or a press the phone never reported) still counts
for (const n of ['contextmenu', 'selectstart', 'dblclick']) deck.addEventListener(n, e => e.preventDefault());
deck.addEventListener('touchstart', e => { if (e.target !== tick && e.target !== arcB) e.preventDefault(); }, { passive: false });
// A quick tap counts even if both halves of it land between two frames
export const quickTap = () => { const q = pending && !G.m.dab; pending = false; return q; };

/* ---------- keyboard ---------- */
const keys = {}, KEYS = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 's', 'space', 'enter'];
const key = (e, d) => {
  const k = e.key === ' ' ? 'space' : e.key.toLowerCase(); if (!playing() || d && (e.metaKey || e.ctrlKey || e.altKey) || !KEYS.includes(k)) return; if (k === 'enter' && document.activeElement?.tagName === 'BUTTON' && document.activeElement !== arcB) return;
  e.preventDefault(); if (d && e.repeat) return; if (d) G.hold = false; keys[k] = d; if (k === 'enter' && d) pull(); if (k === 'space' && !G.m.noRod) { G.m.dab = d || finger; if (d) pending = true; }
  if (k.startsWith('arrow')) torch(((keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0)) * 45, ((keys.arrowdown ? 1 : 0) - (keys.arrowup ? 1 : 0)) * (G.m.kind === 'weave' ? 46 : 28));
};
addEventListener('keydown', e => key(e, true)); addEventListener('keyup', e => key(e, false));
export const keyHeat = dt => { if (keys.w) setAmps(Math.max(10, G.amps) + 75 * dt); if (keys.s) setAmps(G.amps - 75 * dt); };

// Let go of everything. Used on a pause, a new part and the end of a weld
export function letGo() {
  for (const r of releases) r(); for (const k in keys) delete keys[k];
  finger = pending = false; if (G.mode === 'play') G.m.dab = false; torch(0, 0); pd = null; held = felt = false; pulledAt = -1e9; rock.reset();
}

/* ---------- the stick ---------- */
// sideways = travel, the way the torch moves on screen. Up and down = arc length. On a weave or a walk, rocking it up and down is what moves it ahead (rock.js)
export function steer(dt) {
  if (tilt.on) return; const { m, tx, ty } = G;
  if (G.free) { const q = Math.hypot(tx, ty), p = Math.max(0, q - 7) / 60, v = m.on ? Math.min(12, 7.5 * Math.pow(p, 1.25)) : Math.min(60, 42 * Math.pow(p, 1.2)); return drive(q ? -tx / q * v : 0, q ? ty / q * v : 0); }
  const f = -tx, a = Math.max(0, Math.abs(f) - 6) / 60, v = Math.min(12, 6.6 * Math.pow(a, 1.3));
  if (m.kind === 'weave') {
    const on = held || keys.arrowup || keys.arrowdown || keys.arrowleft || keys.arrowright; rock.drive(m, dt, on ? tx : null, ty); m.zt = NEUTRAL; label('pD', rock.k < 0 ? 'Backing up' : 'Rock');
    nub.style.transform = `translate(${on ? Math.max(-26, Math.min(26, tx * .5)) : 0}px,${(rock.s * 20).toFixed(1)}px)`; return;      // the knob shows the swing, not your thumb
  }
  m.vt = (f < 0 ? -Math.min(4, v) : v) / 60; m.zt = G.help.arc ? NEUTRAL : Math.max(0, Math.min(.30, NEUTRAL - Math.sign(ty) * Math.max(0, Math.abs(ty) - 5) * .0017));
}
// free weld: near a drawn line it leans you back onto it a little, like dragging your hand on the plate. Push across it and it lets go
export const near = () => { let best = null; const { m } = G; for (const [x, y, ux, uy, d] of G.segs) { const t = Math.max(0, Math.min(d, (m.x - x) * ux + (m.y - y) * uy)), ex = x + ux * t - m.x, ey = y + uy * t - m.y, e = Math.hypot(ex, ey); if (!best || e < best[0]) best = [e, ex, ey, ux, uy]; } return best; };
const drive = (gx, gy) => { const v = Math.hypot(gx, gy), { m } = G; m.zt = .10; if (m.on && v > .5) { const n = near(); if (n && n[0] < .16) { const al = ((gx * n[3] + gy * n[4]) / v) ** 2, k = al * al * Math.min(1, v / 3) * 26; gx += n[1] * k; gy += n[2] * k; } } m.vt = gx / 60; m.vyt = gy / 60; };

/* ---------- tilt: the phone does one job at a time, so it can't run away from you ----------
   Stringer: lean left to travel, level to stop. How hard you lean sets the speed and the arc length holds itself. Lean right and it backs up, slower.
   Weave and walk the cup: rock the phone away and back. Every rock steps it ahead, or back if you're leaning well to the right. */
const R2 = Math.PI / 180, label = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
export const canTilt = self === top && 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches;      // a page inside another page isn't allowed to feel the phone move
export const tilt = {
  on: false, at: 0, raw: null, lv: null, p: null, x: 0, y: 0, v: 0,
  hear(e) {
    if (e.beta == null || e.gamma == null) return; const b = e.beta * R2, g = e.gamma * R2, dx = Math.cos(b) * Math.sin(g), dy = -Math.sin(b), dz = -Math.cos(b) * Math.cos(g), a = (screen.orientation ? screen.orientation.angle : window.orientation || 0) * R2, x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a);      // down, as seen on the screen
    tilt.raw = [Math.asin(Math.max(-1, Math.min(1, x))) / R2, Math.atan2(-y, -dz) / R2]; tilt.at = performance.now();
  },
  zero() { if (this.raw) { this.lv = [...this.raw]; hand.level = this.raw[1]; hand.trim = 0; } },
  async start() {                                               // has to run straight from a tap: the iPhone asks for permission
    if (!('DeviceOrientationEvent' in window)) return false; try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return false; } catch { return false; }
    removeEventListener('deviceorientation', this.hear); addEventListener('deviceorientation', this.hear); this.at = 0; for (let i = 0; i < 30 && !this.at; i++) await new Promise(r => setTimeout(r, 50)); return !!this.at;
  },
  wire(on) { this.on = on; this.lv = this.p = null; this.x = this.y = this.v = this.age = this.vx = this.vy = 0; rock.reset(); const o = G.V.o; o.enabled = true; o._pointers.length = 0; o._pointerPositions = {}; o.state = -1; deck.classList.toggle('tilt', on); pad.setAttribute('aria-label', on ? 'Tilt. Tap to make how you are holding the phone the new middle' : 'Torch stick'); },
  steer(dt) {
    const { m } = G; if (!this.raw) { m.vt = 0; return; } const [r, p] = this.raw, L = this.lv ||= [0, p], wrap = v => (v + 540) % 360 - 180, ez = t => 1 - Math.exp(-dt / t), wet = m.on && (m.pw >= .12 || m.path > .03), lim = (v, a) => Math.max(-a, Math.min(a, v)); m.zt = NEUTRAL;
    if (G.free) {                                    // roll the ball: both ways at once, flat is stop. Up and down is measured from how you held it when you started
      if ((this.age = (this.age || 0) + dt) < 1.2) L[1] += wrap(p - L[1]) * ez(.2); const a = r - L[0], b = -wrap(p - L[1]), q = Math.hypot(a, b), v = q < 4 ? 0 : m.on ? Math.min(8, (q - 4) * .5) : Math.min(34, (q - 4) * 2.4); this.vx = (this.vx || 0) + ((q ? -a / q * v : 0) - (this.vx || 0)) * ez(.09); this.vy = (this.vy || 0) + ((q ? -b / q * v : 0) - (this.vy || 0)) * ez(.09);
      this.x += (lim(a, 18) * 3.33 - this.x) * ez(.04); this.y += (lim(-b, 18) * 3.33 - this.y) * ez(.04); torch(this.x, this.y); return drive(Math.abs(this.vx) < .04 ? 0 : this.vx, Math.abs(this.vy) < .04 ? 0 : this.vy);
    }
    if (m.kind !== 'weave') {                                   // sideways is measured from true level, so level always means stop
      const a = r - L[0], want = wet ? Math.min(6, Math.max(0, -a - 4) * .5) - Math.min(4, Math.max(0, a - 5) * .4) : 0; this.v += (want - this.v) * ez(Math.abs(want) < Math.abs(this.v) ? .08 : want < 0 ? .22 : .16); m.vt = Math.abs(this.v) < .05 ? 0 : this.v / 60;
      this.x += (lim(a, 18) * 3.33 - this.x) * ez(.04); this.y += -this.y * ez(.1); torch(this.x, this.y); label('pD', Math.abs(a) < 4 ? 'level' : `${Math.round(Math.abs(a))}° ${a < 0 ? 'left' : 'right'}`); return;
    }
    this.p = (this.p ?? wrap(p - L[1])) + (wrap(p - L[1]) - (this.p ?? wrap(p - L[1]))) * ez(.05); rock.step(dt, this.p, 6.5, (L[0] - r) / 22, ready(m)); rock.move(m);      // same rock as the stick, in degrees
    label('pD', rock.k < 0 ? 'Backing up' : 'Rock'); this.x += -this.x * ez(.1); this.y = rock.s * 44; torch(this.x, this.y);
  }
};
// what's written on the filler key and around the stick
export function stickLabels(way) {
  const hold = way === 'weave' || way === 'walk'; $('how').textContent = hold ? 'Hold' : 'Tap'; dabB.setAttribute('aria-label', hold ? 'Filler. Hold it down the whole way' : 'Filler. Tap for each dab');
  const t = way === 'free' ? tilt.on ? ['Roll the ball', '', ''] : ['Push any way', '', ''] : tilt.on ? way === 'line' ? ['Lean left to go', 'level', ''] : ['Rock', 'Rock', ''] : way !== 'line' ? ['Rock', 'Rock', '◀ Faster'] : G.help.arc ? ['', '', '◀ Travel'] : ['Long arc', 'Tight arc', '◀ Travel'];
  ['pU', 'pD', 'pF'].forEach((k, i) => { $(k).textContent = t[i]; });
}
export const buzz = k => { if (motor) { if (FEEL[k]) motor.impact({ style: FEEL[k] }).catch(() => { }); } else if (!clicks && k === 'dab') try { navigator.vibrate?.(12); } catch { } };
export const wakeSound = () => { try { snd.start(); } catch { } };
