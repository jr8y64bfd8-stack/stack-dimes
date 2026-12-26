// Every room in the game. A room is open air cut out of one solid lump, plus a few things put back in.
// Sizes are in meters. x is left to right, y is up, z runs from the far wall (minus) to where you start (plus).
import { carve } from './sim.js';
const box = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1] });
// hall: the train out. No door goes on it, and none on pads, glass, gum or machines either. lobby: a corridor in front of it, same rule.
// steel: whatever is in one of these is steel plate, so no door goes on it. range: how far a shot carries, if it's more than 60 m. nosy: places Doris has something to say about (pa.js)
// drop: you start this many meters up and fall in. chute: the shaft you come down. No doors in there either. jelly: gum. to, up: the spot it throws you at, and how high over it
// bangs: broken machines. They work again once something slams into them. Every pad and every machine has to be on before the train opens
// raised strips: a portal needs a flat spot 1.2 wide and 2 tall, so strips a meter apart leave nowhere for one
const stripsZ = (x, side, y0, y1, zs) => zs.map(z => side > 0 ? box(x - .25, y0, z, x, y1, z + .25) : box(x, y0, z, x + .25, y1, z + .25)); // on a side wall
const stripsX = (z, y0, y1, xs) => xs.map(x => box(x, y0, z, x + .25, y1, z + .25)); // on the far wall
const beams = (x0, x1, y, zs) => zs.map(z => box(x0, y - .3, z, x1, y, z + .25)); // across the ceiling

// long rails for the big flying rooms: two rails less than 2 m apart leave nowhere for an upright portal.
// slip: too narrow to stand on, you slide off that way. (They used to be a footpath all the way over the hot floor)
const railsZ = (x, side, z0, z1, ys) => ys.map(y => ({ ...(side > 0 ? box(x - .2, y, z0, x, y + .25, z1) : box(x, y, z0, x + .2, y + .25, z1)), slip: [0, -side] })); // on a side wall
const railsX = (z, side, x0, x1, ys) => ys.map(y => ({ ...(side > 0 ? box(x0, y, z - .2, x1, y + .25, z) : box(x0, y, z, x1, y + .25, z + .2)), slip: [2, -side] })); // on an end wall
const roofZ = (y, z0, z1, xs) => xs.map(x => box(x, y - .25, z0, x + .25, y, z1)); // under a ceiling
const EIGHT = [-3.05, -1.75, -.45, .85, 2.15, 3.2]; // enough of them for an 8 m wide ceiling
// strips spaced by themselves, so no flat spot is left between a and b
const every = (a, b) => { const out = []; for (let v = a + .5; v < b - .3; v += 1.1) out.push(+v.toFixed(2)); return out; };
const wallX = (z, face, x0, x1, y0, y1) => every(x0, x1).map(x => box(x, y0, face > 0 ? z : z - .25, x + .25, y1, face > 0 ? z + .25 : z)); // on a wall you see looking along z. face: which way the wall looks
const wallZ = (x, face, z0, z1, y0, y1) => every(z0, z1).map(z => box(face > 0 ? x : x - .25, y0, z, face > 0 ? x + .25 : x, y1, z + .25)); // on a side wall
const roof = (y, x0, x1, z0, z1) => every(z0, z1).map(z => box(x0, y - .25, z, x1, y, z + .25)); // under a ceiling
const ridges = (y, x0, x1, z0, z1) => every(z0, z1).map(z => box(x0, y, z, x1, y + .2, z + .25)); // on a floor

// stairs along x, from the floor at y0 up to y1. Every step is low enough to just walk up
const stairsX = (x0, x1, z0, z1, y0, y1) => { const n = Math.ceil((y1 - y0) / .3), w = (x1 - x0) / n, h = (y1 - y0) / n; return Array.from({ length: n }, (_, i) => box(+(x0 + i * w).toFixed(3), y0, z0, +(x0 + (i + 1) * w).toFixed(3), +(y0 + (i + 1) * h).toFixed(3), z1)); };
const stairsZ = (x0, x1, z0, z1, y0, y1) => { const n = Math.ceil((y1 - y0) / .3), w = (z1 - z0) / n, h = (y1 - y0) / n; return Array.from({ length: n }, (_, i) => box(x0, y0, +Math.min(z0 + i * w, z0 + (i + 1) * w).toFixed(3), x1, +(y0 + (i + 1) * h).toFixed(3), +Math.max(z0 + i * w, z0 + (i + 1) * w).toFixed(3))); }; // the same along z, going from z0 to z1

// thick glass, in m/s straight into the pane. A standing throw is 9.5, a running one 14, one fall from a high ceiling 18.
// So nobody gets through by hand: it takes falling twice, or Flop with a full swing (25)
export const THICK = 21;
const pane = (...b) => ({ ...box(...b), need: THICK });

// something that's there, but its stop draws it (stops.js): you can't walk through it and no door goes behind it
const ghost = (...b) => ({ ...box(...b), ghost: true });
// things you go right through if you come in fast enough, in m/s straight in. Paper keeps a hole in your shape. A sheet lies across a shaft. Boxes just fly
const paper = (need, ...b) => ({ ...box(...b), kind: 'paper', need }), sheet = (word, ...b) => ({ ...box(...b), kind: 'sheet', need: 2, word }), boxes = (...b) => ({ ...box(...b), kind: 'boxes', need: 3.2 });

export const LEVELS = [
  { name: 'Mind the gap', who: null, teach: 'Doors', drop: 10, range: 110,
    start: [0, 0, 3.4, 0], look: { wall: 0x8fcabf, floor: 0x5f9a97, ceiling: 0xc4e6dc },
    // 44 m of platform on both sides of the tracks, with a low ceiling. Over the tracks it's open all the way up. A gallery on top of each platform, stairs to the near one, and a tunnel at both ends
    air: [box(-22, 0, 1.2, 22, 5, 9), box(-22, -4, -6, 22, 10, 0), box(-22, 0, 0, 22, 10, 1.2), box(-22, 0, -7.2, 22, 10, -6), box(-22, 0, -11, 22, 5, -7.2), box(-1, 0, -14, 1, 2.6, -11),
      box(-22, 5.6, 1.2, -1.4, 8.6, 5.2), box(1.4, 5.6, 1.2, 22, 8.6, 5.2), box(-3.2, 5.6, 4.6, 3.2, 8.6, 6.6), box(12.5, 5, 7.2, 22, 8.6, 9), box(18.8, 5.6, 5.2, 22, 8.6, 7.2), box(-22, 5.6, -11, 22, 8.6, -7.2),
      box(22, -4, -5.4, 84, .8, -.6), box(-84, -4, -5.4, -22, .8, -.6), box(-52, 0, 4, -22, 3.2, 7.4)], chute: box(-.8, 5, 2.6, .8, 15, 4.2),
    hall: box(-1, 0, -14, 1, 2.6, -11), goal: box(-1, 0, -14, 1, 2.6, -12.3),
    add: [ghost(1.5, 0, -11, 3.5, .5, -10.48), ghost(2, .5, -11, 2.7, 1.5, -10.5), // a bench, and somebody on it
      ghost(-11.2, 0, 8.44, -9.2, .5, 9), ghost(-19, 0, 8.44, -17, .5, 9), ghost(-18.2, 0, -11, -16.2, .5, -10.44), ghost(15.4, 0, -11, 17.4, .5, -10.44), ghost(7.1, 0, 7.7, 9.7, 2.6, 9), // more benches, and a shop
      box(-4.5, 0, .9, -4, 3, 3.5), box(4, 0, 1.7, 4.5, 3, 4.3), // two walls that stand by themselves, close enough to paint on
      ...[-18.7, -14.3, -9.9, -5.5, 5.5, 9.9, 14.3, 18.7].flatMap(x => [box(x - .35, 0, 1.2, x + .35, 8.6, 1.9), box(x - .35, 0, -7.9, x + .35, 8.6, -7.2)]), ...stairsX(12.5, 18.8, 7.2, 9, 0, 5.6)],
    bars: [box(-22, 5.6, 1.22, -1.4, 6.6, 1.28), box(1.4, 5.6, 1.22, 22, 6.6, 1.28), box(-22, 5.6, -7.28, 22, 6.6, -7.22), box(30, -4, -5.4, 30.08, .8, -.6), box(-30.08, -4, -5.4, -30, .8, -.6), box(-26.08, 0, 4, -26, 3.2, 7.4)],
    nosy: { up: box(-22, 5.6, 1.2, 22, 8.6, 9), over: box(-22, 5.6, -11, 22, 8.6, -7.2), track: [box(8, -4, -6, 22, -1, 0), box(-22, -4, -6, -8, -1, 0)], tunnel: [box(22, -4, -5.4, 30, .8, -.6), box(-30, -4, -5.4, -22, .8, -.6)], end: [box(74, -4, -5.4, 84, .8, -.6), box(-84, -4, -5.4, -74, .8, -.6)], gate: [box(30, -4, -5.4, 74, .8, -.6), box(-74, -4, -5.4, -30, .8, -.6)], hall: box(-52, 0, 4, -22, 3.2, 7.4) },
    say: ['Spray a door on the wall over there', 'Now one on a wall near you', 'Walk in one, come out the other'],
    hints: ['The gap is too wide to jump. You have a better way across.', 'Paint one door on a wall on the far side.', 'Paint the other on any wall beside you, then walk in.'] },

  { name: 'Look up', who: null, teach: 'Floors and ceilings',
    start: [0, 0, 12, 0], look: { wall: 0xe9b98c, floor: 0xb87f5c, ceiling: 0xf7dcc0 },
    // the whole station got put in upside down, so the platform is on the ceiling, with a track on both sides and a train on one of them. The shelf runs along three walls. Two hallways lead off under it
    air: [box(-20, 0, -2.5, 20, 8, 20), box(-20, 4.5, -6, 20, 8, -2.5), box(-1, 4.5, -9, 1, 7.1, -6), box(-14.2, 8, -2.5, -9.8, 9.8, 20), box(9.8, 8, -2.5, 14.2, 9.8, 20), box(-7.6, 0, -40, -4.4, 3, -2.5), box(4.4, 0, -40, 7.6, 3, -2.5)],
    add: [...stripsX(-6, 4.5, 8, [-4.25, -3, -1.9, 1.65, 2.75, 4]), box(-20, 4, -2.5, -16.5, 4.5, 20), box(16.5, 4, -2.5, 20, 4.5, 20), ...[-16.8, 16.8].flatMap(x => [2.5, 7.5, 12.5, 17.5].map(z => box(x - .3, 0, z - .3, x + .3, 8, z + .3))), ...[-8.8, 8.8].flatMap(x => [4, 9.5, 15].map(z => box(x - .35, 0, z - .35, x + .35, 8, z + .35))),
      ghost(-3.7, 6.3, 5.8, -1.5, 8, 6.8), ghost(-13.5, 5.7, -2.4, -10.5, 9.8, 19.9), ghost(4.6, 5.4, 14.6, 7.2, 8, 16), ghost(-12.9, 0, 15.1, -11.1, .5, 16.9), ...[[-4.4, 7], [4.4, 4.4], [-12, 8.4], [12, 6.6], [-5, 15.6], [4.6, 11.4], [-12.4, 1.4], [12.4, 14]].map(([x, z]) => ghost(x - .8, 0, z - .12, x + .8, 1, z + .12))], // somebody on a bench, upside down. A train. A shop. A fan, and lamps that hang up from the floor
    steel: [box(-20.1, 4.6, -6.1, 20.1, 7.9, -2.4), box(-20.1, 4.6, -2.4, -19.9, 7.9, 20.1), box(19.9, 4.6, -2.4, 20.1, 7.9, 20.1), box(-14.3, 8.1, -2.6, -9.7, 9.9, 20.1), box(9.7, 8.1, -2.6, 14.3, 9.9, 20.1)],
    bars: [box(-16.58, 4.5, -2.5, -16.5, 5.5, 20), box(16.5, 4.5, -2.5, 16.58, 5.5, 20), box(-16.5, 4.5, -2.6, -5, 5.5, -2.52), box(5, 4.5, -2.6, 16.5, 5.5, -2.52), box(-7.6, 0, -7.08, -4.4, 3, -7), box(4.4, 0, -7.08, 7.6, 3, -7)],
    hall: box(-1, 4.5, -9, 1, 7.1, -6), goal: box(-1, 4.5, -9, 1, 7.1, -7.3),
    nosy: { side: [box(-20, 4.5, 2, -16.5, 8, 20), box(16.5, 4.5, 2, 20, 8, 20)], hall: box(-7.6, 0, -7, -4.4, 3, -2.5), other: box(4.4, 0, -7, 7.6, 3, -2.5), back: box(-20, 0, 16, 20, 4, 20) },
    say: ['The way out is up there', 'Doors fit on floors and ceilings too'],
    hints: ['Those raised strips leave no flat spot for a door. What else is up there?', 'The ceiling above the shelf is flat.', 'One on the ceiling above the shelf, one on the floor by you. Step in and fall up.'] },

  { name: 'Fall fast', who: null, teach: 'Speed', range: 110,
    start: [0, 0, 3.6, 0], look: { wall: 0x9db4dd, floor: 0x6b7fb3, ceiling: 0xcfdcf5 },
    // a pit as wide as a street, three billboards on the other side of it, and nothing but air over it. A waiting room at both ends of your side, and at the bottom the deep line, with a tunnel each way
    air: [box(-15, 0, 2, 15, 10, 5), box(-15, -16, -4, 15, 19, 2), box(-15, 3, -9, 15, 10, -4), box(-1, 3, -12, 1, 5.6, -9), box(15, 0, -3, 32, 5.1, 5), box(-32, 0, -3, -15, 5.1, 5), box(32, 0, -.4, 64, 3.2, 3), box(-64, 0, -.4, -32, 3.2, 3), box(15, -16, -3.4, 76, -11.4, 1.4), box(-76, -16, -3.4, -15, -11.4, 1.4)],
    add: [box(-5.2, 3, -4.6, -4.6, 10, -3.86), box(4.6, 3, -4.6, 5.2, 10, -3.86), ghost(5.6, 3, -8.4, 6.45, 4.35, -5.6), // three judges at a table
      ...[-27.5, -21.5, 21.5, 27.5].map(x => box(x - .35, 0, .65, x + .35, 5.1, 1.35)), ghost(18.6, -16, -2.45, 32.6, -11.9, .45), ghost(22.9, 0, 3.7, 25.7, 2.6, 5), ghost(-25.6, 0, 4.44, -23.6, .5, 5), ghost(-20.4, 0, 4.44, -18.4, .5, 5), ghost(17.2, 0, -3, 19.2, .5, -2.44)], // columns, a train that isn't leaving, a shop, benches
    steel: [box(-15.1, 3.1, -9.1, 15.1, 10.1, -4.15), box(-15.1, 10.1, -4.1, 15.1, 19.1, 2.1)],
    bars: [box(34, 0, -.4, 34.08, 3.2, 3), box(-34.08, 0, -.4, -34, 3.2, 3), box(-23.08, -16, -3.4, -23, -11.4, 1.4)],
    crack: [paper(6, -4.6, 3, -4.1, 4.6, 10, -4.04), { ...paper(6, -15, 3, -4.1, -5.2, 10, -4.04), art: 'ad2' }, { ...paper(6, 5.2, 3, -4.1, 15, 10, -4.04), art: 'ad4' }], hall: box(-1, 3, -12, 1, 5.6, -9), goal: box(-1, 3, -12, 1, 5.6, -10.3),
    nosy: { wait: box(-32, 0, -3, -17, 5.1, 5), shop: box(17, 0, -3, 32, 5.1, 5), down: [box(12, -16, -4, 20, -11, 2), box(-23, -16, -4, -12, -11, 2)], gate: box(-76, -16, -3.4, -23.2, -11.4, 1.4) },
    say: ['Too far and too high to walk', 'You keep your speed through a door'],
    hints: ['The faster you go in, the faster you come out.', 'It is a long way down. What if there was a door at the bottom?', 'Stand at the edge and look straight down: one goes at the bottom of the pit. The other as high as you can on the wall behind you. Then jump in.'] },

  { name: 'Heavy lifting', who: null, teach: 'The block and glass', range: 90,
    start: [-1.5, 0, 8, 0], look: { wall: 0xb9a3d8, floor: 0x8069ad, ceiling: 0xe2d6f3 },
    // the luggage hall. The scale stands behind glass on the right, the way out is on the left. A train on the far right that isn't yours, a belt that goes around, and shelves full of what nobody picked up
    air: [box(-20, 0, -6, 14, 11, 16), box(-6.5, 0, -9, -4.5, 2.6, -6), box(14, -1.1, -14, 17.6, 4, 24), box(14, 4, -6, 17.6, 11, 16), box(-54, 0, 11, -20, 3.2, 14.4)],
    add: [box(7, 0, -6, 7.35, 4.6, -.85), ...[[-10.4, -1], [-10.4, 13.4], [10, 2.4], [10, 10.4]].map(([x, z]) => box(x - .35, 0, z - .35, x + .35, 11, z + .35)),
      ghost(14.15, -1.1, -9.1, 17.05, 3.2, 19.1), ghost(-16.4, 0, 5.4, -7.6, 1.3, 9.4), ghost(-20, 0, -5.4, -18.7, 5.2, -.6), ghost(-20, 0, .2, -18.7, 5.2, 5), ghost(-15.6, 0, -6, -10.8, 5.2, -4.7), ghost(1.6, 0, 14.7, 4.2, 2.6, 16), ghost(-5.4, 0, 15.44, -3.4, .5, 16)],
    bars: [box(-22.08, 0, 11, -22, 3.2, 14.4)], bangs: [{ ...box(-2.2, 0, -6, -.8, 2.1, -5.1), n: [0, 0, 1], need: 3.2, gives: true, out: [-1.5, .5, -4.5], look: 'vend' }],
    glass: [box(2, 0, -6, 2.15, 4.6, -1), box(2, 0, -1, 7, 4.6, -.85)],
    pads: [box(3.7, 0, -4.6, 5.7, .08, -2.6)], door: box(-6.5, 0, -6.5, -4.5, 2.6, -6.25), hall: box(-6.5, 0, -9, -4.5, 2.6, -6), goal: box(-6.5, 0, -9, -4.5, 2.6, -7.3),
    things: [{ kind: 'block', at: [-1.5, .9, -5.55], inside: 0 }],
    nosy: { belt: box(-18, 0, 4, -6.6, 5, 11), train: box(11.4, 0, -6, 14, 5, 16), shelf: [box(-20, 0, -6, -16, 5, 4), box(-16, 0, -4.7, -10.8, 5, -2.4)], hall: box(-22, 0, 11, -20, 3, 14.4) },
    say: ['He is stuck in the machine. Run into it', 'The pad opens the train. He is heavy enough'],
    hints: ['The machine wants a bump. A run-up does it.', 'Glass stops you, the block and your paint, but it does not reach the ceiling.', 'One door on the ceiling over the pad, one on the floor by you. Then pick him up and drop him in.'] },

  { name: 'Boing', who: null, teach: 'Gum', drop: 22, range: 80,
    start: [1.6, .55, 1.6, 0], look: { wall: 0xf0c987, floor: 0xb98a4b, ceiling: 0xfbe8c6 },
    // the escalator hall, but both escalators stop halfway up. Gum does the rest
    air: [box(-16, 0, -4, 16, 14, 14), box(-16, 7, -7.4, 16, 14, -4), box(-1, 7, -10.4, 1, 9.6, -7.4), box(16, 7, -7.4, 48, 10.2, -4.2), box(-48, 7, -7.4, -16, 10.2, -4.2), box(-48, 0, 9.4, -16, 3.2, 12.8)], chute: box(.7, 14, .7, 2.5, 25, 2.5),
    add: [...[-9.4, 9.4].flatMap(x => [...stairsZ(x - 1.1, x + 1.1, 8, 2.5, 0, 3.19), box(x - 1.1, 5.9, -4, x + 1.1, 6.98, -3.1), ...[0, 1, 2, 3, 4].flatMap(i => [-1, 1].map(s => ghost(x + s * 1.2 - .1, 0, 8 - (i + 1) * 1.1, x + s * 1.2 + .1, .6 + (i + 1) * .638, 8 - i * 1.1)))]),
      ...[[-13.4, .6], [13.4, .6], [-5.6, 10], [5.6, 10]].map(([x, z]) => box(x - .35, 0, z - .35, x + .35, 14, z + .35)), ghost(-14.8, 0, 5.2, -11.6, 5.6, 8.4), ghost(11.6, 0, 11.3, 14.2, 2.6, 12.6), ghost(-1, 0, 13.44, 1, .5, 14), ...[-6.9, 6.9].map(x => ghost(x - .7, 0, 8.6, x + .7, 1.9, 8.86))], // steps, and the sides of them. Columns, the machine the gum came out of, a shop, a bench, two signs
    steel: [box(-16.1, 7.1, -7.5, 16.1, 13.9, -4), box(-16.1, 2.2, -4.1, 16.1, 6.9, -3.9), box(-16.1, 3.4, -4, -15.9, 14.1, 14.1), box(15.9, 3.4, -4, 16.1, 14.1, 14.1), box(-16.1, 3.4, 13.9, 16.1, 14.1, 14.1), box(-16.1, 13.9, -7.5, 16.1, 14.1, .05)],
    bars: [box(-16, 7, -4.1, -5, 8, -4.02), box(5, 7, -4.1, 16, 8, -4.02), box(19, 7, -7.4, 19.08, 10.2, -4.2), box(-19.08, 7, -7.4, -19, 10.2, -4.2), box(-18.08, 0, 9.4, -18, 3.2, 12.8)],
    jelly: [{ ...box(-2.5, 0, -.5, 2.5, .55, 4.5), most: 19.6 }], bangs: [{ ...box(-1.6, 7.7, -4.2, 1.6, 9.8, -4), n: [0, 0, 1], need: 3, hits: 2, soft: true, look: 'board' }], // (it hangs right over the edge on purpose. Whoever gets in over the top and fixes it from behind goes through it, and down)
    door: box(-1, 7, -7.9, 1, 9.6, -7.65), hall: box(-1, 7, -10.4, 1, 9.6, -7.4), goal: box(-1, 7, -10.4, 1, 9.6, -8.7),
    nosy: { stairs: [box(-10.5, 2.2, 2, -8.3, 6, 5.4), box(8.3, 2.2, 2, 10.5, 6, 5.4)], machine: box(-16, 0, 3.6, -10.6, 5, 10), hall: box(-18, 0, 9.4, -15.4, 3.2, 12.8), up: [box(10, 7, -7.4, 19, 10, -4.1), box(-19, 7, -7.4, -10, 10, -4.1)] },
    say: ['Gum gives back what you put in', 'The board up there is broken. It wants a hit. Maybe two'],
    hints: ['A little hop gets you a little bounce. A big fall gets you a big one.', 'Where is the highest flat spot over the gum?', 'One door on the ceiling over the gum, one on the floor next to it. Step in, and on the way up steer into the broken board. It takes two hits.'] },

  { name: 'Gertie', who: 'goat', teach: 'She faints',
    start: [-2, 0, 5, 0], look: { wall: 0xa9cf8e, floor: 0x6f9c5c, ceiling: 0xdcefcf },
    air: [box(-7, 0, -6, 7, 6.5, 6), box(3, 2.5, -9.6, 5, 5.1, -6)], add: [box(1, 0, -6, 7, 2.5, -3)],
    pads: [box(-4, 0, -1, -2.2, .08, .8), box(4, 0, 1.6, 5.4, .08, 3)], door: box(3, 2.5, -6.5, 5, 5.1, -6.25), hall: box(3, 2.5, -9.6, 5, 5.1, -6), goal: box(3, 2.5, -9.6, 5, 5.1, -8),
    things: [{ kind: 'goat', at: [-1.5, .51, -4.4], yaw: Math.PI }, { kind: 'block', at: [.5, .31, 4.6] }],
    say: ['Two pads. One block. One goat'],
    hints: ['Goats are heavy.', 'Doors scare her. Open one close by and she drops, stiff, for ten seconds.', 'Block on one pad, one door up by the way out. Then get her onto the other pad and open the second door right beside her. Jump in before she wakes up.'] },

  { name: 'Duchess', who: 'cat', teach: 'She will not leave it alone',
    start: [-1.5, 0, 5, 0], look: { wall: 0xe5a1a8, floor: 0xb06a78, ceiling: 0xf8d9db },
    air: [box(-6, 0, -6, 6, 6, 6), box(-1, 0, -9, 1, 2.6, -6)], add: [box(-5.6, 0, -5.4, -3.6, 3.2, -3.4), box(4.4, 0, -2.4, 6, .9, -.8)],
    pads: [box(2.2, 0, .8, 3.6, .08, 2.2), box(-4.4, 0, .8, -3, .08, 2.2)], door: box(-1, 0, -6.5, 1, 2.6, -6.25), hall: box(-1, 0, -9, 1, 2.6, -6), goal: box(-1, 0, -9, 1, 2.6, -7.3),
    things: [{ kind: 'block', at: [-1, .31, 2.6] }, { kind: 'cat', at: [5.2, 1.22, -1.6], yaw: 2.4 }, { kind: 'carton', at: [-4.6, 3.47, -4.4] }],
    say: ['Two pads and only one block. And a cat'],
    hints: ['She cannot stand a block sitting on a pad.', 'There is one thing no cat can resist. Look up.', 'Cats weigh something too. Put the empty box on a pad and let her find it. Then the block is safe on the other one.'] },

  { name: 'Flop', who: 'flop', teach: 'Sideways can be up',
    start: [-3.5, 0, 4.6, -.9], look: { wall: 0x86c5d8, floor: 0x4f8ca3, ceiling: 0xc8e8f1 },
    air: [box(-6, 0, -3.5, 6, 9, 6), box(-6, 5.6, -6, 6, 9, -3.5), box(-1, 5.6, -9, 1, 8.2, -6)], solid: [box(4.1, 0, 4.85, 6, 1.02, 6)],
    add: [...stripsX(-6, 5.6, 9, [-5.2, -4.1, -3, -1.9, 1.65, 2.75, 3.85, 4.95]), ...stripsX(-3.5, 2.2, 5.6, [-5.2, -4.1, -3, -1.9, -.8, .3, 1.4, 2.5, 3.6, 4.7]), ...stripsX(5.75, 2.2, 9, [-5.2, -4.1, -3, -1.9, -.8, .3, 1.4, 2.5, 3.6, 4.7]), ...stripsZ(-6, -1, 2.2, 9, [-5.1, -4, -2.9, -1.8, -.7, .4, 1.5, 2.6, 3.7, 4.8]), ...stripsZ(6, 1, 2.2, 9, [-5.1, -4, -2.9, -1.8, -.7, .4, 1.5, 2.6, 3.7, 4.8]), ...beams(-6, 6, 9, [-5.2, -4.1, -3, -1.9, -.8, .3, 1.4, 2.5, 3.6, 4.7])],
    crack: [paper(3, -6, 5.6, -3.62, 6, 9, -3.56)], hall: box(-1, 5.6, -9, 1, 8.2, -6), goal: box(-1, 5.6, -9, 1, 8.2, -7.3), things: [{ kind: 'flop', at: [3, 0, 1.4] }],
    say: ['Nothing high to fall from. Just him'],
    hints: ['Flop hits hard, and always straight away from himself.', 'You keep your speed through a door, but it points a new way when you come out.', 'One on the low wall beside Flop, one on the floor under the ledge. Stand between Flop and the wall, and let him slap you in.'] },

  { name: 'Tiny', who: 'tiny', teach: 'He slides',
    start: [-3.6, 0, 4.4, -.3], look: { wall: 0x9fb2c9, floor: 0x5e7391, ceiling: 0xd6e0ec },
    air: [box(-6, 0, -6, 6, 6.5, 6), box(-1, 0, -9, 1, 2.6, -6)], glass: [box(2.4, 0, .6, 2.55, 4, 6), box(2.4, 0, .45, 6, 4, .6)],
    pads: [{ ...box(3.2, 0, 2.2, 5.4, .08, 4.6), need: 4 }], door: box(-1, 0, -6.5, 1, 2.6, -6.25), hall: box(-1, 0, -9, 1, 2.6, -6), goal: box(-1, 0, -9, 1, 2.6, -7.3),
    things: [{ kind: 'tiny', at: [0, .86, -4.6], yaw: Math.PI }, { kind: 'block', at: [-4.6, .31, 1] }],
    say: ['That pad wants something really heavy'],
    hints: ['The block is not enough. Neither are you. Who in here is?', 'He will not move for you. The floor under him is another matter.', 'One door on the ceiling over the big pad, one on the floor right under Tiny. Then hurry: he gets up after twelve seconds.'] },

  { name: 'Everyone at once', who: 'all', faint: 16, teach: 'Good luck',
    start: [-5, 0, 6, -.3], look: { wall: 0xc9a0c9, floor: 0x7d5a86, ceiling: 0xecd9ec },
    air: [box(-7, 0, -3.5, 7, 9, 7), box(-7, 5.6, -6, 7, 9, -3.5), box(-1, 5.6, -9.4, 1, 8.2, -6)],
    add: [...stripsX(-6, 5.6, 9, [-6.3, -5.2, -4.1, -3, -1.9, 1.65, 2.75, 3.85, 4.95, 6.05]), ...stripsX(-3.5, 2.2, 5.6, [-6.3, -5.2, -4.1, -3, -1.9, -.8, .3, 1.4, 2.5, 3.6, 4.7, 5.8]), ...stripsX(6.75, 2.2, 9, [-6.3, -5.2, -4.1, -3, -1.9, -.8, .3, 1.4, 2.5, 3.6, 4.7, 5.8]), ...stripsZ(-7, -1, 2.2, 9, [-5.1, -4, -2.9, -1.8, -.7, .4, 1.5, 2.6, 3.7, 4.8, 5.9]), ...stripsZ(7, 1, 2.2, 9, [-5.1, -4, -2.9, -1.8, -.7, .4, 1.5, 2.6, 3.7, 4.8, 5.9]), ...beams(-7, 7, 9, [-5.2, -4.1, -3, -1.9, -.8, .3, 1.4, 2.5, 3.6, 4.7, 5.8])],
    solid: [box(-6.8, 5.6, -6, -3.9, 7, -5.1)], pads: [box(-5.4, 0, 1.6, -4, .08, 3), box(-1.2, 0, -.5, .6, .08, 1.3)], door: box(-1, 5.6, -6.5, 1, 8.2, -6.25), hall: box(-1, 5.6, -9.4, 1, 8.2, -6), goal: box(-1, 5.6, -9.4, 1, 8.2, -7.8),
    things: [{ kind: 'flop', at: [4, 0, 3] }, { kind: 'goat', at: [2.5, .51, -1.8], yaw: 1 }, { kind: 'carton', at: [-2.6, .28, 4.6] }, { kind: 'cat', at: [-6, .32, -2], yaw: 3 }],
    say: ['Everything you have learned, all at once'],
    hints: ['Count what you have: a cat, a goat, a box, and Flop.', 'Duchess can hold one pad all day. Gertie can hold the other for sixteen seconds. She is a lot more scared in here.', 'A door on the low wall by Flop first. Lure Gertie onto the pad under the ledge, and open the second one on the floor right beside her. That faints her and it is your way up. Now run to Flop.'] },

  // ---------- flying: these floors are hot, so every landing has to be a portal ----------
  { name: 'Hot floor', who: null, teach: 'Shoot in mid-air', fly: true,
    start: [0, 3, 1.2, 0], look: { wall: 0xa4cbe6, floor: 0x7fa6c4, ceiling: 0xdcedf8 },
    air: [box(-4, 0, -24, 4, 12, 3), box(-1, 3, -27, 1, 5.6, -24)], solid: [box(-3.6, 3, .1, -2.85, 4.5, .85)], hot: [box(-4, -.1, -13, 4, .3, 0)], rugs: [box(-4, 3, -24, 4, 3.06, -13.05)], paint: [box(-4, 3, 2.9, 4, 12, 3.1)], crack: [paper(5, -4, 3, -13.2, 4, 12, -13.14)],
    add: [box(-4, 0, 0, 4, 3, 3), box(-4, 0, -24, 4, 3, -13), ...railsZ(-4, -1, -24, 3, [1.6, 3.75, 5.9, 8.05, 10.2]), ...railsZ(4, 1, -24, 3, [1.6, 3.75, 5.9, 8.05, 10.2]), ...roofZ(12, -24, 3, EIGHT), ...railsX(-24, -1, -4, -1, [4.6]), ...railsX(-24, -1, 1, 4, [4.6]), ...railsX(-24, -1, -4, 4, [5.7, 7.85, 10])],
    hall: box(-1, 3, -27, 1, 5.6, -24), goal: box(-1, 3, -27, 1, 5.6, -25.2),
    say: ['That floor is hot. Doors can go on it. You can not', 'Time slows down while you fly', 'Watch for the marker. That is where you come down'],
    hints: ['The pale wall behind you is your launch wall. Put one door high up on it.', 'Put the other on the hot floor right below the ledge and jump in. You fly, but not far enough.', 'While you are in the air, shoot the marker on the floor. You drop into that one with all your speed and come out of the wall again, a lot faster.'] },

  { name: 'Fall forever', who: null, teach: 'Top speed', fly: true, drop: 38,
    start: [-2.7, 4, -3.4, Math.PI], look: { wall: 0xa79fe0, floor: 0x6f66ad, ceiling: 0xd9d5f6 },
    air: [box(-4, 0, -27, 4, 15, 3), box(-1, 6, -30, 1, 8.6, -27)], chute: box(-3.7, 15, -4.4, -1.7, 45, -2.4), crack: ['ARE', 'WE', 'THERE', 'YET', 'NO'].map((w, i) => sheet(w, -3.7, 38 - i * 5.2, -4.4, -1.7, 38.04 - i * 5.2, -2.4)), hot: [box(-4, -.1, -16.8, 4, .4, -5)], rugs: [box(-4, 6, -27, 4, 6.06, -16.85)], paint: [box(-4, 9.9, 2.9, 4, 15, 3.1)], // (anywhere on the pale part gets you there)
    add: [box(-4, 0, -5, 4, 4, 3), box(-4, 0, -27, 4, 6, -16.8), ...EIGHT.map(x => box(x, 0, -16.8, x + .25, .25, -5)), ...railsX(3, 1, -4, 4, [5.6, 7.7, 9.65]), ...railsZ(-4, -1, -27, 3, [1.6, 3.75, 5.9, 8.05, 10.2, 12.35, 13.9]), ...railsZ(4, 1, -27, 3, [1.6, 3.75, 5.9, 8.05, 10.2, 12.35, 13.9]), ...roofZ(15, -27, -5, EIGHT), ...railsX(-27, -1, -4, -1, [7.6]), ...railsX(-27, -1, 1, 4, [7.6]), ...railsX(-27, -1, -4, 4, [8.7, 10.85, 13])],
    hall: box(-1, 6, -30, 1, 8.6, -27), goal: box(-1, 6, -30, 1, 8.6, -28.2),
    say: ['One door below you, one above you', 'You only stop speeding up when you want to'],
    hints: ['Put a door on the floor and one on the ceiling straight above it. Step in and keep falling.', 'You gain speed every time around. Falling will not get you across by itself, though.', 'While you are falling, face the pale wall and shoot high up on it. That moves the top door there, and the next time you hit the bottom one you leave like a cannonball.'] },

  { name: 'Keep going', who: null, teach: 'Gum knows the way',
    start: [0, 2, 1.8, 0], look: { wall: 0x86cdb9, floor: 0x5c9c8b, ceiling: 0xc9ece2 },
    air: [box(-4, 0, -15, 4, 12, 3), box(4, 0, -15, 9.6, 12, -9), box(3, 3, -28, 9.6, 12, -15), box(5.3, 3, -31, 7.3, 5.6, -28)], hot: [box(-4, -.1, -15, 9.6, .3, 0)], rugs: [box(3, 3, -28, 9.6, 3.06, -15)], paint: [box(-1.6, 11.9, -13.6, 1.6, 12.1, -10.4), box(-4.1, 6.5, -13.6, -3.9, 11.5, -10.4)],
    add: [box(-4, 0, 0, 4, 2, 3)], crack: [paper(4, 3, 3, -15.06, 9.6, 12, -15)],
    jelly: [{ ...box(-1.4, 0, -5.2, 1.4, 1, -2.4), to: [0, 1.3, -12], up: 3 }, { ...box(-1.7, 0, -13.7, 1.7, 1.3, -10.3), to: [0, 1.3, -12], up: 17.5, big: true }, { ...box(8.8, .6, -13.9, 9.6, 8.4, -10.1), to: [6.3, 3.06, -21.5], up: 2.5 }],
    hall: box(5.3, 3, -31, 7.3, 5.6, -28), goal: box(5.3, 3, -31, 7.3, 5.6, -29.3),
    say: ['Jump on the first one. The gum knows the way', 'The big one only knows up'],
    hints: ['Run and jump. Every wad of gum sends you to the next one, and the big one just sends you up, again and again.', 'Up there is a pale spot. What if it was a door?', 'One door on the pale spot over the big gum, the other high on the pale wall next to it. Then jump, and hold on.'] },

  { name: 'Flop Airlines', who: 'flop', teach: 'Now boarding', fly: true, runway: [0, 0, -1],
    start: [-2.9, 1, 2, -.5], look: { wall: 0xb9bdea, floor: 0x7f84bd, ceiling: 0xe2e4fa },
    air: [box(-4, 0, -19, 4, 14, 3), box(-1, 9, -22, 1, 11.6, -19)], hot: [box(-4, -.1, -19, 4, .3, -3.5)], rugs: [box(-4, 9, -19, 4, 9.06, -7)], paint: [box(-4, 1, 2.9, 4, 5, 3.1)], crack: [paper(4, -4, 9, -7.2, 4, 14, -7.14)],
    add: [box(-4, 0, -3.5, 4, 1, 3), box(-4, 8, -19, 4, 9, -7), box(-4, 0, -11, 4, 1.15, -10.6), ...railsZ(-4, -1, -19, 3, [1.6, 3.75, 5.9, 7.7, 9.2, 10.9, 12.6]), ...railsZ(4, 1, -19, 3, [1.6, 3.75, 5.9, 7.7, 9.2, 10.9, 12.6]), ...roofZ(14, -19, 3, EIGHT), ...roofZ(8, -19, -7, EIGHT), ...railsX(-7, -1, -4, 4, [8.3]), ...railsX(3, 1, -4, 4, [5, 7.15, 9.3, 11.45, 12.9]), ...railsX(-19, -1, -4, 4, [1.6, 3.75, 5.9]), ...railsX(-19, -1, -4, -1, [10.6]), ...railsX(-19, -1, 1, 4, [10.6]), ...railsX(-19, -1, -4, 4, [11.7])],
    hall: box(-1, 9, -22, 1, 11.6, -19), goal: box(-1, 9, -22, 1, 11.6, -20.2), things: [{ kind: 'flop', at: [0, 1, -1.1] }],
    say: ['Now boarding. Please stand in front of Flop'],
    hints: ['You need to go up a long way. Flop has the speed for that, but he only hits sideways.', 'A door on the floor turns speed along the ground into speed going up.', 'One door on the pale wall first. Stand between Flop and the edge. He slaps you over the fence, and you shoot the marker behind it before you land.'] },

  { name: 'Frequent flyer', who: null, teach: 'Turn in mid-air', fly: true, turn: true,
    start: [-2, 2.5, 1.2, 0], look: { wall: 0x8c9bd6, floor: 0x5f6cae, ceiling: 0xcdd5f3 },
    air: [box(-4, 0, -3, 4, 12, 3), box(-8, 0, -12, 19, 12, -3), box(19, 2.5, -6, 22, 5.1, -4)], hot: [box(-4, -.1, -3.1, 4, .3, 3), box(-8, -.1, -12, 9, .3, -3)], rugs: [box(9.05, 2.5, -12, 19, 2.56, -3)], crack: [paper(5, 9.14, 2.5, -12, 9.2, 12, -3)], paint: [box(-4, 0, 2.9, 4, 9.5, 3.1), box(-8.1, 0, -5.8, -7.9, 9.5, -3)],
    add: [box(-4, 0, 0, 0, 2.5, 3), box(9, 0, -12, 19, 2.5, -3), ...railsZ(-4, -1, -3, 3, [1.6, 3.75, 5.9, 8.05, 10.2]), ...railsZ(4, 1, -3, 3, [1.6, 3.75, 5.9, 8.05, 10.2]), ...railsX(3, 1, -4, 4, [9.5, 11.4]), ...railsX(-12, -1, -8, 19, [1.6, 3.75, 5.9, 8.05, 10.2]), ...railsX(-3, 1, -8, -4, [1.6, 3.75, 5.9, 8.05, 10.2]), ...railsX(-3, 1, 4, 19, [1.6, 3.75, 5.9, 8.05, 10.2]), ...railsZ(-8, -1, -12, -5.8, [1.6, 3.75, 5.9, 8.05, 9.5, 11.4]), ...railsZ(-8, -1, -5.8, -3, [9.5, 11.4]), ...railsZ(19, 1, -12, -6, [4.1]), ...railsZ(19, 1, -4, -3, [4.1]), ...railsZ(19, 1, -12, -3, [5.2, 7.35, 9.5, 11]), ...roofZ(12, -3, 3, EIGHT), ...[-11, -9.75, -8.5, -7.25, -6, -4.75, -3.9].map(z => box(-8, 11.75, z, 19, 12, z + .25))],
    hall: box(19, 2.5, -6, 22, 5.1, -4), goal: box(20.2, 2.5, -6, 22, 5.1, -4),
    say: ['The way out is around the corner', 'Two pale walls'],
    hints: ['The first jump is the same as always. It only takes you to the corner.', 'Your second launch wall is on the left at the corner. You can only see it once you are flying.', 'Two shots in one flight: shoot the marker on the floor, then look left and shoot the other pale wall before you land.'] },

  // ---------- all about the block ----------
  { name: 'Step stool', who: 'block', teach: 'Shoes on',
    start: [-2.6, 0, 4.4, -.72], look: { wall: 0xe8b48a, floor: 0xb27a56, ceiling: 0xf6dec6 },
    air: [box(-4, 0, -2, 4, 8, 6), box(-4, 2.2, -6, 4, 8, -2), box(4, 2.2, -6, 9, 8, -2), box(9, 4.4, -6, 12, 8, -2), box(12, 4.4, -5, 15, 7, -3)], rugs: [box(-4, 2.2, -6, 9, 2.26, -2), box(9, 4.4, -6, 12, 4.46, -2)],
    add: [...wallZ(-4, 1, -6, 6, 2.3, 8), ...wallZ(4, -1, -2, 6, 2.3, 8), ...wallX(6, -1, -4, 4, 2.3, 8), ...wallX(-6, 1, -4, 9, 2.26, 8), ...wallX(-6, 1, 9, 12, 4.46, 8), ...wallX(-2, -1, 4, 12, 4.45, 8), ...roof(8, -4, 4, -2, 6), ...roof(8, -4, 12, -6, -2)],
    hall: box(12, 4.4, -5, 15, 7, -3), goal: box(13, 4.4, -5, 15, 7, -3), things: [{ kind: 'block', at: [1.6, .31, 2.2] }], back: [{ on: box(-4, 2.2, -6, 12, 8, -2), you: box(-4, 0, -2, 4, 2.1, 6), after: 6 }],
    say: ['Too high to jump. By about one block', 'He says he does not mind'],
    hints: ['You can stand on the block. Set him down next to the ledge.', 'There is a second ledge around the corner, and you still only have one block.', 'From up on the first ledge, put one door on the flat wall around the corner. Then shoot the floor right under the block. He drops in and comes out next to you.'] },

  { name: 'Special delivery', who: 'block', teach: 'Blocks can fly',
    start: [-1.4, 12, 6.2, -.1], look: { wall: 0x9fc6e8, floor: 0x6f97c0, ceiling: 0xd8eafa },
    air: [box(-4, 0, -14.6, 4, 19.5, 2), box(-4, 12, 2, 4, 19.5, 8), box(-9, 12, 2, -4, 16, 8), box(-4, 3, -21, 4, 19.5, -14.6), box(-7.5, 12, -1.5, -5.5, 14.6, 2)], hot: [box(-4, 2.9, -21, 4, 3.3, -14.6)], paint: [box(-4, 12, 7.9, 4, 19.5, 8.1)],
    add: [...railsZ(-4, -1, -21, 2, [.9, 2, 4.15, 6.3, 8.45, 10.6, 12.75, 14.9, 17.05, 18.6]), ...railsZ(4, 1, -21, 8, [13.9, 16, 18]), ...railsZ(4, 1, -21, 2, [.9, 2, 4.15, 6.3, 8.45, 10.6, 11.9]), ...railsX(-21, -1, -4, 4, [4.6, 6.75, 8.9, 11.05, 13.2, 15.35, 17.5]), ...railsX(-14.6, -1, -4, 4, [1.4]), ...roofZ(19.5, -21, 8, EIGHT), ...ridges(3, -4, 4, -21, -18.7), box(-4, 3, -18.95, 4, 4.4, -18.7), box(-1.85, 3, -18.7, -1.6, 3.2, -14.6), box(1.6, 3, -18.7, 1.85, 3.2, -14.6), box(-3, 3, -18.7, -2.75, 3.2, -14.6), box(2.75, 3, -18.7, 3, 3.2, -14.6)],
    pads: [box(-1.5, 3, -18.6, 1.5, 3.08, -14.9)], door: box(-7.5, 12, 1.5, -5.5, 14.6, 1.75), hall: box(-7.5, 12, -1.5, -5.5, 14.6, 2), goal: box(-7.5, 12, -1.5, -5.5, 14.6, .4),
    things: [{ kind: 'block', at: [1.9, 12.31, 5.2] }], back: [{ on: box(-4, 3, -21, 4, 7, -14.6), after: 1.6 }, { on: box(-4, 0, -14.6, 4, 3, 2), you: box(-9, 12, 2, 4, 16, 8), after: 4 }],
    say: ['The pad is over there. You are over here', 'It is hot over there, too'],
    hints: ['Standing still, nobody throws that far. He needs a running start. Or a falling one.', 'Falling: one door on the floor at the bottom of the pit, one on the pale wall behind you. Drop him in and he flies out of the wall.', 'Higher on the pale wall means he lands farther away. About the middle is right.', 'Running: back up, run straight at the edge, and throw just before it. You add your speed to his.'] },

  { name: 'Knock knock', who: 'block', teach: 'Cracked glass',
    start: [-3, 0, 4.3, -.5], look: { wall: 0xb8d8a8, floor: 0x7ca56b, ceiling: 0xe2f1d9 },
    air: [box(-5, 0, -6, 5, 10, 6), box(-1, 0, -10, 1, 2.6, -6)], crack: [pane(-1.25, 0, -6, 1.25, 2.85, -5.88)], hall: box(-1, 0, -10, 1, 2.6, -6), goal: box(-1, 0, -10, 1, 2.6, -8),
    things: [{ kind: 'block', at: [1.6, .31, 1.6] }],
    say: ['Thick glass. The lamps show how hard you hit it', 'Light all five and it breaks'],
    hints: ['A throw lights two lamps. A running throw lights three. Falling from the ceiling would light four. So how do you get him going even faster?', 'One door on the floor, one on the ceiling straight above it. Drop him in and he falls forever, faster every time around.', 'While he is falling, shoot the wall across from the glass, in the color of the door on the ceiling. He comes out like a cannonball. Aim a bit higher than the glass.'] },

  { name: 'Catapult', who: 'block', teach: 'Seesaw',
    start: [-3.7, 0, 4.7, -.5], look: { wall: 0xf0b79a, floor: 0xbb7a5a, ceiling: 0xfbe0d2 }, solid: [box(4.15, 0, 4.95, 5, 1.5, 6)],
    air: [box(-5, 0, -5.5, 5, 10.5, 6), box(-5, 7, -9, 5, 10.5, -5.5), box(-1, 7, -12, 1, 9.6, -9)], rugs: [box(-5, 7, -9, 5, 7.06, -5.5)], saws: [{ at: [0, 0, -.4], ax: 2, L: 3, W: .95, down: -1 }],
    add: [...wallZ(-5, 1, -5.5, 6, 2.3, 10.5), ...wallZ(5, -1, -5.5, 6, 2.3, 10.5), ...wallZ(-5, 1, -9, -5.5, 7.06, 10.5), ...wallZ(5, -1, -9, -5.5, 7.06, 10.5), ...wallX(6, -1, -5, 5, 2.3, 10.5), ...wallX(-5.5, 1, -5, 5, 2.3, 7), ...wallX(-9, 1, -5, -1, 7.06, 10.5), ...wallX(-9, 1, 1, 5, 7.06, 10.5), ...roof(10.5, -5, 5, -9, .7), ...roof(10.5, -5, -1.2, .7, 3.4), ...roof(10.5, 1.2, 5, .7, 3.4), ...roof(10.5, -5, 5, 3.4, 6)],
    hall: box(-1, 7, -12, 1, 9.6, -9), goal: box(-1, 7, -12, 1, 9.6, -10.3), things: [{ kind: 'block', at: [3, .31, 3.2] }], back: [{ on: box(-5, 7, -9, 5, 10.5, -5.5), you: box(-5, 0, -5.5, 5, 3, 6), after: 4 }],
    say: ['Drop something heavy on one end', 'What goes up is whatever is on the other end'],
    hints: ['Dropping him by hand is only a little bump. He needs to come from way up.', 'There is one flat spot on the ceiling, right above the high end.', 'Put a door up there and stand on the low end. Then shoot the floor right under the block. He falls on the high end and you go up. Steer for the ledge.'] },

  { name: 'Good kitty', who: 'cat', teach: 'Two gates',
    start: [-1, 0, 5, 0], look: { wall: 0xd9a6c4, floor: 0xa56c8d, ceiling: 0xf3dcea },
    air: [box(-6, 0, -4, 6, 5.5, 6), box(-1, 0, -12.4, 1, 2.6, -4)], lobby: box(-1, 0, -9.4, 1, 2.6, -4), add: [box(4.3, 0, -2.6, 6, .9, -1), box(-6, 0, -4, -3.8, 3.2, -2)],
    pads: [box(-4.9, 0, .8, -3.5, .08, 2.2)], door: box(-1, 0, -4.8, 1, 2.6, -4.55), door2: box(-1, 0, -9.9, 1, 2.6, -9.65), hall: box(-1, 0, -12.4, 1, 2.6, -9.4), goal: box(-1, 0, -12.4, 1, 2.6, -10.7),
    things: [{ kind: 'block', at: [2.4, .31, 3.4] }, { kind: 'cat', at: [5.1, 1.22, -1.8], yaw: 1.2 }, { kind: 'carton', at: [-4.8, 3.47, -3] }],
    say: ['The first gate wants a block on the pad', 'The second one wants it off again'],
    hints: ['You can not be in two places at once. Is there anyone who would knock a block off a pad for you?', 'Do not give her the box this time. You want her in a bad mood.', 'Block on the pad, then straight through the first gate and wait. Duchess does what she always does. The first gate shuts, the second one opens.'] },

  { name: 'Definitely a Block', who: 'fake', teach: 'Look at his corners',
    start: [-1.4, 0, 5, -.45], look: { wall: 0xf3c56b, floor: 0xb98a3a, ceiling: 0xfdebc4 },
    air: [box(-5, 0, -5, 5, 7, 6), box(5, 0, 1.4, 10, 4, 5.6), box(-1, 0, -15.1, 1, 2.6, -5)], lobby: box(-1, 0, -12.1, 1, 2.6, -5), add: [box(-5, 0, -5, -2.4, 4, -2.2)],
    pads: [box(7.2, 0, 2.8, 8.6, .08, 4.2)], door: box(-1, 0, -12.6, 1, 2.6, -12.35), hall: box(-1, 0, -15.1, 1, 2.6, -12.1), goal: box(-1, 0, -15.1, 1, 2.6, -13.4),
    things: [{ kind: 'fake', at: [1.5, .31, 2.4] }, { kind: 'block', at: [-3.8, 4.31, -3.6] }],
    say: ['Two blocks. One of them is lying'],
    hints: ['Did you see him move? Of course not. That is the whole point.', 'He only holds still while somebody is watching him. The other one always holds still.', 'The real one is up on the high shelf. Ceiling above it, floor by you, and drop in.'] },

  { name: 'Keep an eye on him', who: 'fake', nerve: 1.15, teach: 'Do not blink',
    start: [-1.5, 0, 3.6, -.6], look: { wall: 0x9ccfcf, floor: 0x5f9a9a, ceiling: 0xd6eeee },
    air: [box(-5, 0, -5, 5, 5, 5), box(5, 0, .8, 12, 4, 5), box(-1, 0, -17.1, 1, 2.6, -5)], lobby: box(-1, 0, -14.1, 1, 2.6, -5),
    bangs: [{ ...box(-5, .75, 1.1, -4.72, 1.95, 2.1), n: [1, 0, 0], need: 3.2, look: 'fuse' }], pads: [box(9.1, 0, 2.2, 10.5, .08, 3.6)], door: box(-1, 0, -14.6, 1, 2.6, -14.35), hall: box(-1, 0, -17.1, 1, 2.6, -14.1), goal: box(-1, 0, -17.1, 1, 2.6, -15.4),
    things: [{ kind: 'fake', at: [1.8, .31, .8] }],
    say: ['Somebody turned the lights off. There is a box for that', 'Only one block this time. And it is him', 'That is a long hall. He is not that patient'],
    hints: ['The gray box on the wall wants a bump. Then: he will hold the pad for as long as he can feel you looking.', 'You can look at him from anywhere, if there is a door in front of him.', 'One door on the wall straight across from the pad. The other on the wall straight across from the way out. Then walk out backwards and never look away.'] },

  { name: 'Batter up', who: 'flop', teach: 'Swing',
    start: [-4.4, 0, 4.6, -.5], look: { wall: 0x8fc2dc, floor: 0x5688a5, ceiling: 0xcde6f3 },
    air: [box(-6, 0, -3, 6, 5, 6), box(-5, 0, -8, -1, 4, -3), box(-4, 0, -11, -2, 2.6, -8)], crack: [pane(-5, 0, -3.02, -1, 4, -2.9)], tee: { dir: [1, 0, 0], speed: 25, at: box(3.4, -.1, 1.2, 4.9, 1.2, 2.8) }, paint: [box(5.9, 0, .6, 6.1, 3.4, 3.4), box(-5, 0, 5.9, -1, 5, 6.1)], rugs: [{ ...box(3.6, 0, 1.45, 4.7, .06, 2.55), soft: true }],
    add: [...roof(5, -6, 6, -3, 6), ...roof(4, -5, -1, -8, -3)],
    pads: [box(-3.9, 0, -6.6, -2.1, .08, -5)], door: box(-4, 0, -8.5, -2, 2.6, -8.25), hall: box(-4, 0, -11, -2, 2.6, -8), goal: box(-4, 0, -11, -2, 2.6, -9.3),
    things: [{ kind: 'flop', at: [2.6, 0, 2] }, { kind: 'block', at: [-1.6, .31, 3.6] }],
    say: ['Thick glass again, and a low ceiling. No falling forever', 'Somebody in here can really hit, if you give him a tee'],
    hints: ['Your best throw lights three lamps. Flop can light all five, but only when he swings at something on the red mat.', 'Whatever is on the mat gets swatted straight at the pale wall behind it. What if that wall had a door in it?', 'One door on the pale wall behind the red mat. The other high on the pale wall across from the glass. Then toss the block onto the mat.'] },

  { name: 'Return to sender', who: 'block', teach: 'Your turn to fall',
    start: [3.7, 0, 5, .5], look: { wall: 0xb7b2e6, floor: 0x7d77b8, ceiling: 0xe3e0f9 },
    air: [box(-5, 0, -6, 5, 17, 6), box(-4.4, 0, -9, -2.4, 2.6, -6)], saws: [{ at: [0, 0, 1.4], ax: 2, L: 3, W: .95, down: -1, to: [0, 12.8, -4.9], cap: 21.5 }], // (a jump and a throw straight up get him to 11.5 m, so the shelf is above that)
    add: [box(-5, 3.4, -6, 5, 12.4, -3.6), ...wallZ(-5, 1, -6, 6, 12.4, 17), ...wallZ(5, -1, -6, 6, 12.4, 17), ...wallZ(-5, 1, -3.6, 6, 2.3, 12.4), ...wallZ(5, -1, -3.6, 6, 2.3, 12.4), ...wallX(6, -1, -5, 5, 2.3, 17), ...wallX(-6, 1, -5, 5, 12.4, 17), ...wallX(-3.6, 1, -5, 5, 3.4, 12.4), ...roof(17, -5, 5, -6, 2.5), ...roof(17, -5, -1.2, 2.5, 5.2), ...roof(17, 1.2, 5, 2.5, 5.2), box(-5, 16.75, 5.3, 5, 17, 5.55), ...ridges(12.4, -5, -1.7, -6, -3.6), ...ridges(12.4, 1.7, 5, -6, -3.6)],
    pads: [box(-1.5, 12.4, -5.9, 1.5, 12.48, -3.8)], door: box(-4.4, 0, -6.5, -2.4, 2.6, -6.25), hall: box(-4.4, 0, -9, -2.4, 2.6, -6), goal: box(-4.4, 0, -9, -2.4, 2.6, -7.3),
    things: [{ kind: 'block', at: [3.1, .31, -1.9] }], back: [{ on: box(-5, 12.4, -6, 5, 17, -3.4), after: 3 }],
    say: ['The pad is way up there. Too high to throw him', 'Somebody has to fall. He went last time'],
    hints: ['Set the block on the low end of the seesaw.', 'Now something heavy has to land on the high end. Look in the mirror.', 'One door on the flat spot over the high end, one on the floor beside you. Step in, come down hard, and he goes up.'] },

  { name: 'Moving day', who: 'fake', nerve: 1.15, teach: 'Both of them', drop: 15,
    start: [-1.6, 0, 5, -.4], look: { wall: 0xd9b0a0, floor: 0x9c6f60, ceiling: 0xf4ded6 },
    air: [box(-6, 0, -5, 6, 10, 6), box(6, 0, -5, 11, 4, -1), box(6, 0, 1.8, 12, 4, 6), box(-1, 0, -17.1, 1, 2.6, -5)], lobby: box(-1, 0, -14.1, 1, 2.6, -5), chute: box(-2.6, 10, 4, -.6, 27, 6), crack: [pane(6, 0, -5, 6.12, 4, -1), boxes(-2.7, 0, 3.95, -.5, 1.25, 6)],
    pads: [box(-5.2, 0, 3.5, -3.8, .08, 4.9), box(9.2, 0, 3.2, 10.6, .08, 4.6)], add: [box(-3.2, 0, 2.6, -2.9, 7, 6), box(-6, 0, 2.3, -2.9, 7, 2.6)], bars: [box(-3.11, 7, 2.39, -2.99, 10, 6), box(-6, 7, 2.39, -3.11, 10, 2.51)], tell: [{ pad: 0, ...box(-4.95, 1.2, 2.24, -3.95, 2.2, 2.3), n: [0, 0, -1] }, { pad: 0, ...box(-2.9, 1.2, 3.7, -2.84, 2.2, 4.7), n: [1, 0, 0] }], // tell: a sign for a pad you can't see, with a lamp for when somebody's on it
    door: box(-1, 0, -14.6, 1, 2.6, -14.35), hall: box(-1, 0, -17.1, 1, 2.6, -14.1), goal: box(-1, 0, -17.1, 1, 2.6, -15.4),
    things: [{ kind: 'fake', at: [1.4, .31, 1.6] }, { kind: 'block', at: [8.6, .31, -3] }], back: [{ on: box(-6, 6.9, 2.2, -2.8, 9.7, 6), after: 4 }],
    say: ['Two pads. A real block behind the glass. And him', 'He is about to have a long day'],
    hints: ['Thick glass, so it needs a really fast block. You have a block. Sort of.', 'Loop him from floor to ceiling, then shoot the wall across from the glass, in the color of the door on the ceiling. The real one is behind it.', 'One pad is in a cage. Nobody can keep an eye on that one, so it gets the real block. Shots fit between the bars: one door on the ceiling in there, one on the floor in front of you, and drop him through.', 'The other pad gets the one who walks off. Put a door on the wall facing him and one on the wall across from the way out, and never stop looking.'] }
];

// turn a room's open air into the solid boxes around it
export const airOf = l => (l.chute ? [...l.air, l.chute] : l.air);
export function solidsOf(l) {
  if (l.solids) return l.solids; // the world outside comes as solid boxes already
  const air = airOf(l), lo = [0, 1, 2].map(i => Math.min(...air.map(a => a.min[i])) - 3), hi = [0, 1, 2].map(i => Math.max(...air.map(a => a.max[i])) + 3);
  let list = [{ min: lo, max: hi }]; for (const a of air) list = list.flatMap(b => carve(b, a));
  return [...list, ...(l.add || []).map(b => ({ ...b, prop: true }))];
}
