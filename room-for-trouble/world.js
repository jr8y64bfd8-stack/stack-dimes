// Room for Trouble: outside. Floating islands in deep space, all hand placed. This file is where everything is and the rules out here.
// No drawing. Sizes are in meters: x is left to right, y is up, minus z is straight ahead from where you walk out.
import { carve, inside, inSolid, castWalls, add, sub, mul, dot, len, norm, T } from './sim.js';
import { mendWorld } from './saves.js';

export const FLOOR = -62; // below this you're falling off the world, and you come back out of the sky
const solids = [], nop = [], decor = [], hot = [], jelly = [], crack = [], glass = [], saws = [], things = [], zones = [], balloons = [], hoops = [], seats = [], signs = [], marks = []; // marks: painted on, nothing you can trip over
let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + seed / 2147483647 * (b - a); };
const box = (x0, y0, z0, x1, y1, z1, m = 'stone', o) => { const b = { min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], m, ...o }; solids.push(b); return b; };
const no = (x0, y0, z0, x1, y1, z1, m = 'wood') => { const b = { min: [x0, y0, z0], max: [x1, y1, z1], m }; nop.push(b); return b; }; // solid, but never takes a portal
const deco = (x, y, z, w, h, d, k) => decor.push([x, y, z, w, h, d, k]); // only for looks: middle, size, color

// ---------- how islands are made ----------
// rects: the outline from above, as [x0, z0, x1, z1] pieces. Turf on top, rock below that steps in as it goes down
function isle(name, rects, y, depth, { skin = 1.1, turf = 'turf' } = {}) {
  for (const [a, b, c, d] of rects) box(a, y - skin, b, c, y, d, turf); let top = y - skin; const n = Math.max(2, Math.round(depth / 5.5));
  for (let i = 0; i < n; i++) { const h = depth / n * rnd(.75, 1.25), k = (i + 1) / n, big = rects.reduce((m, r) => Math.max(m, (r[2] - r[0]) * (r[3] - r[1])), 0);
    for (const [a, b, c, d] of rects) { const w = c - a, l = d - b, small = Math.sqrt(w * l / big), q = Math.min(w, l) * .5 * Math.min(.94, (.1 + k * k * .78) / (.35 + .65 * small)); if (Math.min(w, l) - 2 * q < 2.2) continue; const jx = rnd(-1, 1) * q * .35, jz = rnd(-1, 1) * q * .35; box(a + q + jx, top - h, b + q + jz, c - q + jx, top, d - q + jz, k > .6 ? 'deep' : 'rock'); } top -= h; }
  if (name) zones.push({ name, box: { min: [Math.min(...rects.map(r => r[0])) - 3, y - depth, Math.min(...rects.map(r => r[1])) - 3], max: [Math.max(...rects.map(r => r[2])) + 3, y + 60, Math.max(...rects.map(r => r[3])) + 3] } });
}
// steps going up toward dir. x, z: middle of the bottom step's front edge
function stairs(x, y, z, dir, n, w = 4, rise = .34, run = .5, m = 'stone') { for (let i = 0; i < n; i++) { const a = i * run, b = n * run, h = y + (i + 1) * rise; if (dir === 'n') box(x - w / 2, y, z - a - run, x + w / 2, h, z - a, m); else if (dir === 's') box(x - w / 2, y, z + a, x + w / 2, h, z + a + run, m); else if (dir === 'e') box(x + a, y, z - w / 2, x + a + run, h, z + w / 2, m); else box(x - a - run, y, z - w / 2, x - a, h, z + w / 2, m); } }
const LEAF = [[0x2f8f83, 0x3aa596], [0xb79be6, 0xcbb4f0], [0xf0a878, 0xf7c39c]];
function tree(x, y, z, h = 3, k = 0) { no(x - .2, y, z - .2, x + .2, y + h, z + .2, 'wood'); const [a, b] = LEAF[k], w = h * .62; deco(x, y + h + .1, z, w, w * .62, w, a); deco(x + w * .18, y + h + w * .42, z - w * .1, w * .66, w * .42, w * .7, b); deco(x - w * .42, y + h - w * .12, z + w * .2, w * .42, w * .36, w * .46, b); deco(x + w * .4, y + h - w * .06, z + w * .28, w * .36, w * .3, w * .36, a); }
const GEM = [0x7ff0e0, 0xffa6c9, 0xb9a3ff];
function crystal(x, y, z, s = 1, k = 0, up = 1) { for (const [a, b, h, w] of [[0, 0, 1.5, .34], [.34, .12, .95, .26], [-.28, .2, .8, .24], [.05, -.32, .65, .22]]) deco(x + a * s, y + up * h * s / 2, z + b * s, w * s, h * s, w * s, -GEM[k]); } // a minus color glows
// flowers grow in little crowds, all one color, with grass around them. n: how many crowds
const flowers = (x0, z0, x1, z1, y, n) => { const free = (x, z) => x > x0 && x < x1 && z > z0 && z < z1 && ![...solids, ...nop].some(b => x > b.min[0] - .25 && x < b.max[0] + .25 && z > b.min[2] - .25 && z < b.max[2] + .25 && b.max[1] > y + .02 && b.min[1] < y + 1);
  for (let i = 0; i < n; i++) { const X = rnd(x0, x1), Z = rnd(z0, z1), [k, eye] = [[0xfff3dc, 0xffc83d], [0xffb25a, 0xfff0b8], [0xd9b8ff, 0xfff0b8], [0x9be0ff, 0xffffff], [0xff9fc0, 0xfff0b8]][rnd(0, 5) | 0], many = rnd(3, 8) | 0; for (let j = 0; j < many; j++) { const a = rnd(0, 6.283), r = rnd(.1, 1.5), x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, h = rnd(.14, .3); if (!free(x, z)) continue; if (j % 3 === 2) { for (let q = 0; q < 3; q++) deco(x + rnd(-.1, .1), y + h * .45, z + rnd(-.1, .1), .05, h * .9, .05, q % 2 ? 0x4fb98f : 0x3f9f7c); continue; } deco(x, y + h / 2, z, .045, h, .045, 0x3f9f7c); deco(x, y + h + .035, z, .19, .07, .09, k); deco(x, y + h + .035, z, .09, .07, .19, k); deco(x, y + h + .075, z, .07, .03, .07, eye); } } };
const rock = (x, y, z, w, h, d) => box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, 'rock');
const rubble = (x, y, z, w, h, d) => { box(x - w / 2, y - h, z - d / 2, x + w / 2, y, z + d / 2, 'turf'); box(x - w * .32, y - h * 1.9, z - d * .32, x + w * .32, y - h, z + d * .32, 'rock'); }; // a little floating rock
const balloon = (x, y, z) => balloons.push([x, y, z]);
const sign = (x, y, z, yaw, text, k = 1) => { no(x - .09, y, z - .09, x + .09, y + 1.28, z + .09, 'wood'); signs.push({ at: [x, y + 1.55 + (k - 1) * .4, z], yaw, text, k }); }; // yaw 0 faces you as you walk out. k: how big
const monolith = (x, y, z, w = 2.4, h = 4.2, d = 1) => box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, 'stone'); // somewhere to aim, on a rock you'd like to stand on
// a lost block. Each one has a name and something to say when you find it
const lost = (name, at, found) => things.push({ kind: 'block', at: [at[0], at[1] + .31, at[2]], lost: { name, found } });

// ---------- Home ----------
isle('Home', [[-34, -30, 34, 30], [-30, -46, 24, -30], [-44, -14, -34, 16], [34, -20, 46, 10], [-16, 30, 18, 42]], 0, 34);
box(-9, 0, -4, 9, .14, 14, 'sand'); box(-7, 0, -11, 7, .5, -4, 'stone'); box(-7, .5, -11, 7, 1, -6.3, 'stone'); box(-7, 1, -11, 7, 1.5, -8.6, 'stone'); // the plaza and its three rows of seats
for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) seats.push([(i - 1.5) * 3.2, .5 + r * .5 + .3, -5.15 - r * 2.3]);
export const PLAZA = { min: [-9.3, -.2, -4.2], max: [9.3, 2.4, 14.3] };
box(-1.7, 0, 35.2, -1.2, 3.4, 35.7, 'coral'); box(1.2, 0, 35.2, 1.7, 3.4, 35.7, 'coral'); box(-1.7, 3.4, 35.2, 1.7, 3.9, 35.7, 'coral'); no(-1.2, 0, 35.38, 1.2, 3.4, 35.52, 'dark'); // the door you came out of
for (const [x, z, h, k] of [[-28, 24, 3.6, 0], [-22, 27, 2.8, 1], [-30, 14, 3, 2], [27, 26, 3.4, 1], [30, 18, 2.8, 0], [-13, 38, 3, 2], [14, 39, 2.6, 0], [-25, -12, 3.2, 1], [-29, -24, 3.8, 0], [28, -26, 3, 2], [17, -14, 2.6, 1], [-14, 20, 2.4, 0]]) tree(x, 0, z, h, k);
for (const a of [[-20, 0, 6, 2.4, 1.4, 1.8], [-18.4, 0, 7.4, 1.4, .8, 1.4], [24, 0, 14, 2.6, 2.2, 2], [31, 0, -28, 3, 1.6, 2.4], [-31, 0, -6, 2.2, 2.6, 2]]) rock(...a);
lost('Pip', [2.6, 0, 22.6], 'Oh thank goodness. A person with arms.'); // the first one is right in front of you
balloon(-4, 7, -14); balloon(12, 5, 16); balloon(-30, 9, 20);

sign(-3.2, 0, 25.4, .2, 'LOST:|12 BLOCKS', 1.7); sign(4.6, 0, 15.2, -.16, 'BLOCKS GO HERE|(THEY LIKE IT)', 1.9); sign(-4, .14, 9.4, .1, 'LEAVE A PORTAL HERE|QUICK WAY HOME', 1.9);
for (const [a, b, c, d] of [[-4.8, 10.2, -3.2, 10.36], [-4.8, 12.44, -3.2, 12.6], [-4.8, 10.36, -4.64, 12.44], [-3.36, 10.36, -3.2, 12.44]]) marks.push({ min: [a, .1, b], max: [c, .2, d], m: 'gold' }); // an outline on the plaza, just the size of a portal

// the mesa, the Needle on it, and the Fin
box(-28, 0, -42, 21, 6, -22, 'cliff'); stairs(0, 0, -13.2, 'n', 18, 5, 1 / 3, .49);
box(-23, 6, -36, -15, 46, -28, 'stone'); for (const y of [16, 26, 36]) box(-25, y - .5, -38, -13, y, -26, 'coral'); box(-26, 45, -39, -12, 46, -25, 'coral');
for (const [a, b, c, d] of [[-26, -39, -12, -38.6], [-26, -25.4, -12, -25], [-26, -39, -25.6, -25], [-12.4, -39, -12, -25]]) { const long = c - a > d - b, p = long ? [[a, b, a + (c - a) * .33, d], [c - (c - a) * .33, b, c, d]] : [[a, b, c, b + (d - b) * .33], [a, d - (d - b) * .33, c, d]]; for (const q of p) no(q[0], 46, q[1], q[2], 46.8, q[3], 'stone'); }
box(-20.3, 46, -37.6, -17.7, 62, -35, 'teal'); no(-19.2, 62, -36.5, -18.8, 67, -36.1, 'wood'); deco(-19, 67.4, -36.3, .9, .9, .9, -0xffd98a);
zones.push({ name: 'The Needle', box: { min: [-29, 14, -42], max: [-9, 70, -22] } }); lost('Needles', [-14.4, 46, -27.6], 'Do not look down. I looked down.'); balloon(-29, 30, -20); balloon(-7, 44, -40);
box(12, 6, -23.4, 19, 45, -22, 'stone'); box(12, 34, -23.52, 19, 44.6, -23.4, 'pale'); // the Fin: a launch wall you can see from the top of the Needle
tree(6, 6, -37, 3, 0); tree(-26, 6, -25, 2.6, 1); tree(17, 6, -38, 3, 2); rock(9, 6, -27, 2, 1.4, 1.6); sign(-9.5, 6, -26, 0, 'JUMP OFF THE TOP|LAND IN A PORTAL');

// the jelly garden
for (const [x, z, w, h] of [[-39, 7, 4.4, .6], [-36.6, -6.4, 2.4, .45], [-41.4, -8, 1.8, .4]]) jelly.push({ min: [x - w / 2, 0, z - w / 2], max: [x + w / 2, h, z + w / 2] });
box(-40.6, 0, -2.6, -37.4, 9, .6, 'stone'); box(-42, 15, 4, -36, 16, 10, 'coral'); zones.push({ name: 'The Jelly Garden', box: { min: [-46, -1, -16], max: [-33, 20, 18] } }); lost('Wobble', [-39, 9, -1.2], 'I bounced up here. I can not bounce down.'); balloon(-43, 12, -10); crystal(-35.2, 0, 13.6, 1, 0);

// the goats' field, with a fence they respect more than you do
{ const x0 = 22, x1 = 44, z0 = -17, z1 = 7, rail = (a, b, c, d) => { no(a, .35, b, c, .5, d); no(a, .8, b, c, .95, d); no(a, 0, b, a + .2, 1.1, d > b + .3 ? b + .2 : d); }; for (let x = x0; x < x1; x += 2.75) { rail(x, z0, x + 2.75, z0 + .12); rail(x, z1, x + 2.75, z1 + .12); } for (let z = z0; z < z1; z += 3) { rail(x1, z, x1 + .12, z + 3); if (z !== -8 && z !== -5) rail(x0, z, x0 + .12, z + 3); }
  things.push({ kind: 'goat', at: [31, .51, -12], yaw: 1 }, { kind: 'goat', at: [38, .51, -3], yaw: 2 }, { kind: 'goat', at: [35, .51, 3], yaw: 4 }, { kind: 'goat', at: [28, .51, -2], yaw: 5 }); sign(20.6, 0, -9.4, 1.3, 'DO NOT|PET'); lost('Mutton', [36, 0, -7], 'They think I am a salt lick. PLEASE hurry.'); zones.push({ name: 'The Goat Field', box: { min: [21, -1, -18], max: [45, 12, 8] } }); }
balloon(34, 6, -6); balloon(44, 9, 12);

// the playground: a seesaw, a bell, and blocks to throw
saws.push({ at: [15, 0, 22], ax: 0, L: 3, W: .95, down: 1, to: [17.4, 4, 22] }); things.push({ kind: 'block', at: [12, .31, 26] }, { kind: 'block', at: [18, .31, 18.4] }); no(16.6, 7.4, 21.2, 18.2, 8.6, 22.8, 'bell'); no(17.3, 8.6, 21.9, 17.5, 11, 22.1, 'wood'); no(17.3, 0, 24.4, 17.5, 11, 24.6, 'wood'); no(17.3, 10.8, 21.9, 17.5, 11, 24.6, 'wood');
sign(20.6, 0, 26.6, -.5, 'RING ME');
export const BELL = { min: [16.3, 6.8, 20.9], max: [18.5, 7.6, 23.1] };

// a hole in the ground, and what's at the bottom of it
for (const c of [{ min: [18, -10, 8.5], max: [22, 1, 12.5] }, { min: [10, -16, 2], max: [27, -9, 17] }]) for (let i = solids.length - 1; i >= 0; i--) { const b = solids[i], cut = carve(b, c); if (cut.length !== 1 || cut[0] !== b) solids.splice(i, 1, ...cut.map(q => ({ ...b, min: q.min, max: q.max }))); }
box(8, -17.5, 0, 29, -16, 19, 'deep'); box(8, -16, 0, 10, -9, 19, 'deep'); box(27, -16, 0, 29, -9, 19, 'deep'); box(10, -16, 0, 27, -9, 2, 'deep'); box(10, -16, 17, 27, -9, 19, 'deep');
for (const [x, z, s, k, u] of [[11.4, 3.6, 1.6, 0, 1], [25.6, 4, 1.3, 1, 1], [12, 15.6, 1.2, 2, 1], [25, 15.4, 1.8, 0, 1], [15, 6, 1.1, 2, -1], [23.6, 6.4, 1.3, 0, -1], [13, 13, 1, 1, -1]]) crystal(x, u > 0 ? -16 : -9, z, s, k, u);
sign(16.6, 0, 13.6, .1, 'HOLE.|(DEEP)'); lost('Murk', [14, -16, 5], 'Finally. A light. Are you the light?'); things.push({ kind: 'fake', at: [23, -15.69, 13] }); zones.unshift({ name: 'The Cave', box: { min: [10, -16.5, 2], max: [27, -8.5, 17] } });

// ---------- The Lower Deck. Flop flies there. You fly there. Nobody asked ----------
things.push({ kind: 'flop', at: [-9, 0, 38.6], run: [0, 0, 1] }); sign(-12.2, 0, 35, .5, 'GATE 1|NOW BOARDING'); isle('The Lower Deck', [[-20, 56, 4, 76], [4, 60, 9, 71]], -14, 14); tree(-16, -14, 72, 3, 1); tree(1, -14, 58.6, 2.6, 2); rock(-4, -14, 72.5, 2.6, 1.8, 2); lost('Stanley', [5.8, -14, 66], 'Did you also get slapped here? We should talk to someone.'); balloon(-10, -8, 80); balloon(12, -4, 60); crystal(-18.6, -14, 58, 1.1, 1);

// ---------- Goat Rock ----------
isle('Goat Rock', [[66, -32, 100, 0], [72, -40, 94, -32], [60, -24, 66, -8]], 6, 26);
box(74, 6, -34, 98, 9, -8, 'cliff'); box(78, 9, -33, 97, 13, -13, 'cliff'); box(82, 13, -32, 96, 18, -18, 'cliff'); stairs(72.2, 6, -20, 'e', 9, 4, 1 / 3, .49); // up the mountain
box(94.6, 18, -30, 96, 25, -20, 'pale'); box(82, 29, -31, 88, 30, -25, 'coral'); // a wall to launch from, and a lid to fall under
crack.push({ min: [82.4, 18, -23.9], max: [82.52, 21, -20.9] }, { min: [85.4, 18, -23.9], max: [85.52, 21, -20.9] }, { min: [82.4, 18, -24], max: [85.52, 21, -23.88] }, { min: [82.4, 18, -20.9], max: [85.52, 21, -20.78] }); no(82.2, 21, -24.2, 85.7, 21.25, -20.6, 'stone'); lost('Chip', [84, 18, -22.4], 'Easy. EASY. That was MY window.');
things.push({ kind: 'goat', at: [70, 6.51, -28], yaw: 1.5 }, { kind: 'goat', at: [88, 9.51, -10.4], yaw: 3 }, { kind: 'block', at: [91, 18.31, -20.6] }); sign(71, 6, -16.4, 1.2, 'BEWARE OF|GRAVITY'); tree(69, 6, -3, 3, 0); tree(63, 6, -20, 2.6, 1); tree(76, 6, -37, 3.2, 2); balloon(90, 26, -24); balloon(58, 14, -2); balloon(104, 10, -20);

// ---------- Tiny's Place: a very exclusive building ----------
isle("Tiny's Place", [[50, -100, 80, -72], [58, -72, 72, -66]], 14, 20);
{ const x0 = 56, x1 = 74, z0 = -95, z1 = -80, y = 14, h = 5, wall = (a, b, c, d) => box(a, y, b, c, y + h, d, 'plum'); wall(x0, z0, x1, z0 + .5); wall(x0, z0, x0 + .5, z1); wall(x1 - .5, z0, x1, z1); wall(x0, z1 - .5, 63.8, z1); wall(66.2, z1 - .5, x1, z1); box(63.8, y + 2.7, z1 - .5, 66.2, y + h, z1, 'plum'); box(x0 - .6, y + h, z0 - .6, x1 + .6, y + h + .5, z1 + .6, 'dark');
  const lin = (a, b, c, d) => no(a, y + .06, b, c, y + h, d, 'velvet'); lin(x0 + .5, z0 + .5, x1 - .5, z0 + .6); lin(x0 + .5, z0 + .5, x0 + .6, z1 - .5); lin(x1 - .6, z0 + .5, x1 - .5, z1 - .5); lin(x0 + .5, z1 - .6, 63.8, z1 - .5); lin(66.2, z1 - .6, x1 - .5, z1 - .5); no(x0 + .5, y + h - .1, z0 + .5, x1 - .5, y + h, z1 - .5, 'velvet'); no(x0 + .5, y, z0 + .5, x1 - .5, y + .06, z1 - .1, 'dance');
  no(64.2, y, -91.4, 65.8, y + .8, -89.8, 'coral'); lost('Disco', [65, y + .8, -90.6], 'You are not on the list either? How did you get IN here?'); things.push({ kind: 'tiny', at: [65, y + .86, -78.5], yaw: Math.PI }); box(63, y, -77.3, 67, y + .05, -70, 'coral'); for (const x of [62.7, 67.1]) for (const z of [-77, -74, -71]) no(x, y, z, x + .2, y + 1, z + .2, 'gold'); }
sign(61.6, 14, -75, .2, "TINY'S PLACE|NO."); tree(54, 14, -76, 3, 1); tree(77, 14, -75, 2.8, 0); balloon(65, 23, -88); balloon(46, 20, -90); crystal(78, 14, -97, 1.4, 2);

// ---------- The Greenhouse ----------
isle('The Greenhouse', [[-32, -130, 22, -95], [-22, -138, -2, -130], [10, -95, 21, -80]], 10, 22); box(12.4, 10, -94, 18.6, 10.05, -81, 'coral'); for (let i = 0; i < 4; i++) marks.push({ min: [14.9, 10, -83.4 - i * 3], max: [16.1, 10.1, -81.8 - i * 3], m: 'pale' }); // a runway, for people arriving the fast way
 sign(-8.6, 10, -112.4, .4, 'PLEASE DO NOT|THROW BLOCKS');
{ const x0 = -26, x1 = -11, z0 = -126, z1 = -117, y = 10, h = 4.5; for (let i = 0; i <= 5; i++) for (const z of [z0, z1]) no(x0 + i * 3 - .12, y, z - .12, x0 + i * 3 + .12, y + h, z + .12, 'white'); for (let i = 1; i < 3; i++) for (const x of [x0, x1]) no(x - .12, y, z0 + i * 3 - .12, x + .12, y + h, z0 + i * 3 + .12, 'white');
  for (let i = 0; i < 5; i++) for (const z of [z0, z1]) crack.push({ min: [x0 + i * 3 + .12, y, z - .06], max: [x0 + i * 3 + 2.88, y + h, z + .06], green: true }); for (let i = 0; i < 3; i++) for (const x of [x0, x1]) crack.push({ min: [x - .06, y, z0 + i * 3 + .12], max: [x + .06, y + h, z0 + i * 3 + 2.88], green: true });
  no(x0 - .2, y + h, z0 - .2, x1 + .2, y + h + .2, z1 + .2, 'glass'); for (let i = 0; i <= 5; i++) deco(x0 + i * 3, y + h + .1, (z0 + z1) / 2, .2, .26, z1 - z0 + .5, 0xf4f8fc); for (const z of [z0, (z0 + z1) / 2, z1]) deco((x0 + x1) / 2, y + h + .1, z, x1 - x0 + .5, .27, .2, 0xf4f8fc); for (let i = 0; i < 4; i++) { no(x0 + 1.5 + i * 3.3, y, z0 + 1, x0 + 3.6 + i * 3.3, y + .5, z0 + 2.4, 'wood'); for (let j = 0; j < 4; j++) { const a = x0 + 1.9 + i * 3.3 + j * .45, q = rnd(.5, 1.2); deco(a, y + .5 + q / 2, z0 + 1.7, .1, q, .1, 0x3f9f7c); deco(a, y + .5 + q, z0 + 1.7, .34, .3, .34, [0xff9d6e, 0xffe08a, 0xd9b8ff][j % 3]); } } lost('Shard', [-18.5, y, -120], 'I water the plants. They do not talk back. You are loud.'); }
box(8, 10, -124, 9.2, 22, -114, 'stone'); box(7.88, 12, -123.6, 8, 21.6, -114.4, 'pale'); box(-4.6, 22, -110, 3.4, 23, -102, 'coral'); things.push({ kind: 'block', at: [-1, 10.31, -112] }); tree(4, 10, -126, 3, 0); tree(-29, 10, -104, 3.2, 2); tree(-12, 10, -134, 2.8, 1); balloon(-18, 20, -121); balloon(14, 16, -108); balloon(-40, 18, -120);

// ---------- The Well: down is fast ----------
isle('The Well', [[-94, -52, -66, -24], [-100, -44, -94, -32]], -4, 14);
for (let i = solids.length - 1; i >= 0; i--) { const b = solids[i], cut = carve(b, { min: [-83, -60, -41], max: [-77, 5, -35] }); if (cut.length !== 1 || cut[0] !== b) solids.splice(i, 1, ...cut.map(q => ({ ...b, min: q.min, max: q.max }))); }
box(-85, -42, -43, -83, -4.6, -33, 'deep'); box(-77, -42, -43, -75, -4.6, -33, 'deep'); box(-83, -42, -43, -77, -4.6, -41, 'deep'); box(-83, -42, -35, -77, -4.6, -33, 'deep'); box(-85, -44, -43, -75, -42, -33, 'deep'); box(-77, -38, -40, -75.6, -35.4, -36, 'dark');
for (const [x, z] of [[-84.6, -42.6], [-75.8, -42.6], [-84.6, -33.8], [-75.8, -33.8]]) box(x, -4, z, x + .4, 20, z + .4, 'teal'); box(-85, 20, -43, -75, 21, -33, 'teal'); box(-92, -4, -42, -90, 32, -34, 'stone'); box(-90, 18, -41.8, -89.9, 32, -34.2, 'pale'); sign(-73.6, -4, -32, .9, 'WELL.|WELL. WELL.'); lost('Plunk', [-78.2, -42, -36.2], 'I counted the bounces. Eleven. I am fine.');
crystal(-68.4, -4, -26.5, 1.3, 0); tree(-90, -4, -28, 3, 1); balloon(-80, 25, -38); balloon(-60, 6, -38); balloon(-96, 4, -20);

// ---------- The Twins ----------
isle('The Twins', [[88, 38, 132, 66]], -8, 20); box(92, -8, 46, 102, 36, 58, 'stone'); box(118, -8, 46, 128, 46, 58, 'stone'); box(117.9, 34, 46.5, 118, 45.5, 57.5, 'pale'); box(114.4, 19.5, 47, 118, 20, 57, 'coral');
for (const x of [101.9]) for (let y = -4; y < 36; y += 1.9) no(x, y, 46, x + .3, y + .25, 58, 'teal'); lost('Copy', [97, 36, 52], 'There used to be two of me. It is complicated.'); sign(105, -8, 62, -.3, 'NO. THEY ARE|NOT IDENTICAL'); balloon(110, 30, 52); balloon(110, 6, 60); tree(110, -8, 42, 3, 2); crystal(130, -8, 63, 1.5, 1);

// ---------- The Big Block, 70 times life size ----------
export const BIG = { c: [0, 60, -215], S: 70 };
{ const { S, c } = BIG, at = (x, y, z, w, h, d, m) => box(c[0] + (x - w / 2) * S, c[1] + (y - h / 2) * S, c[2] + (z - d / 2) * S, c[0] + (x + w / 2) * S, c[1] + (y + h / 2) * S, c[2] + (z + d / 2) * S, m), top = c[1] + .2955 * S; at(0, 0, 0, .57, .57, .57, 'orange'); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) at(x * .235, y * .235, z * .235, .14, .14, .14, 'peach'); at(0, -.07, .288, .1, .035, .06, 'dark'); at(0, .288, 0, .22, .015, .22, 'peach');
  zones.push({ name: 'The Big Block', box: { min: [-26, 34, -245], max: [26, 130, -188] } }); lost('Little Big', [0, top, -215], 'Shhh. He has not noticed me yet.'); box(-9, 95, -224, 9, 98, -206, 'turf'); box(-7, 92, -222, 7, 95, -208, 'rock'); tree(5, 98, -218, 3, 2); balloon(16, 84, -190); sign(-4, top, -205, Math.PI, 'EXCELLENT|HAT'); }

// little rocks in between, for landing on and shooting at
for (const [x, y, z, w, h, d, m] of [[-50, 4, -50, 5, 2, 5, 1], [44, 6, -48, 6, 2, 5, 1], [30, 12, -70, 5, 2, 6], [-48, 10, -86, 6, 2, 6, 1], [56, 0, 30, 6, 2, 6, 1], [76, -4, 44, 5, 2, 5], [-58, -10, 34, 7, 2, 7, 1], [-46, -14, 58, 5, 2, 5], [24, 26, -150, 7, 2, 7, 1], [-26, 34, -172, 8, 2, 8, 1], [34, 18, -128, 5, 2, 5], [52, 28, -20, 6, 2, 6, 1]]) { rubble(x, y, z, w, h, d); if (m) monolith(x + w * .1, y, z - d * .22); }
tree(-60, -10, 36, 2.6, 0); tree(54.2, 0, 31.4, 2.4, 1); crystal(-50, 10, -84.4, 1.2, 2); crystal(26, 26, -148, 1.4, 0); balloon(-58, -4, 34); balloon(30, 18, -70); balloon(-26, 42, -172); balloon(52, 35, -20);
flowers(-33, -29, 33, 29, 0, 120); flowers(-15, 30, 17, 41, 0, 20); flowers(-43, -13, -35, 15, 0, 12); flowers(-27, -41, 20, -23, 6, 30); flowers(-19, 57, 3, 75, -14, 22); flowers(67, -31, 74, -1, 6, 14); flowers(51, -99, 79, -73, 14, 26); flowers(-31, -129, 21, -96, 10, 44); flowers(-93, -51, -67, -25, -4, 28); flowers(89, 39, 131, 65, -8, 30);

const TOP = 36; // as fast as anybody goes out here
// ---------- hoops: fly through every one without touching down ----------
// from: where you leave the wall. v: how you're moving. The hoops sit on the path that makes
const course = (name, from, v, ts, tip) => { const rings = [], n = Math.abs(v[0]) > Math.abs(v[2]) ? [1, 0, 0] : [0, 0, 1], dt = 1 / 120; let c = [...from], w = [...v]; for (let t = 0; rings.length < ts.length; t += dt) { if (t >= ts[rings.length]) rings.push({ c: [...c], n }); w[1] -= T.gravity * dt; const sp = len(w); if (sp > TOP) w = mul(w, TOP / sp); c = add(c, mul(w, dt)); } hoops.push({ name, tip, rings }); };
course('The Long Jump', [15.5, 40.5, -23.6], [0, 0, -35.7], [.34, .68, 1.02, 1.36, 1.66], 'Jump off the Needle into a portal, come out of the Fin');
course('Well Done', [-89.9, 27.5, -38], [36, 0, 0], [.3, .6, .9, 1.2, 1.48], 'Fall down the Well until you can not go any faster, then shoot the pale wall');
export const RING = 2.1; // half as wide as the opening

// ---------- little things worth doing ----------
export const FEATS = [['first', 'House guest', 'Bring a lost block home'], ['all', 'Block party', 'Bring all twelve home'], ['herd', 'Nap time', 'Four goats asleep at once'], ['jump', 'The Long Jump', 'Five hoops off the Needle'], ['well', 'Well Done', 'Five hoops out of the Well'], ['bell', 'Ding', 'Ring the bell with a block'], ['glass', 'Open concept', 'Break all the glass'], ['club', 'On the list', "Get into Tiny's Place"], ['head', 'Hat', 'Stand on the Big Block'], ['pop', 'Party pooper', 'Pop every balloon'], ['fast', 'Escape velocity', 'Go 80 mph'], ['fall', 'Frequent faller', 'Fall off five times'], ['fake', 'Plus one', 'Bring home a fake block']];
const say = (s, who, mood, b) => s.events.push({ k: 'say', who, mood, b }), feat = (s, id) => { if (s.out.feats.has(id)) return; s.out.feats.add(id); const f = FEATS.find(q => q[0] === id); s.events.push({ k: 'feat', id, name: f[1], what: f[2] }); };
const vol = z => (z.box.max[0] - z.box.min[0]) * (z.box.max[1] - z.box.min[1]) * (z.box.max[2] - z.box.min[2]);
const PLUS = [9.4, .3, -6.6], sit = [0, 1, 0, 0]; // the extra seat, and which way everyone faces
export const lostOnes = s => s.bodies.filter(b => b.it?.lost), homeCount = s => { let n = 0; for (const b of s.bodies) if (b.homed && b.it?.lost) n++; return n; };
for (const z of zones) z.big = vol(z); const CLUB = { min: [56.5, 13, -94.5], max: [73.5, 19, -80.8] };

const NAMES = things.filter(t => t.lost).map(t => t.lost.name), IDS = FEATS.map(f => f[0]);
// walk out. stored: what's been done before. It can be damaged or from another version, so only names we know get a seat
export function begin(s, stored) {
  const w = mendWorld(stored), home = w.home.filter(n => NAMES.includes(n)).slice(0, seats.length);
  s.out = { feats: new Set(w.feats.filter(id => IDS.includes(id))), pops: new Set(w.pops.filter(i => i < balloons.length)), best: { ...w.best }, seen: new Set(w.seen), zone: null, run: null, call: 0, bell: 0, chat: 4, was: [...s.p.e], falls: w.falls };
  for (const b of lostOnes(s)) { const n = home.indexOf(b.it.lost.name), at = w.moved[b.it.lost.name]; if (n < 0) { if (at && !inSolid(at) && castWalls(at, [0, -1, 0], 3)) { b.c = [...at]; b.good = [...at]; } continue; } b.homed = n + 1; b.off = b.nograb = true; b.c = [...seats[n]]; b.q = [...sit]; b.seat = [...b.c]; }
  if (w.plus) { const a = s.actors.find(a => a.kind === 'fake'); if (a) { a.mode = 'home'; a.b.homed = a.b.off = a.b.nograb = true; a.b.c = [...PLUS]; a.b.q = [...sit]; a.b.seat = [...PLUS]; } }
  return s;
}
// where you left the ones you've picked up. If you were carrying him when the game closed, he's where you last stood on solid ground
const spots = s => {
  const out = {}, feet = s.p.safe && [s.p.safe[0], s.p.safe[1] - T.eye + .31, s.p.safe[2]];
  for (const b of lostOnes(s)) { if (b.homed || b.ride) continue; const at = b.held ? feet : b.sleep || b.touch ? b.c : b.good; if (at && len(sub(at, b.home)) > 2) out[b.it.lost.name] = at.map(v => Math.round(v * 100) / 100); } return out;
};
export const keep = s => ({ moved: spots(s), feats: [...s.out.feats], pops: [...s.out.pops], best: s.out.best, seen: [...s.out.seen], falls: s.out.falls, home: lostOnes(s).filter(b => b.homed || b.ride).sort((a, b) => (a.homed || a.ride.n) - (b.homed || b.ride.n)).map(b => b.it.lost.name), plus: s.actors.some(a => a.mode === 'home') });
// everybody lights up. The four closest ones shout back
export const call = s => { if (s.out.call > 0) return false; s.out.call = 7.5; s.events.push({ k: 'whistle' }); lostOnes(s).filter(b => !b.homed && !b.held && !b.ride).sort((a, b) => len(sub(a.c, s.p.e)) - len(sub(b.c, s.p.e))).slice(0, 4).forEach((b, i) => { b.shout = .5 + i * .45; }); return true; };

// does this shot pass through a balloon on its way?
function shot(s, f, o, d, far) {
  let best = null; balloons.forEach((c, i) => { if (s.out.pops.has(i)) return; const v = sub(c, o), t = dot(v, d); if (t < 0 || t > far) return; const miss = len(sub(v, mul(d, t))); if (miss < .85 + t * .012 && (!best || t < best.t)) best = { t, i, c }; }); // the farther away, the more forgiving
  if (best) { f.pop = best.i; f.to = best.c; f.T = Math.min(.5, .05 + best.t / 160); }
}
function pop(s, f) { if (s.out.pops.has(f.pop)) return; s.out.pops.add(f.pop); s.events.push({ k: 'pop', i: f.pop, at: balloons[f.pop], n: s.out.pops.size }); if (s.out.pops.size === balloons.length) feat(s, 'pop'); }

const isOpen = c => !c.green || c.gone;
function tick(s, dt) {
  const o = s.out, p = s.p; if (!o) return; o.call = Math.max(0, o.call - dt); o.bell -= dt; const was = o.was; o.was = [...p.e];
  // lost blocks: shout when called, and hop to a seat once they're on the plaza
  for (const b of s.bodies) {
    const L = b.it?.lost, F = b.name === 'fake'; if (!L && !F) continue; if (b.shout > 0 && (b.shout -= dt) <= 0) s.events.push({ k: 'here', b });
    if (b.homed) { if (b.hopT > 0) { b.hopT -= dt; b.c[1] = b.seat[1] + Math.sin(Math.max(0, b.hopT) / .4 * Math.PI) * .35; } else if (b.seat && Math.random() < dt * .05) b.hopT = .4; continue; }
    if (b.ride) { const r = b.ride, k = Math.min(1, (r.t += dt) / r.T), e = k * k * (3 - 2 * k); b.c = [0, 1, 2].map(i => r.a[i] + (r.b[i] - r.a[i]) * e); b.c[1] += Math.sin(k * Math.PI) * 2.6; const a = Math.PI * (1 + 2 * e) / 2; b.q = [0, Math.sin(a), 0, Math.cos(a)]; if (k >= 1) { b.homed = r.n; b.seat = [...r.b]; b.c = [...r.b]; b.q = [...sit]; b.ride = null; if (F) { feat(s, 'fake'); say(s, 'fake', 'home', b); } else { s.events.push({ k: 'home', b, n: r.n }); feat(s, 'first'); if (r.n === seats.length) { feat(s, 'all'); o.party = 12; } } } continue; }
    const here = !b.held && !b.off && inside(b.c, PLAZA); b.stay = here ? (b.stay || 0) + dt : Math.max(0, (b.stay || 0) - dt * .3); // (popping in and out of a portal on the plaza counts too, after a moment)
    if (here && (b.sleep || (b.touch && len(b.v) < .7) || b.stay > 1.2)) { const n = lostOnes(s).filter(q => q.homed || q.ride).length; b.ride = { t: 0, T: 1.15, a: [...b.c], b: F ? PLUS : seats[n], n: n + 1 }; b.off = b.nograb = true; if (F) s.actors.find(a => a.b === b).mode = 'home'; s.events.push({ k: 'homing', b }); }
  }
  // all twelve home: they lose their minds for a while
  if (o.party > 0) { const was = o.party; o.party -= dt; for (const b of s.bodies) if (b.homed && !(b.hopT > 0) && Math.random() < dt * 5) b.hopT = .4; if ((was * 7 | 0) !== (o.party * 7 | 0)) s.events.push({ k: 'confetti', at: add(seats[Math.random() * seats.length | 0], [0, 1.4, 0]) }); if (Math.random() < dt * 1.2) { const h = lostOnes(s).filter(b => b.homed); say(s, 'block', 'party', h[Math.random() * h.length | 0]); } }
  // the crowd on the stage has opinions
  if ((o.chat -= dt) <= 0) { o.chat = 7 + Math.random() * 6; const near = s.bodies.filter(b => b.homed && len(sub(b.c, p.e)) < 16); if (near.length) { const b = near[Math.random() * near.length | 0]; b.hopT = .4; say(s, b.name, b.name === 'fake' ? 'home' : 'party', b); } }
  // hoops: any one you fly through first starts its course only if it's the first
  for (const h of hoops) { const run = o.run?.h === h ? o.run : null, i = run ? run.i : 0, r = h.rings[i], a = dot(sub(was, r.c), r.n), b = dot(sub(p.e, r.c), r.n); if (run) run.t += dt; if (a * b > 0 || a === b || len(sub(was, p.e)) > 4) continue; const x = add(was, mul(sub(p.e, was), a / (a - b))), d = sub(x, r.c); if (Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])) > RING + .25) continue;
    if (!run) o.run = { h, i: 1, t: 0 }; else run.i++; const n = o.run.i; s.events.push({ k: 'hoop', n, of: h.rings.length, at: r.c, name: h.name }); if (n === h.rings.length) { const t = o.run.t; if (!o.best[h.name] || t < o.best[h.name]) o.best[h.name] = t; s.events.push({ k: 'course', name: h.name, t }); feat(s, h === hoops[0] ? 'jump' : 'well'); o.run = null; } }
  if (o.run && p.ground) { s.events.push({ k: 'hoopfail', n: o.run.i, name: o.run.h.name }); o.run = null; }
  // the bell
  if (o.bell <= 0) { const b = s.bodies.find(b => !b.held && !b.off && len(b.v) > 2 && inside(b.c, BELL)); if (b || (len(p.v) > 3 && inside(p.e, BELL))) { o.bell = 1.6; s.events.push({ k: 'bell', b }); if (b) feat(s, 'bell'); } }
  let z = null; for (const q of zones) if ((!z || q.big < z.big) && inside(p.e, q.box)) z = q; // the smallest place you're in
  if (z && z.name !== o.zone && (p.ground || z.name === 'The Well')) { o.zone = z.name; const first = !o.seen.has(z.name); o.seen.add(z.name); s.events.push({ k: 'zone', name: z.name, first }); if (z.name === 'The Big Block' && p.e[1] > BIG.c[1] + .29 * BIG.S) { feat(s, 'head'); s.events.push({ k: 'say', who: 'big', mood: 'head' }); } }
  if (inside(p.e, CLUB)) feat(s, 'club'); if (len(p.v) > 35.4) feat(s, 'fast');
  if (s.falls > (o.f0 || 0)) { o.f0 = s.falls; if (++o.falls >= 5) feat(s, 'fall'); }
  let naps = 0; for (const a of s.actors) if (a.kind === 'goat' && a.mode === 'out') naps++; if (naps >= 4) feat(s, 'herd'); if (!o.feats.has('glass') && crack.every(isOpen)) feat(s, 'glass');
}

export const WORLD = {
  name: 'Outside', wide: true, solids, solid: nop, decor, hot, pads: [], jelly, crack, glass, saws, things, zones, balloons, hoops, seats, signs, marks, rugs: [], tick, shot, pop,
  plaza: PLAZA, start: [0, 0, 32, 0], sky: 62, void: FLOOR, range: 330, top: TOP, faint: 16, back: [], look: { wall: 0x0b1022, floor: 0x7cc79a, ceiling: 0x7d74ad },
  // falling forever in the Well: time slows a little where you can see out
  peek: { min: [-83, -5, -41], max: [-77, 20, -35] }
};
