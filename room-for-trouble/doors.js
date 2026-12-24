// Room for Trouble: the doors. A portal is a real door: a frame, a leaf with a knob on it, and somewhere else behind it.
//
// Alone it stays shut. The moment there's a second one they both swing open. On a floor or a ceiling it's a hatch.
// hinge.js decides which way it opens.
import * as THREE from 'three';
import * as S from './sim.js';
import { Kit, SHOT, tone } from './gear.js';
import { grp } from './parts.js';
import { BRASS, makeRoom } from './hotel.js';
import { LEAF, swing } from './hinge.js';

export const DOOR = SHOT;
const W = S.T.portalW, H = S.T.portalH, DARK = 0x3a2018;

// ---------- what they look like ----------
const mark = (k, i, x, y, z, r) => { if (i) k.ring(x, y, z, r * .8, r * .2, DARK, 'dark', { seg: 22 }); else for (const [a, b, w, h] of [[-1, 0, .26, 2.2], [1, 0, .26, 2.2], [0, 1, 2.2, .26], [0, -1, 2.2, .26]]) k.box(x + a * r * .82, y + b * r * .82, z, r * w, r * h, .012, DARK, 'dark', { b: .002 }); }; // a square on yellow, a ring on pink
function upright(k, i) {
  const C = DOOR[i], D = tone(C, .72), L = tone(C, 1.26), x = W / 2 + .085;
  for (const s of [-1, 1]) { k.box(s * x, 0, .06, .17, H + .02, .12, C, 'shell', { b: .018 }); k.box(s * x, 0, .125, .075, H - .14, .03, D, 'shell', { b: .008 }); k.box(s * x, H / 2 + .1, .075, .2, .2, .15, L, 'shell', { b: .02 }); k.box(s * x, -H / 2 + .09, .075, .2, .18, .15, D, 'shell', { b: .02 }); }
  k.box(0, H / 2 + .1, .06, W, .17, .12, C, 'shell', { b: .018 }); k.box(0, H / 2 + .235, .1, W + .56, .075, .22, L, 'shell', { b: .02 }); k.box(0, H / 2 + .305, .08, W + .3, .07, .15, C, 'shell', { b: .018 }); k.box(0, H / 2 + .1, .13, .3, .15, .03, BRASS, 'metal', { b: .012 }); k.slab(-W / 2, -H / 2, .006, W / 2, -H / 2 + .012, .13, tone(C, .85), 'shell'); mark(k, i, 0, H / 2 + .1, .149, .042);
}
function hatch(k, i) {
  const C = DOOR[i], D = tone(C, .72), L = tone(C, 1.26), x = W / 2 + .07, y = H / 2 + .07;
  for (const s of [-1, 1]) { k.box(s * x, 0, .026, .14, H, .052, C, 'shell', { b: .014 }); k.box(0, s * y, .026, W, .14, .052, C, 'shell', { b: .014 }); k.box(s * x, 0, .054, .05, H - .1, .014, D, 'shell', { b: .004 }); k.box(0, s * y, .054, W - .1, .05, .014, D, 'shell', { b: .004 }); for (const t of [-1, 1]) { k.box(s * x, t * y, .034, .17, .17, .068, L, 'shell', { b: .018 }); mark(k, i, s * x, t * y, .07, .04); } }
}
// built from the hinge at x = 0 toward side (1: to the right). Both faces get the same panels
function leaf(k, i, side, lid) {
  const C = DOOR[i], D = tone(C, .72), L = tone(C, 1.26), w = LEAF, h = H - .03, x = side * w / 2, far = side * (w - .1); k.box(x, 0, 0, w, h, .055, C, 'shell', { b: .012 });
  for (const f of [-1, 1]) { for (const [y, t] of lid ? [[.46, .78], [-.46, .78]] : [[.48, .72], [-.42, .86]]) for (const s of [-1, 1]) { k.box(x + s * .255, y, f * .029, .41, t, .012, D, 'shell', { b: .004 }); k.box(x + s * .255, y, f * .037, .32, t - .1, .02, L, 'shell', { b: .008 }); }
    if (lid) { k.box(far, 0, f * .031, .12, .2, .012, BRASS, 'metal', { b: .004 }); k.ring(far, 0, f * .046, .045, .01, BRASS, 'metal', { seg: 18 }); } else { k.box(far, -.02, f * .031, .07, .22, .012, BRASS, 'metal', { b: .004 }); k.rod([far, 0, f * .03], [far, 0, f * .078], .018, .016, BRASS, 'metal', { sides: 10 }); k.ball(far, 0, f * .092, .042, BRASS, 'metal', { detail: 1 }); k.box(far, -.075, f * .038, .014, .034, .006, DARK, 'dark', { b: .001 }); } }
  for (const y of [-.72, 0, .72]) k.rod([0, y - .06, .024], [0, y + .06, .024], .018, .018, BRASS, 'metal', { sides: 8 });
}

const spring = t => t >= 1 ? 1 : 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2; // a little too far, and back
export function makeDoors(lux) {
  const mesh = (to, f) => { const k = new Kit(); f(k); const m = new THREE.Mesh(k.one(), lux); m.receiveShadow = true; to.add(m); return m; };
  const doors = DOOR.map((_, i) => { const g = new THREE.Group(), kinds = [upright, hatch].map((f, lid) => { const o = grp(g); mesh(o, k => f(k, i)); const leaves = [-1, 1].map(s => { const q = grp(o, s * (W / 2 - .015), 0, lid ? .03 : .055); mesh(q, k => leaf(k, i, -s, lid)); return q; }); return { o, leaves }; }); return { g, kinds, p: null, at: null, open: 0, t: 0, way: { side: -1, open: 0, wide: 1 }, a: 0 }; });
  return { doors,
    live(s, dt) {
      const pair = S.openPair(s); doors.forEach((d, i) => {
        const p = s.portals[i]; if (!p) { d.p = null; makeRoom(i, null); return; } const o = s.portals[1 - i]; if (d.p !== p) { d.p = p; d.t = 0; d.fresh = true; } if (d.fresh || d.o !== o) { d.o = o; d.way = swing(s, p, o, d.fresh ? null : d.way); if (d.fresh) d.a = d.way.open; d.fresh = false; } // the other one moved: maybe this one opens the other way now
        d.t = pair ? Math.min(1, d.t + dt / .34) : 0; d.a += (d.way.open - d.a) * Math.min(1, dt * 12); const lid = Math.abs(p.n[1]) > .5 ? 1 : 0, k = Math.min(1, p.t / .2), a = d.a * spring(d.t); d.kinds.forEach((q, n) => { q.o.visible = n === lid; q.leaves.forEach((l, j) => { l.visible = (j ? 1 : -1) === d.way.side; l.rotation.y = (j ? 1 : -1) * a; l.scale.x = 1 - (1 - d.way.wide) * Math.min(1, d.t * 2); }); });
        const past = Math.max(.1, -Math.cos(d.a) * LEAF * d.way.wide) + .1, x = W / 2 + .2; makeRoom(i, p, [x + (d.way.side < 0 ? past : 0), x + (d.way.side > 0 ? past : 0), H / 2 + (lid ? .16 : 0), H / 2 + (lid ? .16 : .36)], lid ? [W / 2 + .16, H / 2 + .16, H / 2 + .16] : [W / 2 + .19, H / 2 + .01, H / 2 + .35], k);
      });
    } };
}
