// Room for Trouble: somebody pointing at things, for the first five stops.
//
// One thing at a time, and always the first one that isn't done yet. It looks at the room, not at a list of what you did, so you can do things
// in any order, or a different way, and it keeps up. No page and no drawing in here: coach.test has a player who does what it says and nothing else.
//
// A step: do: what your thumbs should be doing. text: what it says. at: where it points, or null. done: is it? once: it stays done.
// late: only point after this many seconds, so you get the first go at it.
import * as S from './sim.js';

const floor = p => p.n[1] > .5, roof = p => p.n[1] < -.5, has = (s, f) => s.portals.some(p => p && f(p)), find = (s, f) => s.portals.find(p => p && f(p))?.c, low = p => p.n[1] > .5 || (Math.abs(p.n[1]) < .5 && p.c[1] < 1.6), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), feet = s => s.p.e[1] - s.p.h;
const pit = s => feet(s) < -10 && s.p.ground, boxed = s => s.p.e[0] > 2.1 && s.p.e[2] < -.9 && feet(s) < 3, over = p => p.c[0] > 2.4 && p.c[2] < -1.2, ready = s => has(s, p => roof(p) && over(p)) && has(s, p => floor(p) && !over(p));
const LOOK = { do: 'look', once: true, text: c => `Slide your ${c.left ? 'left' : 'right'} thumb to look around`, done: (s, c) => c.turned > .75 || s.shots > 1 }, WALK = { do: 'walk', once: true, text: c => `Your ${c.left ? 'right' : 'left'} thumb walks`, done: (s, c) => c.walked > 1.1 || s.shots > 1 };
const TRAIN = text => ({ do: 'go', text, at: () => mid(S.LV.goal), done: s => s.won }), mid = b => [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2);
// hands full: every tap throws him, so put him down first
const FREE = { do: 'drop', text: 'Hands full, so no doors. Press Drop', at: () => null, done: s => !s.held };

const board = () => S.LV?.bangs?.[0] || {}, again = () => !!board().hit, up = s => feet(s) > 6.9 && s.p.e[2] < -4.1; // (again: it has had its first hit. up: you're on the platform behind it)
// falling, and it won't be on the gum, or up on the platform
const drops = (s, y) => { const v = s.p.v, t = (v[1] + Math.sqrt(Math.max(0, v[1] ** 2 + 2 * S.T.gravity * (feet(s) - y)))) / S.T.gravity; return [s.p.e[0] + v[0] * t, s.p.e[2] + v[2] * t]; };
const missing = s => { const [x, z] = drops(s, .55); return (Math.abs(x) > 2.5 || z < -.6 || z > 4.6) && !(feet(s) > 7 && drops(s, 7)[1] < -4.1); };

export const STEPS = {
  'Mind the gap': [LOOK, WALK,
    { do: 'door', text: 'Tap the wall over there. That makes a door', at: () => [-2.5, 1.07, -11], done: s => has(s, p => p.c[2] < -6) },
    { do: 'door', text: 'Now tap a wall over here', at: () => [-4, 1.07, 2], done: s => has(s, p => p.c[2] < -6) && has(s, p => p.c[2] > -.5 && low(p)) },
    { do: 'into', text: 'Walk in this one. Come out of that one', at: s => find(s, p => p.c[2] > -.5 && low(p)), done: s => s.trips > 0 && s.p.e[2] < -6 },
    TRAIN('There is your train. Get on')],
  'Look up': [
    { do: 'door', text: 'Doors go on ceilings, too. Tap the one up there', at: () => [0, 8, -4.2], late: 2, done: s => has(s, p => roof(p) && p.c[2] < -2.5) },
    { do: 'door', text: 'And one on the floor', at: s => [clamp(s.p.e[0], -4, 4), 0, clamp(s.p.e[2] - 1.9, -1.2, 4.6)], late: 1.5, done: s => has(s, p => roof(p) && p.c[2] < -2.5) && has(s, p => floor(p) && p.c[1] < 1) },
    { do: 'into', text: 'Step in. You will fall up', at: s => find(s, floor), done: s => feet(s) > 4.3 },
    TRAIN('All aboard')],
  'Fall fast': [
    { do: 'edge', text: 'That is a long way down. Good. Go to the edge', at: s => [clamp(s.p.e[0], -3, 3), 0, 2.2], done: s => s.p.e[2] < 2.42 || has(s, p => p.c[1] < -10) || s.trips > 0 },
    { do: 'door', text: 'Look down. Put a door at the very bottom', at: s => [clamp(s.p.e[0], -3, 3), -16, feet(s) < -10 ? clamp(s.p.e[2] - 1.6, -2.8, .8) : clamp(1.2 - 10 * Math.max(0, s.p.e[2] - 2), -2.9, -1.2)], late: 1, done: s => has(s, p => floor(p) && p.c[1] < -10) },
    { do: 'door', if: pit, text: 'You found the bottom. One more up there, to get back', at: s => [clamp(s.p.e[0], -3, 3), 10, 3.6], done: s => has(s, p => p.c[2] > 2.5 && p.c[1] > 5) },
    { do: 'into', if: pit, text: 'And in you go', at: s => find(s, p => p.c[1] < -10), done: s => feet(s) > -1 },
    { do: 'door', text: 'Now turn around. The other one goes up high', at: () => [-1, 8, 5], late: 1.5, done: s => has(s, p => p.n[2] < -.5 && p.c[1] > 5 && p.c[2] > 4) && has(s, p => floor(p) && p.c[1] < -10) },
    { do: 'jump', text: 'Falling makes you fast. Doors keep you fast. Jump in', at: s => find(s, p => p.c[1] < -10), done: s => feet(s) > 2.9 && s.p.e[2] < -4.2 },
    TRAIN('Nobody saw that. Get on the train')],
  'Heavy lifting': [
    { do: 'ram', text: 'Somebody is stuck in there. Run into the machine', at: () => [-1.5, 1.2, -5.1], done: () => S.LV.bangs[0].on },
    { ...FREE, if: s => s.held && !ready(s) },
    { do: 'door', text: 'He goes on the scale. The glass stops short of the ceiling, so start up there', at: () => [4.7, 7.5, -3.6], late: 2.5, done: (s, c) => has(s, p => roof(p) && over(p)) || c.down },
    { do: 'door', text: 'And one on the floor, for him', at: s => [clamp(s.p.e[0] + (s.p.e[0] > -2.6 ? -1.8 : 1.8), -5.5, .8), 0, clamp(s.p.e[2] - .6, -3.4, 4.6)], late: 1.5, done: (s, c) => ready(s) || c.down },
    { do: 'grab', text: 'Now tap him to pick him up', at: s => s.bodies[0].c, done: (s, c) => !!s.held || c.down },
    { do: 'drop', text: 'Hold him over the door and press Drop', at: s => find(s, floor), done: s => s.pads[0].on },
    { do: 'door', if: boxed, text: 'Now you are in there. Put a door on the ceiling out there', at: () => [-.5, 7.5, 1.6], done: s => has(s, p => roof(p) && !over(p)) },
    { do: 'door', if: boxed, text: 'And one by your feet', at: s => [clamp(s.p.e[0] + (s.p.e[0] > 4.6 ? -1.6 : 1.6), 3, 6.2), 0, clamp(s.p.e[2], -1.9, -1.9)], done: s => has(s, p => roof(p) && !over(p)) && has(s, p => floor(p) && over(p)) },
    { do: 'into', if: boxed, text: 'Out you go', at: s => find(s, p => floor(p) && over(p)), done: s => !boxed(s) },
    TRAIN('The scale opens the train. Go')],
  'Boing': [
    { do: 'steer', text: 'Stay over the gum', at: () => [0, .55, 2], if: s => !s.p.ground && s.p.v[1] < -3 && s.p.e[1] > 3 && s.time > board().tink + 1 && missing(s), done: () => false },
    { do: 'fly', text: () => (board().on ? 'Fly in there' : again() ? 'There it is again. Fly into it' : 'Push toward the red ring and fly into it'), at: () => [0, 8.7, -4], if: (s, c) => c.flying && s.p.e[2] > -3.9, done: () => false },
    { do: 'back', if: (s, c) => up(s) && c.close && !board().on, text: 'Too close. Take a few steps back first', at: () => [0, 7.1, -6.5], done: () => false },
    { do: 'ram', if: up, text: () => (again() ? 'Five minutes is not now. Again' : 'You are in. The train is waiting for that board. Run into it'), at: () => [0, 8.7, -4.1], done: () => board().on },
    { do: 'door', text: () => (board().on ? 'It says NOW, and you are down here. Put a door on the ceiling over the gum' : again() ? 'It wants one more. For a big drop, put a door on the ceiling over the gum' : 'Big drop, big bounce. Put a door on the ceiling over the gum'), at: () => [0, 14, 2], late: 1.5, done: s => has(s, p => roof(p) && Math.abs(p.c[0]) < 2.4) || (board().on && up(s)) },
    { do: 'door', text: 'And one on the floor', at: s => [s.p.e[0] < 0 ? -3.7 : 3.7, 0, clamp(s.p.e[2], -2.5, 4.5)], late: 1.5, done: s => (has(s, p => roof(p) && Math.abs(p.c[0]) < 2.4) && has(s, p => floor(p) && p.c[1] < .3)) || (board().on && up(s)) },
    { do: 'into', text: () => (board().on ? 'Step in, and push forward on the way back up' : again() ? 'Step in and do that again' : 'Step in. On the way back up, fly into the board'), at: s => find(s, p => floor(p) && p.c[1] < .3), done: s => board().on && up(s) },
    { do: 'go', text: 'It says NOW. Better hurry', at: () => mid(S.LV.goal), done: s => s.won }]
};

export class Coach {
  // left: is the walking thumb the right one?
  constructor({ left = false } = {}) { this.left = left; this.list = null; }
  start(s, on = true) { this.s = s; this.list = (on && STEPS[S.LV.name]) || null; this.turned = 0; this.walked = 0; this.landed = !S.LV.drop; this.did = new Set(); this.i = -1; this.t = 0; this.down = false; this.flying = this.close = false; this.was = null; }
  stop() { this.list = null; }
  // turned: how far the view moved, in radians
  frame(dt, turned = 0) {
    const { s, list } = this; if (!list) return; this.turned += Math.abs(turned); const e = s.p.e; if (this.was && s.p.ground) this.walked += Math.min(.3, Math.hypot(e[0] - this.was[0], e[2] - this.was[2])); this.was = [...e]; if (s.p.ground || s.time > 2.6) this.landed = true; if (s.pads[0]?.on) this.down = true; if (s.p.ground) this.flying = false; else if (s.p.v[1] > 8) this.flying = feet(s) + s.p.v[1] ** 2 / (2 * S.T.gravity) > 7.6; // (flying: this bounce is big enough to get you up there)
    if (up(s) && !board().on) { if (e[2] > -4.8 && Math.abs(s.p.v[2]) < 1 && s.time > board().tink + .5) this.close = true; else if (e[2] < -5.7) this.close = false; } else this.close = false; // (close: leaning on the board, where nothing will ever happen)
   
    let i = -1; if (this.landed && !s.won && !(s.burn > 0)) i = list.findIndex((k, n) => { if (k.if && !k.if(s, this)) return false; if (k.once && this.did.has(n)) return false; const ok = k.done(s, this); if (ok) this.did.add(n); return !ok; });
    if (i !== this.i) { this.i = i; this.t = 0; } else this.t += dt;
  }
  get now() { const k = this.list?.[this.i]; if (!k) return null; const at = k.at?.(this.s, this) || null; return { do: k.do, text: typeof k.text === 'function' ? k.text(this) : k.text, at: this.t >= (k.late || 0) ? at : null, spot: at, step: this.i, of: this.list.length }; }
}
