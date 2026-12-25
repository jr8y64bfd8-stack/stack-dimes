// Room for Trouble: how each stop on the line is dressed. Only looks, no rules: the shape of a room is in levels.js.
//
// wall(tile): what a bit of wall is made of, if it isn't white tile. air: how bright it is away from the lamps.
// mirror: where the picture for the wet floor is taken, the box it's taken in (and the one below the floor), and extra puddles [x, z, how wide, how long].
// furnish(r): what goes where. r.tag is paint and lies flat, so a door goes right over it. Whatever sticks out steps aside for one.
import * as THREE from 'three';
import * as S from './sim.js';
import { grp, bit, mir } from './parts.js';
import { Kit } from './gear.js';
import { sparks, TUBE, AMBER, IRON, GREEN, RUST, ZINC, BLACK } from './station.js';
const N = [0, 0, 1], B = [0, 0, -1], E = [1, 0, 0], W = [-1, 0, 0], UP = [0, 1, 0]; // which way a wall looks

export const STOPS = {
  // two platforms and the tracks between them. The train is on the wrong side
  'Mind the gap': {
    air: [.27, .295, .285], wall: t => t.mid[1] > 0 ? 'tile' : Math.abs(t.n[0]) > .5 && Math.abs(t.mid[2] + 3) < 2.5 && t.mid[1] < -.5 ? 'block' : 'conc',
    mirror: { at: [0, 1.7, -3], low: -2, boxes: [[[-4, 0, -11], [4, 5, 6]], [[-4, -4, -6], [4, 5, 0]]], pools: [[.7, 2.6, 1.3, .8], [-1.7, 1.3, 1.2, .6], [.1, -7.7, 1.7, .8], [-1.3, -9.6, 1.4, .6], [1.6, -1.1, 1.7, .6], [-1.7, -4.9, 1.8, .6]] },
    furnish(r) {
      // the lamps: some work, one can't decide
      r.tube([-1.7, 4.3, 3.1], 2, 1.5, 5); r.tube([1.75, 4.3, 3.2], 2, 1.5, 5, { on: .5 }); r.tube([-1.7, 4.3, -1.1], 2, 1.5, 5, { on: 0 }); r.tube([-1.75, 4.3, -8.4], 2, 1.5, 5); r.tube([1.75, 4.3, -8.5], 2, 1.5, 5, { on: .5 }); r.tube([1.45, 3.72, -3.1], 0, 1.3, 5, { on: 'zap', tilt: -.42, turn: .5 });
      r.bulb([-4, .62, -3], E); r.bulb([4, .62, -3], W); r.bulb([3.3, -.7, -6], N, { color: 0xff5a40, c: [1.5, .16, .1], r: .8, size: .5 }); r.bulb([-3.5, 2.7, 6], B, { r: 1 });
      for (const [x, z, k] of [[-1.7, 3.1, .055], [1.75, 3.2, .04], [-1.75, -8.4, .05], [1.75, -8.5, .036]]) for (const s of [-1, 1]) r.beam([x + s * .06, 4.24, z - .75], [x + s * .06, 4.24, z + .75], [x + s * .7, .2, z + 1.5], [x + s * .7, .2, z - 1.5], TUBE, k); r.beam([.95, 3.9, -3.3], [1.95, 3.45, -2.9], [2.5, -.4, -2.5], [.4, -.4, -3.7], TUBE, .07, 1); r.dust(190, [-3.6, .3, -10.6, 3.6, 4.4, 5.6]);
      // signs
      r.sign('gap', [0, 3.66, -.36], N, 2.3, 5); r.sign('board', [0, 4.12, -7], N, 2, 5, { deep: .15, bright: .5 }); r.tag('name', [4, 2.02, 3], W, 3.1, { lift: 1.1 }); r.tag('name', [-4, 2.02, -8.5], E, 3.1, { lift: 1.1 }); r.tag('one', [2.45, 3.3, -11], N, .72);
      r.frame('map', [.1, 1.86, 6], B, 2.1, { lift: 1.15 }); r.tag('fly', [-4, 1.72, 4.7], E, .84, { spin: .02 }); r.tag('missing', [-2.3, 1.72, 6], B, .84, { spin: -.03 }); r.tag('lost', [2.4, 1.72, 6], B, .84, { spin: .025 }); r.tag('missing', [4, 1.72, -7.5], W, .84, { spin: .03 }); r.tag('fly', [4, 1.7, -8.7], W, .84, { spin: -.02 });
      // what people wrote. Two doors are sketched already
      r.tag('trouble', [0, -1.44, -6], N, 5.7, { lift: 1.5, bright: .05 }); r.tag('sketch', [-2.5, 1.07, -11], N, 1.3, { bright: .75 }); r.tag('here', [-2.55, 2.72, -11], N, 1.8, { spin: .03, bright: .75 }); r.tag('wet', [-3.68, 1.42, -11], N, .36, { spin: .08, lift: 1.2 });
      r.tag('sketch', [-4, 1.07, 2], E, 1.3, { bright: .6 }); r.tag('too', [-4, 2.66, 2], E, 1.5, { spin: -.03, bright: .6 }); r.tag('gertie', [4, 1.95, -3.1], W, 3, { spin: -.03, lift: 1.3 }); r.tag('baa', [-4, 1.85, -3.4], E, 1.7, { spin: .05, lift: 1.3 }); r.tag('tuesday', [-4, -1.5, -3], E, 2.7); r.tag('nope', [4, -1.6, -2.5], W, 1, { spin: .1 }); r.tag('wuz', [4, 1.25, 4.9], W, 1, { spin: .06 });
      for (const [p, n, w, s] of [[[-4, 3.35, 3.6], E, 1.9], [[4, 3.35, 1.1], W, 1.7], [[4, 3.4, -9.6], W, 1.8], [[-4, 3.3, -6.7], E, 1.6], [[-3.1, 3.3, -11], N, 1.5], [[3.6, 3.4, -11], N, .8], [[-1.9, -2.6, -6], N, 1.6], [[2.9, -2.4, -6], N, 1.7], [[1.6, 3.2, 6], B, 1.9]]) r.tag('grime', p, n, w, s);
      // pipes along the ceiling, and one that comes down
      r.pipes([[[3.84, 4.5, 6], [3.84, 4.5, -11]], [[3.86, 4.36, 6], [3.86, 4.36, -11]]], .045, 0x4a4d4c); r.pipes([[[-3.87, 4.56, 6], [-3.87, 4.56, -11]]], .03, RUST); r.pipes([[[-3.9, 4.56, .7], [-3.9, .28, .7]]], .03, 0x4a4d4c); r.pipes([[[-4, -.37, -5.95], [4, -.37, -5.95]]], .03, 0x3c3630);
      // the old tunnel. Somebody bricked it up
      for (const [x, s] of [[-4, 1], [4, -1]]) { r.k.slab(Math.min(x, x + s * .1), -.56, -5.7, Math.max(x, x + s * .1), -.3, -.3, GREEN, 'shell'); for (const z of [-5.62, -.5]) r.k.slab(Math.min(x, x + s * .1), -4, z - .1, Math.max(x, x + s * .1), -.56, z + .1, GREEN, 'shell'); for (let z = -5.5; z < -.4; z += .5) r.k.ball(x + s * .1, -.43, z, .024, 0x3c6a58, 'shell', { detail: 0 }); }
      // the tracks
      { const y = -4, k = r.k; for (let x = -3.75; x < 4; x += .62) k.box(x, y + .05, -3, .24, .1, 2.5, 0x3a2c22, 'cloth', { b: .012, ry: (x * 7 % 1) * .04 }); for (const z of [-3.72, -2.28]) { k.slab(-4, y + .1, z - .065, 4, y + .12, z + .065, 0x4a3a30, 'dark'); k.slab(-4, y + .12, z - .012, 4, y + .2, z + .012, 0x4a3a30, 'dark'); k.slab(-4, y + .2, z - .035, 4, y + .235, z + .035, 0xb4babe, 'metal'); } k.slab(-4, y + .14, -4.78, 4, y + .22, -4.66, 0x6b5a4a, 'dark'); k.slab(-4, y + .3, -4.86, 4, y + .33, -4.58, 0x8a6a34, 'cloth'); for (let x = -3.4; x < 4; x += 1.7) { k.box(x, y + .16, -4.82, .07, .32, .05, IRON, 'dark', { b: .006 }); k.box(x, y + .06, -4.72, .2, .12, .2, 0x8f8a7c, 'shell', { b: .02 }); } } r.enamel('lick', [1.9, -3.05, -6], N, .72, { lift: 1.3 });
      // on the floor
      r.tag('news', [1.25, 0, 2.1], UP, .42, { spin: 2.6, lift: .9 }); r.tag('news', [-3.1, 0, -7.3], UP, .42, { spin: .5, lift: .9 }); [[-2.2, -10.1, -.6], [-2, -9.72, -1.1], [-1.6, -9.62, -1.4], [-1.22, -9.8, -1.8], [-.8, -9.95, -1.5], [-.44, -10.3, -2.2], [-.3, -10.7, -2.8]].forEach(([x, z, a]) => r.tag('paw', [x, 0, z], UP, .12, { spin: a, lift: 1.6 }));
      r.movers.push(sparks([2.02, 2.72, -2.8], 30), gus([2.35, .5, -10.74]), duck([1.35, -3.94, -1.25]));
      // his bench
      { const k = r.k, y = .46; for (let i = 0; i < 4; i++) k.box(2.5, y, -10.92 + i * .125, 1.96, .045, .105, i & 1 ? 0x7a5230 : 0x8a5e38, 'wood', { b: .01 }); for (let i = 0; i < 2; i++) k.box(2.5, .72 + i * .17, -10.97, 1.96, .12, .04, i & 1 ? 0x7a5230 : 0x8a5e38, 'wood', { b: .01 }); for (const x of [1.62, 2.5, 3.38]) { k.box(x, .22, -10.74, .06, .44, .42, GREEN, 'shell', { b: .012 }); k.box(x, .7, -10.98, .05, .5, .03, GREEN, 'shell', { b: .008 }); } k.box(3.14, .62, -10.72, .34, .25, .12, 0x6b4a30, 'cloth', { b: .02 }); k.pipe([[3.05, .75, -10.72], [3.07, .8, -10.72], [3.21, .8, -10.72], [3.23, .75, -10.72]], .011, 0x3a2a1c, 'cloth', 8); for (const x of [3.03, 3.25]) k.box(x, .68, -10.655, .04, .04, .012, 0xd8a524, 'metal', { b: .003 }); }
    }
  }
};

// Gus. He's been waiting for this train for 47 years, and he's not getting on now
function gus([x, y, z]) {
  return (g, shape, T) => {
    const BO = 0xe9e2cc, SH = 0xc2b99e, DK = 0x1d1a18, HAT = 0x4a4038, RED = 0xb03a2a, me = grp(g, x, y, z), torso = grp(me, 0, .1, -.06), head = grp(torso, 0, .62, .02), jaw = grp(head, 0, .055, .0), arm = grp(torso, -.2, .5, .02), fore = grp(arm, -.03, -.27, .03);
    bit(me, [[0, .05, -.04, .28, .1, .2, BO], ...mir([[.09, .06, .14, .07, .07, .42, BO], [.09, .06, .35, .09, .09, .09, SH], [.09, -.19, .36, .06, .44, .06, BO], [.09, -.455, .42, .11, .08, .25, 0x5a3a28], [.09, -.4, .36, .09, .06, .1, 0x35507d]])]);
    bit(torso, [[0, .24, -.04, .065, .5, .065, SH], ...[0, 1, 2, 3].map(i => [0, .16 + i * .092, .015, .27 + i * .024, .042, .2, BO]), [0, .3, .12, .05, .36, .02, SH], [0, .5, 0, .4, .055, .11, BO], [0, .44, .128, .055, .26, .018, RED], [0, .555, .125, .07, .05, .03, RED], [.215, .34, .06, .055, .3, .06, BO], [.2, .16, .16, .05, .05, .24, BO], [.15, .15, .28, .09, .045, .09, SH]]); // (one arm lies in his lap)
    bit(head, [[0, .2, 0, .27, .23, .27, BO], [0, .1, .02, .2, .06, .2, BO], ...mir([[.065, .19, .133, .08, .085, .02, DK], [.075, .115, .1, .05, .03, .06, SH]]), [0, .12, .136, .03, .045, .012, DK], ...[-2, -1, 0, 1, 2].map(i => [i * .032, .072, .124, .024, .028, .012, 0xfffaf0]), [0, .31, .0, .4, .025, .42, HAT], [0, .37, 0, .28, .12, .29, HAT], [0, .335, 0, .29, .035, .3, 0x211c18]]);
    bit(jaw, [[0, -.02, .02, .19, .05, .19, SH], ...[-1.5, -.5, .5, 1.5].map(i => [i * .032, .014, .115, .024, .024, .012, 0xfffaf0])]); bit(arm, [[0, -.14, 0, .05, .28, .05, BO]]); bit(fore, [[0, 0, .13, .045, .045, .27, BO], [0, 0, .24, .075, .05, .06, 0xd8a524], [0, .03, .24, .05, .015, .045, 0xfffaf0], [0, 0, .31, .08, .04, .1, SH]]); // a gold watch. It stopped
    const at = { c: [x, y + .55, z] }; let yaw = 0, pitch = 0, look = 6, up = 0, said = 0, near = false, left = false;
    return (s, t, dt) => {
      const e = S.sub(s.p.e, [x, y + 1, z]), far = S.len(e), k = 1 - Math.exp(-dt * 4); look -= dt; if (look < -2.6) look = 9 + Math.sin(t) * 3; const watch = look < 0; up += ((watch ? 1 : 0) - up) * k;
      const to = watch ? -.42 : far < 9 ? Math.max(-1.05, Math.min(1.05, Math.atan2(e[0], e[2]))) : Math.sin(t * .23) * .5, nod = watch ? .5 : far < 9 ? Math.max(-.35, Math.min(.35, -Math.atan2(e[1], Math.hypot(e[0], e[2])) * .7)) : .06; yaw += (to - yaw) * k; pitch += (nod - pitch) * k; head.rotation.set(pitch, yaw, 0, 'YXZ');
      arm.rotation.x = -.35 - up * .75; arm.rotation.z = up * .1; fore.rotation.set(-.1 - up * .75, up * .9, 0); const talk = T.talk?.('gus') > 0; jaw.position.y = .055 - (talk ? Math.abs(Math.sin(t * 17)) * .035 : 0); torso.rotation.x = Math.sin(t * .9) * .012;
      said -= dt; if (far < 5.2 && said <= 0 && !s.won) { s.events.push({ k: 'say', who: 'gus', mood: near ? 'wait' : 'first', b: at }); near = true; said = 15; } if (s.won && !left) { left = true; s.events.push({ k: 'say', who: 'gus', mood: 'left', b: at }); }
    };
  };
}
// it's a duck. Nobody knows
function duck([x, y, z]) {
  return (g, shape) => { const k = new Kit(); k.pin = [0, 0, 0, -1]; k.ball(0, .06, 0, .085, 0xffd23f, 'shell', { sx: 1, sy: .8, sz: 1.3, detail: 2 }); k.ball(0, .165, .06, .056, 0xffd23f, 'shell', { detail: 2 }); k.box(0, .155, .125, .05, .018, .05, 0xf08a2c, 'shell', { b: .006 }); k.box(0, .1, -.12, .05, .04, .05, 0xffd23f, 'shell', { b: .01, rx: .6 }); for (const s of [-1, 1]) k.ball(s * .03, .18, .102, .011, 0x1d1a18, 'dark', { detail: 1 }); const m = shape(k, g, [x, y, z]); m.position.set(x, y, z); return (s, t) => { m.rotation.set(Math.sin(t * 1.3) * .05, t * .12, Math.sin(t * 1.7 + 1) * .06); m.position.y = y + Math.sin(t * 1.5) * .008; }; };
}
