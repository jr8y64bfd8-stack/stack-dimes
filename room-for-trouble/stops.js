// Room for Trouble: how each stop on the line is dressed. Only looks, no rules: the shape of a room is in levels.js.
//
// wall(tile): what a bit of wall is made of, if it isn't white tile. air: how bright it is away from the lamps.
// mirror: where the picture for the wet floor is taken, the box it's taken in (and the one below the floor), and extra puddles [x, z, how wide, how long].
// furnish(r): what goes where. r.tag is paint and lies flat, so a door goes right over it. Whatever sticks out steps aside for one.
import * as THREE from 'three';
import * as S from './sim.js';
import { grp, bit, mir } from './parts.js';
import { Kit } from './gear.js';
import { sparks, frame, TUBE, AMBER, IRON, GREEN, RUST, ZINC, BLACK } from './station.js';
import { BRUSH, RATIO } from './paint.js';
import { dress } from './dress.js';
import { card, kit, lens } from './fixtures.js';
import { bag, carousel, clock, column, corridor, crane, escalator, fan, floorTube, girder, gumballs, kiosk, onBars, pendant, rack, tunnel, wagon } from './halls.js';
import { bed, boiler, bones, facing, hay, lift, machines, pedestal, pile, vat } from './clutter.js';
import { ART_OF } from './art.js';
import { LEVELS } from './levels.js';
const N = [0, 0, 1], B = [0, 0, -1], E = [1, 0, 0], W = [-1, 0, 0], UP = [0, 1, 0]; // which way a wall looks

export const STOPS = {
  // two platforms and the tracks between them. The train is on the wrong side
  'Mind the gap': {
    art: ink => ART_OF['Mind the gap'](ink), cell: [d => d < 12 ? .5 : d < 22 ? 1 : 2, .5, .5], air: [.2, .22, .215], wall: t => Math.abs(t.mid[0]) > 21.9 && t.mid[1] < .9 && Math.abs(t.mid[2] + 3) < 2.5 ? 'conc' : t.mid[1] < 0 ? 'conc' : 'tile',
    mirror: { at: [0, 1.7, -3], low: -2, boxes: [[[-22, 0, -11], [22, 6.5, 9]], [[-22, -4, -6], [22, 6.5, 0]]], pools: [[.7, 2.6, 1.3, .8], [-1.7, 1.3, 1.2, .6], [.1, -7.7, 1.7, .8], [-1.3, -9.6, 1.4, .6], [1.6, -1.1, 1.7, .6], [-1.7, -4.9, 1.8, .6]] },
    furnish(r, L) {
      const POSTS = [-18.7, -14.3, -9.9, -5.5, 5.5, 9.9, 14.3, 18.7];
      // under the galleries: some work, some can't decide
      const cold = (x, z, on) => { r.tube([x, 4.3, z], 0, 1.5, 5, { on }); if (on) for (const s of [-1, 1]) r.beam([x - .75, 4.24, z + s * .06], [x + .75, 4.24, z + s * .06], [x + 1.5, .2, z + s * .7], [x - 1.5, .2, z + s * .7], TUBE, on === 1 ? .05 : .036); };
      for (const [x, z, on] of [[-1.7, 3.1, 1], [1.75, 3.2, .5], [-7.7, 4.6, 1], [-12.1, 5.2, 1], [-16.5, 4.8, 0], [7.7, 4.6, 1], [12.1, 4.4, .5], [16.5, 4.4, 1], [-3.6, 7.4, .5], [4.6, 7.4, 1], [-20.4, 5.6, 1], [-1.75, -8.6, 1], [1.75, -8.7, .5], [-7.7, -9.2, 1], [-12.1, -9, .5], [-16.5, -9.2, 1], [7.7, -9.1, 1], [12.1, -9.2, 0], [16.5, -9, 1], [20.4, -9.2, .5]]) cold(x, z, on);
      // the ones over the tracks hang all the way down from the top
      [[-17.6, 1], [-8.8, 1], [8.8, 'zap'], [17.6, 1]].forEach(([x, on]) => pendant(r, [x, 7.1, -3], 10, { on, reach: 4.4, down: 6.8, wide: 2.2, k: 1.1 })); r.lamps.push({ p: [0, 8.6, -3], c: TUBE, r: 3.4 });
      // warm ones upstairs and down the walls
      for (const x of [-20.6, -16.5, -12.1, -7.7, -3.4, 3.4, 7.7, 12.1, 16.5, 20.6]) { r.bulb([x, 7.9, -11], N, { r: 1.6, far: true }); if (Math.abs(x) > 4 && Math.abs(x) < 18) r.bulb([x, 7.9, 5.2], B, { r: 1.6, far: true }); }
      for (const x of [-18.6, -14.2, -9.8, 9.9]) r.bulb([x, 3.3, 9], B, { r: 1.5, far: true }); for (const x of [-20, -11, -4.4, 4.4, 11, 20]) r.bulb([x, -1.2, -6], N, { r: 1.3, far: true }); for (const x of [-15.5, -7.6, 7.6, 15.5]) r.bulb([x, -1.2, 0], B, { r: 1.4, far: true }); r.bulb([3.3, -.7, -6], N, { color: 0xff5a40, c: [1.5, .16, .1], r: .8, size: .5, far: true }); r.bulb([15.6, 7.9, 9], B, { r: 1.8, far: true }); r.bulb([20.4, 7.9, 9], B, { r: 1.6, far: true }); r.bulb([0, 7.9, 6.6], B, { r: 1.5, far: true });
      for (const x of [-24, -31, -39, -47]) r.tube([x, 3.02, 5.7], 0, 1.3, 3.2, { on: x === -31 ? .5 : 1 }); r.dust(190, [-8, .3, -10.6, 8, 8.4, 5.6]);
      // iron
      for (const x of POSTS) { column(r, x, 1.55, 0, 8.6, { at: [0, 5.6] }); column(r, x, -7.55, 0, 8.6, { at: [0, 5.6] }); girder(r, [x, 10, -7.2], [x, 10, 1.2]); girder(r, [x, 5, 1.9], [x, 5, x > 12 ? 7.2 : 9], { h: .3 }); girder(r, [x, 5, -11], [x, 5, -7.9], { h: .3 }); }
      girder(r, [0, 10, -7.2], [0, 10, 1.2]); for (const z of [-5.4, -.6]) girder(r, [-22, 10, z], [22, 10, z], { h: .28, w: .2 });
      tunnel(r, L.air[12], 1, { rail: [-3.72, -2.28] }); tunnel(r, L.air[13], -1, { rail: [-3.72, -2.28] });
      // pipes along the wall behind you, and one that comes down
      r.pipes([[[-22, 4.52, 8.86], [12.4, 4.52, 8.86]], [[-22, 4.38, 8.88], [12.4, 4.38, 8.88]]], .045, 0x4a4d4c); r.pipes([[[-3.4, 4.38, 8.9], [-3.4, .28, 8.9]]], .03, 0x4a4d4c); r.pipes([[[-22, -.4, -5.95], [22, -.4, -5.95]]], .03, 0x3c3630); r.pipes([[[-22, 4.6, -10.88], [22, 4.6, -10.88]]], .035, RUST);
      // signs
      r.sign('gap', [0, 4.18, 1.62], N, 2.3, 5); r.sign('board', [0, 4.12, -7.6], N, 2, 5, { deep: .15, bright: .5 }); r.tag('one', [2.45, 3.3, -11], N, .72); r.movers.push(clock([0, 7.6, -4.6], 10));
      for (const x of [-18.7, -9.9, 9.9, 18.7]) r.tag('name', [x, 3.05, -11], N, 3.6, { lift: 1.15 }); for (const x of [-12.2, 3.4]) r.tag('name', [x, 3.4, 9], B, 3.6, { lift: 1.15 }); r.tag('name', [4, 2.3, 3], W, 2.2, { lift: 1.1 });
      r.frame('map', [.1, 1.86, 9], B, 2.1, { lift: 1.15 }); r.tag('fly', [-22, 1.72, 2.6], E, .84, { spin: .02 }); r.tag('missing', [-2.3, 1.72, 9], B, .84, { spin: -.03 }); r.tag('lost', [2.4, 1.72, 9], B, .84, { spin: .025 });
      [['pHoles', -7.4, 9], ['pDuck', -14.2, 9], ['pWet', 6, 9], ['pPail', -5.2, 9]].forEach(([k, x, z]) => r.frame(k, [x, 1.75, z], B, 1.15, { lift: 1.15 })); [['pKevin', 7.9], ['pCone', -13.6]].forEach(([k, x]) => r.frame(k, [x, 1.75, -11], N, 1.15, { lift: 1.15 }));
      r.enamel('stairs', [11.3, 2.2, 9], B, 1.5, { lift: 1.15 }); r.tag('told', [-22, 7.1, 3.2], E, 2.4, { bright: .5 }); r.tag('how', [-6, 6.9, -11], N, 2.8, { bright: .3 }); r.enamel('others', [-22, 3.86, 5.7], E, 2.9, { lift: 1.2 }); r.enamel('nap', [-10.2, 1.75, 9], B, 1.3, { lift: 1.15 });
      for (const [x, n] of [[30, W], [-30, E]]) onBars(r, 'staff', [x, -2.3, -3], n, 1.5); for (const x of [-10.2, -18]) bench(r, turned([x, 0, 8.72], { yaw: Math.PI }), 1.96); for (const x of [-17.2, 16.4]) bench(r, turned([x, 0, -10.72]), 1.96); kiosk(r, L.add.find(b => b.min[0] === 7.1), B, 'shop0'); r.tag('nope', [84, -1.6, -3], W, 2.6, { bright: .9 }); r.tag('also', [-84, -1.6, -3], E, 2.6, { bright: .9 });
      // what people wrote. Two doors are sketched already
      r.tag('trouble', [0, -1.44, -6], N, 5.7, { lift: 1.5, bright: .05 }); r.tag('sketch', [-2.5, 1.07, -11], N, 1.3, { bright: .75 }); r.tag('here', [-2.55, 2.72, -11], N, 1.8, { spin: .03, bright: .75 }); r.tag('wet', [-3.68, 1.42, -11], N, .36, { spin: .08, lift: 1.2 });
      r.tag('sketch', [-4, 1.07, 2], E, 1.3, { bright: .6 }); r.tag('too', [-4, 2.52, 2.1], E, 1.3, { spin: -.03, bright: .6 });
      r.tag('gertie', [-10.1, 1.6, -11], N, 3, { spin: -.03, lift: 1.3 }); r.tag('baa', [12.1, 1.6, -11], N, 1.7, { spin: .05, lift: 1.3 }); r.tag('tuesday', [7.7, -1.5, -6], N, 2.7); r.tag('wuz', [4.5, 1.5, 3], E, 1, { spin: .06 });
      // the tracks
      { const y = -4, k = r.k; for (let x = -29.5; x < 29.6; x += .62) k.slab(x - .12, y, -4.25, x + .12, y + .1, -1.75, 0x3a2c22, 'cloth'); for (const z of [-3.72, -2.28]) { k.slab(-22, y + .1, z - .065, 22, y + .12, z + .065, 0x4a3a30, 'dark'); k.slab(-22, y + .12, z - .012, 22, y + .2, z + .012, 0x4a3a30, 'dark'); k.slab(-22, y + .2, z - .035, 22, y + .235, z + .035, 0xb4babe, 'metal'); } }
      r.movers.push(gus([2.35, .5, -10.74]), duck([1.35, -3.94, -1.25]));
      { const k = r.k, y = .46; for (let i = 0; i < 4; i++) k.box(2.5, y, -10.92 + i * .125, 1.96, .045, .105, i & 1 ? 0x7a5230 : 0x8a5e38, 'wood', { b: .01 }); for (let i = 0; i < 2; i++) k.box(2.5, .72 + i * .17, -10.97, 1.96, .12, .04, i & 1 ? 0x7a5230 : 0x8a5e38, 'wood', { b: .01 }); for (const x of [1.62, 2.5, 3.38]) { k.box(x, .22, -10.74, .06, .44, .42, GREEN, 'shell', { b: .012 }); k.box(x, .7, -10.98, .05, .5, .03, GREEN, 'shell', { b: .008 }); } k.box(3.14, .62, -10.72, .34, .25, .12, 0x6b4a30, 'cloth', { b: .02 }); k.pipe([[3.05, .75, -10.72], [3.07, .8, -10.72], [3.21, .8, -10.72], [3.23, .75, -10.72]], .011, 0x3a2a1c, 'cloth', 8); for (const x of [3.03, 3.25]) k.box(x, .68, -10.655, .04, .04, .012, 0xd8a524, 'metal', { b: .003 }); }
    }
  }
};

// Gus. He's been waiting for this train for 47 years, and he's not getting on now.
// yaw: which way he sits. over: upside down. hold: something for his other hand. first, wait, left: what he talks about
function gus([x, y, z], { yaw: way = 0, over = false, hold = null, first = 'first', wait = 'wait', bye = 'left', near: close = 5.2 } = {}) {
  return (g, shape, T) => {
    const BO = 0xe9e2cc, SH = 0xc2b99e, DK = 0x1d1a18, HAT = 0x4a4038, RED = 0xb03a2a, me = grp(g, x, y, z), torso = grp(me, 0, .1, -.06), head = grp(torso, 0, .62, .02), jaw = grp(head, 0, .055, .0), arm = grp(torso, -.2, .5, .02), fore = grp(arm, -.03, -.27, .03);
    bit(me, [[0, .05, -.04, .28, .1, .2, BO], ...mir([[.09, .06, .14, .07, .07, .42, BO], [.09, .06, .35, .09, .09, .09, SH], [.09, -.19, .36, .06, .44, .06, BO], [.09, -.455, .42, .11, .08, .25, 0x5a3a28], [.09, -.4, .36, .09, .06, .1, 0x35507d]])]);
    bit(torso, [[0, .24, -.04, .065, .5, .065, SH], ...[0, 1, 2, 3].map(i => [0, .16 + i * .092, .015, .27 + i * .024, .042, .2, BO]), [0, .3, .12, .05, .36, .02, SH], [0, .5, 0, .4, .055, .11, BO], [0, .44, .128, .055, .26, .018, RED], [0, .555, .125, .07, .05, .03, RED], [.215, .34, .06, .055, .3, .06, BO], [.2, .16, .16, .05, .05, .24, BO], [.15, .15, .28, .09, .045, .09, SH]]); // (one arm lies in his lap)
    bit(head, [[0, .2, 0, .27, .23, .27, BO], [0, .1, .02, .2, .06, .2, BO], ...mir([[.065, .19, .133, .08, .085, .02, DK], [.075, .115, .1, .05, .03, .06, SH]]), [0, .12, .136, .03, .045, .012, DK], ...[-2, -1, 0, 1, 2].map(i => [i * .032, .072, .124, .024, .028, .012, 0xfffaf0]), [0, .31, .0, .4, .025, .42, HAT], [0, .37, 0, .28, .12, .29, HAT], [0, .335, 0, .29, .035, .3, 0x211c18]]);
    bit(jaw, [[0, -.02, .02, .19, .05, .19, SH], ...[-1.5, -.5, .5, 1.5].map(i => [i * .032, .014, .115, .024, .024, .012, 0xfffaf0])]); bit(arm, [[0, -.14, 0, .05, .28, .05, BO]]); bit(fore, [[0, 0, .13, .045, .045, .27, BO], [0, 0, .24, .075, .05, .06, 0xd8a524], [0, .03, .24, .05, .015, .045, 0xfffaf0], [0, 0, .31, .08, .04, .1, SH]]); // a gold watch. It stopped
    me.rotation.set(0, way, over ? Math.PI : 0, 'YZX'); if (hold) hold(me, bit, grp); const at = { c: [x, y + (over ? -.55 : .55), z] }; let yaw = 0, pitch = 0, look = 6, up = 0, said = 0, near = false, left = false;
    return (s, t, dt) => {
      const e0 = S.sub(s.p.e, [x, y + (over ? -1 : 1), z]), far = S.len(e0), cw = Math.cos(way), sw = Math.sin(way), e = [(e0[0] * cw - e0[2] * sw) * (over ? -1 : 1), e0[1] * (over ? -1 : 1), e0[0] * sw + e0[2] * cw], k = 1 - Math.exp(-dt * 4); look -= dt; if (look < -2.6) look = 9 + Math.sin(t) * 3; const watch = look < 0; up += ((watch ? 1 : 0) - up) * k;
      const to = watch ? -.42 : far < 9 ? Math.max(-1.05, Math.min(1.05, Math.atan2(e[0], e[2]))) : Math.sin(t * .23) * .5, nod = watch ? .5 : far < 9 ? Math.max(-.35, Math.min(.35, -Math.atan2(e[1], Math.hypot(e[0], e[2])) * .7)) : .06; yaw += (to - yaw) * k; pitch += (nod - pitch) * k; head.rotation.set(pitch, yaw, 0, 'YXZ');
      arm.rotation.x = -.35 - up * .75; arm.rotation.z = up * .1; fore.rotation.set(-.1 - up * .75, up * .9, 0); const talk = T.talk?.('gus') > 0; jaw.position.y = .055 - (talk ? Math.abs(Math.sin(t * 17)) * .035 : 0); torso.rotation.x = Math.sin(t * .9) * .012;
      said -= dt; if (far < close && said <= 0 && !s.won) { s.events.push({ k: 'say', who: 'gus', mood: near ? wait : first, b: at }); near = true; said = 15; } if (s.won && !left) { left = true; s.events.push({ k: 'say', who: 'gus', mood: bye, b: at }); }
    };
  };
}
// it's a duck. Nobody knows
function duck([x, y, z]) {
  return (g, shape) => { const k = new Kit(); k.pin = [0, 0, 0, -1]; k.ball(0, .06, 0, .085, 0xffd23f, 'shell', { sx: 1, sy: .8, sz: 1.3, detail: 2 }); k.ball(0, .165, .06, .056, 0xffd23f, 'shell', { detail: 2 }); k.box(0, .155, .125, .05, .018, .05, 0xf08a2c, 'shell', { b: .006 }); k.box(0, .1, -.12, .05, .04, .05, 0xffd23f, 'shell', { b: .01, rx: .6 }); for (const s of [-1, 1]) k.ball(s * .03, .18, .102, .011, 0x1d1a18, 'dark', { detail: 1 }); const m = shape(k, g, [x, y, z]); m.position.set(x, y, z); return (s, t) => { m.rotation.set(Math.sin(t * 1.3) * .05, t * .12, Math.sin(t * 1.7 + 1) * .06); m.position.y = y + Math.sin(t * 1.5) * .008; }; };
}

// ---------- things that stand around ----------
const CEIL = [0, -1, 0], TAU = Math.PI * 2, STAY = [0, 0, 0, -1], rnd = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const suitcase = (k, x, y, z, w, h, d, c, o = {}) => { k.box(x, y, z, w, h, d, c, 'cloth', { b: .04, ...o }); if (!o.rx && !o.rz) { for (const s of [-1, 1]) k.box(x + s * w * .3, y, z, .05, h + .01, d + .01, 0x3a2a1c, 'cloth', { b: .01, ry: o.ry }); k.box(x, y + h / 2 + .03, z, w * .3, .05, .05, 0x2a2018, 'dark', { b: .01, ry: o.ry }); } };
const mattress = (k, x, y, z, w, d, c = 0xf0ead8) => { k.box(x, y, z, w, .24, d, c, 'cloth', { b: .07 }); for (let i = 1; i < 6; i++) k.box(x - w / 2 + i * w / 6, y, z, .03, .246, d - .1, i & 1 ? 0x6f9ad0 : 0xd88a9a, 'cloth'); };
// a bench made of old wood. The way it faces is +z
const bench = (r, base, w = 1.9) => r.with(base, STAY, k => { for (let i = 0; i < 4; i++) k.box(0, .46, -.18 + i * .125, w, .045, .105, i & 1 ? 0x7a5230 : 0x8a5e38, 'wood', { b: .01 }); for (let i = 0; i < 2; i++) k.box(0, .72 + i * .17, -.23, w, .12, .04, i & 1 ? 0x7a5230 : 0x8a5e38, 'wood', { b: .01 }); for (const x of [-w * .45, 0, w * .45]) { k.box(x, .22, 0, .06, .44, .42, r.ink.trim, 'shell', { b: .012 }); k.box(x, .7, -.24, .05, .5, .03, r.ink.trim, 'shell', { b: .008 }); } });
const turned = (p, { yaw = 0, over = false } = {}) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, yaw, over ? Math.PI : 0, 'YZX')).setPosition(...p);
// a number on a row of little wheels. to: what it hangs on
function wheels(T, to, many, w, at, { x = 0, y = 0, z = 0 } = {}) { const all = Array.from({ length: many }, (_, i) => { const m = card(T, to, 'digits', w, { h: w * 1.3, at, bright: .9, cut: [0, 0, .1, 1], x: x + (i - (many - 1) / 2) * w * 1.04, y, z }); return { m, uv: m.geometry.attributes.uv, zero: Float32Array.from(m.geometry.attributes.uv.array), was: 0 }; }), step = (all[0].zero[2] - all[0].zero[0]); return n => { const s = String(Math.min(10 ** many - 1, Math.max(0, Math.floor(n)))).padStart(many, '0'); all.forEach((q, i) => { const d = +s[i]; if (d === q.was) return; q.was = d; for (let j = 0; j < 8; j += 2) q.uv.array[j] = q.zero[j] + step * d; q.uv.needsUpdate = true; }); }; }
// three of them, and they hold up a card when you land
const JUDGE = {
  goat: h => bit(h, [[0, .1, 0, .24, .3, .22, 0xfbf4e6], [0, .02, .16, .2, .16, .16, 0xf0bfae], [0, .2, -.02, .28, .12, .22, 0xb9774a], ...mir([[.1, .14, .115, .05, .06, .02, 0xffe07a], [.1, .14, .127, .02, .05, .01, 0x211d1b], [.07, .34, -.04, .05, .16, .06, 0xc4ab7c], [.2, .1, -.02, .14, .06, .08, 0xb9774a]])]),
  bird: h => bit(h, [[0, .12, 0, .34, .34, .3, 0x2b3c5e], ...mir([[.08, .16, .152, .11, .12, .02, 0xfffaf0], [.08, .15, .165, .04, .06, .01, 0x211d1b]]), [0, .06, .2, .14, .05, .14, 0xffa02e], [0, .3, 0, .36, .03, .36, 0x17181a], [0, .38, 0, .24, .14, .24, 0x17181a]]),
  bone: h => bit(h, [[0, .14, 0, .27, .23, .27, 0xe9e2cc], [0, .03, .02, .2, .07, .2, 0xe9e2cc], ...mir([[.065, .13, .133, .08, .085, .02, 0x1d1a18]]), [0, .06, .136, .03, .045, .012, 0x1d1a18], ...[-1, 0, 1].map(i => [i * .05, .01, .124, .034, .03, .012, 0xfffaf0]), [.04, .27, .02, .3, .03, .3, 0xb03a2a]])
};
function judges([x, y, z], yaw, cards) {
  return (g, shape, T) => {
    const all = Object.keys(JUDGE).map((k, i) => { const me = grp(g, x + Math.cos(yaw) * (i - 1) * .92, y, z - Math.sin(yaw) * (i - 1) * .92); me.rotation.y = yaw; bit(me, [[0, .34, 0, .36, .5, .26, [0x6b4a7a, 0x22304c, 0x4a4038][i]], [0, .56, .12, .1, .14, .03, 0xf3eee0], [0, .5, .13, .05, .2, .02, 0xb03a2a]]); const h = grp(me, 0, .6, 0); JUDGE[k](h); const a = grp(me, .24, .5, .06); bit(a, [[0, .16, 0, .07, .34, .07, [0x6b4a7a, 0x22304c, 0xe9e2cc][i]]]); const q = new THREE.Group(); q.position.set(0, .52, .02); a.add(q); bit(q, [[0, 0, -.008, .35, .4, .012, 0xd8d2c0]]); card(T, q, cards[i], .33, { at: [x, y + 1, z], bright: .35 }); return { h, a, up: 0, late: .35 + i * .45 }; }); let t0 = -1, over = false;
    const live = (s, t, dt) => { if (t0 >= 0) t0 += dt; all.forEach((o, i) => { const e = S.sub(s.p.e, [x, y + .8, z]), to = Math.max(-1.1, Math.min(1.1, Math.atan2(e[0] * Math.cos(yaw) - e[2] * Math.sin(yaw), e[0] * Math.sin(yaw) + e[2] * Math.cos(yaw)))); o.h.rotation.y += (to - o.h.rotation.y) * Math.min(1, dt * 5); o.h.rotation.x = Math.sin(t * .8 + i * 2) * .06; const want = t0 > o.late && t0 < 9 ? 1 : 0; o.up += (want - o.up) * Math.min(1, dt * 14); o.a.rotation.x = 1.9 - o.up * 1.9 + Math.sin(Math.min(1, o.up) * 9) * .04; o.a.visible = o.up > .02; if (t0 > o.late && !o.said) { o.said = true; s.events.push({ k: 'card', i }); } }); if (over && s.p.ground && t0 < 0) t0 = 0; };
    live.poke = e => { if (e.k === 'smash' && e.kind === 'paper') over = true; }; return live;
  };
}
// what they hold: a newspaper, a cup, a marshmallow on a stick
const paper1 = me => bit(me, [[0, .52, .3, .5, .36, .02, 0xcfc7ae], [0, .6, .312, .4, .06, .005, 0x1b1714], [-.1, .47, .312, .2, .14, .005, 0x8a8474]]), cup = me => bit(me, [[.2, .3, .34, .1, .13, .1, 0xf3eee0], [.2, .37, .34, .08, .01, .08, 0x3a2418]]), stick = me => bit(me, [[.16, .3, .72, .025, .025, .86, 0x8a5e38], [.16, .31, 1.16, .1, .1, .11, 0xf8f2e6], [.16, .31, 1.2, .102, .06, .04, 0x8a5a2c]]);
// the lights hang off the fuse box: a glimmer, and then all of them, one after the other
function fuse() { let k = .035, t0 = -1; return (s, t, dt, set) => { const on = S.LV.bangs[0]?.on; if (!on) { t0 = -1; k = .035 + .012 * Math.sin(t * 1.7); } else { if (t0 < 0) t0 = t; const u = t - t0; k = u < 1.3 ? [.9, .1, .6, .08, .85, .2, 1][Math.floor(u / 1.3 * 7)] : 1; } set(k); }; }
// the driver. It's a duck, with a hat on. It was always the duck
function captain([x, y, z]) { return (g, shape) => { const k = new Kit(); k.pin = STAY; k.ball(0, .1, 0, .15, 0xffd23f, 'shell', { sy: .85, sz: 1.3, detail: 2 }); k.ball(0, .3, .08, .1, 0xffd23f, 'shell', { detail: 2 }); k.box(0, .285, .2, .09, .03, .09, 0xf08a2c, 'shell', { b: .01 }); for (const s of [-1, 1]) k.ball(s * .05, .33, .165, .018, 0x1d1a18, 'dark', { detail: 1 }); k.rod([0, .385, .07], [0, .45, .07], .1, .13, 0x22304c, 'cloth', { sides: 18 }); k.box(0, .385, .18, .17, .015, .1, 0x17181a, 'shell', { b: .005 }); k.ball(0, .42, .185, .022, 0xd8a524, 'metal', { detail: 1 }); const m = shape(k, g, [x, y, z]); m.position.set(x, y, z); return (s, t) => { m.rotation.set(Math.sin(t * 1.1) * .04, Math.sin(t * .5) * .35, 0); }; }; }
// a pair of eyes in the dark. They're gone when the lights come on
const eyes = (p, n) => (g, shape, T) => { const q = new THREE.Group(); q.position.set(...p); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n)); g.add(q); const m = card(T, q, 'eyes', .46, { bright: 1 }); return (s, t) => { const lit = S.LV.bangs[0]?.on, w = (t * .23 + p[0] * 3.7 + p[2] + 100) % 1; m.visible = !lit && w > .16; m.scale.y = w < .2 || (w > .6 && w < .63) ? .12 : 1; }; };

// ---------- the rest of the line ----------
const BIG = { tubes: false, names: 0, number: false, posters: [], bulbs: 0, grime: 10, pipes: false }; // the halls hang up everything themselves
const bounce = (r, list, k = .6, reach = 4) => { for (const p of list) r.lamps.push({ p, c: TUBE.map(v => v * k), r: reach }); }; // light that comes back off the walls
const irons = (r, L, top, at, { x = [], z = [], X = L.air[0].min[0], X1 = L.air[0].max[0], Z = L.air[0].min[2], Z1 = L.air[0].max[2] } = {}) => { for (const [a, b] of at) column(r, a, b, 0, top); for (const b of z) girder(r, [X, top, b], [X1, top, b], { h: .6 }); for (const a of x) girder(r, [a, top, Z], [a, top, Z1], { h: .3, w: .2 }); };
const wood = (r, list) => { for (const b of list) { const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max; r.k.slab(x0, y1 - .07, z0, x1, y1, z1, 0x96683e, 'wood'); r.k.slab(x0 + .03, y0, z0 + .05, x1 - .03, y1 - .07, z1 - .05, 0x5e4026, 'wood'); } };
// name: as in levels.js. dress: what dress.js needs to know. duck: where it is this time. more(r, L, d): what only this stop has
const stop = (name, { more, duck: at, dress: o, ...rest } = {}) => { const n = LEVELS.findIndex(l => l.name === name) + 1; if (!n) throw new Error('no such stop: ' + name); STOPS[name] = { ...rest, art: ink => ({ name: [936, 171, BRUSH.mosaic(name.toUpperCase(), 104, 19, 15, ink.mosaic)], num: [216, 216, BRUSH.mosaic(String(n), 27, 27, n > 9 ? 19 : 25, ink.mosaic)], ...ART_OF[name]?.(ink) }), furnish(r, L) { const d = dress(r, L, { seed: n, ...o }); if (at) r.movers.push(duck(at)); more?.(r, L, d); } }; };

stop('Look up', { duck: [4.3, 7.9, 9.6], cell: [d => d < 10 ? .5 : 1, d => d < 9 ? .5 : 1, d => d < 14 ? .5 : 2], air: [.25, .27, .265], dress: { tubes: false, names: 0, number: false, posters: [], bulbs: 0, grime: 12, pipes: false },
  mirror: { at: [0, 1.7, 8], low: -9, boxes: [[[-20, 0, -2.5], [20, 8, 20]], [[-20, 0, -2.5], [20, 8, 20]]], pools: [[-2.4, 7.4, 1.6, .9], [2.8, 9.6, 1.2, .7], [-6, 2, 1.7, .8], [6.4, 1.4, 1.4, .7], [0, 15, 1.8, .9], [-11, 12, 1.6, .8]] },
  more(r, L) { // somebody read the plans the wrong way up
    r.tag('up', [-2.5, 2.35, -2.5], N, 1.7, { bright: .6 }); const O = { over: true }, C = 8, OVER = Math.PI, down = [0, -1, 0], put = (x, z, f, yaw = 0) => r.with(turned([x, C, z], { over: true, yaw }), STAY, f);
    // its tracks, and its train
    for (const X of [-12, 12]) { for (const x of [-.72, .72]) { r.k.slab(X + x - .035, 9.6, -2.5, X + x + .035, 9.72, 20, 0xb4babe, 'metal'); r.k.slab(X + x - .07, 9.72, -2.5, X + x + .07, 9.76, 20, 0x4a3a30, 'dark'); } for (let z = -2.1; z < 20; z += .8) r.k.slab(X - 1.3, 9.74, z - .12, X + 1.3, 9.8, z + .12, 0x3a2c22, 'cloth'); for (const s of [-1, 1]) for (let z = -2.25; z < 20; z += .5) r.card('bump' + (Math.round(z * 2 + s + 80) % 4), frame([X + s * 2.53, C, z], down), .5, .5, STAY); }
    [[3.25, 5, 'trouble'], [14.35, 8, 'gertie']].forEach(([z, seed, tag]) => wagon(r, turned([-12, 8.68, z], { over: true, yaw: OVER / 2 }), { long: 10.9, seed, tag, glow: 2.6, front: z < 5 ? [-1] : [] }));
    // columns that stand on the ceiling, and the ones that hold up the galleries
    for (const x of [-8.8, 8.8]) for (const z of [4, 9.5, 15]) column(r, x, z, 0, 8, { over: true, arms: [[1, 0], [-1, 0], [0, 1], [0, -1]] }); for (const x of [-16.8, 16.8]) for (const z of [2.5, 7.5, 12.5, 17.5]) column(r, x, z, 0, 8, { w: .6, at: [0, 4.5], arms: [] });
    // the lamps hang up from the floor
    [[-4.4, 7, 1], [4.4, 4.4, 1], [-12, 8.4, 1], [12, 6.6, 1], [-5, 15.6, .7], [4.6, 11.4, 1], [-12.4, 1.4, .7], [12.4, 14, 1]].forEach(([x, z, on]) => floorTube(r, x, z, { on }));
    for (const z of [0, 5, 10, 15]) for (const s of [-1, 1]) { r.bulb([s * 20, 2.7, z + 1], [-s, 0, 0], { r: 1.8, far: true }); if (z) r.bulb([s * 20, 7, z], [-s, 0, 0], { r: 1.6, far: true }); } for (const x of [-17, -11, -5.6, 5.6, 11, 17]) r.bulb([x, 7.1, -6], N, { r: 1.8, far: true }); for (const x of [-7.6, 7.6]) for (const z of [-5, -13, -21, -29, -37]) r.bulb([x, 2.3, z], x < 0 ? E : W, { r: 1.4, far: true }); for (const x of [-13, -5, 3, 11]) r.bulb([x, 5.2, 20], B, { r: 2.2, far: true });
    for (const [x, z] of [[-3.5, 2], [3.5, 7], [-3, 13]]) r.lamps.push({ p: [x, 5.6, z], c: [.8, .86, .72], r: 3.6 }); // (what bounces off everything)
    // what's on the platform
    bench(r, turned([-2.6, C, 6.3], O)); r.movers.push(gus([-2.4, C - .5, 6.42], { over: true, first: 'up1', wait: 'up2', near: 12 }), fan([-12, 0, 16], true)); kiosk(r, L.add.find(b => b.min[0] === 4.6 && b.ghost), B, 'shop3', { over: true });
    put(3.9, 8.4, k => { k.rod([0, 0, 0], [0, .72, 0], .2, .24, 0x4a5a52, 'dark', { sides: 14 }); k.ring(0, .72, 0, .24, .025, IRON, 'dark', { rx: Math.PI / 2 }); k.box(.05, .78, .02, .16, .14, .1, 0xc8b890, 'cloth', { rz: .4 }); k.ball(-.08, .8, 0, .07, 0xffd23f, 'cloth', { detail: 1 }); });
    for (const [x, z] of [[1.6, 9.2], [-5.4, 10.4], [-7, 1.6]]) put(x, z, k => { k.rod([0, 0, 0], [0, .3, 0], .16, .2, 0x9a5a3a, 'shell', { sides: 12 }); const R = rnd(5); for (let i = 0; i < 13; i++) { const a = i * 2.4, l = .3 + R() * .3; k.limb([Math.cos(a) * .05, .3, Math.sin(a) * .05], [Math.cos(a) * .28, .3 + l, Math.sin(a) * .28], .05, .02, .5, i % 3 ? 0x3c8a4a : 0x5aa85a, 'cloth'); } });
    for (const x of [2.6, 3.8, 5]) put(x, 5.4, k => { for (const x of [-.45, .45]) k.box(x, .5, 0, .14, 1, .7, 0x8f979b, 'dark', { b: .03 }); for (let i = 0; i < 3; i++) k.rod([-.38, .82, 0], [.1, .82 + Math.cos(i * 2.1) * .3, Math.sin(i * 2.1) * .3], .022, .022, 0xc3c8c8, 'metal', { sides: 8 }); });
    for (const [x, z] of [[-.2, 4.4], [-6, 13]]) { r.with(turned([x, C, z], O), STAY, k => { for (const x of [-.75, .75]) k.rod([x, 0, 0], [x, 1.3, 0], .03, .03, IRON, 'dark', { sides: 8 }); k.box(0, 1.3, 0, 1.86, .6, .06, IRON, 'dark', { b: .012 }); }); for (const yaw of [0, Math.PI]) r.card('floorsign', turned([x, C, z], { over: true, yaw }), 1.8, 1.8 / RATIO('floorsign'), STAY, { y: 1.3, z: .04, bright: .25 }); }
    for (const [x, z, a] of [[-4.2, 7.6, .4], [-3.9, 7, .1], [-4.1, 6.4, .3], [-3.5, 8.3, -.5]]) r.tag('paw', [x, C, z], CEIL, .16, { spin: a, lift: 1.5 }); r.tag('news', [-3.6, C, 5.2], CEIL, .5, { spin: 1 });
    // on the walls, and all of that is the wrong way up, too
    for (const [x, z, n, w] of [[-12.6, -2.5, N, 3.6], [12.6, -2.5, N, 3.6], [-9, 20, B, 3.6], [9, 20, B, 3.6]]) r.tag('name', [x, 2.9, z], n, w, { spin: OVER, lift: 1.2 }); r.tag('num', [2.4, 3.1, -2.5], N, .72, { spin: OVER, lift: 1.1 });
    [['kevin', [1.9, 1.7, -2.5], N, 1, 0], ['wayUp', [9.2, 1.75, -2.5], N, .9, OVER], ['hair', [-9.4, 1.7, -2.5], N, .9, OVER]].forEach(([k, p, n, w, spin]) => r.tag(k, p, n, w, { spin: spin + .02, lift: 1.1 })); [['pHoles', [-20, 1.75, 3.6], E], ['pTwins', [20, 1.75, 3.6], W], ['pSpace', [-3, 1.75, 20], B]].forEach(([k, p, n]) => r.tag(k, p, n, 1.15, { spin: OVER, lift: 1.1 }));
    for (const x of [-6, 6]) onBars(r, 'shut2', [x, 1.7, -7], N, 1.4); } });

stop('Fall fast', { duck: [-3.5, -15.95, 1.5], cell: [d => d < 9 ? .5 : d < 15 ? 1 : 2, d => d < 10 ? .5 : 1, .5], air: [.22, .24, .235], dress: { tubes: false, names: 0, number: false, posters: [], bulbs: 0, grime: 0, pipes: false },
  mirror: { at: [0, 1.7, 3.4], low: -9, boxes: [[[-32, 0, -3], [32, 9, 5]], [[-15, -16, -4], [15, 9, 2]]], pools: [[-1.4, 3.6, 1.2, .6], [2.4, 3.1, 1.3, .6], [-19, 1, 1.6, .9], [20, 0, 1.7, .9], [26, 2.4, 1.4, .7], [-28, -.6, 1.5, .8]] },
  more(r, L) {
    // over the pit, all the way up: girders, and lamps on long rods. Down the pit: a lamp every four meters, and how deep it is so far
    for (const x of [-13, -6.5, 0, 6.5, 13]) girder(r, [x, 19, -4], [x, 19, 2]); for (const z of [-3, 1]) girder(r, [-15, 19, z], [15, 19, z], { h: .28, w: .2 }); [[-10, 1], [-3.4, 1], [3.4, 'zap'], [10, 1]].forEach(([x, on]) => pendant(r, [x, 12.6, -1], 19, { on, reach: 5, down: 9, wide: 2.6, k: 1.25, size: 1.2 }));
    for (const [key, y] of [['m4', -4], ['m8', -8], ['m12', -12], ['m16', -14.7]]) { r.tag(key, [2.4, y, -4], N, 2.2, { bright: .4 }); r.tag(key, [-9, y, -4], N, 2.2, { bright: .4 }); } for (const y of [-3, -7, -11, -15]) for (const x of [-11.5, -4.6, 4.8, 11.5]) r.bulb([x + (y % 2 ? .4 : 0), y, -4], N, { r: 1.7, far: true });
    for (const y of [-5.4, -10.6]) for (const s of [-1, 1]) r.k.slab(-15, y - .16, s > 0 ? 1.92 : -4, 15, y + .16, s > 0 ? 2 : -3.92, r.ink.trim, 'shell'); r.pipes([[[-6.4, 9.6, 1.9], [-6.4, -15.9, 1.9]], [[-6.15, 9.6, 1.9], [-6.15, -15.9, 1.9]]], .07, 0x4a4d4c); r.pipes([[[7.4, 9.6, 1.92], [7.4, -15.9, 1.92]]], .05, RUST);
    // the deep line, and a train that never made it out
    for (const x of [15, -15]) tunnel(r, L.air.find(b => b.min[1] === -16 && (x > 0 ? b.min[0] === 15 : b.max[0] === -15)), Math.sign(x), { rail: [-1.72, -.28], from: x > 0 ? 20 : 4 }); { const y = -16, k = r.k; for (let x = -22; x < 34; x += .7) k.slab(x - .12, y, -2.2, x + .12, y + .1, .2, 0x3a2c22, 'cloth'); for (const z of [-1.72, -.28]) { k.slab(-15, y + .1, z - .065, 15, y + .2, z + .012, 0x4a3a30, 'dark'); k.slab(-15, y + .2, z - .035, 15, y + .235, z + .035, 0xb4babe, 'metal'); } } wagon(r, turned([25.6, -15.08, -1]), { long: 13.8, seed: 4, tag: 'gertie', front: [-1] }); onBars(r, 'deep', [-23, -13.8, -1], E, 1.5);
    r.tag('x', [0, -16, -1], UP, 2.6, { bright: .3 }); for (const [key, x, z, a] of [['tue', -2.7, .85, .4], ['wed', 2.6, -2.7, -.3], ['goaty', 2.8, .85, 2]]) { r.tag('dent', [x, -16, z], UP, 1.15, { spin: a }); r.tag(key, [x, -16, z < 0 ? z + 1.1 : z - 1.15], UP, 1.1, { bright: .3 }); }
    // your side: tubes along the platform, a waiting room left and right
    const cold = (x, z, top, on, along = 0) => { r.tube([x, top - .7, z], along, 1.5, top, { on }); if (on) for (const s of [-1, 1]) r.beam([x - .75, top - .76, z + s * .06], [x + .75, top - .76, z + s * .06], [x + 1.5, top - 4.6, z + s * .7], [x - 1.5, top - 4.6, z + s * .7], TUBE, .045); };
    for (const [x, on] of [[-12, 1], [-6, .5], [0, 1], [6, 1], [12, .5]]) r.tube([x, 9.2, 3.6], 0, 1.5, 10, { on, k: 1.5 }); for (const x of [-13, -8.6, 8.6, 13]) r.bulb([x, 3, 5], B, { r: 1.6, far: true }); for (const [x, z, on] of [[-18, -.6, 1], [-24.4, 2.6, .5], [-29.6, -.4, 1], [18, 2.4, 1], [24.4, -.4, 1], [30, 2.2, .5]]) cold(x, z, 5.1, on); for (const s of [-1, 1]) for (const x of [38, 46, 54, 62]) r.tube([s * x, 3.02, 1.3], 0, 1.3, 3.2, { on: x === 46 ? .5 : 1 });
    for (const x of [-27.5, -21.5, 21.5, 27.5]) { column(r, x, 1, 0, 5.1); girder(r, [x, 5.1, -3], [x, 5.1, 5], { h: .3 }); } kiosk(r, L.add.find(b => b.min[0] === 22.9), B, 'shopIns'); for (const x of [-24.6, -19.4]) bench(r, turned([x, 0, 4.72], { yaw: Math.PI }), 1.96); bench(r, turned([18.2, 0, -2.72]), 1.96);
    r.tag('name', [-9.6, 2.7, 5], B, 3.6, { lift: 1.15 }); r.tag('name', [9.6, 2.7, 5], B, 3.6, { lift: 1.15 }); r.tag('num', [-3.4, 3, 5], B, .72, { lift: 1.1 }); r.enamel('waiting', [-15.8, 3.4, 5], B, 1.5, { lift: 1.2 }); r.tag('dive', [-5.6, 1.7, 5], B, .95, { spin: .02, lift: 1.1 }); r.tag('fly', [5.4, 1.7, 5], B, .84, { spin: -.03, lift: 1.1 }); for (const [k, x, z, n] of [['pTooth', -29.2, 5, B], ['pSwim', -22, -3, N], ['pPlunger', 28.6, 5, B]]) r.frame(k, [x, 1.75, z], n, 1.15, { lift: 1.15 });
    // over there
    for (const x of [-12, -8, 8.4, 12.6]) r.bulb([x, 8, -9], N, { r: 1.8, far: true }); for (const [x, on] of [[-10, 1], [-2.4, 1], [2.6, .5], [10, 1]]) r.tube([x, 9.1, -6.6], 0, 1.5, 10, { on, k: 1.4 });
    r.k.slab(5.6, 3, -8.4, 6.05, 3.78, -5.6, 0x5a3a24, 'wood'); r.k.slab(5.54, 3.78, -8.5, 6.15, 3.84, -5.5, 0x8a5e38, 'wood'); r.tag('judges', [5.595, 3.42, -7], W, 2, { lift: 1.2, bright: .15 }); r.movers.push(judges([6.36, 3.46, -7], -Math.PI / 2, ['s10', 's9', 's2'])); r.lamps.push({ p: [4.6, 6, -7], c: [1.3, 1.1, .7], r: 1.6 }); } });

stop('Heavy lifting', { duck: [6.5, 0, -5.5], cell: [d => d < 9 ? .5 : d < 20 ? 1 : 2, d => d < 5 ? .5 : 1, d => d < 9 ? .5 : 1], air: [.22, .24, .235], dress: { tubes: false, names: 0, number: false, posters: [], bulbs: 0, grime: 10, pipes: false },
  mirror: { at: [-2, 1.7, 3], low: -9, boxes: [[[-20, 0, -6], [14, 9, 16]], [[-20, 0, -6], [14, 9, 16]]], pools: [[-2.6, 3.4, 1.6, .9], [.6, 6.4, 1.3, .7], [-6, 0, 1.7, .8], [4.6, 1.2, 1.4, .7], [8.6, 7.4, 1.8, .9], [-13, 1.8, 1.6, .8]] },
  more(r, L) {
    const W0 = 14, ghosts = L.add.filter(b => b.ghost);
    // iron: columns up to the top, a crane that forgot to put something down, and girders all the way across
    for (const [x, z] of [[-10.4, -1], [-10.4, 13.4], [10, 2.4], [10, 10.4]]) column(r, x, z, 0, 11); for (const z of [-3.4, 2.4, 13.4]) girder(r, [-20, 11, z], [17.6, 11, z], { h: .6 }); for (const x of [-15, -4.4, 1.6, 13]) girder(r, [x, 11, -6], [x, 11, 16], { h: .3, w: .2 }); crane(r, [-3.4, 5.6, 7.6], 11, -20, 17.6);
    [[-13.4, 1.6, 1], [-4.6, 1, 1], [7.6, 5.6, 1], [-13, 10.6, 'zap'], [-.6, 12, 1], [10.6, -2.8, 1]].forEach(([x, z, on]) => pendant(r, [x, 7.2, z], 11, { on, reach: 4.6, down: 6.6, wide: 2.2, k: 1.15 })); r.lamps.push({ p: [4.8, 5.6, -3.4], c: TUBE, r: 2.6 });
    for (const [p, n] of [[[-20, 6.4, -3], E], [[-20, 6.4, 2.6], E], [[-20, 4, 8], E], [[-13, 6.4, -6], N], [[-8.4, 3.4, -6], N], [[.6, 3.4, -6], N], [[10.4, 3.4, -6], N], [[-12, 3.4, 16], B], [[-6.6, 3.4, 16], B], [[6.4, 3.4, 16], B], [[12, 3.4, 16], B], [[17.6, 6, 0], W], [[17.6, 6, 8], W], [[7.35, 3.2, -3.4], E]]) r.bulb(p, n, { r: 1.6, far: true }); for (const x of [-25, -33, -41, -49]) r.tube([x, 3.02, 12.7], 0, 1.3, 3.2, { on: x === -41 ? .5 : 1 });
    // a train, and it isn't yours
    for (const [z, seed, tag] of [[-2.1, 3, 'baa'], [12.1, 7, 'trouble']]) wagon(r, turned([15.6, .06, z], { yaw: Math.PI / 2 }), { long: 13.8, seed, tag, glow: 2 }); for (const z of [-6, 16]) { const s = z < 0 ? 1 : -1; r.k.slab(13.86, -1.1, Math.min(z, z + s * .2), 14.1, 4.3, Math.max(z, z + s * .2), r.ink.trim); r.k.slab(17.5, -1.1, Math.min(z, z + s * .2), 17.6, 4.3, Math.max(z, z + s * .2), r.ink.trim); r.k.slab(13.86, 3.94, Math.min(z, z + s * .2), 17.6, 4.3, Math.max(z, z + s * .2), r.ink.trim); } r.sign('notYours', [12.2, 3.7, 4.4], W, 2.3, 11);
    // the belt, and what's on it
    const at = (x, y, z, list) => list.map(([a, b, c, ...q]) => [a + x, b + y, c + z, ...q]), DUCK = [[0, .1, 0, .16, .13, .22, 0xffd23f], [0, .21, .06, .12, .11, .12, 0xffd23f], [0, .2, .14, .06, .03, .06, 0xf08a2c]]; carousel(r, ghosts[1], [bag(.8, .5, .5, 0x8a4a34), bag(.6, .72, .42, 0x35507d), [...bag(.9, .42, .56, 0x3f6a4a), ...at(0, .46, 0, DUCK)], bag(.7, .5, .46, 0xb08a4a), [[0, .16, 0, .34, .3, .8, 0x2a2018], [0, .16, .5, .2, .2, .5, 0x2a2018], [0, .32, .1, .04, .03, .9, 0xd8a524]], bag(.62, .66, .4, 0x7a3a5a), [[0, .3, 0, .6, .6, .6, 0xc79a5a], [0, .3, 0, .62, .06, .62, 0xe8dcb8], [0, .3, .305, .3, .16, .01, 0xc23a2a]], bag(.95, .56, .5, 0x4a4a50), bag(.55, .4, .36, 0xa85a3a), [[-.07, .06, 0, .1, .12, .28, 0x8a3a2a], [-.07, .16, -.08, .1, .12, .12, 0x8a3a2a]]]); r.card('round', turned([-12, 1.02, 7.4], {}), 1.3, 1.3 / RATIO('round'), STAY, { y: .4, bright: .15 }); r.card('round', turned([-12, 1.02, 7.4], { yaw: Math.PI }), 1.3, 1.3 / RATIO('round'), STAY, { y: .4, bright: .15 }); r.with(turned([-12, 1.02, 7.4]), STAY, k => k.box(0, .4, 0, 1.34, .66, .05, IRON, 'dark', { b: .01 }));
    // shelves
    rack(r, ghosts[2], E, { seed: 4 }); rack(r, ghosts[3], E, { seed: 9 }); rack(r, ghosts[4], N, { seed: 14 }); kiosk(r, ghosts[5], B, 'shop5'); bench(r, turned([-4.4, 0, 15.72], { yaw: Math.PI }), 1.96);
    // what it says
    r.tag('scale', [7, 3.6, -3.4], W, 2.5, { lift: 1.2 }); r.card('budget', frame([4.4, 4.05, -.843], N), .8, .8 / RATIO('budget'), STAY, { spin: .04, bright: .1 }); r.tag('b4', [-3.3, 1.75, -6], N, .84, { spin: -.05, lift: 1.1 }); r.enamel('bags', [-1.6, 5.4, -6], N, 5, { lift: 1.25 }); r.enamel('lostBags', [-20, 5.9, -.2], E, 2.9, { lift: 1.2 }); r.enamel('terminal', [-20, 4, 12.7], E, 1.5, { lift: 1.2 }); r.tag('name', [-13.4, 7.4, -6], N, 4.4, { lift: 1.2 }); r.tag('name', [8.4, 2.9, 16], B, 3.4, { lift: 1.15 }); r.tag('num', [-3.6, 3.1, -6], N, .72, { lift: 1.1 });
    r.tag('feed', [-9.4, 1.7, -6], N, .84, { spin: .03, lift: 1.1 }); r.tag('lift', [.4, 1.7, -6], N, .84, { spin: -.03, lift: 1.1 }); for (const [k, x, z, n] of [['pSock', -9.4, 16, B], ['pFish', -1, 16, B], ['pGoats', 11.8, 16, B], ['pPail', 11.4, -6, N]]) r.frame(k, [x, 1.75, z], n, 1.15, { lift: 1.15 });
    let said = 1.5, n = 0; r.movers.push(() => (s, t, dt) => { const b = s.bodies[0]; if (!b?.hid || !s.p.ground || (said -= dt) > 0) return; said = n++ ? 7 : 5; s.events.push({ k: 'say', who: 'block', mood: 'stuck', b }); }); } });

stop('Boing', { duck: [4.4, .02, -3.5], cell: [d => d < 9 ? .5 : d < 16 ? 1 : 2, d => d < 4 ? .5 : 1, d => d < 7 ? .5 : 1], air: [.22, .24, .235], dress: { tubes: false, names: 0, number: false, posters: [], bulbs: 0, grime: 10, pipes: false },
  mirror: { at: [0, 1.7, 7.4], low: -9, boxes: [[[-16, 0, -4], [16, 10, 14]], [[-16, 0, -4], [16, 10, 14]]], pools: [[-3.6, 6.4, 1.6, .8], [3.4, 6, 1.3, .7], [-6, 0, 1.5, .8], [6, 1.6, 1.2, .7], [0, 11, 1.8, .9], [12.6, 5, 1.6, .8]] },
  more(r, L) {
    const steps = x => L.add.filter(b => !b.ghost && b.min[1] === 0 && b.min[0] === x - 1.1 && b.max[1] < 3.4), ghosts = L.add.filter(b => b.ghost);
    for (const x of [-9.4, 9.4]) { escalator(r, steps(x)); const k = r.k; for (const s of [-1.2, 1.2]) { k.box(x + s, 6.86, -3.4, .2, .95, 1.7, r.ink.trim, 'shell', { b: 0, rx: .52 }); k.box(x + s, 7.38, -3.4, .24, .1, 1.7, 0x16181a, 'cloth', { b: .03, rx: .52 }); } for (let i = 0; i < 3; i++) k.box(x, 6.4 - i * .16, -2.9 + i * .26, 2.1, .1, .4, 0x3a3e40, 'dark', { b: 0, rx: .5 + i * .3 }); const X = x < 0 ? -6.9 : 6.9; onBars(r, 'half', [X, 1.5, 8.745], N, 1.3); onBars(r, 'half', [X, 1.5, 8.715], B, 1.3); r.with(null, STAY, k => { for (const s of [-.5, .5]) { k.rod([X + s, 0, 8.73], [X + s, 1.7, 8.73], .025, .025, 0xd8a524, 'dark', { sides: 6 }); k.rod([X + s, 0, 8.73], [X + s, .05, 8.73], .16, .14, 0x17181a, 'dark', { sides: 10 }); } }); }
    gumballs(r, ghosts.find(b => b.min[0] === -14.8)); r.enamel('machine', [-16, 6.4, 6.8], E, 3, { lift: 1.25 }); r.tag('shake', [-16, 2.3, 8.7], E, .9, { spin: .04, lift: 1.1 }); kiosk(r, ghosts.find(b => b.min[0] === 11.6), B, 'shop2'); bench(r, turned([0, 0, 13.72], { yaw: Math.PI }), 1.96);
    for (const [x, z] of [[-13.4, .6], [13.4, .6], [-5.6, 10], [5.6, 10]]) column(r, x, z, 0, 14); for (const z of [6.2, 10]) girder(r, [-16, 14, z], [16, 14, z], { h: .6 }); for (const s of [-1, 1]) girder(r, [s * 5.6, 14, .6], [s * 16, 14, .6], { h: .6 }); // (nothing over the gum: that's where you end up) for (const x of [-11, -5.6, 5.6, 11]) girder(r, [x, 14, .6], [x, 14, 14], { h: .3, w: .2 });
    [[-8, 5, 1], [8, 5, 'zap'], [0, 9.4, 1], [-12, 11, 1], [12, 11, 1]].forEach(([x, z, on]) => pendant(r, [x, 9.6, z], 14, { on, reach: 4.8, down: 7, wide: 2.4, k: 1.2 })); for (const [x, y, z] of [[0, 8, 3], [-10, 6.4, 1], [10, 6.4, 1], [-9, 9, 10], [9, 9, 10]]) r.lamps.push({ p: [x, y, z], c: TUBE.map(v => v * .8), r: 4 }); // (what bounces off everything) for (const [x, on] of [[-12, 1], [-6.4, .5], [-2.8, 1], [2.8, 1], [6.4, 1], [12, .5]]) r.tube([x, 12.4, -5.7], 0, 1.5, 14, { on, k: 1.7 });
    for (const [p, n] of [[[-16, 2.9, 2], E], [[-16, 7.4, .8], E], [[-16, 7.4, 10], E], [[16, 2.9, 2], W], [[16, 2.9, 7], W], [[16, 7.4, 4.6], W], [[-9.4, 2.9, 14], B], [[9.4, 2.9, 14], B], [[-3, 7.4, 14], B], [[3, 7.4, 14], B], [[-6.6, 1.6, -4], N], [[12, 1.6, -4], N], [[-13.6, 9.6, -7.4], N], [[-8, 9.6, -7.4], N], [[8, 9.6, -7.4], N], [[13.6, 9.6, -7.4], N]]) r.bulb(p, n, { r: 1.7, far: true }); for (const s of [-1, 1]) for (const x of [22, 30, 38, 46]) r.tube([s * x, 10.02, -5.8], 0, 1.3, 10.2, { on: x === 38 ? .5 : 1 }); for (const x of [-20.6, -28, -36, -44]) r.tube([x, 3.02, 11.1], 0, 1.3, 3.2, { on: x === -36 ? .5 : 1 });
    r.tag('name', [-6.4, 2.6, 14], B, 3, { lift: 1.15 }); r.tag('name', [16, 2.6, 4.4], W, 3, { lift: 1.15 }); r.tag('num', [3.4, 2.6, 14], B, .72, { lift: 1.1 }); r.enamel('lifts', [-16, 4, 11.1], E, 1.5, { lift: 1.2 }); r.tag('nob', [-3.4, 1.7, 14], B, .95, { spin: .03, lift: 1.1 }); r.tag('gummo', [-16, 1.7, 3.4], E, .9, { spin: -.03, lift: 1.1 });
    for (const [k, p, n] of [['pToast', [7.4, 1.75, 14], B], ['pDance', [16, 1.75, 9], W], ['pKevin', [13.4, 1.75, -4], N], ['pCone', [-13, 1.75, -4], N]]) r.frame(k, p, n, k === 'pKevin' || k === 'pCone' ? .9 : 1.15, { lift: 1.15 });
    r.tag('bigfall', [0, 1.3, -4], N, 2.2, { bright: .5 }); r.tag('ow', [2.2, 14, 4.6], CEIL, 1, { bright: .5, spin: .2 }); r.tag('head', [1.1, 14, 4.9], CEIL, 1.1, { spin: -.1 }); r.tag('dent', [3.3, 14, 4.2], CEIL, 1.15, { spin: .7 });
    const R = rnd(77), k = r.k; for (let i = 0; i < 26; i++) { const a = R() * TAU, d = 3 + R() * 3.4; k.ball(Math.cos(a) * d * 1.1, .012, 2 + Math.sin(a) * d, .04 + R() * .06, [0xff7fb0, 0xe85a94, 0xb9e07a, 0x8ad0e8][R() * 4 | 0], 'shell', { sy: .35, detail: 1 }); }
    const g = L.jelly[0]; for (const [x, z, a] of [[g.min[0] + .4, 1.1, .1], [1.4, g.max[2] - .4, 1.7]]) k.pipe([[x, .5, z], [x + .5 * Math.cos(a), .28, z + .5 * Math.sin(a)], [x - 1.2 * Math.cos(a), .03, z + 1.2 * Math.sin(a)]], .035, 0xff7fb0, 'shell', 10); } });

stop('Gertie', { duck: [6.4, 2.5, -5.5], cell: [d => d < 9 ? .5 : d < 20 ? 1 : 2, d => d < 5.4 ? .5 : 1, d => d < 7 ? .5 : d < 18 ? 1 : 2], air: [.23, .25, .24], dress: BIG,
  mirror: { at: [0, 1.7, 8.4], low: -9, boxes: [[[-20, 0, -6], [20, 9, 18]], [[-20, 0, -6], [20, 9, 18]]], pools: [[-1, 3, 1.6, .9], [2.6, .4, 1.3, .7], [-10.6, 6, 1.8, .9], [10.4, 8, 1.7, .8], [0, 9.6, 1.9, .9], [-5, 14, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = x => G.find(b => b.min[0] === x), k = r.k;
    irons(r, L, 11, [[-13, 2.6], [13, 2.6], [-13, 12.6], [13, 12.6]], { z: [2.6, 12.6], x: [-13, -4.4, 4.4, 13] });
    [[-8.8, -1.4, 1], [-2.6, 1.6, 1], [4.4, .8, 1], [10.6, 5, 'zap'], [-8, 9.6, 1], [6, 9.4, 1], [14.6, 14, 1], [-1.4, 14.4, 1]].forEach(([x, z, on]) => pendant(r, [x, 6.8, z], 11, { on, reach: 4.6, down: 6.4, wide: 2.2, k: 1.15 })); bounce(r, [[0, 7, -2], [-14, 7.6, 6], [14, 7.6, 6]]);
    for (const [p, n] of [...[-17.4, -8, .3, 8.4, 12.6, 17.4].map(x => [[x, 3.4, -6], N]), [[1.6, 4.8, -6], N], [[6.6, 4.8, -6], N], [[-20, 3.4, -3.6], E], [[-20, 3.4, 4], E], [[20, 3.6, -2], W], [[20, 3.6, 4.6], W], [[20, 3.6, 13.4], W], [[-14.6, 3.4, 18], B], [[-7.4, 3.4, 18], B], [[5, 3.4, 18], B], [[14.6, 3.4, 18], B], ...[-7.6, -1, 5.6, 14].map(z => [[-25, 7.6, z], E]), [[-17, 7.6, -10.4], N], [[-12, 7.6, -10.4], N]]) r.bulb(p, n, { r: 1.7, far: true });
    corridor(r, L.air[4], -1); corridor(r, L.air[5], -1);
    // the zoo: hay, a way over the fence, and four signs. She has read all of them
    wood(r, G.filter(b => b.min[2] === 2.6)); hay(r, at(-6.92), 3); hay(r, at(9.6), 5); r.enamel('ng1', [-6, 1.95, -6], N, 1.15); r.enamel('ng2', [-4.3, 2.35, -6], N, 1.5); r.enamel('ng3', [-2.5, 1.95, -6], N, 1.5); r.enamel('ng4', [-.6, 1.5, -6], N, 1.5); r.sign('zoo', [-2.7, 4.7, -1.6], N, 3.8, 11);
    onBars(r, 'sill', [2.8, .5, 5.83], B, 1); onBars(r, 'sill', [2.8, .5, 6.17], N, 1); onBars(r, 'fed', [-6.83, .5, -2.6], E, 1); onBars(r, 'fed', [-7.17, .5, .4], W, 1); onBars(r, 'hay', [-6.4, .38, 5.22], B, .62);
    // the ticket office. The way out is on its roof
    r.frame('t1', [2, 1.3, -3], N, 1.3); r.frame('t2', [4, 1.3, -3], N, 1.3); r.frame('t3', [6, 1.3, -3], N, 1.3, { lift: 1.2 }); r.enamel('tickets', [4, 2.24, -3], N, 2.5, { lift: 1.2 }); machines(r, at(19.1), W, ['m1', 'm2', 'm3', 'm4']);
    // our founder
    { const top = pedestal(r, at(4.4), 1.7, B, 'founder'); r.with(facing([6, top, 12.7], Math.PI), STAY, k => { const g = (x, y, z, w, h, d, o = {}) => k.box(x, y, z, w, h, d, 0xd8a524, 'metal', { b: .035, ...o }); g(0, 1.05, -.1, .8, .8, 1.5); for (const [a, b, h] of [[-.25, -.6, .66], [.25, -.6, .66], [-.25, .45, .66]]) g(a, h / 2, b, .2, h, .2); g(.25, .62, .72, .2, .2, .5, { rx: .3 }); g(.25, .4, .92, .2, .34, .2); g(0, 1.55, .66, .42, .7, .42, { rx: .3 }); g(0, 1.98, .95, .5, .5, .66); g(0, 1.86, 1.36, .36, .3, .3); g(0, 1.55, 1.24, .13, .34, .1); for (const s of [-1, 1]) { g(s * .37, 2.06, .8, .3, .1, .16, { rz: s * -.3 }); k.limb([s * .14, 2.2, .85], [s * .2, 2.62, .62], .12, .12, .6, 0xd8a524, 'metal', .02); } g(0, 1.4, -.92, .14, .34, .14, { rx: -.5 }); k.box(.1, 2.28, 1, .12, .1, .2, 0x8a9096, 'cloth', { b: .03 }); k.box(.1, 2.36, 1.08, .08, .09, .09, 0x6a7a80, 'cloth', { b: .02 }); }); }
    kiosk(r, at(-11.4), B, 'shop6'); bench(r, turned([17.1, 0, 17.72], { yaw: Math.PI }), 1.96); bench(r, turned([-5.4, 0, 17.72], { yaw: Math.PI }), 1.96); bones(r, [-5.85, 0, 17.74], Math.PI, { sit: .5, seed: 4, hold: 'paper' });
    r.tag('days', [-10.8, 2.2, -6], N, 2.4, { lift: 1.2, bright: .1 }); r.tag('gertie', [-20, 2.3, .4], E, 3.6, { spin: -.03, lift: 1.3 }); r.tag('baa', [9.4, 2.1, -6], N, 1.8, { spin: .05, lift: 1.3 }); r.tag('howGoat', [-25, 6.8, 2.4], E, 2.8, { bright: .4 }); r.enamel('plat9', [20, 4.2, 8.8], W, 1.7, { lift: 1.2 }); r.enamel('notExit', [-.2, 4.2, 18], B, 1.7, { lift: 1.2 });
    r.tag('name', [15.2, 2.3, -6], N, 3.4, { lift: 1.15 }); r.tag('name', [9.6, 3.3, 18], B, 3.4, { lift: 1.15 }); r.tag('num', [2.2, 3.7, -6], N, .72, { lift: 1.1 }); for (const [key, p, n] of [['pGoats', [-15.8, 1.75, -6], N], ['pDuck', [20, 1.75, 14.8], W], ['pTooth', [3.4, 1.75, 18], B]]) r.frame(key, p, n, 1.15, { lift: 1.15 }); } });

stop('Duchess', { duck: [-4.6, 3.2, -5.1], cell: [d => d < 7 ? .5 : d < 18 ? 1 : 2, d => d < 5.4 ? .5 : 1, d => d < 7 ? .5 : 1], air: [.23, .25, .24], dress: BIG,
  mirror: { at: [0, 1.7, 5.4], low: -9, boxes: [[[-17, 0, -6], [17, 9, 19]], [[-17, 0, -6], [17, 9, 19]]], pools: [[-1.4, 4, 1.6, .9], [.6, .4, 1.3, .7], [-8.6, 3, 1.8, .9], [9, 3.4, 1.7, .8], [0, 12.4, 1.9, .9], [-8, 14, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = x => G.find(b => b.min[0] === x), k = r.k, R = rnd(4), ROPE = 0xc8a878, PLUSH = 0x8a2f3a;
    irons(r, L, 10, [[-11.6, 0], [-11.6, 16], [11.6, 0]], { z: [0, 8, 16], x: [-11.6, -3.8, 3.8, 11.6] });
    [[-7, 1.4, 1], [1, 2.6, 1], [8, 1.6, 1], [-9, 11, 1], [1.6, 11.4, 'zap'], [12.6, 9.4, 1], [-3, 16.4, .5]].forEach(([x, z, on]) => pendant(r, [x, 6.4, z], 10, { on, reach: 4.4, down: 6, wide: 2.1, k: 1.15 })); bounce(r, [[0, 6.6, -2], [-14, 6.6, 8], [12, 6.6, 14]]);
    for (const [p, n] of [...[-14.4, -8, -2.4, 7.2, 14.4].map(x => [[x, 3.5, -6], N]), [[-17, 3.4, -2], E], [[-17, 3.4, 16], E], [[17, 3.6, 4], W], [[17, 3.6, 12], W], [[17, 3.6, 16.4], W], [[-10.4, 3.4, 19], B], [[.5, 3.4, 19], B], [[13, 3.4, 19], B], ...[-13, -6.6, 0, 6.6, 13].map(x => [[x, 7.6, 24], B]), [[-24, 5.9, 4], E], [[-24, 5.9, 12], E]]) r.bulb(p, n, { r: 1.7, far: true }); corridor(r, L.air[4], -1);
    // her throne, and who's hanging over it
    { const z = 8, X = -24; k.box(X + 2.2, .2, z, 3.2, .4, 4, 0x5e4026, 'wood', { b: .04 }); k.box(X + 2.3, .58, z, 2.9, .42, 3.6, PLUSH, 'cloth', { b: .14 }); k.box(X + .5, 1.9, z, .9, 3, 4, PLUSH, 'cloth', { b: .16 }); for (const s of [-1, 1]) { k.rod([X + .5, 0, z + s * 1.96], [X + .5, 3.36, z + s * 1.96], .09, .09, 0xd8a524, 'metal', { sides: 10 }); k.ball(X + .5, 3.3, z + s * 1.9, .12, 0xd8a524, 'metal', { detail: 1 }); for (const a of [.75, 3.6]) k.rod([X + a, 0, z + s * 1.85], [X + a, .42, z + s * 1.85], .1, .07, 0xd8a524, 'metal', { sides: 8 }); } for (let i = 0; i < 9; i++) k.box(X + 1.6 + R() * 1.6, .8, z - 1.2 + R() * 2.4, .16, .012, .02, 0x9aa2ae, 'cloth', { b: 0, ry: R() * 3 }); r.enamel('throne', [X, 6.4, z], E, 2.4, { lift: 1.2 }); r.frame('portrait', [X, 4.72, z], E, 1.9, { lift: 1.3 }); }
    for (const s of [3.7, 12.3]) pendant(r, [-20.6, 5, s], 7.4, { on: 1, reach: 3.4, down: 4.6, wide: 1.5, size: .8, k: 1 });
    // the tree she climbs
    for (const b of G.filter(b => b.max[0] - b.min[0] > 1.4 && b.min[0] > 7 && b.min[0] < 10.2)) { const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max; k.box((x0 + x1) / 2, y1 - .1, (z0 + z1) / 2, x1 - x0, .2, z1 - z0, PLUSH, 'cloth', { b: .06 }); if (y0 === 0) k.box((x0 + x1) / 2, (y1 - .2) / 2, (z0 + z1) / 2, x1 - x0 - .16, y1 - .2, z1 - z0 - .16, 0x6a2430, 'cloth', { b: .05 }); } for (const b of G.filter(b => b.max[0] - b.min[0] < .3)) { const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2; k.rod([x, 0, z], [x, b.max[1], z], .1, .1, ROPE, 'cloth', { sides: 10 }); for (let y = .3; y < b.max[1]; y += .34) k.rod([x, y, z], [x, y + .05, z], .112, .112, 0xa8885a, 'cloth', { sides: 10 }); k.ball(x, b.max[1], z, .16, 0xd8a524, 'metal', { detail: 1 }); }
    k.pipe([[10.7, 5.9, 13], [10.4, 5.2, 13.3], [10.4, 4.4, 13.3]], .02, 0xf3eee0, 'cloth', 8, 5); k.ball(10.4, 4.28, 13.3, .17, 0xe85a94, 'cloth', { detail: 1 }); onBars(r, 'notLadder', [8.5, .48, 11.39], B, 1.2);
    // the desk, what fell off it, the calendar, and what she took away from people
    ['jan', 'feb', 'mar', 'apr', 'may', 'jun'].forEach((key, i) => r.frame(key, [2.35 + (i % 3) * 1.12, i < 3 ? 3.35 : 1.95, -6], N, .78, { lift: 1.15 })); r.tag('boss', [4.395, .56, -1.6], W, 1.3, { lift: 1.2 }); r.tag('claw', [-17, 1.5, -.4], E, 1, { lift: 1.2 }); r.tag('claw', [-9.4, 1.5, -6], N, 1.1, { lift: 1.2 }); r.frame('rules', [-7.4, 1.75, -6], N, .84, { lift: 1.15 }); r.enamel('gripe', [8, 1.9, -6], N, 1.3); r.enamel('bell', [6.3, 1.75, -6], N, 1.1); k.box(8, .5, -5.72, .62, .5, .5, 0x4a5a52, 'dark', { b: .02 });
    for (let i = 0; i < 14; i++) k.box(3.9 + (R() - .5) * .7, .02, -1.4 + (R() - .5) * .9, .05 + R() * .07, .03, .05 + R() * .06, [0xf3eee0, 0x3fa0d8][i & 1], 'shell', { b: .008, ry: R() * 3, rz: (R() - .5) * .6 }); k.box(5.6, .98, -1.15, .13, .16, .13, 0xf3eee0, 'shell', { b: .03 }); k.box(5.1, .93, -2.1, .5, .05, .34, 0xf4efdc, 'cloth', { ry: .2 });
    rack(r, at(15.6), W, { seed: 6, rows: 3 }); r.enamel('taken', [17, 3, -1], W, 2.8, { lift: 1.2 });
    kiosk(r, at(-15.6), B, 'shop7'); bench(r, turned([-2, 0, 18.72], { yaw: Math.PI }), 1.96); bench(r, turned([3, 0, 18.72], { yaw: Math.PI }), 1.96); bones(r, [3.4, 0, 18.74], Math.PI, { sit: .5, seed: 11, hold: 'watch' });
    r.enamel('office', [17, 4.2, 7.8], W, 1.6, { lift: 1.2 }); r.tag('upCat', [-7, 6.9, 24], B, 2.8, { bright: .4 }); r.enamel('quiet', [13.4, 2, 19], B, 1.3, { lift: 1.15 }); r.tag('name', [-13, 2.6, -6], N, 3.4, { lift: 1.15 }); r.tag('name', [7, 3.3, 19], B, 3.4, { lift: 1.15 }); r.tag('num', [-2, 3.1, -6], N, .72, { lift: 1.1 });
    for (const [key, p, n] of [['lostCat', [12.4, 1.75, -6], N], ['pKevin', [17, 1.75, 14.2], W], ['pSock', [-7.6, 1.75, 19], B]]) r.frame(key, p, n, 1.15, { lift: 1.15 }); } });

stop('Flop', { duck: [-5.6, 5.6, -5.6], cell: [d => d < 7 ? .5 : d < 18 ? 1 : 2, d => d < 2.4 ? .5 : 1, d => d < 7 ? .5 : 1], air: [.24, .26, .25], dress: BIG,
  mirror: { at: [0, 1.7, 6], low: -9, boxes: [[[-18, 0, -3.5], [18, 9, 18]], [[-18, 0, -3.5], [18, 9, 18]]], pools: [[-1.4, 3, 1.6, .9], [1, -1, 1.3, .7], [-7.6, 8, 1.8, .9], [9, 6, 1.7, .8], [0, 10.4, 1.9, .9], [5, 13.4, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = (x, z) => G.find(b => b.min[0] === x && (z === undefined || b.min[2] === z)), k = r.k;
    irons(r, L, 10, [[-9.4, 1], [-9.4, 12], [10.6, 12]], { z: [1, 6.6, 12], x: [-9.4, 0, 10.6] });
    [[-14.2, 1.6, 1], [-4.4, 1.6, 1], [2.4, 3.4, 1], [11.6, 1, 1], [-13.6, 10, 'zap'], [-1, 9.6, 1], [9.4, 8.6, 1], [14.6, 14.2, 1]].forEach(([x, z, on]) => pendant(r, [x, 6.4, z], 10, { on, reach: 4.4, down: 6, wide: 2.1, k: 1.15 })); bounce(r, [[0, 6.4, 0], [-10, 7, 7], [10, 7, 7]]);
    for (const x of [-15, -10, 10, 15]) r.tube([x, 8.8, -4.6], 0, 1.5, 9, { on: x === 10 ? .5 : 1, k: 1.3 }); for (const [p, n] of [...[-15.4, -7.6, 8, 14].map(x => [[x, 3.2, -3.5], N]), [[-3, 7.6, -6], N], [[3, 7.6, -6], N], [[-18, 3.2, -1], E], [[-18, 3.2, 5.6], E], [[-18, 5.6, 14.6], E], [[18, 3.2, 1], W], [[18, 3.2, 5.4], W], [[18, 3.6, 13], W], [[-14.6, 2.4, 18], B], [[-7, 2.4, 18], B], [[4.6, 2.4, 18], B], [[12, 2.4, 18], B], ...[-13.4, -8.6, -3, 7.2, 12].map(x => [[x, 5.8, 23], B])]) r.bulb(p, n, { r: 1.7, far: true });
    corridor(r, L.air[4], -1); tunnel(r, L.air[5], -1, { rail: [9.68, 11.12] }); { const y = 0; for (const z of [9.68, 11.12]) { k.slab(-18, y + .004, z - .035, -13, y + .02, z + .035, 0xb4babe, 'metal'); } for (const z of [9.7, 11.1]) k.slab(-13, 0, z - .1, -12.7, .8, z + .1, 0x3a3e40, 'dark'); k.slab(-13.14, .52, 9.34, -12.96, .86, 11.46, 0xc23a2a, 'shell'); for (const z of [9.9, 10.5, 11.1]) k.slab(-13.15, .53, z - .14, -12.95, .85, z + .14, 0xf3eee0, 'shell'); } // the rails end where the beds begin
    // beds. Nobody has slept in any of them
    let i = 0; for (const b of G.filter(b => Math.abs(b.max[1] - b.min[1] - .56) < .01)) bed(r, b, b.min[1] > 1 ? (i % 2 ? 1 : -1) : b.min[0] < -15 || b.min[0] > 14 ? (b.min[0] > 0 ? 1 : -1) : 1, ++i); pile(r, at(9.6, -2.9), 8, 3); { const b = at(13.4, 13.4); k.box(15, .85, 14.2, 3.1, 1.6, 1.5, 0xfffaf0, 'cloth', { b: .4 }); r.enamel('pillow', [15, 2.3, 18], B, 1.6); }
    [0xf0ead8, 0xdfe8f0, 0xf0e2d0, 0xf0ead8].forEach((c, i) => mattress(k, 5 + (i & 1) * .05, .14 + i * .25, 5.35, 1.75, .95, c)); for (const [key, x, z] of [['soft1', -16.3, 3.26], ['soft2', -12.5, 3.26], ['soft3', -12.5, 6.56], ['soft1', 15.5, 3.26]]) onBars(r, key, [x, .38, z], N, .62);
    kiosk(r, at(-12.4), B, 'shop8'); bench(r, turned([7.6, 0, 17.72], { yaw: Math.PI }), 1.96); bones(r, [8.1, 0, 17.74], Math.PI, { sit: .5, seed: 21, hold: 'bag', nod: .3 });
    // what's on sale
    r.sign('beds', [0, 4.9, 6.6], N, 4.4, 10); r.tag('sale', [4.4, 1.15, -3.5], N, 1.6, { bright: .15, lift: 1.1 }); r.tag('sale', [-4.4, 1.2, -3.5], N, 1.5, { bright: .15, spin: .2 }); r.tag('sale', [18, 1.2, 14.6], W, 1.7, { bright: .15, spin: -.1 }); r.tag('greet', [8.4, 1.6, -3.5], N, 1.5, { lift: 1.2 }); r.frame('stand', [-7.2, 1.75, -3.5], N, .9, { lift: 1.15 }); onBars(r, 'price', [5.05, .9, 5.92], N, .6);
    r.tag('noJump', [-18, 1.6, 7.4], E, 1, { spin: .03, lift: 1.1 }); r.enamel('ware', [18, 3.86, 8.7], W, 1.6, { lift: 1.2 }); r.enamel('quietLine', [-18, 5.1, 10.4], E, 2, { lift: 1.2 }); r.enamel('moreBeds', [-5.4, 1.75, 18], B, 1.4, { lift: 1.15 }); r.tag('nap8', [2.2, 5.4, 23], B, 2.6, { bright: .4 });
    r.tag('name', [13.4, 1.5, -3.5], N, 3, { lift: 1.15 }); r.tag('name', [-12.4, 1.4, -3.5], N, 3, { lift: 1.15 }); r.tag('num', [-2.6, 1.5, -3.5], N, .72, { lift: 1.1 }); for (const [key, p, n] of [['pDance', [18, 1.2, 4.6], W], ['pHoles', [-9.8, 1.2, 18], B], ['pTwins', [11.6, 1.2, 18], B]]) r.frame(key, p, n, .95, { lift: 1.15 });
    for (const x of [-15, -9, -3, 3, 9, 15]) { k.rod([x - 2.6, 5.45, -3.44], [x + 2.6, 5.45, -3.44], .02, .02, IRON, 'dark', { sides: 6 }); for (let i = 0; i < 14; i++) k.box(x - 2.3 + i * .35, 5.28, -3.44, .2, .3, .015, [0xd8301e, 0xffd23f, 0x2f7ac0][i % 3], 'cloth', { b: 0, rz: Math.PI / 4 }); } } });

stop('Tiny', { duck: [5.6, 0, 5.6], cell: [d => d < 7 ? .5 : d < 18 ? 1 : 2, d => d < 5 ? .5 : 1, d => d < 7 ? .5 : d < 21 ? 1 : 2], air: [.24, .26, .25], dress: BIG,
  mirror: { at: [-2, 1.7, 3], low: -9, boxes: [[[-18, 0, -6], [18, 9, 21]], [[-18, 0, -6], [18, 9, 21]]], pools: [[-1.4, 2, 1.6, .9], [-4.6, -2, 1.3, .7], [-7.6, 4, 1.8, .9], [10, 3, 1.7, .8], [0, 8.6, 1.9, .9], [-2, 15, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = x => G.find(b => b.min[0] === x), k = r.k;
    irons(r, L, 10, [[-11, 0], [-11, 9], [11.4, 0], [11.4, 9]], { z: [0, 9, 17], x: [-11, 0, 11.4] });
    [[-6, -1.6, 1], [0, 2.6, 1], [9, -2.6, 1], [-13.6, 4.4, 1], [-3, 9.4, 1], [6, 11.6, 'zap'], [-5.4, 15, 1], [13, 13.6, 1]].forEach(([x, z, on]) => pendant(r, [x, 6.4, z], 10, { on, reach: 4.4, down: 6, wide: 2.1, k: 1.15 })); bounce(r, [[0, 6.4, -2], [-10, 7, 7], [10, 7, 7]]); r.lamps.push({ p: [4.2, 5.7, 3.2], c: TUBE, r: 2.6 }); r.tube([4.2, 6.3, 1.4], 0, 1.4, 6.5, {}); r.tube([4.2, 6.3, 5.2], 0, 1.4, 6.5, {});
    for (const [p, n] of [...[-14.6, -8, -3.6, 4, 9.6, 14].map(x => [[x, 3.6, -6], N]), [[-18, 3.6, -3.4], E], [[-18, 3.6, 7], E], [[-18, 3.6, 14], E], [[18, 3.4, -3], W], [[18, 3.4, 13], W], [[18, 3.4, 18], W], [[-13, 3.6, 21], B], [[-6, 3.6, 21], B], [[1, 3.6, 21], B], [[15.4, 3.6, 21], B], ...[-3, 4.6, 11, 18].map(z => [[23, 7.4, z], W])]) r.bulb(p, n, { r: 1.7, far: true });
    corridor(r, L.air[3], 1); { const b = L.air[4], x = (b.min[0] + b.max[0]) / 2; for (const [z, on] of [[24, 1], [32, 1], [40, .5], [48, 1], [56, 1], [64, 0]]) r.tube([x, 4.2, z], 2, 1.4, 4.4, { on }); for (const s of [-.72, .72]) { k.slab(x + s - .035, .1, 21, x + s + .035, .16, 70, 0xb4babe, 'metal'); k.slab(x + s - .07, .06, 21, x + s + .07, .1, 70, 0x4a3a30, 'dark'); } for (let z = 21.4; z < 70; z += .8) k.slab(x - 1.2, 0, z, x + 1.2, .07, z + .24, 0x3a2c22, 'cloth'); }
    // the glass house with the scale in it
    r.enamel('house9', [4.3, 6.72, .3], B, 2.1, { lift: 1.2 }); r.tag('dial', [6, 2.95, 3.4], W, 2.3, { lift: 1.3, bright: .12 }); r.with(null, STAY, k => { k.slab(2.1, 6.95, .2, 6.5, 7.05, 6.5, r.ink.trim); k.slab(2.1, 6.44, .2, 6.5, 6.5, .28, r.ink.trim); k.slab(2.1, 6.44, 6.42, 6.5, 6.5, 6.5, r.ink.trim); });
    r.movers.push((g, shape) => { const p = new THREE.Group(); p.position.set(5.96, 2.95, 3.4); p.rotation.y = -Math.PI / 2; g.add(p); const q = new THREE.Group(); p.add(q); shape(kit(k => { k.box(.36, 0, .02, .86, .05, .02, 0xd8301e, 'shell', { b: .006 }); k.rod([0, 0, 0], [0, 0, .05], .09, .09, 0x17181a, 'dark', { sides: 14 }); }), q, [5.6, 2.95, 3.4]); let a = 0, v = 0; return (s, t, dt) => { const w = s.pads[0].things?.reduce((n, b) => n + b.m, 0) || 0, me = !w && s.pads[0].short ? 1 : 0, to = Math.min(1, w / 4 * .86 + me * .12); v += ((to - a) * 60 - v * 5) * dt; a += v * dt; q.rotation.z = -2.2 - Math.max(-.02, Math.min(1.03, a)) * 5; }; });
    // everybody who was here before you. The one at the front has nearly made it
    G.filter(b => Math.abs(b.max[1] - 1.75) < .01).forEach((b, i) => { const x = (b.min[0] + b.max[0]) / 2, z = b.min[2] + .22, row = z < 12 ? -1 : z < 15 ? 1 : -1; bones(r, [x, 0, z], row * Math.PI / 2 + Math.sin(i * 7) * .3, { seed: i + 2, hat: i % 3 !== 1, coat: i % 4 !== 2, hold: [null, 'bag', 'paper', null, 'watch'][i % 5] }); });
    r.sign('tick', [0, 4.6, -4], N, 2.4, 10); r.sign('wait9', [-7, 3.4, 11.2], E, 2, 10); r.sign('wait9b', [5, 3.4, 16.4], W, 2, 10); r.sign('now9', [-9.6, 4.6, -2.2], N, 3, 10, { deep: .15, bright: .5 }); r.tag('herring', [3.2, 1.9, -6], N, 1.4, { lift: 1.2 }); r.frame('hire', [-3.4, 1.75, -6], N, .95, { lift: 1.15 }); r.tag('dress', [-5.2, 1.7, -6], N, .95, { spin: .03, lift: 1.1 });
    machines(r, at(14.4), N, ['m1', 'm2', 'm3']); kiosk(r, at(-17.4), B, 'shop9'); bench(r, turned([-17.72, 0, -3.4], { yaw: Math.PI / 2 }), 1.96);
    r.enamel('express', [-18, 4.2, 2.8], E, 1.6, { lift: 1.2 }); r.enamel('ferry', [10.4, 5.2, 21], B, 2, { lift: 1.2 }); r.enamel('view9', [18, 2, 10.6], W, 1.4, { lift: 1.15 }); r.tag('late9', [23, 6.6, 7.8], W, 2.6, { bright: .4 }); r.tag('name', [-13.4, 2.6, -6], N, 3.4, { lift: 1.15 }); r.tag('name', [-2.4, 2.8, 21], B, 3.4, { lift: 1.15 }); r.tag('num', [1.9, 3.1, -6], N, .72, { lift: 1.1 });
    for (const [key, p, n] of [['pFish', [8.6, 1.75, -6], N], ['pWet', [-18, 1.75, 8.4], E], ['pCone', [4, 1.75, 21], B]]) r.frame(key, p, n, 1.15, { lift: 1.15 }); } });

stop('Everyone at once', { duck: [6.5, 0, 6.5], cell: [d => d < 8 ? .5 : d < 20 ? 1 : 2, d => d < 2.4 ? .5 : 1, d => d < 8 ? .5 : 1], air: [.24, .26, .25], dress: BIG,
  mirror: { at: [0, 1.7, 9], low: -9, boxes: [[[-20, 0, -3.5], [20, 9, 20]], [[-20, 0, -3.5], [20, 9, 20]]], pools: [[-1.4, 4, 1.6, .9], [2.4, 1, 1.3, .7], [-11, 6, 1.8, .9], [11, 6, 1.7, .8], [-4, 9.6, 1.9, .9], [6, 14.6, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = x => G.find(b => b.min[0] === x), k = r.k;
    irons(r, L, 11, [[-12.6, 1], [12.6, 1], [-12.6, 13], [12.6, 13]], { z: [1, 13], x: [-12.6, -4.2, 4.2, 12.6] });
    [[-9.6, 1.6, 1], [-3, 2.6, 1], [4.4, 1.2, 1], [11, 6, 1], [-14.6, 10, 'zap'], [-5, 11.6, 1], [6.4, 11.6, 1], [15, 15.4, 1]].forEach(([x, z, on]) => pendant(r, [x, 6.8, z], 11, { on, reach: 4.6, down: 6.4, wide: 2.2, k: 1.15 })); bounce(r, [[0, 7, 0], [-13, 7.4, 7], [13, 7.4, 7]]);
    for (const x of [-16, -10.4, -4.4, 4.4, 10.4, 16]) r.tube([x, 8.8, -4.7], 0, 1.5, 9, { on: x === 10.4 ? .5 : 1, k: 1.3 }); for (const [p, n] of [...[-16.6, -8.6, -3, 3, 9, 16.6].map(x => [[x, 3.3, -3.5], N]), [[-20, 3.4, 3], E], [[-20, 4.6, 14], E], [[20, 3.4, 3], W], [[20, 4.6, 5.6], W], [[-14.6, 2.4, 20], B], [[-1, 2.4, 20], B], [[6, 2.4, 20], B], [[13.4, 2.4, 20], B], ...[-15, -8, 0, 7, 14].map(x => [[x, 6, 25], B])]) r.bulb(p, n, { r: 1.7, far: true }); corridor(r, L.air[3], -1); corridor(r, L.air[4], 1);
    // the fence, and the way over it
    wood(r, G.filter(b => b.min[0] === 1)); for (const [x, z, n] of [[-3, 6.83, B], [-3, 7.17, N]]) onBars(r, 'crowd', [x, .5, z], n, 1.1);
    // the clock, the board, and a desk where nobody has been helped so far
    r.movers.push(clock([0, 7.4, 7.6], 11, 1.5)); r.sign('dep', [-9.4, 5.7, .8], N, 4, 11, { deep: .2, bright: .5 }); { const b = at(-1.9); k.rod([0, 0, 13], [0, 1.02, 13], 1.86, 1.86, 0x5a3a2c, 'wood', { sides: 18 }); k.rod([0, 1.02, 13], [0, 1.1, 13], 1.9, 1.9, 0x8a5e38, 'wood', { sides: 18 }); k.rod([0, 1.1, 13], [0, 2.44, 13], .5, .5, 0x3a3e40, 'dark', { sides: 12 }); k.rod([0, 2.3, 13], [0, 2.5, 13], 1.1, 1.1, r.ink.trim, 'shell', { sides: 18 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const F = turned([Math.sin(a) * 1.13, 2.4, 13 + Math.cos(a) * 1.13], { yaw: a }); r.card('help', F, 1.5, 1.5 / RATIO('help'), STAY, { y: .12, bright: .15 }); r.with(F, STAY, k => k.box(0, .12, -.02, 1.56, .44, .03, IRON, 'dark', { b: 0 })); } bones(r, [.9, .3, 13.2], .4, { seed: 31, hold: 'paper' }); k.box(-1.1, 1.14, 12.6, .16, .1, .16, 0xd8a524, 'metal', { b: .04 }); }
    // the line. It hasn't moved
    r.sign('peak', [0, 7.6, -1.2], N, 2.6, 11); r.tag('one', [-3.4, 7.2, -6], N, .84, { spin: .04, lift: 1.1 }); [-6.3, -5.3, -4.35].forEach((x, i) => { bench(r, turned([x, 5.6, -5.55]), .8); r.movers.push(gus([x, 6.1, -5.45], { first: 'rush1', wait: 'rush2', near: i ? 0 : 9, hold: i === 1 ? paper1 : i === 2 ? cup : null })); }); for (let i = 0; i < 7; i++) bones(r, [-9 - i * 1.5, 5.6, -4.9], Math.PI / 2 + Math.sin(i * 3) * .3, { seed: 40 + i, hat: i % 3 !== 0, coat: i % 4 !== 1, hold: ['bag', null, 'paper', 'watch'][i % 4] }); for (let i = 0; i < 5; i++) bones(r, [9.4 + i * 1.7, 5.6, -4.9], -Math.PI / 2 + Math.sin(i * 3) * .4, { seed: 60 + i, hat: i % 2 === 0, coat: i !== 3, hold: [null, 'bag', 'watch', 'paper'][i % 4] });
    kiosk(r, at(-19.2), E, 'shopA'); kiosk(r, at(17.9), W, 'shopB'); r.tag('right', [-5, 1.3, -3.5], N, 1.5, { lift: 1.2 }); r.tag('crowd', [4.8, 1.3, -3.5], N, 1.4, { lift: 1.2 }); r.frame('group', [2.2, 1.4, -3.5], N, .84, { lift: 1.15 }); r.enamel('rush', [9.4, 1.5, -3.5], N, 2.2, { lift: 1.15 });
    r.enamel('strong', [20, 4.2, 9.8], W, 1.6, { lift: 1.2 }); r.enamel('same', [-20, 4.2, 9.8], E, 1.6, { lift: 1.2 }); r.enamel('alsoLine', [-11, 1.7, 20], B, 1.4, { lift: 1.15 }); r.tag('push', [3.4, 5.5, 25], B, 2.8, { bright: .4 });
    r.tag('name', [14.6, 1.4, -3.5], N, 3.4, { lift: 1.15 }); r.tag('name', [-13, 1.4, -3.5], N, 3.4, { lift: 1.15 }); r.tag('num', [-2.6, 1.4, -3.5], N, .72, { lift: 1.1 }); for (const [key, p, n] of [['pTwins', [8.6, 1.2, 20], B], ['pHugs', [-20, 1.2, 5.6], E], ['pGhost', [20, 1.2, 1], W], ['pPlunger', [15.8, 1.2, 20], B]]) r.frame(key, p, n, .95, { lift: 1.15 }); } });

stop('Hot floor', { duck: [3.5, 3.06, -23.4], cell: [d => d < 9 ? .5 : d < 20 ? 1 : 2, d => d < 5.4 ? .5 : 1, d => d < 5 ? .5 : 1], air: [.24, .22, .2], dress: BIG,
  mirror: { at: [0, 4.7, 1.5], low: 2, boxes: [[[-13, 3, -13], [13, 13, 3]], [[-13, 0, -13], [13, 13, 3]]], pools: [[-1.2, 1.7, 1.4, .7], [2.6, 1, 1.2, .6], [-7.4, 1.4, 1.7, .8], [7.6, 1.8, 1.5, .8], [0, -17, 1.9, .9], [-9, -20, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = (x, z) => G.find(b => b.min[0] === x && (z === undefined || b.min[2] === z)), k = r.k, HEAT = [2.4, 1.2, .5];
    // four boilers, and one of them is number one
    boiler(r, at(-13, -7.4), E, 14, { name: 'b1', seed: 3 }); boiler(r, at(-13, -12.4), E, 14, { name: 'b2', seed: 5 }); boiler(r, at(9.4, -7.4), W, 14, { name: 'b3', seed: 7 }); boiler(r, at(9.4, -12.4), W, 14, { name: 'b4', seed: 9 }); r.lamps.push({ p: [-5, 1.4, -6.5], c: HEAT, r: 5 }, { p: [5, 1.4, -6.5], c: HEAT, r: 5 });
    for (const z of [-10.6, -5.6, 1]) girder(r, [-13, 14, z], [13, 14, z], { h: .6 }); for (const x of [-7, 7]) girder(r, [x, 14, -13], [x, 14, 3], { h: .3, w: .2 }); for (const x of [-11, 11]) column(r, x, -18.4, 3, 12, { at: [3] }); girder(r, [-18, 12, -18.4], [18, 12, -18.4], { h: .5 });
    [[-8.4, 9.4, 1.3, 14, 1], [8.4, 9.4, 1.3, 14, 1], [-7.4, 8.6, -18.4, 12, 1], [0, 8.9, -18.4, 12, 1], [7.4, 8.6, -18.4, 12, 'zap'], [-14.4, 8.4, -21, 12, 1], [14.6, 8.4, -21, 12, 1]].forEach(([x, y, z, top, on]) => pendant(r, [x, y, z], top, { on, reach: 4.4, down: y - 3.4, wide: 2.1, k: 1.15 })); bounce(r, [[0, 7.6, 0], [-9, 7, -17], [9, 7, -17]], .5);
    for (const s of [-1, 1]) for (const x of [17, 21.4, 25.8]) r.tube([s * x, 7.6, -.6], 0, 1.5, 8.4, { on: x === 21.4 ? .5 : 1, k: 1.2 }); corridor(r, L.air[5], -1); corridor(r, L.air[7], -1);
    for (const [p, n] of [[[-29, 5.8, -.5], E], [[-24, 5.8, 3], B], [[-15, 5.8, 3], B], [[-17, 5.8, -4], N], [[-25, 5.8, -4], N], [[17.6, 5.8, 3], B], [[24, 5.8, 3], B], [[17, 5.8, -4], N], [[22.6, 5.8, -4], N], [[-3.6, 6.8, -24], N], [[3.6, 6.8, -24], N], [[-12.6, 6.4, -24], N], [[16.4, 6.4, -24], N], [[18, 6.6, -14.4], W], [[18, 6.6, -22], W], [[-24, 9, -15.4], E], [[-24, 9, -21], E], [[-10, 6, 3], B], [[11, 6, 3], B]]) r.bulb(p, n, { r: 1.7, far: true });
    // Gus is making the best of it
    k.box(-3.2, 3.23, .45, .56, .46, .5, 0x8a5e38, 'wood', { b: .02 }); r.movers.push(gus([-3.2, 3.5, .5], { yaw: Math.PI, first: 'roast1', wait: 'roast2', near: 7, hold: stick })); k.pipe([[-9.4, 6.8, -10.6], [-3, 6.05, -10.7], [3, 6.05, -10.7], [9.4, 6.8, -10.6]], .01, 0xd8d2c0, 'cloth', 24, 5); [[-6.4, 0xd8301e], [-4.4, 0xf4efdc], [-2, 0x2f7ac0], [.4, 0xffd23f], [2.8, 0x3c9a50], [5, 0xf4efdc], [6.8, 0x7a4a8a]].forEach(([x, c]) => { const y = 5.98 + x * x * .0095; k.box(x, y - .24, -10.68, .2, .46, .06, c, 'cloth', { b: .02 }); k.box(x + .1, y - .44, -10.68, .32, .17, .06, c, 'cloth', { b: .02 }); });
    r.tag('fixed', [-7.6, 4.95, 3], B, 2.6, { lift: 1.2, bright: .2 }); r.tag('therm', [5, 5.1, 3], B, .56, { lift: 1.2, bright: .25 }); r.tag('toast', [-10.8, 4.6, 3], B, 1.3, { spin: -.03, lift: 1.1 }); r.tag('bare', [7.4, 4.8, 3], B, 1.05, { lift: 1.1 }); r.tag('who11', [10.4, 4.6, 3], B, 1.3, { spin: .04, lift: 1.1 });
    // the controls. They don't
    machines(r, at(-28.6), E, ['m1', 'm2', 'm3'], { color: 0x4a4442 }); { const b = at(-22), c = [-19.5, 3]; k.slab(b.min[0], 3, b.min[2], b.max[0], 3.95, b.max[2], 0x4a4442, 'dark'); k.box(-19.5, 4, 2.5, 5.1, .1, .96, 0x8a5e38, 'wood', { b: .02 }); for (let i = 0; i < 9; i++) { k.rod([-21.7 + i * .5, 4.05, 2.4], [-21.7 + i * .5, 4.09, 2.4], .07, .07, [0xd8301e, 0x3c9a50, 0xffd23f][i % 3], 'shell', { sides: 8 }); } } r.enamel('control', [-13.9, 5.6, 3], B, 1.5, { lift: 1.2 }); r.tag('mitten', [-24.6, 4.75, -4], N, .95, { lift: 1.1 }); r.frame('pWet', [-20, 4.75, -4], N, 1.15, { lift: 1.15 });
    r.enamel('sauna', [15.2, 5.4, 3], B, 1.5, { lift: 1.2 }); kiosk(r, at(25), N, 'shop11'); bench(r, turned([17, 3, 2.72], { yaw: Math.PI }), 1.96); r.frame('pToast', [20.6, 4.75, 3], B, 1.15, { lift: 1.15 }); r.tag('name', [21, 5.4, -4], N, 3, { lift: 1.15 }); r.enamel('cold11', [29, 7.2, .7], W, 1.6, { lift: 1.2 });
    // and on the other side, the pump
    { const b = at(6.6), z = -22.7; k.slab(6.6, 3, -24, 14.4, 3.4, -21.4, 0x2f3334, 'dark'); k.box(8.6, 4.8, z, 3.2, 2.8, 2, 0x4a4442, 'dark', { b: .08 }); k.rod([10.2, 4.8, z], [11.2, 4.8, z], .5, .5, 0x5a5f5c, 'metal', { sides: 12 }); k.box(13.4, 4.6, z, 1.6, 2.4, 1.8, r.ink.trim, 'shell', { b: .06 }); for (const x of [7.6, 9.6]) k.rod([x, 6.2, z], [x, 12, z], .26, .26, 0x5a5250, 'dark', { sides: 10 }); r.card('pump', turned([8.6, 4.9, -21.69]), 1.5, 1.5 / RATIO('pump'), STAY, { bright: .15 }); r.with(null, STAY, k => k.box(8.6, 4.9, -21.71, 1.56, .78, .03, IRON, 'dark', { b: 0 }));
      r.movers.push((g, shape) => { const q = grp(g, 11.8, 5.1, -21.8), m = shape(kit(k => { k.ring(0, 0, 0, 1.5, .13, 0xc23a2a, 'shell', { seg: 24 }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; k.rod([0, 0, 0], [Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0], .07, .06, 0xc23a2a, 'shell', { sides: 6 }); } k.rod([0, 0, -.5], [0, 0, .14], .22, .22, 0x8f979b, 'metal', { sides: 12 }); }), q, [11.8, 5.1, -21]); return (s, t) => { q.rotation.z = -t * 1.1 - Math.sin(t * 2.2) * .12; }; }); }
    { const b = at(-10), R = rnd(6); for (const [x, y, z, w, h, d] of [[-9.1, 3.55, -22.5, 1.6, 1.1, 1.5], [-7.4, 3.45, -22.4, 1.3, .9, 1.3], [-8.4, 4.6, -22.5, 1.5, 1, 1.4]]) { k.box(x, y, z, w, h, d, 0x8a5e38, 'wood', { b: .03, ry: (R() - .5) * .2 }); for (const s of [-1, 1]) k.box(x + s * w * .34, y, z, .12, h + .02, d + .02, 0x5e4026, 'wood', { b: 0 }); } }
    r.tag('across', [-24, 8.46, -18.2], E, 2.6, { bright: .4 }); r.tag('name', [-6.4, 5.6, -24], N, 3.4, { lift: 1.15 }); r.tag('num', [2.4, 5.2, -24], N, .72, { lift: 1.1 }); r.frame('pCone', [18, 4.75, -22.4], W, 1.15, { lift: 1.15 }); } });

stop('Fall forever', { duck: [-3.5, 4, 2.5], cell: [d => d < 9 ? .5 : d < 20 ? 1 : 2, d => d < 6.4 ? .5 : 1, d => d < 5.4 ? .5 : 1], air: [.23, .24, .25], dress: BIG,
  mirror: { at: [0, 5.7, -1], low: 3, boxes: [[[-12, 4, -16.8], [12, 14, 3]], [[-12, 0, -16.8], [12, 14, 3]]], pools: [[-1.2, 1.7, 1.4, .7], [2.6, -1, 1.2, .6], [-7.4, .4, 1.7, .8], [7.6, -2, 1.5, .8], [-19, -1, 1.9, .9], [20, 0, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = (x, y) => G.find(b => b.min[0] === x && (y === undefined || b.min[1] === y)), k = r.k;
    // elevators. This is where they end up
    lift(r, at(-11.6, 6.4), E, 15, { sign: 'lift1', seed: 2 }); lift(r, at(-11.6, 0), E, 15, { sign: 'lift2', fallen: true, seed: 3 }); lift(r, at(8.6, 9.2), W, 15, { sign: 'lift3', seed: 4 }); lift(r, at(8.6, 3.4), W, 15, { sign: 'lift1', seed: 5, lit: false }); bones(r, [-9.9, 6.58, -14.4], Math.PI / 2, { seed: 5, hold: 'bag' }); bones(r, [-10.4, 6.58, -13.4], 1.2, { seed: 9, hold: 'watch', coat: false }); bones(r, [9.9, 9.38, -13], -Math.PI / 2, { seed: 14, hold: 'paper' });
    for (const s of [-1, 1]) for (const z of [-15.8, -12.4, -10.8, -7.4]) k.slab(s * 11.94 - .06, 0, z - .06, s * 11.94 + .06, 15, z + .06, 0x4a4d4c, 'metal'); for (const z of [-11.4, -5.6]) girder(r, [-12, 15, z], [12, 15, z], { h: .6 }); for (const x of [-10, 10]) column(r, x, -21.6, 6, 15, { at: [6] }); girder(r, [-16, 15, -21.6], [16, 15, -21.6], { h: .5 });
    [[-7.4, 10, .4, 15, 1], [7.4, 10, .4, 15, 1], [-6, 11, -20.6, 15, 1], [6, 11, -20.6, 15, 1], [-13.4, 10.6, -23, 15, 'zap'], [13.4, 10.6, -23, 15, 1]].forEach(([x, y, z, top, on]) => pendant(r, [x, y, z], top, { on, reach: 4.6, down: y - (z < -9 ? 6.4 : 4.4), wide: 2.1, k: 1.15 })); bounce(r, [[0, 8, -2], [0, 7, -11], [-9, 10, -19], [9, 10, -19]], .5);
    for (const s of [-1, 1]) for (const x of [16, 20.6, 25.4]) r.tube([s * x, 8.6, -1], 0, 1.5, 9.4, { on: s * x === 20.6 ? .5 : 1, k: 1.2 }); corridor(r, L.air[5], 1); corridor(r, L.air[6], -1);
    for (const [p, n] of [[[-29, 6.9, -3.6], E], [[-23, 6.9, 3], B], [[-14.4, 6.9, 3], B], [[-17, 6.9, -5], N], [[-24, 6.9, -5], N], [[29, 6.9, -1], W], [[15, 6.9, 3], B], [[23, 6.9, 3], B], [[17, 6.9, -5], N], [[23, 6.9, -5], N], [[-4, 9.6, -27], N], [[4, 9.6, -27], N], [[-9, 9.4, -27], N], [[9, 9.4, -27], N], [[-16, 9.4, -19], E], [[16, 9.6, -18.6], W], [[-9.4, 7.6, 3], B], [[9.4, 7.6, 3], B]]) r.bulb(p, n, { r: 1.7, far: true });
    // how long it's been
    r.tag('floors', [0, 5.02, 3], B, 2, { bright: .4 }); r.movers.push((g, shape, T) => { const q = new THREE.Group(); q.position.set(0, 4.52, 2.985); q.rotation.y = Math.PI; g.add(q); shape(kit(k => k.box(0, 0, .02, 1.75, .56, .05, 0x0d0b08, 'dark', { b: .02 })), q, [0, 4.5, 2.6]); const set = wheels(T, q, 4, .37, [0, 4.5, 2.6], { z: .05 }); let sum = 0; return (s, t, dt) => { if (s.p.v[1] < 0 && !s.p.ground) sum += -s.p.v[1] * dt / 3; set(sum); }; });
    r.tag('hold', [5.4, 6, 3], B, 2.6, { lift: 1.2, bright: .15 }); r.tag('queue', [-5.4, 6, 3], B, 2.3, { bright: .5 }); r.tag('air', [-8.8, 5.2, 3], B, 1.3, { spin: .03, lift: 1.1 }); r.tag('num', [8.4, 5.3, 3], B, .72, { lift: 1.1 });
    kiosk(r, at(-28.4), B, 'shop12'); bench(r, turned([-19, 4, 2.72], { yaw: Math.PI }), 1.96); bench(r, turned([19, 4, 2.72], { yaw: Math.PI }), 1.96); bones(r, [18.35, 4, 2.74], Math.PI, { sit: .5, seed: 24, hold: 'watch' }); machines(r, at(25.8), N, ['m1', 'm2'], { color: 0x5a3f7c }); r.tag('music', [-21.6, 5.75, -5], N, .95, { lift: 1.1 }); r.enamel('music12', [20, 5.75, -5], N, 1.4, { lift: 1.15 }); r.tag('panel', [23.4, 5.4, 3], B, .8, { lift: 1.1 }); r.enamel('stairs12', [-29, 8.4, .3], E, 1.6, { lift: 1.2 });
    r.tag('name', [-19, 7.2, 3], B, 3.4, { lift: 1.15 }); r.frame('pHoles', [-15.4, 5.75, -5], N, 1.15, { lift: 1.15 }); r.frame('pTooth', [15.6, 5.75, 3], B, 1.15, { lift: 1.15 });
    // upstairs there's two more of them
    for (const x of [-13, 13]) { const z = -25.4; k.slab(x - 1.6, 6, -27, x + 1.6, 10.4, z - .1, 0x3a3e40, 'dark'); k.slab(x - 1.1, 6.02, z - .12, x + 1.1, 9.1, z - .06, 0x0d0b08, 'dark'); for (const s of [-1, 1]) { k.slab(x + s * .82 - .34, 6.02, z - .08, x + s * .82 + .34, 9.1, z - .03, 0x9aa19d, 'shell'); k.slab(x + s * 1.35 - .25, 6, z - .12, x + s * 1.35 + .25, 10.4, z, r.ink.trim); } k.slab(x - 1.6, 9.1, z - .12, x + 1.6, 10.4, z, r.ink.trim); r.card('lift2', turned([x, 9.6, z + .01]), 1.7, 1.7 / RATIO('lift2'), STAY, { bright: .3 }); }
    r.sign('lobby12', [0, 10.6, -23.6], N, 3.6, 15); r.tag('sky12', [-16, 9, -22.6], E, 2.6, { bright: .4 }); r.tag('pSpace', [7.4, 7.9, -27], N, 1.2, { lift: 1.1 }); } });

stop('Keep going', { duck: [8.9, 3.06, -27.4], cell: [d => d < 11 ? .5 : d < 22 ? 1 : 2, d => d < 5 ? .5 : 1, d => d < 5 ? .5 : 1], air: [.25, .24, .25], dress: BIG,
  mirror: { at: [0, 3.7, 1.5], low: 1, boxes: [[[-16, 2, -9], [16, 11, 3]], [[-16, 0, -9], [16, 11, 3]]], pools: [[-1.2, 1.7, 1.4, .7], [2.6, 1, 1.2, .6], [-7.4, 1.4, 1.7, .8], [7.6, 1.8, 1.5, .8], [2, -20, 1.9, .9], [12, -24, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = x => G.find(b => b.min[0] === x), k = r.k, R = rnd(12), GUM = [0xff7fb0, 0xe85a94, 0xffa9cc];
    vat(r, at(-15.4), 2); vat(r, at(10), 5); vat(r, at(-11.4), 8); vat(r, at(16.6), 11); for (const [x, z, y] of [[-12.7, -5.7, 6.2], [12.7, -5.7, 6.2], [-9.4, -25.4, 7.4], [19, -25, 7.4]]) { k.rod([x, y + 1.5, z], [x, 12, z], .42, .42, 0x7f8783, 'dark', { sides: 12 }); k.rod([x, y + 1.4, z], [x, y + 1.7, z], .56, .56, r.ink.trim, 'shell', { sides: 12 }); k.rod([x, y + .2, z], [x, y + 1.5, z], .16, .2, GUM[0], 'shell', { sides: 8 }); }
    for (const z of [-6, 0]) girder(r, [-16, 12, z], [16, 12, z], { h: .6 }); for (const x of [-6, 14.6]) column(r, x, -21.4, 3, 12, { at: [3] }); girder(r, [-12, 12, -21.4], [22, 12, -21.4], { h: .5 });
    [[-7.4, 8.4, 1.2, 1], [7.4, 8.4, 1.2, 1], [-3, 8.6, -20, 1], [6, 8.6, -23.6, 1], [12, 8.6, -18.6, 'zap'], [19, 8.8, -20.6, 1]].forEach(([x, y, z, on]) => pendant(r, [x, y, z], 12, { on, reach: 4.6, down: y - (z < -9 ? 3.4 : 2.4), wide: 2.1, k: 1.15 })); bounce(r, [[0, 7, -3], [2, 6, -12], [-4, 7, -18], [13, 7, -24]], .6); for (const [x, z] of [[-2, -13.6], [6.6, -13.6], [1, -9.6]]) r.tube([x, 11.2, z], 0, 1.5, 12, { k: 1.6 });
    for (const x of [-19, -23.4, -27.8]) r.tube([x, 6.6, 0], 0, 1.5, 7.4, { on: x === -23.4 ? .5 : 1, k: 1.2 }); corridor(r, L.air[6], -1); corridor(r, L.air[7], 1);
    for (const [p, n] of [[[-31, 4.9, 0], E], [[-26.6, 4.9, 3], B], [[-18, 4.9, 3], B], [[-20, 4.9, -3], N], [[-26, 4.9, -3], N], [[16, 7.4, 1.1], W], [[-10, 4.8, 3], B], [[-4.6, 4.8, 3], B], [[4.6, 4.8, 3], B], [[10, 4.8, 3], B], [[3.4, 6.8, -28], N], [[9.4, 6.8, -28], N], [[-5, 6.4, -28], N], [[14, 6.4, -28], N], [[-12, 6.8, -17.6], E], [[22, 6.6, -17], W], [[22, 8.6, -25], W], [[0, 6.4, -15.6], B], [[14, 6.4, -15.6], B]]) r.bulb(p, n, { r: 1.7, far: true });
    r.tag('knows', [-7.6, 4.6, 3], B, 3.2, { bright: .5 }); r.tag('chew', [7.4, 4.1, 3], B, 1.5, { lift: 1.2 }); r.tag('used', [11.8, 3.9, 3], B, .95, { spin: .04, lift: 1.1 }); r.tag('cost', [-12.4, 3.9, 3], B, .95); r.sign('fac', [0, 9.4, -8.4], N, 4.6, 12); r.enamel('vat1', [-6, 7, -9], N, 1.8, { lift: 1.2 }); r.enamel('vat2', [11.6, 7, -9], N, 1.8, { lift: 1.2 });
    for (let i = 0; i < 60; i++) { const a = i % 3, p = a === 0 ? [-4.01 + .02, 1.6 + R() * 7, -9.4 - R() * 5] : a === 1 ? [-16 + R() * 12, 1 + R() * 8, -8.99] : [9.7 + R() * 6, 1 + R() * 8, -8.99]; k.ball(...p, .05 + R() * .1, GUM[R() * 3 | 0], 'shell', { ...(a ? { sz: .4 } : { sx: .4 }), detail: 1 }); }
    // the mixer, and what goes into it
    { const b = at(-30.6); k.slab(-30.6, 2, -2.6, -28.6, 3.2, 2.4, 0x4a4d4c, 'dark'); k.box(-29.7, 3.8, -.1, 1.7, 1.3, 4.6, r.ink.trim, 'shell', { b: .06 }); r.movers.push((g, shape) => { const all = [-1.2, 1.2].map((z, i) => { const q = grp(g, -28.72, 3.7, z); shape(kit(k => { k.rod([-.08, 0, 0], [.08, 0, 0], .95, .95, 0x8f979b, 'metal', { sides: 16 }); for (let j = 0; j < 12; j++) { const a = j * TAU / 12; k.box(0, Math.cos(a) * 1.05, Math.sin(a) * 1.05, .16, .24, .24, 0x8f979b, 'metal', { b: 0, rx: a }); } k.rod([-.1, 0, 0], [.14, 0, 0], .26, .26, 0xd8a524, 'metal', { sides: 10 }); }), q, [-28.4, 3.7, z]); return q; }); return (s, t) => { all[0].rotation.x = t * .5; all[1].rotation.x = -t * .5 + .26; }; }); r.enamel('mix13', [-31, 5.9, 0], E, 1.6, { lift: 1.2 }); }
    kiosk(r, at(-25), B, 'shop13'); bench(r, turned([-19.6, 2, 2.72], { yaw: Math.PI }), 1.96); r.frame('pTooth', [-22.6, 3.75, -3], N, 1.15, { lift: 1.15 }); r.enamel('wash', [-17.6, 3.75, -3], N, 1.3, { lift: 1.15 }); r.enamel('raw', [16, 6.3, 1.1], W, 1.6, { lift: 1.2 });
    // belts. Nobody turned them off, they just gave up
    for (const [b, o] of [[at(-3.4), 0], [at(15.6), 0]]) { const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, z = (z0 + z1) / 2; k.slab(x0, y0, z0 + .1, x1, y1 - .3, z1 - .1, 0x4a4d4c, 'dark'); k.slab(x0, y1 - .3, z0, x1, y1 - .22, z1, 0x17191a, 'cloth'); for (const q of [z0, z1]) k.slab(x0, y1 - .34, q - .05, x1, y1 - .14, q + .05, r.ink.trim); for (let i = 0; i < 12; i++) k.ball(x0 + .3 + R() * (x1 - x0 - .6), y1 - .06, z0 + .3 + R() * (z1 - z0 - .6), .16, [0xff7fb0, 0xffd23f, 0x5ab0e8, 0x6fc46a, 0xff8a3a][R() * 5 | 0], 'shell', { detail: 1 }); }
    r.enamel('qc', [-.4, 5.6, -28], N, 2.6, { lift: 1.2 }); r.enamel('lean', [-7.2, 4.7, -28], N, 1.3); r.tag('sticky', [22, 6.4, -20.6], W, 2.6, { bright: .4 }); r.tag('name', [12.4, 5.2, -28], N, 3.2, { lift: 1.15 }); r.tag('num', [4.2, 5.2, -28], N, .72, { lift: 1.1 }); r.frame('pPlunger', [-5.4, 4.75, -28], N, 1.15, { lift: 1.15 }); r.frame('pCone', [16, 4.75, -28], N, 1.15, { lift: 1.15 }); } });

stop('Flop Airlines', { duck: [-3.5, 9.06, -18.4], cell: [d => d < 9 ? .5 : d < 20 ? 1 : 2, d => d < 5.4 ? .5 : 1, d => d < 5 ? .5 : 1], air: [.25, .25, .26], dress: BIG,
  mirror: { at: [0, 2.7, 1.5], low: 0, boxes: [[[-15, 1, -19], [15, 13, 3]], [[-15, 1, -19], [15, 13, 3]]], pools: [[-1.2, 1.7, 1.4, .7], [2.6, 1, 1.2, .6], [-7.4, .4, 1.7, .8], [7.6, 0, 1.5, .8], [-21, 1, 1.9, .9], [20, 0, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = (x, y) => G.find(b => b.min[0] === x && (y === undefined || b.min[1] === y)), k = r.k, NAVY = 0x1f4a7c;
    for (const [x, z] of [[-7.4, -8], [7.4, -8], [-7.4, -18], [7.4, -18], [-14.2, -8], [14.2, -8]]) column(r, x, z, 0, 8, { w: .6, at: [0] }); for (const z of [-15, -3, 1.4]) girder(r, [-15, 14, z], [15, 14, z], { h: .6 }); for (const x of [-8, 8]) girder(r, [x, 14, -19], [x, 14, 3], { h: .3, w: .2 });
    [[-8.4, 9.6, .4, 1], [3.4, 9.6, .8, 1], [-3.4, 10, -2.6, 1]].forEach(([x, y, z, on]) => pendant(r, [x, y, z], 14, { on, reach: 4.6, down: y - 1.4, wide: 2.2, k: 1.15 })); for (const x of [-12, -6, 0, 6, 12]) r.tube([x, 13, -13], 0, 1.5, 14, { on: x === 6 ? .5 : 1, k: 1.5 }); for (const x of [-11, 0, 11]) r.tube([x, 7.3, -13.4], 0, 1.5, 8, { on: x ? 1 : .5, k: 1.3 }); bounce(r, [[0, 6, -4], [-9, 11.6, -12], [9, 11.6, -12], [10, 5, 0]], .55);
    for (const x of [-18, -22.6, -27.4, 18, 22.4]) r.tube([x, 5.8, .2], 0, 1.5, 6.6, { on: x === -22.6 ? .5 : 1, k: 1.2 }); corridor(r, L.air[4], -1); for (const [p, n] of [[[-33, 4, 0], E], [[-28.4, 4, 3], B], [[-18, 4, 3], B], [[-17.6, 4, -3.5], N], [[27, 6.1, .3], W], [[17.6, 4, 3], B], [[24, 4, 3], B], [[18.6, 4, -3.5], N], [[-11.6, 4.4, 3], B], [[11.6, 4.4, 3], B], [[-4, 12.4, -19], N], [[4, 12.4, -19], N], [[-10, 11.6, -19], N], [[10, 11.6, -19], N], [[-15, 11.6, -13], E], [[15, 11.6, -13], W]]) r.bulb(p, n, { r: 1.7, far: true });
    for (let z = -4.4; z > -18.6; z -= 1.4) for (const x of [-4.6, 4.6]) { if (Math.abs(z + 10.8) < .5) continue; k.rod([x, .3, z], [x, .42, z], .12, .1, IRON, 'dark', { sides: 8 }); k.ball(x, .46, z, .08, 0x7ac0ff, 'glow', { detail: 1 }); r.halo([x, .5, z], .5, [.5, .9, 1.6], .4, STAY); } // runway lights
    // our fleet. She's a train with wings on
    { const M = turned([11.2, 10.1, -1.6], { yaw: Math.PI / 2 }); wagon(r, M, { long: 8, seed: 72, tag: null, glow: 1.6 }); for (const [z, w, d] of [[-1.4, 7.4, 1.7], [1.7, 4.4, .9]]) { k.box(11.2, 11.34, z, w, .12, d, 0x96683e, 'wood', { b: 0 }); for (let i = -2; i <= 2; i++) k.box(11.2 + i * w / 5.2, 11.345, z, .09, .16, d + .04, 0x5e4026, 'wood', { b: 0 }); } k.box(11.2, 13.4, 1.8, .12, 1.1, 1.2, 0xff7a2f, 'shell', { b: 0 }); for (const s of [-1, 1]) r.card('tail', frame([11.2 + s * .07, 13.4, 1.8], [s, 0, 0]), 1, 1, STAY, { bright: .1 }); for (const z of [-4.6, 1]) for (const s of [-1, 1]) k.rod([11.2 + s * 1.2, 13.1, z], [11.2 + s * 1.2, 14, z], .02, .02, IRON, 'dark', { sides: 5 });
      r.movers.push((g, shape) => { const q = grp(g, 11.2, 11.5, -5.86); shape(kit(k => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3; k.box(Math.cos(a) * .62, Math.sin(a) * .62, 0, 1.2, .2, .05, 0x8a5e38, 'wood', { b: 0, rz: a, ry: .2 }); } k.ball(0, 0, -.06, .16, 0xd8301e, 'shell', { detail: 1 }); }), q, [11.2, 11, -6.4]); return (s, t) => { q.rotation.z = t * .8 + Math.sin(t * .37) * 1.2; }; }); }
    // check in, security, and a very long wait
    { const b = at(-13.6); k.slab(b.min[0], 1, b.min[2] + .1, b.max[0], 2, b.max[2], NAVY, 'shell'); k.box(-10.1, 2.05, 2.42, 7.1, .1, 1.06, 0x8a5e38, 'wood', { b: .02 }); for (const x of [-12.4, -9.9, -7.6]) { k.box(x, 2.28, 2.6, .5, .4, .06, 0x17181a, 'dark', { b: .01, rx: .2 }); } suitcase(k, -11.2, 2.36, 2.4, .7, .5, .26, 0x8a3a2c, { ry: .3 }); r.enamel('checkIn', [-10, 3.7, 3], B, 2.8, { lift: 1.2 }); }
    bench(r, turned([7.4, 1, 2.72], { yaw: Math.PI }), 1.96); bones(r, [6.85, 1, 2.74], Math.PI, { sit: .5, seed: 33, hold: 'bag' }); bench(r, turned([18, 1, 2.72], { yaw: Math.PI }), 1.96); machines(r, at(21), N, ['m1', 'm2', 'm3'], { color: NAVY }); r.frame('pFish', [21, 2.75, 3], B, 1.15, { lift: 1.15 }); r.enamel('lounge', [16.6, 3.6, -3.5], N, 1.5, { lift: 1.15 }); r.enamel('taxi', [27, 5.2, .3], W, 1.6, { lift: 1.2 });
    { const b = at(-24); k.slab(-24, 1, -2.8, -19, 1.7, -1.6, 0x4a4d4c, 'dark'); k.slab(-24, 1.7, -2.7, -19, 1.76, -1.7, 0x17191a, 'cloth'); k.box(-21.6, 1.86, -2.2, 1.5, .24, 1.22, NAVY, 'shell', { b: .03 }); for (const [x, i] of [[-23.3, 0], [-19.6, 1]]) { k.box(x, 1.8, -2.2, .62, .1, .8, 0x8f979b, 'dark', { b: .02 }); if (!i) { k.box(x, 1.98, -2.2, .27, .23, .27, 0xe9e2cc, 'shell', { b: .02 }); for (const s of [-1, 1]) k.box(x + .137, 1.99, -2.2 + s * .065, .02, .085, .08, 0x1d1a18, 'shell', { b: 0 }); } else { k.box(x, 1.9, -2.2, .4, .12, .42, 0x2a2622, 'cloth', { b: .02 }); } } for (const z of [-.8, .8]) k.slab(-22, 1, z - .1, -20.8, 3.5, z + .1, 0x8f979b, 'metal'); k.slab(-22, 3.3, -.9, -20.8, 3.5, .9, 0x8f979b, 'metal'); r.card('secur', turned([-21.4, 3.86, 0], { yaw: Math.PI / 2 }), 1.7, 1.7 / RATIO('secur'), STAY, { bright: .2 }); r.card('secur', turned([-21.4, 3.86, 0], { yaw: -Math.PI / 2 }), 1.7, 1.7 / RATIO('secur'), STAY, { bright: .2 }); r.with(turned([-21.4, 3.86, 0]), STAY, k => k.box(0, 0, 0, .02, .5, 1.74, IRON, 'dark', { b: 0 })); }
    kiosk(r, at(-32.4), B, 'shop14'); { const b = at(-28); k.slab(-28, 1, -3.5, -24.6, 1.4, -2.9, 0x5a5f5c, 'dark'); for (let i = 0; i < 9; i++) k.box(-27.5 + (i % 3) * 1.1, 1.5 + (i / 3 | 0) * .13, -3.2, .8, .1, .5, 0x8f979b, 'dark', { b: .02, ry: Math.sin(i * 5) * .1 }); } r.tag('flight', [-25.6, 4.5, -3.5], N, 2.4, { lift: 1.2, bright: .4 }); r.tag('name', [-23.6, 3.3, 3], B, 3.4, { lift: 1.15 }); r.frame('pSpace', [-17.4, 2.75, 3], B, 1.15, { lift: 1.15 });
    r.sign('dep14', [-8.6, 7, -3], N, 4.8, 14, { deep: .2, bright: .5 }); r.tag('gate', [-5.4, 3.1, 3], B, 1.35, { lift: 1.3, bright: .15 }); r.tag('safety', [5.6, 3.2, 3], B, 1.9, { lift: 1.2, bright: .1 }); r.tag('bags', [8.6, 3.2, 3], B, 1.5, { lift: 1.2 }); r.tag('sock', [10.9, 2.8, 3], B, .95); r.enamel('fleet', [12, 7.6, 3], B, 2.4, { lift: 1.2 }); r.tag('num', [-14.2, 3.4, 3], B, .72, { lift: 1.1 });
    r.movers.push((g, shape) => { const p = new THREE.Group(); p.position.set(3.45, 1, -3.1); g.add(p); shape(kit(k => { k.rod([0, 0, 0], [0, 1.9, 0], .03, .025, 0xc3c8c8, 'metal', { sides: 8 }); k.ring(0, 1.8, 0, .14, .012, 0xc3c8c8, 'metal', { ry: Math.PI / 2, seg: 14 }); }), p, [3.2, 2, -2.6]); const seg = []; let at = new THREE.Group(); at.position.set(0, 1.8, 0); p.add(at); for (let i = 0; i < 4; i++) { shape(kit(k => k.rod([.02, 0, 0], [.3, 0, 0], .135 - i * .02, .115 - i * .02, i & 1 ? 0xf4efdc : 0xff6a2f, 'cloth', { sides: 12 })), at, [3.2, 2.6, -2.6]); seg.push(at); const q = new THREE.Group(); q.position.x = .29; at.add(q); at = q; } return (s, t) => { const hit = s.actors[0]?.hit > 0 ? 1 : 0; seg.forEach((o, i) => { o.rotation.z = -.3 + Math.sin(t * 3 - i * .8) * .16 + hit * .5; o.rotation.y = i ? Math.sin(t * 2.2 - i) * .14 : Math.PI / 2 + Math.sin(t * .7) * .5; }); }; });
    // upstairs: the gates, and everybody who got here on time
    for (const x of [-12.4, -9.4, 9.4, 12.4]) bench(r, turned([x, 9, -13.12]), 1.96); [[-12.8, 41, 'paper'], [-9, 42, 'watch'], [9.8, 43, 'bag']].forEach(([x, seed, hold]) => bones(r, [x, 9, -13.1], 0, { sit: .5, seed, hold })); for (const [x, key] of [[-5.5, 'gate2'], [5.5, 'gate3']]) { k.slab(x - 1.1, 9, -18.6, x + 1.1, 10, -17.3, NAVY, 'shell'); k.box(x, 10.05, -17.9, 2.2, .1, 1.4, 0x8a5e38, 'wood', { b: .02 }); r.enamel(key, [x, 12, -19], N, 1.5, { lift: 1.2 }); }
    r.tag('arrive', [15, 11.8, -10], W, 2.6, { bright: .4 }); r.tag('mural', [-15, 4.3, -12.4], E, 12, { bright: .22, lift: 1.4 }); r.tag('mural', [15, 4.3, -12.4], W, 12, { bright: .22, lift: 1.4 }); r.tag('mural', [-15, 9.2, -.4], E, 6, { bright: .22, lift: 1.4 }); bounce(r, [[-12, 4, -12.4], [12, 4, -12.4]], .7, 4.4); r.tag('pTwins', [-11, 10.8, -19], N, 1.15, { lift: 1.1 }); } });

stop('Frequent flyer', { duck: [18.4, 2.56, -11.4], cell: [d => d < 9 ? .5 : d < 21 ? 1 : 2, d => d < 5 ? .5 : 1, d => d < 6 ? .5 : 1], air: [.25, .26, .27], dress: BIG,
  mirror: { at: [-8, 4.2, .6], low: 1.5, boxes: [[[-26, 2.5, -2], [4, 9, 3]], [[-8, 0, -26], [19, 11, 3]]], pools: [[-1.4, 1.7, 1.2, .7], [-9, 1, 1.4, .8], [-15, 0, 1.7, .8], [-21, 1.4, 1.5, .8], [13, -10, 1.9, .9], [14, -18, 1.6, .8]] },
  more(r, L) {
    const G = L.add.filter(b => b.ghost), at = x => G.find(b => b.min[0] === x), k = r.k, NAVY = 0x1f4a7c;
    for (const z of [-8, -16.6]) girder(r, [-8, 12, z], [19, 12, z], { h: .6 }); for (const x of [0, 9]) girder(r, [x, 12, -26], [x, 12, -3], { h: .3, w: .2 }); for (const z of [-14, -21]) column(r, 14.4, z, 2.5, 12, { at: [2.5] });
    [[-3, 8.8, -14, 1], [4, 8.8, -19.6, 1], [-3.4, 8.8, -22.6, 'zap'], [14, 8.6, -8, 1], [14.4, 8.6, -17.4, 1], [12.4, 8.6, -23.6, 1]].forEach(([x, y, z, on]) => pendant(r, [x, y, z], 12, { on, reach: 4.8, down: y - (x > 9 ? 2.9 : .6), wide: 2.2, k: 1.15 })); r.tube([-1.9, 11, 1], 0, 1.5, 12, { k: 1.8 }); r.tube([2, 11, -1], 0, 1.5, 12, { k: 1.8, on: .5 }); bounce(r, [[0, 6, 0], [0, 6, -8], [3, 7, -18], [14, 7, -12]], .6);
    for (const x of [-8, -13, -18, -23]) r.tube([x, 7, .4], 0, 1.5, 7.8, { on: x === -18 ? .5 : 1, k: 1.2 }); for (const z of [-11, -16.6, -22.4]) r.tube([22, 9.8, z], 2, 1.5, 10.6, { k: 1.2 }); corridor(r, L.air[4], 1); corridor(r, L.air[6], 1);
    for (const [p, n] of [[[-26, 6.9, .5], E], [[-21, 5.4, 3], B], [[-15.6, 5.4, 3], B], [[-9, 5.4, 3], B], [[-23, 5.4, -2], N], [[-14, 5.4, -2], N], [[-5.4, 5.4, -2], N], [[19, 6.4, -3.6], W], [[19, 6.4, -6.6], W], [[12, 5.6, -3], B], [[16.6, 5.6, -26], N], [[25, 8.6, -12], W], [[25, 8.6, -20], W], [[-6, 7.4, -26], N], [[1, 7.4, -26], N], [[7, 7.4, -26], N]]) r.bulb(p, n, { r: 1.7, far: true });
    // where everybody's going. It stands in the fire, and it's still right
    { const b = at(-8); k.slab(-7.9, 0, -17, -6.5, 9, -9, 0x26292a, 'dark'); for (const z of [-17, -9.24]) k.slab(-8, 0, z, -6.4, 9, z + .24, r.ink.trim); k.slab(-8, 8.76, -17, -6.4, 9, -9, r.ink.trim); r.card('world15', frame([-6.49, 4.84, -13], E), 7.4, 7.4, STAY, { bright: .55 }); r.halo([-5.6, 5, -13], 7, [1.3, 1, .5], .06, STAY); r.lamps.push({ p: [-4.6, 5, -13], c: [1.2, .95, .5], r: 4 }); }
    r.tag('conn', [2.2, 7.6, -3.02 + 6.02], B, 2.2, { lift: 1.3, bright: .15 }); r.tag('turn', [-1.4, 5.6, -26], N, 4.4, { bright: .6 }); r.tag('delay', [-6.4, 4.6, 3], B, .95); suitcase(k, -3.5, 2.78, 2.5, .7, .5, .26, 0x8a3a2c, { ry: .3 }); suitcase(k, -3.55, 3.2, 2.52, .5, .34, .2, 0x2f5a7a, { ry: -.2 });
    kiosk(r, at(-25.4), B, 'shop15'); bench(r, turned([-18, 2.5, 2.72], { yaw: Math.PI }), 1.96); bench(r, turned([-13, 2.5, 2.72], { yaw: Math.PI }), 1.96); bones(r, [-12.35, 2.5, 2.74], Math.PI, { sit: .5, seed: 52, hold: 'watch' }); machines(r, at(-11), N, ['m1', 'm2', 'm3'], { color: NAVY }); r.enamel('bus15', [-26, 6.9, 2.2 - 3.4], E, 1.5, { lift: 1.2 }); r.tag('name', [-17.6, 4.7, -2], N, 3.4, { lift: 1.15 }); r.tag('num', [-10.6, 4.9, 3], B, .72, { lift: 1.1 }); r.frame('pKevin', [-15.4, 4.25, 3], B, 1.15, { lift: 1.15 });
    // the far side: nobody ever came for these
    { const b = at(10.4), R = rnd(8); k.slab(10.4, 2.5, -24.6, 12.8, 2.96, -20, 0x5a5f5c, 'dark'); k.slab(10.4, 2.96, -24.6, 12.8, 3.02, -20, 0x17191a, 'cloth'); for (let i = 0; i < 6; i++) suitcase(k, 11.1 + (i % 2) * 1, 3.28, -24 + (i >> 1) * 1.5 + (i % 2) * .4, .6 + R() * .2, .46, .3, [0x8a4a34, 0x35507d, 0x3f6a4a, 0xb08a4a, 0x7a3a5a, 0x4a4a50][i], { ry: (R() - .5) }); r.enamel('unclaimed', [14, 5.4, -26], N, 2.6, { lift: 1.2 }); }
    { const b = at(15.6); k.slab(15.6, 2.5, -4.2, 18, 3.5, -3, NAVY, 'shell'); k.box(16.8, 3.55, -3.7, 2.5, .1, 1.1, 0x8a5e38, 'wood', { b: .02 }); bones(r, [16.8, 2.9, -3.4], Math.PI, { seed: 55, hold: 'paper' }); r.enamel('helpless', [16.8, 5.9, -3], B, 1.8, { lift: 1.2 }); }
    r.enamel('walkway', [11.4, 7.4, -26], N, 1.8, { lift: 1.2 }); r.enamel('view15', [19, 4.4, -21], W, 1.5, { lift: 1.15 }); r.tag('lost15', [25, 8.4, -15.8], W, 2.6, { bright: .4 }); r.frame('pSock', [19, 4.25, -23.4], W, 1.15, { lift: 1.15 }); r.frame('pDuck', [11.4, 4.25, -3], B, 1.15, { lift: 1.15 }); } });

stop('Step stool', { dry: true, duck: [11.4, 4.46, -5.5], cell: [d => d < 9 ? .5 : d < 18 ? 1 : 2, d => d < 5 ? .5 : 1, d => d < 7 ? .5 : 1], air: [.26, .24, .21], dress: BIG,
  more(r, L) {
    irons(r, L, 12, [[-17, 2], [-17, 11], [-6, 11]], { z: [2, 11], x: [-17, -6] });
    for (const [x, z] of [[-20, 5], [-12, 3], [-10, 12], [-2, 2], [2, 9], [2, -4], [8, -4]]) pendant(r, [x, 8, z], 12, { down: 7.9, wide: 2.2, k: 1.2 });
    corridor(r, L.air[5]); bounce(r, [[0, 6, 0], [-11, 5, 6], [8, 8, -4]]);
    for (const x of [-21, -14, -6, 1]) r.bulb([x, 7.4, 21], B, { far: true });
    for (const x of [-23, -12, -6, -2, 2]) r.bulb([x, 3.4, 16], B, { far: true });
    r.tag('name', [-10, 5, -2], N, 4); r.tag('num', [-7.2, 5, -2], N, .85);
    r.tag('name', [-15, 6, 21], B, 3.5); r.tag('five', [-9, 6.5, 21], B, 1.2);
    r.tag('five', [4, 1.35, 2.6], W, 1.1, { lift: 1.1, spin: -.02 }); r.tag('step', [3.1, 1.25, -2], N, 1.35, { lift: 1.2 });
    r.frame('stool', [-1.5, 1.1, -2], N, .94); r.tag('ooo', [-19, 3.6, -2], N, 1.25, { spin: -.04 });
    kiosk(r, L.add.find(b => b.ghost && b.min[0] === -21), N, 'sole');
    bench(r, turned([-9, 4.5, 20.72], { yaw: Math.PI }), 1.96);
    // A work boot big enough to live in. The collision is in three parts so the toe is a seat.
    const k = r.k;
    k.box(-10.5, .275, 6.3, 5, .55, 2.6, BLACK, 'dark', { b: .1 });
    k.box(-11.95, 2.16, 6.3, 2.1, 3.32, 2.6, 0xc97129, 'cloth', { b: .14 });
    k.box(-9.53, 1, 6.3, 3.1, 1.05, 2.6, 0xdb853c, 'cloth', { b: .2 });
    k.box(-11.95, 3.62, 6.3, 2.2, .39, 2.7, 0x54342a, 'cloth', { b: .12 });
    k.box(-11.95, 3.825, 6.3, 1.8, .02, 2.25, BLACK, 'dark');
    for (const y of [1.7, 2.23, 2.76]) for (const d of [-1, 1]) k.limb([-10.85, y, 6.3 + d * .85], [-10.85, y + .5, 6.3 - d * .85], .11, .11, .5, 0xffedab, 'cloth');
    k.box(3.55, .2, 3.6, .3, .3, .62, 0xc23a2a, 'shell', { b: .03 }); k.pipe([[3.55, .35, 3.4], [3.55, .5, 3.45], [3.55, .5, 3.75], [3.55, .35, 3.8]], .014, 0xc3c8c8, 'metal', 10); k.rod([3.2, .05, 3.2], [2.95, .05, 3.75], .022, .022, 0xc3c8c8, 'metal', { sides: 8 }); k.box(3.22, .05, 3.13, .1, .05, .14, 0xc3c8c8, 'metal', { b: .01, ry: -.4 }); k.rod([3.6, 0, 4.4], [3.6, .13, 4.4], .055, .065, 0xf3eee0, 'shell', { sides: 14 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.rod([3.6, .13, 4.4], [3.6 + Math.cos(a) * .2, .0 + (i & 1) * .09, 4.4 + Math.sin(a) * .2], .002, .002, 0xe8e8e8, 'cloth', { sides: 3 }); }
  } });


stop('Special delivery', { dry: true, duck: [-8.4, 12, 7.4], cell: [d => d < 5 ? .5 : d < 18 ? 1 : 2, 1, d => d < 8 ? .5 : 1], air: [.23, .25, .28], dress: BIG,
  more(r, L) {
    const at = x => L.add.find(b => b.ghost && b.min[0] === x), k = r.k;
    for (const x of [10, 20]) for (const z of [6, 14]) column(r, x, z, 12, 24);
    for (const z of [6, 14]) girder(r, [4, 24, z], [26, 24, z]);
    for (const x of [7, 14, 22]) for (const z of [5, 13]) pendant(r, [x, 18, z], 24, { wide: 2, k: 1.2 });
    for (const x of [10, 16, 22]) r.bulb([x, 19.6, -2], N, { far: true });
    for (const z of [-17, -11, -5, 0]) for (const x of [-4, 4]) r.bulb([x, 7.4, z], x > 0 ? W : E, { far: true });
    r.tube([-6, 15.8, 5.6], 0, 1.8, 16); corridor(r, L.air[7], -1);
    bounce(r, [[0, 15.6, 3], [0, 4, -4], [0, 5, -16]], .95, 5);
    r.tag('parcel', [4, 15.02, 10.5], E, 2.8); r.tag('aim', [-5.6, 14, 8], B, 1.6, { bright: .5 });
    r.tag('frag', [2.6, 5.7, -21], N, 1.5, { spin: -.06, lift: 1.1 }); r.tag('late', [-9, 13.6, 4.4], E, 1.6); r.frame('mail', [-9, 13.6, 6.6], E, 1);
    r.tag('name', [14, 15, 2], N, 4); r.tag('num', [11.2, 15, 2], N, .86); r.tag('name', [0, 13, -21], N, 5);
    kiosk(r, at(7), B, 'sort', { color: 0x335579 });
    // A parcel scale with a striped belt. The mail that missed the scale is stuck in the hot grate.
    const parcel = (x, y, z, w, h, d) => {
      k.box(x, y, z, w, h, d, 0xc89452, 'cloth', { b: .025 });
      k.box(x, y, z, .12, h + .01, d + .01, 0xffefd4, 'cloth');
      k.box(x, y, z, w + .01, h + .01, .12, 0xffefd4, 'cloth');
    };
    k.box(15, 12.5, 9, 4, 1, 2, 0x286787, 'metal', { b: .05 });
    for (let i = 0; i < 16; i++) k.box(13.125 + i * .25, 13, 9, .23, .05, 1.96, i % 4 ? IRON : 0xffb128, 'dark');
    parcel(14.7, 13.5, 9, 1.4, 1, 1.4);
    for (let i = 0; i < 7; i++) parcel(i - 3, 3.5, -20.05, .99, .6, 1.3);
  } });


stop('Knock knock', { dry: true, duck: [-4.6, 0, -5.6], cell: [d => d < 6 ? .5 : d < 22 ? 1 : 2, d => d < 3 ? .5 : 1, 1], air: [.23, .26, .23], dress: BIG,
  more(r, L) {
    irons(r, L, 10, [[-8, 1], [8, 1], [-16, 1], [16, 1]], { x: [-16, -8, 8, 16] });
    corridor(r, L.air[4], -1);
    for (const x of [-19, -13, -6.5, 6.5, 13, 19]) pendant(r, [x, 6.5, -.5], 10, { down: 6.4, k: 1.2, wide: 2.2 });
    for (const sign of [-1, 1]) {
      for (const z of [-4, 1, 4]) r.bulb([sign * 26, 7.2, z], sign > 0 ? W : E, { far: true });
      for (const x of [7, 14, 19]) r.bulb([sign * x, 3.3, 6], B, { far: true });
      r.tag('name', [sign * 11, 5, 6], B, 4); r.tag('num', [sign * 14, 5, 6], B, .95);
    }
    bounce(r, [[0, 5, -3], [0, 6, 4]], .95, 5);
    for (const [x, key] of [[-17, 'till1'], [-12, 'till2'], [8, 'till3']]) kiosk(r, L.add.find(b => b.ghost && b.min[0] === x), N, key);
    for (const x of [-16, -12, -8, 8, 12, 16]) bench(r, turned([x, 0, 5.72], { yaw: Math.PI }), 1.96);
    r.tag('closed', [0, 4.75, -6], N, 2.6, { lift: 1.25, bright: .12 }); r.tag('number', [2.75, 2, -6], N, 1.35, { lift: 1.2, bright: .15 });
    r.tag('knock', [-2.5, 1.75, -6], N, 1.25, { spin: .04, lift: 1.15 }); r.frame('bell', [-5.6, 1.75, -6], N, 1.15);
    r.tag('number', [-26, 6.2, 1], E, 1.7); r.tag('number', [26, 6.2, 1], W, 1.7);
  } });


stop('Catapult', { dry: true, duck: [-4.5, 7.06, -8.5], cell: [d => d < 5 ? .5 : d < 19 ? 1 : 2, 1, d => d < 6 ? .5 : d < 18 ? 1 : 2], air: [.27, .24, .22], dress: BIG,
  more(r, L) {
    irons(r, L, 13, [[-11, 9], [11, 9], [-11, 18], [11, 18]], { x: [-11, 0, 11], z: [9, 18], X: -19, X1: 19, Z: 6, Z1: 22 });
    corridor(r, L.air[5]);
    for (const x of [-15, -8, 0, 8, 15]) {
      pendant(r, [x, 8, 14], 13, { down: 7.8, wide: 2.4, k: 1.3 });
      r.bulb([x, 7.8, 26], B, { far: true });
      r.bulb([x, 3.4, 22], B, { far: true });
    }
    for (const x of [-5, 5]) for (const z of [-3, 2, 5]) r.bulb([x, 4.2, z], x < 0 ? E : W, { far: true });
    bounce(r, [[0, 5, 1], [0, 9, -5], [0, 5, 10]], .95, 5);
    r.tag('name', [0, 5, -5.5], N, 3.6); r.tag('num', [2.7, 5, -5.5], N, .78); r.frame('bag', [5, 1.65, -1.8], W, 1.1);
    r.tag('gym', [0, 7, 26], B, 5.6); r.tag('gym', [0, 2.5, 22], B, 4);
    r.tag('bagg', [-5, 1.55, -2.4], E, 2.1, { lift: 1.2 }); r.tag('max', [-2.4, 1.6, -5.5], N, 1.5, { lift: 1.2 }); r.tag('stand', [2.6, 1.6, -5.5], N, 1.25, { spin: -.04, lift: 1.1 });
    const k = r.k;
    // Three barbells, packed for the weekend.
    for (const b of L.add.filter(b => b.ghost)) {
      const [x, y, z] = b.min, [X, h, Z] = b.max;
      if (y) { k.rod([x, (y + h) / 2, 14], [X, (y + h) / 2, 14], .08, .08, ZINC, 'metal', { sides: 8 }); continue; }
      k.box(x + .5, h / 2, 14, 1, h, Z - z, x < -4 ? 0x2f5a7a : x < 4 ? 0x458052 : 0xa44738, 'cloth', { b: .1 });
      for (const d of [.2, .8]) k.box(x + d, h / 2, 14, .06, h + .02, Z - z + .02, 0xbd8852, 'cloth');
      k.pipe([[x + .3, h, 14], [x + .3, h + .15, 14], [x + .7, h + .15, 14], [x + .7, h, 14]], .04, BLACK, 'cloth', 6);
    }
    [[-3.4, -2.2, 0x8a3a2c, .4, .3], [3.1, 1.2, 0x2f5a7a, -.3, 1.1], [-2.8, 3.9, 0x4a6a3a, .2, 2], [3.6, -3.4, 0x7a5a2c, -.5, .6]].forEach(([x, z, c, a, b]) => { k.box(x, 10.22, z, .74, .54, .26, c, 'cloth', { b: .04, rz: a, ry: b }); k.box(x, 10.02, z, .2, .05, .05, 0x2a2018, 'dark', { rz: a, ry: b }); }); r.tag('mine', [5, 1.85, 3.9], W, 1.3, { spin: .05, bright: .3 });
    r.movers.push(gus([4.55, .5, 5.3], { yaw: -2.4, first: 'bag1', wait: 'bag2', near: 7 })); r.k.box(4.55, .23, 5.35, .6, .46, .5, 0x8a5e38, 'wood', { b: .02, ry: .7 }); } });


stop('Good kitty', { dry: true, duck: [5.5, 0, 5.5], cell: [d => d < 7 ? .5 : d < 20 ? 1 : 2, 1, d => d < 7 ? .5 : 1], air: [.26, .24, .23], dress: BIG,
  more(r, L) {
    irons(r, L, 12, [[-11, 10], [11, 10], [-11, 19], [11, 19]], { x: [-11, 0, 11], z: [10, 19], X: -18, X1: 18, Z: 6, Z1: 23 });
    corridor(r, L.air[4]);
    for (const x of [-14, -6, 0, 6, 14]) {
      pendant(r, [x, 7, 14.5], 12, { down: 6.8, wide: 2.4, k: 1.3 });
      r.bulb([x, 7.8, 27], B, { far: true });
    }
    for (const x of [-6, 6]) for (const z of [-3, 2, 5]) r.bulb([x, 4.2, z], x < 0 ? E : W, { far: true });
    bounce(r, [[0, 4, 1], [0, 4, 10], [0, 4, 19]], .95, 5);
    r.tag('name', [0, 7, 27], B, 4); r.tag('num', [3, 7, 27], B, .78);
    r.frame('boss', [-6, 1.6, 4], E, .95); r.frame('chart', [6, 1.65, 4], W, 1.5);
    r.tag('customs', [0, 3, 23], B, 5);
    for (const x of [-10, 6]) kiosk(r, L.add.find(b => b.ghost && b.min[0] === x), B, x < 0 ? 'redLane' : 'greenLane', { color: x < 0 ? 0xb34434 : 0x347b62 });
    // The catch of the day occupies the whole inspection table.
    const fish = r.k;
    fish.box(0, .5, 15, 6, 1, 2, 0x375f5f, 'metal', { b: .06 });
    fish.ball(.4, 2, 15, 1, 0xf19563, 'cloth', { sx: 2.2, sz: .7, detail: 2 });
    fish.rod([-2.75, 2, 15], [-1.2, 2, 15], 1, .18, 0xce5a46, 'cloth', { sides: 6 });
    for (const d of [-1, 1]) {
      fish.ball(1.6, 2.2, 15 + .55 * d, .26, 0xfff2c4, 'shell', { detail: 1 });
      fish.ball(1.66, 2.2, 15 + .74 * d, .12, BLACK, 'dark', { detail: 1 });
    }
    r.sign('under', [0, 4.35, -1.4], N, 2.6, 5.5); r.tag('gates', [2.3, 1.95, -4], N, 1.5, { lift: 1.2 }); r.tag('mug', [6, 1.6, .5], W, 1.05, { spin: .04, lift: 1.1 }); const R = rnd(14), k = r.k; for (let i = 0; i < 22; i++) k.box(4 + (R() - .5) * 1.1, .02, -1.7 + (R() - .5) * 1.6, .05 + R() * .07, .03, .05 + R() * .06, [0xf3eee0, 0x3fa0d8, 0xd8301e][i % 3], 'shell', { b: .008, ry: R() * 3, rz: (R() - .5) * .6 }); } });


// Long sight lines in the terminal halls. Keep fine tile around the original platforms.
const terminalCell = [d => d < 7 ? .5 : d < 16 ? 1 : 2, d => d < 5 ? .5 : 1, d => d < 7 ? .5 : d < 16 ? 1 : 2];

stop('Definitely a Block', { dry: true, duck: [-4.6, 4, -2.6], cell: terminalCell, air: [.24, .23, .21], dress: BIG,
  more(r, L) {
    const at = x => L.add.find(b => b.ghost && b.min[0] === x);
    irons(r, L, 12, [[-12, 1], [-12, 11], [-23, 1], [-23, 11]], { x: [-12, -23], z: [1, 11], X: -29, X1: -5, Z: -2.2, Z1: 16 });
    for (const x of [-8.5, -17.5, -26]) for (const z of [4.5, 12]) pendant(r, [x, 7.5, z], 12, { reach: 6 });
    for (const x of [-14, -25]) r.bulb([x, 7.5, 20], B, { far: true });
    for (const x of [-2, 2]) pendant(r, [x, 4.8, .5], 7);
    r.bulb([-5, 6, -3.6], E); r.bulb([9.4, 3, 1.4], N); corridor(r, L.air[5]);
    r.tag('name', [-17.5, 6.6, -2.2], N, 6); r.tag('num', [-23, 6.6, -2.2], N, 1.1);
    r.frame('seen', [-1.8, 1.7, -5], N, .84); r.frame('quiz', [5, 1.7, -1], W, .95);
    rack(r, at(-21), N, { seed: 21 }); rack(r, at(-28.9), E, { seed: 24, rows: 5 });
    rack(r, at(-24), B, { seed: 18, rows: 3 }); rack(r, at(-10.2), N, { rows: 3 });
    // Lost umbrellas. One of them has come to collect the other one.
    const counter = at(-21.2);
    r.k.slab(...counter.min, ...counter.max, 0x814d36, 'wood');
    r.k.box(-18.1, .96, 10.7, 6.24, .08, 1.44, 0xe2b274, 'wood');
    for (const [x, size] of [[-19, 1], [-16.5, .18]]) {
      const stem = h => [x, 1 + h * size, 10.7];
      r.k.rod(stem(0), stem(4.35), .06 * size, .06 * size, IRON, 'metal', { sides: 8 });
      r.k.rod(stem(3.2), stem(4.1), 2.45 * size, .08 * size, 0xdf413b, 'cloth', { sides: 12, flat: true });
      r.k.rod(stem(3.05), stem(3.2), 2.45 * size, 2.45 * size, 0xffdd93, 'cloth', { sides: 12 });
    }
    r.tag('lost', [2.6, 2.7, -5], N, 2.3, { lift: 1.25, bright: .1 }); const k = r.k, X = 2.1, Z = 5.78, Y = 1.35; // the shelf
    k.box(X, Y, Z, 3, .05, .4, 0x8a5e38, 'wood', { b: .01 }); for (const x of [X - 1.3, X + 1.3]) k.box(x, Y - .16, Z + .06, .05, .28, .26, IRON, 'dark'); for (let i = 0; i < 5; i++) { k.rod([X - 1.35 + i * .09, Y + .04, Z + .1], [X - 1.2 + i * .1, Y + .82, Z], .022, .012, [0x17181a, 0x2f5a7a, 0x8a2f3a, 0x3c6a4a, 0x17181a][i], 'cloth', { sides: 8 }); k.ring(X - 1.17 + i * .1, Y + .84, Z, .045, .01, 0x8a5a34, 'wood', { arc: 3.4, seg: 10 }); }
    k.box(X - .45, Y + .06, Z, .09, .09, .3, 0xe9e2cc, 'shell', { b: .02 }); k.rod([X - .62, Y + .06, Z - .02], [X - .2, Y + .08, Z + .04], .032, .028, 0xe9e2cc, 'shell', { sides: 8 }); k.box(X - .14, Y + .08, Z + .02, .2, .08, .1, 0x5a3a28, 'cloth', { b: .02 }); // one leg, with its shoe on
    k.ball(X + .35, Y + .2, Z, .15, 0x8a5a34, 'cloth', { detail: 1, sy: 1.1 }); k.ball(X + .35, Y + .43, Z - .01, .115, 0x9a6a42, 'cloth', { detail: 1 }); for (const s of [-1, 1]) { k.ball(X + .35 + s * .09, Y + .53, Z, .04, 0x8a5a34, 'cloth', { detail: 1 }); k.ball(X + .35 + s * .04, Y + .45, Z - .11, .013, 0x17181a, 'shell', { detail: 0 }); } k.box(X + 1.05, Y + .16, Z, .5, .28, .24, 0x4a6a3a, 'cloth', { b: .04 }); r.tag('umb', [X - 1.05, Y + 1.25, 6], B, .72, { lift: 1.1 }); r.tag('leg', [X - .15, Y + .72, 6], B, .66, { spin: .05, lift: 1.1 }); r.tag('bear', [X + .75, Y + .95, 6], B, .66, { spin: -.04, lift: 1.1 }); } });

stop('Keep an eye on him', { dry: true, duck: [-4.6, 0, -4.6], cell: terminalCell, air: [.16, .17, .18], power: fuse(), dress: BIG,
  more(r, L) {
    const k = r.k, at = x => L.add.find(b => b.ghost && b.min[0] === x);
    irons(r, L, 11, [[-15, -6], [-23, -6], [-15, 6], [-23, 6]], { x: [-15, -23], z: [-6], X: -27, X1: -5, Z: -11, Z1: 11 });
    for (const x of [-19, -24.8]) for (const z of [-8, -2, 4, 9]) pendant(r, [x, 7, z], 11, { on: 'zap', reach: 5 });
    for (const x of [-9, -13]) for (const z of [-8, -2]) pendant(r, [x, 6.2, z], 11, { on: 'zap', reach: 5 });
    for (const [x, y, z, top] of [[-3, 4.3, 2, 5], [3.4, 4.3, -2, 5], [3.4, 4.3, 2.6, 5], [8.8, 3.4, 3, 4], [-29, 8, -5, 8.5], [-29, 8, 5, 8.5]]) r.tube([x, y, z], 0, 1.5, top, { on: 'zap' });
    for (let z = -14; z > -52; z -= 6) r.tube([-20, 3.3, z], 2, 1.5, 3.6, { on: 'zap' });
    r.frame('guard', [-2.8, 2, 5], B, 1); r.tag('name', [-27, 3.5, 0], E, 5); r.tag('num', [-27, 3.5, -4], E, .9);
    // Two security cameras tucked into bed. Their tiny red lamps stay on.
    for (const x of [-10, -15]) {
      bed(r, at(x - 1), -1, -x);
      k.box(x, 1.22, -9.86, .78, .65, 1.14, 0x99a6ab, 'metal');
      k.box(x, 1.48, -9.8, .85, .12, 1.35, 0xdde3e5, 'metal');
      k.rod([x, 1.17, -9.37], [x, 1.17, -9], .24, .24, BLACK, 'dark');
      k.box(x, 1.17, -8.99, .33, .035, .012, 0x728993, 'shell');
      k.ball(x + .3, 1.32, -9.28, .04, 0xff5a40, 'glow', { detail: 0 });
    }
    bed(r, at(-30.5), -1, 7);
    k.box(-29.5, 5.06, -9.2, .38, .06, 1.3, 0x513927, 'cloth');
    k.rod([-29.5, 5.08, -9.2], [-29.5, 5.2, -9.2], .31, .31, 0xf5c152, 'metal');
    k.rod([-29.5, 5.2, -9.2], [-29.5, 5.22, -9.2], .25, .25, 0xffecd8, 'shell');
    k.box(-29.5, 5.23, -9.12, .025, .012, .17, BLACK); k.box(-29.55, 5.23, -9.2, .12, .012, .025, BLACK);
    // Twelve monitors, one pair of eyes. The fuse wakes the lamps and puts the eyes out.
    for (let i = 0; i < 12; i++) {
      const z = i % 6 * 1.3 - 3.25, y = i < 6 ? .62 : 1.8;
      k.box(-26.1, y, z, 1.39, 1.16, 1.29, 0x465458, 'metal', { b: .04 });
      k.box(-25.4, y, z, .04, .85, 1.06, 0x102326, 'shell');
      k.box(-25.39, y - .49, z + .43, .025, .04, .08, 0xdc3e22, 'glow');
    }
    r.tag('lights', [-1.9, 2.3, -5], N, 1.7, { lift: 1.2, bright: .12 }); r.sign('watch', [0, 3.6, -1.4], N, 2.3, 5, { bright: .1 }); r.tag('back', [2.9, 2.2, -5], N, 1.5, { bright: .5 }); r.bulb([-5, 2.75, 1.6], E, { color: 0xff5a40, c: [2, .24, .14], r: 1.5, size: .6 }); r.bulb([8.6, 3.1, .8], N, { color: 0xff5a40, c: [1.6, .2, .12], r: 1.2, size: .5 }); r.bulb([-1, 2.15, -6.4], E, { color: 0xff5a40, c: [1.7, .3, .18], r: 1.3, size: .5 }); for (const [p, n] of [[[-1.2, 1.2, -4.96], N], [[4.96, 2.9, -2.2], W], [[-25.36, 1.8, -.65], E], [[4.1, .7, -4.96], N], [[1.6, 4.1, 4.96], B]]) r.movers.push(eyes(p, n)); } });

stop('Batter up', { dry: true, duck: [-5.6, 0, -2.5], cell: terminalCell, air: [.24, .26, .25], dress: BIG,
  more(r, L) {
    irons(r, L, 13, [[-10, -5], [-10, 8], [-27, -5], [-27, 8]], { x: [-10, -27], z: [-5, 8], X: -34, X1: -6, Z: -8, Z1: 12 });
    for (const x of [-10, -19, -30]) for (const z of [-2, 6]) pendant(r, [x, 8.6, z], 13, { reach: 5.2, down: 8, size: 1.3 });
    for (const x of [-14, -24, -32]) r.bulb([x, 6.8, -12], N, { far: true });
    corridor(r, L.air[5]); bounce(r, [[-3, 3.7, 2], [3, 3.7, 1.8], [-3, 3, -6]]);
    r.bulb([-6, 2.9, -6], W); r.bulb([4.9, 3, -3], N); r.bulb([4.6, 2.7, 6], B);
    r.tag('name', [-19, 5.2, 12], B, 7); r.tag('num', [-24, 5.2, 12], B, 1.3);
    r.frame('star', [-6, 2, 8], W, 1.45);
    // The bleachers have one fan. The net is behind him.
    for (let i = 0; i < 3; i++) {
      const z = 8.3 + i * 1.3, y = .5 + i * .5;
      r.k.slab(-25, y - .12, z - .3, -13, y, z + .3, i === 1 ? 0xf2c14e : 0xbc4934, 'wood');
      for (let x = -24.7; x < -13; x += 2.3) r.k.slab(x, 0, z - .23, x + .12, y - .12, z + .23, IRON, 'metal');
    }
    bones(r, [-19, 0, 8.23], Math.PI, { sit: .5, seed: 23 });
    for (let x = -25; x <= -13; x += .5) r.k.slab(x, 0, 11.9, x + .02, 4, 11.92, ZINC);
    for (let y = .4; y <= 4; y += .4) r.k.slab(-25, y, 11.9, -13, y + .02, 11.92, ZINC);
    // A regulation softball, scaled up until the team could find it.
    r.k.ball(-31.9, 1.9, -5.5, 1.9, 0xffde48, 'cloth', { detail: 4 });
    for (const side of [-1, 1]) for (let i = 0; i < 32; i++) {
      const point = t => [-31.9 + Math.cos(t) * 1.67, 1.9 + Math.sin(t) * 1.67, -5.5 + side * .93];
      r.k.rod(point(i * TAU / 32), point((i + .58) * TAU / 32), .035, .035, 0xad2222, 'cloth', { sides: 5 });
    }
    r.tag('score', [2.6, 2.75, -3], N, 2.9, { lift: 1.2, bright: .15 }); r.tag('tee', [6, 4.15, 2], W, 1.9, { bright: .5 }); r.tag('nuts', [-22, 2, -8], N, 1.4, { lift: 1.2 }); r.sign('duckd', [-3, 3.05, -4.4], N, 1.5, 4); const k = r.k; for (const [x, y, z, a] of [[1.2, 1.2, 6, 0], [3.4, 2.4, 6, 1], [-.2, 3.2, 6, 2]]) r.tag('dent', [x, y, z], B, .8, { spin: a }); k.rod([5.75, 0, -2.6], [5.86, .86, -2.86], .03, .045, 0xc99a5b, 'wood', { sides: 10 }); k.rod([5.55, 0, -2.75], [5.8, .84, -2.9], .03, .045, 0x8a5e38, 'wood', { sides: 10 }); for (let i = 0; i < 5; i++) k.ball(5.1 + (i * .37 % .6), .05, -2.5 - (i * .53 % .4), .05, 0xf3eee0, 'shell', { detail: 1 }); } });

stop('Return to sender', { dry: true, duck: [4.4, 12.4, -5.5], cell: terminalCell, air: [.25, .22, .2], dress: BIG,
  more(r, L) {
    irons(r, L, 18, [[10, -5], [10, 8], [29, -5], [29, 8]], { x: [10, 29], z: [-5, 8], X: 7, X1: 33, Z: -9, Z1: 11 });
    for (const x of [12, 19, 28]) for (const z of [-3, 5]) pendant(r, [x, 10, z], 18, { reach: 6, down: 10, size: 1.6 });
    for (const x of [11, 19, 28]) r.bulb([x, 7, -13], N, { far: true });
    corridor(r, L.air[5]); bounce(r, [[-3, 4, 1], [3, 4, 1], [0, 13, 1]]);
    r.bulb([-5, 2, 2], E); r.bulb([5, 2, -2], W);
    r.tag('name', [14, 7, 11], B, 7); r.tag('num', [19, 7, 11], B, 1.3);
    r.frame('prize', [33, 2.4, -7], W, 1.4); r.frame('sit', [7, 2.3, 7], E, 1.6);
    const mallet = (x, y, z, f) => {
      const k = r.k;
      k.box(x, y + 1.2*f, z, 8*f, 2.4*f, 3*f, 0xb53026, 'metal', { b: .12*f });
      for (const d of [-3, 3]) k.box(x+d*f, y+1.2*f, z, .4*f, 2.43*f, 3.03*f, 0xffdb59, 'metal');
      k.rod([x, y+2*f, z], [x, y+12*f, z], .53*f, .53*f, 0xc99859, 'wood', { sides: 12 });
      k.rod([x, y+10*f, z], [x, y+12.2*f, z], .57*f, .57*f, 0x173740, 'cloth', { sides: 12 });
    };
    mallet(21, 0, 7.5, 1);
    r.k.box(31, .55, -7, 2, 1.1, 2, 0x20786c, 'metal');
    mallet(31, 1.1, -7, .08);
    r.sign('strike', [0, 4.1, 3.1], N, 2.4, 17); r.tag('meter', [1.68, 7.95, -3.6], N, .82, { lift: 1.3, bright: .15 }); r.tag('meter', [-1.62, 7.95, -3.6], N, .82, { lift: 1.3, bright: .15 }); // and a bell, right where he's going
    r.movers.push((g, shape) => { const p = new THREE.Group(); p.position.set(0, 14.6, -5.7); g.add(p); shape(kit(k => { k.rod([0, 0, 0], [0, -.12, 0], .02, .02, IRON, 'dark', { sides: 6 }); k.ball(0, -.34, 0, .3, 0xe8b53a, 'metal', { sy: .8, detail: 2 }); k.rod([0, -.36, 0], [0, -.52, 0], .3, .4, 0xe8b53a, 'metal', { sides: 24 }); k.ball(0, -.58, 0, .07, 0x8a5a2c, 'metal', { detail: 1 }); }), p, [0, 14.2, -5]); let a = 0, v = 0, hit = false; const live = (s, t, dt) => { if (hit) { hit = false; v += 6; s.events.push({ k: 'ding' }); } v += (-a * 40 - v * 1.1) * dt; a += v * dt; p.rotation.z = a; }; live.poke = e => { if (e.k === 'padon') hit = true; }; return live; }); } });

stop('Moving day', { dry: true, duck: null, cell: terminalCell, air: [.22, .22, .27], dress: BIG,
  more(r, L) {
    irons(r, L, 14, [[17, -7], [17, 8], [37, -7], [37, 8]], { x: [17, 37], z: [-7, 8], X: 13, X1: 41, Z: -10, Z1: 12 });
    for (const x of [16, 27, 38]) for (const z of [-5, 5]) pendant(r, [x, 9, z], 14, { reach: 7, down: 9, size: 1.5 });
    for (const x of [16, 27, 38]) r.bulb([x, 6.7, -14], N, { far: true });
    corridor(r, L.air[7]); bounce(r, [[-3, 5, 1], [3, 5, 1], [9, 2, -3], [9, 2, 4], [10, 2, .4]]);
    r.bulb([-6, 2.5, -1], E); r.bulb([3, 3.1, -5], N);
    r.tag('name', [27, 10.7, -10], N, 7); r.tag('num', [32, 10.7, -10], N, 1.3);
    r.frame('rent', [13, 2.3, 6], E, 1.8);
    r.tag('view', [3, 2.4, 6], B, 2.2, { bright: .4 });
    r.sign('lastStop', [0, 7.4, -1.5], N, 2.8, 10); r.tag('bye', [-4.4, 1.9, -5], N, 1.8, { bright: .4 }); const k = r.k, box = (x, y, z, s, key, a = 0, c = 0xc99a5b) => { k.box(x, y + s * .4, z, s, s * .8, s * .8, c, 'cloth', { b: .02, ry: a }); k.box(x, y + s * .803, z, s * .16, .006, s * .8, 0xdccf9a, 'shell', { ry: a }); const m = new THREE.Matrix4().makeRotationY(a).setPosition(x, y + s * .42, z); r.card(key, m, s * .86, s * .86 / RATIO(key), STAY, { z: s * .405, lift: 1.05 }); };
    box(28.4, 0, -4.4, .95, 'bx1', .1); box(29.35, 0, -4.45, .8, 'bx6', -.15, 0xb98a4e); box(28.75, .76, -4.5, .74, 'bx7', -.1, 0xd6aa6c); box(18.5, 0, -4.4, .8, 'bx3', .2); box(19.25, 0, -4.5, .62, 'bx2', -.2, 0xd6aa6c); box(18.6, .64, -4.45, .66, 'bx8', .05, 0xb98a4e); box(26.2, 0, 5.5, .8, 'bx5', Math.PI + .2); box(27.15, 0, 5.45, .9, 'bx4', Math.PI - .1, 0xb98a4e);
    // The last parcel is an entire station, complete with the route plate.
    k.box(27, 3.2, 9.4, 8, 6.4, 4.8, 0xb38852, 'cloth', { b: .045 });
    k.box(27, 6.41, 9.4, .9, .02, 4.8, 0xefdaa1, 'shell');
    for (const x of [24, 30]) k.box(x, 3.2, 9.4, .2, 6.44, 4.84, 0x204239, 'cloth');
    r.card('name', new THREE.Matrix4().makeRotationY(Math.PI).setPosition(27, 3, 6.98), 5.3, 5.3 / RATIO('name'), STAY);
    box(35, 0, 9.8, 2, 'bx6', Math.PI);
    // Gus has a seat. By the window. And look who's driving
    const H = L.hall; r.movers.push(gus([.62, .5, H.min[2] + .42], { first: 'last1', wait: 'last2', bye: 'last3', near: 7 }), captain([-1.55, 1.02, H.min[2] + .32])); } });
