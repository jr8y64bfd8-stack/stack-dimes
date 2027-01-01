// Room for Trouble: outside. What came along when the last stop drifted off: a street corner, a piece of park, two apartment buildings,
// all hand placed. This file is where everything is and the rules out here. What it looks like is in land.js (the ground) and drift.js (the rest).
// No drawing. Sizes are in meters: x is left to right, y is up, minus z is straight ahead from where you walk out.
import { carve, inside, inSolid, castWalls, add, sub, mul, dot, len, norm, T } from './sim.js';
import { arrived, club, stuntTick, toss } from './stunts.js';
import { nursery, tend } from './bloom.js';
import { freightYard, returns } from './freight.js';
import { mendWorld } from './saves.js';
import { KINDS } from './trinkets.js';
import { platforms, cross } from './crossings.js';
import { carry, speedOf } from './express.js';
import { play, fresh, settle, duckShot } from './places.js';
import { mingle, pokes, settle as movein } from './locals.js';

export const FLOOR = -62; // below this you're falling off the world, and you come back out of the sky
const solids = [], nop = [], props = [], hot = [], jelly = [], crack = [], glass = [], saws = [], things = [], balloons = [], hoops = [], seats = [], signs = [], marks = [], skins = []; // marks: what the ground is paved with there. skins: the same for the inside of a place
export const zones = []; // every place that has a name
let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + seed / 2147483647 * (b - a); };
const box = (x0, y0, z0, x1, y1, z1, m = 'stone', o) => { const b = { min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], m, ...o }; solids.push(b); return b; };
const no = (x0, y0, z0, x1, y1, z1, m = 'rail') => { const b = { min: [x0, y0, z0], max: [x1, y1, z1], m }; nop.push(b); return b; }; // solid, but never takes a door: steel, glass, cloth. Without an m it's there, but drift.js draws it
const put = (kind, x, y, z, o = {}) => props.push({ kind, at: [x, y, z], ...o }); // something for drift.js to build there
const post = (kind, x, y, z, h, o = {}) => { const r = o.r || .2; no(x - r, y, z - r, x + r, y + h, z + r, null); put(kind, x, y, z, { h, ...o }); }; // something thin you can walk into
const PHONE = [-13.8, 0, 15.4], EARSHOT = 24; // it's for you
const crate = (kind, x, y, z, w, h, d, o = {}) => { no(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, null); put(kind, x, y, z, { w, h, d, ...o }); }; // something you can stand on
// on the street, and not bolted down: you can carry it, throw it and drop it through a door (trinkets.js)
const strays = [], stray = (cargo, x, y, z, color) => { strays.push({ kind: 'cargo', cargo, small: true, color, at: [x, y + KINDS[cargo].size[1] / 2 + .01, z], yaw: cargo === 'news' ? -Math.PI / 2 : x }); if (cargo === 'trash') put('litter', x, y, z); };
const lit = [], glow = (x, y, z, n, who) => { const e = [Math.abs(n[0]) ? .1 : .7, .95, Math.abs(n[2]) ? .1 : .7], c = [x + n[0] * .1, y, z + n[2] * .1]; no(...c.map((v, i) => v - e[i]), ...c.map((v, i) => v + e[i]), null); lit.push({ at: [x, y, z], n, who }); }; // a window with a light on behind it. Glass, so no door goes there
const pave = (kind, x0, z0, x1, z1, y = 0) => marks.push({ min: [x0, y - .3, z0], max: [x1, y + .3, z1], kind });

// ---------- how islands are made ----------
// rects: the outline from above, as [x0, z0, x1, z1] pieces. Turf on top, rock below that steps in as it goes down
function isle(name, rects, y, depth, { skin = 1.1, turf = 'turf' } = {}) {
  for (const [a, b, c, d] of rects) box(a, y - skin, b, c, y, d, turf); let top = y - skin; const n = Math.max(2, Math.round(depth / 5.5));
  for (let i = 0; i < n; i++) { const h = depth / n * rnd(.75, 1.25), k = (i + 1) / n, big = rects.reduce((m, r) => Math.max(m, (r[2] - r[0]) * (r[3] - r[1])), 0);
    for (const [a, b, c, d] of rects) { const w = c - a, l = d - b, small = Math.sqrt(w * l / big), q = Math.min(w, l) * .5 * Math.min(.94, (.1 + k * k * .78) / (.35 + .65 * small)); if (Math.min(w, l) - 2 * q < 2.2) continue; const jx = rnd(-1, 1) * q * .35, jz = rnd(-1, 1) * q * .35; box(a + q + jx, top - h, b + q + jz, c - q + jx, top, d - q + jz, i ? 'deep' : 'vault'); } top -= h; } put('under', 0, y, 0, { rects, depth, skin });
  if (name) zones.push({ name, box: { min: [Math.min(...rects.map(r => r[0])) - 3, y - depth, Math.min(...rects.map(r => r[1])) - 3], max: [Math.max(...rects.map(r => r[2])) + 3, y + 60, Math.max(...rects.map(r => r[3])) + 3] } });
}
// steps going up toward dir. x, z: middle of the bottom step's front edge
function stairs(x, y, z, dir, n, w = 4, rise = .34, run = .5, m = 'stone') { for (let i = 0; i < n; i++) { const a = i * run, b = n * run, h = y + (i + 1) * rise; if (dir === 'n') box(x - w / 2, y, z - a - run, x + w / 2, h, z - a, m); else if (dir === 's') box(x - w / 2, y, z + a, x + w / 2, h, z + a + run, m); else if (dir === 'e') box(x + a, y, z - w / 2, x + a + run, h, z + w / 2, m); else box(x - a - run, y, z - w / 2, x - a, h, z + w / 2, m); } }
const dig = c => { for (let i = solids.length - 1; i >= 0; i--) { const b = solids[i], cut = carve(b, c); if (cut.length !== 1 || cut[0] !== b) solids.splice(i, 1, ...cut.map(q => ({ ...b, min: q.min, max: q.max }))); } }; // a hole
const tree = (x, y, z, h = 3, k = 0) => post('tree', x, y, z, h, { k });
const lamp = (x, y, z, h = 3.6, o = {}) => post('lamp', x, y, z, h, { r: .12, ...o });
const crystal = (x, y, z, s = 1, k = 0, up = 1) => { if (up > 0) no(x - .4 * s, y, z - .4 * s, x + .4 * s, y + 1.25 * s, z + .4 * s, null); put('tubes', x, y, z, { s, k, up }); }; // lamps that came down and never went out
const weeds = (x0, z0, x1, z1, y, n) => put('weeds', x0, y, z0, { x1, z1, n });
const rock = (x, y, z, w, h, d) => box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, 'rock');
const rubble = (x, y, z, w, h, d) => { box(x - w / 2, y - h, z - d / 2, x + w / 2, y, z + d / 2, 'deck'); box(x - w * .32, y - h * 1.9, z - d * .32, x + w * .32, y - h, z + d * .32, 'deep'); }; // a little floating rock
const balloon = (x, y, z) => balloons.push([x, y, z]);
const sign = (x, y, z, yaw, text, k = 1) => { const w = .97 * k, a = w * Math.abs(Math.cos(yaw)) + .04, b = w * Math.abs(Math.sin(yaw)) + .04, h = y + 1.55 + (k - 1) * .4, e = .25 * k; no(x - .09, y, z - .09, x + .09, h - e, z + .09, null); no(x - a, h - e, z - b, x + a, h + e, z + b, null); signs.push({ at: [x, y + 1.55 + (k - 1) * .4, z], yaw, text, k }); }; // yaw 0 faces you as you walk out. k: how big
const monolith = (x, y, z, w = 2.4, h = 4.2, d = 1) => box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, 'tile'); // somewhere to aim, on a rock you'd like to stand on: a piece of station wall
// a lost block. Each one has a name and something to say when you find it
const lost = (name, at, found) => things.push({ kind: 'block', at: [at[0], at[1] + .31, at[2]], lost: { name, found } });

// ---------- Home ----------
isle('Home', [[-34, -30, 34, 30], [-30, -46, 24, -30], [-44, -14, -34, 16], [34, -20, 46, 10], [-16, 30, 18, 42]], 0, 34);
box(-9, 0, -4, 9, .14, 14, 'deck'); box(-7, 0, -11, 7, .5, -4, 'stone'); box(-7, .5, -11, 7, 1, -6.3, 'stone'); box(-7, 1, -11, 7, 1.5, -8.6, 'stone'); // the plaza and its three rows of seats
[5, 5, 6].forEach((n, r) => { for (let i = 0; i < n; i++) seats.push([(i - (n - 1) / 2) * (n > 5 ? 2.35 : 2.7), .5 + r * .5 + .3, -5.15 - r * 2.3]); });
export const PLAZA = { min: [-9.3, -.2, -4.2], max: [9.3, 2.4, 14.3] };
no(-7.3, 0, 35.45, 7.3, 3.2, 38.35, null); put('car', 0, 0, 36.9, { long: 14.6, doors: 1 }); // the train you came with. It isn't going anywhere
// the ground plan: a platform, a street from there to the plaza, another one in front of the shops, and park on both sides
pave('slab', -16, 30, 18, 42); pave('walk', -8.6, 14, 8.6, 30); pave('road', -4.8, 14, 4.8, 30); pave('walk', -13, -13.2, 13, 14); pave('walk', -34, -22, 34, -19); pave('road', -34, -19, 22, -13.4); pave('walk', -34, 3.4, -13, 7); pave('walk', -44, -14, -34, 16); pave('walk', 13, -8.4, 22, -4.4); pave('slab', 8.6, 17.6, 21.4, 27.4); pave('walk', 13, 8, 24, 17.6); pave('walk', -30, -46, 24, -42);
for (const [x, z, h, k] of [[-28, 24, 4.6, 0], [-22, 27, 3.8, 1], [-30, 14, 4, 2], [27, 26, 4.4, 1], [30, 18, 3.8, 0], [-25, -9, 4.2, 1], [-29, -26, 3.8, 0], [28, -26, 4, 2], [-14, 20, 4.4, 0], [-12, 27.6, 3.6, 2], [12.4, 14.6, 3.8, 1]]) tree(x, 0, z, h, k);
for (const [x, z, k] of [[-7, 28, 1], [7, 26.6, 1], [-7, 21, .5], [7, 19.4, 1], [-7, 15.4, 1], [-14.6, -16.6, 1], [14.6, -16.6, 1], [-25.4, -16.4, .5], [-33, 9, 1], [18.4, -9.6, 1], [31, 11, 1], [-14.4, 31, 1], [15.6, 31, 1]]) lamp(x, 0, z, 4.2, { yaw: x < 0 ? Math.PI / 2 : -Math.PI / 2, on: k });
for (const x of [-8.5, 8.5]) for (const z of [-3.4, 13.4]) post('globe', x, .14, z, 3.1, { r: .12 });
for (const a of [[-20, 0, 6, 2.4, 1.4, 1.8], [-18.4, 0, 7.4, 1.4, .8, 1.4], [24, 0, 14, 2.6, 2.2, 2], [31, 0, -28, 3, 1.6, 2.4], [-31, 0, -6, 2.2, 2.6, 2]]) rock(...a);
crate('bench', -11.4, 0, 32.4, 2.2, .5, .6); crate('bench', 11.4, 0, 32.4, 2.2, .5, .6); crate('bench', -11.2, 0, 2, .6, .5, 2.2, { yaw: Math.PI / 2 }); crate('bench', 11.2, 0, 8, .6, .5, 2.2, { yaw: -Math.PI / 2 }); stray('trash', -6.2, 0, 23.6); stray('trash', 9.6, 0, 31.4); stray('hydrant', 5.7, 0, 22.6); crate('phone', ...PHONE, 1, 2.3, 1); stray('news', 5.6, 0, 16.4, 0xb0342a); stray('news', 5.6, 0, 17.1, 0x2c4f7c);
for (const [x, z] of [[-1.2, 25.2], [-5.2, 25.6], [.7, 27.4], [17.4, 13.4], [22.6, 9.6]]) things.push({ kind: 'cargo', cargo: 'cone', at: [x, .31, z] });
weeds(-33, -12, -13.4, 29, 0, 520); weeds(13.4, -3, 33, 29, 0, 420); weeds(-34, -30, -28.4, -22.4, 0, 60); weeds(22, -30, 34, -20, 0, 90); weeds(22, -16.4, 44, 6.4, 0, 460);
lost('Pip', [2.6, 0, 22.6], 'Oh thank goodness. A person with arms.'); // the first one is right in front of you
balloon(-4, 7, -14); balloon(12, 5, 16); balloon(-30, 9, 20);

sign(-3.2, 0, 25.4, .2, 'LOST:|16 BLOCKS', 1.7); no(-4.6, 0, 25.24, -1.8, 1, 25.76, null); sign(4.6, 0, 15.2, -.16, 'BLOCKS GO HERE|(THEY LIKE IT)', 1.9); sign(-4, .14, 9.4, .1, 'LEAVE A DOOR HERE|QUICK WAY HOME', 1.9); put('sketch', -4, .14, 11.4); no(-7.5, 0, 33.5, -7.38, 3.2, 33.62, null); no(-4.02, 0, 33.5, -3.9, 3.2, 33.62, null); put('last', -5.7, 0, 33.56); // (somebody already drew where the door goes, just the right size)

// the arches, with the Needle on top of them, and the Fin
box(-28, 0, -42, 21, 6, -22, 'cliff'); [-24.6, -18.4, -12.2, -6.2, 6.2, 12.2, 17.8].forEach((x, i) => { no(x - 1.7, 0, -22, x + 1.7, 3.1, -21.92, null); put('arch', x, 0, -22, { i }); }); put('viaduct', 0, 6, -22); stairs(0, 0, -13.2, 'n', 18, 5, 1 / 3, .49);
box(-23, 6, -36, -15, 46, -28, 'tile'); for (const y of [16, 26, 36]) box(-25, y - .5, -38, -13, y, -26, 'stone'); box(-26, 45, -39, -12, 46, -25, 'stone'); no(-20.8, 14.2, -25.96, -17.2, 44.2, -25.5, null); put('trouble', -19, 14.2, -25.5, { h: 30, w: 3.6 }); put('needle', -19, 6, -32);
for (const [a, b, c, d] of [[-26, -39, -12, -38.6], [-26, -25.4, -12, -25], [-26, -39, -25.6, -25], [-12.4, -39, -12, -25]]) { const long = c - a > d - b, p = long ? [[a, b, a + (c - a) * .33, d], [c - (c - a) * .33, b, c, d]] : [[a, b, c, b + (d - b) * .33], [a, d - (d - b) * .33, c, d]]; for (const q of p) no(q[0], 46, q[1], q[2], 46.8, q[3], 'trim'); }
box(-20.3, 46, -37.6, -17.7, 62, -35, 'brick'); post('mast', -19, 62, -36.3, 5);
zones.push({ name: 'The Needle', box: { min: [-29, 14, -42], max: [-9, 70, -22] } }); lost('Needles', [-14.4, 46, -27.6], 'Do not look down. I looked down.'); balloon(-29, 30, -20); balloon(-7, 44, -40);
box(12, 6, -23.4, 19, 45, -22, 'stone'); box(12, 34, -23.52, 19, 44.6, -23.4, 'pale'); put('billboard', 15.5, 34, -23.52, { w: 7, h: 10.6, yaw: Math.PI }); put('mural', 15.5, 6, -22); // the Fin: a launch wall you can see from the top of the Needle
no(-30.3, 0, -18, -25.7, 1.6, -16, null); put('taxi', -28, 0, -17, { yaw: Math.PI }); lamp(-26.4, 6, -24.4, 3.6); lamp(9.6, 6, -24, 3.6); lamp(-9, 6, -24, 3.6); crate('vent', 9, 6, -28, 2, 1.4, 1.6); no(-8.6, 6, -40.1, 8.6, 9.9, -37.2, null); put('car', 0, 6.98, -38.65, { long: 17.2, wheels: 1 }); put('track', -30.4, 6, -38.65, { to: 23.4 }); sign(-9.5, 6, -26, 0, 'JUMP OFF THE TOP|LAND IN A DOOR');

// the gum garden
for (const [x, z, w, h] of [[-39, 7, 4.4, .6], [-36.6, -6.4, 2.4, .45], [-41.4, -8, 1.8, .4]]) { const b = { min: [x - w / 2, 0, z - w / 2], max: [x + w / 2, h, z + w / 2] }; jelly.push(b); put('gum', x, 0, z, { box: b }); }
box(-40.6, 0, -2.6, -37.4, 9, .6, 'tile'); box(-42, 15, 4, -36, 16, 10, 'stone'); put('slabup', -39, 15, 7, { w: 6, d: 6, yaw: Math.PI / 2 }); zones.push({ name: 'The Gum Garden', box: { min: [-46, -1, -16], max: [-33, 20, 18] } }); lost('Wobble', [-39, 9, -1.2], 'I bounced up here. I can not bounce down.'); balloon(-43, 12, -10); crystal(-35.2, 0, 13.6, 1, 0);

// the goats' field, with a fence they respect more than you do
{ const x0 = 22, x1 = 44, z0 = -17, z1 = 7, rail = (a, b, c, d) => { no(a, .35, b, c, .5, d); no(a, .8, b, c, .95, d); no(a, 0, b, a + .2, 1.1, d > b + .3 ? b + .2 : d); }; for (let x = x0; x < x1; x += 2.75) { rail(x, z0, x + 2.75, z0 + .12); rail(x, z1, x + 2.75, z1 + .12); } for (let z = z0; z < z1; z += 3) { rail(x1, z, x1 + .12, z + 3); if (z !== -8 && z !== -5) rail(x0, z, x0 + .12, z + 3); }
  things.push({ kind: 'goat', at: [31, .51, -12], yaw: 1 }, { kind: 'goat', at: [38, .51, -3], yaw: 2 }, { kind: 'goat', at: [35, .51, 3], yaw: 4 }, { kind: 'goat', at: [28, .51, -2], yaw: 5 }); sign(20.6, 0, -9.4, 1.3, 'DO NOT|PET'); lost('Mutton', [36, 0, -7], 'They think I am a salt lick. PLEASE hurry.'); zones.push({ name: 'The Goat Field', box: { min: [21, -1, -18], max: [45, 12, 8] } }); }
balloon(34, 6, -6); balloon(44, 9, 12);

// the playground: a seesaw, a bell, and blocks to throw
saws.push({ at: [15, 0, 22], ax: 0, L: 3, W: .95, down: 1, to: [17.4, 4, 22] }); things.push({ kind: 'block', at: [12, .31, 26] }, { kind: 'block', at: [18, .31, 18.4] }); no(16.6, 7.4, 21.2, 18.2, 8.6, 22.8, null); no(17.3, 8.6, 21.9, 17.5, 11, 22.1, null); no(17.3, 0, 24.4, 17.5, 11, 24.6, null); no(17.3, 10.8, 21.9, 17.5, 11, 24.6, null); put('bell', 17.4, 0, 22);
sign(20.6, 0, 26.6, -.5, 'RING ME'); sign(16.6, 0, 40.4, -.75, 'THE DEEP END|DOWN THERE', 1.1); sign(-14.6, 0, 40.4, .75, 'TRACK 2|UP THERE', 1.1);
export const BELL = { min: [16.3, 6.8, 20.9], max: [18.5, 7.6, 23.1] };

// a hole in the ground, and what's at the bottom of it
dig({ min: [18, -10, 8.5], max: [22, 1, 12.5] }); dig({ min: [10, -16, 2], max: [27, -9, 17] });
box(8, -17.5, 0, 29, -16, 19, 'deep'); box(8, -16, 0, 10, -9, 19, 'deep'); box(27, -16, 0, 29, -9, 19, 'deep'); box(10, -16, 0, 27, -9, 2, 'deep'); box(10, -16, 17, 27, -9, 19, 'deep'); skins.push({ box: { min: [10, -16, 2], max: [27, -9, 17] }, top: 'slab', side: 'tile', under: 'conc' }, { box: { min: [18, -9, 8.5], max: [22, -.05, 12.5] }, side: 'block' }); put('oldstop', 18.5, -16, 9.5); crate('bench', 21, -16, 2.9, 2.2, .5, .6); no(18, 0, 8.3, 22.4, 1.05, 8.4, null); no(18, 0, 12.6, 22.4, 1.05, 12.7, null); no(22.3, 0, 8.3, 22.4, 1.05, 12.7, null); put('entrance', 20.2, 0, 10.5); for (const z of [8.1, 12.9]) post('globe', 17.8, 0, z, 3, { r: .12, green: 1 });
for (const [x, z, s, k, u] of [[11.4, 3.6, 1.6, 0, 1], [25.6, 4, 1.3, 1, 1], [12, 15.6, 1.2, 2, 1], [25, 15.4, 1.8, 0, 1], [15, 6, 1.1, 2, -1], [23.6, 6.4, 1.3, 0, -1], [13, 13, 1, 1, -1]]) crystal(x, u > 0 ? -16 : -9, z, s, k, u);
sign(16.2, 0, 13.8, .3, 'HOLE.|(DEEP)'); lost('Murk', [14, -16, 5], 'Finally. A light. Are you the light?'); things.push({ kind: 'fake', at: [23, -15.69, 13] }); zones.unshift({ name: 'The Old Stop', box: { min: [10, -16.5, 2], max: [27, -8.5, 17] } });

// ---------- The Lower Deck. Flop flies there. You fly there. Nobody asked ----------
things.push({ kind: 'flop', at: [-9, 0, 38.6], run: [0, 0, 1] }); sign(-12.2, 0, 35, .5, 'GATE 1|NOW BOARDING'); isle('The Lower Deck', [[-20, 56, 4, 76], [4, 60, 9, 71]], -14, 14, { turf: 'deck' }); lamp(-18.6, -14, 66, 3.8, { yaw: Math.PI / 2 }); lamp(2.6, -14, 58.2, 3.8, { yaw: Math.PI }); no(-17.6, -14, 72.9, .6, -10.8, 75.8, null); put('car', -8.5, -14, 74.35, { long: 18.2, lean: 1 }); put('deck', -8, -14, 56); for (const x of [-16.6, -9.4]) no(x - .08, -14, 70.32, x + .08, -11.1, 70.48, null); crate('bench', -13, -14, 57.4, 2.2, .5, .6); crate('bench', -6, -14, 57.4, 2.2, .5, .6); stray('trash', -9.5, -14, 57.3); lost('Stanley', [5.8, -14, 66], 'Did you also get slapped here? We should talk to someone.'); balloon(-10, -8, 80); balloon(12, -4, 60); crystal(-18.6, -14, 58, 1.1, 1);

// ---------- Goat Rock ----------
isle('Goat Rock', [[66, -32, 100, 0], [72, -40, 94, -32], [60, -24, 66, -8]], 6, 26);
box(74, 6, -34, 98, 9, -8, 'hill'); box(78, 9, -33, 97, 13, -13, 'hill'); box(82, 13, -32, 96, 18, -18, 'hill'); stairs(72.2, 6, -20, 'e', 9, 4, 1 / 3, .49); // up the mountain
box(94.6, 18, -30, 96, 25, -20, 'pale'); box(82, 29, -31, 88, 30, -25, 'stone'); put('billboard', 94.6, 18, -25, { w: 10, h: 7, yaw: -Math.PI / 2 }); put('slabup', 85, 29, -28, { w: 6, d: 6 }); // a wall to launch from, and a lid to fall under
crack.push({ min: [82.4, 18, -23.9], max: [82.52, 21, -20.9] }, { min: [85.4, 18, -23.9], max: [85.52, 21, -20.9] }, { min: [82.4, 18, -24], max: [85.52, 21, -23.88] }, { min: [82.4, 18, -20.9], max: [85.52, 21, -20.78] }); no(82.2, 21, -24.2, 85.7, 21.25, -20.6, 'trim'); lost('Chip', [84, 18, -22.4], 'Easy. EASY. That was MY window.');
things.push({ kind: 'goat', at: [70, 6.51, -28], yaw: 1.5 }, { kind: 'goat', at: [88, 9.51, -10.4], yaw: 3 }, { kind: 'block', at: [91, 18.31, -20.6] }); sign(71, 6, -16.4, 1.2, 'BEWARE OF|GRAVITY'); tree(69, 6, -3, 4, 0); tree(63, 6, -20, 3.4, 1); tree(76, 6, -37, 4, 2); lamp(66.8, 6, -13, 3.8, { yaw: -Math.PI / 2 }); lamp(80, 9, -10, 3.6, { yaw: Math.PI }); lamp(96.4, 13, -15, 3.6, { yaw: 2.4 }); lamp(83, 18, -19.2, 3.6, { yaw: 2.4 }); weeds(67, -39, 99, -1, 6, 260); weeds(75, -33, 97, -9, 9, 90); weeds(79, -32, 96, -14, 13, 70); balloon(90, 26, -24); balloon(58, 14, -2); balloon(104, 10, -20);

// ---------- Tiny's Place: a very exclusive building ----------
isle("Tiny's Place", [[50, -100, 80, -72], [58, -72, 72, -66]], 14, 20, { turf: 'pave' });
{ const x0 = 56, x1 = 74, z0 = -95, z1 = -80, y = 14, h = 5, wall = (a, b, c, d) => box(a, y, b, c, y + h, d, 'club'); wall(x0, z0, x1, z0 + .5); wall(x0, z0, x0 + .5, z1); wall(x1 - .5, z0, x1, z1); wall(x0, z1 - .5, 63.8, z1); wall(66.2, z1 - .5, x1, z1); box(63.8, y + 2.7, z1 - .5, 66.2, y + h, z1, 'club'); box(x0 - .6, y + h, z0 - .6, x1 + .6, y + h + .5, z1 + .6, 'dark');
  const lin = (a, b, c, d) => no(a, y + .06, b, c, y + h, d, 'velvet'); lin(x0 + .5, z0 + .5, x1 - .5, z0 + .6); lin(x0 + .5, z0 + .5, x0 + .6, z1 - .5); lin(x1 - .6, z0 + .5, x1 - .5, z1 - .5); lin(x0 + .5, z1 - .6, 63.8, z1 - .5); lin(66.2, z1 - .6, x1 - .5, z1 - .5); no(x0 + .5, y + h - .1, z0 + .5, x1 - .5, y + h, z1 - .5, 'velvet'); no(x0 + .5, y, z0 + .5, x1 - .5, y + .06, z1 - .1, 'dance');
  no(64.2, y, -91.4, 65.8, y + .8, -89.8, 'velvet'); lost('Disco', [65, y + .8, -90.6], 'You are not on the list either? How did you get IN here?'); things.push({ kind: 'tiny', at: [65, y + .86, -78.5], yaw: Math.PI }); box(63, y, -77.3, 67, y + .05, -70, 'carpet'); put('club', 65, y, -80); crate('speaker', 58, y, -93.6, 1.2, 2, .9, { yaw: .5 }); crate('speaker', 72, y, -93.6, 1.2, 2, .9, { yaw: -.5 }); for (const x of [62.7, 67.1]) for (const z of [-77, -74, -71]) no(x, y, z, x + .2, y + 1, z + .2, 'gold'); }
sign(58.4, 14, -76.2, .2, "TINY'S PLACE|NO."); lamp(53, 14, -76, 4, { yaw: Math.PI / 2 }); lamp(77.4, 14, -75, 4, { yaw: -Math.PI / 2 }); stray('trash', 54.6, 14, -83); stray('trash', 54.6, 14, -84); crate('bench', 72.4, 14, -76.4, 2.2, .5, .6); balloon(65, 23, -88); balloon(46, 20, -90); crystal(78, 14, -97, 1.4, 2);

// ---------- The Greenhouse ----------
isle('The Greenhouse', [[-32, -130, 22, -95], [-22, -138, -2, -130], [10, -95, 21, -80]], 10, 22); pave('road', 12, -95, 19, -80, 10); put('runway', 15.5, 10, -80); pave('walk', -10, -116, -6, -95, 10); pave('walk', -27, -127, -10, -116, 10); // a runway, for people arriving the fast way
 sign(-8.6, 10, -112.4, .4, 'PLEASE DO NOT|THROW BLOCKS');
{ const x0 = -26, x1 = -11, z0 = -126, z1 = -117, y = 10, h = 4.5; for (let i = 0; i <= 5; i++) for (const z of [z0, z1]) no(x0 + i * 3 - .12, y, z - .12, x0 + i * 3 + .12, y + h, z + .12, 'trim'); for (let i = 1; i < 3; i++) for (const x of [x0, x1]) no(x - .12, y, z0 + i * 3 - .12, x + .12, y + h, z0 + i * 3 + .12, 'trim');
  for (let i = 0; i < 5; i++) for (const z of [z0, z1]) crack.push({ min: [x0 + i * 3 + .12, y, z - .06], max: [x0 + i * 3 + 2.88, y + h, z + .06], green: true }); for (let i = 0; i < 3; i++) for (const x of [x0, x1]) crack.push({ min: [x - .06, y, z0 + i * 3 + .12], max: [x + .06, y + h, z0 + i * 3 + 2.88], green: true });
  no(x0 - .2, y + h, z0 - .2, x1 + .2, y + h + .2, z1 + .2, 'glass'); for (let i = 0; i < 4; i++) no(x0 + 1.5 + i * 3.3, y, z0 + 1, x0 + 3.6 + i * 3.3, y + .5, z0 + 2.4, null); put('greenhouse', (x0 + x1) / 2, y, (z0 + z1) / 2, { w: x1 - x0, d: z1 - z0, h }); lost('Shard', [-18.5, y, -120], 'I water the plants. They do not talk back. You are loud.'); }
box(8, 10, -124, 9.2, 22, -114, 'stone'); box(7.88, 12, -123.6, 8, 21.6, -114.4, 'pale'); box(-4.6, 22, -110, 3.4, 23, -102, 'stone'); put('billboard', 7.88, 12, -119, { w: 9.2, h: 9.6, yaw: -Math.PI / 2 }); put('slabup', -.6, 22, -106, { w: 8, d: 8 }); lamp(-11, 10, -98, 3.8, { yaw: -Math.PI / 2 }); lamp(-5, 10, -108, 3.8, { yaw: Math.PI / 2 }); lamp(11.4, 10, -97, 3.8, { yaw: Math.PI }); weeds(-31, -129, 21, -96, 10, 640); weeds(-21, -137, -3, -131, 10, 60); things.push({ kind: 'block', at: [-1, 10.31, -112] }); tree(4, 10, -126, 3, 0); tree(-29, 10, -104, 3.2, 2); tree(-12, 10, -134, 2.8, 1); balloon(-18, 20, -121); balloon(14, 16, -108); balloon(-40, 18, -120);

// ---------- The Well: down is fast ----------
isle('The Well', [[-94, -52, -66, -24], [-100, -44, -94, -32]], -4, 14, { turf: 'pave' });
dig({ min: [-83, -60, -41], max: [-77, 5, -35] });
box(-85, -42, -43, -83, -4.6, -33, 'deep'); box(-77, -42, -43, -75, -4.6, -33, 'deep'); box(-83, -42, -43, -77, -4.6, -41, 'deep'); box(-83, -42, -35, -77, -4.6, -33, 'deep'); box(-85, -44, -43, -75, -42, -33, 'deep'); box(-77, -38, -40, -75.6, -35.4, -36, 'dark'); skins.push({ box: { min: [-83, -42, -41], max: [-77, -4.02, -35] }, side: 'tile', top: 'slab' }); put('shaft', -80, -42, -38);
for (const [x, z] of [[-84.6, -42.6], [-75.8, -42.6], [-84.6, -33.8], [-75.8, -33.8]]) box(x, -4, z, x + .4, 20, z + .4, 'dark'); box(-85, 20, -43, -75, 21, -33, 'dark'); box(-92, -4, -42, -90, 32, -34, 'stone'); box(-90, 18, -41.8, -89.9, 32, -34.2, 'pale'); put('billboard', -89.9, 18, -38, { w: 7.6, h: 14, yaw: Math.PI / 2 }); for (const a of [-4.4, 4.4]) for (const b of [-4.4, 4.4]) no(-80.15 + a, 21, -38.15 + b, -79.85 + a, 23.8, -37.85 + b, null); put('headframe', -80, -4, -38); sign(-73.4, -4, -25.2, .5, 'WELL.|WELL. WELL.'); lost('Plunk', [-78.2, -42, -36.2], 'I counted the bounces. Eleven. I am fine.');
crystal(-68.4, -4, -26.5, 1.3, 0); tree(-90, -4, -28, 4, 1); lamp(-72, -4, -46, 3.8, { yaw: 2.2 }); lamp(-88, -4, -49, 3.8, { yaw: 2.6 }); lamp(-70, -4, -29, 3.8, { yaw: .8 }); crate('bench', -87.6, -4, -30.4, 2.2, .5, .6); balloon(-80, 25, -38); balloon(-60, 6, -38); balloon(-96, 4, -20);

// ---------- The Twins ----------
isle('The Twins', [[88, 38, 132, 66]], -8, 20, { turf: 'pave' }); box(92, -8, 46, 102, 36, 58, 'brick'); box(118, -8, 46, 128, 46, 58, 'brick'); box(117.9, 34, 46.5, 118, 45.5, 57.5, 'pale'); box(114.4, 19.5, 47, 118, 20, 57, 'stone'); pave('road', 102.6, 38, 117.4, 66, -8); for (const [y, z, who] of [[4, 50.5, 0], [16.4, 56.5, 2], [25.7, 47.5, 1], [10.2, 53.5, 3]]) glow(92, y, z, [-1, 0, 0], who); for (const [x, y, who] of [[97, .9, 1], [100.333, 19.5, 0], [93.667, 28.8, 2]]) glow(x, y, 46, [0, 0, -1], who); for (const [x, y, who] of [[97, 7.1, 1], [93.667, 22.6, 3]]) glow(x, y, 58, [0, 0, 1], who); for (const [y, z, who] of [[4, 50.5, 1], [10.2, 56.5, 0], [28.8, 47.5, 3]]) glow(118, y, z, [-1, 0, 0], who); for (const [x, y, who] of [[123, 7.1, 2], [126.333, 16.4, 0], [119.667, 25.7, 1], [123, 35, 3]]) glow(x, y, 46, [0, 0, -1], who); for (const [x, y, who] of [[119.667, 10.2, 2], [126.333, 22.6, 1]]) glow(x, y, 58, [0, 0, 1], who); put('twin', 97, -8, 52, { w: 10, h: 44, d: 12, k: 0 }); put('twin', 123, -8, 52, { w: 10, h: 54, d: 12, k: 1 }); no(123.2, 46, 48.3, 125.8, 51.4, 50.9, null); put('billboard', 117.9, 34, 52, { w: 11, h: 11.5, yaw: -Math.PI / 2 }); put('slabup', 116.2, 19.5, 52, { w: 3.6, d: 10 });
for (const x of [101.9]) for (let y = -4; y < 36; y += 1.9) no(x, y, 46, x + .3, y + .25, 58, 'rail'); lost('Copy', [97, 36, 52], 'There used to be two of me. It is complicated.'); sign(105, -8, 62, -.3, 'NO. THEY ARE|NOT IDENTICAL'); balloon(110, 30, 52); balloon(110, 6, 60); no(110.6, -8, 59.2, 112.6, -6.4, 63.8, null); put('taxi', 111.6, -8, 61.5, { yaw: Math.PI / 2 }); lamp(103.4, -8, 41, 4, { yaw: -Math.PI / 2 }); lamp(116.6, -8, 63, 4, { yaw: Math.PI / 2 }); lamp(103.4, -8, 60, 4, { yaw: -Math.PI / 2, on: .5 }); stray('trash', 104, -8, 45); stray('hydrant', 116.2, -8, 48); crystal(130, -8, 63, 1.5, 1);

// ---------- The Big Block, 70 times life size ----------
export const BIG = { c: [0, 60, -215], S: 70 };
{ const { S, c } = BIG, at = (x, y, z, w, h, d, m) => box(c[0] + (x - w / 2) * S, c[1] + (y - h / 2) * S, c[2] + (z - d / 2) * S, c[0] + (x + w / 2) * S, c[1] + (y + h / 2) * S, c[2] + (z + d / 2) * S, m), top = c[1] + .2955 * S; at(0, 0, 0, .57, .57, .57, 'orange'); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) at(x * .235, y * .235, z * .235, .14, .14, .14, 'peach'); at(0, -.07, .288, .1, .035, .06, 'dark'); at(0, .288, 0, .22, .015, .22, 'peach');
  zones.push({ name: 'The Big Block', box: { min: [-26, 34, -245], max: [26, 130, -188] } }); lost('Little Big', [0, top, -215], 'Shhh. He has not noticed me yet.'); box(-9, 95, -224, 9, 98, -206, 'turf'); box(-7, 92, -222, 7, 95, -208, 'vault'); tree(5, 98, -218, 4, 2); lamp(-6, 98, -212, 3.8); weeds(-8, -223, 8, -207, 98, 90); balloon(16, 84, -190); sign(-4, top, -205, Math.PI, 'EXCELLENT|HAT'); }

// little rocks in between, for landing on and shooting at
let scraps = 0;
for (const [x, y, z, w, h, d, m] of [[-50, 4, -50, 5, 2, 5, 1], [44, 6, -48, 6, 2, 5, 1], [30, 12, -70, 5, 2, 6], [-48, 10, -86, 6, 2, 6, 1], [56, 0, 30, 6, 2, 6, 1], [76, -4, 44, 5, 2, 5], [-58, -10, 34, 7, 2, 7, 1], [-46, -14, 58, 5, 2, 5], [24, 26, -150, 7, 2, 7, 1], [-26, 34, -172, 8, 2, 8, 1], [34, 18, -128, 5, 2, 5], [52, 28, -20, 6, 2, 6, 1]]) { rubble(x, y, z, w, h, d); if (m) { const X = x + w * .1, Z = z - d * .22; monolith(X, y, Z); put('scrap', X, y, Z, { w: 2.4, h: 4.2, d: 1, i: scraps++ }); } }
lamp(-60, -10, 36, 3.4, { yaw: 1 }); lamp(54.2, 0, 31.4, 3.4, { yaw: 1 }); lamp(41.8, 6, -46.4, 3.4); lamp(32, 12, -71.6, 3.4); lamp(-23, 34, -169.4, 3.4); lamp(49.8, 28, -21.8, 3.4, { yaw: 2 }); crystal(-50, 10, -84.4, 1.2, 2); crystal(26, 26, -148, 1.4, 0); balloon(-58, -4, 34); balloon(30, 18, -70); balloon(-26, 42, -172); balloon(52, 35, -20);

// ---------- Track 2. The express comes by all day. It has never stopped ----------
// (new places go down here, so what somebody already found or popped keeps its number)
isle('Track 2', [[-5, 95, 35, 110.1], [2, 86.6, 28, 95]], 19, 16, { turf: 'deck' });
box(6.4, 19, 97, 23.4, 27.6, 98.2, 'tile'); box(4, 22.2, 100, 30, 22.6, 110.1, 'stone'); stairs(-1.4, 19, 103.4, 'e', 11, 3.2, 3.6 / 11, .491); // a wall to aim at from home, and a roof over the platform, half a step above the roof of the train
for (const x of [6.5, 13, 21, 27.5]) for (const z of [101.2, 108.4]) no(x - .13, 19, z - .13, x + .13, 22.2, z + .13, null); put('track2', 0, 19, 0, { x: [6.5, 13, 21, 27.5], z: [101.2, 108.4] }); put('track', -18, 18.28, 112, { to: 42 });
crate('vent', 23.6, 22.6, 102.4, 2, 1.4, 1.6); export const CLOCK = [29.6, 25.1, 105]; no(29.4, 22.6, 103, 29.8, 26, 107, null); put('clock', 29.6, 22.6, 105); // counts down to the next train
sign(-3, 19, 100.4, -1.2, 'NO STAIRS TO|THE ROOF', 1.2); sign(9, 22.6, 109.2, Math.PI, 'DO NOT RIDE|ON THE ROOF', 1.3); sign(33, 19, 106, -Math.PI / 2, 'NEXT STOP:|NO'); crate('bench', 10, 19, 106.6, 2.2, .5, .6, { yaw: Math.PI }); crate('bench', 17, 19, 106.6, 2.2, .5, .6, { yaw: Math.PI }); stray('trash', 13, 19, 106.6); stray('news', 4.4, 19, 99.4, 0xb0342a); lamp(-3.6, 19, 108.6, 3.8, { yaw: 2 }); lamp(33.4, 19, 97, 3.8, { yaw: -.8 }); lamp(3.4, 19, 88, 3.6, { yaw: .6 }); lamp(26.6, 19, 88, 3.6, { yaw: -.6 }); crate('bench', 9, 19, 90, 2.2, .5, .6); stray('trash', 11, 19, 90); sign(20.4, 19, 88.6, .4, 'HOME IS|DOWN THERE');
lost('Standby', [14.6, 19, 108.5], 'It never stops. I have waved. I have waved SO much.'); balloon(15, 31, 112); balloon(-12, 24, 104);

// ---------- The Deep End. It's gelatin. The ducks are very strict ----------
isle('The Deep End', [[34, 60, 66, 92]], -10, 20, { turf: 'deck' });
export const POOL = { min: [41, -14.2, 69], max: [57, -10.25, 80], pool: true }; dig({ min: POOL.min, max: [57, -9, 80] }); jelly.push(POOL); skins.push({ box: { min: POOL.min, max: [57, -10.02, 80] }, side: 'tile' }); pave('walk', 39.13, 67.13, 58.93, 81.93, -10); put('pool', 49, -10.25, 74.5, { box: POOL }); for (const z of [71.1, 77.9]) for (const e of [-.3, .3]) no(56.65, -10.25, z + e - .05, 57.65, -9.05, z + e + .05, null);
box(40, -10, 84, 45, 19, 85.6, 'tile'); box(45, -10, 84, 53, 19, 85.6, 'pale'); box(53, -10, 84, 58, 19, 85.6, 'tile'); [[43.2, -5, 77.6], [49, 4, 77.2], [54.8, 15, 76.6]].forEach(([x, y, z], i) => { no(x - 1.2, y - .16, z, x + 1.2, y, 84, null); put('plank', x, y, z, { z1: 84, i }); }); // three boards, one worse than the other
box(45.5, 24.5, 69.5, 52.5, 25.5, 76.5, 'stone'); put('slabup', 49, 24.5, 73, { w: 7, d: 7 }); put('deepend', 49, -10, 84); // and a lid to fall out of
export const DUCKS = [[45.6, -10, 64, 2.3], [49, -10, 64, 1.75], [52.3, -9.45, 64, 1.1]]; for (const [x, y, z, h] of DUCKS) no(x - h * .32, -10, z - h * .36, x + h * .32, y + h, z + h * .36, null); no(44, -10, 65.1, 54, -9.05, 65.9, null); put('desk', 49, -10, 65.5);
sign(37, -10, 66.4, .5, 'NO RUNNING|FALLING IS FINE', 1.2); sign(61.6, -10, 72, -1.1, 'LIFEGUARD ON|BREAK (1981)', 1.1); for (const [x, z] of [[62.4, 76], [62.4, 78.6], [36, 77]]) crate('lounger', x, -10, z, 2, .45, .8, { yaw: x > 50 ? Math.PI : 0 }); for (const [x, z, a] of [[36, 62, .8], [64, 62, -.8], [36, 88, 2.2], [64, 86, -2.2]]) lamp(x, -10, z, 3.8, { yaw: a }); stray('trash', 59.6, -10, 66.4);
lost('Cliff', [54.8, 15, 77.3], 'I was going to jump. Any minute now. Since Tuesday.'); balloon(49, 8, 70); balloon(60, 20, 80); balloon(38, -2, 72);

// ---------- The Car Wash. Everything gets hung up to dry, and you can climb it: jump, and let the ray gun kick you ----------
isle('The Car Wash', [[-104, -131, -64, -101]], 3, 18, { turf: 'pave' }); pave('road', -100, -124, -70, -106, 3);
const PEGS = [[-78, 14, -123], [-92, 22, -113], [-78, 30, -123], [-86, 38, -113]]; // the cars on the lines: middle, roof, and which line
for (const x of [-101, -69]) box(x - .9, 3, -118.9, x + .9, 45, -117.1, 'brick'); for (const [x, y, z] of PEGS) no(x - 7.3, y - 3.18, z - 1.42, x + 7.3, y, z + 1.42, null); no(-95.3, 3, -113.42, -80.7, 6.18, -110.58, null); put('car', -88, 3, -112, { long: 14.6 }); PEGS.forEach(([x, y, z]) => put('car', x, y - 3.18, z, { long: 14.6 })); put('lines', -85, 3, -118, { pegs: PEGS, x: [-101, -69] });
for (const [, y] of PEGS) for (const x of [-101, -69]) no(x - .22, y + 1.68, -124.4, x + .22, y + 2.12, -111.6, null); box(-73.4, 44.6, -123, -65.4, 45.2, -113, 'stone'); no(-70, 44.98, -139.4, -68.4, 45.2, -123, null); put('gangplank', -69.2, 45.2, -139.4, { z1: -123 }); // the nest up top, and a plank over the track
export const NEST = { min: [-73.4, 45, -123], max: [-65.4, 49, -113] }; put('carwash', -85, 3, -104.6); for (const x of [-93.2, -76.8]) no(x - .3, 3, -104.9, x + .3, 9.6, -104.3, null); no(-93.5, 9.6, -105, -76.5, 12.4, -104.2, null); for (const [x, z] of [[-98, -108], [-98, -111.4], [-73, -112], [-73, -115.4]]) no(x - .8, 3, z - .8, x + .8, 6.6, z + .8, null);
sign(-96.6, 3, -103.6, .3, 'JUMP. SHOOT|DOWN. REPEAT', 1.2); sign(-66.6, 45.2, -121.8, -.3, 'WALK THE|PLANK', 1.1); box(-73.4, 45.2, -123, -70.4, 50, -122.2, 'tile'); lamp(-101.6, 3, -104, 4, { yaw: 2.2 }); lamp(-66.4, 3, -104, 4, { yaw: -2.2 }); lamp(-66.6, 3, -128.6, 4, { yaw: -.8 }); lamp(-101.6, 3, -128.6, 4, { yaw: .8 }); lamp(-72.7, 45.2, -113.7, 3.2, { yaw: 2.4 }); stray('trash', -90.6, 3, -103.4); crystal(-66.3, 45.2, -118, .9, 1);
lost('Lint', [-67.4, 45.2, -115], 'I was in a pocket. Then it was laundry day.'); balloon(-85, 34, -118); balloon(-100, 18, -108); balloon(-68, 50, -132);

// ---------- The Court. The neighborhood kids kept raising the hoop ----------
isle('The Court', [[-107, 11, -74, 40]], 5, 16, { turf: 'pave' }); pave('road', -104, 17, -77, 32, 5); put('court', -90.5, 5, 24.5, { w: 27, d: 15 });
box(-105.6, 5, 14, -104.4, 13, 21.4, 'stone'); // a wall to play ball against, and to put a door on
export const NETS = [{ c: [-79.3, 8.05, 24.5], hi: false }, { c: [-101.6, 25, 24.5], hi: true }], RIM = .68; // two hoops. One of them is a bit much
NETS.forEach(({ c: [x, y, z], hi }) => { const k = hi ? -1 : 1, X = x + k * 2.6; no(X - .14, 5, z - .14, X + .14, y + .9, z + .14, null); no(x + k * .98 - .06, y - .1, z - 1.2, x + k * .98 + .06, y + 1.5, z + 1.2, null); for (const e of [-1, 1]) no(Math.min(x - k * (RIM + .06), x + k * .92), y - .06, z + e * (RIM + .05) - .05, Math.max(x - k * (RIM + .06), x + k * .92), y + .06, z + e * (RIM + .05) + .05, null); no(x - k * (RIM + .05) - .05, y - .06, z - RIM - .1, x - k * (RIM + .05) + .05, y + .06, z + RIM + .1, null); put('hoop', x, y, z, { k, foot: 5, hi }); });
box(-102.4, 32, 23.3, -100.8, 32.6, 25.7, 'stone'); put('lid', -101.6, 32, 24.5); // just big enough for one door
no(-92.6, 5, 38.6, -88.4, 12, 39, null); put('score', -90.5, 5, 38.8); sign(-97.4, 5, 15.6, .5, 'REGULATION|HEIGHT', 1.1); sign(-82.6, 5, 15.8, -.5, 'NO DUNKING|(PLEASE)', 1.1); for (const [x, z, a] of [[-105.4, 38, 2.4], [-75.6, 38, -2.4], [-75.6, 12.6, -.8], [-105.4, 12.6, .8]]) lamp(x, 5, z, 4.6, { yaw: a }); crate('bench', -84, 5, 34.6, 2.2, .5, .6); crate('bench', -96, 5, 34.6, 2.2, .5, .6); stray('trash', -87.4, 5, 34.6); stray('hydrant', -78, 5, 13);
lost('Dribbles', [-90.5, 5, 24.5], 'They bounced me all summer. I do not bounce.'); things.push({ kind: 'block', at: [-83, 5.31, 28] }); balloon(-90, 16, 24); balloon(-72, 10, 30); balloon(-104, 30, 34);

// ---------- The Escalator, and the man who was going to fix it ----------
isle('The Escalator', [[-97, -20, -83, -2]], -12, 12, { turf: 'pave' });
for (let i = 0; i < 18; i++) no(-91.3, -12, -15 + i * .42, -88.7, -12 + (i + 1) * .34, -14.58 + i * .42, null); no(-91.3, -12, -7.44, -88.7, -5.88, -5.2, null); for (const x of [-91.6, -88.7]) { for (let i = 0; i < 18; i += 2) no(x, -12, -15 + i * .42, x + .3, -11 + (i + 2) * .34, -14.16 + i * .42, null); no(x, -12, -7.44, x + .3, -4.9, -5.2, null); } put('escalator', -90, -12, -15, { n: 18, rise: .34, run: .42 });
export const FOOT = { min: [-91.6, -12.1, -17.2], max: [-88.4, -10.6, -14.2] }, HALT = [-87.6, -11.7, -15.6], LIFT = [-90, 5, 24.5]; // where Kevin has to be, where he stands afterwards, and where it takes you when it works
box(-96.8, -12, -19.6, -95.8, -7.6, -15.6, 'tile'); put('service', -95.8, -12, -17.6); sign(-93.4, -12, -16.4, .5, 'OUT OF ORDER|SINCE 1978', 1.1); lamp(-95.6, -12, -13.6, 3.8, { yaw: .8 }); lamp(-84.6, -12, -4, 3.8, { yaw: -2.2 }); stray('trash', -85.4, -12, -18); crystal(-95, -12, -4, 1.1, 2); balloon(-90, 0, -2);
export const KEVIN = [-42.7, 0, 12.6]; things.push({ kind: 'kevin', at: [KEVIN[0], .29, KEVIN[2]], yaw: .9 }); put('slime', 0, 0, 0, { way: [[-9.5, 33], [-12.6, 30.6], [-15.4, 25], [-17.4, 17], [-22, 11], [-28, 8.6], [-31.4, 10.8], [-34.6, 11.6], [-38.6, 11.4], KEVIN.filter((_, i) => i !== 1)] }); sign(-41, 0, 15.2, .9, 'ESCALATOR:|5 MINUTES');

// a few more little rocks on the way there
for (const [x, y, z, w, h, d] of [[-62, -4, 14, 6, 2, 6], [-60, 10, -96, 5, 2, 5], [30, 4, 78, 5, 2, 5], [-28, 8, 88, 5, 2, 5], [70, -4, 74, 5, 2, 5]]) rubble(x, y, z, w, h, d); lamp(-62, -4, 14, 3.4, { yaw: 1 }); lamp(-60, 10, -96, 3.4); lamp(30, 4, 78, 3.4); lamp(-28, 8, 88, 3.4); balloon(-62, 3, 14); balloon(-28, 15, 88);

// posters (posters.js). [which one, where the middle of it is, which way it faces]
for (const [key, x, y, z, nx, nz] of [['pTooth', -37.4, 1.8, -1, 1, 0], ['pDance', -39, 1.8, .6, 0, 1], ['pSpace', -19, 7.7, -28, 0, 1], ['pGhost', 27, -14.3, 8.4, -1, 0], ['pHoles', 10, -14.3, 6, 1, 0], ['pToast', 9.5, 20.8, 98.2, 0, 1], ['pKevin', 14.9, 20.8, 98.2, 0, 1], ['pSock', 20.3, 20.8, 98.2, 0, 1], ['pSwim', 41.2, -8.25, 84, 0, -1], ['pDuck', 56.9, -8.25, 84, 0, -1], ['pSock', -69.9, 4.75, -118, -1, 0], ['pWet', -100.1, 4.75, -118, 1, 0], ['pPail', -105, 6.75, 21.4, 0, 1], ['pTwins', 102, -6.3, 49, 1, 0], ['pTwins', 118, -6.3, 49, -1, 0], ['pHoles', 102, -6.3, 55, 1, 0], ['pPlunger', -90, -2.3, -36, 1, 0], ['pWet', -90, -2.3, -40, 1, 0], ['pHugs', 8.6, 11.75, -114, 0, 1], ['pGoats', 74, 7.6, -14, -1, 0], ['pDance', 60, 15.7, -80, 0, 1], ['pThis', 70, 15.7, -80, 0, 1]]) put('poster', x, y, z, { key, n: [nx, 0, nz] });
for (const [key, x] of [['lost', -27.6], ['pFish', -21.5], ['pCone', -15.3], ['pThis', -9.2], ['map', -2.9], ['missing', 2.9], ['pHugs', 9.2], ['pSock', 15], ['fly', 20.6]]) put('poster', x, 1.72, -21.846, { key, n: [0, 0, 1], w: .6, pin: [x, 2.6, -22, 2.4] }); // on the pillars between the shops

// the express goes around and around, past everybody
put('express', 0, 0, 0);

// ---------- the locals. What each of them does is in locals.js ----------
// lap: the corners Gil drives around. board: how far out on it Floatie goes, and where he turns around. gate: where Plunk sends you. cousin: next to the ducks. bumps: what Pail walks into
export const LIVES = { lap: [[-4.8, -14.5], [-4.8, -18.1], [-22.6, -18.1], [-22.6, -14.5]], board: [78.4, 82.2], gate: [1, 0, 31], cousin: [55.6, -9.26, 64.6], bumps: [[-76.7, 24.5], [-105, 17.7], [-84, 34.6], [-96, 34.6], [-87.4, 34.6], [-104.2, 24.5]] };
const local = (who, x, y, z, yaw, more) => things.push({ kind: 'goof', who, at: [x, y + .74, z], yaw, ...more }), S = Math.PI; // S: looking back at the train you came with
local('nub', 4.6, .14, 6.4, S); local('detour', 3.4, 0, 28.6, S); local('hugs', 7.5, 0, 23.4, S / 2); local('lefty', 12.2, 0, -20, S); local('gil', -7, 0, -14.5, -S / 2); local('moe', -35.5, 0, 3.6, 2.38); local('spooks', 24.8, -16, 8.4, -S / 2); local('plunk', -2, -14, 64, 0); local('pete', 110, -8, 45, S); local('floatie', 43.2, -5, 81.6, 0); local('crumbs', 13.4, 19, 103.2, 0); local('pail', -90, 5, 29.4, S);
things.push({ kind: 'sock', who: 'righty', at: [-84.1, 15.24, -123], yaw: S }); put('pin', -84.1, 15.68, -123); // on the line since laundry day
sign(8.5, 0, 25.1, -.7, 'FREE HUGS|BRING BANDAGES', 1.1); sign(5.7, 0, 28.8, -.5, 'DETOUR|IT IS BEHIND YOU', 1.1); sign(-24.6, 0, -13.2, .5, 'FISH CROSSING|AT SPEED', 1.1); sign(-36.2, 0, 1.4, 1.3, 'SUGAR FREE|SINCE NEVER'); sign(-4.8, -14, 67.6, S + .3, 'RETURN FLIGHT|ASK THE PLUNGER', 1.1); sign(10.2, 19, 104.6, S - .4, 'DO NOT FEED|THE BREAD');
freightYard({ box, sign, things, zones, pave, lamp });
nursery({box, put, lamp, sign, zones, things, pave});
things.push(...strays); // (last, so everybody else keeps his place in line)
put('returns', 37.8, 0, 36.5);
platforms(no);
sign(5.55,0,21.3,-.5,'ZIP LINE  →|PAST THE TRAIN',1.5);
const TOP = 36; // as fast as anybody goes out here
// ---------- hoops: fly through every one without touching down ----------
// from: where you leave the wall. v: how you're moving. The hoops sit on the path that makes
const course = (name, from, v, ts, tip) => { const rings = [], n = Math.abs(v[0]) > Math.abs(v[2]) ? [1, 0, 0] : [0, 0, 1], dt = 1 / 120; let c = [...from], w = [...v]; for (let t = 0; rings.length < ts.length; t += dt) { if (t >= ts[rings.length]) rings.push({ c: [...c], n }); w[1] -= T.gravity * dt; const sp = len(w); if (sp > TOP) w = mul(w, TOP / sp); c = add(c, mul(w, dt)); } hoops.push({ name, tip, rings }); };
course('The Long Jump', [15.5, 40.5, -23.6], [0, 0, -35.7], [.34, .68, 1.02, 1.36, 1.66], 'Jump off the Needle into a door, come out of the Fin');
course('Well Done', [-89.9, 27.5, -38], [36, 0, 0], [.3, .6, .9, 1.2, 1.48], 'Fall down the Well until you can not go any faster, then shoot the pale wall');
export const RING = 2.1; // half as wide as the opening

// ---------- little things worth doing ----------
export const CHORES = [['first', 'House guest', 'Bring a lost block home'], ['all', 'Block party', 'Bring all sixteen home'], ['herd', 'Nap time', 'Four goats asleep at once'], ['jump', 'The Long Jump', 'Five hoops off the Needle'], ['well', 'Well Done', 'Five hoops out of the Well'], ['bell', 'Ding', 'Ring the bell with a block'], ['glass', 'Open concept', 'Break all the glass'], ['club', 'On the list', "Get into Tiny's Place"], ['head', 'Hat', 'Stand on the Big Block'], ['pop', 'Party pooper', 'Pop every balloon'], ['fast', 'Escape velocity', 'Go 80 mph'], ['fall', 'Frequent faller', 'Fall off five times'], ['fake', 'Plus one', 'Bring home a fake block'],
  ['ride', 'Fare evasion', 'Ride the express around'], ['tens', 'Perfect tens', 'Make three ducks happy'], ['dry', 'Hung out to dry', 'Up the Car Wash, no doors'], ['dunk', 'Slam dunk', 'A block in the low hoop'], ['sky', 'From downtown', 'A block in the high hoop'], ['kevin', 'Five minutes', 'Take Kevin to work']], GAGS = [ // (one for every goof out there)
  ['dance', 'Dance partner', 'Spin three times with Nub'], ['hug', 'Free hugs', 'Get hugged by a cactus'], ['cone', 'Road work', 'Catch a cone walking'], ['fish', 'Fish out of water', 'Send Gil through a door'], ['pair', 'Sole mates', "Find Lefty's other half"], ['sweet', 'Sweet tooth', 'Five gum bounces in a row'], ['boo', 'Boo', 'Sneak up on a ghost'], ['twang', 'Return flight', 'Let a plunger fling you'], ['swim', 'Swim lesson', 'Get Floatie into the pool'], ['cousin', 'Family reunion', 'Bring the ducks a cousin'], ['simon', 'Simon says', 'Walk Pete off the edge'], ['bucket', 'Bucket list', 'Land on a bucket']], FEATS = [...CHORES, ...GAGS];
export const say = (s, who, mood, b) => { s.events.push({ k: 'say', who, mood, b }); }, feat = (s, id) => { if (s.out.feats.has(id)) return; s.out.feats.add(id); const f = FEATS.find(q => q[0] === id); s.events.push({ k: 'feat', id, name: f[1], what: f[2] }); };
const vol = z => (z.box.max[0] - z.box.min[0]) * (z.box.max[1] - z.box.min[1]) * (z.box.max[2] - z.box.min[2]);
const PLUS = [9.4, .3, -6.6], sit = [0, 1, 0, 0]; // the extra seat, and which way everyone faces
export const lostOnes = s => s.bodies.filter(b => b.it?.lost), homeCount = s => { let n = 0; for (const b of s.bodies) if (b.homed && b.it?.lost) n++; return n; };
for (const z of zones) z.big = vol(z); const CLUB = { min: [56.5, 13, -94.5], max: [73.5, 19, -80.8] };

const NAMES = things.filter(t => t.lost).map(t => t.lost.name), IDS = FEATS.map(f => f[0]);
// walk out. stored: what's been done before. It can be damaged or from another version, so only names we know get a seat
export function begin(s, stored) {
  const w = mendWorld(stored), home = w.home.filter(n => NAMES.includes(n)).slice(0, seats.length);
  s.out = { returns: 0, club:club(w.album), cargo: s.bodies.filter(b => b.it?.cargo), feats: new Set(w.feats.filter(id => IDS.includes(id))), pops: new Set(w.pops.filter(i => i < balloons.length)), best: { ...w.best }, seen: new Set(w.seen), zone: null, run: null, call: 0, bell: 0, chat: 4, phone: 2, rang: false, rings: 0, calls: w.seen.length + w.pops.length + w.falls, was: [...s.p.e], falls: w.falls, ...fresh() };
  for (const b of lostOnes(s)) { const n = home.indexOf(b.it.lost.name), at = w.moved[b.it.lost.name]; if (n < 0) { if (at && !inSolid(at) && castWalls(at, [0, -1, 0], 3)) { b.c = [...at]; b.good = [...at]; } continue; } b.homed = n + 1; b.off = b.nograb = true; b.c = [...seats[n]]; b.q = [...sit]; b.seat = [...b.c]; }
  if (w.plus) { const a = s.actors.find(a => a.kind === 'fake'); if (a) { a.mode = 'home'; a.b.homed = a.b.off = a.b.nograb = true; a.b.c = [...PLUS]; a.b.q = [...sit]; a.b.seat = [...PLUS]; } }
  for (const b of s.out.cargo) if (b.it.mount) b.pin = b.sleep = true;
  settle(s); movein(s); return s;
}
// where you left the ones you've picked up. If you were carrying him when the game closed, he's where you last stood on solid ground
const spots = s => {
  const out = {}, feet = s.p.safe && [s.p.safe[0], s.p.safe[1] - T.eye + .31, s.p.safe[2]];
  for (const b of lostOnes(s)) { if (b.homed || b.ride) continue; const at = b.held ? feet : b.sleep || b.touch ? b.c : b.good; if (at && len(sub(at, b.home)) > 2) out[b.it.lost.name] = at.map(v => Math.round(v * 100) / 100); } return out;
};
export const keep = s => ({ moved: spots(s), album:s.out.club.book, feats: [...s.out.feats], pops: [...s.out.pops], best: s.out.best, seen: [...s.out.seen], falls: s.out.falls, home: lostOnes(s).filter(b => b.homed || b.ride).sort((a, b) => (a.homed || a.ride.n) - (b.homed || b.ride.n)).map(b => b.it.lost.name), plus: s.actors.some(a => a.mode === 'home') });
// everybody lights up. The four closest ones shout back
export const call = s => { if (s.out.call > 0) return false; s.out.call = 7.5; s.events.push({ k: 'whistle' }); lostOnes(s).filter(b => !b.homed && !b.held && !b.ride).sort((a, b) => len(sub(a.c, s.p.e)) - len(sub(b.c, s.p.e))).slice(0, 4).forEach((b, i) => { b.shout = .5 + i * .45; }); return true; };

// does this shot pass through a balloon on its way?
function shot(s, f, o, d, far) {
  duckShot(s, o, d, far); pokes(s, o, d, far);
  let best = null; balloons.forEach((c, i) => { if (s.out.pops.has(i)) return; const v = sub(c, o), t = dot(v, d); if (t < 0 || t > far) return; const miss = len(sub(v, mul(d, t))); if (miss < .85 + t * .012 && (!best || t < best.t)) best = { t, i, c }; }); // the farther away, the more forgiving
  if (best) { f.pop = best.i; f.to = best.c; f.T = Math.min(.5, .05 + best.t / 160); }
}
function pop(s, f) { if (s.out.pops.has(f.pop)) return; s.out.pops.add(f.pop); s.events.push({ k: 'pop', i: f.pop, at: balloons[f.pop], n: s.out.pops.size }); if (s.out.pops.size === balloons.length) feat(s, 'pop'); }

const isOpen = c => !c.green || c.gone;
function tick(s, dt) {
  const o = s.out, p = s.p; if (!o) return; o.call = Math.max(0, o.call - dt); o.bell -= dt; const was = o.was; o.was = [p.e[0],p.e[1],p.e[2]];
  // lost blocks: shout when called, and hop to a seat once they're on the plaza
  for (let i = 0; i < s.bodies.length; i++) {
    const b = s.bodies[i], L = b.it?.lost, F = b.name === 'fake'; if (!L && !F) continue; if (b.shout > 0 && (b.shout -= dt) <= 0) s.events.push({ k: 'here', b });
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
  // the phone booth rings while you're around, five times and then it takes a break. Walk up to it and somebody has something to tell you
  o.phone -= dt; const d = Math.hypot(p.e[0] - PHONE[0], p.e[2] - PHONE[2]), here = Math.abs(p.e[1] - T.eye - PHONE[1]) < 1.4;
  if (o.rang && here && d < 1.4) { o.rang = false; o.phone = 40; s.events.push({ k: 'say', who: 'phone', mood: 'hello', n: o.calls++, b: { c: [PHONE[0], PHONE[1] + 2.2, PHONE[2]] } }); }
  else if (o.phone <= 0) { o.rang = d < EARSHOT && Math.abs(p.e[1] - PHONE[1]) < 12; o.rings = o.rang ? o.rings + 1 : 0; o.phone = o.rings === 5 ? 32 : 3.8; if (o.rings === 5) o.rings = 0; if (o.rang) s.events.push({ k: 'ring', v: 1 - d / EARSHOT }); }
  let z = null; if (!s.on) for (const q of zones) if ((!z || q.big < z.big) && inside(p.e, q.box)) z = q; // the smallest place you're in
  if (z && z.name !== o.zone && (p.ground || z.name === 'The Well')) { o.zone = z.name; const first = !o.seen.has(z.name); o.seen.add(z.name); s.events.push({ k: 'zone', name: z.name, first }); if (z.name === 'The Big Block' && p.e[1] > BIG.c[1] + .29 * BIG.S) { feat(s, 'head'); s.events.push({ k: 'say', who: 'big', mood: 'head' }); } }
  if (inside(p.e, CLUB)) feat(s, 'club'); if (len(p.v) > 35.4) feat(s, 'fast');
  if (s.falls > (o.f0 || 0)) { o.f0 = s.falls; if (++o.falls >= 5) feat(s, 'fall'); }
  tend(s); returns(s, dt); play(s, dt); mingle(s, dt); stuntTick(s, dt); // what goes on at the newer places, and what the locals are up to
  let naps = 0; for (const a of s.actors) if (a.kind === 'goat' && a.mode === 'out') naps++; if (naps >= 4) feat(s, 'herd'); if (!o.feats.has('glass') && crack.every(isOpen)) feat(s, 'glass');
}

export const WORLD = {
  name: 'Outside', cross, toss, arrived, wide: true, solids, solid: nop, props, hot, pads: [], jelly, crack, glass, saws, things, zones, balloons, hoops, seats, signs, marks, skins, lit, rugs: [], tick, shot, pop, carry, pace: s => speedOf(s.on.i, s.time),
  plaza: PLAZA, start: [0, 0, 32, 0], sky: 62, void: FLOOR, range: 330, top: TOP, faint: 16, back: [], look: { wall: 0x0b1022, floor: 0x7cc79a, ceiling: 0x7d74ad },
  // falling forever in the Well: time slows a little where you can see out
  peek: { min: [-83, -5, -41], max: [-77, 20, -35] }
};
