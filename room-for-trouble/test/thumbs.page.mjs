// The pretend player from player.mjs, sitting in the real page. It has no way into the rules: a stick thumb, a looking finger
// and the on-screen buttons (and taps, with "Touching a wall shoots" switched on), all sent as touches to whatever is on the screen at that spot. The page does the rest.
import * as S from '../sim.js'; import { LEVELS } from '../levels.js'; import { Player, Stuck, FRAME, f1 } from './player.mjs'; import { SOLVE } from './solve.mjs'; import { dice } from './kit.mjs';
const $ = id => document.getElementById(id), mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const STICK = 1, EYE = 2, PRESS = 3, REACH = 46, PER = .0056; // PER: how far the view turns for one point of finger
let BASE = [82, 610], REST = [262, 330]; // where the thumbs come down

export class Thumbs extends Player {
  open(room) { // the way anybody opens it: Rooms, then the tile
    const t = this.t = window.__roomTest, W = innerWidth, H = innerHeight; this.size = [W, H]; BASE = [W * .2, H * .8]; REST = [W * .66, H * .44]; this.now = performance.now(); this.touches = 0; this.down = new Map();
    if (!$('veil').hidden && !$('win').hidden) this.click('replay'); if ($('veil').hidden) this.click('menuBtn'); this.click(!$('start').hidden ? 'roomsBtn2' : 'roomsBtn'); document.querySelectorAll('#rooms .tile')[LEVELS.findIndex(l => l.name === room)].click(); if (!$('veil').hidden) throw new Error('the room did not open');
    this.s = t.s; this.hands = t.hands; this.ears = []; const push = this.s.events.push; this.s.events.push = (...e) => { this.ears.push(...e); return push.apply(this.s.events, e); }; t.draw();
  }
  click(id) { const el = $(id); if (!el || el.hidden) throw new Error('no button ' + id); el.click(); }
  heard() { return this.ears; }

  // ---------- fingers ----------
  send(type, id, x, y) {
    const on = document.elementFromPoint(x, y), to = type === 'pointerdown' ? on : this.down.get(id).to, e = new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }); Object.defineProperty(e, 'timeStamp', { value: this.now });
    if (type === 'pointerdown') { this.down.set(id, { x, y, to, t: this.now, moved: 0 }); this.touches++; } else { const f = this.down.get(id); f.moved += Math.abs(x - f.x) + Math.abs(y - f.y); f.x = x; f.y = y; } to.dispatchEvent(e); if (type === 'pointerup') this.down.delete(id);
  }
  lift(id) { const f = this.down.get(id); if (f) this.send('pointerup', id, f.x, f.y); }
  // where a tap shoots, a finger that came down a moment ago and hardly moved would count as one, so it stays down a little longer
  letGoOfEye() { const f = this.down.get(EYE); if (f && (!this.touch || f.moved > 14 || this.now - f.t > 300)) this.lift(EYE); }

  play(inp) {
    const m = Math.hypot(inp.x || 0, inp.y || 0);
    if (m > .02) { if (!this.down.has(STICK)) this.send('pointerdown', STICK, ...BASE); const l = REACH * (Math.min(1, m) * .84 + .16) - 1e-6; this.send('pointermove', STICK, BASE[0] + inp.x / m * l, BASE[1] - inp.y / m * l); } else if (this.down.has(STICK)) this.send('pointermove', STICK, ...BASE);
    if (inp.dyaw || inp.dpitch) {
      if (!this.down.has(EYE)) this.send('pointerdown', EYE, ...REST); let f = this.down.get(EYE), x = f.x - (inp.dyaw || 0) / PER, y = f.y - (inp.dpitch || 0) / PER / .9;
      if ((x < this.size[0] * .48 || x > this.size[0] - 14 || y < 110 || y > this.size[1] * .72) && f.moved > 14) { this.lift(EYE); this.send('pointerdown', EYE, ...REST); f = this.down.get(EYE); x = f.x - (inp.dyaw || 0) / PER; y = f.y - (inp.dpitch || 0) / PER / .9; } this.send('pointermove', EYE, x, y);
    } else if (!this.finger) this.letGoOfEye();
    if (this.jumping) this.button('jump'); this.t.tick(FRAME); this.t.time.value += FRAME; this.now += FRAME * 1000; if (this.down.has(PRESS)) this.lift(PRESS);
  }
  button(id) { const el = $(id), c = mid(el); if (document.elementFromPoint(...c)?.closest('button') !== el) this.fail(`the ${id} button is not on the screen`); this.lift(EYE); this.send('pointerdown', PRESS, ...c); }
  // the page evens out finger movement over a few pictures, so the view arrives a moment after the finger does. Look, wait, look again
  look(at, tight = .012, max = 3) { const spot = typeof at === 'function' ? at : () => at; for (let i = 0; i < 6; i++) { super.look(at, tight, max); for (let k = 0; k < 4; k++) this.frame(); const [y, x] = this.off(spot()); if (Math.abs(y) < tight * 1.6 && Math.abs(x) < tight * 1.6) break; } return this; }
  settleEye() { for (let i = 0; i < 30 && this.down.has(EYE); i++) this.frame(); }

  // ---------- the same words as the player without a screen, said with a finger ----------
  press(which) { this.settleEye(); this.check(); const had = this.s.held; this.button(which ? 'bb' : 'ba'); this.note(had ? 'throw' : which ? 'Pink button' : 'Yellow button'); this.listen(); this.sign(); return had ? 'throw' : 'shot'; }
  grabButton() { this.settleEye(); const had = this.s.held; this.frame(); if (!had && !$('grab').classList.contains('show')) { this.note('Grab is not showing'); return false; } this.check(); this.button('grab'); const ok = this.s.held !== had; this.note(had ? 'Drop' : ok ? 'Grab ' + this.s.held.name : 'Grab, nothing there'); this.listen(); this.sign(); return ok; }
  aimAndPress(at, inp = {}) { if (this.p.ground) this.look(at, .012); return super.aimAndPress(at, inp); }
  tap(at, inp = {}) {
    if (!this.touch) return this.aimAndPress(at, inp);
    let xy = this.screen(at); if (!xy || this.busy(xy)) { this.look(at, .25); xy = this.screen(at); } this.settleEye(); xy = this.screen(at); if (!xy || this.busy(xy)) this.fail('can not reach that spot on the screen: ' + f1(at));
    xy = xy.map(v => v + (Math.random() - .5) * 2 * this.wobble); this.t.draw(); if (document.elementFromPoint(...xy)?.id !== 'touch') this.fail(`something on the screen is in the way at ${xy.map(Math.round)}: ${document.elementFromPoint(...xy)?.id}`);
    const shots = this.seen.launch || 0, held = this.s.held; if (this.down.has(STICK)) this.lift(STICK); this.check(); this.finger = true; this.send('pointerdown', EYE, ...xy); for (let i = 0; i < 4; i++) this.frame(typeof inp === 'function' ? inp() : inp); this.t.draw(); this.finger = false; this.lift(EYE); this.listen(); this.sign();
    const did = (this.seen.launch || 0) > shots ? 'shot' : held && !this.s.held ? 'throw' : 'nothing'; this.note(`tap ${f1(at)} (${did})`); return { did };
  }
}

// play one room, start to finish. Hands back what happened in plain text, or why it stopped
window.playRoom = (name, seed) => {
  dice(seed); let g; try { g = new Thumbs(name, { touch: $('tapWall').checked }); SOLVE[name](g); if (!g.won) g.fail('not out'); return { ok: true, sec: +g.s.time.toFixed(0), shots: g.s.shots, touches: g.touches, told: g.told }; } catch (e) { return { ok: false, why: (e instanceof Stuck ? '' : e.stack + ' ') + e.message, told: g?.told }; }
};
