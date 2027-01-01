// Room for Trouble: everything small that stands around. What there is, how big and heavy it is, and where it stands in which stop.
// What it looks like is in trinketart.js, how it moves is in fittings.js and sim.js.
//
// One rule for the whole game: what you can walk through is loose. Loose things fall when the floor under them turns into a door,
// you can carry and throw them, and they get out of the way when you walk into them. They never weigh down a pad or block your way.
// So nothing small goes into a stop as part of the scenery: put it here. test/hover.mjs finds whatever somebody forgot.

// size: how wide, tall and deep. m: how heavy (the block is 1)
export const KINDS = {
  plant: { size: [.44, .9, .44], m: .6 }, trash: { size: [.5, .86, .5], m: .7 }, gate: { size: [1.04, 1.14, .6], m: 1.6 }, board: { size: [1.86, 1.6, .1], m: .8 },
  duck: { size: [.24, .24, .3], m: .15 }, mug: { size: [.15, .17, .15], m: .15 }, bag: { size: [.7, .56, .28], m: .5 }, skull: { size: [.28, .27, .28], m: .25 },
  tools: { size: [.3, .4, .62], m: .9 }, birdie: { size: [.2, .17, .2], m: .1 }, brolly: { size: [.1, .84, .1], m: .2 }, leg: { size: [.16, .13, .5], m: .2 }, bear: { size: [.36, .56, .28], m: .2 },
  bat: { size: [.1, .88, .1], m: .4 }, softball: { size: [.13, .13, .13], m: .1 }, hydrant: { size: [.38, .8, .38], m: 1.4 }, news: { size: [.52, 1.1, .46], m: 1 }
};
export const sizeOf = it => it.size || KINDS[it.cargo]?.size || [.6, .6, .6];

const over = true, BAG = [0x8a3a2c, 0x2f5a7a, 0x8a4a34, 0x35507d, 0x3f6a4a, 0xb08a4a, 0x7a3a5a, 0x4a4a50];
const bag = (x, y, z, yaw, color, size) => ['bag', x, y, z, yaw, { color: BAG[color], size }];
// what, where its feet are, which way it's turned. over: it stands on the ceiling. In the same order as LEVELS
const PLACES = [
  [['duck', 1.35, -4, -1.25, .6]], // Mind the gap
  [['duck', 4.3, 8, 9.6, 1, { over }], ['plant', 1.6, 8, 9.2, 0, { over }], ['plant', -5.4, 8, 10.4, 1.3, { over }], ['plant', -7, 8, 1.6, 2.6, { over }], ['trash', 3.9, 8, 8.4, 0, { over }], // Look up. The whole platform is on the ceiling
    ['gate', 2.6, 8, 5.4, 0, { over }], ['gate', 3.8, 8, 5.4, 0, { over }], ['gate', 5, 8, 5.4, 0, { over }], ['board', -.2, 8, 4.4, 0, { over }], ['board', -6, 8, 13, 0, { over }]],
  [['duck', -3.5, -16, 1.5, 2]], // Fall fast
  [['duck', 6.5, 0, -5.5, .4]], // Heavy lifting
  [['duck', 4.4, 0, -3.5, -.6]], // Boing
  [['duck', 6.4, 2.5, -5.5, .2]], // Gertie
  [['duck', -4.6, 3.2, -5.1, .5], ['mug', 5.6, .9, -1.15, .7]], // Duchess
  [['duck', -5.6, 5.6, -5.6, .9]], // Flop
  [['duck', 5.6, 0, 5.6, 3.6]], // Tiny
  [['duck', 6.5, 0, 6.5, 3.9]], // Everyone at once
  [['duck', 3.5, 3, -23.4, .3]], // Hot floor
  [['duck', -3.5, 4, 2.5, 3]], // Fall forever
  [['duck', 8.9, 3, -27.4, 0]], // Keep going
  [['duck', -3.5, 9, -18.4, .2], bag(-11.2, 2.1, 2.4, .3, 0), ['skull', -23.3, 1.9, -2.2, 1.57]], // Flop Airlines
  [['duck', 18.4, 3.375, -11.46, -1.6], bag(-3.5, 2.5, 2.5, .3, 0), bag(-3.55, 3.06, 2.52, -.2, 1, [.5, .4, .24]), // Frequent flyer. And six that nobody came for
    ...[[11.1, -24, .3], [12.1, -23.6, -.2], [11.1, -22.5, .1], [12.1, -22.1, .4], [11.1, -21, -.3], [12.1, -20.6, .2]].map(([x, z, a], i) => bag(x, 3.02, z, a, i + 2, [.66 + (i % 3) * .06, .52, .32]))],
  [['duck', 11.4, 4.4, -5.5, -.5], ['tools', 3.55, 0, 3.6, 0], ['birdie', 3.6, 0, 4.4, 0]], // Step stool
  [['duck', -8.4, 12, 7.4, 2]], // Special delivery
  [['duck', -4.6, 0, -5.6, .4]], // Knock knock
  [['duck', -4.5, 7, -8.5, .3]], // Catapult
  [['duck', 5.5, 0, 5.5, 3.8]], // Good kitty
  [['duck', -4.6, 4, -2.6, 1], ...[0, 1, 2, 3].map(i => ['brolly', .8 + i * .17, 1.375, 5.82, i, { color: [0x24282a, 0x2f5a7a, 0x8a2f3a, 0x3c6a4a][i] }]), ['leg', 1.75, 1.375, 5.8, 1.57], ['bear', 2.45, 1.375, 5.8, Math.PI], bag(3.15, 1.375, 5.8, 0, 4, [.5, .36, .26])], // Definitely a Block. The lost and found
  [['duck', -4.6, 0, -4.6, .8]], // Keep an eye on him
  [['duck', -5.6, 0, -2.5, 1.2], ['bat', 5.72, 0, -2.5, 0], ['bat', 5.5, 0, -2.72, .5], ['softball', 5.1, 0, -2.5, 0], ['softball', 5.36, 0, -2.3, .5], ['softball', 5.24, 0, -2.74, .9]], // Batter up
  [['duck', 4.4, 12.4, -5.5, -.8]], // Return to sender
  [] // Moving day. He's driving
];
export const placed = index => (PLACES[index] || []).map(([cargo, x, y, z, yaw, o = {}]) => { const it = { cargo, small: true, color: 0xffffff, ...o }; return { it, at: [x, y, z], yaw, half: sizeOf(it).map(v => v / 2), m: KINDS[cargo].m }; });
